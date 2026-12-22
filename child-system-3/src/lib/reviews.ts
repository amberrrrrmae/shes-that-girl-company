import { supabase } from './supabase';
import { INITIAL_REVIEWS } from './data';
import { Review } from './types';

const VERIFIED_REVIEWS_KEY = 'fitte:verified_reviews';

interface StoredVerifiedReview extends Review {
  owner_email?: string;
}

export interface PublicReview {
  id: string;
  product_slug: string;
  author_name: string;
  rating: number;
  title?: string;
  body: string;
  size_bought: string;
  created_date?: string;
  verified_purchase?: boolean;
}

function readLocalReviews(): StoredVerifiedReview[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(VERIFIED_REVIEWS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalReviews(list: StoredVerifiedReview[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(VERIFIED_REVIEWS_KEY, JSON.stringify(list));
  } catch {
    // ignore storage quota errors
  }
}

function toPublicReview(r: Review): PublicReview {
  return {
    id: r.id,
    product_slug: r.product_slug,
    author_name: r.author_name || 'Verified Client',
    rating: Math.min(5, Math.max(1, Number(r.rating) || 0)),
    title: r.title,
    body: r.body || '',
    size_bought: r.size_bought || 'Standard',
    created_date: r.created_date,
    verified_purchase: Boolean(r.verified_purchase || r.order_id),
  };
}

export function computeRatingSummary(reviews: Pick<PublicReview, 'rating'>[]): {
  average: number | null;
  count: number;
} {
  if (!reviews.length) return { average: null, count: 0 };
  const sum = reviews.reduce((acc, r) => acc + Number(r.rating || 0), 0);
  return {
    average: Number((sum / reviews.length).toFixed(1)),
    count: reviews.length,
  };
}

export async function getPublishedReviews(productSlug: string): Promise<PublicReview[]> {
  let remoteRows: Review[] = [];
  try {
    const { data, error } = await supabase
      .from('reviews')
      .select('id, product_slug, author_name, rating, title, body, size_bought, created_date, order_id, product_id, verified_purchase')
      .eq('product_slug', productSlug)
      .order('created_date', { ascending: false });
    if (!error && Array.isArray(data)) {
      remoteRows = data as Review[];
    }
  } catch {
    // fallback below
  }

  const seedRows = INITIAL_REVIEWS.filter((r) => r.product_slug === productSlug);
  const localRows = readLocalReviews().filter((r) => r.product_slug === productSlug);

  // Deduplicate by (order_id + product_slug) when verified, else by id.
  // Local verified edits override stale entries with same key.
  const map = new Map<string, PublicReview>();
  for (const r of [...seedRows, ...remoteRows, ...localRows]) {
    const key = r.order_id ? `ord:${r.order_id}:${r.product_slug}` : `id:${r.id}`;
    map.set(key, toPublicReview(r));
  }
  return Array.from(map.values()).sort((a, b) =>
    (b.created_date || '').localeCompare(a.created_date || '')
  );
}

export function getVerifiedReviewForItem(
  orderId: string,
  productSlug: string
): PublicReview | null {
  const local = readLocalReviews().find(
    (r) => r.order_id === orderId && r.product_slug === productSlug
  );
  return local ? toPublicReview(local) : null;
}

export async function upsertVerifiedReview(input: {
  orderId: string;
  productId?: string;
  productSlug: string;
  ownerEmail: string;
  authorName: string;
  sizeBought: string;
  rating: number;
  comment?: string;
  isDelivered: boolean;
}): Promise<{ ok: boolean; review?: PublicReview; syncedRemote: boolean; error?: string }> {
  if (!input.isDelivered) {
    return { ok: false, syncedRemote: false, error: 'Only delivered purchases can be rated.' };
  }
  const rating = Math.round(Number(input.rating));
  if (Number.isNaN(rating) || rating < 1 || rating > 5) {
    return { ok: false, syncedRemote: false, error: 'Please select a star rating from 1 to 5.' };
  }

  // Format short public display name (e.g. "Mikaela S.") — never expose email
  const parts = (input.authorName || 'Client').trim().split(/\s+/);
  const publicDisplayName =
    parts.length > 1
      ? `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`
      : parts[0] || 'Client';

  const nowIso = new Date().toISOString();
  const existingLocal = readLocalReviews();
  const existingIdx = existingLocal.findIndex(
    (r) => r.order_id === input.orderId && r.product_slug === input.productSlug
  );
  const id =
    existingIdx >= 0
      ? existingLocal[existingIdx].id
      : `vrev-${input.orderId}-${input.productSlug}`;

  const record: StoredVerifiedReview = {
    id,
    order_id: input.orderId,
    product_id: input.productId,
    product_slug: input.productSlug,
    owner_email: input.ownerEmail.toLowerCase(),
    author_name: publicDisplayName,
    rating,
    title: '',
    body: (input.comment || '').trim(),
    size_bought: input.sizeBought || 'Standard',
    created_date: nowIso.slice(0, 10),
    updated_at: nowIso,
    verified_purchase: true,
  };

  let syncedRemote = false;
  try {
    const { data: sess } = await supabase.auth.getSession();
    const userId = sess.session?.user?.id || null;
    const { error } = await supabase.from('reviews').upsert(
      {
        id: record.id,
        product_slug: record.product_slug,
        author_name: record.author_name,
        rating: record.rating,
        title: record.title,
        body: record.body,
        size_bought: record.size_bought,
        created_date: record.created_date,
        user_id: userId,
      },
      { onConflict: 'id' }
    );
    if (!error) syncedRemote = true;
  } catch {
    // keep local persistence below
  }

  const next = [...existingLocal];
  if (existingIdx >= 0) next[existingIdx] = record;
  else next.unshift(record);
  writeLocalReviews(next);

  return { ok: true, review: toPublicReview(record), syncedRemote };
}
