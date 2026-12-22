import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createJiti } from 'jiti';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const migrationsDir = path.resolve(__dirname, '../supabase/migrations');

const raw = (expr) => ({ __sql: expr });

function sqlVal(val, isJsonb = false) {
  if (val && typeof val === 'object' && typeof val.__sql === 'string') {
    return val.__sql;
  }
  if (val === null || val === undefined) return 'NULL';
  if (typeof val === 'boolean') return val ? 'true' : 'false';
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) throw new Error(`Non-finite number in SQL generation: ${val}`);
    return String(val);
  }
  if (isJsonb || (typeof val === 'object' && !(val instanceof Date))) {
    const json = JSON.stringify(val);
    return `'${json.replace(/'/g, "''")}'::jsonb`;
  }
  const str = val instanceof Date ? val.toISOString() : String(val);
  return `'${str.replace(/'/g, "''")}'`;
}

function buildInsert(table, columns, rows, onConflictClause, jsonbCols = new Set()) {
  if (!rows || rows.length === 0) return '';
  const chunks = [];
  const batchSize = 40;
  for (let i = 0; i < rows.length; i += batchSize) {
    const slice = rows.slice(i, i + batchSize);
    const valuesSql = slice
      .map((row) => `  (${columns.map((c) => sqlVal(row[c], jsonbCols.has(c))).join(', ')})`)
      .join(',\n');
    chunks.push(
      `INSERT INTO public.${table} (${columns.join(', ')}) VALUES\n${valuesSql}\n${onConflictClause};`
    );
  }
  return chunks.join('\n\n');
}

