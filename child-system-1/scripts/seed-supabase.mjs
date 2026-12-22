import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { createClient } from '@supabase/supabase-js';
import { createJiti } from 'jiti';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY;

if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) {
  console.error('Missing SUPABASE_URL or SUPABASE_SECRET_KEY in .env');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function mustUpsert(table, rows, onConflict, batchSize = 50) {
  const arr = Array.isArray(rows) ? rows : [rows];
  if (arr.length === 0) return;
  for (let i = 0; i < arr.length; i += batchSize) {
    const slice = arr.slice(i, i + batchSize);
    const { error } = await supabase.from(table).upsert(slice, { onConflict });
    if (error) {
      throw new Error(`[Upsert Error] ${table}: ${error.message} (${error.code || 'unknown'})`);
    }
  }
}

async function ensureAuthUser({ email, password, full_name, phone, role }) {
  const cleanEmail = email.toLowerCase().trim();
  const { data: listData, error: listErr } = await supabase.auth.admin.listUsers({ perPage: 200 });
  if (listErr) throw listErr;

  const existing = (listData?.users || []).find((u) => u.email?.toLowerCase() === cleanEmail);
  if (existing) {
    await supabase.auth.admin.updateUserById(existing.id, {
      app_metadata: { role, organization_id: 2 },
      user_metadata: { full_name, phone: phone || '' },
      email_confirm: true,
    });
    console.log(`[Auth] Verified existing user: ${cleanEmail} (${role})`);
    return existing;
  }

  const { data, error } = await supabase.auth.admin.createUser({
    email: cleanEmail,
    password,
    email_confirm: true,
    app_metadata: { role, organization_id: 2 },
    user_metadata: { full_name, phone: phone || '' },
  });
  if (error) throw error;
  console.log(`[Auth] Created user: ${cleanEmail} (${role})`);
  return data.user;
}

async function checkRequiredTables() {
  const required = [
    'organizations',
    'profiles',
    'customers',
    'customer_addresses',
    'products',
    'product_variants',
    'wishlist_items',
    'cart_items',
    'vouchers',
    'orders',
    'order_items',
    'damage_records',
    'return_requests',
    'support_tickets',
    'support_ticket_messages',
    'inventory_movements',
    'points_settings',
    'points_transactions',
    'storefront_config',
    'audit_logs',
    'email_logs',
    'olap_etl_runs',
  ];

  const missing = [];
  for (const tbl of required) {
    const { error } = await supabase.from(tbl).select('*', { head: true, count: 'exact' });
    if (error) {
      const msg = String(error.message || '');
      if (error.code === 'PGRST205' || error.code === '42P01' || msg.includes('Could not find the table')) {
        missing.push(tbl);
      } else {
        throw new Error(`[Schema Check Error] ${tbl}: ${msg}`);
      }
    }
  }

  if (missing.length > 0) {
    console.error(`\n[Schema Missing] Missing ${missing.length} tables on Supabase: ${missing.join(', ')}`);
    console.error('1. Open: https://supabase.com/dashboard/project/ozywlzksfnudzxlcxpum/sql/new');
    console.error('2. Paste and run: poise-on-paper/supabase/migrations/000_ALL_IN_ONE.sql');
    console.error('3. Re-run: node scripts/seed-supabase.mjs\n');
    process.exit(2);
  }
}

async function run() {
  console.log(`[Supabase Seed] Target: ${SUPABASE_URL}`);

  // 1. Provision Auth users (works even before SQL tables exist)
  const adminUser = await ensureAuthUser({
    email: process.env.ADMIN_EMAIL || 'admin@poiseonpaper.ph',
    password: process.env.ADMIN_PASSWORD || 'AtelierSecure2026!#',
    full_name: 'Atelier System Administrator',
    phone: '+63 917 000 0001',
    role: 'admin',
  });

  const managerUser = await ensureAuthUser({
    email: process.env.MANAGER_EMAIL || 'earl.rojas@poiseonpaper.ph',
    password: process.env.MANAGER_PASSWORD || 'AtelierManager2026!#',
    full_name: 'Earl Ritche Rojas',
    phone: '+63 918 345 6789',
    role: 'manager',
  });

  const staffUser = await ensureAuthUser({
    email: 'camille.santos@poiseonpaper.ph',
    password: process.env.STAFF_PASSWORD || 'AtelierStaff2026!#',
    full_name: 'Camille Santos',
    phone: '+63 920 789 0123',
    role: 'staff',
  });

  const customerUser = await ensureAuthUser({
    email: 'bea.cruz@gmail.com',
    password: process.env.SEED_CUSTOMER_PASSWORD || 'AtelierCustomer2026!',
    full_name: 'Bea Alonzo-Cruz',
    phone: '+63 917 555 4321',
    role: 'customer',
  });

  // 2. Verify ALL required public tables exist before inserting data
  await checkRequiredTables();

  // 3. Load seed datasets cleanly via jiti
  const jiti = createJiti(import.meta.url);
  const seed = await jiti.import('../src/lib/seedData.ts');

  const {
    SEED_ORGANIZATIONS,
    SEED_POINTS_SETTINGS,
    SEED_CUSTOMERS,
    generateSeedProducts,
    generateSeedOrders,
    SEED_VOUCHERS,
    SEED_DAMAGES,
    SEED_RETURNS,
    SEED_TICKETS,
    SEED_AUDIT_LOGS,
  } = seed;

  const products = generateSeedProducts();
  const orders = generateSeedOrders(products, SEED_CUSTOMERS);
  const prodById = new Map(products.map((p) => [p.product_id, p]));

  // Organizations & Config
  await mustUpsert('organizations', SEED_ORGANIZATIONS, 'organization_id');
  await mustUpsert('points_settings', SEED_POINTS_SETTINGS, 'organization_id');
  await mustUpsert(
    'storefront_config',
    {
      organization_id: 2,
      announcement_bar: 'Standard shipping is ₱120 nationwide — use NEWFREESHIP voucher for free shipping!',
      announcement_text: 'Standard shipping is ₱120 nationwide — use NEWFREESHIP voucher for free shipping!',
      enable_announcement_bar: true,
      hero_tag: "Journaling Essentials • She's That Girl Co.",
      hero_headline: 'Poise on Paper',
      hero_subheadline:
        'Handcrafted journals, croc-embossed calfskin, and archival bamboo paper engineered for slow, intentional living in the Philippines.',
      featured_section_title: 'Best-Selling Croc Leather Journals',
      marquee_text: 'STANDARD SHIPPING ₱120 NATIONWIDE • FREE SHIPPING WITH VOUCHER • EARN 10 PETAL POINTS PER ₱399',
    },
    'organization_id'
  );

  // Profiles for seeded Auth users
  await mustUpsert(
    'profiles',
    [
      { id: adminUser.id, organization_id: 2, email: 'admin@poiseonpaper.ph', full_name: 'Atelier System Administrator', role: 'admin', is_active: true, email_verified: true, two_factor_enabled: true },
      { id: managerUser.id, organization_id: 2, email: 'earl.rojas@poiseonpaper.ph', full_name: 'Earl Ritche Rojas', role: 'manager', is_active: true, email_verified: true, two_factor_enabled: true },
      { id: staffUser.id, organization_id: 2, email: 'camille.santos@poiseonpaper.ph', full_name: 'Camille Santos', role: 'staff', is_active: true, email_verified: true, two_factor_enabled: true },
      { id: customerUser.id, organization_id: 2, email: 'bea.cruz@gmail.com', full_name: 'Bea Alonzo-Cruz', phone: '+63 917 555 4321', role: 'customer', is_active: true, email_verified: true, two_factor_enabled: false },
    ],
    'id'
  );

  // Products & Product Variants
  const prodRows = products.map(({ variants: _v, ...rest }) => rest);
  const variantRows = products.flatMap((p) => p.variants || []);
  await mustUpsert('products', prodRows, 'product_id', 50);
  await mustUpsert('product_variants', variantRows, 'variant_id', 100);

  // Vouchers
  await mustUpsert('vouchers', SEED_VOUCHERS, 'voucher_id');

  // Customers (link bea.cruz@gmail.com to Auth UUID)
  const custRows = SEED_CUSTOMERS.map((c) => ({
    ...c,
    phone: c.phone ?? '',
    city: c.city ?? '',
    province: c.province ?? '',
    region: c.region ?? '',
    street_address: c.street_address ?? '',
    user_id: c.email.toLowerCase() === 'bea.cruz@gmail.com' ? customerUser.id : null,
  }));
  await mustUpsert('customers', custRows, 'customer_id');

  // Default address & wishlist for Bea
  await mustUpsert(
    'customer_addresses',
    {
      address_id: '00000000-0000-4000-8000-000000000001',
      user_id: customerUser.id,
      label: 'Home',
      recipient_name: 'Bea Alonzo-Cruz',
      phone: '+63 917 555 4321',
      line1: 'Unit 104, Jasmine Residences, Ayala Avenue',
      city: 'Makati City',
      province: 'Metro Manila',
      postal_code: '1226',
      delivery_notes: 'Leave with front desk concierge if not home.',
      is_default: true,
    },
    'address_id'
  );

  if (products.length >= 2) {
    await mustUpsert(
      'wishlist_items',
      [
        { user_id: customerUser.id, product_id: products[0].product_id },
        { user_id: customerUser.id, product_id: products[1].product_id },
      ],
      'user_id,product_id'
    );
  }

  // Orders & Order Items
  const orderRows = orders.map(({ items: _items, ...o }) => ({
    ...o,
    user_id: o.customer_email.toLowerCase() === 'bea.cruz@gmail.com' ? customerUser.id : null,
  }));
  const orderItemRows = orders.flatMap((o) => o.items || []);
  await mustUpsert('orders', orderRows, 'order_id', 50);
  await mustUpsert('order_items', orderItemRows, 'order_item_id', 100);

  // Remap SEED_DAMAGES product_id if legacy ID does not exist in products catalog
  const safeDamages = SEED_DAMAGES.map((d, idx) => {
    if (prodById.has(d.product_id)) return d;
    const fallback = products[idx] || products[0];
    if (!fallback) return d;
    return {
      ...d,
      product_id: fallback.product_id,
      product_name: fallback.name,
      sku: fallback.sku,
      photo_url: fallback.image_primary || d.photo_url,
    };
  });
  await mustUpsert('damage_records', safeDamages, 'damage_id');

  // Returns, Tickets & Messages
  await mustUpsert(
    'return_requests',
    SEED_RETURNS.map((r) => ({
      ...r,
      user_id: r.customer_email.toLowerCase() === 'bea.cruz@gmail.com' ? customerUser.id : null,
    })),
    'return_id'
  );

  const ticketRows = SEED_TICKETS.map(({ messages: _m, ...t }) => ({
    ...t,
    user_id: t.customer_email.toLowerCase() === 'bea.cruz@gmail.com' ? customerUser.id : null,
  }));
  const msgRows = SEED_TICKETS.flatMap((t) =>
    (t.messages || []).map((m) => ({ ...m, ticket_id: t.ticket_id }))
  );
  await mustUpsert('support_tickets', ticketRows, 'ticket_id');
  await mustUpsert('support_ticket_messages', msgRows, 'message_id');

  // Inventory Movements (initial restocks + order sales + damages)
  const movements = [
    ...products.slice(0, 12).map((p, idx) => ({
      movement_id: `mvt_init_${idx + 1}`,
      organization_id: 2,
      product_id: p.product_id,
      product_name: p.name,
      sku: p.sku,
      type: 'received',
      quantity: p.units_on_hand + 10,
      stock_before: 0,
      stock_after: p.units_on_hand + 10,
      reason: 'Initial atelier warehouse stock intake',
      user_name: 'Earl Ritche Rojas',
      reference_id: 'INIT-2026',
    })),
    ...safeDamages.map((d) => ({
      movement_id: `mvt_${d.damage_id}`,
      organization_id: 2,
      product_id: d.product_id,
      product_name: d.product_name,
      sku: d.sku,
      type: 'damaged',
      quantity: -d.quantity,
      stock_before: (prodById.get(d.product_id)?.units_on_hand || 20) + d.quantity,
      stock_after: prodById.get(d.product_id)?.units_on_hand || 20,
      reason: d.reason,
      user_name: d.logged_by,
      reference_id: d.damage_id,
      created_at: d.created_at,
    })),
  ];
  await mustUpsert('inventory_movements', movements, 'movement_id');

  // Points Transactions for Bea
  const beaCust = SEED_CUSTOMERS.find((c) => c.email.toLowerCase() === 'bea.cruz@gmail.com');
  const beaOrders = orders.filter((o) => o.customer_email.toLowerCase() === 'bea.cruz@gmail.com');
  const pointsTx = [];
  if (beaCust) {
    pointsTx.push({
      transaction_id: `ptx_welcome_${beaCust.customer_id}`,
      organization_id: 2,
      user_id: customerUser.id,
      customer_id: beaCust.customer_id,
      type: 'earned',
      points: 50,
      order_id: null,
      note: 'Welcome to Poise on Paper Atelier (+50 Petal Points)',
      balance_after: 50,
    });
    beaOrders.slice(0, 5).forEach((ord, idx) => {
      pointsTx.push({
        transaction_id: `ptx_seed_${ord.order_id}`,
        organization_id: 2,
        user_id: customerUser.id,
        customer_id: beaCust.customer_id,
        type: 'earned',
        points: ord.points_earned || 30,
        order_id: ord.order_id,
        note: `Earned from Order ${ord.order_number}`,
        balance_after: Math.min(500, 50 + (idx + 1) * (ord.points_earned || 30)),
        created_at: ord.created_at,
      });
    });
    await mustUpsert('points_transactions', pointsTx, 'transaction_id');
  }

  // Email Logs, Audit Logs, and Initial OLAP Run
  const latestOrder = orders[0];
  await mustUpsert(
    'email_logs',
    [
      {
        email_id: 'eml_seed_01',
        organization_id: 2,
        recipient_email: latestOrder ? latestOrder.customer_email : 'bea.cruz@gmail.com',
        recipient_name: latestOrder ? latestOrder.customer_name : 'Bea Alonzo-Cruz',
        subject: `Order Confirmation: ${latestOrder ? latestOrder.order_number : 'ORD-2026-1001'}`,
        template_type: 'order_confirmation',
        body_html: '<p>Thank you for your Poise on Paper Atelier order! Your stationery is being prepared.</p>',
        status: 'Delivered',
      },
      {
        email_id: 'eml_seed_02',
        organization_id: 2,
        recipient_email: 'earl.rojas@poiseonpaper.ph',
        recipient_name: 'Earl Ritche Rojas',
        subject: 'Daily Atelier Inventory & OLAP Dispatch Summary',
        template_type: 'inventory_digest',
        body_html: '<p>76 active SKUs synced live to Supabase.</p>',
        status: 'Delivered',
      },
    ],
    'email_id'
  );

  await mustUpsert('audit_logs', SEED_AUDIT_LOGS, 'audit_id');

  await mustUpsert(
    'olap_etl_runs',
    {
      run_id: '00000000-0000-4000-8000-000000000101',
      organization_id: 2,
      triggered_by: managerUser.id,
      sales_rows: orders.length,
      inventory_rows: products.length,
      status: 'completed',
    },
    'run_id'
  );

  // Print live verification counts
  const tables = [
    'organizations',
    'profiles',
    'customers',
    'customer_addresses',
    'products',
    'product_variants',
    'wishlist_items',
    'vouchers',
    'orders',
    'order_items',
    'inventory_movements',
    'damage_records',
    'return_requests',
    'support_tickets',
    'support_ticket_messages',
    'points_settings',
    'points_transactions',
    'storefront_config',
    'email_logs',
    'audit_logs',
    'olap_etl_runs',
  ];
  console.log('\n[Supabase Live Counts]');
  for (const t of tables) {
    const { count } = await supabase.from(t).select('*', { count: 'exact', head: true });
    console.log(`  - ${t}: ${count}`);
  }
  console.log('\n[Seed Complete] All data is live on Supabase.');
}

run().catch((err) => {
  console.error('[Seed Error]', err);
  process.exit(1);
});
