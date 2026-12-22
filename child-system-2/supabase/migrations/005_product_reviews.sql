-- 005_product_reviews.sql — Verified Purchase Product Ratings & Optional Reviews

create table if not exists public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  product_id text not null,
  order_number text not null,
  user_id uuid,
  user_email text not null,
  reviewer_name text not null,
  variant text not null default '',
  rating integer not null check (rating between 1 and 5),
  comment text not null default '',
  status text not null default 'published' check (status in ('published', 'pending', 'hidden')),
  verified_purchase boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_email, order_number, product_id)
);

create index if not exists idx_product_reviews_product_status
  on public.product_reviews (product_id, status, created_at desc);

create index if not exists idx_product_reviews_order
  on public.product_reviews (order_number, user_email);

alter table public.product_reviews enable row level security;

drop policy if exists "Public can read published reviews" on public.product_reviews;
create policy "Public can read published reviews"
  on public.product_reviews for select
  using (status = 'published');

drop policy if exists "Customers can read own reviews" on public.product_reviews;
create policy "Customers can read own reviews"
  on public.product_reviews for select
  using (lower(user_email) = lower(coalesce(auth.jwt()->>'email', '')));
