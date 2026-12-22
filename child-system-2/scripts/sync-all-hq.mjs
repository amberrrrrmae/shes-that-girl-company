import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createClient } from '@supabase/supabase-js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

for (const l of fs.readFileSync(path.join(rootDir, '.env'), 'utf8').split('\n')) {
  const i = l.indexOf('=');
  if (i > 0 && !l.trim().startsWith('#')) process.env[l.slice(0, i).trim()] = l.slice(i + 1).trim();
}

const alr = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const hq = createClient(
  'https://uyzsqiskbqtpljmyymhs.supabase.co',
  'sb_publishable_7zjefOAK3yqQnUT6zXilaw_GQAJHNtP',
  { auth: { autoRefreshToken: false, persistSession: false } }
);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function dtParts(iso) {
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
  const pick = t => parts.find(p => p.type === t)?.value || '00';
  const year = Number(pick('year'));
  const month = Number(pick('month'));
  const day = pick('day');
  const hour = pick('hour') === '24' ? '00' : pick('hour');
  return {
    date: `${year}-${String(month).padStart(2, '0')}-${day}`,
    timestamp: `${hour}:${pick('minute')}:${pick('second')}`,
    year,
    quarter: `Q${Math.floor((month - 1) / 3) + 1}`,
    month,
    month_label: MONTHS[month - 1] || 'Jan',
  };
}

function mapSegment(seg, tier) {
  const s = (seg || '').toLowerCase();
  const t = (tier || '').toLowerCase();
  if (s.includes('vip') || t === 'plum') return 'VIP Patron';
  if (s.includes('loyal') || t === 'rose') return 'Returning';
  return 'First-Time';
}

function mapPayment(pm) {
  const p = (pm || '').toLowerCase();
  if (p.includes('card')) return 'Credit Card';
  if (p.includes('bank')) return 'Bank Transfer';
  if (p.includes('cash') || p.includes('cod') || p.includes('pick')) return 'Cash on Delivery';
  return 'GCash';
}

