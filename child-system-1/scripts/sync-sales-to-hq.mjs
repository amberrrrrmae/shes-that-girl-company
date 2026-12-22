import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { createClient } from '@supabase/supabase-js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const primaryUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const primarySecret = process.env.SUPABASE_SECRET_KEY;
const hqUrl = process.env.VITE_SUPERADMIN_SUPABASE_URL || 'https://uyzsqiskbqtpljmyymhs.supabase.co';
const hqKey = process.env.VITE_SUPERADMIN_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_7zjefOAK3yqQnUT6zXilaw_GQAJHNtP';

if (!primaryUrl || !primarySecret) {
  console.error('Missing SUPABASE_URL or SUPABASE_SECRET_KEY in .env');
  process.exit(1);
}

const primary = createClient(primaryUrl, primarySecret, { auth: { persistSession: false } });
const hq = createClient(hqUrl, hqKey, { auth: { persistSession: false } });

const ORG_NAME = 'Poise on Paper';
const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function getManilaParts(isoInput) {
  const dt = isoInput ? new Date(isoInput) : new Date();
  const safe = Number.isNaN(dt.getTime()) ? new Date() : dt;
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const parts = Object.fromEntries(fmt.formatToParts(safe).map((p) => [p.type, p.value]));
  const year = Number(parts.year);
  const month = Number(parts.month);
  const hour = parts.hour === '24' ? '00' : parts.hour;
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    timestamp: `${hour}:${parts.minute}:${parts.second}`,
    year,
    quarter: `Q${Math.ceil(month / 3)}`,
    month,
    month_label: MONTH_LABELS[Math.max(0, Math.min(11, month - 1))],
  };
}

function resolveRegion(city, province, customerRegion) {
  if (customerRegion && customerRegion.trim()) return customerRegion.trim();
  const loc = `${city || ''} ${province || ''}`.toLowerCase();
  if (loc.includes('metro manila') || loc.includes('ncr') || loc.includes('makati') || loc.includes('taguig') || loc.includes('quezon city') || loc.includes('pasig') || loc.includes('mandaluyong') || loc.includes('manila')) return 'NCR';
  if (loc.includes('cebu')) return 'Central Visayas';
  if (loc.includes('davao')) return 'Davao Region';
  if (loc.includes('cavite') || loc.includes('laguna') || loc.includes('rizal') || loc.includes('batangas') || loc.includes('quezon')) return 'CALABARZON';
  if (loc.includes('iloilo') || loc.includes('bacolod') || loc.includes('negros')) return 'Western Visayas';
  if (loc.includes('baguio') || loc.includes('benguet')) return 'CAR';
  if (loc.includes('pampanga') || loc.includes('bulacan') || loc.includes('clark')) return 'Central Luzon';
  return 'NCR';
}

function mapSegment(segment) {
  if (segment === 'VIP') return 'VIP Patron';
  if (segment === 'Returning') return 'Returning';
  return 'First-Time';
}

function mapPaymentMethod(method) {
  if (method === 'GCash') return 'GCash';
  if (method === 'Cash on Delivery') return 'Cash on Delivery';
  return 'Credit Card';
}

