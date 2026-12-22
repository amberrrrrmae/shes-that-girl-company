-- 002_rls_triggers_views_rpc.sql: RLS, triggers, views, RPC, and Realtime

-- Helper: check if current authenticated user is a manager
create or replace function public.is_manager()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'manager'
  );
$$;

-- Enable RLS on all tables
alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.reviews enable row level security;
alter table public.subscribers enable row level security;
alter table public.wishlists enable row level security;
alter table public.cart_items enable row level security;

-- PROFILES policies
create policy "profiles_select_own_or_manager" on public.profiles
  for select using (id = auth.uid() or public.is_manager());
create policy "profiles_update_own" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

-- PRODUCTS policies (public read active, manager read/write all)
create policy "products_public_read_active" on public.products
  for select using (status = 'active' or public.is_manager());
create policy "products_manager_insert" on public.products
  for insert with check (public.is_manager());
create policy "products_manager_update" on public.products
  for update using (public.is_manager()) with check (public.is_manager());
create policy "products_manager_delete" on public.products
  for delete using (public.is_manager());

-- ORDERS policies (guest/customer insert, own orders or manager select, manager update)
create policy "orders_select_own_or_manager" on public.orders
  for select using (
    public.is_manager()
    or user_id = auth.uid()
    or (auth.jwt() ->> 'email' is not null and lower(customer_email) = lower(auth.jwt() ->> 'email'))
  );
create policy "orders_public_insert" on public.orders
  for insert with check (true);
create policy "orders_manager_update" on public.orders
  for update using (public.is_manager()) with check (public.is_manager());
drop policy if exists "orders_manager_delete" on public.orders;
create policy "orders_manager_delete" on public.orders
  for delete using (public.is_manager());

-- REVIEWS policies (public read, public/customer insert)
create policy "reviews_public_read" on public.reviews
  for select using (true);
create policy "reviews_public_insert" on public.reviews
  for insert with check (true);
create policy "reviews_manager_delete" on public.reviews
  for delete using (public.is_manager());

-- SUBSCRIBERS policies (public insert, manager read)
create policy "subscribers_public_insert" on public.subscribers
  for insert with check (true);
create policy "subscribers_manager_read" on public.subscribers
  for select using (public.is_manager());

-- WISHLISTS policies (customer owns rows)
create policy "wishlists_own_all" on public.wishlists
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- CART_ITEMS policies (customer owns rows)
create policy "cart_items_own_all" on public.cart_items
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- TRIGGER 1: auto-create profile row on auth.users signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    case when coalesce(new.raw_user_meta_data ->> 'role', '') = 'manager' then 'manager' else 'customer' end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- TRIGGER 2: recalculate product rating and review_count when reviews change
create or replace function public.recalc_product_rating()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_slug text;
  avg_rating numeric(3,1);
  total_reviews integer;
begin
  target_slug := coalesce(new.product_slug, old.product_slug);

  select coalesce(round(avg(rating)::numeric, 1), 5.0), count(*)::integer
  into avg_rating, total_reviews
  from public.reviews
  where product_slug = target_slug;

  update public.products
  set rating = avg_rating,
      review_count = total_reviews
  where slug = target_slug;

  return coalesce(new, old);
end;
$$;

drop trigger if exists trg_recalc_product_rating on public.reviews;
create trigger trg_recalc_product_rating
  after insert or update or delete on public.reviews
  for each row execute function public.recalc_product_rating();

-- VIEW: Studio customer summary roll-up
create or replace view public.studio_customer_summary as
select
  lower(customer_email) as email,
  max(customer_name) as name,
  max(customer_phone) as phone,
  max(province) as province,
  count(*)::integer as order_count,
  coalesce(sum(total) filter (where status in ('paid', 'fulfilled')), 0)::integer as lifetime_spend,
  max(order_date) as last_order_date
from public.orders
group by lower(customer_email);

-- RPC: place_order with server-side catalog re-pricing
create or replace function public.place_order(
  p_customer_name text,
  p_customer_email text,
  p_customer_phone text,
  p_address text,
  p_city text,
  p_province text,
  p_postal_code text,
  p_notes text,
  p_payment_method text,
  p_channel text,
  p_items jsonb
)
returns public.orders
language plpgsql
security definer
set search_path = public
as $$
declare
  v_item jsonb;
  v_prod public.products%rowtype;
  v_qty integer;
  v_line_total integer;
  v_subtotal integer := 0;
  v_shipping integer := 0;
  v_total integer := 0;
  v_item_count integer := 0;
  v_verified_items jsonb := '[]'::jsonb;
  v_order_number text;
  v_order public.orders%rowtype;
begin
  for v_item in select * from jsonb_array_elements(p_items) loop
    select * into v_prod
    from public.products
    where slug = (v_item ->> 'product_slug')
    limit 1;

    if not found then
      raise exception 'Product not found: %', (v_item ->> 'product_slug');
    end if;

    v_qty := greatest(1, least(20, coalesce((v_item ->> 'quantity')::integer, 1)));
    v_line_total := v_prod.price * v_qty;
    v_subtotal := v_subtotal + v_line_total;
    v_item_count := v_item_count + v_qty;

    v_verified_items := v_verified_items || jsonb_build_array(
      jsonb_build_object(
        'product_id', v_prod.id,
        'product_slug', v_prod.slug,
        'name', v_prod.name,
        'category', v_prod.category,
        'size', coalesce(v_item ->> 'size', 'One size'),
        'color', coalesce(v_item ->> 'color', 'Standard'),
        'quantity', v_qty,
        'unit_price', v_prod.price,
        'line_total', v_line_total,
        'image', v_prod.images ->> 0
      )
    );
  end loop;

  if v_subtotal >= 2500 or v_subtotal = 0 then
    v_shipping := 0;
  else
    v_shipping := 150;
  end if;
  v_total := v_subtotal + v_shipping;

  v_order_number := 'FT-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 5));

  insert into public.orders (
    id, order_number, user_id, customer_name, customer_email, customer_phone,
    address, city, province, postal_code, notes, items,
    subtotal, shipping, total, status, payment_method, channel, order_date, item_count
  ) values (
    'ord-' || extract(epoch from clock_timestamp())::bigint::text,
    v_order_number,
    auth.uid(),
    p_customer_name,
    p_customer_email,
    p_customer_phone,
    p_address,
    p_city,
    p_province,
    p_postal_code,
    coalesce(p_notes, ''),
    v_verified_items,
    v_subtotal,
    v_shipping,
    v_total,
    'paid',
    p_payment_method,
    coalesce(p_channel, 'web'),
    to_char(current_date, 'YYYY-MM-DD'),
    v_item_count
  )
  returning * into v_order;

  return v_order;
end;
$$;

-- REALTIME publication
alter publication supabase_realtime add table public.products, public.orders, public.reviews, public.wishlists, public.cart_items;