(async () => {
  // 1. Sync Allure real accounts into auth.users
  const { data: custRows, error: custErr } = await alr.from('customers').select('*');
  if (custErr) throw new Error('customers select: ' + custErr.message);

  const { data: listData, error: listErr } = await alr.auth.admin.listUsers({ perPage: 1000 });
  if (listErr) throw new Error('auth.admin.listUsers: ' + listErr.message);

  const existingByEmail = new Map(
    (listData?.users || []).map(u => [String(u.email || '').toLowerCase(), u])
  );

  let createdUsers = 0;
  for (const c of custRows || []) {
    const em = String(c.email || '').toLowerCase();
    if (!em) continue;
    let authUser = existingByEmail.get(em);
    if (!authUser) {
      const pw =
        em === 'nicapanezalis.allure@stg.ph'
          ? 'allure@1!22'
          : c.role === 'admin'
          ? 'manager2026'
          : 'Allure2026!';
      const { data: cr, error: crErr } = await alr.auth.admin.createUser({
        email: em,
        password: pw,
        email_confirm: true,
        user_metadata: {
          full_name: c.full_name || em,
          role: c.role || 'customer',
          org: 'Allure',
          tier: c.tier || 'Blush',
          segment: c.segment || 'New',
        },
      });
      if (crErr) {
        console.error(`[auth.createUser ${em}]`, crErr.message);
        continue;
      }
      authUser = cr.user;
      createdUsers++;
    }
    if (authUser && c.user_id !== authUser.id) {
      await alr.from('customers').update({ user_id: authUser.id }).eq('email', c.email);
    }
  }
  const { data: finalAuth } = await alr.auth.admin.listUsers({ perPage: 1000 });
  console.log(`auth.users synced: ${(finalAuth?.users || []).length} total (${createdUsers} newly created)`);

  // 2. Sync stg_products (exact 50 SKUs) in HQ (and local stg_products if table exists)
  const { data: prodRows } = await alr.from('products').select('*');
  const stgProdRows = (prodRows || []).map(p => {
    const unitPrice = Number(p.sale_price && p.sale_price > 0 ? p.sale_price : p.price || 0);
    const unitCost = Number(p.cost || Math.round(Number(p.price || unitPrice) * 0.45));
    return {
      id: String(p.id),
      sku: p.sku || `SKU-${p.id}`,
      name: p.name,
      org: 'Allure',
      category: p.category,
      unit_price: unitPrice,
      unit_cost: unitCost,
      stock: Number(p.stock ?? 0),
      reorder_point: Number(p.reorder_level ?? 10),
      source: 'Org Sync',
      added_at: p.created_at || new Date().toISOString(),
    };
  });

  const validProdIds = new Set(stgProdRows.map(r => r.id));
  const { data: hqProds } = await hq.from('stg_products').select('id').eq('org', 'Allure').limit(1000);
  const staleHqProds = (hqProds || []).map(r => r.id).filter(id => !validProdIds.has(id));
  if (staleHqProds.length > 0) {
    await hq.from('stg_products').delete().eq('org', 'Allure').in('id', staleHqProds);
  }
  const upHqProd = await hq.from('stg_products').upsert(stgProdRows, { onConflict: 'id' });
  console.log('HQ stg_products synced:', upHqProd.error ? upHqProd.error.message : stgProdRows.length);

  const locStgProdTest = await alr.from('stg_products').select('id', { count: 'exact', head: true });
  if (!locStgProdTest.error) {
    await alr.from('stg_products').delete().neq('id', '__none__');
    await alr.from('stg_products').upsert(stgProdRows, { onConflict: 'id' });
    console.log('Local stg_products synced:', stgProdRows.length);
  }

  // 3. Re-sync Allure orders -> stg_sales_facts (id: alr-ord-...-idx) + delete any all-fs-* / non-alr rows
  await alr.from('stg_sales_facts').delete().not('id', 'like', 'alr-%');
  await hq.from('stg_sales_facts').delete().eq('org', 'Allure').not('id', 'like', 'alr-%');

  const prodMap = new Map((prodRows || []).map(p => [String(p.id), p]));
  const custMap = new Map((custRows || []).map(c => [String(c.email || '').toLowerCase(), c]));
  const { data: orderRows } = await alr.from('orders').select('*');

  const orderFactRows = [];
  for (const ord of orderRows || []) {
    const items = Array.isArray(ord.items) ? ord.items : [];
    const dt = dtParts(ord.placed_at);
    const cust = custMap.get(String(ord.user_email || '').toLowerCase());
    const seg = mapSegment(cust?.segment, cust?.tier);
    const pm = mapPayment(ord.payment_method);

    const lines = items.map((item, idx) => {
      const p = prodMap.get(String(item.product_id));
      const qty = Math.max(1, Number(item.quantity || 1));
      const unitPrice = p
        ? Number(p.sale_price && p.sale_price > 0 ? p.sale_price : p.price || 0)
        : Number(item.unit_price || 0);
      const unitCost = p
        ? Number(p.cost || Math.round(Number(p.price || unitPrice) * 0.45))
        : Number(item.unit_cost || Math.round(unitPrice * 0.45));
      return { idx, item, p, qty, unitPrice, unitCost, grossSales: unitPrice * qty };
    });

    const sub = lines.reduce((a, l) => a + l.grossSales, 0);
    const disc = Number(ord.discount || 0);
    for (const { idx, item, p, qty, unitPrice, unitCost, grossSales } of lines) {
      const lineDisc = sub > 0 ? Math.round((grossSales / sub) * disc) : 0;
      const netRev = Math.max(0, grossSales - lineDisc);
      const cost = unitCost * qty;
      orderFactRows.push({
        id: `alr-ord-${ord.order_number}-${idx}`,
        order_number: ord.order_number,
        date: dt.date,
        timestamp: dt.timestamp,
        year: dt.year,
        quarter: dt.quarter,
        month: dt.month,
        month_label: dt.month_label,
        org: 'Allure',
        product_id: String(item.product_id),
        product: p?.name || item.name,
        category: p?.category || item.category,
        region: ord.region,
        city: ord.city,
        customer: ord.customer_name || ord.user_email,
        segment: seg,
        payment_method: pm,
        qty,
        unit_price: unitPrice,
        discount: lineDisc,
        cost,
        gross_sales: grossSales,
        net_revenue: netRev,
        profit: netRev - cost,
        returned: false,
      });
    }
  }

  if (orderFactRows.length > 0) {
    const upOrdHq = await hq.from('stg_sales_facts').upsert(orderFactRows, { onConflict: 'id' });
    console.log('HQ order facts upserted:', upOrdHq.error ? upOrdHq.error.message : orderFactRows.length);
  }

  // Re-fetch authoritative HQ Allure facts and mirror 1:1 into Allure local stg_sales_facts & fact_sales
  const { data: hqCleanFacts } = await hq.from('stg_sales_facts').select('*').eq('org', 'Allure').limit(2000);
  await alr.from('stg_sales_facts').delete().neq('id', '__none__');
  if (hqCleanFacts && hqCleanFacts.length > 0) {
    await alr.from('stg_sales_facts').upsert(hqCleanFacts, { onConflict: 'id' });
  }

  await alr.from('fact_sales').delete().neq('id', '__none__');
  const mirroredFactSales = (hqCleanFacts || []).map(r => ({
    id: r.id,
    order_number: r.order_number,
    year: r.year,
    quarter: r.quarter,
    month: r.month_label,
    category: r.category,
    sub_category: r.category,
    product_name: r.product,
    brand: 'Allure',
    region: r.region,
    province: r.region,
    city: r.city,
    customer_tier: r.segment === 'VIP Patron' ? 'Plum' : r.segment === 'Returning' ? 'Rose' : 'Blush',
    customer_segment: r.segment === 'VIP Patron' ? 'VIP' : r.segment === 'Returning' ? 'Loyal' : 'New',
    customer_name: r.customer,
    payment_method: r.payment_method,
    coupon_used: Number(r.discount || 0) > 0 ? 'WELCOME10' : 'None',
    quantity_sold: Number(r.qty || 1),
    sales_amount: Number(r.gross_sales || r.net_revenue || 0),
    discount_amount: Number(r.discount || 0),
    profit: Number(r.profit || 0),
    returns_qty: r.returned ? 1 : 0,
    damaged_qty: 0,
  }));
  if (mirroredFactSales.length > 0) {
    await alr.from('fact_sales').upsert(mirroredFactSales, { onConflict: 'id' });
  }

  // 4. Sync inventory_movements -> HQ stg_stock_movements
  const { data: movRows } = await alr.from('inventory_movements').select('*');
  const { data: retRows } = await alr.from('return_damages').select('*');
  const { data: secRows } = await alr.from('security_logs').select('*');

  const stgMovRows = (movRows || []).map(m => {
    const dt = dtParts(m.created_at);
    return {
      id: `alr-sm-${m.id}`,
      date: dt.date,
      timestamp: dt.timestamp,
      product_id: String(m.product_id),
      product: m.product_name,
      org: 'Allure',
      delta: Number(m.quantity || 0),
      reason: m.type === 'sale' ? 'Sale' : m.type === 'stock-in' ? 'Restock' : m.type,
      ref: m.order_ref || m.id,
    };
  });
  if (stgMovRows.length > 0) {
    const upMovHq = await hq.from('stg_stock_movements').upsert(stgMovRows, { onConflict: 'id' });
    console.log('HQ stg_stock_movements upserted:', upMovHq.error ? upMovHq.error.message : stgMovRows.length);
  }

  // 5. Final Verification Summary
  const sum = (arr, fn) => arr.reduce((a, r) => a + fn(r), 0);
  const { data: hqFactCheck } = await hq.from('stg_sales_facts').select('id,net_revenue,profit,qty').eq('org', 'Allure').limit(2000);
  const { data: alrFactCheck } = await alr.from('fact_sales').select('id,sales_amount,discount_amount,profit,quantity_sold').limit(2000);
  const { data: alrStgCheck } = await alr.from('stg_sales_facts').select('id,net_revenue,profit,qty').limit(2000);

  console.log('\n=== FINAL 1:1 VERIFICATION ===');
  console.log(`auth.users: ${(finalAuth?.users || []).length}`);
  console.log(`products (Allure): ${(prodRows || []).length} | stg_products (HQ): ${(await hq.from('stg_products').select('id', { count: 'exact', head: true }).eq('org', 'Allure')).count}`);
  console.log(`customers: ${(custRows || []).length} | orders: ${(orderRows || []).length}`);
  console.log(`inventory_movements: ${(movRows || []).length} | return_damages: ${(retRows || []).length} | security_logs: ${(secRows || []).length}`);
  console.log(`HQ stg_sales_facts: ${(hqFactCheck || []).length} | net_rev: ${sum(hqFactCheck || [], r => Number(r.net_revenue))} | all_alr: ${(hqFactCheck || []).every(r => r.id.startsWith('alr-'))}`);
  console.log(`Allure stg_sales_facts: ${(alrStgCheck || []).length} | net_rev: ${sum(alrStgCheck || [], r => Number(r.net_revenue))} | all_alr: ${(alrStgCheck || []).every(r => r.id.startsWith('alr-'))}`);
  console.log(`Allure fact_sales: ${(alrFactCheck || []).length} | net_rev: ${sum(alrFactCheck || [], r => Number(r.sales_amount) - Number(r.discount_amount))} | all_alr: ${(alrFactCheck || []).every(r => r.id.startsWith('alr-'))}`);
})();
