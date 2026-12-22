-- 002_rls.sql — Row Level Security & Role Helpers

create or replace function public.is_manager()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.customers
    where (user_id = auth.uid() or email = auth.jwt()->>'email')
      and role in ('manager', 'admin')
  );
$$;

-- Enable RLS on all tables
alter table public.customers enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.coupons enable row level security;
alter table public.shipping_zones enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.coupon_usage enable row level security;
alter table public.favorites enable row level security;
alter table public.rewards_ledger enable row level security;
alter table public.inventory_movements enable row level security;
alter table public.return_damages enable row level security;
alter table public.tickets enable row level security;
alter table public.settings enable row level security;
alter table public.login_attempts enable row level security;
alter table public.security_logs enable row level security;
alter table public.fact_sales enable row level security;
alter table public.cube_summary enable row level security;

-- Public readable catalog & config (manager writable)
create policy "public_read_products" on public.products for select using (true);
create policy "manager_write_products" on public.products for all using (public.is_manager()) with check (public.is_manager());

create policy "public_read_categories" on public.categories for select using (true);
create policy "manager_write_categories" on public.categories for all using (public.is_manager()) with check (public.is_manager());

create policy "public_read_coupons" on public.coupons for select using (true);
create policy "manager_write_coupons" on public.coupons for all using (public.is_manager()) with check (public.is_manager());

create policy "public_read_shipping_zones" on public.shipping_zones for select using (true);
create policy "manager_write_shipping_zones" on public.shipping_zones for all using (public.is_manager()) with check (public.is_manager());

create policy "public_read_settings" on public.settings for select using (true);
create policy "manager_write_settings" on public.settings for all using (public.is_manager()) with check (public.is_manager());

-- Customers (self or manager)
create policy "self_read_customer" on public.customers for select using (user_id = auth.uid() or email = auth.jwt()->>'email' or public.is_manager());
create policy "self_update_customer" on public.customers for update using (user_id = auth.uid() or email = auth.jwt()->>'email' or public.is_manager());
create policy "self_insert_customer" on public.customers for insert with check (true);

-- Orders & Order Items (owner or manager; public insert for guest checkout)
create policy "owner_read_orders" on public.orders for select using (user_id = auth.uid() or user_email = auth.jwt()->>'email' or public.is_manager());
create policy "public_insert_orders" on public.orders for insert with check (true);
create policy "manager_update_orders" on public.orders for update using (public.is_manager());

create policy "owner_read_order_items" on public.order_items for select using (user_email = auth.jwt()->>'email' or public.is_manager());
create policy "public_insert_order_items" on public.order_items for insert with check (true);

-- Favorites (owner or manager)
create policy "owner_all_favorites" on public.favorites for all using (user_id = auth.uid() or user_email = auth.jwt()->>'email' or public.is_manager()) with check (user_id = auth.uid() or user_email = auth.jwt()->>'email' or public.is_manager());

-- Rewards Ledger (owner read, manager all)
create policy "owner_read_rewards" on public.rewards_ledger for select using (user_id = auth.uid() or user_email = auth.jwt()->>'email' or public.is_manager());
create policy "manager_write_rewards" on public.rewards_ledger for all using (public.is_manager()) with check (public.is_manager());

-- Tickets (owner read/insert, manager all)
create policy "owner_read_tickets" on public.tickets for select using (email = auth.jwt()->>'email' or public.is_manager());
create policy "public_insert_tickets" on public.tickets for insert with check (true);
create policy "manager_update_tickets" on public.tickets for update using (public.is_manager());

-- Manager-only operational & OLAP tables
create policy "manager_all_inventory" on public.inventory_movements for all using (public.is_manager()) with check (public.is_manager());
create policy "manager_all_returns" on public.return_damages for all using (public.is_manager()) with check (public.is_manager());
create policy "manager_all_coupon_usage" on public.coupon_usage for all using (public.is_manager()) with check (public.is_manager());
create policy "manager_all_login_attempts" on public.login_attempts for all using (public.is_manager()) with check (public.is_manager());
create policy "manager_all_security_logs" on public.security_logs for all using (public.is_manager()) with check (public.is_manager());
create policy "manager_all_fact_sales" on public.fact_sales for all using (public.is_manager()) with check (public.is_manager());
create policy "manager_all_cube_summary" on public.cube_summary for all using (public.is_manager()) with check (public.is_manager());
