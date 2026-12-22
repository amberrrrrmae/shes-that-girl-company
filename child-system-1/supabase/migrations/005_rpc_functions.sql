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
