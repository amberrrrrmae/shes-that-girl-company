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
