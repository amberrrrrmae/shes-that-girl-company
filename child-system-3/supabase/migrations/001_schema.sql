-- 001_schema.sql: Core schema for fitte storefront and manager studio

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  name text not null default '',
  role text not null default 'customer' check (role in ('customer', 'manager')),
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id text primary key,
  slug text unique not null,
  name text not null,
  category text not null check (category in ('clothing', 'bottoms', 'bags', 'footwear', 'jewelry')),
  price integer not null default 0,
  compare_at_price integer,
  badge text,
  is_new boolean not null default false,
  is_featured boolean not null default false,
  images jsonb not null default '[]'::jsonb,
  colors jsonb not null default '[]'::jsonb,
  sizes jsonb not null default '[]'::jsonb,
  stock integer not null default 0,
  rating numeric(3,1) not null default 5.0,
  review_count integer not null default 0,
  description text not null default '',
  details jsonb not null default '[]'::jsonb,
  status text not null default 'active' check (status in ('active', 'draft')),
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id text primary key,
  order_number text unique not null,
  user_id uuid references auth.users(id) on delete set null,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  address text not null,
  city text not null,
  province text not null,
  postal_code text not null,
  notes text default '',
  items jsonb not null default '[]'::jsonb,
  subtotal integer not null,
  shipping integer not null,
  total integer not null,
  status text not null default 'paid' check (status in ('pending', 'paid', 'fulfilled', 'cancelled', 'refunded')),
  payment_method text not null check (payment_method in ('card', 'cash_on_delivery', 'bank_transfer', 'e_wallet')),
  channel text not null default 'web' check (channel in ('web', 'mobile', 'studio')),
  order_date text not null,
  item_count integer not null,
  created_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id text primary key,
  product_slug text not null references public.products(slug) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  author_name text not null,
  rating integer not null check (rating >= 1 and rating <= 5),
  title text,
  body text not null,
  size_bought text not null default 'One size',
  created_date text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.subscribers (
  id text primary key,
  email text unique not null,
  source text not null default 'footer',
  created_date text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_slug text not null references public.products(slug) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, product_slug)
);

create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item_key text not null,
  product_slug text not null references public.products(slug) on delete cascade,
  size text not null,
  color text not null,
  quantity integer not null check (quantity >= 1 and quantity <= 9),
  updated_at timestamptz not null default now(),
  unique (user_id, item_key)
);

create index if not exists idx_products_category_status on public.products (category, status);
create index if not exists idx_orders_email on public.orders (lower(customer_email));
create index if not exists idx_orders_date on public.orders (order_date desc);
create index if not exists idx_reviews_product_slug on public.reviews (product_slug);
create index if not exists idx_wishlists_user_id on public.wishlists (user_id);
create index if not exists idx_cart_items_user_id on public.cart_items (user_id);
