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
