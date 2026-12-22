import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { createClient } from '@supabase/supabase-js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const primaryUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const primaryKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_PUBLISHABLE_KEY;
const hqUrl = process.env.VITE_SUPERADMIN_SUPABASE_URL || 'https://uyzsqiskbqtpljmyymhs.supabase.co';
const hqKey = process.env.VITE_SUPERADMIN_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_7zjefOAK3yqQnUT6zXilaw_GQAJHNtP';

if (!primaryUrl || !primaryKey) {
  console.error('Missing primary Supabase URL or Publishable Key in .env');
  process.exit(1);
}

const primary = createClient(primaryUrl, primaryKey, { auth: { persistSession: false } });
const hq = createClient(hqUrl, hqKey, { auth: { persistSession: false } });

async function main() {
  const { data: products, error: fetchErr } = await primary
    .from('products')
    .select('*')
    .order('created_at', { ascending: false });

  if (fetchErr) {
    throw new Error(`[Primary Fetch Error] ${fetchErr.message}`);
  }

  const rows = (products || []).map((p) => {
    const unitPrice = Number(p.sale_price ?? p.price ?? 0);
    return {
      id: p.product_id,
      sku: p.sku,
      name: p.name,
      org: 'Poise on Paper',
      category: p.product_type || 'Journal',
      unit_price: unitPrice,
      unit_cost: Math.round(unitPrice * 0.4),
      stock: Math.max(0, Number(p.units_on_hand ?? 0)),
      reorder_point: Number(p.reorder_level ?? 12),
      source: 'Org Sync',
      added_at: p.created_at || new Date().toISOString(),
    };
  });

  console.log(`[HQ Sync] Found ${rows.length} products in primary Supabase. Upserting to HQ stg_products...`);

  for (let i = 0; i < rows.length; i += 40) {
    const batch = rows.slice(i, i + 40);
    const { error: upsertErr } = await hq
      .from('stg_products')
      .upsert(batch, { onConflict: 'id' });
    if (upsertErr) {
      throw new Error(`[HQ Upsert Error batch ${i}] ${upsertErr.message} (${upsertErr.code || ''})`);
    }
  }

  const { count: orgSyncCount, error: cntErr } = await hq
    .from('stg_products')
    .select('*', { count: 'exact', head: true })
    .eq('org', 'Poise on Paper')
    .eq('source', 'Org Sync');

  if (cntErr) throw new Error(`[HQ Count Error] ${cntErr.message}`);

  const { count: totalPoiseCount } = await hq
    .from('stg_products')
    .select('*', { count: 'exact', head: true })
    .eq('org', 'Poise on Paper');

  console.log(`[HQ Sync Complete] Poise on Paper Org Sync: ${orgSyncCount} | Total Poise on Paper rows: ${totalPoiseCount}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
