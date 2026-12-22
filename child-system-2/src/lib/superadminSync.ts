import { createClient } from '@supabase/supabase-js';
import { Order, Product } from '../types';

const SUPERADMIN_URL = 'https://uyzsqiskbqtpljmyymhs.supabase.co';
const SUPERADMIN_KEY = 'sb_publishable_7zjefOAK3yqQnUT6zXilaw_GQAJHNtP';
const ORG_NAME = 'Allure';

export const superadminSupabase = createClient(SUPERADMIN_URL, SUPERADMIN_KEY);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

function getManilaDateParts(iso?: string) {
  const d = iso ? new Date(iso) : new Date();
  const valid = Number.isNaN(d.getTime()) ? new Date() : d;
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(valid);

  const pick = (type: string) => parts.find(p => p.type === type)?.value || '00';
  const year = Number(pick('year'));
  const month = Number(pick('month'));
  const day = pick('day');
  const hour = pick('hour') === '24' ? '00' : pick('hour');
  const minute = pick('minute');
  const second = pick('second');
  const quarter = `Q${Math.floor((month - 1) / 3) + 1}`;
  const month_label = MONTHS[month - 1] || 'Jan';

  return {
    date: `${year}-${String(month).padStart(2, '0')}-${day}`,
    timestamp: `${hour}:${minute}:${second}`,
    year,
    quarter,
    month,
    month_label,
  };
}

function mapSegment(seg?: string, tier?: string): 'VIP Patron' | 'Returning' | 'First-Time' {
  const s = (seg || '').toLowerCase();
  const t = (tier || '').toLowerCase();
  if (s.includes('vip') || t === 'plum') return 'VIP Patron';
  if (s.includes('loyal') || t === 'rose') return 'Returning';
  return 'First-Time';
}

function mapPaymentMethod(pm?: string): 'GCash' | 'Credit Card' | 'Bank Transfer' | 'Cash on Delivery' {
  const p = (pm || '').toLowerCase();
  if (p.includes('maribank') || p.includes('landbank') || p.includes('bank')) return 'Bank Transfer';
  if (p.includes('card')) return 'Credit Card';
  if (p.includes('cash') || p.includes('cod') || p.includes('pick')) return 'Cash on Delivery';
  return 'GCash';
}

function productToStgRow(p: Product, stockOverride?: number) {
  const unitPrice = Number(p.sale_price && p.sale_price > 0 ? p.sale_price : p.price || 0);
  const unitCost = Number(p.cost || Math.round(Number(p.price || unitPrice) * 0.45));
  return {
    id: String(p.id),
    sku: p.sku || `SKU-${p.id}`,
    name: p.name,
    org: ORG_NAME,
    category: p.category,
    unit_price: unitPrice,
    unit_cost: unitCost,
    stock: Number(stockOverride !== undefined ? stockOverride : p.stock ?? 0),
    reorder_point: Number(p.reorder_level ?? 10),
    source: 'Org Sync',
    added_at: new Date().toISOString(),
  };
}

/**
 * Upserts a single Allure product into the Superadmin BI `stg_products` table.
 */
export async function syncProductToSuperadmin(p: Product) {
  const row = productToStgRow(p);
  const { error } = await superadminSupabase.from('stg_products').upsert(row, { onConflict: 'id' });
  if (error) {
    console.error('[Superadmin stg_products]', error.message);
  }
}

/**
 * Recalculates line totals, inserts facts into `stg_sales_facts`,
 * decrements `stg_products.stock`, and logs negative `stg_stock_movements`.
 */
