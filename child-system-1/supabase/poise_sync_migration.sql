-- Poise on Paper (ozywlzksfnudzxlcxpum) — Sync & Schema Migration
-- Idempotent: safe to run multiple times in Supabase SQL Editor.

-- 1. Verified Customer Product Reviews (replaces localStorage-only fallback)
CREATE TABLE IF NOT EXISTS public.product_reviews (
  review_id text PRIMARY KEY,
  product_id text NOT NULL,
  order_id text NOT NULL,
  reviewer_name text NOT NULL DEFAULT 'Verified Buyer',
  reviewer_key text NOT NULL,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'hidden')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_product_reviews_product ON public.product_reviews(product_id);
CREATE INDEX IF NOT EXISTS idx_product_reviews_order ON public.product_reviews(order_id);

ALTER TABLE public.product_reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read published reviews" ON public.product_reviews;
CREATE POLICY "Public read published reviews"
  ON public.product_reviews FOR SELECT
  USING (status = 'published' OR auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Authenticated insert reviews" ON public.product_reviews;
CREATE POLICY "Authenticated insert reviews"
  ON public.product_reviews FOR INSERT
  TO authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated update reviews" ON public.product_reviews;
CREATE POLICY "Authenticated update reviews"
  ON public.product_reviews FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- 2. Orders: payment transfer reference number (MariBank QR / LANDBANK QR / GCash)
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS payment_reference text;

-- 3. Support Tickets: threaded conversation messages array
ALTER TABLE public.support_tickets
  ADD COLUMN IF NOT EXISTS messages jsonb NOT NULL DEFAULT '[]'::jsonb;

-- 4. Storefront Config: persistent shipping rate overrides
ALTER TABLE public.storefront_config
  ADD COLUMN IF NOT EXISTS shipping_rates jsonb NOT NULL DEFAULT '{}'::jsonb;

-- 5. Enable Realtime updates for reviews (safe if already added)
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.product_reviews;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Refresh PostgREST schema cache
NOTIFY pgrst, 'reload schema';
