# She's That Girl Co. — Federated 4-System Monorepo

CHMSU BSIS 3B — **ISTR12: Data Warehousing and Business Intelligence**

Unified multi-organization holding system linking one parent Executive Hub & Storefront with three autonomous brand systems via 4-project Supabase federation.

## Repository Structure

```
shes-that-girl-company/
├── .gitignore              # Shared ignore rules across all 4 systems
├── README.md               # Federation overview & setup
├── package.json            # Root scripts (dev:parent, build:parent)
├── core-parent-system/     # Parent App: Public Storefront + Superadmin & 3-Yr DWBI Hub + Docs
├── child-system-1/         # Poise on Paper (Org 1 — Journaling Essentials)
├── child-system-2/         # Allure (Org 2 — Skin Care & Beauty)
└── child-system-3/         # Fitte (Org 3 — Boutique Apparel & Accessories)
```

## How the 4 Systems Connect (4-Supabase Federation)

| Folder | System / Role | Lead Proponent | Live Supabase Project Ref |
|---|---|---|---|
| `core-parent-system/` | **Superadmin HQ & Storefront** (Governance, 12 `stg_*` tables, PH Suppliers, 3-Yr OLAP Cube) | Cindy Mae A. Tabusares | `uyzsqiskbqtpljmyymhs` |
| `child-system-1/` | **Poise on Paper** (Org 1 — 76 SKUs, Custom Cover Studio, ₱120 Flat Shipping, 25 Tables) | Earl Ritche T. Rojas | `ozywlzksfnudzxlcxpum` |
| `child-system-2/` | **Allure** (Org 2 — 50 SKUs, 5 Categories / 12 Sub-Categories, ₱1,500 Free Shipping) | Nica A. Panezalis | `ygpawxazcrhxdfypijzw` |
| `child-system-3/` | **Fitte** (Org 3 — 22 Apparel SKUs, `place_order` RPC, ₱2,500 Free Shipping) | Jaderic T. Saldua | `sfehxngzioipdluwqlyd` |

Each child organization writes transactions (SKUs, completed orders, stock deltas, damages, inquiries/tickets, accounts, login logs) into its own operational Supabase database while `core-parent-system/src/data/orgFederationSync.ts` + `supabaseSync.ts` synchronize and cleanse data continuously into the parent Superadmin Executive Warehouse (`uyzsqiskbqtpljmyymhs`).

## Live Deployment (`core-parent-system/`)
- **Production URL**: https://storefront-gules-eight-93.vercel.app
- **Superadmin Login**: https://storefront-gules-eight-93.vercel.app/house-admin
- **Superadmin & BI Dashboard**: https://storefront-gules-eight-93.vercel.app/house-admin/dashboard

## Local Run
```bash
cd core-parent-system
cp .env.example .env   # fill in your Supabase URLs and publishable keys
npm install
npm run dev
```
