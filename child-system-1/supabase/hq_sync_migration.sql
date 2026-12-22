-- Superadmin HQ (uyzsqiskbqtpljmyymhs) — Restock Notes Round-Trip Migration
-- Idempotent: safe to run multiple times in Supabase SQL Editor.

CREATE TABLE IF NOT EXISTS public.org_restock_notes (
  id text PRIMARY KEY,
  org text NOT NULL,
  product text NOT NULL,
  product_id text,
  sku text,
  qty_needed integer NOT NULL DEFAULT 50,
  message text NOT NULL DEFAULT '',
  from_email text,
  status text NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Supplier Contacted', 'Cleared')),
  hq_reply text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_org_restock_notes_org ON public.org_restock_notes(org, created_at DESC);

ALTER TABLE public.org_restock_notes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow org restock read" ON public.org_restock_notes;
CREATE POLICY "Allow org restock read"
  ON public.org_restock_notes FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Allow org restock upsert" ON public.org_restock_notes;
CREATE POLICY "Allow org restock upsert"
  ON public.org_restock_notes FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow org restock update" ON public.org_restock_notes;
CREATE POLICY "Allow org restock update"
  ON public.org_restock_notes FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

-- Refresh PostgREST schema cache
NOTIFY pgrst, 'reload schema';
