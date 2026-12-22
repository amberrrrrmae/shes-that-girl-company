-- 001_schema.sql — ALLURE by She's That Girl Co.
-- Core tables for Public Storefront, Customer Account, Manager Portal & OLAP Cube

create extension if not exists "pgcrypto";

-- 1. Profiles / Customers (linked to auth.users)
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete cascade,
  email text unique not null,
  full_name text not null,
  phone text default '',
  role text not null default 'customer' check (role in ('customer', 'manager', 'admin')),
  tier text not null default 'Blush' check (tier in ('Blush', 'Rose', 'Plum')),
  points integer not null default 0 check (points >= 0 and points <= 2000),
  total_spent numeric(12,2) not null default 0,
  order_count integer not null default 0,
  segment text not null default 'New' check (segment in ('New', 'Loyal', 'VIP')),
  addresses jsonb not null default '[]'::jsonb,
  notes text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Categories
create table if not exists public.categories (
  id text primary key,
  name text unique not null,
  slug text unique not null,
  parent text,
  blurb text default '',
  image text default '',
  sub_categories jsonb not null default '[]'::jsonb,
  sort integer not null default 0
);

-- 3. Products
create table if not exists public.products (
  id text primary key,
  name text not null,
  slug text unique not null,
  brand text not null,
  category text not null,
  sub_category text not null default '',
  sku text unique not null,
  description text default '',
  ingredients text default '',
  how_to_use text default '',
  price numeric(12,2) not null,
  sale_price numeric(12,2),
  cost numeric(12,2) not null default 0,
  stock integer not null default 0,
  reserved integer not null default 0,
  sold integer not null default 0,
  damaged integer not null default 0,
  returned integer not null default 0,
  reorder_level integer not null default 10,
  skin_types jsonb not null default '[]'::jsonb,
  concerns jsonb not null default '[]'::jsonb,
  variants jsonb not null default '[]'::jsonb,
  rating numeric(3,2) not null default 5.0,
  review_count integer not null default 0,
  images jsonb not null default '[]'::jsonb,
  is_new boolean not null default false,
  is_best_seller boolean not null default false,
  status text not null default 'active' check (status in ('active', 'draft', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Coupons
create table if not exists public.coupons (
  code text primary key,
  type text not null check (type in ('percent', 'fixed', 'free_shipping')),
  value numeric(12,2) not null default 0,
  min_spend numeric(12,2) not null default 0,
  usage_limit integer not null default 1000,
  per_customer_limit integer not null default 1,
  start_date date not null default current_date,
  expiry_date date not null,
  categories jsonb not null default '[]'::jsonb,
  status text not null default 'active' check (status in ('active', 'inactive', 'expired')),
  used_count integer not null default 0,
  description text default ''
);

-- 5. Shipping Zones
create table if not exists public.shipping_zones (
  id text primary key,
  zone text unique not null,
  standard_fee numeric(10,2) not null default 120,
  express_fee numeric(10,2) not null default 220,
  eta_standard text not null default '3-5 days',
  eta_express text not null default '1-2 days',
  active_shipments integer not null default 0
);

-- 6. Orders
create table if not exists public.orders (
  order_number text primary key,
  user_id uuid references auth.users(id) on delete set null,
  user_email text not null,
  customer_name text not null,
  phone text not null,
  items_count integer not null default 0,
  items jsonb not null default '[]'::jsonb,
  subtotal numeric(12,2) not null default 0,
  discount numeric(12,2) not null default 0,
  shipping_fee numeric(12,2) not null default 0,
  points_redeemed integer not null default 0,
  points_earned integer not null default 0,
  total numeric(12,2) not null default 0,
  payment_method text not null,
  shipping_method text not null,
  coupon_code text,
  status text not null default 'Placed' check (status in ('Placed', 'Packed', 'Shipped', 'Out for delivery', 'Delivered', 'Cancelled')),
  address_line text not null,
  barangay text default '',
  city text not null,
  province text not null,
  region text not null,
  postal_code text default '',
  notes text default '',
  tracking_number text,
  placed_at timestamptz not null default now(),
  packed_at timestamptz,
  shipped_at timestamptz,
  out_for_delivery_at timestamptz,
  delivered_at timestamptz,
  eta text not null default '',
  return_status text
);

-- 7. Order Items (normalized)
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_number text not null references public.orders(order_number) on delete cascade,
  user_email text not null,
  product_id text not null references public.products(id) on delete restrict,
  sku text not null,
  name text not null,
  category text not null,
  sub_category text not null default '',
  brand text not null,
  unit_price numeric(12,2) not null,
  quantity integer not null check (quantity > 0),
  line_total numeric(12,2) not null,
  image text default ''
);

-- 8. Coupon Usage
create table if not exists public.coupon_usage (
  id uuid primary key default gen_random_uuid(),
  code text not null references public.coupons(code) on delete cascade,
  order_number text not null references public.orders(order_number) on delete cascade,
  user_email text not null,
  discount_amount numeric(12,2) not null default 0,
  used_at timestamptz not null default now()
);

-- 9. Favorites
create table if not exists public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  user_email text not null,
  product_id text not null references public.products(id) on delete cascade,
  product_slug text not null default '',
  name text not null default '',
  price numeric(12,2) not null default 0,
  image text default '',
  category text default '',
  created_at timestamptz not null default now(),
  unique(user_email, product_id)
);

-- 10. Rewards Ledger
create table if not exists public.rewards_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  user_email text not null,
  type text not null check (type in ('earn', 'redeem', 'adjust', 'expire')),
  points integer not null,
  balance_after integer not null,
  order_number text,
  note text default '',
  created_at timestamptz not null default now()
);

