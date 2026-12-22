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
