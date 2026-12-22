# Child System 3 — Fitte (Org 3)

- **Domain**: Quiet-Luxury Boutique Apparel & Accessories (Clothing, Bottoms, Bags, Footwear, Jewelry)
- **Lead Proponent**: Jaderic T. Saldua (`20241574`)
- **Stack**: Next.js (`/shop`, `/studio/*` 12-module portal) + Supabase PostgreSQL (`sfehxngzioipdluwqlyd`)
- **Database Scope**: 17 live tables, `22` synced apparel SKUs, persistent wishlists, ₱2,500 free-shipping cart drawer meter, atomic `place_order` RPC, regional PH courier zones, 5-strike 15-minute lockout monitoring.
- **Parent Federation**: Syncs SKUs, completed orders, stock movements, and restock requests into `core-parent-system/` (`uyzsqiskbqtpljmyymhs`) under `org = "Fitte"`.
