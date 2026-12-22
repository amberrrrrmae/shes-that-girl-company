import { supabase } from "./supabase";

export interface ProductReview {
  review_id: string;
  product_id: string;
  order_id: string;
  reviewer_name: string;
  reviewer_key: string; // normalized email hash/key for deduplication (never rendered publicly)
  rating: number; // 1..5
  comment: string;
  status: "published" | "hidden";
  created_at: string;
  updated_at: string;
}

const REVIEWS_STORAGE_KEY = "poise_verified_reviews_v1";

function readLocalReviews(): ProductReview[] {
  try {
    const raw = localStorage.getItem(REVIEWS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ProductReview[]) : [];
  } catch {
    return [];
  }
}

function writeLocalReviews(list: ProductReview[]) {
  try {
    localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(list));
  } catch {}
}

export function normalizeReviewerKey(email: string): string {
  return (email || "").trim().toLowerCase();
}

export function computeReviewSummary(reviews: ProductReview[], productId: string): {
  average: number;
  count: number;
  published: ProductReview[];
} {
  const published = reviews.filter(
    (r) => r.product_id === productId && r.status === "published" && r.rating >= 1 && r.rating <= 5
  );
  if (published.length === 0) return { average: 0, count: 0, published: [] };
  const sum = published.reduce((s, r) => s + Number(r.rating), 0);
  const average = Math.round((sum / published.length) * 10) / 10;
  return { average, count: published.length, published };
}

function fromDbRow(row: any): ProductReview {
  return {
    review_id: String(row.id || row.review_id || ""),
    product_id: String(row.product_id || ""),
    order_id: String(row.order_id || ""),
    reviewer_name: String(row.author_name || row.reviewer_name || "Verified Buyer"),
    reviewer_key: String(row.reviewer_key || ""),
    rating: Number(row.rating || 5),
    comment: String(row.comment || row.body || ""),
    status: row.status === "hidden" ? "hidden" : "published",
    created_at: String(row.created_at || new Date().toISOString()),
    updated_at: String(row.updated_at || row.created_at || new Date().toISOString()),
  };
}

export async function loadProductReviews(productId?: string): Promise<ProductReview[]> {
  const local = readLocalReviews();
  try {
    let query = supabase
      .from("reviews")
      .select("id, product_id, order_id, author_name, reviewer_key, rating, comment, status, created_at, updated_at")
      .eq("status", "published")
      .order("updated_at", { ascending: false });
    if (productId) query = query.eq("product_id", productId);
    const { data, error } = await query;
    if (!error && Array.isArray(data)) {
      const merged = new Map<string, ProductReview>();
      local.forEach((r) => merged.set(`${r.order_id}::${r.product_id}::${r.reviewer_key}`, r));
      data.map(fromDbRow).forEach((r) => merged.set(`${r.order_id}::${r.product_id}::${r.reviewer_key}`, r));
      const all = Array.from(merged.values());
      return productId ? all.filter((r) => r.product_id === productId) : all;
    }
  } catch {}
  return productId ? local.filter((r) => r.product_id === productId) : local;
}

export async function submitVerifiedReview(params: {
  orderId: string;
  orderStatus: string;
  orderCustomerEmail: string;
  currentUserEmail: string;
  reviewerName: string;
  productId: string;
  rating: number;
  comment?: string;
}): Promise<{ ok: boolean; review?: ProductReview; error?: string }> {
  if (params.orderStatus !== "Delivered") {
    return { ok: false, error: "Only delivered items can be rated." };
  }
  const ownerKey = normalizeReviewerKey(params.orderCustomerEmail);
  const actorKey = normalizeReviewerKey(params.currentUserEmail);
  if (!ownerKey || ownerKey !== actorKey) {
    return { ok: false, error: "You can only rate items from your own orders." };
  }
  const cleanRating = Math.min(5, Math.max(1, Math.round(Number(params.rating))));
  const cleanComment = (params.comment || "").trim().slice(0, 600);
  const reviewId = `rev_${params.orderId}_${params.productId}_${actorKey.replace(/[^a-z0-9]/g, "")}`;
  const now = new Date().toISOString();

  const existingList = readLocalReviews();
  const idx = existingList.findIndex(
    (r) =>
      r.order_id === params.orderId &&
      r.product_id === params.productId &&
      r.reviewer_key === actorKey
  );

  const reviewObj: ProductReview = {
    review_id: idx >= 0 ? existingList[idx].review_id : reviewId,
    product_id: params.productId,
    order_id: params.orderId,
    reviewer_name: (params.reviewerName || "Verified Buyer").trim().split(" ")[0] || "Verified Buyer",
    reviewer_key: actorKey,
    rating: cleanRating,
    comment: cleanComment,
    status: "published",
    created_at: idx >= 0 ? existingList[idx].created_at : now,
    updated_at: now,
  };

  // Deduplicate on upsert (edit existing instead of duplicating)
  const nextList = [...existingList];
  if (idx >= 0) nextList[idx] = reviewObj;
  else nextList.unshift(reviewObj);
  writeLocalReviews(nextList);

  try {
    await supabase
      .from("reviews")
      .upsert(
        {
          id: reviewObj.review_id,
          product_id: reviewObj.product_id,
          order_id: reviewObj.order_id,
          author_name: reviewObj.reviewer_name,
          reviewer_key: reviewObj.reviewer_key,
          rating: reviewObj.rating,
          comment: reviewObj.comment,
          status: reviewObj.status,
          created_at: reviewObj.created_at,
          updated_at: reviewObj.updated_at,
        },
        { onConflict: "id" }
      )
      .then(() => null, () => null);
  } catch {}

  return { ok: true, review: reviewObj };
}

export async function toggleReviewStatus(
  reviewId: string,
  nextStatus: "published" | "hidden"
): Promise<void> {
  const list = readLocalReviews().map((r) =>
    r.review_id === reviewId ? { ...r, status: nextStatus, updated_at: new Date().toISOString() } : r
  );
  writeLocalReviews(list);
  try {
    await supabase
      .from("reviews")
      .update({ status: nextStatus, updated_at: new Date().toISOString() })
      .eq("id", reviewId)
      .then(() => null, () => null);
  } catch {}
}