async function main() {
  // 1. Delete old "sf-*" placeholder sales facts and "mv-*" placeholder stock movements for Poise on Paper in HQ
  const { error: delSfErr } = await hq
    .from('stg_sales_facts')
    .delete()
    .eq('org', ORG_NAME)
    .like('id', 'sf-%');

  if (delSfErr) {
    throw new Error(`[HQ Delete sf-* Error] ${delSfErr.message} (${delSfErr.code || ''})`);
  }

  const { error: delMvErr } = await hq
    .from('stg_stock_movements')
    .delete()
    .eq('org', ORG_NAME)
    .like('id', 'mv-%');

  if (delMvErr) {
    throw new Error(`[HQ Delete mv-* Error] ${delMvErr.message} (${delMvErr.code || ''})`);
  }

  // 2. Fetch real live Poise on Paper datasets from primary Supabase
  const [prodRes, ordRes, oiRes, custRes, retRes, invRes] = await Promise.all([
    primary.from('products').select('*'),
    primary.from('orders').select('*').order('created_at', { ascending: false }),
    primary.from('order_items').select('*'),
    primary.from('customers').select('*'),
    primary.from('return_requests').select('order_id, product_id'),
    primary.from('inventory_movements').select('*').order('created_at', { ascending: false }),
  ]);

  for (const [label, res] of [['products', prodRes], ['orders', ordRes], ['order_items', oiRes], ['customers', custRes], ['return_requests', retRes], ['inventory_movements', invRes]]) {
    if (res.error) throw new Error(`[Primary Fetch ${label}] ${res.error.message}`);
  }

  const products = prodRes.data || [];
  const orders = ordRes.data || [];
  const orderItems = oiRes.data || [];
  const customers = custRes.data || [];
  const returns = retRes.data || [];
  const invMovements = invRes.data || [];

  const prodMap = new Map(products.map((p) => [p.product_id, p]));
  const custById = new Map(customers.map((c) => [c.customer_id, c]));
  const custByEmail = new Map(customers.map((c) => [String(c.email || '').toLowerCase(), c]));
  const returnedPairs = new Set(returns.map((r) => `${r.order_id}::${r.product_id}`));

  const itemsByOrder = new Map();
  for (const oi of orderItems) {
    const arr = itemsByOrder.get(oi.order_id) || [];
    arr.push(oi);
    itemsByOrder.set(oi.order_id, arr);
  }

  // 3. Upsert all 76 products to HQ stg_products
  const stgProdRows = products.map((p) => {
    const unitPrice = Number(p.sale_price ?? p.price ?? 0);
    return {
      id: p.product_id,
      sku: p.sku,
      name: p.name,
      org: ORG_NAME,
      category: p.product_type || 'Journal',
      unit_price: unitPrice,
      unit_cost: Math.round(unitPrice * 0.4),
      stock: Math.max(0, Number(p.units_on_hand ?? 0)),
      reorder_point: Number(p.reorder_level ?? 12),
      source: 'Org Sync',
      added_at: p.created_at || new Date().toISOString(),
    };
  });

  for (let i = 0; i < stgProdRows.length; i += 40) {
    const { error } = await hq.from('stg_products').upsert(stgProdRows.slice(i, i + 40), { onConflict: 'id' });
    if (error) throw new Error(`[HQ stg_products Upsert] ${error.message}`);
  }

  // 4. Build and upsert real Poise stg_sales_facts rows with "pop-" prefix
  const salesFactRows = [];
  for (const ord of orders) {
    if (ord.status === 'Cancelled') continue;
    const lines = itemsByOrder.get(ord.order_id) || [];
    if (lines.length === 0) continue;

    const { date, timestamp, year, quarter, month, month_label } = getManilaParts(ord.created_at);
    const cust = custById.get(ord.customer_id) || custByEmail.get(String(ord.customer_email || '').toLowerCase());
    const addr = ord.shipping_address || {};
    const city = addr.city || cust?.city || 'Makati City';
    const region = resolveRegion(city, addr.province, cust?.region);
    const segment = mapSegment(cust?.segment);
    const paymentMethod = mapPaymentMethod(ord.payment_method);

    const totalItemGross = lines.reduce(
      (sum, it) => sum + Number(it.unit_price || 0) * Math.max(1, Number(it.quantity || 1)),
      0
    );
    const totalOrderDiscount = Math.max(0, Number(ord.discount_amount || 0));
    let remainingDiscount = totalOrderDiscount;

    lines.forEach((item, idx) => {
      const qty = Math.max(1, Number(item.quantity || 1));
      const unitPrice = Number(item.unit_price || 0);
      const grossSales = Math.round(unitPrice * qty * 100) / 100;

      let itemDiscount = 0;
      if (totalOrderDiscount > 0 && totalItemGross > 0) {
        if (idx === lines.length - 1) {
          itemDiscount = Math.min(grossSales, Math.round(remainingDiscount * 100) / 100);
        } else {
          itemDiscount = Math.min(grossSales, Math.round(((grossSales / totalItemGross) * totalOrderDiscount) * 100) / 100);
          remainingDiscount = Math.max(0, remainingDiscount - itemDiscount);
        }
      }

      const netRevenue = Math.max(0, Math.round((grossSales - itemDiscount) * 100) / 100);
      const unitCost = Math.round(unitPrice * 0.4);
      const cost = Math.round(unitCost * qty * 100) / 100;
      const profit = Math.round((netRevenue - cost) * 100) / 100;
      const matched = prodMap.get(item.product_id);
      const isReturned =
        ord.status === 'Refunded' ||
        ord.status === 'Return requested' ||
        returnedPairs.has(`${ord.order_id}::${item.product_id}`);

      salesFactRows.push({
        id: `pop-${item.order_item_id}`,
        order_number: ord.order_number,
        date,
        timestamp,
        year,
        quarter,
        month,
        month_label,
        org: ORG_NAME,
        product_id: item.product_id,
        product: item.product_name || matched?.name || 'Journal',
        category: matched?.product_type || 'Journal',
        region,
        city,
        customer: ord.customer_name || cust?.full_name || 'Atelier Customer',
        segment,
        payment_method: paymentMethod,
        qty,
        unit_price: unitPrice,
        discount: itemDiscount,
        cost,
        gross_sales: grossSales,
        net_revenue: netRevenue,
        profit,
        returned: isReturned,
      });
    });
  }

  for (let i = 0; i < salesFactRows.length; i += 40) {
    const { error } = await hq.from('stg_sales_facts').upsert(salesFactRows.slice(i, i + 40), { onConflict: 'id' });
    if (error) throw new Error(`[HQ stg_sales_facts Upsert] ${error.message}`);
  }

  // 5. Upsert real Poise inventory_movements into HQ stg_stock_movements with "pop-" prefix
  const reasonMap = { received: 'Restock', sold: 'Sale', damaged: 'Damage', returned: 'Return Restock', adjusted: 'Adjustment' };
  const stgMvRows = invMovements.map((m) => {
    const { date, timestamp } = getManilaParts(m.created_at);
    return {
      id: `pop-${m.movement_id}`,
      date,
      timestamp,
      product_id: m.product_id,
      product: m.product_name,
      org: ORG_NAME,
      delta: Number(m.quantity || 0),
      reason: reasonMap[m.type] || 'Adjustment',
      ref: m.reference_id || m.reason || 'POISE-SYNC',
    };
  });

  for (let i = 0; i < stgMvRows.length; i += 40) {
    const { error } = await hq.from('stg_stock_movements').upsert(stgMvRows.slice(i, i + 40), { onConflict: 'id' });
    if (error) throw new Error(`[HQ stg_stock_movements Upsert] ${error.message}`);
  }

  // 6. Verify live HQ counts
  const [{ count: sfLeft }, { count: popSalesCnt }, { count: popProdCnt }, { count: popMvCnt }] = await Promise.all([
    hq.from('stg_sales_facts').select('*', { count: 'exact', head: true }).eq('org', ORG_NAME).like('id', 'sf-%'),
    hq.from('stg_sales_facts').select('*', { count: 'exact', head: true }).eq('org', ORG_NAME).like('id', 'pop-%'),
    hq.from('stg_products').select('*', { count: 'exact', head: true }).eq('org', ORG_NAME),
    hq.from('stg_stock_movements').select('*', { count: 'exact', head: true }).eq('org', ORG_NAME).like('id', 'pop-%'),
  ]);

  console.log(`[HQ Sync Complete]`);
  console.log(`  sf-* remaining for Poise: ${sfLeft}`);
  console.log(`  pop-* stg_sales_facts:    ${popSalesCnt}`);
  console.log(`  stg_products (Poise):     ${popProdCnt}`);
  console.log(`  pop-* stg_stock_movements:${popMvCnt}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
