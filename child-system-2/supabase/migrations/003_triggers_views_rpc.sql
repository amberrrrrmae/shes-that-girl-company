-- 003_triggers_views_rpc.sql — Triggers, Views, RPC Functions & Realtime

-- Auto-create customer profile on auth.users signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
as $$
begin
  insert into public.customers (user_id, email, full_name, phone, role)
  values (
    new.id,
    new.email,
    coalesce(
      nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
      nullif(trim(new.raw_user_meta_data->>'name'), ''),
      nullif(trim(concat_ws(' ', new.raw_user_meta_data->>'given_name', new.raw_user_meta_data->>'family_name')), ''),
      ''
    ),
    coalesce(new.raw_user_meta_data->>'phone', ''),
    coalesce(new.raw_user_meta_data->>'role', 'customer')
  )
  on conflict (email) do update set user_id = new.id;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- RPC: Refresh OLAP CubeSummary from FactSales
create or replace function public.refresh_cube_summary()
returns integer
language plpgsql
security definer
as $$
declare
  row_cnt integer;
begin
  delete from public.cube_summary;
  insert into public.cube_summary (category, region, year, quarter, total_sales, total_qty, total_profit, total_discount, refreshed_at)
  select
    category,
    region,
    year,
    quarter,
    coalesce(sum(sales_amount), 0),
    coalesce(sum(quantity_sold), 0),
    coalesce(sum(profit), 0),
    coalesce(sum(discount_amount), 0),
    now()
  from public.fact_sales
  group by category, region, year, quarter;
  get diagnostics row_cnt = row_count;
  return row_cnt;
end;
$$;

-- RPC: Public order tracking by order_number + email
create or replace function public.track_order_public(p_order_number text, p_email text)
returns setof public.orders
language sql
security definer
as $$
  select * from public.orders
  where upper(order_number) = upper(p_order_number)
    and lower(user_email) = lower(p_email);
$$;

-- View: Manager KPI Snapshot
create or replace view public.v_manager_kpis as
select
  coalesce((select sum(total) from public.orders where status <> 'Cancelled'), 0) as total_revenue,
  (select count(*) from public.orders) as total_orders,
  coalesce((select avg(total) from public.orders where status <> 'Cancelled'), 0) as avg_order_value,
  (select count(*) from public.products where stock <= reorder_level) as low_stock_count,
  (select count(*) from public.customers where role = 'customer') as total_customers,
  (select count(*) from public.return_damages where status = 'Pending') as pending_returns;

-- Enable Realtime publication for live sync
alter publication supabase_realtime add table
  public.products,
  public.orders,
  public.coupons,
  public.tickets,
  public.inventory_movements,
  public.return_damages,
  public.favorites,
  public.customers,
  public.fact_sales;
