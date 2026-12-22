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
