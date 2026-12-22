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
