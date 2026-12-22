import { createClient } from "@supabase/supabase-js";
import type { Customer, Order, Product } from "../types/database";
import { supabase } from "./supabase";

const superadminUrl =
  (import.meta.env.VITE_SUPERADMIN_SUPABASE_URL as string) ||
  "https://uyzsqiskbqtpljmyymhs.supabase.co";
const superadminKey =
  (import.meta.env.VITE_SUPERADMIN_SUPABASE_PUBLISHABLE_KEY as string) ||
  "sb_publishable_7zjefOAK3yqQnUT6zXilaw_GQAJHNtP";

export const SUPERADMIN_ORG_NAME = "Poise on Paper";

/**
 * Secondary Supabase client targeting the Superadmin Executive HQ project.
 * Auth persistence is disabled so it never collides with the primary auth client.
 */
export const superadminSupabase = createClient(superadminUrl, superadminKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
});

const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

function getManilaDateParts(isoInput?: string) {
  const dt = isoInput ? new Date(isoInput) : new Date();
  const safeDate = Number.isNaN(dt.getTime()) ? new Date() : dt;

  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });

  const parts = Object.fromEntries(fmt.formatToParts(safeDate).map((p) => [p.type, p.value]));
  const year = Number(parts.year);
  const month = Number(parts.month);
  const day = parts.day;
  const hour = parts.hour === "24" ? "00" : parts.hour;
  const date = `${parts.year}-${parts.month}-${day}`;
  const timestamp = `${hour}:${parts.minute}:${parts.second}`;
  const quarter = `Q${Math.ceil(month / 3)}` as "Q1" | "Q2" | "Q3" | "Q4";
  const month_label = MONTH_LABELS[Math.max(0, Math.min(11, month - 1))];

  return { date, timestamp, year, quarter, month, month_label };
}

function resolveRegion(city?: string, province?: string, customerRegion?: string): string {
  if (customerRegion && customerRegion.trim()) return customerRegion.trim();
  const loc = `${city || ""} ${province || ""}`.toLowerCase();
  if (
    loc.includes("metro manila") ||
    loc.includes("ncr") ||
    loc.includes("makati") ||
    loc.includes("taguig") ||
    loc.includes("quezon city") ||
    loc.includes("pasig") ||
    loc.includes("mandaluyong") ||
    loc.includes("manila")
  ) {
    return "NCR";
  }
  if (loc.includes("cebu")) return "Central Visayas";
  if (loc.includes("davao")) return "Davao Region";
  if (
    loc.includes("cavite") ||
    loc.includes("laguna") ||
    loc.includes("rizal") ||
    loc.includes("batangas") ||
    loc.includes("quezon")
  ) {
    return "CALABARZON";
  }
  if (loc.includes("iloilo") || loc.includes("bacolod") || loc.includes("negros")) {
    return "Western Visayas";
  }
  if (loc.includes("baguio") || loc.includes("benguet")) return "CAR";
  if (loc.includes("pampanga") || loc.includes("bulacan") || loc.includes("clark")) {
    return "Central Luzon";
  }
  return "NCR";
}

function mapSegment(segment?: Customer["segment"]): "VIP Patron" | "Returning" | "First-Time" {
  if (segment === "VIP") return "VIP Patron";
  if (segment === "Returning") return "Returning";
  return "First-Time";
}

function mapPaymentMethod(
  method?: Order["payment_method"]
): "GCash" | "Credit Card" | "Bank Transfer" | "Cash on Delivery" {
  if (method === "GCash") return "GCash";
  if (method === "Cash on Delivery") return "Cash on Delivery";
  if (method === "MariBank QR" || method === "LANDBANK QR") return "Bank Transfer";
  return "Credit Card";
}

function toStgProductRow(product: Product) {
  const unitPrice = Number(product.sale_price ?? product.price ?? 0);
  return {
    id: product.product_id,
    sku: product.sku,
    name: product.name,
    org: SUPERADMIN_ORG_NAME,
    category: product.product_type || "Journal",
    unit_price: unitPrice,
    unit_cost: Math.round(unitPrice * 0.4),
    stock: Math.max(0, Number(product.units_on_hand ?? 0)),
    reorder_point: Number(product.reorder_level ?? 12),
    source: "Org Sync",
    added_at: product.created_at || new Date().toISOString(),
  };
}

