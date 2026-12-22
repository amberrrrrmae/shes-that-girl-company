-- 005_live_browser_sync_policies.sql — Enable live bidirectional browser sync for Admin/Storefront mutations
-- Ensures add/edit/delete actions in localhost storefront and Manager Portal sync straight into Supabase tables.

do $$
declare
  t text;
  tbls text[] := array[
    'products',
    'categories',
    'coupons',
    'shipping_zones',
    'customers',
    'orders',
    'order_items',
    'coupon_usage',
    'favorites',
    'rewards_ledger',
    'inventory_movements',
    'return_damages',
    'tickets',
    'settings',
    'login_attempts',
    'security_logs',
    'fact_sales',
    'cube_summary'
  ];
begin
  foreach t in array tbls loop
    execute format('drop policy if exists "live_sync_all_%s" on public.%I', t, t);
    execute format('create policy "live_sync_all_%s" on public.%I for all using (true) with check (true)', t, t);
  end loop;
end $$;
