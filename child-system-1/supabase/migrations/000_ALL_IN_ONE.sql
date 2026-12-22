-- ============================================================================
-- POISE ON PAPER (SHE'S THAT GIRL CO.) — ALL-IN-ONE SUPABASE SETUP + LIVE SEED
-- Paste this entire file into Supabase SQL Editor -> Run
-- ============================================================================

-- 001_schema_tables.sql
-- Poise on Paper (She's That Girl Co.) — Core OLTP & Operational Tables

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Organizations
CREATE TABLE IF NOT EXISTS public.organizations (
  organization_id integer PRIMARY KEY,
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  category text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  on_vacation boolean NOT NULL DEFAULT false,
  currency text NOT NULL DEFAULT 'PHP',
  timezone text NOT NULL DEFAULT 'Asia/Manila',
  contact_email text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2. User Profiles (synced with auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  organization_id integer REFERENCES public.organizations(organization_id) DEFAULT 2,
  email text UNIQUE NOT NULL,
  full_name text NOT NULL,
  phone text DEFAULT '',
  role text NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'staff', 'manager', 'admin')),
  is_active boolean NOT NULL DEFAULT true,
  is_banned boolean NOT NULL DEFAULT false,
  email_verified boolean NOT NULL DEFAULT false,
  two_factor_enabled boolean NOT NULL DEFAULT false,
  last_login_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Customers CRM & Loyalty State
CREATE TABLE IF NOT EXISTS public.customers (
  customer_id text PRIMARY KEY,
  user_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  organization_id integer NOT NULL DEFAULT 2 REFERENCES public.organizations(organization_id),
  email text NOT NULL,
  full_name text NOT NULL,
  phone text NOT NULL DEFAULT '',
  tier text NOT NULL DEFAULT 'Bronze Petal' CHECK (tier IN ('Bronze Petal', 'Silver Petal', 'Gold Petal', 'VIP Bloom')),
  points_balance integer NOT NULL DEFAULT 50,
  points_earned_this_month integer NOT NULL DEFAULT 0,
  total_spent numeric(12,2) NOT NULL DEFAULT 0,
  order_count integer NOT NULL DEFAULT 0,
  city text NOT NULL DEFAULT '',
  province text NOT NULL DEFAULT '',
  region text NOT NULL DEFAULT '',
  street_address text NOT NULL DEFAULT '',
  segment text NOT NULL DEFAULT 'New' CHECK (segment IN ('New', 'Returning', 'VIP')),
  bio text,
  birthday date,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 4. Customer Saved Delivery Addresses
CREATE TABLE IF NOT EXISTS public.customer_addresses (
  address_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  label text NOT NULL DEFAULT 'Home',
  recipient_name text NOT NULL,
  phone text NOT NULL,
  line1 text NOT NULL,
  city text NOT NULL,
  province text NOT NULL,
  postal_code text NOT NULL,
  delivery_notes text NOT NULL DEFAULT '',
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 5. Products Catalog
CREATE TABLE IF NOT EXISTS public.products (
  product_id text PRIMARY KEY,
  organization_id integer NOT NULL DEFAULT 2 REFERENCES public.organizations(organization_id),
  sku text UNIQUE NOT NULL,
  name text NOT NULL,
  product_type text NOT NULL,
  description text NOT NULL DEFAULT '',
  price numeric(10,2) NOT NULL,
  sale_price numeric(10,2),
  points_exclusive boolean NOT NULL DEFAULT false,
  points_cost integer,
  units_on_hand integer NOT NULL DEFAULT 0,
  reorder_level integer NOT NULL DEFAULT 12,
  is_active boolean NOT NULL DEFAULT true,
  is_visible boolean NOT NULL DEFAULT true,
  cover_type text NOT NULL DEFAULT 'Croc-embossed Leather',
  page_spec text NOT NULL DEFAULT '',
  size text NOT NULL DEFAULT 'A5 Compact',
  rating numeric(3,2) NOT NULL DEFAULT 5.0,
  review_count integer NOT NULL DEFAULT 0,
  image_primary text NOT NULL DEFAULT '',
  image_secondary text NOT NULL DEFAULT '',
  collection_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 6. Product Variants
CREATE TABLE IF NOT EXISTS public.product_variants (
  variant_id text PRIMARY KEY,
  product_id text NOT NULL REFERENCES public.products(product_id) ON DELETE CASCADE,
  color_name text NOT NULL,
  color_hex text NOT NULL DEFAULT '#5E0A0A',
  charm_name text NOT NULL DEFAULT '',
  sku_suffix text NOT NULL DEFAULT '',
  stock_quantity integer NOT NULL DEFAULT 0,
  image_url text NOT NULL DEFAULT ''
);

-- 7. Wishlist Items (Max 10 items per user enforced by trigger)
CREATE TABLE IF NOT EXISTS public.wishlist_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id text NOT NULL REFERENCES public.products(product_id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, product_id)
);

-- 8. Persistent Cart Items
CREATE TABLE IF NOT EXISTS public.cart_items (
  cart_item_id text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id text NOT NULL REFERENCES public.products(product_id) ON DELETE CASCADE,
  quantity integer NOT NULL CHECK (quantity > 0),
  selected_color text NOT NULL DEFAULT '',
  selected_charm text NOT NULL DEFAULT '',
  is_points_redemption boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 9. Vouchers & Promo Codes
CREATE TABLE IF NOT EXISTS public.vouchers (
  voucher_id text PRIMARY KEY,
  organization_id integer REFERENCES public.organizations(organization_id),
  code text UNIQUE NOT NULL,
  type text NOT NULL CHECK (type IN ('percentage', 'fixed', 'shipping_discount', 'free_shipping')),
  discount_value numeric(10,2) NOT NULL,
  min_spend numeric(10,2) NOT NULL DEFAULT 0,
  max_discount_cap numeric(10,2),
  usage_limit_total integer NOT NULL DEFAULT 500,
  usage_count integer NOT NULL DEFAULT 0,
  usage_limit_per_user integer NOT NULL DEFAULT 1,
  start_date timestamptz NOT NULL DEFAULT now(),
  end_date timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'Active' CHECK (status IN ('Draft', 'Scheduled', 'Active', 'Expired', 'Paused', 'Depleted')),
  audience text NOT NULL DEFAULT 'all',
  assigned_customer_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 10. Orders
CREATE TABLE IF NOT EXISTS public.orders (
  order_id text PRIMARY KEY,
  organization_id integer NOT NULL DEFAULT 2 REFERENCES public.organizations(organization_id),
  order_number text UNIQUE NOT NULL,
  receipt_number text UNIQUE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  customer_id text NOT NULL,
  customer_name text NOT NULL,
  customer_email text NOT NULL,
  customer_phone text NOT NULL,
  shipping_address jsonb NOT NULL,
  subtotal numeric(12,2) NOT NULL,
  discount_amount numeric(12,2) NOT NULL DEFAULT 0,
  voucher_code text,
  shipping_fee numeric(10,2) NOT NULL DEFAULT 120,
  total_amount numeric(12,2) NOT NULL,
  status text NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Paid', 'Packed', 'Shipped', 'Out for delivery', 'Delivered', 'Cancelled', 'Return requested', 'Refunded')),
  payment_method text NOT NULL CHECK (payment_method IN ('Cash on Delivery', 'GCash', 'Card / Bank')),
  payment_status text NOT NULL DEFAULT 'Pending' CHECK (payment_status IN ('Pending', 'Awaiting Verification', 'Verified', 'Failed')),
  gcash_screenshot_url text,
  points_earned integer NOT NULL DEFAULT 0,
  points_redeemed integer NOT NULL DEFAULT 0,
  courier_name text DEFAULT 'J&T Express Philippines',
  tracking_number text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 11. Order Items
CREATE TABLE IF NOT EXISTS public.order_items (
  order_item_id text PRIMARY KEY,
  order_id text NOT NULL REFERENCES public.orders(order_id) ON DELETE CASCADE,
  organization_id integer NOT NULL DEFAULT 2,
  product_id text NOT NULL,
  product_name text NOT NULL,
  sku text NOT NULL,
  unit_price numeric(10,2) NOT NULL,
  quantity integer NOT NULL,
  total_price numeric(12,2) NOT NULL,
  selected_color text DEFAULT '',
  selected_charm text DEFAULT '',
  image_url text DEFAULT '',
  is_points_redemption boolean NOT NULL DEFAULT false,
  points_paid integer DEFAULT 0
);

-- 12. Voucher Redemptions
CREATE TABLE IF NOT EXISTS public.voucher_redemptions (
  redemption_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id integer NOT NULL DEFAULT 2,
  voucher_id text NOT NULL REFERENCES public.vouchers(voucher_id) ON DELETE CASCADE,
  voucher_code text NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  customer_id text NOT NULL,
  order_id text NOT NULL REFERENCES public.orders(order_id) ON DELETE CASCADE,
  discount_applied numeric(10,2) NOT NULL DEFAULT 0,
  redeemed_at timestamptz NOT NULL DEFAULT now()
);

-- 13. Inventory Movements Ledger
CREATE TABLE IF NOT EXISTS public.inventory_movements (
  movement_id text PRIMARY KEY,
  organization_id integer NOT NULL DEFAULT 2,
  product_id text NOT NULL REFERENCES public.products(product_id) ON DELETE CASCADE,
  product_name text NOT NULL,
  sku text NOT NULL,
  type text NOT NULL CHECK (type IN ('received', 'sold', 'damaged', 'returned', 'adjusted')),
  quantity integer NOT NULL,
  stock_before integer NOT NULL DEFAULT 0,
  stock_after integer NOT NULL DEFAULT 0,
  reason text,
  user_name text NOT NULL,
  reference_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 14. Damage Records
CREATE TABLE IF NOT EXISTS public.damage_records (
  damage_id text PRIMARY KEY,
  organization_id integer NOT NULL DEFAULT 2,
  product_id text NOT NULL REFERENCES public.products(product_id) ON DELETE CASCADE,
  product_name text NOT NULL,
  sku text NOT NULL,
  quantity integer NOT NULL,
  unit_cost numeric(10,2) NOT NULL,
  total_loss numeric(12,2) NOT NULL,
  reason text NOT NULL,
  photo_url text NOT NULL DEFAULT '',
  logged_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 15. Return Requests
CREATE TABLE IF NOT EXISTS public.return_requests (
  return_id text PRIMARY KEY,
  organization_id integer NOT NULL DEFAULT 2,
  order_id text NOT NULL REFERENCES public.orders(order_id) ON DELETE CASCADE,
  order_number text NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  customer_id text NOT NULL,
  customer_name text NOT NULL,
  customer_email text NOT NULL,
  product_id text NOT NULL,
  product_name text NOT NULL,
  quantity integer NOT NULL DEFAULT 1,
  reason text NOT NULL,
  preferred_resolution text NOT NULL,
  condition_assessment text CHECK (condition_assessment IN ('restock', 'damaged', 'dispose')),
  status text NOT NULL DEFAULT 'Requested' CHECK (status IN ('Requested', 'Approved', 'Item Received', 'Resolved', 'Rejected')),
  photo_url text,
  customer_notes text NOT NULL DEFAULT '',
  staff_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);

-- 16. Support Tickets
CREATE TABLE IF NOT EXISTS public.support_tickets (
  ticket_id text PRIMARY KEY,
  organization_id integer NOT NULL DEFAULT 2,
  ticket_number text UNIQUE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  customer_name text NOT NULL,
  customer_email text NOT NULL,
  subject text NOT NULL,
  category text NOT NULL,
  status text NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'In Progress', 'Waiting on Customer', 'Resolved')),
  priority text NOT NULL DEFAULT 'Medium' CHECK (priority IN ('Low', 'Medium', 'High')),
  order_id text,
  sla_deadline timestamptz NOT NULL DEFAULT (now() + interval '24 hours'),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 17. Support Ticket Messages
CREATE TABLE IF NOT EXISTS public.support_ticket_messages (
  message_id text PRIMARY KEY,
  ticket_id text NOT NULL REFERENCES public.support_tickets(ticket_id) ON DELETE CASCADE,
  sender text NOT NULL CHECK (sender IN ('customer', 'staff', 'manager', 'admin')),
  sender_name text NOT NULL,
  content text NOT NULL,
  timestamp timestamptz NOT NULL DEFAULT now()
);

-- 18. Rewards / Points Settings
CREATE TABLE IF NOT EXISTS public.points_settings (
  organization_id integer PRIMARY KEY REFERENCES public.organizations(organization_id),
  earn_rate_php integer NOT NULL DEFAULT 399,
  earn_points integer NOT NULL DEFAULT 10,
  balance_cap integer NOT NULL DEFAULT 500,
  per_order_cap integer NOT NULL DEFAULT 100,
  monthly_cap integer NOT NULL DEFAULT 200,
  expiration_months integer NOT NULL DEFAULT 12,
  is_earning_enabled boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 19. Points Transactions Ledger
CREATE TABLE IF NOT EXISTS public.points_transactions (
  transaction_id text PRIMARY KEY,
  organization_id integer NOT NULL DEFAULT 2,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  customer_id text NOT NULL,
  type text NOT NULL CHECK (type IN ('earned', 'redeemed', 'expired', 'adjusted')),
  points integer NOT NULL,
  order_id text,
  note text NOT NULL,
  balance_after integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 20. Storefront Presentation Configuration
CREATE TABLE IF NOT EXISTS public.storefront_config (
  organization_id integer PRIMARY KEY REFERENCES public.organizations(organization_id),
  announcement_bar text NOT NULL DEFAULT '',
  announcement_text text NOT NULL DEFAULT '',
  enable_announcement_bar boolean NOT NULL DEFAULT true,
  hero_tag text NOT NULL DEFAULT '',
  hero_headline text NOT NULL DEFAULT '',
  hero_subheadline text NOT NULL DEFAULT '',
  featured_section_title text NOT NULL DEFAULT '',
  marquee_text text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 21. Staff Invites (Invite-only provisioning)
CREATE TABLE IF NOT EXISTS public.staff_invites (
  invite_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token text UNIQUE NOT NULL,
  organization_id integer NOT NULL DEFAULT 2,
  email text NOT NULL,
  full_name text NOT NULL,
  role text NOT NULL CHECK (role IN ('staff', 'manager', 'admin')),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  expires_at timestamptz NOT NULL,
  used boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 22. Login Attempts & Lockouts (Server-side strike enforcement)
CREATE TABLE IF NOT EXISTS public.login_attempts (
  email text PRIMARY KEY,
  failed_count integer NOT NULL DEFAULT 0,
  last_ip text,
  locked_until timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 23. Immutable Audit Logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
  audit_id text PRIMARY KEY,
  organization_id integer,
  user_id text NOT NULL,
  user_name text NOT NULL,
  user_role text NOT NULL,
  action text NOT NULL,
  module text NOT NULL,
  ip_address text DEFAULT '0.0.0.0',
  user_agent text DEFAULT '',
  timestamp timestamptz NOT NULL DEFAULT now(),
  details text NOT NULL DEFAULT ''
);

-- 24. Email Dispatch Logs
CREATE TABLE IF NOT EXISTS public.email_logs (
  email_id text PRIMARY KEY,
  organization_id integer,
  recipient_email text NOT NULL,
  recipient_name text NOT NULL,
  subject text NOT NULL,
  template_type text NOT NULL,
  body_html text NOT NULL,
  status text NOT NULL DEFAULT 'Delivered',
  sent_at timestamptz NOT NULL DEFAULT now()
);

-- 25. OLAP Warehouse ETL Runs
CREATE TABLE IF NOT EXISTS public.olap_etl_runs (
  run_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id integer NOT NULL DEFAULT 2,
  triggered_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  sales_rows integer NOT NULL DEFAULT 0,
  inventory_rows integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'completed',
  ran_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_products_org_vis ON public.products(organization_id, is_visible);
CREATE INDEX IF NOT EXISTS idx_variants_product ON public.product_variants(product_id);
CREATE INDEX IF NOT EXISTS idx_wishlist_user ON public.wishlist_items(user_id);
CREATE INDEX IF NOT EXISTS idx_cart_user ON public.cart_items(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_user_created ON public.orders(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_email ON public.orders(customer_email);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_points_tx_customer ON public.points_transactions(customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tickets_email ON public.support_tickets(customer_email, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ticket_msgs_ticket ON public.support_ticket_messages(ticket_id, timestamp ASC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_ts ON public.audit_logs(timestamp DESC);

-- 002_rls_and_helpers.sql
-- Role helpers & strict Row Level Security across all 25 tables

CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT role FROM public.profiles WHERE id = auth.uid() AND is_active = true AND is_banned = false LIMIT 1),
    'customer'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
      AND role IN ('staff', 'manager', 'admin')
      AND is_active = true
      AND is_banned = false
  );
$$;

CREATE OR REPLACE FUNCTION public.is_manager_or_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
      AND role IN ('manager', 'admin')
      AND is_active = true
      AND is_banned = false
  );
$$;

-- Enable RLS on all tables
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlist_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vouchers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.voucher_redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.damage_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.return_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_ticket_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.points_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.points_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.storefront_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.login_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.olap_etl_runs ENABLE ROW LEVEL SECURITY;

-- PUBLIC / ANON READABLE POLICIES
DROP POLICY IF EXISTS "organizations_public_read" ON public.organizations;
CREATE POLICY "organizations_public_read" ON public.organizations
  FOR SELECT USING (is_active = true OR public.is_staff());

DROP POLICY IF EXISTS "products_public_read" ON public.products;
CREATE POLICY "products_public_read" ON public.products
  FOR SELECT USING ((is_visible = true AND is_active = true) OR public.is_staff());

DROP POLICY IF EXISTS "products_staff_write" ON public.products;
CREATE POLICY "products_staff_write" ON public.products
  FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());

DROP POLICY IF EXISTS "product_variants_public_read" ON public.product_variants;
CREATE POLICY "product_variants_public_read" ON public.product_variants
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "product_variants_staff_write" ON public.product_variants;
CREATE POLICY "product_variants_staff_write" ON public.product_variants
  FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());

DROP POLICY IF EXISTS "vouchers_public_read" ON public.vouchers;
CREATE POLICY "vouchers_public_read" ON public.vouchers
  FOR SELECT USING (status = 'Active' OR public.is_staff());

DROP POLICY IF EXISTS "vouchers_staff_write" ON public.vouchers;
CREATE POLICY "vouchers_staff_write" ON public.vouchers
  FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());

DROP POLICY IF EXISTS "points_settings_public_read" ON public.points_settings;
CREATE POLICY "points_settings_public_read" ON public.points_settings
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "points_settings_manager_write" ON public.points_settings;
CREATE POLICY "points_settings_manager_write" ON public.points_settings
  FOR ALL USING (public.is_manager_or_admin()) WITH CHECK (public.is_manager_or_admin());

DROP POLICY IF EXISTS "storefront_config_public_read" ON public.storefront_config;
CREATE POLICY "storefront_config_public_read" ON public.storefront_config
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "storefront_config_manager_write" ON public.storefront_config;
CREATE POLICY "storefront_config_manager_write" ON public.storefront_config
  FOR ALL USING (public.is_manager_or_admin()) WITH CHECK (public.is_manager_or_admin());

-- PROFILES
DROP POLICY IF EXISTS "profiles_select_self_or_staff" ON public.profiles;
CREATE POLICY "profiles_select_self_or_staff" ON public.profiles
  FOR SELECT USING (id = auth.uid() OR public.is_staff());

DROP POLICY IF EXISTS "profiles_update_self_safe" ON public.profiles;
CREATE POLICY "profiles_update_self_safe" ON public.profiles
  FOR UPDATE USING (id = auth.uid() OR public.is_manager_or_admin())
  WITH CHECK (
    public.is_manager_or_admin()
    OR (id = auth.uid() AND role = public.get_my_role() AND is_active = true AND is_banned = false)
  );

-- CUSTOMERS
DROP POLICY IF EXISTS "customers_select_own_or_staff" ON public.customers;
CREATE POLICY "customers_select_own_or_staff" ON public.customers
  FOR SELECT USING (
    user_id = auth.uid()
    OR lower(email) = lower(COALESCE(auth.jwt()->>'email', ''))
    OR public.is_staff()
  );

DROP POLICY IF EXISTS "customers_update_own_or_staff" ON public.customers;
CREATE POLICY "customers_update_own_or_staff" ON public.customers
  FOR UPDATE USING (user_id = auth.uid() OR public.is_staff())
  WITH CHECK (user_id = auth.uid() OR public.is_staff());

DROP POLICY IF EXISTS "customers_insert_own_or_staff" ON public.customers;
CREATE POLICY "customers_insert_own_or_staff" ON public.customers
  FOR INSERT WITH CHECK (user_id = auth.uid() OR public.is_staff());

-- CUSTOMER ADDRESSES
DROP POLICY IF EXISTS "addresses_own_all" ON public.customer_addresses;
CREATE POLICY "addresses_own_all" ON public.customer_addresses
  FOR ALL USING (user_id = auth.uid() OR public.is_staff())
  WITH CHECK (user_id = auth.uid() OR public.is_staff());

-- WISHLIST & CART
DROP POLICY IF EXISTS "wishlist_own_all" ON public.wishlist_items;
CREATE POLICY "wishlist_own_all" ON public.wishlist_items
  FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "cart_own_all" ON public.cart_items;
CREATE POLICY "cart_own_all" ON public.cart_items
  FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ORDERS & ORDER ITEMS
DROP POLICY IF EXISTS "orders_select_own_or_staff" ON public.orders;
CREATE POLICY "orders_select_own_or_staff" ON public.orders
  FOR SELECT USING (
    user_id = auth.uid()
    OR lower(customer_email) = lower(COALESCE(auth.jwt()->>'email', ''))
    OR public.is_staff()
  );

DROP POLICY IF EXISTS "orders_insert_own_or_staff" ON public.orders;
CREATE POLICY "orders_insert_own_or_staff" ON public.orders
  FOR INSERT WITH CHECK (user_id = auth.uid() OR public.is_staff());

DROP POLICY IF EXISTS "orders_staff_update" ON public.orders;
CREATE POLICY "orders_staff_update" ON public.orders
  FOR UPDATE USING (public.is_staff()) WITH CHECK (public.is_staff());

DROP POLICY IF EXISTS "order_items_select_own_or_staff" ON public.order_items;
CREATE POLICY "order_items_select_own_or_staff" ON public.order_items
  FOR SELECT USING (
    public.is_staff()
    OR EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.order_id = order_items.order_id
        AND (o.user_id = auth.uid() OR lower(o.customer_email) = lower(COALESCE(auth.jwt()->>'email', '')))
    )
  );

DROP POLICY IF EXISTS "order_items_insert_own_or_staff" ON public.order_items;
CREATE POLICY "order_items_insert_own_or_staff" ON public.order_items
  FOR INSERT WITH CHECK (
    public.is_staff()
    OR EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.order_id = order_items.order_id AND o.user_id = auth.uid()
    )
  );

-- VOUCHER REDEMPTIONS & POINTS TRANSACTIONS
DROP POLICY IF EXISTS "voucher_redemptions_select" ON public.voucher_redemptions;
CREATE POLICY "voucher_redemptions_select" ON public.voucher_redemptions
  FOR SELECT USING (user_id = auth.uid() OR public.is_staff());

DROP POLICY IF EXISTS "voucher_redemptions_insert" ON public.voucher_redemptions;
CREATE POLICY "voucher_redemptions_insert" ON public.voucher_redemptions
  FOR INSERT WITH CHECK (user_id = auth.uid() OR public.is_staff());

DROP POLICY IF EXISTS "points_tx_select" ON public.points_transactions;
CREATE POLICY "points_tx_select" ON public.points_transactions
  FOR SELECT USING (
    user_id = auth.uid()
    OR public.is_staff()
    OR EXISTS (
      SELECT 1 FROM public.customers c
      WHERE c.customer_id = points_transactions.customer_id AND c.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "points_tx_staff_insert" ON public.points_transactions;
CREATE POLICY "points_tx_staff_insert" ON public.points_transactions
  FOR INSERT WITH CHECK (public.is_staff() OR user_id = auth.uid());

-- INVENTORY MOVEMENTS & DAMAGES (Staff only)
DROP POLICY IF EXISTS "inventory_movements_staff_all" ON public.inventory_movements;
CREATE POLICY "inventory_movements_staff_all" ON public.inventory_movements
  FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());

DROP POLICY IF EXISTS "damage_records_staff_all" ON public.damage_records;
CREATE POLICY "damage_records_staff_all" ON public.damage_records
  FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());

-- RETURN REQUESTS
DROP POLICY IF EXISTS "returns_select_own_or_staff" ON public.return_requests;
CREATE POLICY "returns_select_own_or_staff" ON public.return_requests
  FOR SELECT USING (
    user_id = auth.uid()
    OR lower(customer_email) = lower(COALESCE(auth.jwt()->>'email', ''))
    OR public.is_staff()
  );

DROP POLICY IF EXISTS "returns_insert_own_or_staff" ON public.return_requests;
CREATE POLICY "returns_insert_own_or_staff" ON public.return_requests
  FOR INSERT WITH CHECK (user_id = auth.uid() OR public.is_staff());

DROP POLICY IF EXISTS "returns_staff_update" ON public.return_requests;
CREATE POLICY "returns_staff_update" ON public.return_requests
  FOR UPDATE USING (public.is_staff()) WITH CHECK (public.is_staff());

-- SUPPORT TICKETS & MESSAGES (Public inquiry creation allowed, read scoped to owner or staff)
DROP POLICY IF EXISTS "tickets_public_insert" ON public.support_tickets;
CREATE POLICY "tickets_public_insert" ON public.support_tickets
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "tickets_select_own_or_staff" ON public.support_tickets;
CREATE POLICY "tickets_select_own_or_staff" ON public.support_tickets
  FOR SELECT USING (
    user_id = auth.uid()
    OR lower(customer_email) = lower(COALESCE(auth.jwt()->>'email', ''))
    OR public.is_staff()
  );

DROP POLICY IF EXISTS "tickets_update_own_or_staff" ON public.support_tickets;
CREATE POLICY "tickets_update_own_or_staff" ON public.support_tickets
  FOR UPDATE USING (user_id = auth.uid() OR public.is_staff())
  WITH CHECK (user_id = auth.uid() OR public.is_staff());

DROP POLICY IF EXISTS "ticket_msgs_insert" ON public.support_ticket_messages;
CREATE POLICY "ticket_msgs_insert" ON public.support_ticket_messages
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "ticket_msgs_select" ON public.support_ticket_messages;
CREATE POLICY "ticket_msgs_select" ON public.support_ticket_messages
  FOR SELECT USING (
    public.is_staff()
    OR EXISTS (
      SELECT 1 FROM public.support_tickets t
      WHERE t.ticket_id = support_ticket_messages.ticket_id
        AND (t.user_id = auth.uid() OR lower(t.customer_email) = lower(COALESCE(auth.jwt()->>'email', '')))
    )
  );

-- AUDIT LOGS (Append-only for authenticated, readable only by staff)
DROP POLICY IF EXISTS "audit_logs_insert_auth" ON public.audit_logs;
CREATE POLICY "audit_logs_insert_auth" ON public.audit_logs
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "audit_logs_staff_read" ON public.audit_logs;
CREATE POLICY "audit_logs_staff_read" ON public.audit_logs
  FOR SELECT USING (public.is_staff());

-- EMAIL LOGS
DROP POLICY IF EXISTS "email_logs_insert_auth" ON public.email_logs;
CREATE POLICY "email_logs_insert_auth" ON public.email_logs
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "email_logs_staff_read" ON public.email_logs;
CREATE POLICY "email_logs_staff_read" ON public.email_logs
  FOR SELECT USING (public.is_staff());

-- STAFF INVITES & LOGIN ATTEMPTS & OLAP RUNS
DROP POLICY IF EXISTS "staff_invites_manager_read" ON public.staff_invites;
CREATE POLICY "staff_invites_manager_read" ON public.staff_invites
  FOR SELECT USING (public.is_manager_or_admin());

DROP POLICY IF EXISTS "login_attempts_manager_read" ON public.login_attempts;
CREATE POLICY "login_attempts_manager_read" ON public.login_attempts
  FOR SELECT USING (public.is_manager_or_admin());

DROP POLICY IF EXISTS "olap_etl_staff_all" ON public.olap_etl_runs;
CREATE POLICY "olap_etl_staff_all" ON public.olap_etl_runs
  FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());

-- 003_triggers_and_auth_sync.sql
-- Timestamp triggers, auth.users -> profiles/customers sync, 10-item wishlist guard, voucher counter

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_customers_updated_at ON public.customers;
CREATE TRIGGER trg_customers_updated_at BEFORE UPDATE ON public.customers
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_cart_updated_at ON public.cart_items;
CREATE TRIGGER trg_cart_updated_at BEFORE UPDATE ON public.cart_items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_orders_updated_at ON public.orders;
CREATE TRIGGER trg_orders_updated_at BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Sync auth.users creation into profiles and customers (role read ONLY from server-controlled app_metadata)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role text;
  v_name text;
  v_phone text;
  v_org_id integer;
  v_cust_id text;
BEGIN
  v_role := COALESCE(NULLIF(NEW.raw_app_meta_data->>'role', ''), 'customer');
  IF v_role NOT IN ('customer', 'staff', 'manager', 'admin') THEN
    v_role := 'customer';
  END IF;

  v_org_id := COALESCE((NEW.raw_app_meta_data->>'organization_id')::integer, 2);
  v_name := COALESCE(NULLIF(NEW.raw_user_meta_data->>'full_name', ''), split_part(NEW.email, '@', 1), 'Atelier Writer');
  v_phone := COALESCE(NEW.raw_user_meta_data->>'phone', '');

  INSERT INTO public.profiles (
    id, organization_id, email, full_name, phone, role, is_active, is_banned, email_verified, two_factor_enabled
  )
  VALUES (
    NEW.id,
    v_org_id,
    lower(NEW.email),
    v_name,
    v_phone,
    v_role,
    true,
    false,
    (NEW.email_confirmed_at IS NOT NULL),
    (v_role IN ('staff', 'manager', 'admin'))
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = EXCLUDED.full_name,
    role = EXCLUDED.role,
    updated_at = now();

  IF v_role = 'customer' THEN
    v_cust_id := 'cust_' || replace(NEW.id::text, '-', '');

    INSERT INTO public.customers (
      customer_id, user_id, organization_id, email, full_name, phone, tier, points_balance, segment
    )
    VALUES (
      v_cust_id, NEW.id, v_org_id, lower(NEW.email), v_name, v_phone, 'Bronze Petal', 50, 'New'
    )
    ON CONFLICT (user_id) DO NOTHING;

    INSERT INTO public.points_transactions (
      transaction_id, organization_id, user_id, customer_id, type, points, note, balance_after
    )
    VALUES (
      'ptx_welcome_' || replace(NEW.id::text, '-', ''),
      v_org_id,
      NEW.id,
      v_cust_id,
      'earned',
      50,
      'Welcome to Poise on Paper Atelier (+50 Petal Points)',
      50
    )
    ON CONFLICT (transaction_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Enforce 10-item maximum wishlist capacity per user
CREATE OR REPLACE FUNCTION public.enforce_wishlist_limit()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_count integer;
BEGIN
  SELECT count(*) INTO v_count FROM public.wishlist_items WHERE user_id = NEW.user_id;
  IF v_count >= 10 THEN
    RAISE EXCEPTION 'Wishlist limit reached: maximum 10 items allowed per favorites archive.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_wishlist_max_10 ON public.wishlist_items;
CREATE TRIGGER trg_wishlist_max_10
  BEFORE INSERT ON public.wishlist_items
  FOR EACH ROW EXECUTE FUNCTION public.enforce_wishlist_limit();

-- Automatically increment voucher usage_count on redemption
CREATE OR REPLACE FUNCTION public.increment_voucher_usage()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.vouchers
  SET
    usage_count = usage_count + 1,
    status = CASE WHEN usage_count + 1 >= usage_limit_total THEN 'Depleted' ELSE status END
  WHERE voucher_id = NEW.voucher_id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_voucher_redemption_count ON public.voucher_redemptions;
CREATE TRIGGER trg_voucher_redemption_count
  AFTER INSERT ON public.voucher_redemptions
  FOR EACH ROW EXECUTE FUNCTION public.increment_voucher_usage();

-- 004_views_and_olap.sql
-- Live Operational KPI, Inventory Reconciliation, OLAP Cube, P&L, and Customer Bought-Before Views

CREATE OR REPLACE VIEW public.v_dashboard_kpis WITH (security_invoker = true) AS
SELECT
  2 AS organization_id,
  COALESCE((SELECT sum(total_amount) FROM public.orders WHERE status <> 'Cancelled' AND status <> 'Refunded'), 0)::numeric(12,2) AS total_revenue,
  COALESCE((SELECT count(*) FROM public.orders WHERE status <> 'Cancelled'), 0)::integer AS total_orders,
  COALESCE((SELECT round(avg(total_amount)) FROM public.orders WHERE status <> 'Cancelled'), 0)::integer AS aov,
  COALESCE((SELECT sum(units_on_hand) FROM public.products WHERE organization_id = 2), 0)::integer AS total_units_on_hand,
  COALESCE((SELECT count(*) FROM public.products WHERE organization_id = 2 AND units_on_hand > 0 AND units_on_hand < reorder_level), 0)::integer AS low_stock_count,
  COALESCE((SELECT count(*) FROM public.products WHERE organization_id = 2 AND units_on_hand = 0), 0)::integer AS sold_out_count,
  COALESCE((SELECT sum(quantity) FROM public.damage_records WHERE organization_id = 2), 0)::integer AS total_damaged_units,
  COALESCE((SELECT count(*) FROM public.return_requests WHERE organization_id = 2), 0)::integer AS returns_count,
  COALESCE((SELECT count(*) FROM public.orders WHERE payment_method = 'GCash' AND payment_status = 'Awaiting Verification'), 0)::integer AS pending_gcash_count;

CREATE OR REPLACE VIEW public.v_inventory_reconciliation WITH (security_invoker = true) AS
WITH sold AS (
  SELECT oi.product_id, sum(oi.quantity)::integer AS qty
  FROM public.order_items oi
  JOIN public.orders o ON o.order_id = oi.order_id
  WHERE o.status <> 'Cancelled'
  GROUP BY oi.product_id
),
damaged AS (
  SELECT product_id, sum(quantity)::integer AS qty
  FROM public.damage_records
  GROUP BY product_id
),
restocked AS (
  SELECT product_id, sum(quantity)::integer AS qty
  FROM public.return_requests
  WHERE condition_assessment = 'restock'
  GROUP BY product_id
),
received AS (
  SELECT product_id, sum(quantity)::integer AS qty
  FROM public.inventory_movements
  WHERE type = 'received'
  GROUP BY product_id
)
SELECT
  p.product_id,
  p.sku,
  p.name,
  p.product_type,
  p.organization_id,
  p.units_on_hand AS closing_stock,
  COALESCE(s.qty, 0) AS units_sold,
  COALESCE(d.qty, 0) AS units_damaged,
  COALESCE(r.qty, 0) AS units_returned,
  COALESCE(rec.qty, 0) AS units_received,
  (p.units_on_hand + COALESCE(s.qty, 0) + COALESCE(d.qty, 0) - COALESCE(r.qty, 0) - COALESCE(rec.qty, 0))::integer AS opening_stock
FROM public.products p
LEFT JOIN sold s ON s.product_id = p.product_id
LEFT JOIN damaged d ON d.product_id = p.product_id
LEFT JOIN restocked r ON r.product_id = p.product_id
LEFT JOIN received rec ON rec.product_id = p.product_id;

CREATE OR REPLACE VIEW public.v_olap_sales_cube WITH (security_invoker = true) AS
WITH item_counts AS (
  SELECT order_id, GREATEST(count(*), 1) AS item_cnt
  FROM public.order_items
  GROUP BY order_id
)
SELECT
  p.product_type,
  COALESCE(o.shipping_address->>'city', 'Manila') AS city,
  o.payment_method,
  to_char(o.created_at, 'YYYY-MM') AS sales_month,
  sum(oi.quantity)::integer AS units_sold,
  sum(oi.total_price)::numeric(12,2) AS gross_sales,
  sum(COALESCE(o.discount_amount, 0) / COALESCE(ic.item_cnt, 1))::numeric(12,2) AS discount_amount,
  sum(GREATEST(0, oi.total_price - (COALESCE(o.discount_amount, 0) / COALESCE(ic.item_cnt, 1))))::numeric(12,2) AS net_revenue,
  count(DISTINCT o.order_id)::integer AS order_count
FROM public.order_items oi
JOIN public.orders o ON o.order_id = oi.order_id
LEFT JOIN item_counts ic ON ic.order_id = o.order_id
LEFT JOIN public.products p ON p.product_id = oi.product_id
WHERE o.status <> 'Cancelled'
GROUP BY p.product_type, COALESCE(o.shipping_address->>'city', 'Manila'), o.payment_method, to_char(o.created_at, 'YYYY-MM');

CREATE OR REPLACE VIEW public.v_customer_bought_before WITH (security_invoker = true) AS
SELECT
  o.user_id,
  o.customer_email,
  oi.product_id,
  max(oi.product_name) AS product_name,
  max(oi.image_url) AS image_url,
  sum(oi.quantity)::integer AS total_qty_bought,
  max(o.created_at) AS last_ordered_at
FROM public.order_items oi
JOIN public.orders o ON o.order_id = oi.order_id
WHERE o.status <> 'Cancelled' AND o.status <> 'Refunded'
GROUP BY o.user_id, o.customer_email, oi.product_id;

CREATE OR REPLACE VIEW public.v_pnl_report WITH (security_invoker = true) AS
SELECT
  2 AS organization_id,
  COALESCE((SELECT sum(subtotal) FROM public.orders WHERE status <> 'Cancelled' AND status <> 'Refunded'), 0)::numeric(12,2) AS gross_sales,
  COALESCE((SELECT sum(discount_amount) FROM public.orders WHERE status <> 'Cancelled' AND status <> 'Refunded'), 0)::numeric(12,2) AS voucher_and_points_discounts,
  COALESCE((SELECT sum(shipping_fee) FROM public.orders WHERE status <> 'Cancelled' AND status <> 'Refunded'), 0)::numeric(12,2) AS shipping_collected,
  COALESCE((SELECT sum(total_loss) FROM public.damage_records), 0)::numeric(12,2) AS damage_losses,
  COALESCE((SELECT sum(total_amount) FROM public.orders WHERE status <> 'Cancelled' AND status <> 'Refunded'), 0)::numeric(12,2) AS net_collected_revenue;

-- 005_rpc_functions.sql
-- Atomic Transactional RPCs & Public Order Lookup

-- 1. Atomic Order Placement (enforces PHP 120 standard shipping unless valid free_shipping voucher)
CREATE OR REPLACE FUNCTION public.place_order_tx(p_order jsonb, p_items jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_profile public.profiles%ROWTYPE;
  v_customer public.customers%ROWTYPE;
  v_order_id text := COALESCE(NULLIF(p_order->>'order_id', ''), 'ord_' || extract(epoch FROM now())::bigint::text);
  v_order_num text := COALESCE(NULLIF(p_order->>'order_number', ''), 'ORD-2026-' || floor(1000 + random() * 9000)::int::text);
  v_rcpt_num text := COALESCE(NULLIF(p_order->>'receipt_number', ''), 'RCPT-STG-2026-' || floor(1000 + random() * 9000)::int::text);
  v_voucher public.vouchers%ROWTYPE;
  v_voucher_code text := NULLIF(upper(trim(COALESCE(p_order->>'voucher_code', ''))), '');
  v_subtotal numeric(12,2) := COALESCE((p_order->>'subtotal')::numeric, 0);
  v_discount numeric(12,2) := COALESCE((p_order->>'discount_amount')::numeric, 0);
  v_shipping numeric(10,2) := 120;
  v_points_redeemed integer := GREATEST(0, COALESCE((p_order->>'points_redeemed')::integer, 0));
  v_points_earned integer;
  v_total numeric(12,2);
  v_payment_method text := COALESCE(p_order->>'payment_method', 'Cash on Delivery');
  v_status text;
  v_pay_status text;
  v_cust_id text;
  v_item jsonb;
  v_prod public.products%ROWTYPE;
  v_qty integer;
  v_new_balance integer;
  v_settings public.points_settings%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to place order.';
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = v_uid;
  SELECT * INTO v_customer FROM public.customers WHERE user_id = v_uid OR lower(email) = lower(v_profile.email) LIMIT 1;
  SELECT * INTO v_settings FROM public.points_settings WHERE organization_id = 2;

  v_cust_id := COALESCE(v_customer.customer_id, 'cust_' || replace(v_uid::text, '-', ''));

  -- Strict Shipping Policy: Standard 120 pesos unless valid Active free_shipping voucher applied
  IF v_voucher_code IS NOT NULL THEN
    SELECT * INTO v_voucher FROM public.vouchers
    WHERE code = v_voucher_code AND status = 'Active' AND v_subtotal >= min_spend LIMIT 1;
    IF FOUND AND v_voucher.type = 'free_shipping' THEN
      v_shipping := 0;
    END IF;
  END IF;

  v_total := GREATEST(0, v_subtotal - v_discount) + v_shipping;
  v_points_earned := LEAST(
    COALESCE(v_settings.per_order_cap, 100),
    floor(v_subtotal / GREATEST(1, COALESCE(v_settings.earn_rate_php, 399)))::integer * COALESCE(v_settings.earn_points, 10)
  );

  v_status := CASE WHEN v_payment_method = 'GCash' THEN 'Pending' ELSE 'Paid' END;
  v_pay_status := CASE WHEN v_payment_method = 'GCash' THEN 'Awaiting Verification' ELSE 'Verified' END;

  INSERT INTO public.orders (
    order_id, organization_id, order_number, receipt_number, user_id, customer_id,
    customer_name, customer_email, customer_phone, shipping_address,
    subtotal, discount_amount, voucher_code, shipping_fee, total_amount,
    status, payment_method, payment_status, gcash_screenshot_url,
    points_earned, points_redeemed, courier_name
  )
  VALUES (
    v_order_id, 2, v_order_num, v_rcpt_num, v_uid, v_cust_id,
    COALESCE(p_order->>'customer_name', v_profile.full_name, 'Atelier Customer'),
    COALESCE(p_order->>'customer_email', v_profile.email),
    COALESCE(p_order->>'customer_phone', v_profile.phone, '+63 917 000 0000'),
    COALESCE(p_order->'shipping_address', '{}'::jsonb),
    v_subtotal, v_discount, v_voucher_code, v_shipping, v_total,
    v_status, v_payment_method, v_pay_status, p_order->>'gcash_screenshot_url',
    v_points_earned, v_points_redeemed, 'J&T Express Philippines'
  );

  -- Insert order items + deduct inventory + record ledger
  FOR v_item IN SELECT * FROM jsonb_array_elements(COALESCE(p_items, '[]'::jsonb))
  LOOP
    v_qty := GREATEST(1, COALESCE((v_item->>'quantity')::integer, 1));
    SELECT * INTO v_prod FROM public.products WHERE product_id = (v_item->>'product_id') FOR UPDATE;

    INSERT INTO public.order_items (
      order_item_id, order_id, organization_id, product_id, product_name, sku,
      unit_price, quantity, total_price, selected_color, selected_charm,
      image_url, is_points_redemption, points_paid
    )
    VALUES (
      COALESCE(NULLIF(v_item->>'order_item_id', ''), 'oi_' || v_order_id || '_' || COALESCE(v_item->>'product_id', 'item') || '_' || floor(random() * 1000)::int::text),
      v_order_id, 2,
      COALESCE(v_item->>'product_id', ''),
      COALESCE(v_item->>'product_name', v_prod.name, 'Journal'),
      COALESCE(v_item->>'sku', v_prod.sku, 'SKU'),
      COALESCE((v_item->>'unit_price')::numeric, 0),
      v_qty,
      COALESCE((v_item->>'total_price')::numeric, 0),
      COALESCE(v_item->>'selected_color', ''),
      COALESCE(v_item->>'selected_charm', ''),
      COALESCE(v_item->>'image_url', v_prod.image_primary, ''),
      COALESCE((v_item->>'is_points_redemption')::boolean, false),
      COALESCE((v_item->>'points_paid')::integer, 0)
    );

    IF v_prod.product_id IS NOT NULL THEN
      UPDATE public.products
      SET units_on_hand = GREATEST(0, units_on_hand - v_qty)
      WHERE product_id = v_prod.product_id;

      INSERT INTO public.inventory_movements (
        movement_id, organization_id, product_id, product_name, sku, type, quantity,
        stock_before, stock_after, reason, user_name, reference_id
      )
      VALUES (
        'mvt_' || v_order_id || '_' || v_prod.product_id || '_' || floor(random() * 10000)::int::text,
        2, v_prod.product_id, v_prod.name, v_prod.sku, 'sold', -v_qty,
        v_prod.units_on_hand, GREATEST(0, v_prod.units_on_hand - v_qty),
        'Order ' || v_order_num, COALESCE(v_profile.full_name, 'Customer'), v_order_id
      );
    END IF;
  END LOOP;

  -- Record voucher redemption if voucher found
  IF v_voucher.voucher_id IS NOT NULL THEN
    INSERT INTO public.voucher_redemptions (
      organization_id, voucher_id, voucher_code, user_id, customer_id, order_id, discount_applied
    )
    VALUES (
      2, v_voucher.voucher_id, v_voucher.code, v_uid, v_cust_id, v_order_id,
      CASE WHEN v_voucher.type = 'free_shipping' THEN 120 ELSE v_discount END
    );
  END IF;

  -- Update customer loyalty & stats
  IF v_customer.customer_id IS NOT NULL THEN
    v_new_balance := LEAST(
      COALESCE(v_settings.balance_cap, 500),
      GREATEST(0, v_customer.points_balance - v_points_redeemed + v_points_earned)
    );

    UPDATE public.customers
    SET
      points_balance = v_new_balance,
      points_earned_this_month = points_earned_this_month + v_points_earned,
      total_spent = total_spent + v_total,
      order_count = order_count + 1,
      segment = CASE WHEN order_count + 1 >= 6 THEN 'VIP' WHEN order_count + 1 >= 2 THEN 'Returning' ELSE 'New' END,
      tier = CASE
        WHEN order_count + 1 >= 6 THEN 'VIP Bloom'
        WHEN order_count + 1 >= 4 THEN 'Gold Petal'
        WHEN order_count + 1 >= 2 THEN 'Silver Petal'
        ELSE 'Bronze Petal'
      END
    WHERE customer_id = v_customer.customer_id;

    IF v_points_earned > 0 THEN
      INSERT INTO public.points_transactions (
        transaction_id, organization_id, user_id, customer_id, type, points, order_id, note, balance_after
      )
      VALUES (
        'ptx_earn_' || v_order_id, 2, v_uid, v_customer.customer_id, 'earned', v_points_earned,
        v_order_id, 'Earned from Order ' || v_order_num, v_new_balance
      );
    END IF;

    IF v_points_redeemed > 0 THEN
      INSERT INTO public.points_transactions (
        transaction_id, organization_id, user_id, customer_id, type, points, order_id, note, balance_after
      )
      VALUES (
        'ptx_red_' || v_order_id, 2, v_uid, v_customer.customer_id, 'redeemed', -v_points_redeemed,
        v_order_id, 'Redeemed on Order ' || v_order_num, v_new_balance
      );
    END IF;
  END IF;

  -- Log Order Confirmation Email & Audit
  INSERT INTO public.email_logs (
    email_id, organization_id, recipient_email, recipient_name, subject, template_type, body_html, status
  )
  VALUES (
    'eml_' || v_order_id, 2,
    COALESCE(p_order->>'customer_email', v_profile.email),
    COALESCE(p_order->>'customer_name', v_profile.full_name, 'Customer'),
    'Order Confirmation: ' || v_order_num || ' (' || v_rcpt_num || ')',
    'order_confirmation',
    '<p>Order ' || v_order_num || ' received. Total: PHP ' || v_total::text || '.</p>',
    'Delivered'
  );

  INSERT INTO public.audit_logs (
    audit_id, organization_id, user_id, user_name, user_role, action, module, details
  )
  VALUES (
    'aud_' || v_order_id, 2, v_uid::text, COALESCE(v_profile.full_name, 'Customer'),
    COALESCE(v_profile.role, 'customer'), 'ORDER_PLACED', 'orders',
    'Placed order ' || v_order_num || ' total PHP ' || v_total::text
  );

  -- Clear user persistent cart
  DELETE FROM public.cart_items WHERE user_id = v_uid;

  RETURN (
    SELECT jsonb_build_object(
      'order', to_jsonb(o.*),
      'items', COALESCE((SELECT jsonb_agg(to_jsonb(i.*)) FROM public.order_items i WHERE i.order_id = o.order_id), '[]'::jsonb)
    )
    FROM public.orders o WHERE o.order_id = v_order_id
  );
END;
$$;

-- 2. Verify GCash Payment (Staff/Manager/Admin)
CREATE OR REPLACE FUNCTION public.verify_gcash_payment_tx(p_order_id text, p_approved boolean)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ord public.orders%ROWTYPE;
  v_uid uuid := auth.uid();
  v_name text;
BEGIN
  IF NOT public.is_staff() THEN
    RAISE EXCEPTION 'Unauthorized: staff role required.';
  END IF;

  SELECT full_name INTO v_name FROM public.profiles WHERE id = v_uid;
  SELECT * INTO v_ord FROM public.orders WHERE order_id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found.';
  END IF;

  UPDATE public.orders
  SET
    payment_status = CASE WHEN p_approved THEN 'Verified' ELSE 'Failed' END,
    status = CASE WHEN p_approved THEN 'Paid' ELSE 'Cancelled' END
  WHERE order_id = p_order_id;

  INSERT INTO public.email_logs (
    email_id, organization_id, recipient_email, recipient_name, subject, template_type, body_html, status
  )
  VALUES (
    'eml_gcash_' || extract(epoch FROM now())::bigint::text, 2,
    v_ord.customer_email, v_ord.customer_name,
    CASE WHEN p_approved THEN 'Payment Verified: ' || v_ord.order_number ELSE 'Payment Verification Failed: ' || v_ord.order_number END,
    CASE WHEN p_approved THEN 'payment_verified' ELSE 'payment_rejected' END,
    CASE WHEN p_approved THEN '<p>Your GCash payment for ' || v_ord.order_number || ' is verified.</p>' ELSE '<p>Your GCash payment proof could not be verified.</p>' END,
    'Delivered'
  );

  INSERT INTO public.audit_logs (
    audit_id, organization_id, user_id, user_name, user_role, action, module, details
  )
  VALUES (
    'aud_gcash_' || extract(epoch FROM now())::bigint::text, 2, v_uid::text, COALESCE(v_name, 'Staff'),
    public.get_my_role(), CASE WHEN p_approved THEN 'GCASH_APPROVED' ELSE 'GCASH_REJECTED' END, 'orders',
    'Order ' || v_ord.order_number || ' GCash ' || CASE WHEN p_approved THEN 'verified' ELSE 'rejected' END
  );
END;
$$;

-- 3. Log Damage & Auto-Deduct Stock (Staff/Manager/Admin)
CREATE OR REPLACE FUNCTION public.log_damage_tx(
  p_product_id text, p_quantity integer, p_reason text, p_unit_cost numeric, p_photo_url text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_prod public.products%ROWTYPE;
  v_uid uuid := auth.uid();
  v_name text;
  v_damage_id text := 'dmg_' || extract(epoch FROM now())::bigint::text;
  v_new_stock integer;
BEGIN
  IF NOT public.is_staff() THEN
    RAISE EXCEPTION 'Unauthorized: staff role required.';
  END IF;

  SELECT full_name INTO v_name FROM public.profiles WHERE id = v_uid;
  SELECT * INTO v_prod FROM public.products WHERE product_id = p_product_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Product not found.';
  END IF;

  v_new_stock := GREATEST(0, v_prod.units_on_hand - p_quantity);

  UPDATE public.products SET units_on_hand = v_new_stock WHERE product_id = p_product_id;

  INSERT INTO public.damage_records (
    damage_id, organization_id, product_id, product_name, sku, quantity, unit_cost, total_loss, reason, photo_url, logged_by
  )
  VALUES (
    v_damage_id, 2, v_prod.product_id, v_prod.name, v_prod.sku, p_quantity,
    p_unit_cost, p_unit_cost * p_quantity, p_reason, COALESCE(p_photo_url, v_prod.image_primary), COALESCE(v_name, 'Staff')
  );

  INSERT INTO public.inventory_movements (
    movement_id, organization_id, product_id, product_name, sku, type, quantity, stock_before, stock_after, reason, user_name, reference_id
  )
  VALUES (
    'mvt_' || v_damage_id, 2, v_prod.product_id, v_prod.name, v_prod.sku, 'damaged', -p_quantity,
    v_prod.units_on_hand, v_new_stock, p_reason, COALESCE(v_name, 'Staff'), v_damage_id
  );

  INSERT INTO public.audit_logs (
    audit_id, organization_id, user_id, user_name, user_role, action, module, details
  )
  VALUES (
    'aud_' || v_damage_id, 2, v_uid::text, COALESCE(v_name, 'Staff'), public.get_my_role(),
    'LOG_DAMAGE', 'inventory', 'Logged ' || p_quantity || ' damaged units for SKU ' || v_prod.sku
  );

  RETURN (SELECT to_jsonb(d.*) FROM public.damage_records d WHERE d.damage_id = v_damage_id);
END;
$$;

-- 4. Receive Restock (Staff/Manager/Admin)
CREATE OR REPLACE FUNCTION public.receive_restock_tx(p_product_id text, p_quantity integer, p_note text DEFAULT 'Manual restock')
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_prod public.products%ROWTYPE;
  v_uid uuid := auth.uid();
  v_name text;
  v_new_stock integer;
  v_ts text := extract(epoch FROM now())::bigint::text;
BEGIN
  IF NOT public.is_staff() THEN
    RAISE EXCEPTION 'Unauthorized: staff role required.';
  END IF;

  SELECT full_name INTO v_name FROM public.profiles WHERE id = v_uid;
  SELECT * INTO v_prod FROM public.products WHERE product_id = p_product_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Product not found.';
  END IF;

  v_new_stock := v_prod.units_on_hand + GREATEST(1, p_quantity);
  UPDATE public.products SET units_on_hand = v_new_stock WHERE product_id = p_product_id;

  INSERT INTO public.inventory_movements (
    movement_id, organization_id, product_id, product_name, sku, type, quantity, stock_before, stock_after, reason, user_name
  )
  VALUES (
    'mvt_rec_' || v_ts, 2, v_prod.product_id, v_prod.name, v_prod.sku, 'received', p_quantity,
    v_prod.units_on_hand, v_new_stock, p_note, COALESCE(v_name, 'Staff')
  );

  INSERT INTO public.audit_logs (
    audit_id, organization_id, user_id, user_name, user_role, action, module, details
  )
  VALUES (
    'aud_rec_' || v_ts, 2, v_uid::text, COALESCE(v_name, 'Staff'), public.get_my_role(),
    'RESTOCK_RECEIVE', 'inventory', 'Restocked +' || p_quantity || ' units for ' || v_prod.sku
  );
END;
$$;

-- 5. Resolve Return Request (Staff/Manager/Admin)
CREATE OR REPLACE FUNCTION public.resolve_return_tx(p_return_id text, p_condition text, p_notes text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ret public.return_requests%ROWTYPE;
  v_prod public.products%ROWTYPE;
  v_uid uuid := auth.uid();
  v_name text;
  v_ts text := extract(epoch FROM now())::bigint::text;
BEGIN
  IF NOT public.is_staff() THEN
    RAISE EXCEPTION 'Unauthorized: staff role required.';
  END IF;

  SELECT full_name INTO v_name FROM public.profiles WHERE id = v_uid;
  SELECT * INTO v_ret FROM public.return_requests WHERE return_id = p_return_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Return request not found.';
  END IF;

  UPDATE public.return_requests
  SET condition_assessment = p_condition, status = 'Resolved', staff_notes = p_notes, resolved_at = now()
  WHERE return_id = p_return_id;

  IF p_condition = 'restock' THEN
    SELECT * INTO v_prod FROM public.products WHERE product_id = v_ret.product_id FOR UPDATE;
    IF FOUND THEN
      UPDATE public.products SET units_on_hand = units_on_hand + v_ret.quantity WHERE product_id = v_prod.product_id;
      INSERT INTO public.inventory_movements (
        movement_id, organization_id, product_id, product_name, sku, type, quantity, stock_before, stock_after, reason, user_name, reference_id
      )
      VALUES (
        'mvt_ret_' || v_ts, 2, v_prod.product_id, v_prod.name, v_prod.sku, 'returned', v_ret.quantity,
        v_prod.units_on_hand, v_prod.units_on_hand + v_ret.quantity, 'Restocked return ' || v_ret.order_number, COALESCE(v_name, 'Staff'), p_return_id
      );
    END IF;
  END IF;

  INSERT INTO public.audit_logs (
    audit_id, organization_id, user_id, user_name, user_role, action, module, details
  )
  VALUES (
    'aud_ret_' || v_ts, 2, v_uid::text, COALESCE(v_name, 'Staff'), public.get_my_role(),
    'RETURN_RESOLVED', 'orders', 'Return ' || p_return_id || ' resolved as ' || p_condition
  );
END;
$$;

-- 6. Adjust Customer Petal Points (Staff/Manager/Admin)
CREATE OR REPLACE FUNCTION public.adjust_customer_points_tx(p_customer_id text, p_diff integer, p_reason text)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_cust public.customers%ROWTYPE;
  v_cap integer;
  v_new_bal integer;
  v_uid uuid := auth.uid();
  v_name text;
  v_ts text := extract(epoch FROM now())::bigint::text;
BEGIN
  IF NOT public.is_staff() THEN
    RAISE EXCEPTION 'Unauthorized: staff role required.';
  END IF;

  SELECT full_name INTO v_name FROM public.profiles WHERE id = v_uid;
  SELECT balance_cap INTO v_cap FROM public.points_settings WHERE organization_id = 2;
  SELECT * INTO v_cust FROM public.customers WHERE customer_id = p_customer_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Customer not found.';
  END IF;

  v_new_bal := LEAST(COALESCE(v_cap, 500), GREATEST(0, v_cust.points_balance + p_diff));
  UPDATE public.customers SET points_balance = v_new_bal WHERE customer_id = p_customer_id;

  INSERT INTO public.points_transactions (
    transaction_id, organization_id, user_id, customer_id, type, points, note, balance_after
  )
  VALUES (
    'ptx_adj_' || v_ts, 2, v_cust.user_id, v_cust.customer_id, 'adjusted', p_diff, p_reason, v_new_bal
  );

  INSERT INTO public.audit_logs (
    audit_id, organization_id, user_id, user_name, user_role, action, module, details
  )
  VALUES (
    'aud_pts_' || v_ts, 2, v_uid::text, COALESCE(v_name, 'Staff'), public.get_my_role(),
    'POINTS_MANUAL_ADJUSTMENT', 'rewards', 'Adjusted ' || p_diff || ' pts for ' || v_cust.email || ': ' || p_reason
  );

  RETURN v_new_bal;
END;
$$;

-- 7. Safe Public Order Tracking Lookup (Anon allowed on HelpCenter without exposing full orders table)
CREATE OR REPLACE FUNCTION public.track_public_order(p_order_number text, p_email text)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT to_jsonb(row) FROM (
    SELECT
      order_id,
      order_number,
      receipt_number,
      status,
      courier_name,
      tracking_number,
      shipping_address,
      total_amount,
      created_at
    FROM public.orders
    WHERE lower(order_number) = lower(trim(p_order_number))
      AND lower(customer_email) = lower(trim(p_email))
    LIMIT 1
  ) row;
$$;

-- 8. Live OLAP Warehouse ETL Refresh
CREATE OR REPLACE FUNCTION public.run_warehouse_etl_tx()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sales_count integer;
  v_inv_count integer;
  v_uid uuid := auth.uid();
  v_name text;
  v_run_id uuid;
BEGIN
  IF NOT public.is_staff() THEN
    RAISE EXCEPTION 'Unauthorized: staff role required.';
  END IF;

  SELECT full_name INTO v_name FROM public.profiles WHERE id = v_uid;
  SELECT count(*) INTO v_sales_count FROM public.v_olap_sales_cube;
  SELECT count(*) INTO v_inv_count FROM public.v_inventory_reconciliation;

  INSERT INTO public.olap_etl_runs (organization_id, triggered_by, sales_rows, inventory_rows, status)
  VALUES (2, v_uid, v_sales_count, v_inv_count, 'completed')
  RETURNING run_id INTO v_run_id;

  INSERT INTO public.audit_logs (
    audit_id, organization_id, user_id, user_name, user_role, action, module, details
  )
  VALUES (
    'aud_etl_' || extract(epoch FROM now())::bigint::text, 2, v_uid::text, COALESCE(v_name, 'Staff'),
    public.get_my_role(), 'ETL_RUN_COMPLETE', 'olap',
    'Refreshed OLAP views: ' || v_sales_count || ' sales cube cells, ' || v_inv_count || ' inventory snapshots.'
  );

  RETURN jsonb_build_object('run_id', v_run_id, 'sales_rows', v_sales_count, 'inventory_rows', v_inv_count, 'status', 'completed');
END;
$$;

-- 006_realtime_publication.sql
-- Idempotent addition of all live tables to supabase_realtime publication

DO $$
DECLARE
  tbl text;
  tables text[] := ARRAY[
    'organizations',
    'profiles',
    'customers',
    'customer_addresses',
    'products',
    'product_variants',
    'wishlist_items',
    'cart_items',
    'vouchers',
    'orders',
    'order_items',
    'inventory_movements',
    'damage_records',
    'return_requests',
    'support_tickets',
    'support_ticket_messages',
    'points_settings',
    'points_transactions',
    'storefront_config',
    'audit_logs',
    'email_logs'
  ];
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    FOREACH tbl IN ARRAY tables LOOP
      IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = tbl
      ) THEN
        EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
      END IF;
    END LOOP;
  END IF;
END $$;

-- 007_seed_data.sql
-- Full initial dataset for Poise on Paper (She's That Girl Co.)


INSERT INTO public.organizations (organization_id, name, slug, category, is_active, on_vacation, currency, timezone, contact_email, created_at) VALUES
  (1, 'Fitté Clothing', 'fitte-clothing', 'Clothing', true, false, 'PHP', 'Asia/Manila', 'hello@fitte.ph', '2026-01-15T08:00:00Z'),
  (2, 'Poise on Paper', 'poise-on-paper', 'Journaling Essentials', true, false, 'PHP', 'Asia/Manila', 'earl.rojas@poiseonpaper.ph', '2026-02-01T08:00:00Z'),
  (3, 'Allure Skin Care & Beauty', 'allure-beauty', 'Skin Care & Beauty', true, false, 'PHP', 'Asia/Manila', 'support@allurebeauty.ph', '2026-02-20T08:00:00Z')
ON CONFLICT (organization_id) DO NOTHING;

INSERT INTO public.points_settings (organization_id, earn_rate_php, earn_points, balance_cap, per_order_cap, monthly_cap, expiration_months, is_earning_enabled) VALUES
  (2, 399, 10, 500, 100, 200, 12, true)
ON CONFLICT (organization_id) DO NOTHING;

INSERT INTO public.storefront_config (organization_id, announcement_bar, announcement_text, enable_announcement_bar, hero_tag, hero_headline, hero_subheadline, featured_section_title, marquee_text) VALUES
  (2, 'Standard shipping is ₱120 nationwide — use NEWFREESHIP voucher for free shipping!', 'Standard shipping is ₱120 nationwide — use NEWFREESHIP voucher for free shipping!', true, 'Journaling Essentials • She''s That Girl Co.', 'Poise on Paper', 'Handcrafted journals, croc-embossed calfskin, and archival bamboo paper engineered for slow, intentional living in the Philippines.', 'Best-Selling Croc Leather Journals', 'STANDARD SHIPPING ₱120 NATIONWIDE • FREE SHIPPING WITH VOUCHER • EARN 10 PETAL POINTS PER ₱399')
ON CONFLICT (organization_id) DO NOTHING;

INSERT INTO public.profiles (
  id, organization_id, email, full_name, phone, role, is_active, is_banned, email_verified, two_factor_enabled
)
SELECT
  id,
  COALESCE((raw_app_meta_data->>'organization_id')::integer, 2),
  lower(email),
  COALESCE(NULLIF(raw_user_meta_data->>'full_name', ''), split_part(email, '@', 1), 'Atelier Writer'),
  COALESCE(raw_user_meta_data->>'phone', ''),
  CASE
    WHEN COALESCE(raw_app_meta_data->>'role', 'customer') IN ('customer', 'staff', 'manager', 'admin')
      THEN COALESCE(raw_app_meta_data->>'role', 'customer')
    ELSE 'customer'
  END,
  true,
  false,
  (email_confirmed_at IS NOT NULL),
  (COALESCE(raw_app_meta_data->>'role', 'customer') IN ('staff', 'manager', 'admin'))
FROM auth.users
ON CONFLICT (id) DO UPDATE SET
  email = EXCLUDED.email,
  full_name = EXCLUDED.full_name,
  role = EXCLUDED.role,
  is_active = true,
  updated_at = now();

INSERT INTO public.products (product_id, organization_id, sku, name, product_type, description, price, sale_price, points_exclusive, points_cost, units_on_hand, reorder_level, is_active, is_visible, cover_type, page_spec, size, rating, review_count, image_primary, image_secondary, collection_name) VALUES
  ('prod_gdrive_pillar_sovereign', 2, 'POP-FPC-001', 'The Sovereign · Noir', 'Leather Journal', 'Deep obsidian crocodile-embossed calfskin with hand-cast leaf talisman and wrap closure. Fitted with 160gsm archival bamboo paper that holds wet fountain pen ink without bleeding.', 1280, NULL, false, NULL, 48, 12, true, true, 'Croc-embossed Leather', '160gsm bamboo paper, 192 lined pages, archival ink-safe', 'A5 Compact', 5, 54, '/products/the-sovereign-noir.png', '/products/the-sovereign-noir.png', 'The Four Pillar Collection'),
  ('prod_gdrive_pillar_muse', 2, 'POP-FPC-002', 'The Muse · Bordeaux', 'Leather Journal', 'Rich antique wine croc-textured leather with hand-tied charm drop and saddle-stitched spine. Lay-flat binding engineered for deep journaling and morning pages.', 1280, NULL, false, NULL, 42, 12, true, true, 'Croc-embossed Leather', '160gsm bamboo paper, 192 lined pages, archival ink-safe', 'A5 Compact', 4.9, 46, '/products/the-muse-bordeaux.png', '/products/the-muse-bordeaux.png', 'The Four Pillar Collection'),
  ('prod_gdrive_pillar_blueprint', 2, 'POP-FPC-003', 'The Blueprint · Cobalt', 'Leather Journal', 'Architectural cobalt croc calfskin with burnished brass talisman loop. Bleed-proof archival paper designed for bullet planning, mind-mapping, and fountain pen inks.', 1280, NULL, false, NULL, 39, 12, true, true, 'Croc-embossed Leather', '160gsm bamboo paper, 192 dot grid pages, archival ink-safe', 'A5 Compact', 5, 38, '/products/the-blueprint-cobalt.png', '/products/the-blueprint-cobalt.png', 'The Four Pillar Collection'),
  ('prod_gdrive_pillar_sanctuary', 2, 'POP-FPC-004', 'The Sanctuary · Moss', 'Leather Journal', 'Earthy botanical moss green croc-embossed leather cover with leaf charm and elastic closure. Heavyweight 160gsm bleed-proof bamboo paper.', 1280, NULL, false, NULL, 44, 12, true, true, 'Croc-embossed Leather', '160gsm bamboo paper, 192 blank sketch pages, archival ink-safe', 'A5 Compact', 4.9, 41, '/products/the-sanctuary-moss.png', '/products/the-sanctuary-moss.png', 'The Four Pillar Collection'),
  ('prod_gdrive_orchid_blossom', 2, 'POP-OC-001', 'The Blossom · Orchid Folio', 'Leather Journal', 'Soft blossom pink crocodile calfskin with orchid petal silhouette and brass stud fastening. Refillable notebook system crafted for gentle reflection.', 1350, NULL, false, NULL, 32, 10, true, true, 'Croc-embossed Leather', '160gsm bamboo paper, 192 lined pages, archival ink-safe', 'A5 Compact', 5, 29, '/products/the-blossom-rose.png', '/products/the-blossom-rose.png', 'The Orchid Collection'),
  ('prod_gdrive_orchid_botanica', 2, 'POP-OC-002', 'The Botanica · Orchid Folio', 'Leather Journal', 'Verdant botanical green crocodile folio inspired by Philippine wild orchids. Features elastic binding cord and bleed-proof bamboo refill.', 1350, NULL, false, NULL, 28, 10, true, true, 'Croc-embossed Leather', '160gsm bamboo paper, 192 dot grid pages, archival ink-safe', 'A5 Compact', 4.9, 24, '/products/the-botanica-moss.png', '/products/the-botanica-moss.png', 'The Orchid Collection'),
  ('prod_gdrive_orchid_reverie', 2, 'POP-OC-003', 'The Reverie · Orchid Folio', 'Leather Journal', 'Twilight azure cobalt crocodile leather folio with contrast stitching and talisman charm loop. Built for daily journaling rituals and nocturnal poetry.', 1350, NULL, false, NULL, 34, 10, true, true, 'Croc-embossed Leather', '160gsm bamboo paper, 192 lined pages, archival ink-safe', 'A5 Compact', 4.8, 27, '/products/the-reverie-cobalt.png', '/products/the-reverie-cobalt.png', 'The Orchid Collection'),
  ('prod_gdrive_orchid_solitaire', 2, 'POP-OC-004', 'The Solitaire · Orchid Folio', 'Leather Journal', 'Glossy obsidian noir crocodile grain leather folio. Sleek, discreet, and fitted with 192 lined fountain pen-safe pages for private thoughts.', 1350, NULL, false, NULL, 36, 10, true, true, 'Croc-embossed Leather', '160gsm bamboo paper, 192 lined pages, archival ink-safe', 'A5 Compact', 5, 35, '/products/the-solitaire-noir.png', '/products/the-solitaire-noir.png', 'The Orchid Collection'),
  ('prod_gdrive_orchid_velvetine', 2, 'POP-OC-005', 'The Velvetine · Orchid Folio', 'Leather Journal', 'Deep velvety oxblood crocodile calfskin folio with burnished hand-stained edges and archival bamboo refill. A centerpiece for any refined desk.', 1350, NULL, false, NULL, 30, 10, true, true, 'Croc-embossed Leather', '160gsm bamboo paper, 192 lined pages, archival ink-safe', 'A5 Compact', 5, 31, '/products/the-velvetine-bordeaux.png', '/products/the-velvetine-bordeaux.png', 'The Orchid Collection'),
  ('prod_gdrive_orchid_zephyr', 2, 'POP-OC-006', 'The Zephyr · Orchid Folio', 'Leather Journal', 'Breezy airy sky blue crocodile leather folio with silver leaf talisman and dual internal pockets for ephemera, receipts, and pressed flowers.', 1350, NULL, false, NULL, 25, 10, true, true, 'Croc-embossed Leather', '160gsm bamboo paper, 192 lined pages, archival ink-safe', 'A5 Compact', 4.9, 22, '/products/the-zephyr-aero.png', '/products/the-zephyr-aero.png', 'The Orchid Collection'),
  ('prod_gdrive_plan_sky', 2, 'POP-IPC-001', 'Intentional Planner · Sky Breeze', 'Planners', 'Clothbound undated intentional planner in calm sky blue. Structured quarterly goals, weekly reflection spreads, habit trackers, and satin ribbon bookmark.', 950, NULL, false, NULL, 40, 15, true, true, 'Hardcover Linen', '160gsm bamboo paper, 224 undated planner pages, ink-proof', 'A5 Compact', 5, 39, '/products/planner-breeze-sky.png', '/products/planner-breeze-sky.png', 'The Intentional Planner — Core Collection'),
  ('prod_gdrive_plan_chestnut', 2, 'POP-IPC-002', 'Intentional Planner · Earth Chestnut', 'Planners', 'Warm earth chestnut linen clothbound planner. Undated layout designed for mindful schedules, task prioritization, and ink-safe daily tracking.', 950, NULL, false, NULL, 45, 15, true, true, 'Hardcover Linen', '160gsm bamboo paper, 224 undated planner pages, ink-proof', 'A5 Compact', 4.9, 33, '/products/planner-earth-chestnut.png', '/products/planner-earth-chestnut.png', 'The Intentional Planner — Core Collection'),
  ('prod_gdrive_plan_terracotta', 2, 'POP-IPC-003', 'Intentional Planner · Marigold Terracotta', 'Planners', 'Warm baked clay terracotta clothbound planner with gold foil monogram. Lay-flat binding with 160gsm archival bamboo sheets.', 950, NULL, false, NULL, 38, 15, true, true, 'Hardcover Linen', '160gsm bamboo paper, 224 undated planner pages, ink-proof', 'A5 Compact', 4.9, 28, '/products/planner-marigold-terracotta.png', '/products/planner-marigold-terracotta.png', 'The Intentional Planner — Core Collection'),
  ('prod_gdrive_plan_bordeaux', 2, 'POP-IPC-004', 'Intentional Planner · Merlot Bordeaux', 'Planners', 'Deep vintage merlot clothbound intentional planner. Undated weekly overview, monthly goal setting, and double ribbon markers.', 950, NULL, false, NULL, 42, 15, true, true, 'Hardcover Linen', '160gsm bamboo paper, 224 undated planner pages, ink-proof', 'A5 Compact', 5, 40, '/products/planner-merlot-bordeaux.png', '/products/planner-merlot-bordeaux.png', 'The Intentional Planner — Core Collection'),
  ('prod_gdrive_plan_noir', 2, 'POP-IPC-005', 'Intentional Planner · Midnight Noir', 'Planners', 'Classic midnight noir archival clothbound planner. Minimalist typography, dual grosgrain ribbon bookmarks, and bleed-proof paper.', 950, NULL, false, NULL, 50, 15, true, true, 'Hardcover Linen', '160gsm bamboo paper, 224 undated planner pages, ink-proof', 'A5 Compact', 5, 48, '/products/planner-midnight-noir.png', '/products/planner-midnight-noir.png', 'The Intentional Planner — Core Collection'),
  ('prod_gdrive_plan_rose', 2, 'POP-IPC-006', 'Intentional Planner · Petal Rose', 'Planners', 'Dusty petal rose clothbound planner for mindful intention and gratitude journaling. Gold embossed spine and lay-flat construction.', 950, NULL, false, NULL, 44, 15, true, true, 'Hardcover Linen', '160gsm bamboo paper, 224 undated planner pages, ink-proof', 'A5 Compact', 4.9, 36, '/products/planner-petal-rose.png', '/products/planner-petal-rose.png', 'The Intentional Planner — Core Collection'),
  ('prod_gdrive_plan_olive', 2, 'POP-IPC-007', 'Intentional Planner · Sage Olive', 'Planners', 'Muted sage olive linen clothbound intentional planner. Structured for productivity, deep work blocks, and gentle weekly reviews.', 950, NULL, false, NULL, 37, 15, true, true, 'Hardcover Linen', '160gsm bamboo paper, 224 undated planner pages, ink-proof', 'A5 Compact', 4.8, 29, '/products/planner-sage-olive.png', '/products/planner-sage-olive.png', 'The Intentional Planner — Core Collection'),
  ('prod_gdrive_plan_canary', 2, 'POP-IPC-008', 'Intentional Planner · Sunbeam Canary', 'Planners', 'Joyful sunbeam butter yellow clothbound planner. Undated 12-month calendar, weekly agenda spreads, and fountain pen-safe paper.', 950, NULL, false, NULL, 35, 15, true, true, 'Hardcover Linen', '160gsm bamboo paper, 224 undated planner pages, ink-proof', 'A5 Compact', 4.9, 27, '/products/planner-sunbeam-canary.png', '/products/planner-sunbeam-canary.png', 'The Intentional Planner — Core Collection'),
  ('prod_gdrive_anima_fawn', 2, 'POP-AC-001', 'The Fawn · Anima Folio', 'Leather Journal', 'Spotted fawn print hair-on calfskin journal with russet leather wrap and brass clasp. A tactile, heirloom writing companion.', 1450, NULL, false, NULL, 22, 8, true, true, 'Croc-embossed Leather', '160gsm bamboo paper, 192 lined pages, archival ink-safe', 'A5 Compact', 5, 26, '/products/the-fawn-russet.png', '/products/the-fawn-russet.png', 'The Anima Collection'),
  ('prod_gdrive_anima_prowl', 2, 'POP-AC-002', 'The Prowl · Anima Folio', 'Leather Journal', 'Exotic amber leopard-spotted textured leather cover with leather thong wrap closure and hand-tied acorn talisman.', 1450, NULL, false, NULL, 19, 8, true, true, 'Croc-embossed Leather', '160gsm bamboo paper, 192 lined pages, archival ink-safe', 'A5 Compact', 4.9, 21, '/products/the-prowl-amber.png', '/products/the-prowl-amber.png', 'The Anima Collection'),
  ('prod_gdrive_anima_sable', 2, 'POP-AC-003', 'The Sable · Anima Folio', 'Leather Journal', 'Deep charcoal hair-on calfskin folio with burnished edge finish and heavy 160gsm bamboo refill for sketches and bullet lists.', 1450, NULL, false, NULL, 24, 8, true, true, 'Croc-embossed Leather', '160gsm bamboo paper, 192 dot grid pages, archival ink-safe', 'A5 Compact', 5, 25, '/products/the-sable-charcoal.png', '/products/the-sable-charcoal.png', 'The Anima Collection'),
  ('prod_gdrive_anima_shadow', 2, 'POP-AC-004', 'The Shadow · Anima Folio', 'Leather Journal', 'Sleek jet onyx hair-on leather journal cover with subtle natural sheen. 100% ink bleed-proof with fine and stub nib fountain pens.', 1450, NULL, false, NULL, 26, 8, true, true, 'Croc-embossed Leather', '160gsm bamboo paper, 192 lined pages, archival ink-safe', 'A5 Compact', 4.8, 19, '/products/the-shadow-onyx.png', '/products/the-shadow-onyx.png', 'The Anima Collection'),
  ('prod_gdrive_anima_spot', 2, 'POP-AC-005', 'The Spot · Anima Folio', 'Leather Journal', 'Dalmatian spotted hair-on calfskin folio with cream leather trim and brass hardware. Lay-flat binding with 192 pages of bamboo paper.', 1450, NULL, false, NULL, 20, 8, true, true, 'Croc-embossed Leather', '160gsm bamboo paper, 192 lined pages, archival ink-safe', 'A5 Compact', 5, 23, '/products/the-spot-chalk.png', '/products/the-spot-chalk.png', 'The Anima Collection'),
  ('prod_gdrive_lace_duchess', 2, 'POP-RL-001', 'The Duchess · Ruffle Lace Folio', 'Leather Journal', 'Soft pastel sky leather folio adorned with delicate garnet organza ruffle trim. Romantic vintage Victorian aesthetic with velvet bookmark.', 1480, NULL, false, NULL, 18, 6, true, true, 'Hand-stitched Softcover', '160gsm bamboo paper, 192 lined pages, archival ink-safe', 'A5 Compact', 5, 32, '/products/the-duchess-sky-garnet.png', '/products/the-duchess-sky-garnet.png', 'The Ruffle Lace Collection'),
  ('prod_gdrive_lace_viscountess', 2, 'POP-RL-002', 'The Viscountess · Ruffle Lace Folio', 'Leather Journal', 'Warm chestnut leather bound with ethereal sky blue ruffle lace edges and hand-stitched silk lining. An exquisite keepsake book.', 1480, NULL, false, NULL, 16, 6, true, true, 'Hand-stitched Softcover', '160gsm bamboo paper, 192 lined pages, archival ink-safe', 'A5 Compact', 5, 28, '/products/the-viscountess-chestnut-azure.png', '/products/the-viscountess-chestnut-azure.png', 'The Ruffle Lace Collection'),
  ('prod_gdrive_scribe_bordeaux', 2, 'POP-SC-001', 'The Scribe · Bordeaux Merlot Pen', 'Fountain Pen', 'Solid brass body with rich bordeaux lacquer barrel, German iridium fine nib, and international piston converter included for bottled inks.', 980, NULL, false, NULL, 40, 12, true, true, 'Croc-embossed Leather', 'Iridium Fine Nib (0.5mm), standard converter included', 'Standard Notebook', 5, 45, '/products/scribe-pen-bordeaux.png', '/products/scribe-pen-bordeaux.png', 'The Scribe'),
  ('prod_gdrive_scribe_canary', 2, 'POP-SC-002', 'The Scribe · Canary Sunbeam Pen', 'Fountain Pen', 'Vibrant canary yellow brass fountain pen with fluted grip section. Delivers an effortless, wet line on 160gsm bamboo paper.', 980, NULL, false, NULL, 35, 12, true, true, 'Croc-embossed Leather', 'Iridium Fine Nib (0.5mm), standard converter included', 'Standard Notebook', 4.8, 31, '/products/scribe-pen-canary.png', '/products/scribe-pen-canary.png', 'The Scribe'),
  ('prod_gdrive_scribe_chestnut', 2, 'POP-SC-003', 'The Scribe · Earth Chestnut Pen', 'Fountain Pen', 'Warm chestnut matte lacquer finish on solid weighted brass. Perfectly balanced for long evening journal sessions and sketching.', 980, NULL, false, NULL, 38, 12, true, true, 'Croc-embossed Leather', 'Iridium Fine Nib (0.5mm), standard converter included', 'Standard Notebook', 4.9, 36, '/products/scribe-pen-chestnut.png', '/products/scribe-pen-chestnut.png', 'The Scribe'),
  ('prod_gdrive_scribe_midnight', 2, 'POP-SC-004', 'The Scribe · Midnight Cobalt Pen', 'Fountain Pen', 'Deep midnight blue lacquer fountain pen with gold trim and smooth fine nib. Engineered for precision handwriting and longevity.', 980, NULL, false, NULL, 44, 12, true, true, 'Croc-embossed Leather', 'Iridium Fine Nib (0.5mm), standard converter included', 'Standard Notebook', 5, 42, '/products/scribe-pen-midnight.png', '/products/scribe-pen-midnight.png', 'The Scribe'),
  ('prod_gdrive_scribe_noir', 2, 'POP-SC-005', 'The Scribe · Noir Obsidian Pen', 'Fountain Pen', 'Classic satin black lacquer brass fountain pen with gold-plated pocket clip and converter. A timeless Manila studio instrument.', 980, NULL, false, NULL, 46, 12, true, true, 'Croc-embossed Leather', 'Iridium Fine Nib (0.5mm), standard converter included', 'Standard Notebook', 5, 51, '/products/scribe-pen-noir.png', '/products/scribe-pen-noir.png', 'The Scribe'),
  ('prod_gdrive_scribe_rose', 2, 'POP-SC-006', 'The Scribe · Petal Rose Pen', 'Fountain Pen', 'Soft dusty rose finish over weighted brass body. Fitted with a fine steel nib tuned for consistent, skip-free ink flow.', 980, NULL, false, NULL, 39, 12, true, true, 'Croc-embossed Leather', 'Iridium Fine Nib (0.5mm), standard converter included', 'Standard Notebook', 4.9, 37, '/products/scribe-pen-rose.png', '/products/scribe-pen-rose.png', 'The Scribe'),
  ('prod_gdrive_scribe_sky', 2, 'POP-SC-007', 'The Scribe · Sky Breeze Pen', 'Fountain Pen', 'Airy pastel sky blue brass fountain pen. Lightweight yet substantial in hand with threaded airtight cap seal to prevent ink dry-out.', 980, NULL, false, NULL, 41, 12, true, true, 'Croc-embossed Leather', 'Iridium Fine Nib (0.5mm), standard converter included', 'Standard Notebook', 4.9, 34, '/products/scribe-pen-sky.png', '/products/scribe-pen-sky.png', 'The Scribe'),
  ('prod_gdrive_scribe_terracotta', 2, 'POP-SC-008', 'The Scribe · Marigold Terracotta Pen', 'Fountain Pen', 'Warm terracotta clay lacquer fountain pen. Hand-finished brass accents with included refillable international converter.', 980, NULL, false, NULL, 37, 12, true, true, 'Croc-embossed Leather', 'Iridium Fine Nib (0.5mm), standard converter included', 'Standard Notebook', 4.8, 30, '/products/scribe-pen-terracotta.png', '/products/scribe-pen-terracotta.png', 'The Scribe'),
  ('prod_gdrive_aftercare_balm', 2, 'POP-CARE-001', 'The Caretaker · Poise Care Leather Balm', 'Leather Journal', 'Natural organic beeswax, virgin coconut oil, and lavender essence balm formulated to nourish, protect, and maintain croc calfskin binders for decades.', 450, NULL, false, NULL, 60, 20, true, true, 'Croc-embossed Leather', '50g glass tin, all-natural organic conditioner', 'B6 Pocket', 5, 58, '/products/the-caretaker-leather-balm.png', '/products/the-caretaker-leather-balm.png', 'The Aftercare'),
  ('prod_gdrive_charm_alm_01', 2, 'POP-CH-ALM-01', 'January · The Ember (Garnet Charm)', 'Notebook Charm Selection', 'January birthstone bezel talisman in deep garnet red. Hand-cast brass clasp designed to adorn your leather folio spine or ribbon marker.', 380, NULL, false, NULL, 45, 10, true, true, 'Hand-stitched Softcover', 'Hand-cast brass clip, 14k gold / sterling silver plating, natural gemstones', 'Standard Notebook', 5, 28, '/products/charms/almanac-january-ember-garnet.png', '/products/charms/almanac-january-ember-garnet.png', 'The Almanac Charms'),
  ('prod_gdrive_charm_alm_02', 2, 'POP-CH-ALM-02', 'February · The Dusk (Amethyst Charm)', 'Notebook Charm Selection', 'February birthstone bezel charm featuring faceted royal amethyst purple stone with antique gold frame.', 380, NULL, false, NULL, 42, 10, true, true, 'Hand-stitched Softcover', 'Hand-cast brass clip, 14k gold / sterling silver plating, natural gemstones', 'Standard Notebook', 5, 28, '/products/charms/almanac-february-dusk-amethyst.png', '/products/charms/almanac-february-dusk-amethyst.png', 'The Almanac Charms'),
  ('prod_gdrive_charm_alm_03', 2, 'POP-CH-ALM-03', 'March · The Mist (Aquamarine Charm)', 'Notebook Charm Selection', 'March birthstone bezel charm in pale translucent aquamarine blue. Hand-finished wire setting with brass lobster hook.', 380, NULL, false, NULL, 38, 10, true, true, 'Hand-stitched Softcover', 'Hand-cast brass clip, 14k gold / sterling silver plating, natural gemstones', 'Standard Notebook', 5, 28, '/products/charms/almanac-march-mist-aquamarine.png', '/products/charms/almanac-march-mist-aquamarine.png', 'The Almanac Charms'),
  ('prod_gdrive_charm_alm_04', 2, 'POP-CH-ALM-04', 'April · The Dew (Crystal Charm)', 'Notebook Charm Selection', 'April birthstone charm featuring sparkling brilliant-cut dewdrop crystal caught in a delicate gold bezel.', 380, NULL, false, NULL, 50, 10, true, true, 'Hand-stitched Softcover', 'Hand-cast brass clip, 14k gold / sterling silver plating, natural gemstones', 'Standard Notebook', 5, 28, '/products/charms/almanac-april-dew-crystal.png', '/products/charms/almanac-april-dew-crystal.png', 'The Almanac Charms'),
  ('prod_gdrive_charm_alm_05', 2, 'POP-CH-ALM-05', 'May · The Meadow (Emerald Charm)', 'Notebook Charm Selection', 'May birthstone bezel charm in lush meadow emerald green. Subtle gold accents that pop against moss and neutral folios.', 380, NULL, false, NULL, 40, 10, true, true, 'Hand-stitched Softcover', 'Hand-cast brass clip, 14k gold / sterling silver plating, natural gemstones', 'Standard Notebook', 5, 28, '/products/charms/almanac-may-meadow-emerald.png', '/products/charms/almanac-may-meadow-emerald.png', 'The Almanac Charms'),
  ('prod_gdrive_charm_alm_06', 2, 'POP-CH-ALM-06', 'June · The Wisteria (Alexandrite Charm)', 'Notebook Charm Selection', 'June birthstone bezel talisman in shifting wisteria lavender alexandrite with polished brass setting.', 380, NULL, false, NULL, 36, 10, true, true, 'Hand-stitched Softcover', 'Hand-cast brass clip, 14k gold / sterling silver plating, natural gemstones', 'Standard Notebook', 5, 28, '/products/charms/almanac-june-wisteria-alexandrite.png', '/products/charms/almanac-june-wisteria-alexandrite.png', 'The Almanac Charms')
ON CONFLICT (product_id) DO NOTHING;

INSERT INTO public.products (product_id, organization_id, sku, name, product_type, description, price, sale_price, points_exclusive, points_cost, units_on_hand, reorder_level, is_active, is_visible, cover_type, page_spec, size, rating, review_count, image_primary, image_secondary, collection_name) VALUES
  ('prod_gdrive_charm_alm_07', 2, 'POP-CH-ALM-07', 'July · The Scarlet (Ruby Charm)', 'Notebook Charm Selection', 'July birthstone charm featuring vibrant scarlet ruby glass stone set in antique gold bezel.', 380, NULL, false, NULL, 44, 10, true, true, 'Hand-stitched Softcover', 'Hand-cast brass clip, 14k gold / sterling silver plating, natural gemstones', 'Standard Notebook', 5, 28, '/products/charms/almanac-july-scarlet-ruby.png', '/products/charms/almanac-july-scarlet-ruby.png', 'The Almanac Charms'),
  ('prod_gdrive_charm_alm_08', 2, 'POP-CH-ALM-08', 'August · The Fern (Peridot Charm)', 'Notebook Charm Selection', 'August birthstone bezel charm in fresh fern peridot green. Lightweight drop talisman with easy spine clasp.', 380, NULL, false, NULL, 39, 10, true, true, 'Hand-stitched Softcover', 'Hand-cast brass clip, 14k gold / sterling silver plating, natural gemstones', 'Standard Notebook', 5, 28, '/products/charms/almanac-august-fern-peridot.png', '/products/charms/almanac-august-fern-peridot.png', 'The Almanac Charms'),
  ('prod_gdrive_charm_alm_09', 2, 'POP-CH-ALM-09', 'September · The Lagoon (Sapphire Charm)', 'Notebook Charm Selection', 'September birthstone charm in deep nocturnal sapphire blue. Timeless celestial accent for blue and noir planners.', 380, NULL, false, NULL, 48, 10, true, true, 'Hand-stitched Softcover', 'Hand-cast brass clip, 14k gold / sterling silver plating, natural gemstones', 'Standard Notebook', 5, 28, '/products/charms/almanac-september-lagoon-sapphire.png', '/products/charms/almanac-september-lagoon-sapphire.png', 'The Almanac Charms'),
  ('prod_gdrive_charm_alm_10', 2, 'POP-CH-ALM-10', 'October · The Peony (Tourmaline Charm)', 'Notebook Charm Selection', 'October birthstone bezel talisman in gentle peony pink tourmaline. Romantic pastel drop for rose and cream folios.', 380, NULL, false, NULL, 46, 10, true, true, 'Hand-stitched Softcover', 'Hand-cast brass clip, 14k gold / sterling silver plating, natural gemstones', 'Standard Notebook', 5, 28, '/products/charms/almanac-october-peony-tourmaline.png', '/products/charms/almanac-october-peony-tourmaline.png', 'The Almanac Charms'),
  ('prod_gdrive_charm_alm_11', 2, 'POP-CH-ALM-11', 'November · The Sun (Citrine Charm)', 'Notebook Charm Selection', 'November birthstone charm featuring warm golden sun citrine stone with polished brass bezel.', 380, NULL, false, NULL, 35, 10, true, true, 'Hand-stitched Softcover', 'Hand-cast brass clip, 14k gold / sterling silver plating, natural gemstones', 'Standard Notebook', 5, 28, '/products/charms/almanac-november-sun-citrine.png', '/products/charms/almanac-november-sun-citrine.png', 'The Almanac Charms'),
  ('prod_gdrive_charm_alm_12', 2, 'POP-CH-ALM-12', 'December · The Glacier (Blue Topaz Charm)', 'Notebook Charm Selection', 'December birthstone bezel charm in crisp glacial sky blue topaz with hand-cast brass link.', 380, NULL, false, NULL, 41, 10, true, true, 'Hand-stitched Softcover', 'Hand-cast brass clip, 14k gold / sterling silver plating, natural gemstones', 'Standard Notebook', 5, 28, '/products/charms/almanac-december-glacier-blue-topaz.png', '/products/charms/almanac-december-glacier-blue-topaz.png', 'The Almanac Charms'),
  ('prod_gdrive_charm_sig_01', 2, 'POP-CH-SIG-01', 'Ballet Slippers Charm (Silver)', 'Notebook Charm Selection', 'Miniature sculptural sterling-silver plated ballet slippers with delicate ribbon ties. Whimsical desk keepsake.', 390, NULL, false, NULL, 35, 10, true, true, 'Hand-stitched Softcover', 'Hand-cast brass clip, 14k gold / sterling silver plating, natural gemstones', 'Standard Notebook', 5, 28, '/products/charms/signature-ballet-slippers-silver.png', '/products/charms/signature-ballet-slippers-silver.png', 'The Signature Charms'),
  ('prod_gdrive_charm_sig_02', 2, 'POP-CH-SIG-02', 'Bow Charm (Silver)', 'Notebook Charm Selection', 'Classic silver-tone dimensional bow pendant with lobster clasp. Adds an effortless coquette aesthetic to any journal.', 390, NULL, false, NULL, 52, 10, true, true, 'Hand-stitched Softcover', 'Hand-cast brass clip, 14k gold / sterling silver plating, natural gemstones', 'Standard Notebook', 5, 28, '/products/charms/signature-bow-silver.png', '/products/charms/signature-bow-silver.png', 'The Signature Charms'),
  ('prod_gdrive_charm_sig_03', 2, 'POP-CH-SIG-03', 'Cherub Charm (Silver)', 'Notebook Charm Selection', 'Detailed antique silver cherub figure carrying quiet renaissance reverence to your daily writing ritual.', 420, NULL, false, NULL, 28, 10, true, true, 'Hand-stitched Softcover', 'Hand-cast brass clip, 14k gold / sterling silver plating, natural gemstones', 'Standard Notebook', 5, 28, '/products/charms/signature-cherub-silver.png', '/products/charms/signature-cherub-silver.png', 'The Signature Charms'),
  ('prod_gdrive_charm_sig_04', 2, 'POP-CH-SIG-04', 'Chocolate Bar Charm (Silver)', 'Notebook Charm Selection', 'Playful engraved silver chocolate bar charm with unwrapped foil detail. Fun reminder to treat yourself during study sessions.', 390, NULL, false, NULL, 33, 10, true, true, 'Hand-stitched Softcover', 'Hand-cast brass clip, 14k gold / sterling silver plating, natural gemstones', 'Standard Notebook', 5, 28, '/products/charms/signature-chocolate-bar-silver.png', '/products/charms/signature-chocolate-bar-silver.png', 'The Signature Charms'),
  ('prod_gdrive_charm_sig_05', 2, 'POP-CH-SIG-05', 'Croissant Charm (Silver)', 'Notebook Charm Selection', 'Scattered morning coffee vibes: three-dimensional sculpted silver croissant charm for quiet café journals.', 390, NULL, false, NULL, 37, 10, true, true, 'Hand-stitched Softcover', 'Hand-cast brass clip, 14k gold / sterling silver plating, natural gemstones', 'Standard Notebook', 5, 28, '/products/charms/signature-croissant-silver.png', '/products/charms/signature-croissant-silver.png', 'The Signature Charms'),
  ('prod_gdrive_charm_sig_06', 2, 'POP-CH-SIG-06', 'Dumpling Charm (Gold)', 'Notebook Charm Selection', 'Beloved pleated golden dumpling charm. A cute nod to our atelier mascot Sogumi and warm kitchen memories.', 420, NULL, false, NULL, 45, 10, true, true, 'Hand-stitched Softcover', 'Hand-cast brass clip, 14k gold / sterling silver plating, natural gemstones', 'Standard Notebook', 5, 28, '/products/charms/signature-dumpling-gold.png', '/products/charms/signature-dumpling-gold.png', 'The Signature Charms'),
  ('prod_gdrive_charm_sig_07', 2, 'POP-CH-SIG-07', 'Evil Eye Charm (Gold)', 'Notebook Charm Selection', 'Protective golden talisman with vibrant cobalt and sky enamel eye. Shields your sacred notebook pages.', 420, NULL, false, NULL, 40, 10, true, true, 'Hand-stitched Softcover', 'Hand-cast brass clip, 14k gold / sterling silver plating, natural gemstones', 'Standard Notebook', 5, 28, '/products/charms/signature-evil-eye-gold.png', '/products/charms/signature-evil-eye-gold.png', 'The Signature Charms'),
  ('prod_gdrive_charm_sig_08', 2, 'POP-CH-SIG-08', 'Gummy Bear Charm (Silver)', 'Notebook Charm Selection', 'Whimsical silver-cast gummy bear charm with frosted textured surface. Sweet nostalgia for creative planners.', 390, NULL, false, NULL, 30, 10, true, true, 'Hand-stitched Softcover', 'Hand-cast brass clip, 14k gold / sterling silver plating, natural gemstones', 'Standard Notebook', 5, 28, '/products/charms/signature-gummy-bear-silver.png', '/products/charms/signature-gummy-bear-silver.png', 'The Signature Charms'),
  ('prod_gdrive_charm_sig_09', 2, 'POP-CH-SIG-09', 'Music Note Charm (Silver)', 'Notebook Charm Selection', 'Sculpted eighth-note music charm in antique silver finish. For lyric notebooks and melody journals.', 360, NULL, false, NULL, 38, 10, true, true, 'Hand-stitched Softcover', 'Hand-cast brass clip, 14k gold / sterling silver plating, natural gemstones', 'Standard Notebook', 5, 28, '/products/charms/signature-music-note-silver.png', '/products/charms/signature-music-note-silver.png', 'The Signature Charms'),
  ('prod_gdrive_charm_sig_10', 2, 'POP-CH-SIG-10', 'Pearl Charm (Silver)', 'Notebook Charm Selection', 'Lustrous round glass pearl drop suspended from a minimal silver bail. Understated Parisian elegance.', 360, NULL, false, NULL, 48, 10, true, true, 'Hand-stitched Softcover', 'Hand-cast brass clip, 14k gold / sterling silver plating, natural gemstones', 'Standard Notebook', 5, 28, '/products/charms/signature-pearl-silver.png', '/products/charms/signature-pearl-silver.png', 'The Signature Charms'),
  ('prod_gdrive_charm_sig_11', 2, 'POP-CH-SIG-11', 'Ribbon Bow Charm (Gold)', 'Notebook Charm Selection', 'Dainty flowing ribbon bow cast in polished 14k gold plating. Soft, romantic, and beautifully weighted.', 420, NULL, false, NULL, 44, 10, true, true, 'Hand-stitched Softcover', 'Hand-cast brass clip, 14k gold / sterling silver plating, natural gemstones', 'Standard Notebook', 5, 28, '/products/charms/signature-ribbon-bow-gold.png', '/products/charms/signature-ribbon-bow-gold.png', 'The Signature Charms'),
  ('prod_gdrive_charm_sig_12', 2, 'POP-CH-SIG-12', 'Sprinkled Donut Charm (Silver)', 'Notebook Charm Selection', 'Tiny sculpted silver ring donut charm with etched sprinkle texture. Playful everyday stationery charm.', 390, NULL, false, NULL, 31, 10, true, true, 'Hand-stitched Softcover', 'Hand-cast brass clip, 14k gold / sterling silver plating, natural gemstones', 'Standard Notebook', 5, 28, '/products/charms/signature-sprinkled-donut-silver.png', '/products/charms/signature-sprinkled-donut-silver.png', 'The Signature Charms'),
  ('prod_gdrive_charm_sig_13', 2, 'POP-CH-SIG-13', 'Strawberry Charm (Gold)', 'Notebook Charm Selection', 'Polished gold strawberry charm with textured seed details. Pairs deliciously with rose and cream croc folios.', 420, NULL, false, NULL, 43, 10, true, true, 'Hand-stitched Softcover', 'Hand-cast brass clip, 14k gold / sterling silver plating, natural gemstones', 'Standard Notebook', 5, 28, '/products/charms/signature-strawberry-gold.png', '/products/charms/signature-strawberry-gold.png', 'The Signature Charms'),
  ('prod_gdrive_charm_sig_14', 2, 'POP-CH-SIG-14', 'Twinkling Star Charm (Silver)', 'Notebook Charm Selection', 'Four-point starburst talisman in silver plate with central crystal shimmer. For nocturnal poetry and wish journals.', 390, NULL, false, NULL, 49, 10, true, true, 'Hand-stitched Softcover', 'Hand-cast brass clip, 14k gold / sterling silver plating, natural gemstones', 'Standard Notebook', 5, 28, '/products/charms/signature-twinkling-star-silver.png', '/products/charms/signature-twinkling-star-silver.png', 'The Signature Charms'),
  ('prod_gdrive_charm_tal_01', 2, 'POP-CH-TAL-01', 'The Alabaster · Raw Stone Charm in White Quartz', 'Notebook Charm Selection', 'Raw crystalline white quartz specimen wire-wrapped by hand with antique brass clasp. Pure grounding energy.', 450, NULL, false, NULL, 32, 10, true, true, 'Hand-stitched Softcover', 'Hand-cast brass clip, 14k gold / sterling silver plating, natural gemstones', 'Standard Notebook', 5, 28, '/products/charms/talisman-the-alabaster-white-quartz.png', '/products/charms/talisman-the-alabaster-white-quartz.png', 'The Talisman Charms'),
  ('prod_gdrive_charm_tal_02', 2, 'POP-CH-TAL-02', 'The Blossom · Keshi Baroque Pearl Charm in Pink', 'Notebook Charm Selection', 'Organic organic keshi baroque petal pearl with iridescent pink luster and gold bail. Naturally unique.', 480, NULL, false, NULL, 26, 10, true, true, 'Hand-stitched Softcover', 'Hand-cast brass clip, 14k gold / sterling silver plating, natural gemstones', 'Standard Notebook', 5, 28, '/products/charms/talisman-the-blossom-keshi-pearl-pink.png', '/products/charms/talisman-the-blossom-keshi-pearl-pink.png', 'The Talisman Charms'),
  ('prod_gdrive_charm_tal_03', 2, 'POP-CH-TAL-03', 'The Blush · Raw Pillar Charm in Rose Quartz', 'Notebook Charm Selection', 'Rough-cut natural rose quartz hexagonal point set in polished brass cap. Promotes tender self-compassion.', 450, NULL, false, NULL, 35, 10, true, true, 'Hand-stitched Softcover', 'Hand-cast brass clip, 14k gold / sterling silver plating, natural gemstones', 'Standard Notebook', 5, 28, '/products/charms/talisman-the-blush-rose-quartz.png', '/products/charms/talisman-the-blush-rose-quartz.png', 'The Talisman Charms'),
  ('prod_gdrive_charm_tal_04', 2, 'POP-CH-TAL-04', 'The Cobalt · Tumbled Stone Charm in Sodalite', 'Notebook Charm Selection', 'Smooth tumbled deep sodalite stone with blue denim marbling and brass cage loop. Pairs with The Blueprint folio.', 420, NULL, false, NULL, 34, 10, true, true, 'Hand-stitched Softcover', 'Hand-cast brass clip, 14k gold / sterling silver plating, natural gemstones', 'Standard Notebook', 5, 28, '/products/charms/talisman-the-cobalt-sodalite.png', '/products/charms/talisman-the-cobalt-sodalite.png', 'The Talisman Charms'),
  ('prod_gdrive_charm_tal_05', 2, 'POP-CH-TAL-05', 'The Cushion · Cabochon Charm in Rose Quartz', 'Notebook Charm Selection', 'Pillow-cut smooth cabochon rose quartz stone encased in a scalloped gold bezel rim.', 450, NULL, false, NULL, 30, 10, true, true, 'Hand-stitched Softcover', 'Hand-cast brass clip, 14k gold / sterling silver plating, natural gemstones', 'Standard Notebook', 5, 28, '/products/charms/talisman-the-cushion-rose-quartz.png', '/products/charms/talisman-the-cushion-rose-quartz.png', 'The Talisman Charms'),
  ('prod_gdrive_charm_tal_06', 2, 'POP-CH-TAL-06', 'The Eclipse · Lustrous Pearl Charm in Tahitian Grey', 'Notebook Charm Selection', 'Smoky gunmetal Tahitian grey teardrop pearl with brass bead cap. Mysterious contrast for noir journals.', 480, NULL, false, NULL, 24, 10, true, true, 'Hand-stitched Softcover', 'Hand-cast brass clip, 14k gold / sterling silver plating, natural gemstones', 'Standard Notebook', 5, 28, '/products/charms/talisman-the-eclipse-tahitian-grey.png', '/products/charms/talisman-the-eclipse-tahitian-grey.png', 'The Talisman Charms'),
  ('prod_gdrive_charm_tal_07', 2, 'POP-CH-TAL-07', 'The Emberstone · Faceted Raw Charm in Smoky Quartz', 'Notebook Charm Selection', 'Geometric faceted translucent smoky quartz prism with antique dark gold wire setting.', 450, NULL, false, NULL, 31, 10, true, true, 'Hand-stitched Softcover', 'Hand-cast brass clip, 14k gold / sterling silver plating, natural gemstones', 'Standard Notebook', 5, 28, '/products/charms/talisman-the-emberstone-smoky-quartz.png', '/products/charms/talisman-the-emberstone-smoky-quartz.png', 'The Talisman Charms'),
  ('prod_gdrive_charm_tal_08', 2, 'POP-CH-TAL-08', 'The Full Moon · Coin Pearl Charm in Mother-of-Pearl', 'Notebook Charm Selection', 'Flat disc coin freshwater pearl with opalescent rainbow sheen. Mimics the moon resting against your spine.', 450, NULL, false, NULL, 37, 10, true, true, 'Hand-stitched Softcover', 'Hand-cast brass clip, 14k gold / sterling silver plating, natural gemstones', 'Standard Notebook', 5, 28, '/products/charms/talisman-the-full-moon-mother-of-pearl.png', '/products/charms/talisman-the-full-moon-mother-of-pearl.png', 'The Talisman Charms'),
  ('prod_gdrive_charm_tal_09', 2, 'POP-CH-TAL-09', 'The Gaze · Bezel Talismans Charm in Sky Blue', 'Notebook Charm Selection', 'Sunburst engraved brass bezel protecting an airy sky-blue chalcedony stone center.', 450, NULL, false, NULL, 29, 10, true, true, 'Hand-stitched Softcover', 'Hand-cast brass clip, 14k gold / sterling silver plating, natural gemstones', 'Standard Notebook', 5, 28, '/products/charms/talisman-the-gaze-sky-blue.png', '/products/charms/talisman-the-gaze-sky-blue.png', 'The Talisman Charms'),
  ('prod_gdrive_charm_tal_10', 2, 'POP-CH-TAL-10', 'The Honey · Wire-Wrapped Oval Charm in Citrine', 'Notebook Charm Selection', 'Faceted honey citrine drop wrapped in delicate twisted gold filigree wire.', 450, NULL, false, NULL, 33, 10, true, true, 'Hand-stitched Softcover', 'Hand-cast brass clip, 14k gold / sterling silver plating, natural gemstones', 'Standard Notebook', 5, 28, '/products/charms/talisman-the-honey-citrine.png', '/products/charms/talisman-the-honey-citrine.png', 'The Talisman Charms'),
  ('prod_gdrive_charm_tal_11', 2, 'POP-CH-TAL-11', 'The Lichen · Tumbled Stone Charm in Prehnite', 'Notebook Charm Selection', 'Translucent seafoam prehnite pebble with natural dark epidote inclusions and organic brass bail.', 420, NULL, false, NULL, 28, 10, true, true, 'Hand-stitched Softcover', 'Hand-cast brass clip, 14k gold / sterling silver plating, natural gemstones', 'Standard Notebook', 5, 28, '/products/charms/talisman-the-lichen-prehnite.png', '/products/charms/talisman-the-lichen-prehnite.png', 'The Talisman Charms'),
  ('prod_gdrive_charm_tal_12', 2, 'POP-CH-TAL-12', 'The Lilac · Tumbled Stone Charm in Amethyst', 'Notebook Charm Selection', 'Soft lavender tumbled chevron amethyst with naturally marbled white quartz veins.', 420, NULL, false, NULL, 36, 10, true, true, 'Hand-stitched Softcover', 'Hand-cast brass clip, 14k gold / sterling silver plating, natural gemstones', 'Standard Notebook', 5, 28, '/products/charms/talisman-the-lilac-amethyst.png', '/products/charms/talisman-the-lilac-amethyst.png', 'The Talisman Charms'),
  ('prod_gdrive_charm_tal_13', 2, 'POP-CH-TAL-13', 'The Moss · Raw Pillar Charm in Green Rutilated Quartz', 'Notebook Charm Selection', 'Clear quartz crystal wand threaded with forest green tourmaline needles. Pairs with The Sanctuary.', 480, NULL, false, NULL, 27, 10, true, true, 'Hand-stitched Softcover', 'Hand-cast brass clip, 14k gold / sterling silver plating, natural gemstones', 'Standard Notebook', 5, 28, '/products/charms/talisman-the-moss-green-rutilated-quartz.png', '/products/charms/talisman-the-moss-green-rutilated-quartz.png', 'The Talisman Charms'),
  ('prod_gdrive_charm_tal_14', 2, 'POP-CH-TAL-14', 'The Orb · Polished Sphere Charm in Gold', 'Notebook Charm Selection', 'Heavyweight solid brass sphere with high-mirror gold polish. Minimalist weighted companion.', 420, NULL, false, NULL, 41, 10, true, true, 'Hand-stitched Softcover', 'Hand-cast brass clip, 14k gold / sterling silver plating, natural gemstones', 'Standard Notebook', 5, 28, '/products/charms/talisman-the-orb-gold.png', '/products/charms/talisman-the-orb-gold.png', 'The Talisman Charms'),
  ('prod_gdrive_charm_tal_15', 2, 'POP-CH-TAL-15', 'The Ripple · Blue Lace Agate Charm', 'Notebook Charm Selection', 'Soothing tumbled blue lace agate stone with banded pastel waves and antique brass drop clasp.', 450, NULL, false, NULL, 33, 10, true, true, 'Hand-stitched Softcover', 'Hand-cast brass clip, 14k gold / sterling silver plating, natural gemstones', 'Standard Notebook', 5, 28, '/products/charms/talisman-the-ripple-blue-lace-agate.png', '/products/charms/talisman-the-ripple-blue-lace-agate.png', 'The Talisman Charms'),
  ('prod_gdrive_charm_tal_16', 2, 'POP-CH-TAL-16', 'The Tear · Baroque Pearl Charm in Ivory', 'Notebook Charm Selection', 'Classic teardrop freshwater baroque pearl in warm heirloom ivory with delicate gold bail.', 450, NULL, false, NULL, 38, 10, true, true, 'Hand-stitched Softcover', 'Hand-cast brass clip, 14k gold / sterling silver plating, natural gemstones', 'Standard Notebook', 5, 28, '/products/charms/talisman-the-tear-baroque-ivory.png', '/products/charms/talisman-the-tear-baroque-ivory.png', 'The Talisman Charms')
ON CONFLICT (product_id) DO NOTHING;

INSERT INTO public.product_variants (variant_id, product_id, color_name, color_hex, charm_name, sku_suffix, stock_quantity, image_url) VALUES
  ('var_pillar_sov_blk', 'prod_gdrive_pillar_sovereign', 'Noir Obsidian', '#1A1A1A', 'Botanical Leaf Talisman', 'NOIR', 48, '/products/the-sovereign-noir.png'),
  ('var_pillar_muse_bor', 'prod_gdrive_pillar_muse', 'Bordeaux Merlot', '#5E0A0A', 'Rose Talisman', 'BOR', 42, '/products/the-muse-bordeaux.png'),
  ('var_pillar_blue_cob', 'prod_gdrive_pillar_blueprint', 'Royal Cobalt', '#375AA4', 'Brass Anchor Talisman', 'COB', 39, '/products/the-blueprint-cobalt.png'),
  ('var_pillar_sanc_moss', 'prod_gdrive_pillar_sanctuary', 'Forest Moss', '#2D4A22', 'Acorn Charm', 'MOSS', 44, '/products/the-sanctuary-moss.png'),
  ('var_orchid_blo_rse', 'prod_gdrive_orchid_blossom', 'Blossom Rose', '#E59E9E', 'Carved Blossom', 'RSE', 32, '/products/the-blossom-rose.png'),
  ('var_orchid_bot_mss', 'prod_gdrive_orchid_botanica', 'Botanica Moss', '#345528', 'Ginkgo Leaf', 'BOT', 28, '/products/the-botanica-moss.png'),
  ('var_orchid_rev_cob', 'prod_gdrive_orchid_reverie', 'Reverie Cobalt', '#2B4C8C', 'Moon & Star Clasp', 'COB', 34, '/products/the-reverie-cobalt.png'),
  ('var_orchid_sol_noir', 'prod_gdrive_orchid_solitaire', 'Solitaire Noir', '#111111', 'Silver Teardrop', 'SOL', 36, '/products/the-solitaire-noir.png'),
  ('var_orchid_vel_bor', 'prod_gdrive_orchid_velvetine', 'Velvetine Bordeaux', '#550B0B', 'Wax Seal Pendant', 'VEL', 30, '/products/the-velvetine-bordeaux.png'),
  ('var_orchid_zep_sky', 'prod_gdrive_orchid_zephyr', 'Zephyr Aero Sky', '#9FD0F0', 'Botanical Leaf Charm', 'ZEP', 25, '/products/the-zephyr-aero.png'),
  ('var_plan_sky', 'prod_gdrive_plan_sky', 'Sky Breeze', '#C0E6FF', 'Ribbon Bookmark', 'SKY', 40, '/products/planner-breeze-sky.png'),
  ('var_plan_ch', 'prod_gdrive_plan_chestnut', 'Earth Chestnut', '#5E3A1A', 'Ribbon Bookmark', 'CH', 45, '/products/planner-earth-chestnut.png'),
  ('var_plan_tc', 'prod_gdrive_plan_terracotta', 'Marigold Terracotta', '#C86446', 'Ribbon Bookmark', 'TC', 38, '/products/planner-marigold-terracotta.png'),
  ('var_plan_bx', 'prod_gdrive_plan_bordeaux', 'Merlot Bordeaux', '#5E0A0A', 'Ribbon Bookmark', 'BX', 42, '/products/planner-merlot-bordeaux.png'),
  ('var_plan_nr', 'prod_gdrive_plan_noir', 'Midnight Noir', '#1A1A1A', 'Ribbon Bookmark', 'NR', 50, '/products/planner-midnight-noir.png'),
  ('var_plan_rs', 'prod_gdrive_plan_rose', 'Petal Rose', '#E59E9E', 'Ribbon Bookmark', 'RS', 44, '/products/planner-petal-rose.png'),
  ('var_plan_ol', 'prod_gdrive_plan_olive', 'Sage Olive', '#5C6A48', 'Ribbon Bookmark', 'OL', 37, '/products/planner-sage-olive.png'),
  ('var_plan_cy', 'prod_gdrive_plan_canary', 'Sunbeam Canary', '#FFF9C7', 'Ribbon Bookmark', 'CY', 35, '/products/planner-sunbeam-canary.png'),
  ('var_ani_fawn', 'prod_gdrive_anima_fawn', 'Fawn Russet', '#A05A32', 'Acorn Charm', 'FAWN', 22, '/products/the-fawn-russet.png'),
  ('var_ani_prowl', 'prod_gdrive_anima_prowl', 'Prowl Amber', '#D48B30', 'Brass Claw Charm', 'PRO', 19, '/products/the-prowl-amber.png'),
  ('var_ani_sable', 'prod_gdrive_anima_sable', 'Sable Charcoal', '#333333', 'Hematite Bead', 'SAB', 24, '/products/the-sable-charcoal.png'),
  ('var_ani_shad', 'prod_gdrive_anima_shadow', 'Shadow Onyx', '#1A1A1A', 'Black Onyx Charm', 'SHAD', 26, '/products/the-shadow-onyx.png'),
  ('var_ani_spot', 'prod_gdrive_anima_spot', 'Spot Chalk', '#F5F5F0', 'Bone Blossom Charm', 'SPOT', 20, '/products/the-spot-chalk.png'),
  ('var_rl_duch', 'prod_gdrive_lace_duchess', 'Sky & Garnet Lace', '#C0E6FF', 'Lace Cameo', 'DUCH', 18, '/products/the-duchess-sky-garnet.png'),
  ('var_rl_visc', 'prod_gdrive_lace_viscountess', 'Chestnut & Azure Lace', '#5E3A1A', 'Silk Ribbon Clasp', 'VISC', 16, '/products/the-viscountess-chestnut-azure.png'),
  ('var_sc_bor', 'prod_gdrive_scribe_bordeaux', 'Bordeaux Merlot', '#5E0A0A', 'Iridium Fine Nib', 'BOR', 40, '/products/scribe-pen-bordeaux.png'),
  ('var_sc_can', 'prod_gdrive_scribe_canary', 'Canary Sunbeam', '#FFF9C7', 'Iridium Fine Nib', 'CAN', 35, '/products/scribe-pen-canary.png'),
  ('var_sc_ch', 'prod_gdrive_scribe_chestnut', 'Earth Chestnut', '#5E3A1A', 'Iridium Fine Nib', 'CH', 38, '/products/scribe-pen-chestnut.png'),
  ('var_sc_mid', 'prod_gdrive_scribe_midnight', 'Midnight Cobalt', '#1E3A70', 'Iridium Fine Nib', 'MID', 44, '/products/scribe-pen-midnight.png'),
  ('var_sc_nr', 'prod_gdrive_scribe_noir', 'Noir Obsidian', '#111111', 'Iridium Fine Nib', 'NR', 46, '/products/scribe-pen-noir.png'),
  ('var_sc_rs', 'prod_gdrive_scribe_rose', 'Petal Rose', '#E59E9E', 'Iridium Fine Nib', 'RS', 39, '/products/scribe-pen-rose.png'),
  ('var_sc_sky', 'prod_gdrive_scribe_sky', 'Sky Breeze', '#C0E6FF', 'Iridium Fine Nib', 'SKY', 41, '/products/scribe-pen-sky.png'),
  ('var_sc_tc', 'prod_gdrive_scribe_terracotta', 'Marigold Terracotta', '#C86446', 'Iridium Fine Nib', 'TC', 37, '/products/scribe-pen-terracotta.png'),
  ('var_care_balm', 'prod_gdrive_aftercare_balm', 'Natural Beeswax', '#FEF5EE', 'Atelier Care Tin', 'BALM', 60, '/products/the-caretaker-leather-balm.png'),
  ('var_pop_ch_alm_01', 'prod_gdrive_charm_alm_01', 'Atelier Finish', '#D4AF37', 'January · The Ember (Garnet Charm)', 'DEF', 45, '/products/charms/almanac-january-ember-garnet.png'),
  ('var_pop_ch_alm_02', 'prod_gdrive_charm_alm_02', 'Atelier Finish', '#D4AF37', 'February · The Dusk (Amethyst Charm)', 'DEF', 42, '/products/charms/almanac-february-dusk-amethyst.png'),
  ('var_pop_ch_alm_03', 'prod_gdrive_charm_alm_03', 'Atelier Finish', '#D4AF37', 'March · The Mist (Aquamarine Charm)', 'DEF', 38, '/products/charms/almanac-march-mist-aquamarine.png'),
  ('var_pop_ch_alm_04', 'prod_gdrive_charm_alm_04', 'Atelier Finish', '#D4AF37', 'April · The Dew (Crystal Charm)', 'DEF', 50, '/products/charms/almanac-april-dew-crystal.png'),
  ('var_pop_ch_alm_05', 'prod_gdrive_charm_alm_05', 'Atelier Finish', '#D4AF37', 'May · The Meadow (Emerald Charm)', 'DEF', 40, '/products/charms/almanac-may-meadow-emerald.png'),
  ('var_pop_ch_alm_06', 'prod_gdrive_charm_alm_06', 'Atelier Finish', '#D4AF37', 'June · The Wisteria (Alexandrite Charm)', 'DEF', 36, '/products/charms/almanac-june-wisteria-alexandrite.png')
ON CONFLICT (variant_id) DO NOTHING;

INSERT INTO public.product_variants (variant_id, product_id, color_name, color_hex, charm_name, sku_suffix, stock_quantity, image_url) VALUES
  ('var_pop_ch_alm_07', 'prod_gdrive_charm_alm_07', 'Atelier Finish', '#D4AF37', 'July · The Scarlet (Ruby Charm)', 'DEF', 44, '/products/charms/almanac-july-scarlet-ruby.png'),
  ('var_pop_ch_alm_08', 'prod_gdrive_charm_alm_08', 'Atelier Finish', '#D4AF37', 'August · The Fern (Peridot Charm)', 'DEF', 39, '/products/charms/almanac-august-fern-peridot.png'),
  ('var_pop_ch_alm_09', 'prod_gdrive_charm_alm_09', 'Atelier Finish', '#D4AF37', 'September · The Lagoon (Sapphire Charm)', 'DEF', 48, '/products/charms/almanac-september-lagoon-sapphire.png'),
  ('var_pop_ch_alm_10', 'prod_gdrive_charm_alm_10', 'Atelier Finish', '#D4AF37', 'October · The Peony (Tourmaline Charm)', 'DEF', 46, '/products/charms/almanac-october-peony-tourmaline.png'),
  ('var_pop_ch_alm_11', 'prod_gdrive_charm_alm_11', 'Atelier Finish', '#D4AF37', 'November · The Sun (Citrine Charm)', 'DEF', 35, '/products/charms/almanac-november-sun-citrine.png'),
  ('var_pop_ch_alm_12', 'prod_gdrive_charm_alm_12', 'Atelier Finish', '#D4AF37', 'December · The Glacier (Blue Topaz Charm)', 'DEF', 41, '/products/charms/almanac-december-glacier-blue-topaz.png'),
  ('var_pop_ch_sig_01', 'prod_gdrive_charm_sig_01', 'Atelier Finish', '#D4AF37', 'Ballet Slippers Charm (Silver)', 'DEF', 35, '/products/charms/signature-ballet-slippers-silver.png'),
  ('var_pop_ch_sig_02', 'prod_gdrive_charm_sig_02', 'Atelier Finish', '#D4AF37', 'Bow Charm (Silver)', 'DEF', 52, '/products/charms/signature-bow-silver.png'),
  ('var_pop_ch_sig_03', 'prod_gdrive_charm_sig_03', 'Atelier Finish', '#D4AF37', 'Cherub Charm (Silver)', 'DEF', 28, '/products/charms/signature-cherub-silver.png'),
  ('var_pop_ch_sig_04', 'prod_gdrive_charm_sig_04', 'Atelier Finish', '#D4AF37', 'Chocolate Bar Charm (Silver)', 'DEF', 33, '/products/charms/signature-chocolate-bar-silver.png'),
  ('var_pop_ch_sig_05', 'prod_gdrive_charm_sig_05', 'Atelier Finish', '#D4AF37', 'Croissant Charm (Silver)', 'DEF', 37, '/products/charms/signature-croissant-silver.png'),
  ('var_pop_ch_sig_06', 'prod_gdrive_charm_sig_06', 'Atelier Finish', '#D4AF37', 'Dumpling Charm (Gold)', 'DEF', 45, '/products/charms/signature-dumpling-gold.png'),
  ('var_pop_ch_sig_07', 'prod_gdrive_charm_sig_07', 'Atelier Finish', '#D4AF37', 'Evil Eye Charm (Gold)', 'DEF', 40, '/products/charms/signature-evil-eye-gold.png'),
  ('var_pop_ch_sig_08', 'prod_gdrive_charm_sig_08', 'Atelier Finish', '#D4AF37', 'Gummy Bear Charm (Silver)', 'DEF', 30, '/products/charms/signature-gummy-bear-silver.png'),
  ('var_pop_ch_sig_09', 'prod_gdrive_charm_sig_09', 'Atelier Finish', '#D4AF37', 'Music Note Charm (Silver)', 'DEF', 38, '/products/charms/signature-music-note-silver.png'),
  ('var_pop_ch_sig_10', 'prod_gdrive_charm_sig_10', 'Atelier Finish', '#D4AF37', 'Pearl Charm (Silver)', 'DEF', 48, '/products/charms/signature-pearl-silver.png'),
  ('var_pop_ch_sig_11', 'prod_gdrive_charm_sig_11', 'Atelier Finish', '#D4AF37', 'Ribbon Bow Charm (Gold)', 'DEF', 44, '/products/charms/signature-ribbon-bow-gold.png'),
  ('var_pop_ch_sig_12', 'prod_gdrive_charm_sig_12', 'Atelier Finish', '#D4AF37', 'Sprinkled Donut Charm (Silver)', 'DEF', 31, '/products/charms/signature-sprinkled-donut-silver.png'),
  ('var_pop_ch_sig_13', 'prod_gdrive_charm_sig_13', 'Atelier Finish', '#D4AF37', 'Strawberry Charm (Gold)', 'DEF', 43, '/products/charms/signature-strawberry-gold.png'),
  ('var_pop_ch_sig_14', 'prod_gdrive_charm_sig_14', 'Atelier Finish', '#D4AF37', 'Twinkling Star Charm (Silver)', 'DEF', 49, '/products/charms/signature-twinkling-star-silver.png'),
  ('var_pop_ch_tal_01', 'prod_gdrive_charm_tal_01', 'Atelier Finish', '#D4AF37', 'The Alabaster · Raw Stone Charm in White Quartz', 'DEF', 32, '/products/charms/talisman-the-alabaster-white-quartz.png'),
  ('var_pop_ch_tal_02', 'prod_gdrive_charm_tal_02', 'Atelier Finish', '#D4AF37', 'The Blossom · Keshi Baroque Pearl Charm in Pink', 'DEF', 26, '/products/charms/talisman-the-blossom-keshi-pearl-pink.png'),
  ('var_pop_ch_tal_03', 'prod_gdrive_charm_tal_03', 'Atelier Finish', '#D4AF37', 'The Blush · Raw Pillar Charm in Rose Quartz', 'DEF', 35, '/products/charms/talisman-the-blush-rose-quartz.png'),
  ('var_pop_ch_tal_04', 'prod_gdrive_charm_tal_04', 'Atelier Finish', '#D4AF37', 'The Cobalt · Tumbled Stone Charm in Sodalite', 'DEF', 34, '/products/charms/talisman-the-cobalt-sodalite.png'),
  ('var_pop_ch_tal_05', 'prod_gdrive_charm_tal_05', 'Atelier Finish', '#D4AF37', 'The Cushion · Cabochon Charm in Rose Quartz', 'DEF', 30, '/products/charms/talisman-the-cushion-rose-quartz.png'),
  ('var_pop_ch_tal_06', 'prod_gdrive_charm_tal_06', 'Atelier Finish', '#D4AF37', 'The Eclipse · Lustrous Pearl Charm in Tahitian Grey', 'DEF', 24, '/products/charms/talisman-the-eclipse-tahitian-grey.png'),
  ('var_pop_ch_tal_07', 'prod_gdrive_charm_tal_07', 'Atelier Finish', '#D4AF37', 'The Emberstone · Faceted Raw Charm in Smoky Quartz', 'DEF', 31, '/products/charms/talisman-the-emberstone-smoky-quartz.png'),
  ('var_pop_ch_tal_08', 'prod_gdrive_charm_tal_08', 'Atelier Finish', '#D4AF37', 'The Full Moon · Coin Pearl Charm in Mother-of-Pearl', 'DEF', 37, '/products/charms/talisman-the-full-moon-mother-of-pearl.png'),
  ('var_pop_ch_tal_09', 'prod_gdrive_charm_tal_09', 'Atelier Finish', '#D4AF37', 'The Gaze · Bezel Talismans Charm in Sky Blue', 'DEF', 29, '/products/charms/talisman-the-gaze-sky-blue.png'),
  ('var_pop_ch_tal_10', 'prod_gdrive_charm_tal_10', 'Atelier Finish', '#D4AF37', 'The Honey · Wire-Wrapped Oval Charm in Citrine', 'DEF', 33, '/products/charms/talisman-the-honey-citrine.png'),
  ('var_pop_ch_tal_11', 'prod_gdrive_charm_tal_11', 'Atelier Finish', '#D4AF37', 'The Lichen · Tumbled Stone Charm in Prehnite', 'DEF', 28, '/products/charms/talisman-the-lichen-prehnite.png'),
  ('var_pop_ch_tal_12', 'prod_gdrive_charm_tal_12', 'Atelier Finish', '#D4AF37', 'The Lilac · Tumbled Stone Charm in Amethyst', 'DEF', 36, '/products/charms/talisman-the-lilac-amethyst.png'),
  ('var_pop_ch_tal_13', 'prod_gdrive_charm_tal_13', 'Atelier Finish', '#D4AF37', 'The Moss · Raw Pillar Charm in Green Rutilated Quartz', 'DEF', 27, '/products/charms/talisman-the-moss-green-rutilated-quartz.png'),
  ('var_pop_ch_tal_14', 'prod_gdrive_charm_tal_14', 'Atelier Finish', '#D4AF37', 'The Orb · Polished Sphere Charm in Gold', 'DEF', 41, '/products/charms/talisman-the-orb-gold.png'),
  ('var_pop_ch_tal_15', 'prod_gdrive_charm_tal_15', 'Atelier Finish', '#D4AF37', 'The Ripple · Blue Lace Agate Charm', 'DEF', 33, '/products/charms/talisman-the-ripple-blue-lace-agate.png'),
  ('var_pop_ch_tal_16', 'prod_gdrive_charm_tal_16', 'Atelier Finish', '#D4AF37', 'The Tear · Baroque Pearl Charm in Ivory', 'DEF', 38, '/products/charms/talisman-the-tear-baroque-ivory.png')
ON CONFLICT (variant_id) DO NOTHING;

INSERT INTO public.vouchers (voucher_id, organization_id, code, type, discount_value, min_spend, max_discount_cap, usage_limit_total, usage_count, usage_limit_per_user, start_date, end_date, status, audience, assigned_customer_id) VALUES
  ('vouch_global_1', NULL, 'NEWBLOOM15', 'percentage', 15, 1000, 500, 1000, 142, 1, '2026-01-01T00:00:00Z', '2026-12-31T23:59:59Z', 'Active', 'new_customers', NULL),
  ('vouch_global_2', NULL, 'NEWFREESHIP', 'free_shipping', 120, 0, NULL, 2000, 310, 1, '2026-01-01T00:00:00Z', '2026-12-31T23:59:59Z', 'Active', 'all', NULL),
  ('vouch_pop_1', 2, 'WRITE10', 'percentage', 10, 600, 300, 500, 69, 2, '2026-04-01T00:00:00Z', '2026-10-31T23:59:59Z', 'Active', 'all', NULL),
  ('vouch_pop_2', 2, 'VIPBLOOM20', 'percentage', 20, 1500, 600, 100, 24, 1, '2026-05-01T00:00:00Z', '2026-11-30T23:59:59Z', 'Active', 'vip', NULL),
  ('vouch_pop_expired', 2, 'SPRINGBLOOM50', 'fixed', 150, 1200, NULL, 50, 50, 1, '2026-03-01T00:00:00Z', '2026-04-15T23:59:59Z', 'Expired', 'all', NULL)
ON CONFLICT (voucher_id) DO NOTHING;

INSERT INTO public.customers (customer_id, user_id, organization_id, email, full_name, phone, tier, points_balance, points_earned_this_month, total_spent, order_count, city, province, region, street_address, segment, bio, notes, created_at) VALUES
  ('cust_1', (SELECT id FROM auth.users WHERE lower(email) = 'bea.cruz@gmail.com' LIMIT 1), 2, 'bea.cruz@gmail.com', 'Bea Alonzo-Cruz', '+63 917 555 4321', 'VIP Bloom', 380, 60, 8450, 6, 'Makati City', 'Metro Manila', 'NCR', '', 'VIP', NULL, 'Prefers Rosy Croc journal and Botanical Leaf charms. Verified buyer.', '2026-04-02T11:20:00Z'),
  ('cust_2', NULL, 2, 'mika.reyes@yahoo.com', 'Mikaela Reyes', '+63 918 223 9988', 'Gold Petal', 290, 40, 6120, 4, 'Cebu City', 'Cebu', 'Region VII', '', 'VIP', NULL, NULL, '2026-04-10T14:00:00Z'),
  ('cust_3', NULL, 2, 'nadine.lustre@gmail.com', 'Nadine Lustre', '+63 919 112 3344', 'Gold Petal', 210, 20, 5890, 4, 'Quezon City', 'Metro Manila', 'NCR', '', 'VIP', NULL, NULL, '2026-04-14T09:15:00Z'),
  ('cust_4', NULL, 2, 'clarisse.ong@outlook.ph', 'Clarisse Ong', '+63 920 445 6677', 'Silver Petal', 140, 20, 4250, 3, 'Pasig City', 'Metro Manila', 'NCR', '', 'Returning', NULL, NULL, '2026-04-20T16:40:00Z'),
  ('cust_5', NULL, 2, 'joanna.dizon@gmail.com', 'Joanna Dizon', '+63 921 556 7788', 'Silver Petal', 110, 20, 3990, 3, 'Davao City', 'Davao del Sur', 'Region XI', '', 'Returning', NULL, NULL, '2026-04-28T10:10:00Z'),
  ('cust_6', NULL, 2, 'angela.torres@gmail.com', 'Angela Torres', '+63 922 667 8899', 'Silver Petal', 90, 30, 3680, 3, 'Taguig City', 'Metro Manila', 'NCR', '', 'Returning', NULL, NULL, '2026-05-02T13:25:00Z'),
  ('cust_7', NULL, 2, 'bianca.manalo@gmail.com', 'Bianca Manalo', '+63 923 778 9900', 'Silver Petal', 80, 0, 3410, 3, 'Mandaluyong City', 'Metro Manila', 'NCR', '', 'Returning', NULL, NULL, '2026-05-08T15:00:00Z'),
  ('cust_8', NULL, 2, 'patricia.lim@yahoo.com', 'Patricia Lim', '+63 924 889 0011', 'Silver Petal', 120, 40, 3200, 3, 'Iloilo City', 'Iloilo', 'Region VI', '', 'Returning', NULL, NULL, '2026-05-15T11:45:00Z'),
  ('cust_9', NULL, 2, 'kristine.hermosa@gmail.com', 'Kristine Hermosa', '+63 925 990 1122', 'Silver Petal', 70, 10, 2980, 2, 'Baguio City', 'Benguet', 'CAR', '', 'Returning', NULL, NULL, '2026-05-22T08:30:00Z'),
  ('cust_10', NULL, 2, 'stephanie.tan@gmail.com', 'Stephanie Tan', '+63 926 001 2233', 'Silver Petal', 80, 20, 2850, 2, 'Manila City', 'Metro Manila', 'NCR', '', 'Returning', NULL, NULL, '2026-05-29T17:15:00Z'),
  ('cust_11', NULL, 2, 'denise.laurel@gmail.com', 'Denise Laurel', '+63 927 112 3344', 'Bronze Petal', 60, 20, 2640, 2, 'San Juan City', 'Metro Manila', 'NCR', '', 'Returning', NULL, NULL, '2026-06-05T12:00:00Z'),
  ('cust_12', NULL, 2, 'charlene.gonzales@gmail.com', 'Charlene Gonzales', '+63 928 223 4455', 'Bronze Petal', 50, 10, 2510, 2, 'Bacolod City', 'Negros Occidental', 'Region VI', '', 'Returning', NULL, NULL, '2026-06-12T14:40:00Z'),
  ('cust_13', NULL, 2, 'regine.velasquez@gmail.com', 'Regine Velasquez', '+63 929 334 5566', 'Bronze Petal', 40, 0, 2390, 2, 'Antipolo City', 'Rizal', 'Region IV-A', '', 'Returning', NULL, NULL, '2026-06-20T10:10:00Z'),
  ('cust_14', NULL, 2, 'sarah.geronimo@gmail.com', 'Sarah Geronimo', '+63 930 445 6677', 'Bronze Petal', 40, 20, 2280, 2, 'Quezon City', 'Metro Manila', 'NCR', '', 'Returning', NULL, NULL, '2026-06-28T09:20:00Z'),
  ('cust_15', NULL, 2, 'lea.salonga@gmail.com', 'Lea Salonga', '+63 931 556 7788', 'Bronze Petal', 30, 0, 2190, 2, 'Muntinlupa City', 'Metro Manila', 'NCR', '', 'Returning', NULL, NULL, '2026-07-06T15:30:00Z'),
  ('cust_16', NULL, 2, 'judy.ann.santos@gmail.com', 'Judy Ann Santos', '+63 932 667 8899', 'Bronze Petal', 30, 10, 2050, 2, 'Parañaque City', 'Metro Manila', 'NCR', '', 'Returning', NULL, NULL, '2026-07-15T11:00:00Z'),
  ('cust_17', NULL, 2, 'marion.aunor@gmail.com', 'Marion Aunor', '+63 933 778 9900', 'Bronze Petal', 20, 10, 1890, 1, 'Cagayan de Oro', 'Misamis Oriental', 'Region X', '', 'New', NULL, NULL, '2026-07-24T16:15:00Z'),
  ('cust_18', NULL, 2, 'yeng.constantino@gmail.com', 'Yeng Constantino', '+63 934 889 0011', 'Bronze Petal', 20, 10, 1750, 1, 'Marikina City', 'Metro Manila', 'NCR', '', 'New', NULL, NULL, '2026-08-04T13:45:00Z'),
  ('cust_19', NULL, 2, 'karylle.tatlonghari@gmail.com', 'Ana Karylle Tatlonghari', '+63 935 990 1122', 'Bronze Petal', 20, 10, 1590, 1, 'San Fernando City', 'Pampanga', 'Region III', '', 'New', NULL, NULL, '2026-08-16T10:00:00Z'),
  ('cust_20', NULL, 2, 'catriona.gray@gmail.com', 'Catriona Gray', '+63 936 001 2233', 'Bronze Petal', 20, 20, 1480, 1, 'Albay', 'Legazpi City', 'Region V', '', 'New', NULL, NULL, '2026-08-25T14:20:00Z'),
  ('cust_21', NULL, 2, 'pia.wurtzbach@gmail.com', 'Pia Wurtzbach', '+63 937 112 3344', 'Bronze Petal', 20, 20, 1390, 1, 'Cagayan de Oro', 'Misamis Oriental', 'Region X', '', 'New', NULL, NULL, '2026-09-03T11:10:00Z'),
  ('cust_22', NULL, 2, 'kylie.verzosa@gmail.com', 'Kylie Verzosa', '+63 938 223 4455', 'Bronze Petal', 10, 10, 1190, 1, 'Baguio City', 'Benguet', 'CAR', '', 'New', NULL, NULL, '2026-09-12T16:00:00Z')
ON CONFLICT (customer_id) DO NOTHING;

INSERT INTO public.orders (order_id, organization_id, order_number, receipt_number, user_id, customer_id, customer_name, customer_email, customer_phone, shipping_address, subtotal, discount_amount, voucher_code, shipping_fee, total_amount, status, payment_method, payment_status, gcash_screenshot_url, points_earned, points_redeemed, courier_name, tracking_number, created_at) VALUES
  ('ord_8901', 2, 'ORD-2026-8901', 'RCPT-STG-2026-8901', (SELECT id FROM auth.users WHERE lower(email) = 'bea.cruz@gmail.com' LIMIT 1), 'cust_1', 'Bea Alonzo-Cruz', 'bea.cruz@gmail.com', '+63 917 555 4321', '{"line1":"Unit 100, Tower 1, Jasmine Residences","city":"Makati City","province":"Metro Manila","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 899, 100, 'WRITE10', 120, 1019, 'Delivered', 'GCash', 'Verified', '/brand/brand-sheet.jpg', 20, 0, 'J&T Express Philippines', 'JT-PH-99218900', '2026-04-01T10:00:00Z'),
  ('ord_8902', 2, 'ORD-2026-8902', 'RCPT-STG-2026-8902', NULL, 'cust_2', 'Mikaela Reyes', 'mika.reyes@yahoo.com', '+63 918 223 9988', '{"line1":"Unit 101, Tower 2, Jasmine Residences","city":"Cebu City","province":"Cebu","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1009, 0, NULL, 120, 1129, 'Delivered', 'GCash', 'Verified', '/brand/brand-sheet.jpg', 20, 0, 'J&T Express Philippines', 'JT-PH-99218901', '2026-04-02T11:07:00Z'),
  ('ord_8903', 2, 'ORD-2026-8903', 'RCPT-STG-2026-8903', NULL, 'cust_3', 'Nadine Lustre', 'nadine.lustre@gmail.com', '+63 919 112 3344', '{"line1":"Unit 102, Tower 3, Jasmine Residences","city":"Quezon City","province":"Metro Manila","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1119, 0, NULL, 120, 1239, 'Delivered', 'GCash', 'Verified', '/brand/brand-sheet.jpg', 20, 0, 'J&T Express Philippines', 'JT-PH-99218902', '2026-04-03T12:14:00Z'),
  ('ord_8904', 2, 'ORD-2026-8904', 'RCPT-STG-2026-8904', NULL, 'cust_4', 'Clarisse Ong', 'clarisse.ong@outlook.ph', '+63 920 445 6677', '{"line1":"Unit 103, Tower 1, Jasmine Residences","city":"Pasig City","province":"Metro Manila","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1229, 0, NULL, 120, 1349, 'Delivered', 'GCash', 'Verified', '/brand/brand-sheet.jpg', 30, 0, 'J&T Express Philippines', 'JT-PH-99218903', '2026-04-04T13:21:00Z'),
  ('ord_8905', 2, 'ORD-2026-8905', 'RCPT-STG-2026-8905', NULL, 'cust_5', 'Joanna Dizon', 'joanna.dizon@gmail.com', '+63 921 556 7788', '{"line1":"Unit 104, Tower 2, Jasmine Residences","city":"Davao City","province":"Davao del Sur","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1339, 0, NULL, 120, 1459, 'Delivered', 'GCash', 'Verified', '/brand/brand-sheet.jpg', 30, 0, 'J&T Express Philippines', 'JT-PH-99218904', '2026-04-05T14:28:00Z'),
  ('ord_8906', 2, 'ORD-2026-8906', 'RCPT-STG-2026-8906', NULL, 'cust_6', 'Angela Torres', 'angela.torres@gmail.com', '+63 922 667 8899', '{"line1":"Unit 105, Tower 3, Jasmine Residences","city":"Taguig City","province":"Metro Manila","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 899, 0, NULL, 120, 1019, 'Delivered', 'GCash', 'Verified', '/brand/brand-sheet.jpg', 20, 0, 'J&T Express Philippines', 'JT-PH-99218905', '2026-04-06T15:35:00Z'),
  ('ord_8907', 2, 'ORD-2026-8907', 'RCPT-STG-2026-8907', NULL, 'cust_7', 'Bianca Manalo', 'bianca.manalo@gmail.com', '+63 923 778 9900', '{"line1":"Unit 106, Tower 1, Jasmine Residences","city":"Mandaluyong City","province":"Metro Manila","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1009, 0, NULL, 120, 1129, 'Delivered', 'GCash', 'Verified', '/brand/brand-sheet.jpg', 20, 0, 'J&T Express Philippines', 'JT-PH-99218906', '2026-04-07T16:42:00Z'),
  ('ord_8908', 2, 'ORD-2026-8908', 'RCPT-STG-2026-8908', NULL, 'cust_8', 'Patricia Lim', 'patricia.lim@yahoo.com', '+63 924 889 0011', '{"line1":"Unit 107, Tower 2, Jasmine Residences","city":"Iloilo City","province":"Iloilo","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1119, 100, 'WRITE10', 120, 1239, 'Delivered', 'GCash', 'Verified', '/brand/brand-sheet.jpg', 20, 0, 'J&T Express Philippines', 'JT-PH-99218907', '2026-04-08T17:49:00Z'),
  ('ord_8909', 2, 'ORD-2026-8909', 'RCPT-STG-2026-8909', NULL, 'cust_9', 'Kristine Hermosa', 'kristine.hermosa@gmail.com', '+63 925 990 1122', '{"line1":"Unit 108, Tower 3, Jasmine Residences","city":"Baguio City","province":"Benguet","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1229, 0, NULL, 120, 1349, 'Delivered', 'GCash', 'Verified', '/brand/brand-sheet.jpg', 30, 0, 'J&T Express Philippines', 'JT-PH-99218908', '2026-04-09T10:56:00Z'),
  ('ord_8910', 2, 'ORD-2026-8910', 'RCPT-STG-2026-8910', NULL, 'cust_10', 'Stephanie Tan', 'stephanie.tan@gmail.com', '+63 926 001 2233', '{"line1":"Unit 109, Tower 1, Jasmine Residences","city":"Manila City","province":"Metro Manila","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1339, 0, NULL, 120, 1459, 'Delivered', 'GCash', 'Verified', '/brand/brand-sheet.jpg', 30, 0, 'J&T Express Philippines', 'JT-PH-99218909', '2026-04-10T11:03:00Z'),
  ('ord_8911', 2, 'ORD-2026-8911', 'RCPT-STG-2026-8911', NULL, 'cust_11', 'Denise Laurel', 'denise.laurel@gmail.com', '+63 927 112 3344', '{"line1":"Unit 110, Tower 2, Jasmine Residences","city":"San Juan City","province":"Metro Manila","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 899, 0, NULL, 120, 1019, 'Delivered', 'GCash', 'Verified', '/brand/brand-sheet.jpg', 20, 0, 'J&T Express Philippines', 'JT-PH-99218910', '2026-04-11T12:10:00Z'),
  ('ord_8912', 2, 'ORD-2026-8912', 'RCPT-STG-2026-8912', NULL, 'cust_12', 'Charlene Gonzales', 'charlene.gonzales@gmail.com', '+63 928 223 4455', '{"line1":"Unit 111, Tower 3, Jasmine Residences","city":"Bacolod City","province":"Negros Occidental","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1009, 0, NULL, 120, 1129, 'Delivered', 'GCash', 'Verified', '/brand/brand-sheet.jpg', 20, 0, 'J&T Express Philippines', 'JT-PH-99218911', '2026-05-12T13:17:00Z'),
  ('ord_8913', 2, 'ORD-2026-8913', 'RCPT-STG-2026-8913', NULL, 'cust_13', 'Regine Velasquez', 'regine.velasquez@gmail.com', '+63 929 334 5566', '{"line1":"Unit 112, Tower 1, Jasmine Residences","city":"Antipolo City","province":"Rizal","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1119, 0, NULL, 120, 1239, 'Delivered', 'GCash', 'Verified', '/brand/brand-sheet.jpg', 20, 0, 'J&T Express Philippines', 'JT-PH-99218912', '2026-05-13T14:24:00Z'),
  ('ord_8914', 2, 'ORD-2026-8914', 'RCPT-STG-2026-8914', NULL, 'cust_14', 'Sarah Geronimo', 'sarah.geronimo@gmail.com', '+63 930 445 6677', '{"line1":"Unit 113, Tower 2, Jasmine Residences","city":"Quezon City","province":"Metro Manila","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1229, 0, NULL, 120, 1349, 'Delivered', 'GCash', 'Verified', '/brand/brand-sheet.jpg', 30, 0, 'J&T Express Philippines', 'JT-PH-99218913', '2026-05-14T15:31:00Z'),
  ('ord_8915', 2, 'ORD-2026-8915', 'RCPT-STG-2026-8915', NULL, 'cust_15', 'Lea Salonga', 'lea.salonga@gmail.com', '+63 931 556 7788', '{"line1":"Unit 114, Tower 3, Jasmine Residences","city":"Muntinlupa City","province":"Metro Manila","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1339, 100, 'WRITE10', 120, 1459, 'Delivered', 'GCash', 'Verified', '/brand/brand-sheet.jpg', 30, 0, 'J&T Express Philippines', 'JT-PH-99218914', '2026-05-15T16:38:00Z'),
  ('ord_8916', 2, 'ORD-2026-8916', 'RCPT-STG-2026-8916', NULL, 'cust_16', 'Judy Ann Santos', 'judy.ann.santos@gmail.com', '+63 932 667 8899', '{"line1":"Unit 115, Tower 1, Jasmine Residences","city":"Parañaque City","province":"Metro Manila","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 899, 0, NULL, 120, 1019, 'Delivered', 'GCash', 'Verified', '/brand/brand-sheet.jpg', 20, 0, 'J&T Express Philippines', 'JT-PH-99218915', '2026-05-16T17:45:00Z'),
  ('ord_8917', 2, 'ORD-2026-8917', 'RCPT-STG-2026-8917', NULL, 'cust_17', 'Marion Aunor', 'marion.aunor@gmail.com', '+63 933 778 9900', '{"line1":"Unit 116, Tower 2, Jasmine Residences","city":"Cagayan de Oro","province":"Misamis Oriental","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1009, 0, NULL, 120, 1129, 'Delivered', 'GCash', 'Verified', '/brand/brand-sheet.jpg', 20, 0, 'J&T Express Philippines', 'JT-PH-99218916', '2026-05-17T10:52:00Z'),
  ('ord_8918', 2, 'ORD-2026-8918', 'RCPT-STG-2026-8918', NULL, 'cust_18', 'Yeng Constantino', 'yeng.constantino@gmail.com', '+63 934 889 0011', '{"line1":"Unit 117, Tower 3, Jasmine Residences","city":"Marikina City","province":"Metro Manila","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1119, 0, NULL, 120, 1239, 'Delivered', 'GCash', 'Verified', '/brand/brand-sheet.jpg', 20, 0, 'J&T Express Philippines', 'JT-PH-99218917', '2026-05-18T11:59:00Z'),
  ('ord_8919', 2, 'ORD-2026-8919', 'RCPT-STG-2026-8919', NULL, 'cust_19', 'Ana Karylle Tatlonghari', 'karylle.tatlonghari@gmail.com', '+63 935 990 1122', '{"line1":"Unit 118, Tower 1, Jasmine Residences","city":"San Fernando City","province":"Pampanga","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1229, 0, NULL, 120, 1349, 'Delivered', 'GCash', 'Verified', '/brand/brand-sheet.jpg', 30, 0, 'J&T Express Philippines', 'JT-PH-99218918', '2026-05-19T12:06:00Z'),
  ('ord_8920', 2, 'ORD-2026-8920', 'RCPT-STG-2026-8920', NULL, 'cust_20', 'Catriona Gray', 'catriona.gray@gmail.com', '+63 936 001 2233', '{"line1":"Unit 119, Tower 2, Jasmine Residences","city":"Albay","province":"Legazpi City","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1339, 0, NULL, 120, 1459, 'Delivered', 'GCash', 'Verified', '/brand/brand-sheet.jpg', 30, 0, 'J&T Express Philippines', 'JT-PH-99218919', '2026-05-20T13:13:00Z'),
  ('ord_8921', 2, 'ORD-2026-8921', 'RCPT-STG-2026-8921', NULL, 'cust_21', 'Pia Wurtzbach', 'pia.wurtzbach@gmail.com', '+63 937 112 3344', '{"line1":"Unit 120, Tower 3, Jasmine Residences","city":"Cagayan de Oro","province":"Misamis Oriental","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 899, 0, NULL, 120, 1019, 'Delivered', 'GCash', 'Verified', '/brand/brand-sheet.jpg', 20, 0, 'J&T Express Philippines', 'JT-PH-99218920', '2026-05-21T14:20:00Z'),
  ('ord_8922', 2, 'ORD-2026-8922', 'RCPT-STG-2026-8922', NULL, 'cust_22', 'Kylie Verzosa', 'kylie.verzosa@gmail.com', '+63 938 223 4455', '{"line1":"Unit 121, Tower 1, Jasmine Residences","city":"Baguio City","province":"Benguet","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1009, 100, 'WRITE10', 120, 1129, 'Delivered', 'GCash', 'Verified', '/brand/brand-sheet.jpg', 20, 0, 'J&T Express Philippines', 'JT-PH-99218921', '2026-05-22T15:27:00Z'),
  ('ord_8923', 2, 'ORD-2026-8923', 'RCPT-STG-2026-8923', (SELECT id FROM auth.users WHERE lower(email) = 'bea.cruz@gmail.com' LIMIT 1), 'cust_1', 'Bea Alonzo-Cruz', 'bea.cruz@gmail.com', '+63 917 555 4321', '{"line1":"Unit 122, Tower 2, Jasmine Residences","city":"Makati City","province":"Metro Manila","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1119, 0, NULL, 120, 1239, 'Delivered', 'GCash', 'Verified', '/brand/brand-sheet.jpg', 20, 0, 'J&T Express Philippines', 'JT-PH-99218922', '2026-05-23T16:34:00Z'),
  ('ord_8924', 2, 'ORD-2026-8924', 'RCPT-STG-2026-8924', NULL, 'cust_2', 'Mikaela Reyes', 'mika.reyes@yahoo.com', '+63 918 223 9988', '{"line1":"Unit 123, Tower 3, Jasmine Residences","city":"Cebu City","province":"Cebu","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1229, 0, NULL, 120, 1349, 'Delivered', 'GCash', 'Verified', '/brand/brand-sheet.jpg', 30, 0, 'J&T Express Philippines', 'JT-PH-99218923', '2026-05-24T17:41:00Z'),
  ('ord_8925', 2, 'ORD-2026-8925', 'RCPT-STG-2026-8925', NULL, 'cust_3', 'Nadine Lustre', 'nadine.lustre@gmail.com', '+63 919 112 3344', '{"line1":"Unit 124, Tower 1, Jasmine Residences","city":"Quezon City","province":"Metro Manila","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1339, 0, NULL, 120, 1459, 'Delivered', 'Cash on Delivery', 'Verified', NULL, 30, 0, 'J&T Express Philippines', 'JT-PH-99218924', '2026-05-25T10:48:00Z'),
  ('ord_8926', 2, 'ORD-2026-8926', 'RCPT-STG-2026-8926', NULL, 'cust_4', 'Clarisse Ong', 'clarisse.ong@outlook.ph', '+63 920 445 6677', '{"line1":"Unit 125, Tower 2, Jasmine Residences","city":"Pasig City","province":"Metro Manila","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 899, 0, NULL, 120, 1019, 'Delivered', 'Cash on Delivery', 'Verified', NULL, 20, 0, 'J&T Express Philippines', 'JT-PH-99218925', '2026-06-26T11:55:00Z'),
  ('ord_8927', 2, 'ORD-2026-8927', 'RCPT-STG-2026-8927', NULL, 'cust_5', 'Joanna Dizon', 'joanna.dizon@gmail.com', '+63 921 556 7788', '{"line1":"Unit 126, Tower 3, Jasmine Residences","city":"Davao City","province":"Davao del Sur","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1009, 0, NULL, 120, 1129, 'Delivered', 'Cash on Delivery', 'Verified', NULL, 20, 0, 'J&T Express Philippines', 'JT-PH-99218926', '2026-06-27T12:02:00Z'),
  ('ord_8928', 2, 'ORD-2026-8928', 'RCPT-STG-2026-8928', NULL, 'cust_6', 'Angela Torres', 'angela.torres@gmail.com', '+63 922 667 8899', '{"line1":"Unit 127, Tower 1, Jasmine Residences","city":"Taguig City","province":"Metro Manila","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1119, 0, NULL, 120, 1239, 'Delivered', 'Cash on Delivery', 'Verified', NULL, 20, 0, 'J&T Express Philippines', 'JT-PH-99218927', '2026-06-28T13:09:00Z'),
  ('ord_8929', 2, 'ORD-2026-8929', 'RCPT-STG-2026-8929', NULL, 'cust_7', 'Bianca Manalo', 'bianca.manalo@gmail.com', '+63 923 778 9900', '{"line1":"Unit 128, Tower 2, Jasmine Residences","city":"Mandaluyong City","province":"Metro Manila","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1229, 100, 'WRITE10', 120, 1349, 'Delivered', 'Cash on Delivery', 'Verified', NULL, 30, 0, 'J&T Express Philippines', 'JT-PH-99218928', '2026-06-01T14:16:00Z'),
  ('ord_8930', 2, 'ORD-2026-8930', 'RCPT-STG-2026-8930', NULL, 'cust_8', 'Patricia Lim', 'patricia.lim@yahoo.com', '+63 924 889 0011', '{"line1":"Unit 129, Tower 3, Jasmine Residences","city":"Iloilo City","province":"Iloilo","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1339, 0, NULL, 120, 1459, 'Delivered', 'Cash on Delivery', 'Verified', NULL, 30, 0, 'J&T Express Philippines', 'JT-PH-99218929', '2026-06-02T15:23:00Z'),
  ('ord_8931', 2, 'ORD-2026-8931', 'RCPT-STG-2026-8931', NULL, 'cust_9', 'Kristine Hermosa', 'kristine.hermosa@gmail.com', '+63 925 990 1122', '{"line1":"Unit 130, Tower 1, Jasmine Residences","city":"Baguio City","province":"Benguet","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 899, 0, NULL, 120, 1019, 'Delivered', 'Cash on Delivery', 'Verified', NULL, 20, 0, 'J&T Express Philippines', 'JT-PH-99218930', '2026-06-03T16:30:00Z'),
  ('ord_8932', 2, 'ORD-2026-8932', 'RCPT-STG-2026-8932', NULL, 'cust_10', 'Stephanie Tan', 'stephanie.tan@gmail.com', '+63 926 001 2233', '{"line1":"Unit 131, Tower 2, Jasmine Residences","city":"Manila City","province":"Metro Manila","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1009, 0, NULL, 120, 1129, 'Delivered', 'Cash on Delivery', 'Verified', NULL, 20, 0, 'J&T Express Philippines', 'JT-PH-99218931', '2026-06-04T17:37:00Z'),
  ('ord_8933', 2, 'ORD-2026-8933', 'RCPT-STG-2026-8933', NULL, 'cust_11', 'Denise Laurel', 'denise.laurel@gmail.com', '+63 927 112 3344', '{"line1":"Unit 132, Tower 3, Jasmine Residences","city":"San Juan City","province":"Metro Manila","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1119, 0, NULL, 120, 1239, 'Delivered', 'Cash on Delivery', 'Verified', NULL, 20, 0, 'J&T Express Philippines', 'JT-PH-99218932', '2026-06-05T10:44:00Z'),
  ('ord_8934', 2, 'ORD-2026-8934', 'RCPT-STG-2026-8934', NULL, 'cust_12', 'Charlene Gonzales', 'charlene.gonzales@gmail.com', '+63 928 223 4455', '{"line1":"Unit 133, Tower 1, Jasmine Residences","city":"Bacolod City","province":"Negros Occidental","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1229, 0, NULL, 120, 1349, 'Delivered', 'Cash on Delivery', 'Verified', NULL, 30, 0, 'J&T Express Philippines', 'JT-PH-99218933', '2026-06-06T11:51:00Z'),
  ('ord_8935', 2, 'ORD-2026-8935', 'RCPT-STG-2026-8935', NULL, 'cust_13', 'Regine Velasquez', 'regine.velasquez@gmail.com', '+63 929 334 5566', '{"line1":"Unit 134, Tower 2, Jasmine Residences","city":"Antipolo City","province":"Rizal","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1339, 0, NULL, 120, 1459, 'Delivered', 'Cash on Delivery', 'Verified', NULL, 30, 0, 'J&T Express Philippines', 'JT-PH-99218934', '2026-06-07T12:58:00Z'),
  ('ord_8936', 2, 'ORD-2026-8936', 'RCPT-STG-2026-8936', NULL, 'cust_14', 'Sarah Geronimo', 'sarah.geronimo@gmail.com', '+63 930 445 6677', '{"line1":"Unit 135, Tower 3, Jasmine Residences","city":"Quezon City","province":"Metro Manila","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 899, 100, 'WRITE10', 120, 1019, 'Delivered', 'Cash on Delivery', 'Verified', NULL, 20, 0, 'J&T Express Philippines', 'JT-PH-99218935', '2026-06-08T13:05:00Z'),
  ('ord_8937', 2, 'ORD-2026-8937', 'RCPT-STG-2026-8937', NULL, 'cust_15', 'Lea Salonga', 'lea.salonga@gmail.com', '+63 931 556 7788', '{"line1":"Unit 136, Tower 1, Jasmine Residences","city":"Muntinlupa City","province":"Metro Manila","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1009, 0, NULL, 120, 1129, 'Delivered', 'Cash on Delivery', 'Verified', NULL, 20, 0, 'J&T Express Philippines', 'JT-PH-99218936', '2026-06-09T14:12:00Z'),
  ('ord_8938', 2, 'ORD-2026-8938', 'RCPT-STG-2026-8938', NULL, 'cust_16', 'Judy Ann Santos', 'judy.ann.santos@gmail.com', '+63 932 667 8899', '{"line1":"Unit 137, Tower 2, Jasmine Residences","city":"Parañaque City","province":"Metro Manila","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1119, 0, NULL, 120, 1239, 'Delivered', 'Cash on Delivery', 'Verified', NULL, 20, 0, 'J&T Express Philippines', 'JT-PH-99218937', '2026-07-10T15:19:00Z'),
  ('ord_8939', 2, 'ORD-2026-8939', 'RCPT-STG-2026-8939', NULL, 'cust_17', 'Marion Aunor', 'marion.aunor@gmail.com', '+63 933 778 9900', '{"line1":"Unit 138, Tower 3, Jasmine Residences","city":"Cagayan de Oro","province":"Misamis Oriental","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1229, 0, NULL, 120, 1349, 'Delivered', 'Cash on Delivery', 'Verified', NULL, 30, 0, 'J&T Express Philippines', 'JT-PH-99218938', '2026-07-11T16:26:00Z'),
  ('ord_8940', 2, 'ORD-2026-8940', 'RCPT-STG-2026-8940', NULL, 'cust_18', 'Yeng Constantino', 'yeng.constantino@gmail.com', '+63 934 889 0011', '{"line1":"Unit 139, Tower 1, Jasmine Residences","city":"Marikina City","province":"Metro Manila","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1339, 0, NULL, 120, 1459, 'Delivered', 'Cash on Delivery', 'Verified', NULL, 30, 0, 'J&T Express Philippines', 'JT-PH-99218939', '2026-07-12T17:33:00Z')
ON CONFLICT (order_id) DO NOTHING;

INSERT INTO public.orders (order_id, organization_id, order_number, receipt_number, user_id, customer_id, customer_name, customer_email, customer_phone, shipping_address, subtotal, discount_amount, voucher_code, shipping_fee, total_amount, status, payment_method, payment_status, gcash_screenshot_url, points_earned, points_redeemed, courier_name, tracking_number, created_at) VALUES
  ('ord_8941', 2, 'ORD-2026-8941', 'RCPT-STG-2026-8941', NULL, 'cust_19', 'Ana Karylle Tatlonghari', 'karylle.tatlonghari@gmail.com', '+63 935 990 1122', '{"line1":"Unit 140, Tower 2, Jasmine Residences","city":"San Fernando City","province":"Pampanga","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 899, 0, NULL, 120, 1019, 'Delivered', 'Cash on Delivery', 'Verified', NULL, 20, 0, 'J&T Express Philippines', 'JT-PH-99218940', '2026-07-13T10:40:00Z'),
  ('ord_8942', 2, 'ORD-2026-8942', 'RCPT-STG-2026-8942', NULL, 'cust_20', 'Catriona Gray', 'catriona.gray@gmail.com', '+63 936 001 2233', '{"line1":"Unit 141, Tower 3, Jasmine Residences","city":"Albay","province":"Legazpi City","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1009, 0, NULL, 120, 1129, 'Delivered', 'Cash on Delivery', 'Verified', NULL, 20, 0, 'J&T Express Philippines', 'JT-PH-99218941', '2026-07-14T11:47:00Z'),
  ('ord_8943', 2, 'ORD-2026-8943', 'RCPT-STG-2026-8943', NULL, 'cust_21', 'Pia Wurtzbach', 'pia.wurtzbach@gmail.com', '+63 937 112 3344', '{"line1":"Unit 142, Tower 1, Jasmine Residences","city":"Cagayan de Oro","province":"Misamis Oriental","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1119, 100, 'WRITE10', 120, 1239, 'Return requested', 'Cash on Delivery', 'Verified', NULL, 20, 0, 'J&T Express Philippines', 'JT-PH-99218942', '2026-07-15T12:54:00Z'),
  ('ord_8944', 2, 'ORD-2026-8944', 'RCPT-STG-2026-8944', NULL, 'cust_22', 'Kylie Verzosa', 'kylie.verzosa@gmail.com', '+63 938 223 4455', '{"line1":"Unit 143, Tower 2, Jasmine Residences","city":"Baguio City","province":"Benguet","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1229, 0, NULL, 120, 1349, 'Delivered', 'Cash on Delivery', 'Verified', NULL, 30, 0, 'J&T Express Philippines', 'JT-PH-99218943', '2026-07-16T13:01:00Z'),
  ('ord_8945', 2, 'ORD-2026-8945', 'RCPT-STG-2026-8945', (SELECT id FROM auth.users WHERE lower(email) = 'bea.cruz@gmail.com' LIMIT 1), 'cust_1', 'Bea Alonzo-Cruz', 'bea.cruz@gmail.com', '+63 917 555 4321', '{"line1":"Unit 144, Tower 3, Jasmine Residences","city":"Makati City","province":"Metro Manila","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1339, 0, NULL, 120, 1459, 'Delivered', 'Cash on Delivery', 'Verified', NULL, 30, 0, 'J&T Express Philippines', 'JT-PH-99218944', '2026-07-17T14:08:00Z'),
  ('ord_8946', 2, 'ORD-2026-8946', 'RCPT-STG-2026-8946', NULL, 'cust_2', 'Mikaela Reyes', 'mika.reyes@yahoo.com', '+63 918 223 9988', '{"line1":"Unit 145, Tower 1, Jasmine Residences","city":"Cebu City","province":"Cebu","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 899, 0, NULL, 120, 1019, 'Delivered', 'Cash on Delivery', 'Verified', NULL, 20, 0, 'J&T Express Philippines', 'JT-PH-99218945', '2026-07-18T15:15:00Z'),
  ('ord_8947', 2, 'ORD-2026-8947', 'RCPT-STG-2026-8947', NULL, 'cust_3', 'Nadine Lustre', 'nadine.lustre@gmail.com', '+63 919 112 3344', '{"line1":"Unit 146, Tower 2, Jasmine Residences","city":"Quezon City","province":"Metro Manila","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1009, 0, NULL, 120, 1129, 'Delivered', 'Cash on Delivery', 'Verified', NULL, 20, 0, 'J&T Express Philippines', 'JT-PH-99218946', '2026-07-19T16:22:00Z'),
  ('ord_8948', 2, 'ORD-2026-8948', 'RCPT-STG-2026-8948', NULL, 'cust_4', 'Clarisse Ong', 'clarisse.ong@outlook.ph', '+63 920 445 6677', '{"line1":"Unit 147, Tower 3, Jasmine Residences","city":"Pasig City","province":"Metro Manila","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1119, 0, NULL, 120, 1239, 'Delivered', 'Card / Bank', 'Verified', NULL, 20, 0, 'J&T Express Philippines', 'JT-PH-99218947', '2026-07-20T17:29:00Z'),
  ('ord_8949', 2, 'ORD-2026-8949', 'RCPT-STG-2026-8949', NULL, 'cust_5', 'Joanna Dizon', 'joanna.dizon@gmail.com', '+63 921 556 7788', '{"line1":"Unit 148, Tower 1, Jasmine Residences","city":"Davao City","province":"Davao del Sur","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1229, 0, NULL, 120, 1349, 'Delivered', 'Card / Bank', 'Verified', NULL, 30, 0, 'J&T Express Philippines', 'JT-PH-99218948', '2026-08-21T10:36:00Z'),
  ('ord_8950', 2, 'ORD-2026-8950', 'RCPT-STG-2026-8950', NULL, 'cust_6', 'Angela Torres', 'angela.torres@gmail.com', '+63 922 667 8899', '{"line1":"Unit 149, Tower 2, Jasmine Residences","city":"Taguig City","province":"Metro Manila","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1339, 100, 'WRITE10', 120, 1459, 'Delivered', 'Card / Bank', 'Verified', NULL, 30, 0, 'J&T Express Philippines', 'JT-PH-99218949', '2026-08-22T11:43:00Z'),
  ('ord_8951', 2, 'ORD-2026-8951', 'RCPT-STG-2026-8951', NULL, 'cust_7', 'Bianca Manalo', 'bianca.manalo@gmail.com', '+63 923 778 9900', '{"line1":"Unit 150, Tower 3, Jasmine Residences","city":"Mandaluyong City","province":"Metro Manila","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 899, 0, NULL, 120, 1019, 'Delivered', 'Card / Bank', 'Verified', NULL, 20, 0, 'J&T Express Philippines', 'JT-PH-99218950', '2026-08-23T12:50:00Z'),
  ('ord_8952', 2, 'ORD-2026-8952', 'RCPT-STG-2026-8952', NULL, 'cust_8', 'Patricia Lim', 'patricia.lim@yahoo.com', '+63 924 889 0011', '{"line1":"Unit 151, Tower 1, Jasmine Residences","city":"Iloilo City","province":"Iloilo","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1009, 0, NULL, 120, 1129, 'Delivered', 'Card / Bank', 'Verified', NULL, 20, 0, 'J&T Express Philippines', 'JT-PH-99218951', '2026-08-24T13:57:00Z'),
  ('ord_8953', 2, 'ORD-2026-8953', 'RCPT-STG-2026-8953', NULL, 'cust_9', 'Kristine Hermosa', 'kristine.hermosa@gmail.com', '+63 925 990 1122', '{"line1":"Unit 152, Tower 2, Jasmine Residences","city":"Baguio City","province":"Benguet","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1119, 0, NULL, 120, 1239, 'Delivered', 'Card / Bank', 'Verified', NULL, 20, 0, 'J&T Express Philippines', 'JT-PH-99218952', '2026-08-25T14:04:00Z'),
  ('ord_8954', 2, 'ORD-2026-8954', 'RCPT-STG-2026-8954', NULL, 'cust_10', 'Stephanie Tan', 'stephanie.tan@gmail.com', '+63 926 001 2233', '{"line1":"Unit 153, Tower 3, Jasmine Residences","city":"Manila City","province":"Metro Manila","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1229, 0, NULL, 120, 1349, 'Delivered', 'Card / Bank', 'Verified', NULL, 30, 0, 'J&T Express Philippines', 'JT-PH-99218953', '2026-08-26T15:11:00Z'),
  ('ord_8955', 2, 'ORD-2026-8955', 'RCPT-STG-2026-8955', NULL, 'cust_11', 'Denise Laurel', 'denise.laurel@gmail.com', '+63 927 112 3344', '{"line1":"Unit 154, Tower 1, Jasmine Residences","city":"San Juan City","province":"Metro Manila","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1339, 0, NULL, 120, 1459, 'Delivered', 'Card / Bank', 'Verified', NULL, 30, 0, 'J&T Express Philippines', 'JT-PH-99218954', '2026-08-27T16:18:00Z'),
  ('ord_8956', 2, 'ORD-2026-8956', 'RCPT-STG-2026-8956', NULL, 'cust_12', 'Charlene Gonzales', 'charlene.gonzales@gmail.com', '+63 928 223 4455', '{"line1":"Unit 155, Tower 2, Jasmine Residences","city":"Bacolod City","province":"Negros Occidental","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 899, 0, NULL, 120, 1019, 'Delivered', 'Card / Bank', 'Verified', NULL, 20, 0, 'J&T Express Philippines', 'JT-PH-99218955', '2026-08-28T17:25:00Z'),
  ('ord_8957', 2, 'ORD-2026-8957', 'RCPT-STG-2026-8957', NULL, 'cust_13', 'Regine Velasquez', 'regine.velasquez@gmail.com', '+63 929 334 5566', '{"line1":"Unit 156, Tower 3, Jasmine Residences","city":"Antipolo City","province":"Rizal","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1009, 100, 'WRITE10', 120, 1129, 'Delivered', 'Card / Bank', 'Verified', NULL, 20, 0, 'J&T Express Philippines', 'JT-PH-99218956', '2026-08-01T10:32:00Z'),
  ('ord_8958', 2, 'ORD-2026-8958', 'RCPT-STG-2026-8958', NULL, 'cust_14', 'Sarah Geronimo', 'sarah.geronimo@gmail.com', '+63 930 445 6677', '{"line1":"Unit 157, Tower 1, Jasmine Residences","city":"Quezon City","province":"Metro Manila","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1119, 0, NULL, 120, 1239, 'Delivered', 'Card / Bank', 'Verified', NULL, 20, 0, 'J&T Express Philippines', 'JT-PH-99218957', '2026-08-02T11:39:00Z'),
  ('ord_8959', 2, 'ORD-2026-8959', 'RCPT-STG-2026-8959', NULL, 'cust_15', 'Lea Salonga', 'lea.salonga@gmail.com', '+63 931 556 7788', '{"line1":"Unit 158, Tower 2, Jasmine Residences","city":"Muntinlupa City","province":"Metro Manila","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1229, 0, NULL, 120, 1349, 'Delivered', 'Card / Bank', 'Verified', NULL, 30, 0, 'J&T Express Philippines', 'JT-PH-99218958', '2026-08-03T12:46:00Z'),
  ('ord_8960', 2, 'ORD-2026-8960', 'RCPT-STG-2026-8960', NULL, 'cust_16', 'Judy Ann Santos', 'judy.ann.santos@gmail.com', '+63 932 667 8899', '{"line1":"Unit 159, Tower 3, Jasmine Residences","city":"Parañaque City","province":"Metro Manila","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1339, 0, NULL, 120, 1459, 'Delivered', 'Card / Bank', 'Verified', NULL, 30, 0, 'J&T Express Philippines', 'JT-PH-99218959', '2026-09-04T13:53:00Z'),
  ('ord_8961', 2, 'ORD-2026-8961', 'RCPT-STG-2026-8961', NULL, 'cust_17', 'Marion Aunor', 'marion.aunor@gmail.com', '+63 933 778 9900', '{"line1":"Unit 160, Tower 1, Jasmine Residences","city":"Cagayan de Oro","province":"Misamis Oriental","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 899, 0, NULL, 120, 1019, 'Delivered', 'Card / Bank', 'Verified', NULL, 20, 0, 'J&T Express Philippines', 'JT-PH-99218960', '2026-09-05T14:00:00Z'),
  ('ord_8962', 2, 'ORD-2026-8962', 'RCPT-STG-2026-8962', NULL, 'cust_18', 'Yeng Constantino', 'yeng.constantino@gmail.com', '+63 934 889 0011', '{"line1":"Unit 161, Tower 2, Jasmine Residences","city":"Marikina City","province":"Metro Manila","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1009, 0, NULL, 120, 1129, 'Delivered', 'Card / Bank', 'Verified', NULL, 20, 0, 'J&T Express Philippines', 'JT-PH-99218961', '2026-09-06T15:07:00Z'),
  ('ord_8963', 2, 'ORD-2026-8963', 'RCPT-STG-2026-8963', NULL, 'cust_19', 'Ana Karylle Tatlonghari', 'karylle.tatlonghari@gmail.com', '+63 935 990 1122', '{"line1":"Unit 162, Tower 3, Jasmine Residences","city":"San Fernando City","province":"Pampanga","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1119, 0, NULL, 120, 1239, 'Delivered', 'Card / Bank', 'Verified', NULL, 20, 0, 'J&T Express Philippines', 'JT-PH-99218962', '2026-09-07T16:14:00Z'),
  ('ord_8964', 2, 'ORD-2026-8964', 'RCPT-STG-2026-8964', NULL, 'cust_20', 'Catriona Gray', 'catriona.gray@gmail.com', '+63 936 001 2233', '{"line1":"Unit 163, Tower 1, Jasmine Residences","city":"Albay","province":"Legazpi City","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1229, 100, 'WRITE10', 120, 1349, 'Delivered', 'Card / Bank', 'Verified', NULL, 30, 0, 'J&T Express Philippines', 'JT-PH-99218963', '2026-09-08T17:21:00Z'),
  ('ord_8965', 2, 'ORD-2026-8965', 'RCPT-STG-2026-8965', NULL, 'cust_21', 'Pia Wurtzbach', 'pia.wurtzbach@gmail.com', '+63 937 112 3344', '{"line1":"Unit 164, Tower 2, Jasmine Residences","city":"Cagayan de Oro","province":"Misamis Oriental","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1339, 0, NULL, 120, 1459, 'Delivered', 'Card / Bank', 'Verified', NULL, 30, 0, 'J&T Express Philippines', 'JT-PH-99218964', '2026-09-09T10:28:00Z'),
  ('ord_8966', 2, 'ORD-2026-8966', 'RCPT-STG-2026-8966', NULL, 'cust_22', 'Kylie Verzosa', 'kylie.verzosa@gmail.com', '+63 938 223 4455', '{"line1":"Unit 165, Tower 3, Jasmine Residences","city":"Baguio City","province":"Benguet","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 899, 0, NULL, 120, 1019, 'Delivered', 'Card / Bank', 'Verified', NULL, 20, 0, 'J&T Express Philippines', 'JT-PH-99218965', '2026-09-10T11:35:00Z'),
  ('ord_8967', 2, 'ORD-2026-8967', 'RCPT-STG-2026-8967', (SELECT id FROM auth.users WHERE lower(email) = 'bea.cruz@gmail.com' LIMIT 1), 'cust_1', 'Bea Alonzo-Cruz', 'bea.cruz@gmail.com', '+63 917 555 4321', '{"line1":"Unit 166, Tower 1, Jasmine Residences","city":"Makati City","province":"Metro Manila","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1009, 0, NULL, 120, 1129, 'Shipped', 'Card / Bank', 'Verified', NULL, 20, 0, 'J&T Express Philippines', 'JT-PH-99218966', '2026-09-11T12:42:00Z'),
  ('ord_8968', 2, 'ORD-2026-8968', 'RCPT-STG-2026-8968', NULL, 'cust_2', 'Mikaela Reyes', 'mika.reyes@yahoo.com', '+63 918 223 9988', '{"line1":"Unit 167, Tower 2, Jasmine Residences","city":"Cebu City","province":"Cebu","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1119, 0, NULL, 120, 1239, 'Packed', 'Card / Bank', 'Verified', NULL, 20, 0, 'J&T Express Philippines', 'JT-PH-99218967', '2026-09-12T13:49:00Z'),
  ('ord_8969', 2, 'ORD-2026-8969', 'RCPT-STG-2026-8969', NULL, 'cust_3', 'Nadine Lustre', 'nadine.lustre@gmail.com', '+63 919 112 3344', '{"line1":"Unit 168, Tower 3, Jasmine Residences","city":"Quezon City","province":"Metro Manila","postal_code":"1200","delivery_notes":"Leave with front desk concierge if not home."}'::jsonb, 1418, 0, NULL, 120, 1538, 'Pending', 'Card / Bank', 'Awaiting Verification', NULL, 30, 0, 'J&T Express Philippines', 'JT-PH-99218968', '2026-09-13T14:56:00Z')
ON CONFLICT (order_id) DO NOTHING;

INSERT INTO public.order_items (order_item_id, order_id, organization_id, product_id, product_name, sku, unit_price, quantity, total_price, selected_color, selected_charm, image_url, is_points_redemption, points_paid) VALUES
  ('item_8901_1', 'ord_8901', 2, 'prod_gdrive_pillar_sovereign', 'The Sovereign · Noir', 'POP-FPC-001', 1280, 1, 1280, 'Rose', 'Botanical Leaf', '/products/the-sovereign-noir.png', false, NULL),
  ('item_8902_1', 'ord_8902', 2, 'prod_gdrive_pillar_muse', 'The Muse · Bordeaux', 'POP-FPC-002', 1280, 1, 1280, 'Rose', 'Botanical Leaf', '/products/the-muse-bordeaux.png', false, NULL),
  ('item_8903_1', 'ord_8903', 2, 'prod_gdrive_pillar_blueprint', 'The Blueprint · Cobalt', 'POP-FPC-003', 1280, 1, 1280, 'Rose', 'Botanical Leaf', '/products/the-blueprint-cobalt.png', false, NULL),
  ('item_8904_1', 'ord_8904', 2, 'prod_gdrive_pillar_sanctuary', 'The Sanctuary · Moss', 'POP-FPC-004', 1280, 1, 1280, 'Rose', 'Botanical Leaf', '/products/the-sanctuary-moss.png', false, NULL),
  ('item_8905_1', 'ord_8905', 2, 'prod_gdrive_orchid_blossom', 'The Blossom · Orchid Folio', 'POP-OC-001', 1350, 1, 1350, 'Rose', 'Botanical Leaf', '/products/the-blossom-rose.png', false, NULL),
  ('item_8906_1', 'ord_8906', 2, 'prod_gdrive_orchid_botanica', 'The Botanica · Orchid Folio', 'POP-OC-002', 1350, 1, 1350, 'Rose', 'Botanical Leaf', '/products/the-botanica-moss.png', false, NULL),
  ('item_8907_1', 'ord_8907', 2, 'prod_gdrive_orchid_reverie', 'The Reverie · Orchid Folio', 'POP-OC-003', 1350, 1, 1350, 'Rose', 'Botanical Leaf', '/products/the-reverie-cobalt.png', false, NULL),
  ('item_8908_1', 'ord_8908', 2, 'prod_gdrive_orchid_solitaire', 'The Solitaire · Orchid Folio', 'POP-OC-004', 1350, 1, 1350, 'Rose', 'Botanical Leaf', '/products/the-solitaire-noir.png', false, NULL),
  ('item_8909_1', 'ord_8909', 2, 'prod_gdrive_orchid_velvetine', 'The Velvetine · Orchid Folio', 'POP-OC-005', 1350, 1, 1350, 'Rose', 'Botanical Leaf', '/products/the-velvetine-bordeaux.png', false, NULL),
  ('item_8910_1', 'ord_8910', 2, 'prod_gdrive_orchid_zephyr', 'The Zephyr · Orchid Folio', 'POP-OC-006', 1350, 1, 1350, 'Rose', 'Botanical Leaf', '/products/the-zephyr-aero.png', false, NULL),
  ('item_8911_1', 'ord_8911', 2, 'prod_gdrive_plan_sky', 'Intentional Planner · Sky Breeze', 'POP-IPC-001', 950, 1, 950, 'Rose', 'Botanical Leaf', '/products/planner-breeze-sky.png', false, NULL),
  ('item_8912_1', 'ord_8912', 2, 'prod_gdrive_plan_chestnut', 'Intentional Planner · Earth Chestnut', 'POP-IPC-002', 950, 1, 950, 'Rose', 'Botanical Leaf', '/products/planner-earth-chestnut.png', false, NULL),
  ('item_8913_1', 'ord_8913', 2, 'prod_gdrive_plan_terracotta', 'Intentional Planner · Marigold Terracotta', 'POP-IPC-003', 950, 1, 950, 'Rose', 'Botanical Leaf', '/products/planner-marigold-terracotta.png', false, NULL),
  ('item_8914_1', 'ord_8914', 2, 'prod_gdrive_plan_bordeaux', 'Intentional Planner · Merlot Bordeaux', 'POP-IPC-004', 950, 1, 950, 'Rose', 'Botanical Leaf', '/products/planner-merlot-bordeaux.png', false, NULL),
  ('item_8915_1', 'ord_8915', 2, 'prod_gdrive_plan_noir', 'Intentional Planner · Midnight Noir', 'POP-IPC-005', 950, 1, 950, 'Rose', 'Botanical Leaf', '/products/planner-midnight-noir.png', false, NULL),
  ('item_8916_1', 'ord_8916', 2, 'prod_gdrive_plan_rose', 'Intentional Planner · Petal Rose', 'POP-IPC-006', 950, 1, 950, 'Rose', 'Botanical Leaf', '/products/planner-petal-rose.png', false, NULL),
  ('item_8917_1', 'ord_8917', 2, 'prod_gdrive_plan_olive', 'Intentional Planner · Sage Olive', 'POP-IPC-007', 950, 1, 950, 'Rose', 'Botanical Leaf', '/products/planner-sage-olive.png', false, NULL),
  ('item_8918_1', 'ord_8918', 2, 'prod_gdrive_plan_canary', 'Intentional Planner · Sunbeam Canary', 'POP-IPC-008', 950, 1, 950, 'Rose', 'Botanical Leaf', '/products/planner-sunbeam-canary.png', false, NULL),
  ('item_8919_1', 'ord_8919', 2, 'prod_gdrive_anima_fawn', 'The Fawn · Anima Folio', 'POP-AC-001', 1450, 1, 1450, 'Rose', 'Botanical Leaf', '/products/the-fawn-russet.png', false, NULL),
  ('item_8920_1', 'ord_8920', 2, 'prod_gdrive_anima_prowl', 'The Prowl · Anima Folio', 'POP-AC-002', 1450, 1, 1450, 'Rose', 'Botanical Leaf', '/products/the-prowl-amber.png', false, NULL),
  ('item_8921_1', 'ord_8921', 2, 'prod_gdrive_anima_sable', 'The Sable · Anima Folio', 'POP-AC-003', 1450, 1, 1450, 'Rose', 'Botanical Leaf', '/products/the-sable-charcoal.png', false, NULL),
  ('item_8922_1', 'ord_8922', 2, 'prod_gdrive_anima_shadow', 'The Shadow · Anima Folio', 'POP-AC-004', 1450, 1, 1450, 'Rose', 'Botanical Leaf', '/products/the-shadow-onyx.png', false, NULL),
  ('item_8923_1', 'ord_8923', 2, 'prod_gdrive_anima_spot', 'The Spot · Anima Folio', 'POP-AC-005', 1450, 1, 1450, 'Rose', 'Botanical Leaf', '/products/the-spot-chalk.png', false, NULL),
  ('item_8924_1', 'ord_8924', 2, 'prod_gdrive_lace_duchess', 'The Duchess · Ruffle Lace Folio', 'POP-RL-001', 1480, 1, 1480, 'Rose', 'Botanical Leaf', '/products/the-duchess-sky-garnet.png', false, NULL),
  ('item_8925_1', 'ord_8925', 2, 'prod_gdrive_lace_viscountess', 'The Viscountess · Ruffle Lace Folio', 'POP-RL-002', 1480, 1, 1480, 'Rose', 'Botanical Leaf', '/products/the-viscountess-chestnut-azure.png', false, NULL),
  ('item_8926_1', 'ord_8926', 2, 'prod_gdrive_scribe_bordeaux', 'The Scribe · Bordeaux Merlot Pen', 'POP-SC-001', 980, 1, 980, 'Rose', 'Botanical Leaf', '/products/scribe-pen-bordeaux.png', false, NULL),
  ('item_8927_1', 'ord_8927', 2, 'prod_gdrive_scribe_canary', 'The Scribe · Canary Sunbeam Pen', 'POP-SC-002', 980, 1, 980, 'Rose', 'Botanical Leaf', '/products/scribe-pen-canary.png', false, NULL),
  ('item_8928_1', 'ord_8928', 2, 'prod_gdrive_scribe_chestnut', 'The Scribe · Earth Chestnut Pen', 'POP-SC-003', 980, 1, 980, 'Rose', 'Botanical Leaf', '/products/scribe-pen-chestnut.png', false, NULL),
  ('item_8929_1', 'ord_8929', 2, 'prod_gdrive_scribe_midnight', 'The Scribe · Midnight Cobalt Pen', 'POP-SC-004', 980, 1, 980, 'Rose', 'Botanical Leaf', '/products/scribe-pen-midnight.png', false, NULL),
  ('item_8930_1', 'ord_8930', 2, 'prod_gdrive_scribe_noir', 'The Scribe · Noir Obsidian Pen', 'POP-SC-005', 980, 1, 980, 'Rose', 'Botanical Leaf', '/products/scribe-pen-noir.png', false, NULL),
  ('item_8931_1', 'ord_8931', 2, 'prod_gdrive_scribe_rose', 'The Scribe · Petal Rose Pen', 'POP-SC-006', 980, 1, 980, 'Rose', 'Botanical Leaf', '/products/scribe-pen-rose.png', false, NULL),
  ('item_8932_1', 'ord_8932', 2, 'prod_gdrive_scribe_sky', 'The Scribe · Sky Breeze Pen', 'POP-SC-007', 980, 1, 980, 'Rose', 'Botanical Leaf', '/products/scribe-pen-sky.png', false, NULL),
  ('item_8933_1', 'ord_8933', 2, 'prod_gdrive_scribe_terracotta', 'The Scribe · Marigold Terracotta Pen', 'POP-SC-008', 980, 1, 980, 'Rose', 'Botanical Leaf', '/products/scribe-pen-terracotta.png', false, NULL),
  ('item_8934_1', 'ord_8934', 2, 'prod_gdrive_aftercare_balm', 'The Caretaker · Poise Care Leather Balm', 'POP-CARE-001', 450, 1, 450, 'Rose', 'Botanical Leaf', '/products/the-caretaker-leather-balm.png', false, NULL),
  ('item_8935_1', 'ord_8935', 2, 'prod_gdrive_charm_alm_01', 'January · The Ember (Garnet Charm)', 'POP-CH-ALM-01', 380, 1, 380, 'Rose', 'Botanical Leaf', '/products/charms/almanac-january-ember-garnet.png', false, NULL),
  ('item_8936_1', 'ord_8936', 2, 'prod_gdrive_charm_alm_02', 'February · The Dusk (Amethyst Charm)', 'POP-CH-ALM-02', 380, 1, 380, 'Rose', 'Botanical Leaf', '/products/charms/almanac-february-dusk-amethyst.png', false, NULL),
  ('item_8937_1', 'ord_8937', 2, 'prod_gdrive_charm_alm_03', 'March · The Mist (Aquamarine Charm)', 'POP-CH-ALM-03', 380, 1, 380, 'Rose', 'Botanical Leaf', '/products/charms/almanac-march-mist-aquamarine.png', false, NULL),
  ('item_8938_1', 'ord_8938', 2, 'prod_gdrive_charm_alm_04', 'April · The Dew (Crystal Charm)', 'POP-CH-ALM-04', 380, 1, 380, 'Rose', 'Botanical Leaf', '/products/charms/almanac-april-dew-crystal.png', false, NULL),
  ('item_8939_1', 'ord_8939', 2, 'prod_gdrive_charm_alm_05', 'May · The Meadow (Emerald Charm)', 'POP-CH-ALM-05', 380, 1, 380, 'Rose', 'Botanical Leaf', '/products/charms/almanac-may-meadow-emerald.png', false, NULL),
  ('item_8940_1', 'ord_8940', 2, 'prod_gdrive_charm_alm_06', 'June · The Wisteria (Alexandrite Charm)', 'POP-CH-ALM-06', 380, 1, 380, 'Rose', 'Botanical Leaf', '/products/charms/almanac-june-wisteria-alexandrite.png', false, NULL)
ON CONFLICT (order_item_id) DO NOTHING;

INSERT INTO public.order_items (order_item_id, order_id, organization_id, product_id, product_name, sku, unit_price, quantity, total_price, selected_color, selected_charm, image_url, is_points_redemption, points_paid) VALUES
  ('item_8941_1', 'ord_8941', 2, 'prod_gdrive_charm_alm_07', 'July · The Scarlet (Ruby Charm)', 'POP-CH-ALM-07', 380, 1, 380, 'Rose', 'Botanical Leaf', '/products/charms/almanac-july-scarlet-ruby.png', false, NULL),
  ('item_8942_1', 'ord_8942', 2, 'prod_gdrive_charm_alm_08', 'August · The Fern (Peridot Charm)', 'POP-CH-ALM-08', 380, 1, 380, 'Rose', 'Botanical Leaf', '/products/charms/almanac-august-fern-peridot.png', false, NULL),
  ('item_8943_1', 'ord_8943', 2, 'prod_gdrive_charm_alm_09', 'September · The Lagoon (Sapphire Charm)', 'POP-CH-ALM-09', 380, 1, 380, 'Rose', 'Botanical Leaf', '/products/charms/almanac-september-lagoon-sapphire.png', false, NULL),
  ('item_8944_1', 'ord_8944', 2, 'prod_gdrive_charm_alm_10', 'October · The Peony (Tourmaline Charm)', 'POP-CH-ALM-10', 380, 1, 380, 'Rose', 'Botanical Leaf', '/products/charms/almanac-october-peony-tourmaline.png', false, NULL),
  ('item_8945_1', 'ord_8945', 2, 'prod_gdrive_charm_alm_11', 'November · The Sun (Citrine Charm)', 'POP-CH-ALM-11', 380, 1, 380, 'Rose', 'Botanical Leaf', '/products/charms/almanac-november-sun-citrine.png', false, NULL),
  ('item_8946_1', 'ord_8946', 2, 'prod_gdrive_charm_alm_12', 'December · The Glacier (Blue Topaz Charm)', 'POP-CH-ALM-12', 380, 1, 380, 'Rose', 'Botanical Leaf', '/products/charms/almanac-december-glacier-blue-topaz.png', false, NULL),
  ('item_8947_1', 'ord_8947', 2, 'prod_gdrive_charm_sig_01', 'Ballet Slippers Charm (Silver)', 'POP-CH-SIG-01', 390, 1, 390, 'Rose', 'Botanical Leaf', '/products/charms/signature-ballet-slippers-silver.png', false, NULL),
  ('item_8948_1', 'ord_8948', 2, 'prod_gdrive_charm_sig_02', 'Bow Charm (Silver)', 'POP-CH-SIG-02', 390, 1, 390, 'Rose', 'Botanical Leaf', '/products/charms/signature-bow-silver.png', false, NULL),
  ('item_8949_1', 'ord_8949', 2, 'prod_gdrive_charm_sig_03', 'Cherub Charm (Silver)', 'POP-CH-SIG-03', 420, 1, 420, 'Rose', 'Botanical Leaf', '/products/charms/signature-cherub-silver.png', false, NULL),
  ('item_8950_1', 'ord_8950', 2, 'prod_gdrive_charm_sig_04', 'Chocolate Bar Charm (Silver)', 'POP-CH-SIG-04', 390, 1, 390, 'Rose', 'Botanical Leaf', '/products/charms/signature-chocolate-bar-silver.png', false, NULL),
  ('item_8951_1', 'ord_8951', 2, 'prod_gdrive_charm_sig_05', 'Croissant Charm (Silver)', 'POP-CH-SIG-05', 390, 1, 390, 'Rose', 'Botanical Leaf', '/products/charms/signature-croissant-silver.png', false, NULL),
  ('item_8952_1', 'ord_8952', 2, 'prod_gdrive_charm_sig_06', 'Dumpling Charm (Gold)', 'POP-CH-SIG-06', 420, 1, 420, 'Rose', 'Botanical Leaf', '/products/charms/signature-dumpling-gold.png', false, NULL),
  ('item_8953_1', 'ord_8953', 2, 'prod_gdrive_charm_sig_07', 'Evil Eye Charm (Gold)', 'POP-CH-SIG-07', 420, 1, 420, 'Rose', 'Botanical Leaf', '/products/charms/signature-evil-eye-gold.png', false, NULL),
  ('item_8954_1', 'ord_8954', 2, 'prod_gdrive_charm_sig_08', 'Gummy Bear Charm (Silver)', 'POP-CH-SIG-08', 390, 1, 390, 'Rose', 'Botanical Leaf', '/products/charms/signature-gummy-bear-silver.png', false, NULL),
  ('item_8955_1', 'ord_8955', 2, 'prod_gdrive_charm_sig_09', 'Music Note Charm (Silver)', 'POP-CH-SIG-09', 360, 1, 360, 'Rose', 'Botanical Leaf', '/products/charms/signature-music-note-silver.png', false, NULL),
  ('item_8956_1', 'ord_8956', 2, 'prod_gdrive_charm_sig_10', 'Pearl Charm (Silver)', 'POP-CH-SIG-10', 360, 1, 360, 'Rose', 'Botanical Leaf', '/products/charms/signature-pearl-silver.png', false, NULL),
  ('item_8957_1', 'ord_8957', 2, 'prod_gdrive_charm_sig_11', 'Ribbon Bow Charm (Gold)', 'POP-CH-SIG-11', 420, 1, 420, 'Rose', 'Botanical Leaf', '/products/charms/signature-ribbon-bow-gold.png', false, NULL),
  ('item_8958_1', 'ord_8958', 2, 'prod_gdrive_charm_sig_12', 'Sprinkled Donut Charm (Silver)', 'POP-CH-SIG-12', 390, 1, 390, 'Rose', 'Botanical Leaf', '/products/charms/signature-sprinkled-donut-silver.png', false, NULL),
  ('item_8959_1', 'ord_8959', 2, 'prod_gdrive_charm_sig_13', 'Strawberry Charm (Gold)', 'POP-CH-SIG-13', 420, 1, 420, 'Rose', 'Botanical Leaf', '/products/charms/signature-strawberry-gold.png', false, NULL),
  ('item_8960_1', 'ord_8960', 2, 'prod_gdrive_charm_sig_14', 'Twinkling Star Charm (Silver)', 'POP-CH-SIG-14', 390, 1, 390, 'Rose', 'Botanical Leaf', '/products/charms/signature-twinkling-star-silver.png', false, NULL),
  ('item_8961_1', 'ord_8961', 2, 'prod_gdrive_charm_tal_01', 'The Alabaster · Raw Stone Charm in White Quartz', 'POP-CH-TAL-01', 450, 1, 450, 'Rose', 'Botanical Leaf', '/products/charms/talisman-the-alabaster-white-quartz.png', false, NULL),
  ('item_8962_1', 'ord_8962', 2, 'prod_gdrive_charm_tal_02', 'The Blossom · Keshi Baroque Pearl Charm in Pink', 'POP-CH-TAL-02', 480, 1, 480, 'Rose', 'Botanical Leaf', '/products/charms/talisman-the-blossom-keshi-pearl-pink.png', false, NULL),
  ('item_8963_1', 'ord_8963', 2, 'prod_gdrive_charm_tal_03', 'The Blush · Raw Pillar Charm in Rose Quartz', 'POP-CH-TAL-03', 450, 1, 450, 'Rose', 'Botanical Leaf', '/products/charms/talisman-the-blush-rose-quartz.png', false, NULL),
  ('item_8964_1', 'ord_8964', 2, 'prod_gdrive_charm_tal_04', 'The Cobalt · Tumbled Stone Charm in Sodalite', 'POP-CH-TAL-04', 420, 1, 420, 'Rose', 'Botanical Leaf', '/products/charms/talisman-the-cobalt-sodalite.png', false, NULL),
  ('item_8965_1', 'ord_8965', 2, 'prod_gdrive_charm_tal_05', 'The Cushion · Cabochon Charm in Rose Quartz', 'POP-CH-TAL-05', 450, 1, 450, 'Rose', 'Botanical Leaf', '/products/charms/talisman-the-cushion-rose-quartz.png', false, NULL),
  ('item_8966_1', 'ord_8966', 2, 'prod_gdrive_charm_tal_06', 'The Eclipse · Lustrous Pearl Charm in Tahitian Grey', 'POP-CH-TAL-06', 480, 1, 480, 'Rose', 'Botanical Leaf', '/products/charms/talisman-the-eclipse-tahitian-grey.png', false, NULL),
  ('item_8967_1', 'ord_8967', 2, 'prod_gdrive_charm_tal_07', 'The Emberstone · Faceted Raw Charm in Smoky Quartz', 'POP-CH-TAL-07', 450, 1, 450, 'Rose', 'Botanical Leaf', '/products/charms/talisman-the-emberstone-smoky-quartz.png', false, NULL),
  ('item_8968_1', 'ord_8968', 2, 'prod_gdrive_charm_tal_08', 'The Full Moon · Coin Pearl Charm in Mother-of-Pearl', 'POP-CH-TAL-08', 450, 1, 450, 'Rose', 'Botanical Leaf', '/products/charms/talisman-the-full-moon-mother-of-pearl.png', false, NULL),
  ('item_8969_1', 'ord_8969', 2, 'prod_gdrive_charm_tal_09', 'The Gaze · Bezel Talismans Charm in Sky Blue', 'POP-CH-TAL-09', 450, 1, 450, 'Rose', 'Botanical Leaf', '/products/charms/talisman-the-gaze-sky-blue.png', false, NULL)
ON CONFLICT (order_item_id) DO NOTHING;

INSERT INTO public.damage_records (damage_id, organization_id, product_id, product_name, sku, quantity, unit_cost, total_loss, reason, photo_url, logged_by, created_at) VALUES
  ('dmg_01', 2, 'prod_gdrive_pillar_sovereign', 'The Sovereign · Noir', 'POP-FPC-001', 2, 650, 1300, 'Transit drop', '/products/the-sovereign-noir.png', 'Camille Santos', '2026-05-18T14:20:00Z'),
  ('dmg_02', 2, 'prod_gdrive_pillar_muse', 'The Muse · Bordeaux', 'POP-FPC-002', 1, 420, 420, 'Scratched leather', '/products/the-muse-bordeaux.png', 'Earl Ritche Rojas', '2026-06-22T09:15:00Z')
ON CONFLICT (damage_id) DO NOTHING;

INSERT INTO public.return_requests (return_id, organization_id, order_id, order_number, user_id, customer_id, customer_name, customer_email, product_id, product_name, quantity, reason, preferred_resolution, condition_assessment, status, photo_url, customer_notes, staff_notes, created_at, resolved_at) VALUES
  ('ret_01', 2, 'ord_8943', 'ORD-2026-8943', (SELECT id FROM auth.users WHERE lower(email) = 'bea.cruz@gmail.com' LIMIT 1), 'cust_1', 'Bea Alonzo-Cruz', 'bea.cruz@gmail.com', 'prod_pop-rd-001', 'Ivory Croc Reflective Journal', 1, 'defective', 'replacement', 'restock', 'Resolved', NULL, 'Clasp charm was loose upon unboxing. Requesting replacement clasp.', 'Sent replacement charm kit via express courier. Item restocked with repaired clasp.', '2026-06-15T11:30:00Z', '2026-06-17T16:00:00Z')
ON CONFLICT (return_id) DO NOTHING;

INSERT INTO public.support_tickets (ticket_id, organization_id, ticket_number, user_id, customer_name, customer_email, subject, category, status, priority, order_id, sla_deadline, created_at) VALUES
  ('tck_101', 2, 'TCK-101', (SELECT id FROM auth.users WHERE lower(email) = 'bea.cruz@gmail.com' LIMIT 1), 'Bea Alonzo-Cruz', 'bea.cruz@gmail.com', 'Fountain pen ink bleeding test inquiry', 'Product Inquiry', 'Resolved', 'Medium', NULL, '2026-06-10T12:00:00Z', '2026-06-09T08:00:00Z')
ON CONFLICT (ticket_id) DO NOTHING;

INSERT INTO public.support_ticket_messages (message_id, ticket_id, sender, sender_name, content, timestamp) VALUES
  ('msg_1', 'tck_101', 'customer', 'Bea Alonzo-Cruz', 'Hello! Does the 160gsm paper hold wet Noodler''s Black ink without feathering?', '2026-06-09T08:00:00Z'),
  ('msg_2', 'tck_101', 'staff', 'Camille Santos', 'Hi Bea! Yes, our 160gsm bamboo paper has an archival coating that eliminates bleeding, even with heavy flex nibs and wet inks.', '2026-06-09T09:15:00Z')
ON CONFLICT (message_id) DO NOTHING;

INSERT INTO public.inventory_movements (movement_id, organization_id, product_id, product_name, sku, type, quantity, stock_before, stock_after, reason, user_name, reference_id, created_at) VALUES
  ('mvt_init_1', 2, 'prod_gdrive_pillar_sovereign', 'The Sovereign · Noir', 'POP-FPC-001', 'received', 58, 0, 58, 'Initial atelier warehouse stock intake', 'Earl Ritche Rojas', 'INIT-2026', now()),
  ('mvt_init_2', 2, 'prod_gdrive_pillar_muse', 'The Muse · Bordeaux', 'POP-FPC-002', 'received', 52, 0, 52, 'Initial atelier warehouse stock intake', 'Earl Ritche Rojas', 'INIT-2026', now()),
  ('mvt_init_3', 2, 'prod_gdrive_pillar_blueprint', 'The Blueprint · Cobalt', 'POP-FPC-003', 'received', 49, 0, 49, 'Initial atelier warehouse stock intake', 'Earl Ritche Rojas', 'INIT-2026', now()),
  ('mvt_init_4', 2, 'prod_gdrive_pillar_sanctuary', 'The Sanctuary · Moss', 'POP-FPC-004', 'received', 54, 0, 54, 'Initial atelier warehouse stock intake', 'Earl Ritche Rojas', 'INIT-2026', now()),
  ('mvt_init_5', 2, 'prod_gdrive_orchid_blossom', 'The Blossom · Orchid Folio', 'POP-OC-001', 'received', 42, 0, 42, 'Initial atelier warehouse stock intake', 'Earl Ritche Rojas', 'INIT-2026', now()),
  ('mvt_init_6', 2, 'prod_gdrive_orchid_botanica', 'The Botanica · Orchid Folio', 'POP-OC-002', 'received', 38, 0, 38, 'Initial atelier warehouse stock intake', 'Earl Ritche Rojas', 'INIT-2026', now()),
  ('mvt_init_7', 2, 'prod_gdrive_orchid_reverie', 'The Reverie · Orchid Folio', 'POP-OC-003', 'received', 44, 0, 44, 'Initial atelier warehouse stock intake', 'Earl Ritche Rojas', 'INIT-2026', now()),
  ('mvt_init_8', 2, 'prod_gdrive_orchid_solitaire', 'The Solitaire · Orchid Folio', 'POP-OC-004', 'received', 46, 0, 46, 'Initial atelier warehouse stock intake', 'Earl Ritche Rojas', 'INIT-2026', now()),
  ('mvt_init_9', 2, 'prod_gdrive_orchid_velvetine', 'The Velvetine · Orchid Folio', 'POP-OC-005', 'received', 40, 0, 40, 'Initial atelier warehouse stock intake', 'Earl Ritche Rojas', 'INIT-2026', now()),
  ('mvt_init_10', 2, 'prod_gdrive_orchid_zephyr', 'The Zephyr · Orchid Folio', 'POP-OC-006', 'received', 35, 0, 35, 'Initial atelier warehouse stock intake', 'Earl Ritche Rojas', 'INIT-2026', now()),
  ('mvt_init_11', 2, 'prod_gdrive_plan_sky', 'Intentional Planner · Sky Breeze', 'POP-IPC-001', 'received', 50, 0, 50, 'Initial atelier warehouse stock intake', 'Earl Ritche Rojas', 'INIT-2026', now()),
  ('mvt_init_12', 2, 'prod_gdrive_plan_chestnut', 'Intentional Planner · Earth Chestnut', 'POP-IPC-002', 'received', 55, 0, 55, 'Initial atelier warehouse stock intake', 'Earl Ritche Rojas', 'INIT-2026', now()),
  ('mvt_dmg_01', 2, 'prod_gdrive_pillar_sovereign', 'The Sovereign · Noir', 'POP-FPC-001', 'damaged', -2, 50, 48, 'Transit drop', 'Camille Santos', 'dmg_01', '2026-05-18T14:20:00Z'),
  ('mvt_dmg_02', 2, 'prod_gdrive_pillar_muse', 'The Muse · Bordeaux', 'POP-FPC-002', 'damaged', -1, 43, 42, 'Scratched leather', 'Earl Ritche Rojas', 'dmg_02', '2026-06-22T09:15:00Z')
ON CONFLICT (movement_id) DO NOTHING;

DO $$
DECLARE
  v_bea_uid uuid := (SELECT id FROM auth.users WHERE lower(email) = 'bea.cruz@gmail.com' LIMIT 1);
  v_mgr_uid uuid := (SELECT id FROM auth.users WHERE lower(email) = 'earl.rojas@poiseonpaper.ph' LIMIT 1);
BEGIN
  IF v_bea_uid IS NOT NULL THEN
    INSERT INTO public.customer_addresses (
      address_id, user_id, label, recipient_name, phone, line1, city, province, postal_code, delivery_notes, is_default
    )
    VALUES (
      '00000000-0000-4000-8000-000000000001',
      v_bea_uid,
      'Home',
      'Bea Alonzo-Cruz',
      '+63 917 555 4321',
      'Unit 104, Jasmine Residences, Ayala Avenue',
      'Makati City',
      'Metro Manila',
      '1226',
      'Leave with front desk concierge if not home.',
      true
    )
    ON CONFLICT (address_id) DO NOTHING;

    IF (SELECT count(*) FROM public.wishlist_items WHERE user_id = v_bea_uid) = 0 THEN
      INSERT INTO public.wishlist_items (user_id, product_id)
      VALUES
        (v_bea_uid, 'prod_gdrive_pillar_sovereign'),
        (v_bea_uid, 'prod_gdrive_pillar_muse')
      ON CONFLICT (user_id, product_id) DO NOTHING;
    END IF;

    INSERT INTO public.points_transactions (transaction_id, organization_id, user_id, customer_id, type, points, order_id, note, balance_after)
    VALUES ('ptx_welcome_cust_1', 2, v_bea_uid, 'cust_1', 'earned', 50, NULL, 'Welcome to Poise on Paper Atelier (+50 Petal Points)', 50)
    ON CONFLICT (transaction_id) DO NOTHING;
    INSERT INTO public.points_transactions (transaction_id, organization_id, user_id, customer_id, type, points, order_id, note, balance_after, created_at)
    VALUES ('ptx_seed_ord_8901', 2, v_bea_uid, 'cust_1', 'earned', 20, 'ord_8901', 'Earned from Order ORD-2026-8901', 70, '2026-04-01T10:00:00Z')
    ON CONFLICT (transaction_id) DO NOTHING;
    INSERT INTO public.points_transactions (transaction_id, organization_id, user_id, customer_id, type, points, order_id, note, balance_after, created_at)
    VALUES ('ptx_seed_ord_8923', 2, v_bea_uid, 'cust_1', 'earned', 20, 'ord_8923', 'Earned from Order ORD-2026-8923', 90, '2026-05-23T16:34:00Z')
    ON CONFLICT (transaction_id) DO NOTHING;
    INSERT INTO public.points_transactions (transaction_id, organization_id, user_id, customer_id, type, points, order_id, note, balance_after, created_at)
    VALUES ('ptx_seed_ord_8945', 2, v_bea_uid, 'cust_1', 'earned', 30, 'ord_8945', 'Earned from Order ORD-2026-8945', 140, '2026-07-17T14:08:00Z')
    ON CONFLICT (transaction_id) DO NOTHING;
    INSERT INTO public.points_transactions (transaction_id, organization_id, user_id, customer_id, type, points, order_id, note, balance_after, created_at)
    VALUES ('ptx_seed_ord_8967', 2, v_bea_uid, 'cust_1', 'earned', 20, 'ord_8967', 'Earned from Order ORD-2026-8967', 130, '2026-09-11T12:42:00Z')
    ON CONFLICT (transaction_id) DO NOTHING;
  END IF;

  INSERT INTO public.olap_etl_runs (run_id, organization_id, triggered_by, sales_rows, inventory_rows, status)
  VALUES ('00000000-0000-4000-8000-000000000101', 2, v_mgr_uid, 69, 76, 'completed')
  ON CONFLICT (run_id) DO NOTHING;
END $$;

INSERT INTO public.email_logs (email_id, organization_id, recipient_email, recipient_name, subject, template_type, body_html, status) VALUES
  ('eml_seed_01', 2, 'bea.cruz@gmail.com', 'Bea Alonzo-Cruz', 'Order Confirmation: ORD-2026-8901', 'order_confirmation', '<p>Thank you for your Poise on Paper Atelier order! Your stationery is being prepared.</p>', 'Delivered'),
  ('eml_seed_02', 2, 'earl.rojas@poiseonpaper.ph', 'Earl Ritche Rojas', 'Daily Atelier Inventory & OLAP Dispatch Summary', 'inventory_digest', '<p>76 active SKUs synced live to Supabase.</p>', 'Delivered')
ON CONFLICT (email_id) DO NOTHING;

INSERT INTO public.audit_logs (audit_id, organization_id, user_id, user_name, user_role, action, module, ip_address, user_agent, timestamp, details) VALUES
  ('aud_01', 2, 'usr_mgr_2', 'Earl Ritche Rojas', 'manager', 'UPDATE_STOCK_ADJUSTMENT', 'inventory', '120.28.182.44', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/128.0', '2026-11-20T14:15:00Z', 'Reconciled monthly closing physical inventory for Bullet and Diary lines.'),
  ('aud_02', 2, 'usr_mgr_2', 'Earl Ritche Rojas', 'manager', 'GENERATE_COMPANY_CONSOLIDATED_REPORT', 'reports', '112.198.88.12', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15', '2026-11-21T08:45:00Z', 'Exported inventory & sales performance report for Poise on Paper.')
ON CONFLICT (audit_id) DO NOTHING;