/**
 * Upsert a product into BOTH Poise Primary `stg_products` and Superadmin HQ `stg_products`.
 */
export async function syncProductToSuperadmin(product: Product): Promise<void> {
  const row = toStgProductRow(product);
  try {
    const [primRes, hqRes] = await Promise.all([
      supabase.from("stg_products").upsert(row, { onConflict: "id" }),
      superadminSupabase.from("stg_products").upsert(row, { onConflict: "id" }),
    ]);

    if (primRes.error) {
      console.warn("[Primary Sync] stg_products upsert error:", primRes.error.message);
    }
    if (hqRes.error) {
      console.warn("[Superadmin Sync] stg_products upsert error:", hqRes.error.message);
    }
  } catch (err) {
    console.warn("[Superadmin Sync] stg_products network error:", err);
  }
}

/**
 * Batch-upsert the entire active catalog into BOTH Primary & HQ `stg_products`.
 */
export async function syncAllProductsToSuperadmin(products: Product[]): Promise<void> {
  if (!products || products.length === 0) return;
  try {
    for (let i = 0; i < products.length; i += 50) {
      const batch = products.slice(i, i + 50).map(toStgProductRow);
      const [primRes, hqRes] = await Promise.all([
        supabase.from("stg_products").upsert(batch, { onConflict: "id" }),
        superadminSupabase.from("stg_products").upsert(batch, { onConflict: "id" }),
      ]);
      if (primRes.error) {
        console.warn("[Primary Sync] stg_products batch upsert error:", primRes.error.message);
      }
      if (hqRes.error) {
        console.warn("[Superadmin Sync] stg_products batch upsert error:", hqRes.error.message);
      }
    }
  } catch (err) {
    console.warn("[Superadmin Sync] stg_products batch network error:", err);
  }
}

/**
 * Remove a deleted product from BOTH Primary & HQ `stg_products`.
 */
export async function deleteProductFromSuperadmin(productId: string): Promise<void> {
  try {
    const [primRes, hqRes] = await Promise.all([
      supabase.from("stg_products").delete().eq("id", productId).eq("org", SUPERADMIN_ORG_NAME),
      superadminSupabase.from("stg_products").delete().eq("id", productId).eq("org", SUPERADMIN_ORG_NAME),
    ]);
    if (primRes.error) {
      console.warn("[Primary Sync] stg_products delete error:", primRes.error.message);
    }
    if (hqRes.error) {
      console.warn("[Superadmin Sync] stg_products delete error:", hqRes.error.message);
    }
  } catch (err) {
    console.warn("[Superadmin Sync] stg_products delete network error:", err);
  }
}

/**
 * Sync non-sale inventory adjustments (restock, damage, return restock) to BOTH Primary & HQ `stg_products` + `stg_stock_movements`.
 */