export async function syncOrderToSuperadmin(
  order: Order,
  catalogProducts: Product[],
  customerSegment?: string,
  customerTier?: string,
  options?: { decrementStock?: boolean }
) {
  const decrementStock = options?.decrementStock !== false;
  const dt = getManilaDateParts(order.placed_at);
  const segment = mapSegment(customerSegment, customerTier);
  const paymentMethod = mapPaymentMethod(order.payment_method);
  const customerName = order.customer_name || order.user_email;

  const computedLines = (order.items || []).map((item, idx) => {
    const prod = catalogProducts.find(p => String(p.id) === String(item.product_id));
    const qty = Math.max(1, Number(item.quantity || 1));
    const unitPrice = prod
      ? Number(prod.sale_price && prod.sale_price > 0 ? prod.sale_price : prod.price || 0)
      : Number(item.unit_price || 0);
    const unitCost = prod
      ? Number(prod.cost || Math.round(Number(prod.price || unitPrice) * 0.45))
      : Number(item.unit_cost || Math.round(unitPrice * 0.45));
    const grossSales = unitPrice * qty;
    return { idx, item, prod, qty, unitPrice, unitCost, grossSales };
  });

  const recalcSubtotal = computedLines.reduce((acc, l) => acc + l.grossSales, 0);
  const totalDiscount = Number(order.discount || 0);

  const isCancelledOrRefunded =
    order.status === 'Cancelled' || order.return_status === 'Refunded';

  const factRows = computedLines.map(({ idx, item, prod, qty, unitPrice, unitCost, grossSales }) => {
    const lineDiscount =
      recalcSubtotal > 0 ? Math.round((grossSales / recalcSubtotal) * totalDiscount) : 0;
    const netRevenue = Math.max(0, grossSales - lineDiscount);
    const cost = unitCost * qty;
    const profit = netRevenue - cost;
    return {
      id: `alr-${order.order_number}-${idx}`,
      order_number: order.order_number,
      date: dt.date,
      timestamp: dt.timestamp,
      year: dt.year,
      quarter: dt.quarter,
      month: dt.month,
      month_label: dt.month_label,
      org: ORG_NAME,
      product_id: String(item.product_id),
      product: prod?.name || item.name,
      category: prod?.category || item.category,
      region: order.region,
      city: order.city,
      customer: customerName,
      segment,
      payment_method: paymentMethod,
      qty,
      unit_price: unitPrice,
      discount: lineDiscount,
      cost,
      gross_sales: grossSales,
      net_revenue: netRevenue,
      profit,
      returned: isCancelledOrRefunded,
    };
  });

  if (factRows.length > 0) {
    const { error: factErr } = await superadminSupabase
      .from('stg_sales_facts')
      .upsert(factRows, { onConflict: 'id' });
    if (factErr) {
      console.error('[Superadmin stg_sales_facts]', factErr.message);
    }
  }

  const movementRows = computedLines.map(({ idx, item, prod, qty }) => ({
    id: `alr-sm-${order.order_number}-${idx}`,
    date: dt.date,
    timestamp: dt.timestamp,
    product_id: String(item.product_id),
    product: prod?.name || item.name,
    org: ORG_NAME,
    delta: -qty,
    reason: 'Sale',
    ref: order.order_number,
  }));

  if (movementRows.length > 0) {
    const { error: movErr } = await superadminSupabase
      .from('stg_stock_movements')
      .upsert(movementRows, { onConflict: 'id' });
    if (movErr) {
      console.error('[Superadmin stg_stock_movements]', movErr.message);
    }
  }

  if (decrementStock) {
    for (const { item, prod, qty } of computedLines) {
      if (prod) {
        const nextStock = Math.max(0, Number(prod.stock ?? 0) - qty);
        const { error: stgProdErr } = await superadminSupabase
          .from('stg_products')
          .upsert(productToStgRow(prod, nextStock), { onConflict: 'id' });
        if (stgProdErr) {
          console.error('[Superadmin stg_products stock]', stgProdErr.message);
        }
      } else {
        const { data: existing } = await superadminSupabase
          .from('stg_products')
          .select('stock')
          .eq('id', String(item.product_id))
          .maybeSingle();
        if (existing) {
          const nextStock = Math.max(0, Number(existing.stock ?? 0) - qty);
          await superadminSupabase
            .from('stg_products')
            .update({ stock: nextStock })
            .eq('id', String(item.product_id));
        }
      }
    }
  }
}

export async function deleteProductFromSuperadmin(productId: string) {
  await superadminSupabase.from('stg_products').delete().eq('id', String(productId));
}

export async function notifyHqRestock(payload: {
  id: string;
  product_id: string;
  product_name: string;
  qty: number;
  note: string;
}) {
  const dt = getManilaDateParts();
  try {
    await superadminSupabase.from('stg_stock_movements').upsert(
      {
        id: `alr-rq-${payload.id}`,
        date: dt.date,
        timestamp: dt.timestamp,
        product_id: payload.product_id,
        product: payload.product_name,
        org: ORG_NAME,
        delta: payload.qty,
        reason: `HQ Restock Request: ${payload.note.slice(0, 80)}`,
        ref: payload.id,
      },
      { onConflict: 'id' }
    );
  } catch {
    // non-fatal
  }
  try {
    await superadminSupabase.from('org_restock_notes').upsert(
      {
        id: payload.id,
        org: ORG_NAME,
        product_id: payload.product_id,
        product_name: payload.product_name,
        qty: payload.qty,
        note: payload.note,
        status: 'Pending',
        created_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );
  } catch {
    // table may not exist on all environments
  }
}

export async function checkHqRestockReplies() {
  try {
    const { data, error } = await superadminSupabase
      .from('org_restock_notes')
      .select('id, status')
      .eq('org', ORG_NAME);
    if (!error && Array.isArray(data)) {
      return data as { id: string; status: 'Pending' | 'Supplier Contacted' | 'Cleared' }[];
    }
  } catch {
    // ignore
  }
  return null;
}

export async function markFactReturnedInHq(orderNumber: string, productId: string) {
  try {
    await superadminSupabase
      .from('stg_sales_facts')
      .update({ returned: true })
      .eq('org', ORG_NAME)
      .eq('order_number', orderNumber)
      .eq('product_id', productId);
  } catch {
    // ignore
  }
}

export async function markOrderReturnedInHq(orderNumber: string) {
  try {
    const { error } = await superadminSupabase
      .from('stg_sales_facts')
      .update({ returned: true })
      .eq('org', ORG_NAME)
      .eq('order_number', orderNumber);
    if (error) {
      console.error('[Superadmin markOrderReturnedInHq]', error.message);
    }
  } catch {
    // ignore
  }
}