-- 11. Inventory Movements
create table if not exists public.inventory_movements (
  id text primary key,
  product_id text not null references public.products(id) on delete cascade,
  sku text not null,
  product_name text not null,
  type text not null check (type in ('sale', 'stock-in', 'damage', 'return', 'adjustment')),
  quantity integer not null,
  note text default '',
  order_ref text,
  balance_after integer not null,
  created_at timestamptz not null default now()
);

-- 12. Returns & Damages
create table if not exists public.return_damages (
  id text primary key,
  order_number text not null,
  product_id text not null,
  sku text not null,
  product_name text not null,
  type text not null check (type in ('return', 'damage')),
  quantity integer not null default 1,
  reason text not null,
  disposition text not null default 'Pending',
  status text not null default 'Pending' check (status in ('Pending', 'Approved', 'Completed', 'Rejected')),
  customer_email text not null,
  note text default '',
  logged_at timestamptz not null default now()
);

-- 13. Support Tickets
create table if not exists public.tickets (
  id text primary key,
  name text not null,
  email text not null,
  subject text not null,
  message text not null,
  order_number text,
  status text not null default 'Open' check (status in ('Open', 'In progress', 'Resolved')),
  priority text not null default 'Medium' check (priority in ('Low', 'Medium', 'High')),
  replies jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- 14. Settings
create table if not exists public.settings (
  key text primary key,
  value text not null,
  label text not null
);

-- 15. Login Attempts & Security Logs
create table if not exists public.login_attempts (
  email text primary key,
  failed_count integer not null default 0,
  locked_until timestamptz,
  last_attempt timestamptz not null default now(),
  last_status text not null default 'success'
);

create table if not exists public.security_logs (
  id text primary key,
  email text not null,
  event text not null,
  detail text not null,
  strikes integer not null default 0,
  severity text not null default 'low' check (severity in ('low', 'medium', 'high')),
  created_at timestamptz not null default now()
);

-- 16. OLAP Star Schema: FactSales + CubeSummary
create table if not exists public.fact_sales (
  id text primary key,
  order_number text not null,
  year integer not null,
  quarter text not null,
  month text not null,
  category text not null,
  sub_category text not null default '',
  product_name text not null,
  brand text not null,
  region text not null,
  province text not null,
  city text not null,
  customer_tier text not null,
  customer_segment text not null,
  customer_name text not null,
  payment_method text not null,
  coupon_used text not null default 'None',
  quantity_sold integer not null default 1,
  sales_amount numeric(12,2) not null default 0,
  discount_amount numeric(12,2) not null default 0,
  profit numeric(12,2) not null default 0,
  returns_qty integer not null default 0,
  damaged_qty integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.cube_summary (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  region text not null,
  year integer not null,
  quarter text not null,
  total_sales numeric(14,2) not null default 0,
  total_qty integer not null default 0,
  total_profit numeric(14,2) not null default 0,
  total_discount numeric(14,2) not null default 0,
  refreshed_at timestamptz not null default now()
);
