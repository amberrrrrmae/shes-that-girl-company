# Poise on Paper (`child-system-1`)

Org 1 of **She's That Girl Co.** — Handcrafted journals, planners, fountain pens, charms, customer account, Manager Console (`Atelier Backstage`), and Superadmin HQ sync.

- **Live Production URL:** https://poiseonpaper-ph.vercel.app (legacy alias: https://dist-woad-eight-66.vercel.app)
- **Supabase Project:** `ozywlzksfnudzxlcxpum`
- **HQ Federation Target:** `uyzsqiskbqtpljmyymhs` (`core-parent-system/`)

## Included Contents
- **Storefront:** Homepage, Shop, shareable collection views (`/shop/collections/:slug`), Journal Customizer, Rewards, Help Center, Search, Wishlist, Cart & Checkout (`MariBank QR`, `LANDBANK QR`, `GCash`, `Cash on Delivery`).
- **Customer Account (`/account`):** Full-bleed looping watercolor video background, card-free open layout, order history + receipts, saved items, rewards ledger (`500`-pt balance cap & redemption), PSGC addresses, profile, and support tickets.
- **Manager Console (`/staff/dashboard`):** Products & Catalog, Inventory & Stock + HQ Restock Alerts, Orders, Shipping, Coupons & Vouchers, Customers, Rewards & Credits, Service Desk, Reports, 3-Year OLAP Analytics, Audit Logs, Settings.
- **HQ Integration:** `src/lib/superadminSupabase.ts` syncs `stg_products`, order-level `stg_sales_facts` (`pop-ord-<order_number>`), and `stg_stock_movements` to both Poise DB and HQ DB.
- **Safe SQL Migrations (`supabase/`):**
  - `supabase/poise_sync_migration.sql` — idempotent Poise schema (`product_reviews`, `orders.payment_reference`, `support_tickets.messages`, `storefront_config.shipping_rates`).
  - `supabase/hq_sync_migration.sql` — idempotent HQ schema (`org_restock_notes` round-trip replies).

## Environment Variables
Copy `.env.example` to `.env` locally (never commit `.env`):

| Variable | Purpose |
|---|---|
| `VITE_SUPABASE_URL` | Poise on Paper Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Poise on Paper publishable key |
| `VITE_SUPERADMIN_SUPABASE_URL` | Superadmin HQ Supabase project URL |
| `VITE_SUPERADMIN_SUPABASE_PUBLISHABLE_KEY` | Superadmin HQ publishable key |
| `VITE_ENABLE_DEV_TOOLS` | Optional dev UI flag (`false` in prod) |

## Run & Build

```bash
cd child-system-1
npm install
npm run dev
npm run build
```
