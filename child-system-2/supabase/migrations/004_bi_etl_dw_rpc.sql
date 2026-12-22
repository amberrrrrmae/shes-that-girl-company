-- 004_bi_etl_dw_rpc.sql — Galaxy Schema, SCD Type 2, Automated Data Cleaning ETL & Server-Side Checkout RPC

-- 1. SCD Type 2 Dimension Table for Customer Tier/Segment Historical Tracking
create table if not exists public.dim_customer_scd2 (
  surrogate_key uuid primary key default gen_random_uuid(),
  customer_email text not null,
  full_name text not null,
  tier text not null,
  segment text not null,
  valid_from timestamptz not null default now(),
  valid_to timestamptz,
  is_current boolean not null default true
);

create or replace function public.track_customer_scd2()
returns trigger
language plpgsql
security definer
as $$
begin
  if (tg_op = 'INSERT') then
    insert into public.dim_customer_scd2 (customer_email, full_name, tier, segment, valid_from, valid_to, is_current)
    values (new.email, new.full_name, new.tier, new.segment, now(), null, true);
  elsif (tg_op = 'UPDATE' and (old.tier is distinct from new.tier or old.segment is distinct from new.segment)) then
    update public.dim_customer_scd2
      set valid_to = now(), is_current = false
      where customer_email = new.email and is_current = true;
    insert into public.dim_customer_scd2 (customer_email, full_name, tier, segment, valid_from, valid_to, is_current)
    values (new.email, new.full_name, new.tier, new.segment, now(), null, true);
  end if;
  return new;
end;
$$;

drop trigger if exists trg_customer_scd2 on public.customers;
create trigger trg_customer_scd2
  after insert or update on public.customers
  for each row execute function public.track_customer_scd2();

-- 2. Galaxy Schema Fact Table: Point-in-Time Inventory Snapshot sharing Product & Time dimensions
create table if not exists public.fact_inventory_snapshot (
  snapshot_id uuid primary key default gen_random_uuid(),
  snapshot_date date not null default current_date,
  product_id text not null references public.products(id) on delete cascade,
  sku text not null,
  category text not null,
  on_hand integer not null default 0,
  reserved integer not null default 0,
  sold_cumulative integer not null default 0,
  valuation numeric(14,2) not null default 0,
  is_sold_out boolean not null default false
);

-- 3. Automated Data Cleaning SQL Job (Deduplication, COALESCE, MIN/MAX Outlier Guard, Region Standardization)
create or replace function public.run_automated_data_cleaning()
returns jsonb
language plpgsql
security definer
as $$
declare
  dup_count integer := 0;
  null_count integer := 0;
  outlier_count integer := 0;
  std_count integer := 0;
begin
  -- Step A: Deduplicate fact_sales by (order_number, product_name, year) using ROW_NUMBER()
  with ranked as (
    select ctid,
           row_number() over (partition by order_number, product_name, year order by created_at asc) as rn
    from public.fact_sales
  ),
  deleted as (
    delete from public.fact_sales
    where ctid in (select ctid from ranked where rn > 1)
    returning 1
  )
  select count(*) into dup_count from deleted;

  -- Step B: Replace NULL discounts / quantities safely using COALESCE
  update public.fact_sales
  set discount_amount = coalesce(discount_amount, 0),
      returns_qty = coalesce(returns_qty, 0),
      damaged_qty = coalesce(damaged_qty, 0)
  where discount_amount is null or returns_qty is null or damaged_qty is null;
  get diagnostics null_count = row_count;

  -- Step C: Outlier range enforcement (reject negative prices/quantities)
  update public.fact_sales
  set sales_amount = greatest(0, sales_amount),
      quantity_sold = greatest(1, quantity_sold)
  where sales_amount < 0 or quantity_sold <= 0;
  get diagnostics outlier_count = row_count;

  -- Step D: Format standardization (TRIM regions)
  update public.fact_sales
  set region = trim(region)
  where region <> trim(region);
  get diagnostics std_count = row_count;

  -- Capture fresh Galaxy Inventory Snapshot + refresh CubeSummary
  delete from public.fact_inventory_snapshot where snapshot_date = current_date;
  insert into public.fact_inventory_snapshot (snapshot_date, product_id, sku, category, on_hand, reserved, sold_cumulative, valuation, is_sold_out)
  select current_date, id, sku, category, stock, reserved, sold, (stock * cost), (stock <= 0)
  from public.products;

  perform public.refresh_cube_summary();

  return jsonb_build_object(
    'duplicates_removed', dup_count,
    'nulls_fixed', null_count,
    'outliers_corrected', outlier_count,
    'standardized_rows', std_count,
    'cleaned_at', now()
  );
end;
$$;

-- 4. Server-side Pricing & Atomic Order Validation RPC
create or replace function public.place_order_server(
  p_order_number text,
  p_user_email text,
  p_items jsonb,
  p_shipping_fee numeric,
  p_coupon_code text default null,
  p_points_redeemed integer default 0
)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_subtotal numeric(12,2) := 0;
  v_discount numeric(12,2) := 0;
  v_points_discount numeric(12,2) := 0;
  v_total numeric(12,2) := 0;
  v_item jsonb;
  v_prod record;
  v_qty integer;
  v_unit_price numeric(12,2);
begin
  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := greatest(1, coalesce((v_item->>'quantity')::integer, 1));
    select * into v_prod from public.products where id = (v_item->>'product_id') for update;
    if not found then
      raise exception 'Product % not found', v_item->>'product_id';
    end if;
    if v_prod.stock < v_qty then
      raise exception 'Insufficient stock for %', v_prod.name;
    end if;
    v_unit_price := case when v_prod.sale_price is not null and v_prod.sale_price > 0 then v_prod.sale_price else v_prod.price end;
    v_subtotal := v_subtotal + (v_unit_price * v_qty);
  end loop;

  if p_points_redeemed > 0 then
    v_points_discount := floor(p_points_redeemed / 100.0) * 50.0;
  end if;

  v_total := greatest(0, v_subtotal - v_discount - v_points_discount + coalesce(p_shipping_fee, 0));

  return jsonb_build_object(
    'order_number', p_order_number,
    'server_subtotal', v_subtotal,
    'server_total', v_total,
    'points_earned', least(2000, floor(v_total / 100.0)::integer)
  );
end;
$$;

-- RLS for new manager-only warehouse tables
alter table public.dim_customer_scd2 enable row level security;
alter table public.fact_inventory_snapshot enable row level security;
create policy "manager_all_scd2" on public.dim_customer_scd2 for all using (public.is_manager()) with check (public.is_manager());
create policy "manager_all_inv_snap" on public.fact_inventory_snapshot for all using (public.is_manager()) with check (public.is_manager());
