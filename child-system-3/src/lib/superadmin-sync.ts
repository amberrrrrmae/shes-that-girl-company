import { createClient } from '@supabase/supabase-js';
import { Order, PaymentMethod, Product, ProductCategory } from './types';

const SUPERADMIN_SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPERADMIN_SUPABASE_URL ||
  'https://uyzsqiskbqtpljmyymhs.supabase.co';

const SUPERADMIN_PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_SUPERADMIN_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_7zjefOAK3yqQnUT6zXilaw_GQAJHNtP';

export const SUPERADMIN_ORG = 'Fitte';

export const superadminSupabase = createClient(
  SUPERADMIN_SUPABASE_URL,
  SUPERADMIN_PUBLISHABLE_KEY,
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  }
);

const MONTH_LABELS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
] as const;

export function toSuperadminProductId(productId: string): string {
  return productId.startsWith('fit-') ? productId : `fit-${productId}`;
}

function toSku(product: Product): string {
  const slugPart = product.slug
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, 6)
    .toUpperCase();
  const idPart = product.id.replace(/[^a-zA-Z0-9]/g, '').slice(-3).toUpperCase();
  return `FIT-${slugPart}-${idPart}`;
}

function toTitleCategory(category: ProductCategory | string): string {
  if (!category) return 'Clothing';
  return category.charAt(0).toUpperCase() + category.slice(1).toLowerCase();
}

function estimateUnitCost(price: number): number {
  return Math.round(price * 0.42);
}

function mapPaymentMethod(
  method: PaymentMethod
): 'GCash' | 'Credit Card' | 'Bank Transfer' | 'Cash on Delivery' {
  switch (method) {
    case 'e_wallet':
      return 'GCash';
    case 'card':
      return 'Credit Card';
    case 'bank_transfer':
      return 'Bank Transfer';
    case 'cash_on_delivery':
    default:
      return 'Cash on Delivery';
  }
}

function mapProvinceToRegion(province: string): string {
  const p = province.trim().toLowerCase();
  if (p.includes('metro manila') || p === 'ncr') return 'Metro Manila';
  if (p.includes('cebu')) return 'Central Visayas';
  if (p.includes('davao')) return 'Davao Region';
  if (['cavite', 'laguna', 'rizal', 'batangas'].some((k) => p.includes(k))) return 'CALABARZON';
  if (['bulacan', 'pampanga'].some((k) => p.includes(k))) return 'Central Luzon';
  if (['iloilo', 'negros occidental'].some((k) => p.includes(k))) return 'Western Visayas';
  if (p.includes('benguet')) return 'CAR';
  if (p.includes('misamis oriental')) return 'Northern Mindanao';
  if (p.includes('zamboanga')) return 'Zamboanga Peninsula';
  if (p.includes('palawan')) return 'MIMAROPA';
  return province || 'Metro Manila';
}

export async function syncProductToSuperadmin(product: Product): Promise<void> {
  const row = {
    id: toSuperadminProductId(product.id),
    sku: toSku(product),
    name: product.name,
    org: SUPERADMIN_ORG,
    category: toTitleCategory(product.category),
    unit_price: product.price,
    unit_cost: estimateUnitCost(product.price),
    stock: product.stock,
    reorder_point: 10,
    source: 'Org Sync',
    added_at: new Date().toISOString(),
  };

  const { error } = await superadminSupabase
    .from('stg_products')
    .upsert(row, { onConflict: 'id' });

  if (error) {
    throw new Error(`Superadmin stg_products upsert failed: ${error.message}`);
  }
}

export async function deleteProductFromSuperadmin(productId: string): Promise<void> {
  const { error } = await superadminSupabase
    .from('stg_products')
    .delete()
    .eq('id', toSuperadminProductId(productId));

  if (error) {
    throw new Error(`Superadmin stg_products delete failed: ${error.message}`);
  }
}