async function main() {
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

  const safeDamages = SEED_DAMAGES.map((d, idx) => {
    if (prodById.has(d.product_id)) return d;
    const fallback = products[idx] || products[0];
    return {
      ...d,
      product_id: fallback.product_id,
      product_name: fallback.name,
      sku: fallback.sku,
      photo_url: fallback.image_primary || d.photo_url,
    };
  });

  const beaUidExpr = raw("(SELECT id FROM auth.users WHERE lower(email) = 'bea.cruz@gmail.com' LIMIT 1)");
  const mgrUidExpr = raw("(SELECT id FROM auth.users WHERE lower(email) = 'earl.rojas@poiseonpaper.ph' LIMIT 1)");

  const parts = [];
  parts.push(`-- 007_seed_data.sql\n-- Full initial dataset for Poise on Paper (She's That Girl Co.)\n`);

  // 1. Organizations
  parts.push(
    buildInsert(
      'organizations',
      ['organization_id', 'name', 'slug', 'category', 'is_active', 'on_vacation', 'currency', 'timezone', 'contact_email', 'created_at'],
      SEED_ORGANIZATIONS,
      'ON CONFLICT (organization_id) DO NOTHING'
    )
  );

  // 2. Points Settings
  parts.push(
    buildInsert(
      'points_settings',
      ['organization_id', 'earn_rate_php', 'earn_points', 'balance_cap', 'per_order_cap', 'monthly_cap', 'expiration_months', 'is_earning_enabled'],
      [SEED_POINTS_SETTINGS],
      'ON CONFLICT (organization_id) DO NOTHING'
    )
  );

  // 3. Storefront Config
  parts.push(
    buildInsert(
      'storefront_config',
      ['organization_id', 'announcement_bar', 'announcement_text', 'enable_announcement_bar', 'hero_tag', 'hero_headline', 'hero_subheadline', 'featured_section_title', 'marquee_text'],
      [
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
      ],
      'ON CONFLICT (organization_id) DO NOTHING'
    )
  );

  // 4. Profiles synced from existing auth.users
  parts.push(`INSERT INTO public.profiles (
  id, organization_id, email, full_name, phone, role, is_active, is_banned, email_verified, two_factor_enabled
)
SELECT
  id,
  COALESCE((raw_app_meta_data->>'organization_id')::integer, 2),
  lower(email),
  COALESCE(NULLIF(raw_user_meta_data->>'full_name', ''), split_part(email, '@', 1), 'Atelier Writer'),
  COALESCE(raw_user_meta_data->>'phone', ''),
  CASE
    WHEN COALESCE(raw_app_meta_data->>'role', 'customer') IN ('customer', 'staff', 'manager', 'admin')
      THEN COALESCE(raw_app_meta_data->>'role', 'customer')
    ELSE 'customer'
  END,
  true,
  false,
  (email_confirmed_at IS NOT NULL),
  (COALESCE(raw_app_meta_data->>'role', 'customer') IN ('staff', 'manager', 'admin'))
FROM auth.users
ON CONFLICT (id) DO UPDATE SET
  email = EXCLUDED.email,
  full_name = EXCLUDED.full_name,
  role = EXCLUDED.role,
  is_active = true,
  updated_at = now();`);

  // 5. Products
  const prodCols = [
    'product_id', 'organization_id', 'sku', 'name', 'product_type', 'description',
    'price', 'sale_price', 'points_exclusive', 'points_cost', 'units_on_hand',
    'reorder_level', 'is_active', 'is_visible', 'cover_type', 'page_spec',
    'size', 'rating', 'review_count', 'image_primary', 'image_secondary', 'collection_name',
  ];
  parts.push(
    buildInsert(
      'products',
      prodCols,
      products.map(({ variants: _v, ...rest }) => rest),
      'ON CONFLICT (product_id) DO NOTHING'
    )
  );

  // 6. Product Variants
  const varCols = ['variant_id', 'product_id', 'color_name', 'color_hex', 'charm_name', 'sku_suffix', 'stock_quantity', 'image_url'];
  parts.push(
    buildInsert(
      'product_variants',
      varCols,
      products.flatMap((p) => p.variants || []),
      'ON CONFLICT (variant_id) DO NOTHING'
    )
  );

  // 7. Vouchers
  const voucherCols = [
    'voucher_id', 'organization_id', 'code', 'type', 'discount_value', 'min_spend',
    'max_discount_cap', 'usage_limit_total', 'usage_count', 'usage_limit_per_user',
    'start_date', 'end_date', 'status', 'audience', 'assigned_customer_id',
  ];
  parts.push(buildInsert('vouchers', voucherCols, SEED_VOUCHERS, 'ON CONFLICT (voucher_id) DO NOTHING'));

  // 8. Customers
  const custCols = [
    'customer_id', 'user_id', 'organization_id', 'email', 'full_name', 'phone',
    'tier', 'points_balance', 'points_earned_this_month', 'total_spent', 'order_count',
    'city', 'province', 'region', 'street_address', 'segment', 'bio', 'notes', 'created_at',
  ];
  parts.push(
    buildInsert(
      'customers',
      custCols,
      SEED_CUSTOMERS.map((c) => ({
        ...c,
        phone: c.phone ?? '',
        city: c.city ?? '',
        province: c.province ?? '',
        region: c.region ?? '',
        street_address: c.street_address ?? '',
        user_id: c.email.toLowerCase() === 'bea.cruz@gmail.com' ? beaUidExpr : null,
      })),
      'ON CONFLICT (customer_id) DO NOTHING'
    )
  );

  // 9. Orders & Order Items
  const orderCols = [
    'order_id', 'organization_id', 'order_number', 'receipt_number', 'user_id', 'customer_id',
    'customer_name', 'customer_email', 'customer_phone', 'shipping_address',
    'subtotal', 'discount_amount', 'voucher_code', 'shipping_fee', 'total_amount',
    'status', 'payment_method', 'payment_status', 'gcash_screenshot_url',
    'points_earned', 'points_redeemed', 'courier_name', 'tracking_number', 'created_at',
  ];
  parts.push(
    buildInsert(
      'orders',
      orderCols,
      orders.map(({ items: _i, ...o }) => ({
        ...o,
        user_id: o.customer_email.toLowerCase() === 'bea.cruz@gmail.com' ? beaUidExpr : null,
      })),
      'ON CONFLICT (order_id) DO NOTHING',
      new Set(['shipping_address'])
    )
  );

  const itemCols = [
    'order_item_id', 'order_id', 'organization_id', 'product_id', 'product_name', 'sku',
    'unit_price', 'quantity', 'total_price', 'selected_color', 'selected_charm',
    'image_url', 'is_points_redemption', 'points_paid',
  ];
  parts.push(
    buildInsert(
      'order_items',
      itemCols,
      orders.flatMap((o) => o.items || []),
      'ON CONFLICT (order_item_id) DO NOTHING'
    )
  );

  // 10. Damage Records
  parts.push(
    buildInsert(
      'damage_records',
      ['damage_id', 'organization_id', 'product_id', 'product_name', 'sku', 'quantity', 'unit_cost', 'total_loss', 'reason', 'photo_url', 'logged_by', 'created_at'],
      safeDamages,
      'ON CONFLICT (damage_id) DO NOTHING'
    )
  );

  // 11. Return Requests
  parts.push(
    buildInsert(
      'return_requests',
      ['return_id', 'organization_id', 'order_id', 'order_number', 'user_id', 'customer_id', 'customer_name', 'customer_email', 'product_id', 'product_name', 'quantity', 'reason', 'preferred_resolution', 'condition_assessment', 'status', 'photo_url', 'customer_notes', 'staff_notes', 'created_at', 'resolved_at'],
      SEED_RETURNS.map((r) => ({
        ...r,
        user_id: r.customer_email.toLowerCase() === 'bea.cruz@gmail.com' ? beaUidExpr : null,
      })),
      'ON CONFLICT (return_id) DO NOTHING'
    )
  );

  // 12. Support Tickets & Messages
  parts.push(
    buildInsert(
      'support_tickets',
      ['ticket_id', 'organization_id', 'ticket_number', 'user_id', 'customer_name', 'customer_email', 'subject', 'category', 'status', 'priority', 'order_id', 'sla_deadline', 'created_at'],
      SEED_TICKETS.map(({ messages: _m, ...t }) => ({
        ...t,
        user_id: t.customer_email.toLowerCase() === 'bea.cruz@gmail.com' ? beaUidExpr : null,
      })),
      'ON CONFLICT (ticket_id) DO NOTHING'
    )
  );

  parts.push(
    buildInsert(
      'support_ticket_messages',
      ['message_id', 'ticket_id', 'sender', 'sender_name', 'content', 'timestamp'],
      SEED_TICKETS.flatMap((t) => (t.messages || []).map((m) => ({ ...m, ticket_id: t.ticket_id }))),
      'ON CONFLICT (message_id) DO NOTHING'
    )
  );

  // 13. Inventory Movements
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
  parts.push(
    buildInsert(
      'inventory_movements',
      ['movement_id', 'organization_id', 'product_id', 'product_name', 'sku', 'type', 'quantity', 'stock_before', 'stock_after', 'reason', 'user_name', 'reference_id', 'created_at'],
      movements.map((m) => ({ ...m, created_at: m.created_at || raw('now()') })),
      'ON CONFLICT (movement_id) DO NOTHING'
    )
  );

  // 14. Customer Addresses, Wishlist & Points Transactions (linked to Bea if auth user exists)
  const beaCust = SEED_CUSTOMERS.find((c) => c.email.toLowerCase() === 'bea.cruz@gmail.com');
  const beaOrders = orders.filter((o) => o.customer_email.toLowerCase() === 'bea.cruz@gmail.com');
  const beaPointsStatements = [];
  if (beaCust) {
    beaPointsStatements.push(`INSERT INTO public.points_transactions (transaction_id, organization_id, user_id, customer_id, type, points, order_id, note, balance_after)
    VALUES (${sqlVal(`ptx_welcome_${beaCust.customer_id}`)}, 2, v_bea_uid, ${sqlVal(beaCust.customer_id)}, 'earned', 50, NULL, 'Welcome to Poise on Paper Atelier (+50 Petal Points)', 50)
    ON CONFLICT (transaction_id) DO NOTHING;`);

    beaOrders.slice(0, 5).forEach((ord, idx) => {
      const pts = ord.points_earned || 30;
      const bal = Math.min(500, 50 + (idx + 1) * pts);
      beaPointsStatements.push(`INSERT INTO public.points_transactions (transaction_id, organization_id, user_id, customer_id, type, points, order_id, note, balance_after, created_at)
    VALUES (${sqlVal(`ptx_seed_${ord.order_id}`)}, 2, v_bea_uid, ${sqlVal(beaCust.customer_id)}, 'earned', ${pts}, ${sqlVal(ord.order_id)}, ${sqlVal(`Earned from Order ${ord.order_number}`)}, ${bal}, ${sqlVal(ord.created_at)})
    ON CONFLICT (transaction_id) DO NOTHING;`);
    });
  }

  parts.push(`DO $$
DECLARE
  v_bea_uid uuid := ${beaUidExpr.__sql};
  v_mgr_uid uuid := ${mgrUidExpr.__sql};
BEGIN
  IF v_bea_uid IS NOT NULL THEN
    INSERT INTO public.customer_addresses (
      address_id, user_id, label, recipient_name, phone, line1, city, province, postal_code, delivery_notes, is_default
    )
    VALUES (
      '00000000-0000-4000-8000-000000000001',
      v_bea_uid,
      'Home',
      'Bea Alonzo-Cruz',
      '+63 917 555 4321',
      'Unit 104, Jasmine Residences, Ayala Avenue',
      'Makati City',
      'Metro Manila',
      '1226',
      'Leave with front desk concierge if not home.',
      true
    )
    ON CONFLICT (address_id) DO NOTHING;

    IF (SELECT count(*) FROM public.wishlist_items WHERE user_id = v_bea_uid) = 0 THEN
      INSERT INTO public.wishlist_items (user_id, product_id)
      VALUES
        (v_bea_uid, ${sqlVal(products[0].product_id)}),
        (v_bea_uid, ${sqlVal(products[1].product_id)})
      ON CONFLICT (user_id, product_id) DO NOTHING;
    END IF;

    ${beaPointsStatements.join('\n    ')}
  END IF;

  INSERT INTO public.olap_etl_runs (run_id, organization_id, triggered_by, sales_rows, inventory_rows, status)
  VALUES ('00000000-0000-4000-8000-000000000101', 2, v_mgr_uid, ${orders.length}, ${products.length}, 'completed')
  ON CONFLICT (run_id) DO NOTHING;
END $$;`);

  // 15. Email Logs & Audit Logs
  const latestOrder = orders[0];
  parts.push(
    buildInsert(
      'email_logs',
      ['email_id', 'organization_id', 'recipient_email', 'recipient_name', 'subject', 'template_type', 'body_html', 'status'],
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
      'ON CONFLICT (email_id) DO NOTHING'
    )
  );

  parts.push(
    buildInsert(
      'audit_logs',
      ['audit_id', 'organization_id', 'user_id', 'user_name', 'user_role', 'action', 'module', 'ip_address', 'user_agent', 'timestamp', 'details'],
      SEED_AUDIT_LOGS,
      'ON CONFLICT (audit_id) DO NOTHING'
    )
  );

  const seedSql = parts.filter(Boolean).join('\n\n') + '\n';
  fs.writeFileSync(path.join(migrationsDir, '007_seed_data.sql'), seedSql, 'utf8');

  const files = [
    '001_schema_tables.sql',
    '002_rls_and_helpers.sql',
    '003_triggers_and_auth_sync.sql',
    '004_views_and_olap.sql',
    '005_rpc_functions.sql',
    '006_realtime_publication.sql',
    '007_seed_data.sql',
  ];

  const bundle =
    '-- ============================================================================\n' +
    '-- POISE ON PAPER (SHE\'S THAT GIRL CO.) — ALL-IN-ONE SUPABASE SETUP + LIVE SEED\n' +
    '-- Paste this entire file into Supabase SQL Editor -> Run\n' +
    '-- ============================================================================\n\n' +
    files.map((f) => fs.readFileSync(path.join(migrationsDir, f), 'utf8').trim()).join('\n\n') +
    '\n';

  const outPath = path.join(migrationsDir, '000_ALL_IN_ONE.sql');
  fs.writeFileSync(outPath, bundle, 'utf8');

  console.log(`[Build SQL] Generated 007_seed_data.sql (${seedSql.length} bytes) and 000_ALL_IN_ONE.sql (${bundle.length} bytes, ${bundle.split(/\r?\n/).length} lines)`);
}

main().catch((err) => {
  console.error('[Build SQL Error]', err);
  process.exit(1);
});
