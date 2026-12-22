-- Poise on Paper (ozywlzksfnudzxlcxpum) — Complete Sync & Schema Migration
-- Idempotent: safe to run multiple times in Supabase SQL Editor.

-- 1. Shipping Zones (17 Philippine Regions) — powers Manager Portal & HQ Integration Tab
CREATE TABLE IF NOT EXISTS public.shipping_zones (
  id text PRIMARY KEY,
  organization_id integer NOT NULL DEFAULT 2,
  region text NOT NULL,
  standard_fee numeric NOT NULL DEFAULT 120,
  eta_days text NOT NULL DEFAULT '3–5 days',
  is_active boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.shipping_zones ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read shipping zones" ON public.shipping_zones;
CREATE POLICY "Public read shipping zones"
  ON public.shipping_zones FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Authenticated upsert shipping zones" ON public.shipping_zones;
CREATE POLICY "Authenticated upsert shipping zones"
  ON public.shipping_zones FOR INSERT
  TO authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated update shipping zones" ON public.shipping_zones;
CREATE POLICY "Authenticated update shipping zones"
  ON public.shipping_zones FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

INSERT INTO public.shipping_zones (id, organization_id, region, standard_fee, eta_days, is_active) VALUES
  ('zone_ncr', 2, 'NCR', 120, '2–3 days', true),
  ('zone_car', 2, 'CAR', 150, '4–5 days', true),
  ('zone_r01', 2, 'Region I (Ilocos)', 150, '4–5 days', true),
  ('zone_r02', 2, 'Region II (Cagayan Valley)', 150, '4–5 days', true),
  ('zone_r03', 2, 'Region III (Central Luzon)', 140, '3–4 days', true),
  ('zone_r04a', 2, 'Region IV-A (CALABARZON)', 140, '3–4 days', true),
  ('zone_mimaropa', 2, 'MIMAROPA', 150, '4–5 days', true),
  ('zone_r05', 2, 'Region V (Bicol)', 150, '4–5 days', true),
  ('zone_r06', 2, 'Region VI (Western Visayas)', 170, '4–6 days', true),
  ('zone_r07', 2, 'Region VII (Central Visayas)', 170, '4–6 days', true),
  ('zone_r08', 2, 'Region VIII (Eastern Visayas)', 170, '4–6 days', true),
  ('zone_r09', 2, 'Region IX (Zamboanga Peninsula)', 190, '5–7 days', true),
  ('zone_r10', 2, 'Region X (Northern Mindanao)', 190, '5–7 days', true),
  ('zone_r11', 2, 'Region XI (Davao)', 190, '5–7 days', true),
  ('zone_r12', 2, 'Region XII (SOCCSKSARGEN)', 190, '5–7 days', true),
  ('zone_r13', 2, 'Region XIII (Caraga)', 190, '5–7 days', true),
  ('zone_barmm', 2, 'BARMM', 190, '5–7 days', true)
ON CONFLICT (id) DO NOTHING;

-- 2. Verified Customer Reviews (`reviews`) — powers Product Pages, Manager Portal & HQ Integration Tab
CREATE TABLE IF NOT EXISTS public.reviews (
  id text PRIMARY KEY,
  product_id text NOT NULL,
  order_id text,
  author_name text NOT NULL DEFAULT 'Verified Buyer',
  reviewer_key text NOT NULL,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'hidden')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_reviews_product ON public.reviews(product_id);
CREATE INDEX IF NOT EXISTS idx_reviews_order ON public.reviews(order_id);

ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read published reviews" ON public.reviews;
CREATE POLICY "Public read published reviews"
  ON public.reviews FOR SELECT
  USING (status = 'published' OR auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Authenticated insert reviews" ON public.reviews;
CREATE POLICY "Authenticated insert reviews"
  ON public.reviews FOR INSERT
  TO authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated update reviews" ON public.reviews;
CREATE POLICY "Authenticated update reviews"
  ON public.reviews FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

INSERT INTO public.reviews (id, product_id, order_id, author_name, reviewer_key, rating, comment, status, created_at, updated_at) VALUES
  ('rev_seed_001', 'prod_gdrive_pillar_sovereign', 'ORD-2026-8901', 'Bea', 'bea.cruz@gmail.com', 5, 'Obsidian croc leather feels heirloom quality and 160gsm paper takes wet fountain pen ink with zero bleed.', 'published', '2026-04-12T08:00:00Z', '2026-04-12T08:00:00Z'),
  ('rev_seed_002', 'prod_gdrive_pillar_muse', 'ORD-2026-8902', 'Clara', 'clara.benitez@gmail.com', 5, 'Deep Bordeaux color is even prettier in daylight. The charm drop is such a sweet detail.', 'published', '2026-05-03T10:15:00Z', '2026-05-03T10:15:00Z'),
  ('rev_seed_003', 'prod_gdrive_pillar_blueprint', 'ORD-2026-8903', 'Mateo', 'mateo.alcaraz@yahoo.com', 5, 'Lays completely flat on my desk for daily planning. Easily my favorite cobalt notebook.', 'published', '2026-05-19T14:30:00Z', '2026-05-19T14:30:00Z'),
  ('rev_seed_004', 'prod_gdrive_pillar_sanctuary', 'ORD-2026-8904', 'Sofia', 'sofia.p@ateliermail.ph', 4, 'Thick, creamy pages and sturdy wrap closure. Worth every peso for morning journaling.', 'published', '2026-06-08T09:40:00Z', '2026-06-08T09:40:00Z'),
  ('rev_seed_005', 'prod_gdrive_orchid_blossom', 'ORD-2026-8905', 'Bianca', 'bianca.v@outlook.ph', 5, 'Soft floral shimmer looks romantic without being flashy. Packaging smelled lovely too.', 'published', '2026-07-02T11:20:00Z', '2026-07-02T11:20:00Z'),
  ('rev_seed_006', 'prod_gdrive_orchid_botanica', 'ORD-2026-8906', 'Ysabel', 'ysabel.nav@gmail.com', 5, 'Arrived fast in Manila well-wrapped. Paper texture is smooth and archival.', 'published', '2026-08-14T16:05:00Z', '2026-08-14T16:05:00Z')
ON CONFLICT (id) DO NOTHING;

-- 3. Orders: payment transfer reference number (MariBank QR / LANDBANK QR / GCash)
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS payment_reference text;

-- 4. Support Tickets: threaded conversation messages array
ALTER TABLE public.support_tickets
  ADD COLUMN IF NOT EXISTS messages jsonb NOT NULL DEFAULT '[]'::jsonb;

-- 5. Storefront Config: persistent shipping rate overrides
ALTER TABLE public.storefront_config
  ADD COLUMN IF NOT EXISTS shipping_rates jsonb NOT NULL DEFAULT '{}'::jsonb;

-- 6. Enable Realtime updates for shipping_zones and reviews (safe if already added)
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.shipping_zones;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.reviews;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Refresh PostgREST schema cache
NOTIFY pgrst, 'reload schema';