export async function syncOrderToSuperadmin(
  order: Order,
  catalogProducts: Product[]
): Promise<void> {
  const now = new Date();
  const dateStr = order.order_date || now.toISOString().split('T')[0];
  const timestamp = now.toTimeString().slice(0, 8);
  const [yrRaw, moRaw] = dateStr.split('-');
  const year = Number(yrRaw) || now.getFullYear();
  const month = Number(moRaw) || now.getMonth() + 1;
  const quarter = `Q${Math.ceil(month / 3)}`;
  const monthLabel = MONTH_LABELS[month - 1] || 'Dec';
  const region = mapProvinceToRegion(order.province);
  const paymentMethod = mapPaymentMethod(order.payment_method);

  // Determine customer segment from prior Superadmin sales facts
  let segment: 'VIP Patron' | 'Returning' | 'First-Time' = 'First-Time';
  const { data: priorRows } = await superadminSupabase
    .from('stg_sales_facts')
    .select('order_number')
    .eq('customer', order.customer_name)
    .eq('org', SUPERADMIN_ORG);

  if (priorRows && priorRows.length > 0) {
    const distinctOrders = new Set(priorRows.map((r: { order_number: string }) => r.order_number));
    segment = distinctOrders.size >= 2 ? 'VIP Patron' : 'Returning';
  }

  for (let i = 0; i < order.items.length; i++) {
    const item = order.items[i];
    const prod = catalogProducts.find(
      (p) => p.slug === item.product_slug || p.id === item.product_id
    );
    const stgProdId = toSuperadminProductId(prod?.id || item.product_id);

    // Check existing stg_products row for authoritative unit_cost & stock
    const { data: existingStg } = await superadminSupabase
      .from('stg_products')
      .select('id, stock, unit_cost')
      .eq('id', stgProdId)
      .maybeSingle();

    const unitPrice = prod?.price ?? item.unit_price;
    const unitCost =
      typeof existingStg?.unit_cost === 'number'
        ? existingStg.unit_cost
        : estimateUnitCost(unitPrice);
    const qty = item.quantity;
    const grossSales = unitPrice * qty;
    const discount = 0;
    const netRevenue = grossSales - discount;
    const cost = unitCost * qty;
    const profit = netRevenue - cost;

    const deterministicFactId = `sf-${order.order_number}-${i + 1}`;
    const deterministicMovId = `mv-${order.order_number}-${i + 1}`;

    // Idempotency guard: skip if this order line was already synced to HQ
    const { data: existingFact } = await superadminSupabase
      .from('stg_sales_facts')
      .select('id')
      .eq('order_number', order.order_number)
      .eq('product_id', stgProdId)
      .eq('org', SUPERADMIN_ORG)
      .maybeSingle();

    if (existingFact) {
      continue;
    }

    const factRow = {
      id: deterministicFactId,
      order_number: order.order_number,
      date: dateStr,
      timestamp,
      year,
      quarter,
      month,
      month_label: monthLabel,
      org: SUPERADMIN_ORG,
      product_id: stgProdId,
      product: item.name,
      category: toTitleCategory(item.category),
      region,
      city: order.city,
      customer: order.customer_name,
      segment,
      payment_method: paymentMethod,
      qty,
      unit_price: unitPrice,
      discount,
      cost,
      gross_sales: grossSales,
      net_revenue: netRevenue,
      profit,
      returned: false,
    };

    const { error: factErr } = await superadminSupabase
      .from('stg_sales_facts')
      .upsert(factRow, { onConflict: 'id', ignoreDuplicates: true });

    if (factErr) {
      throw new Error(`Superadmin stg_sales_facts insert failed: ${factErr.message}`);
    }

    // Decrement stg_products.stock (or upsert if product was not yet synced)
    const baseStock =
      typeof existingStg?.stock === 'number'
        ? existingStg.stock
        : prod?.stock ?? qty;
    const nextStock = Math.max(0, baseStock - qty);

    if (existingStg) {
      const { error: stockErr } = await superadminSupabase
        .from('stg_products')
        .update({ stock: nextStock })
        .eq('id', stgProdId);
      if (stockErr) {
        throw new Error(`Superadmin stg_products stock decrement failed: ${stockErr.message}`);
      }
    } else if (prod) {
      await syncProductToSuperadmin({ ...prod, stock: nextStock });
    }

    // Insert negative delta row into stg_stock_movements (idempotent)
    const movementRow = {
      id: deterministicMovId,
      date: dateStr,
      timestamp,
      product_id: stgProdId,
      product: item.name,
      org: SUPERADMIN_ORG,
      delta: -qty,
      reason: 'Sale',
      ref: order.order_number,
    };

    const { error: mvErr } = await superadminSupabase
      .from('stg_stock_movements')
      .upsert(movementRow, { onConflict: 'id', ignoreDuplicates: true });

    if (mvErr) {
      throw new Error(`Superadmin stg_stock_movements insert failed: ${mvErr.message}`);
    }
  }
}
