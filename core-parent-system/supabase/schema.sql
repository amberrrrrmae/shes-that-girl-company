-- She's That Girl Co. Superadmin & BI Warehouse Schema
-- Run once in Supabase SQL Editor: https://supabase.com/dashboard/project/uyzsqiskbqtpljmyymhs/sql/new

create table if not exists public.stg_products (
  id text primary key,
  sku text not null,
  name text not null,
  org text not null,
  category text not null,
  unit_price numeric not null,
  unit_cost numeric not null,
  stock integer not null default 0,
  reorder_point integer not null default 10,
  source text default 'Core',
  added_at text
);

create table if not exists public.stg_sales_facts (
  id text primary key,
  order_number text not null,
  date text not null,
  timestamp text not null,
  year integer not null,
  quarter text not null,
  month integer not null,
  month_label text not null,
  org text not null,
  product_id text not null,
  product text not null,
  category text not null,
  region text not null,
  city text not null,
  customer text not null,
  segment text not null,
  payment_method text not null,
  qty integer not null,
  unit_price numeric not null,
  discount numeric not null default 0,
  cost numeric not null,
  gross_sales numeric not null,
  net_revenue numeric not null,
  profit numeric not null,
  returned boolean not null default false
);

create table if not exists public.stg_stock_movements (
  id text primary key,
  date text not null,
  timestamp text not null,
  product_id text not null,
  product text not null,
  org text not null,
  delta integer not null,
  reason text not null,
  ref text not null
);

create table if not exists public.stg_damages (
  id text primary key,
  date text not null,
  timestamp text not null,
  product_id text not null,
  product text not null,
  org text not null,
  qty integer not null,
  loss_amount numeric not null,
  reason text not null,
  reported_by text not null
);

create table if not exists public.stg_org_accounts (
  id text primary key,
  name text not null,
  email text not null,
  org text not null,
  role text not null,
  password_hash text not null,
  status text not null,
  failed_attempts integer not null default 0,
  locked_until text,
  last_login text not null,
  created_at text not null
);

create table if not exists public.stg_activity_logs (
  id text primary key,
  date text not null,
  timestamp text not null,
  actor text not null,
  org text not null,
  action text not null,
  detail text not null,
  category text not null
);

create table if not exists public.stg_auth_logs (
  id text primary key,
  date text not null,
  timestamp text not null,
  email text not null,
  org text not null,
  status text not null,
  reason text not null,
  ip text not null
);

create table if not exists public.stg_inquiries (
  id text primary key,
  name text not null,
  email text not null,
  house text not null,
  piece text,
  note text not null,
  date text not null,
  timestamp text not null,
  status text not null
);

create table if not exists public.stg_suppliers (
  id text primary key,
  name text not null,
  org text not null,
  specialty text not null,
  location text not null,
  phone text not null,
  email text not null,
  website text,
  lead_time_days integer not null default 5,
  moq integer not null default 40
);

create table if not exists public.stg_purchase_orders (
  id text primary key,
  po_number text not null,
  date text not null,
  timestamp text not null,
  org text not null,
  supplier_id text not null,
  supplier_name text not null,
  product_id text not null,
  product text not null,
  qty integer not null,
  unit_cost numeric not null,
  total_cost numeric not null,
  note text,
  status text not null
);

create table if not exists public.stg_restock_requests (
  id text primary key,
  date text not null,
  timestamp text not null,
  org text not null,
  requested_by text not null,
  product_id text not null,
  product text not null,
  current_stock integer not null default 0,
  requested_qty integer not null,
  note text not null,
  status text not null,
  supplier_id text,
  supplier_name text,
  po_number text,
  admin_reply text,
  notified_back_at text
);

create table if not exists public.stg_store_settings (
  id text primary key,
  max_login_attempts integer not null default 3,
  lockout_hours integer not null default 5,
  mfa_required boolean not null default true,
  auto_nightly_etl boolean not null default true,
  default_currency text not null default 'PHP',
  tax_rate_pct numeric not null default 12,
  house_email text not null
);

-- Enable RLS + open policies for connected client sync (tighten with Auth JWT later)
do $$
declare
  tbl text;
  tbls text[] := array[
    'stg_products', 'stg_sales_facts', 'stg_stock_movements', 'stg_damages',
    'stg_org_accounts', 'stg_activity_logs', 'stg_auth_logs', 'stg_inquiries',
    'stg_suppliers', 'stg_purchase_orders', 'stg_restock_requests', 'stg_store_settings'
  ];
begin
  foreach tbl in array tbls loop
    execute format('alter table public.%I enable row level security;', tbl);
    execute format('drop policy if exists "Allow anon all %s" on public.%I;', tbl, tbl);
    execute format('create policy "Allow anon all %s" on public.%I for all to anon, authenticated using (true) with check (true);', tbl, tbl);
  end loop;
end $$;

-- Enable Supabase Realtime replication for key live tables
do $$
declare
  rt_tbl text;
  rt_tbls text[] := array[
    'stg_products', 'stg_sales_facts', 'stg_inquiries', 'stg_restock_requests', 'stg_purchase_orders'
  ];
begin
  foreach rt_tbl in array rt_tbls loop
    begin
      execute format('alter publication supabase_realtime add table public.%I;', rt_tbl);
    exception when duplicate_object then
      null;
    end;
  end loop;
end $$;
