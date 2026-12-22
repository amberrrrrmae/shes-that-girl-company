# She's That Girl Co. — Federated 4-System Monorepo

CHMSU BSIS 3B — **ISTR12: Data Warehousing and Business Intelligence**

Unified multi-organization holding monorepo linking one parent Executive Hub & Storefront with three autonomous brand applications via 4-project Supabase federation.

## Repository Structure

```text
shes-that-girl-company/
├── .gitignore              # Shared privacy & ignore rules across all 4 systems
├── README.md               # Architecture, env vars & run guide
├── package.json            # Root scripts (dev:parent, build:parent)
├── core-parent-system/     # Parent App: Public Storefront, Superadmin/HQ, 3-Yr DWBI Hub & SQL schema
├── child-system-1/         # Poise on Paper (Org 1 — Journaling Essentials)
├── child-system-2/         # Allure (Org 2 — Skin Care & Beauty)
└── child-system-3/         # Fitte (Org 3 — Boutique Apparel & Accessories)
```

## How the 4 Systems Connect (4-Supabase Federation)

| Folder | System / Role | Independent Deployment | Supabase Ref |
|---|---|---|---|
| `core-parent-system/` | **Parent Storefront, Superadmin HQ & 3-Yr DWBI Hub** | https://shesthatgirl-ph.vercel.app | `uyzsqiskbqtpljmyymhs` |
| `child-system-1/` | **Poise on Paper** (Org 1) | https://dist-woad-eight-66.vercel.app | `ozywlzksfnudzxlcxpum` |
| `child-system-2/` | **Allure** (Org 2) | https://shes-that-girl-company.vercel.app | `ygpawxazcrhxdfypijzw` |
| `child-system-3/` | **Fitte** (Org 3) | https://fitte-omega.vercel.app | `sfehxngzioipdluwqlyd` |

Each child app keeps its own operational Supabase database, authentication, and logs. `core-parent-system/` reads authorized records through serverless adapters (`core-parent-system/api/integrations/*`), routes public `/contact` inquiries via `api/public/inquiry.mjs`, executes two-way restock PO/reply flows via `api/integrations/restock.mjs`, and aggregates 3-year DWBI facts (`stg_*` tables defined in `core-parent-system/supabase/schema.sql`).

## Environment Variables (`core-parent-system/.env.example`)

Copy `.env.example` to `.env` locally (never commit real values). Store real credentials in Vercel Environment Variables.

| Variable | Scope | Purpose |
|---|---|---|
| `VITE_SUPABASE_URL` | Frontend | HQ Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Frontend | HQ publishable anon key |
| `VITE_POISE_SUPABASE_URL` / `VITE_POISE_SUPABASE_KEY` | Frontend | Child System 1 (Poise) URL & publishable key |
| `VITE_ALLURE_SUPABASE_URL` / `VITE_ALLURE_SUPABASE_KEY` | Frontend | Child System 2 (Allure) URL & publishable key |
| `VITE_FITTE_SUPABASE_URL` / `VITE_FITTE_SUPABASE_KEY` | Frontend | Child System 3 (Fitte) URL & publishable key |
| `VITE_SUPERADMIN_EMAIL` / `VITE_SUPERADMIN_PASSWORD` | Frontend | Superadmin portal login (configure in env) |
| `VITE_ADMIN_SAFETY_PIN` | Frontend | UI Safety PIN prompt check |
| `SUPABASE_SECRET_KEY` | Server API | HQ service-role secret key |
| `POISE_SUPABASE_SECRET_KEY` | Server API | Child System 1 service-role secret key |
| `ALLURE_SUPABASE_SECRET_KEY` | Server API | Child System 2 service-role secret key |
| `FITTE_SUPABASE_SECRET_KEY` | Server API | Child System 3 service-role secret key |
| `ADMIN_SAFETY_PIN` | Server API | Server-side Safety PIN gate for privileged account ops |

## Run & Build

From the monorepo root:

```bash
# Install parent dependencies (first time)
npm --prefix core-parent-system install

# Run parent app locally
npm run dev:parent

# Type-check and build parent app
npm run build:parent
```

Child apps (`child-system-1/`, `child-system-2/`, `child-system-3/`) keep their own manifests, lockfiles, and build commands inside their respective folders as imported.