export async function syncStockAdjustmentToSuperadmin(
  product: Product,
  delta: number,
  reason: string,
  ref: string
): Promise<void> {
  try {
    const { date, timestamp } = getManilaDateParts();
    const prodRow = toStgProductRow(product);
    const mvId = `pop-mv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const mvRow = {
      id: mvId,
      date,
      timestamp,
      product_id: product.product_id,
      product: product.name,
      org: SUPERADMIN_ORG_NAME,
      delta,
      reason,
      ref,
    };

    const [pProdRes, hProdRes, pMvRes, hMvRes] = await Promise.all([
      supabase.from("stg_products").upsert(prodRow, { onConflict: "id" }),
      superadminSupabase.from("stg_products").upsert(prodRow, { onConflict: "id" }),
      supabase.from("stg_stock_movements").insert(mvRow),
      superadminSupabase.from("stg_stock_movements").insert(mvRow),
    ]);

    if (pProdRes.error) console.warn("[Primary Sync] stg_products adjustment error:", pProdRes.error.message);
    if (hProdRes.error) console.warn("[Superadmin Sync] stg_products adjustment error:", hProdRes.error.message);
    if (pMvRes.error) console.warn("[Primary Sync] stg_stock_movements insert error:", pMvRes.error.message);
    if (hMvRes.error) console.warn("[Superadmin Sync] stg_stock_movements insert error:", hMvRes.error.message);
  } catch (err) {
    console.warn("[Superadmin Sync] stock adjustment error:", err);
  }
}

/**
 * Insert order line-items into `stg_sales_facts`, decrement `stg_products.stock`,
 * and record negative `delta` rows in `stg_stock_movements`.
 */
export async function syncOrderToSuperadmin(
  order: Order,
  products: Product[],
  customer?: Customer | null
): Promise<void> {
  try {
    if (order.status === "Cancelled") return;
    const items = order.items || [];
    if (items.length === 0) return;

    const { date, timestamp, year, quarter, month, month_label } = getManilaDateParts(order.created_at);
    const prodMap = new Map(products.map((p) => [p.product_id, p]));
    const city = order.shipping_address?.city || customer?.city || "Makati City";
    const region = resolveRegion(city, order.shipping_address?.province, customer?.region);
    const segment = mapSegment(customer?.segment);
    const paymentMethod = mapPaymentMethod(order.payment_method);

    const totalQty = items.reduce((sum, it) => sum + Math.max(1, Number(it.quantity || 1)), 0);
    const grossSales = Math.round(
      items.reduce(
        (sum, it) => sum + Number(it.unit_price || 0) * Math.max(1, Number(it.quantity || 1)),
        0
      ) * 100
    ) / 100;
    const totalOrderDiscount = Math.min(grossSales, Math.max(0, Number(order.discount_amount || 0)));
    const netRevenue = Math.max(0, Math.round((grossSales - totalOrderDiscount) * 100) / 100);
    const cost = Math.round(
      items.reduce(
        (sum, it) =>
          sum + Math.round(Number(it.unit_price || 0) * 0.4) * Math.max(1, Number(it.quantity || 1)),
        0
      ) * 100
    ) / 100;
    const profit = Math.round((netRevenue - cost) * 100) / 100;
    const firstItem = items[0];
    const matched = prodMap.get(firstItem.product_id);
    const avgUnitPrice = totalQty > 0 ? Math.round((grossSales / totalQty) * 100) / 100 : 0;

    // Single consistent order-level grain across both Poise DB and HQ DB
    const salesFactRow = {
      id: `pop-ord-${order.order_number}`,
      order_number: order.order_number,
      date,
      timestamp,
      year,
      quarter,
      month,
      month_label,
      org: SUPERADMIN_ORG_NAME,
      product_id: firstItem.product_id,
      product:
        items.length === 1
          ? firstItem.product_name || matched?.name || "Journal"
          : `${firstItem.product_name || matched?.name || "Journal"} (+${items.length - 1} more)`,
      category: matched?.product_type || "Journal",
      region,
      city,
      customer: order.customer_name || customer?.full_name || "Atelier Customer",
      segment,
      payment_method: paymentMethod,
      qty: totalQty,
      unit_price: avgUnitPrice,
      discount: totalOrderDiscount,
      cost,
      gross_sales: grossSales,
      net_revenue: netRevenue,
      profit,
      returned: order.status === "Refunded",
    };

    const [primSalesRes, hqSalesRes] = await Promise.all([
      supabase.from("stg_sales_facts").upsert(salesFactRow, { onConflict: "id" }),
      superadminSupabase.from("stg_sales_facts").upsert(salesFactRow, { onConflict: "id" }),
    ]);

    if (primSalesRes.error) {
      console.warn("[Primary Sync] stg_sales_facts insert error:", primSalesRes.error.message);
    }
    if (hqSalesRes.error) {
      console.warn("[Superadmin Sync] stg_sales_facts insert error:", hqSalesRes.error.message);
    }

    // Group quantities per product_id so multiple variants of the same SKU decrement accurately
    const qtyByProduct = new Map<string, { qty: number; name: string }>();
    for (const item of items) {
      const qty = Math.max(1, Number(item.quantity || 1));
      const matched = prodMap.get(item.product_id);
      const prev = qtyByProduct.get(item.product_id);
      qtyByProduct.set(item.product_id, {
        qty: (prev?.qty || 0) + qty,
        name: item.product_name || matched?.name || "Journal",
      });
    }

    for (const [productId, info] of qtyByProduct.entries()) {
      const { data: existingStg } = await superadminSupabase
        .from("stg_products")
        .select("id, stock")
        .eq("id", productId)
        .maybeSingle();

      const matched = prodMap.get(productId);
      if (existingStg) {
        const nextStock = Math.max(0, Number(existingStg.stock || 0) - info.qty);
        const [pUpd, hUpd] = await Promise.all([
          supabase.from("stg_products").update({ stock: nextStock }).eq("id", productId),
          superadminSupabase.from("stg_products").update({ stock: nextStock }).eq("id", productId),
        ]);
        if (pUpd.error) console.warn("[Primary Sync] stg_products decrement error:", pUpd.error.message);
        if (hUpd.error) console.warn("[Superadmin Sync] stg_products decrement error:", hUpd.error.message);
      } else if (matched) {
        const upsRow = {
          ...toStgProductRow(matched),
          stock: Math.max(0, Number(matched.units_on_hand ?? 0) - info.qty),
        };
        const [pUps, hUps] = await Promise.all([
          supabase.from("stg_products").upsert(upsRow, { onConflict: "id" }),
          superadminSupabase.from("stg_products").upsert(upsRow, { onConflict: "id" }),
        ]);
        if (pUps.error) console.warn("[Primary Sync] stg_products upsert-on-sale error:", pUps.error.message);
        if (hUps.error) console.warn("[Superadmin Sync] stg_products upsert-on-sale error:", hUps.error.message);
      }
    }

    const movementRows = items.map((item, idx) => {
      const qty = Math.max(1, Number(item.quantity || 1));
      const matched = prodMap.get(item.product_id);
      return {
        id: `pop-mv-${order.order_number}-${idx + 1}`,
        date,
        timestamp,
        product_id: item.product_id,
        product: item.product_name || matched?.name || "Journal",
        org: SUPERADMIN_ORG_NAME,
        delta: -qty,
        reason: "Sale",
        ref: order.order_number,
      };
    });

    const [pMvRes, hMvRes] = await Promise.all([
      supabase.from("stg_stock_movements").upsert(movementRows, { onConflict: "id" }),
      superadminSupabase.from("stg_stock_movements").upsert(movementRows, { onConflict: "id" }),
    ]);

    if (pMvRes.error) {
      console.warn("[Primary Sync] stg_stock_movements insert error:", pMvRes.error.message);
    }
    if (hMvRes.error) {
      console.warn("[Superadmin Sync] stg_stock_movements insert error:", hMvRes.error.message);
    }
  } catch (err) {
    console.warn("[Superadmin Sync] order sync error:", err);
  }
}

/**
 * Mark returned line items in BOTH Primary & Superadmin HQ `stg_sales_facts`.
 */
export async function syncReturnToSuperadmin(orderNumber: string, productId: string): Promise<void> {
  try {
    const [pRes, hRes] = await Promise.all([
      supabase
        .from("stg_sales_facts")
        .update({ returned: true })
        .eq("org", SUPERADMIN_ORG_NAME)
        .eq("order_number", orderNumber)
        .eq("product_id", productId),
      superadminSupabase
        .from("stg_sales_facts")
        .update({ returned: true })
        .eq("org", SUPERADMIN_ORG_NAME)
        .eq("order_number", orderNumber)
        .eq("product_id", productId),
    ]);

    if (pRes.error) {
      console.warn("[Primary Sync] stg_sales_facts return error:", pRes.error.message);
    }
    if (hRes.error) {
      console.warn("[Superadmin Sync] stg_sales_facts return error:", hRes.error.message);
    }
  } catch (err) {
    console.warn("[Superadmin Sync] return sync error:", err);
  }
}

export interface SuperadminRestockNote {
  id: string;
  org: string;
  product_id: string;
  product_name: string;
  sku: string;
  qty_needed: number;
  message: string;
  sender_email: string;
  status: "Pending" | "Supplier Contacted" | "Cleared";
  created_at: string;
}

const LOCAL_SUPPLIER_NOTES_KEY = "poise_hq_restock_notes_v1";

export function readLocalRestockNotes(): SuperadminRestockNote[] {
  try {
    const raw = localStorage.getItem(LOCAL_SUPPLIER_NOTES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveLocalRestockNotes(notes: SuperadminRestockNote[]) {
  try {
    localStorage.setItem(LOCAL_SUPPLIER_NOTES_KEY, JSON.stringify(notes));
  } catch {}
}

/**
 * Send a low/out-of-stock supplier restock alert from Poise on Paper to Superadmin HQ.
 */
export async function sendRestockAlertToSuperadmin(params: {
  product: Product;
  qtyNeeded: number;
  message: string;
  senderEmail: string;
}): Promise<SuperadminRestockNote> {
  const { date, timestamp } = getManilaDateParts();
  const noteObj: SuperadminRestockNote = {
    id: `restock-hq-${Date.now()}`,
    org: SUPERADMIN_ORG_NAME,
    product_id: params.product.product_id,
    product_name: params.product.name,
    sku: params.product.sku,
    qty_needed: Math.max(1, params.qtyNeeded),
    message: params.message.trim(),
    sender_email: params.senderEmail,
    status: "Pending",
    created_at: new Date().toISOString(),
  };

  const prev = readLocalRestockNotes();
  saveLocalRestockNotes([noteObj, ...prev]);

  try {
    // Attempt primary HQ restock notes table (if provisioned on Superadmin project)
    await superadminSupabase
      .from("org_restock_notes")
      .upsert(
        {
          id: noteObj.id,
          org: noteObj.org,
          product: noteObj.product_name,
          product_id: noteObj.product_id,
          sku: noteObj.sku,
          qty_needed: noteObj.qty_needed,
          message: noteObj.message,
          from_email: noteObj.sender_email,
          status: noteObj.status,
          created_at: noteObj.created_at,
        },
        { onConflict: "id" }
      )
      .then(() => null, () => null);

    // Also log into HQ stg_stock_movements so HQ notifications & ledger see the supplier request immediately
    await superadminSupabase
      .from("stg_stock_movements")
      .upsert(
        {
          id: `pop-req-${Date.now()}`,
          date,
          timestamp,
          product_id: params.product.product_id,
          product: `${params.product.name} (Need +${noteObj.qty_needed} pcs)`,
          org: SUPERADMIN_ORG_NAME,
          delta: 0,
          reason: `Supplier Restock Alert: ${noteObj.message}`,
          ref: `HQ-PO-${noteObj.id.slice(-5)}`,
        },
        { onConflict: "id" }
      )
      .then(() => null, () => null);
  } catch (err) {
    console.warn("[Superadmin Sync] restock alert notice:", err);
  }

  return noteObj;
}

/**
 * Fetch latest restock alert statuses from Superadmin HQ (`org_restock_notes`) and merge with local state.
 */
export async function fetchSuperadminRestockNotes(): Promise<SuperadminRestockNote[]> {
  const local = readLocalRestockNotes();
  try {
    const { data, error } = await superadminSupabase
      .from("org_restock_notes")
      .select("*")
      .eq("org", SUPERADMIN_ORG_NAME)
      .order("created_at", { ascending: false });

    if (!error && Array.isArray(data) && data.length > 0) {
      const map = new Map<string, SuperadminRestockNote>();
      local.forEach((n) => map.set(n.id, n));
      data.forEach((row: any) => {
        const id = row.id;
        if (!id) return;
        const normalizedStatus: SuperadminRestockNote["status"] =
          row.status === "Cleared"
            ? "Cleared"
            : row.status === "Supplier Contacted"
            ? "Supplier Contacted"
            : "Pending";
        const existing = map.get(id);
        map.set(id, {
          id,
          org: row.org || SUPERADMIN_ORG_NAME,
          product_id: row.product_id || existing?.product_id || "",
          product_name: row.product || row.product_name || existing?.product_name || "Journal",
          sku: row.sku || existing?.sku || "",
          qty_needed: Number(row.qty_needed ?? existing?.qty_needed ?? 50),
          message: row.message || existing?.message || "",
          sender_email: row.from_email || row.sender_email || existing?.sender_email || "",
          status: normalizedStatus,
          created_at: row.created_at || existing?.created_at || new Date().toISOString(),
        });
      });
      const merged = Array.from(map.values()).sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
      saveLocalRestockNotes(merged);
      return merged;
    }
  } catch {}
  return local;
}
