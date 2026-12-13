REPUBLIC OF THE PHILIPPINES

CARLOS HILADO MEMORIAL STATE UNIVERSITY

Talisay Main Campus — College of Computer Studies

# SHE'S THAT GIRL CO.

Federated Multi-Organization E-Commerce, Operational ERP, Procurement Hub & 3-Year Data Warehousing and Business Intelligence System

Organizations: Poise on Paper (Org 1)  •  Allure (Org 2)  •  Fitte (Org 3)  •  Superadmin Executive Data Warehouse (HQ)

Presented to Mr. Danes P. Tumabing

In Partial Fulfillment of the Requirements in ISTR12 — Data Warehousing and Business Intelligence

**Proponents and Live Federation Assignment (December 2026 — Live System-Verified Unified Edition)**

| Student Name (BSIS 3B) | Student ID | Assigned Organization / Live Supabase Project |

| --- | --- | --- |

| Rojas, Earl Ritche T. | 20241575 | Org 1 Manager — Poise on Paper (ozywlzksfnudzxlcxpum) |

| Panezalis, Nica A. | 20241705 | Org 2 Manager — Allure (ygpawxazcrhxdfypijzw) |

| Saldua, Jaderic T. | 20241574 | Org 3 Manager — Fitte (sfehxngzioipdluwqlyd) |

| Tabusares, Cindy Mae A. | 20241735 | Super Administrator & Owner — She's That Girl Co. HQ (uyzsqiskbqtpljmyymhs) |




## TABLE OF CONTENTS

| Section | Title |

| --- | --- |

| 1 | Company Title |

| 2 | Three Organizations (2.1 Poise on Paper, 2.2 Allure, 2.3 Fitte, 2.4 Live Synchronized Volumes) |

| 3 | Introduction |

| 4 | Objectives of the Study (4.1 General Objective, 4.2 Specific Objectives) |

| 5 | Scope and Limitations (5.1 Scope, 5.2 System Limitations) |

| 6 | Processes of Every Organization Including Superadmin |

| 7 | UX/UI Design of Every Organization Including Superadmin |

| 8 | Entity Relationship Diagram (ERD) of Every Organization Including Superadmin |

| 9 | Data Flow Diagram (DFD) of Every Organization Including Superadmin |

| 10 | Data Management of Every Organization Including Superadmin |

| 11 | Fact and Dimension Tables Using Snowflake and Galaxy Schema of Every Organization Including Superadmin |




## 1. Company Title

She's That Girl Co. — Federated Multi-Organization E-Commerce, Operational ERP, Procurement Hub, and 3-Year (2024–2026) Data Warehousing & Business Intelligence System

She's That Girl Co. operates as a lifestyle holding company uniting three autonomous retail houses—Poise on Paper (Journaling Essentials), Allure (Skin Care & Beauty), and Fitte (Curated Boutique Apparel & Accessories)—under a live Superadmin governance, supplier procurement, and Business Intelligence (BI) command portal directed by Company Owner and Super Administrator Cindy Mae Tabusares.

Unlike disconnected multi-brand prototypes, the production architecture links four independent cloud Supabase PostgreSQL databases over real-time synchronization channels (orgFederationSync.ts and supabaseSync.ts). Every subsidiary maintains its own operational storefront and manager console while continuously streaming catalog SKUs, sales facts, stock movements, damages, customer/staff accounts, authentication logs, and support/restock notes into the Superadmin Executive Warehouse (uyzsqiskbqtpljmyymhs).

**Table 1.1 — Organizational and 4-Supabase Platform Directory**

| Org Key | Entity Name | Core Offering | Live Stack & Supabase Project | Owner / Director |

| --- | --- | --- | --- | --- |

| HQ | She's That Girl Co. Superadmin | Holding Governance, 4-Supabase Federation, PH Suppliers/POs & 3-Yr OLAP BI | React 19 + Vite + TypeScript + Tailwind v4 + Supabase (uyzsqiskbqtpljmyymhs) | Cindy Mae Tabusares (Owner / Superadmin) |

| Org 1 | Poise on Paper | Journals, Planners, Pens & Custom Cover Studio | React 19 + Vite + Express JWKS/RBAC + Supabase (ozywlzksfnudzxlcxpum) | Earl Ritche Rojas |

| Org 2 | Allure | Skincare, Makeup, Hair Care, Body Care & Tools | React 19 + Vite (/manager) + Supabase (ygpawxazcrhxdfypijzw) | Nica Panezalis |

| Org 3 | Fitte | Clothing, Bottoms, Bags, Footwear & Jewelry | Next.js (/shop, /studio/*) + Supabase (sfehxngzioipdluwqlyd) | Jaderic Saldua |




## 2. Three Organizations


### 2.1 Organization 1: Poise on Paper (Journaling Essentials)

Managed by Earl Ritche Rojas via a 15-module ManagerConsole authenticated by an Express JWKS/RBAC API alongside Supabase project ozywlzksfnudzxlcxpum. Poise on Paper operates 25 live PostgreSQL tables, 5 SQL views, 8 transactional RPC functions, and 21 Realtime-enabled tables. Customers design bespoke journals in the Custom Cover Studio, manage a strict 10-item wishlist enforced by database trigger enforce_wishlist_limit, pay flat ₱120 nationwide shipping unless waived by a free_shipping voucher, and earn Petal Points (10 points per ₱399 spent, capped at 500 points).

**Table 2.1 — Poise on Paper Product Portfolio (76 Live HQ-Synced SKUs)**

| Line | Product Category | Live Coverage in Poise on Paper |

| --- | --- | --- |

| 1–3 | Reflective, Bullet & Planner Journals | 160gsm bamboo paper, dotted A5 notebooks, structured goal trackers |

| 4–6 | Reading, Fitness, Art & Traveler Series | Habit logs, watercolor inserts, brass clips, interactive Custom Cover Studio |

| 7–8 | Pens, Inks & Creative Accessories | Fine-liners, pastel highlighters, washi tapes, wax seals (76 synced SKUs total) |




### 2.2 Organization 2: Allure (Skin Care & Beauty)

Managed by Nica Panezalis via the 12-module /manager portal backed by Supabase project ygpawxazcrhxdfypijzw. Allure maintains 50 beauty SKUs distributed evenly across 5 parent categories and 12 sub-categories with ingredient disclosures, usage guides, ₱1,500 free-shipping eligibility, regional PH shipping zone tables, 5-stage Kanban fulfillment, and Allure Points (1 point per ₱100 spent, 100 pts = ₱50 discount, capped at 2,000 points).

**Table 2.2 — Allure Beauty Portfolio (50 Live HQ-Synced SKUs)**

| No. | Category | Sub-Categories Implemented | Synced SKUs |

| --- | --- | --- | --- |

| 1 | Skincare | Cleansers & Toners, Serums & Treatments, Moisturizers & Eye Creams, Sunscreens, Exfoliants & Masks | 10 |

| 2 | Makeup | Face, Eyes, Lips | 10 |

| 3 | Hair Care | Cleansing & Conditioning, Styling & Color | 10 |

| 4 | Bath, Body & Personal Care | Body Care, Nail Care, Fragrance | 10 |

| 5 | Tools & Accessories | Plum-themed application brushes, sponges, jade rollers, combs, files | 10 |




### 2.3 Organization 3: Fitte (Boutique Apparel & Accessories)

Managed by Jaderic Saldua via the 12-module /studio/* portal backed by Supabase project sfehxngzioipdluwqlyd. Fitte delivers a quiet-luxury boutique storefront (/shop) featuring persistent Supabase wishlists, a slide-over bag drawer with a ₱2,500 free-shipping threshold bar, atomic server-side checkout via place_order RPC, regional courier tables, and 5-strike 15-minute lockout monitoring.

**Table 2.3 — Fitte Boutique Apparel Portfolio (22 Live HQ-Synced SKUs)**

| No. | Apparel Line | Representative Items | Live Staging Note |

| --- | --- | --- | --- |

| 1 | Clothing | Dresses, tailored blouses, knit cardigans, structured tops | 22 active SKUs synced to HQ |

| 2 | Bottoms | Wide-leg pleated trousers, linen skorts, midaxi skirts | 471 units total in staging |

| 3 | Bags | Structured leather ateliers totes, mini saddle pouches | 2 SKUs currently <= reorder point |

| 4 | Footwear | Leather slingbacks, block mules, minimalist sandals | Marikina PH craft supply chain |

| 5 | Jewelry | Gold-plated hoops, pendant chains, sculptural cuffs | 5-stage Kanban fulfillment |




### 2.4 Live Verified Consolidated Volumes in Superadmin HQ

All mock/seed SKUs without an Org Sync origin were purged from the Superadmin catalog so stg_products strictly reflects genuine federated house items. Table 2.4 summarizes live counts queried directly from Superadmin Supabase uyzsqiskbqtpljmyymhs.

**Table 2.4 — Live Audited Volumes Across Superadmin 12-Table Staging Schema (uyzsqiskbqtpljmyymhs)**

| Verified Staging Metric (uyzsqiskbqtpljmyymhs) | Poise on Paper | Allure | Fitte | Company Total |

| --- | --- | --- | --- | --- |

| Synced SKUs in stg_products (100% Org Sync) | 76 | 50 | 22 | 148 SKUs |

| Total Units on Hand in Staging Stock | 2,785 | 1,950 | 471 | 5,206 units |

| Low-Stock Staging Alerts (<= reorder_point) | 0 | 0 | 2 | 2 alerts |

| Staging Sales Fact Rows (2024–2026) | 72 | 627 | 144 | 843 facts |

| Total Units Sold (2024–2026) | 144 | 1,226 | 288 | 1,658 units |

| Consolidated Net Revenue (PHP) | ₱229,505 | ₱1,145,187 | ₱1,302,948 | ₱2,677,640 |

| Consolidated Gross Profit (PHP) | ₱135,726 | ₱637,981 | ₱732,989 | ₱1,506,696 |

| Returned Order Lines | 4 | 21 | 9 | 34 returns |



Additional live staging tables verified in uyzsqiskbqtpljmyymhs: stg_suppliers (12 verified Philippine suppliers), stg_purchase_orders (3 POs), stg_restock_requests (3 two-way requests), stg_stock_movements (27 ledger rows), stg_damages (8 records), stg_org_accounts (16 accounts), stg_inquiries (17 inquiries), stg_activity_logs (55 audit trails), stg_auth_logs (8 security events), and stg_store_settings (1 configuration profile).


## 3. Introduction

Retail holding groups operating distinct sister brands routinely experience fragmented reporting, stockout blind spots, inconsistent promotional pricing, and delayed procurement coordination when each brand manages separate spreadsheets or unlinked single-store portals. Earlier draft proposals envisioned a browser-only prototype without shared multi-database synchronization or supplier clearance workflows.

The live production implementation establishes a federated four-project Supabase architecture. Poise on Paper, Allure, and Fitte each operate full-stack e-commerce storefronts and role-restricted administrative consoles with PostgreSQL Row-Level Security (RLS), atomic server-side checkout calculation, failed-login lockout rules, and Postgres Realtime replication. Simultaneously, the Superadmin Executive Hub (uyzsqiskbqtpljmyymhs) continuously ingests real-time organizational mutations via orgFederationSync.ts and pushes administrative account updates, PO clearances, and inquiry statuses back down to house tables.

Inside the Superadmin Analytics and ETL suite, raw staging streams undergo automated SQL-style data cleaning—SELECT DISTINCT / primary-key deduplication, COALESCE null protection, non-negative bounds validation, UPPER(TRIM(region)) normalization, and IQR > 3.5x anomaly flagging—before populating 3-year (2024–2026) Snowflake and Galaxy schemas for interactive Roll-Up, Drill-Down, Slice, Dice, and Pivot OLAP analysis.


## 4. Objectives of the Study


### 4.1 General Objective

To architect, implement, federate, and document a multi-organization E-Commerce, Operational ERP, Supplier Procurement, and 3-Year Data Warehousing & Business Intelligence platform uniting Poise on Paper, Allure, Fitte, and the She's That Girl Co. Superadmin Executive Hub.


### 4.2 Specific Objectives

- **4-Supabase Live Federation:** Synchronize catalog items, completed checkout facts, stock deltas, damages, inquiries, org accounts, and security logs live between the three subsidiary Supabase databases and the Superadmin staging database without manual CSV uploads.

- **Layered Authentication & PIN Governance:** Protect the Superadmin terminal (/house-admin) with a 3-attempt / 5-hour lockout timer and enforce Safety PIN 111805 before creating, editing, holding, banning, unlocking, or deleting subsidiary organization accounts, while enforcing 5-strike lockouts and RLS inside subsidiary portals.

- **Strict Read-Only Catalog Control + Two-Way Procurement:** Restrict Superadmin product and stock views to read-only inspection so single-house authority stays with each organization, while empowering Superadmin to receive low-stock restock requests, dispatch Purchase Orders to 12 real Philippine suppliers with free-text SKUs and custom notes, and notify houses back once cleared.

- **Multidimensional 3-Year OLAP & Automated ETL:** Clean transactional staging tables via deduplication, COALESCE guards, and outlier bounds, then expose full Roll-Up, Drill-Down, Slice, Dice, Pivot, ROLAP/MOLAP/HOLAP switching, and CSV exports over 2024–2026 data.

- **Clean Monochrome Architectural Modeling:** Eliminate ambiguous diagrams from earlier drafts by producing non-intersecting, pure black-and-white ERDs, Gane-Sarson DFDs, ETL flows, Snowflake schemas, and Galaxy schemas alongside editable Draw.io sources.


## 5. Scope and Limitations


### 5.1 Scope

**Table 5.1 — Functional and Architectural Scope**

| Layer | Verified Scope Covered in Codebase & Live Supabase |

| --- | --- |

| Public Storefront & Inquiries | Unified holding storefront (/ , /about, /houses/:slug) presenting Poise on Paper, Allure, and Fitte plus public inquiry routing into stg_inquiries by house. |

| 3 Subsidiary Portals | Independent customer storefronts, wishlists, persistent bags, vouchers, loyalty points, checkout workflows, support tickets, and 12–15 module Manager Consoles across ozywlzksfnudzxlcxpum, ygpawxazcrhxdfypijzw, and sfehxngzioipdluwqlyd. |

| Superadmin Hub (/house-admin/*) | 13-module executive system: Dashboard, Read-Only Products, Read-Only Inventory + Damages, Suppliers + PO Dispatch + Two-Way Restock Clearance, Sales, Orders, Customers, Inquiries, PIN-Protected Users & Roles, Audit Logs, Reports (Overview / Interactive OLAP Cube / ETL & Warehouse), and Settings (My Account & Logout). |

| DWBI & Modeling Suite | 12 stg_* tables in uyzsqiskbqtpljmyymhs, 21 monochrome diagrams (.drawio, .svg, 2400px .png) covering all 4 systems across ERD, DFD Level 0/1, ETL, Snowflake, and Galaxy schemas. |




### 5.2 System Limitations

- **Simulated Payment Settlement:** GCash, Maya, Credit Card, Bank Transfer, and COD flows validate payment inputs, store proofs, and execute manager verification workflows without charging external bank merchant APIs.

- **Rule-Driven Logistics Estimation:** Courier fees and tracking updates derive from organization-configured shipping rules (Poise ₱120 flat fee unless free_shipping voucher applies; Allure free at ₱1,500; Fitte free at ₱2,500) rather than live Lalamove/J&T webhooks.

- **3-Year Historical Dataset Hybridization:** Live 2026 operational transactions sit alongside deterministic 2024–2025 comparison facts (843 total rows) so multi-year OLAP slicing and trending operate immediately.

- **Client-Safe Federation Keys & OAuth:** Browser bundles only load publishable/anon keys cleanly under Supabase RLS; Google OAuth callbacks require credential activation in Supabase Auth settings when deploying custom SSO domains.


## 6. Processes of Every Organization (Including Superadmin)


### 6.1 Superadmin Executive Processes (She's That Girl Co. — Cindy Mae Tabusares)

**Table 6.1 — Verified Processes of the Superadmin Executive System**

| Process ID | Module / Flow | Verified Live System Behavior |

| --- | --- | --- |

| SA-01 | Restricted Admin Entry & 5h Lockout | Access via /house-admin requires valid credentials. 3 consecutive failed logins trigger a 5-hour live countdown lock timer above the form (overridable only with Safety PIN 111805). Every login, failed attempt, lockout, and logout writes to stg_auth_logs & stg_activity_logs. |

| SA-02 | House Scoping (Choose Dropdown) | Header animated dropdown (All Houses | Poise on Paper | Allure | Fitte) displays live org health badges and globally scopes KPIs, 12-month charts, OLAP cubes, orders, customers, damages, logs, and inquiries. |

| SA-03 | 4-Supabase Federation Sync | On boot and via Postgres Realtime subscriptions, pullAllOrgsIntoSuperadmin merges SKUs, sales facts, orders, damages, movements, tickets, customers, auth attempts, and security logs across all 3 house databases (with 300ms debounced upsert + anti-echo guard). |

| SA-04 | Read-Only Products & Inventory | Superadmin inspects all 148 synced SKUs, stock levels, low-stock flags, damages (8), and movements (27) without direct product CRUD or stock mutation buttons, preserving source-of-truth authority at each house. |

| SA-05 | PH Suppliers, PO Dispatch & Two-Way Restock Clearance | Lists 12 real Philippine suppliers (4 per house). Selecting a supplier card opens a streamlined PO modal with free-text product name input and custom admin note (no redundant supplier dropdown or call button). Organizations submit low-stock restock requests (stg_restock_requests); Superadmin dispatches the supplier PO and sends a confirmation notice back ("Cleared & Delivery Scheduled"). |

| SA-06 | PIN-Gated Account & Inquiry Governance | Safety PIN 111805 gates Create, Edit Password, Hold, Ban, Unlock, and Permanent Delete on subsidiary accounts (stg_org_accounts). Public storefront inquiries (stg_inquiries) filter by house with Reply/Archive actions. |

| SA-07 | ETL Cleaning & Interactive OLAP | Runs deduplication, COALESCE null checks, negative-price bounds, and date/region normalization; drives Dashboard KPIs, explicit Roll-Up, Drill-Down, Slice, Dice, and Pivot controls, ROLAP/MOLAP/HOLAP mode selectors, and CSV export. |




### 6.2 Poise on Paper Processes (Org 1 — Earl Ritche Rojas)

Customers browse 76 journaling SKUs across 8 categories, design custom covers inside the Custom Cover Studio, maintain a DB-trigger-capped 10-item favorites archive (enforce_wishlist_limit), pay ₱120 flat nationwide shipping (free only with a free_shipping voucher), apply promo vouchers, verify GCash proofs, earn Petal Points (10 pts per ₱399 spent, cap 500 pts), and manage addresses/returns/help tickets across the 10-tab My Paper Trail portal. Backstage, the 15-module ManagerConsole invokes 8 Postgres RPCs (place_order_tx, verify_gcash_payment_tx, log_damage_tx, receive_restock_tx, resolve_return_tx, adjust_customer_points_tx, track_public_order, run_warehouse_etl_tx) and streams mutations directly into Superadmin staging.


### 6.3 Allure Processes (Org 2 — Nica Panezalis)

Customers explore 50 beauty SKUs across 5 categories and 12 sub-categories with ingredient and usage tabs, qualify for free shipping at ₱1,500+, earn Allure Points (1 pt per ₱100 spent, cap 2,000 pts), verify orders, and raise support tickets. Managers run the 12-module /manager portal featuring a 5-stage Kanban fulfillment board, regional courier zone configuration, batch damage/stock adjustments, voucher management, and dual Realtime + HQ sync via supabaseSync.ts and superadminSync.ts.


### 6.4 Fitte Processes (Org 3 — Jaderic Saldua)

Customers browse editorial apparel across 5 lines (/shop), configure size/color in quick-add modals, save items to persistent Supabase wishlists, track a ₱2,500 free-shipping threshold bar inside the bag drawer, and execute server-validated checkout via place_order RPC. Managers operate the 12-module /studio/* suite handling stock adjustments, Kanban fulfillment, returns/damages, SKU CRUD, coupons, 2,000-pt rewards, PH shipping zones, and 5-strike 15-minute lockout monitoring with instant HQ push synchronization.

**Table 6.2 — Cross-Organization Operational Policy Comparison**

| Policy Dimension | Poise on Paper (Org 1) | Allure (Org 2) | Fitte (Org 3) | Superadmin HQ |

| --- | --- | --- | --- | --- |

| Shipping Rule | ₱120 flat (FREE only with free_shipping voucher) | Regional PH zones; FREE >= ₱1,500 | Regional PH zones; FREE >= ₱2,500 | Monitors consolidated shipping |

| Loyalty Earn & Cap | 10 pts / ₱399; max 500 pts; pts-only SKUs | 1 pt / ₱100; 100 pts = ₱50; max 2,000 pts | Point tier ledger; max 2,000 pts | Cross-org Customer 360 |

| Wishlist Guard | Strict max 10 (UI + DB trigger) | Unlimited persistent favorites | Persistent wishlist | N/A (Executive BI) |

| Lockout & Auth Gate | Express JWKS + 2FA + 5-strike (15m) | 5-strike (15m) + MFA | 5-strike (15m) + idle sign-out | 3-attempt / 5-hour lockout + Safety PIN 111805 |

| Procurement Flow | Sends restock notes -> receives PO clearance | Sends restock notes -> receives PO clearance | Sends restock notes -> receives PO clearance | 12 real PH suppliers -> PO + Note -> Notify back |




## 7. UX/UI Design of Every Organization (Including Superadmin)

Earlier documentation drafts incorrectly listed Next.js 16 and Silk Blush / Deep Plum tokens for the Superadmin Hub. In the actual live system, Superadmin is engineered with React 19, Vite, TypeScript, Tailwind CSS v4, and Framer Motion using the signature Holding Company palette: Soft Ivory (#FFF6F2), Warm Card (#FFFBF8), Blush (#FFDCE8), Powder Blue (#B6DFF8), Editorial Crimson (#AF1718), and Espresso Ink (#2A1216) paired with Playfair Display headings, Cinzel tracked subheadings, and Jost body typography.

**Table 7.1 — Verified UX/UI Design Tokens Across All 4 Portals**

| Portal | Verified Color Palette (Hex) | Typography Pair | Interactive Signature & Navigation Layout |

| --- | --- | --- | --- |

| Superadmin HQ (storefront) | Ivory (#FFF6F2), Card (#FFFBF8), Blush (#FFDCE8), Powder Blue (#B6DFF8), Crimson (#AF1718), Ink (#2A1216) | Playfair Display + Cinzel + Jost | Exact Crest/G Monogram SVG brand marks, single-screen animated login (/house-admin), non-scrolling sidebar with 13 modules (Dashboard, Products, Inventory, Suppliers, Sales, Orders, Customers, Inquiries, Users, Roles, Audit Logs, Reports, Settings), animated Choose House dropdown & live notification bell. |

| Poise on Paper | Paper Cream (#FEF5EE), Oxblood (#5E0A0A), Butter (#FFF9C7), Cobalt (#375AA4) | Yuji Mai + Lilex Mono/Sans | Tactile paper grid, interactive Custom Cover Studio, 10-tab My Paper Trail, 15-module ManagerConsole with 1-click Warehouse ETL. |

| Allure | Soft Cream (#FFF7FB), Plum (#702044), Deep Plum (#4E122D), Rose (#E86A9B), Sage (#A7B897) | Playfair Display + Montserrat | Arch category cards, fly-to-cart motion, ingredient tabs, fixed 240px plum 12-module /manager sidebar. |

| Fitte | Alabaster (#F8F5F0), Espresso (#2C221E), Terracotta (#C87D65), Rose (#E6B8BE), Sage (#7F8E7B) | Cormorant Garamond + Jost | Zero-border-radius square hairline grid storefront, sticky 68px bar, collapsible 12-module /studio sidebar. |



**Table 7.2 — Verified 13-Module Navigation Structure of Superadmin Hub (/house-admin/dashboard)**

| Superadmin Sidebar Group | Implemented Modules & Functional Scope |

| --- | --- |

| Executive | Dashboard (3-Year Filterable KPIs: Net Revenue, Profit, Orders, AOV, Low-Stock SKUs; interactive hoverable 12-month Revenue & Profit trend chart; house split & top SKUs). |

| Company (Operations) | Products (read-only 148 synced SKUs), Inventory (read-only house stock + Damages + Stock Movements), Suppliers (12 PH suppliers + PO modal + Org Restock Clearance), Sales (fact ledger), Orders (order timeline & MOP), Customers (cross-house patron orders), Inquiries (storefront house-filtered inquiry inbox). |

| Administration | Users (org accounts with Safety PIN 111805 Create/Reset/Hold/Ban/Unlock/Delete), Roles (holding-to-house permission matrix), Audit Logs (timestamped activity & 3-strike auth attempt logs). |

| Analytics & Config | Reports (Overview + Interactive OLAP Cube Explorer with Roll-Up, Drill-Down, Slice, Dice, Pivot, ROLAP/MOLAP/HOLAP, CSV + ETL & Warehouse tab), Settings (My Account session card, Log Out button, Security & Lockout rules). |




## 8. Entity Relationship Diagram (ERD) of Every Organization Including Superadmin

All four Supabase PostgreSQL schemas enforce relational integrity using normalized 3NF transactional tables (organizations 1..3) and partitioned stg_* staging entities (Superadmin HQ). Every diagram below uses crisp monochrome Crow's Foot notation with zero crossing connectors.

**Table 8.1 — Database Entity Inventory Across Superadmin and Three Organizations**

| Portal / Database Ref | Schema Scope | Core Entities Modeled |

| --- | --- | --- |

| Superadmin HQ (uyzsqiskbqtpljmyymhs) | 12 Live stg_* Tables | stg_store_settings, stg_org_accounts, stg_auth_logs, stg_activity_logs, stg_inquiries, stg_products (148), stg_sales_facts (843), stg_damages (8), stg_stock_movements (27), stg_suppliers (12), stg_purchase_orders (3), stg_restock_requests (3) |

| Poise on Paper (ozywlzksfnudzxlcxpum) | 25 Tables + 5 Views + 8 RPCs | profiles, staff_invites, customers, customer_addresses, vouchers, voucher_redemptions, orders, order_items, products, product_variants, wishlist_items (trigger <=10), cart_items, points_settings, points_transactions, inventory_movements, damage_records, return_requests, audit_logs |

| Allure (ygpawxazcrhxdfypijzw) | 16+ Tables + Realtime | categories (5), products (50), customers, favorites, coupons, coupon_usage, orders, order_items, shipping_zones, rewards_ledger, inventory_movements, return_damages, tickets, security_logs, fact_sales |

| Fitte (sfehxngzioipdluwqlyd) | 17 Tables + Realtime | profiles, login_attempts, security_logs, products (22), wishlists, cart_items, subscribers, orders, order_items, shipping_zones, coupons, customer_rewards, rewards_ledger, inventory_movements, return_damages, support_tickets, reviews |



![Figure 8.1 — Superadmin Executive Data Warehouse ERD (12 Live stg_* Tables, uyzsqiskbqtpljmyymhs)](diagrams/png/01_erd_superadmin.png)

*Figure 8.1 — Superadmin Executive Data Warehouse ERD (12 Live stg_* Tables, uyzsqiskbqtpljmyymhs)*

![Figure 8.2 — Poise on Paper Operational ERD (Org 1: ozywlzksfnudzxlcxpum)](diagrams/png/02_erd_poise.png)

*Figure 8.2 — Poise on Paper Operational ERD (Org 1: ozywlzksfnudzxlcxpum)*

![Figure 8.3 — Allure Operational ERD (Org 2: ygpawxazcrhxdfypijzw)](diagrams/png/03_erd_allure.png)

*Figure 8.3 — Allure Operational ERD (Org 2: ygpawxazcrhxdfypijzw)*

![Figure 8.4 — Fitte Operational ERD (Org 3: sfehxngzioipdluwqlyd)](diagrams/png/04_erd_fitte.png)

*Figure 8.4 — Fitte Operational ERD (Org 3: sfehxngzioipdluwqlyd)*


## 9. Data Flow Diagram (DFD) of Every Organization Including Superadmin

Each system boundary and internal data pipeline is decomposed cleanly in monochrome Gane-Sarson notation: sharp rectangles represent External Entities, rounded two-part boxes represent Processes, and open-right bars (D1–D6) represent persistent Data Stores. Unlike earlier conflicted drafts, Figure 9.2 accurately models Superadmin-specific entities (Superadmin/Owner, 3 Org Supabase DBs, 12 PH Suppliers, Public Storefront/BI) with zero crossing lines.

![Figure 9.1 — Superadmin Executive Hub Context Diagram (DFD Level 0)](diagrams/png/05_dfd0_superadmin.png)

*Figure 9.1 — Superadmin Executive Hub Context Diagram (DFD Level 0)*

![Figure 9.2 — Superadmin Executive Hub Data Flow Diagram (DFD Level 1)](diagrams/png/06_dfd1_superadmin.png)

*Figure 9.2 — Superadmin Executive Hub Data Flow Diagram (DFD Level 1)*

![Figure 9.3 — Poise on Paper (Org 1) Context Diagram (DFD Level 0)](diagrams/png/07_dfd0_poise.png)

*Figure 9.3 — Poise on Paper (Org 1) Context Diagram (DFD Level 0)*

![Figure 9.4 — Poise on Paper (Org 1) Data Flow Diagram (DFD Level 1)](diagrams/png/08_dfd1_poise.png)

*Figure 9.4 — Poise on Paper (Org 1) Data Flow Diagram (DFD Level 1)*

![Figure 9.5 — Allure (Org 2) Context Diagram (DFD Level 0)](diagrams/png/09_dfd0_allure.png)

*Figure 9.5 — Allure (Org 2) Context Diagram (DFD Level 0)*

![Figure 9.6 — Allure (Org 2) Data Flow Diagram (DFD Level 1)](diagrams/png/10_dfd1_allure.png)

*Figure 9.6 — Allure (Org 2) Data Flow Diagram (DFD Level 1)*

![Figure 9.7 — Fitte (Org 3) Context Diagram (DFD Level 0)](diagrams/png/11_dfd0_fitte.png)

*Figure 9.7 — Fitte (Org 3) Context Diagram (DFD Level 0)*

![Figure 9.8 — Fitte (Org 3) Data Flow Diagram (DFD Level 1)](diagrams/png/12_dfd1_fitte.png)

*Figure 9.8 — Fitte (Org 3) Data Flow Diagram (DFD Level 1)*


## 10. Data Management of Every Organization Including Superadmin


### 10.1 Federated Four-Database Architecture & ETL Cleansing

Operational transactions (OLTP) are physically isolated across three organization Supabase projects while analytical workloads (OLAP) execute inside the centralized Superadmin Data Warehouse (uyzsqiskbqtpljmyymhs). orgFederationSync.ts pulls live rows across both stg_* and native operational tables, enforces deduplication, prunes orphaned mock records, and keeps bidirectional Supabase Realtime listeners active.

![Figure 10.1 — End-to-End Federated 4-Supabase OLTP-to-Warehouse ETL Architecture](diagrams/png/13_etl_federated_architecture.png)

*Figure 10.1 — End-to-End Federated 4-Supabase OLTP-to-Warehouse ETL Architecture*

**Table 10.1 — Multi-Organization Data Management, Quality Rules & Access Policies**

| Portal / Entity | Data Ownership & Governance Policies | Cleansing, Security & Retention Controls |

| --- | --- | --- |

| Superadmin HQ (uyzsqiskbqtpljmyymhs) | 12 stg_* tables partitioned by org ("Poise on Paper", "Allure", "Fitte"); read-only enforcement on products & stock. | SELECT DISTINCT / PK dedup, COALESCE(discount, 0), unit_price >= 0 bounds, UPPER(TRIM(region)), Manila UTC+8 ISO dates, 3-attempt 5h lockout + PIN 111805. |

| Poise on Paper (ozywlzksfnudzxlcxpum) | 25 Postgres tables, 5 views, 8 RPCs, 21 Realtime tables; 76 SKUs. | enforce_wishlist_limit() trigger (max 10), place_order_tx server pricing (₱120 flat fee), Express JWKS RBAC, RA 10173 JSON user export. |

| Allure (ygpawxazcrhxdfypijzw) | 16+ Postgres tables across 50 beauty SKUs, 5 categories, 12 sub-categories. | Supabase RLS + Realtime across 12 modules, server-side threshold check (>= ₱1,500), 5-strike 15-min lockout + security_logs. |

| Fitte (sfehxngzioipdluwqlyd) | 17 Postgres tables across 22 apparel SKUs, wishlists, carts, Kanban orders. | place_order RPC price verification, >= ₱2,500 free shipping rule, 5-strike 15-min lockout in login_attempts + 15-min admin idle sign-out. |




## 11. Fact and Dimension Tables Using Snowflake and Galaxy Schema of Every Organization Including Superadmin


### 11.1 Dimensional Warehouse Specification & Bus Matrix

**Table 11.1 — Enterprise & Organizational Fact Table Definitions**

| Fact Table | Fact Type / Grain | Measures | Conformed Dimension Foreign Keys |

| --- | --- | --- | --- |

| FactSales | Transaction Fact (1 row per order line item) | qty, unit_price, discount, cost, gross_sales, net_revenue, profit, returned | date_key, product_key, customer_key, organization_key, promotion_key, payment_method_key |

| FactStockMovements & Snapshot | Transaction + Snapshot (1 row per delta / stock check) | delta, closing_stock, reorder_point, stock_valuation | date_key, product_key, organization_key, reason_key |

| FactProcurementPO (Superadmin) | Accumulating / Transaction Fact (1 row per PO dispatch) | qty, unit_cost, total_cost | product_key, supplier_key, organization (DD), po_number (DD) |

| FactPointsTransaction (Orgs) | Transaction Fact (1 row per loyalty event) | points_delta, balance_after | date_key, customer_key, tier_key |



**Table 11.2 — Conformed Enterprise Data Warehouse Bus Matrix**

| Conformed Dimension | FactSales | FactStockMovements | FactProcurementPO (HQ) | FactPointsTransaction (Orgs) | SCD Tracking |

| --- | --- | --- | --- | --- | --- |

| DimYear -> DimMonth -> DimDate | Yes | Yes | Degenerate Date | Yes | SCD Type 0 (Fixed Calendar) |

| DimOrganization (HQ) | Yes | Yes | Degenerate / Conformed | — | SCD Type 1 (Overwrite) |

| DimProduct -> DimProductType | Yes | Yes | Yes | — | SCD Type 2 (Versioned Price) |

| DimCustomer -> DimLocation | Yes | — | — | Yes | SCD Type 1 (City/Region) |

| DimPromotion / PaymentMethod | Yes | — | — | — | SCD Type 1 |

| DimMovementReason / DimSupplier | — | Yes (Reason) | Yes (Supplier) | — | SCD Type 1 |




### 11.2 Snowflake Schemas (Superadmin & All Three Organizations)

![Figure 11.1 — Snowflake Schema: Superadmin Executive Warehouse (All 3 Organizations)](diagrams/png/14_snowflake_superadmin.png)

*Figure 11.1 — Snowflake Schema: Superadmin Executive Warehouse (All 3 Organizations)*

![Figure 11.2 — Snowflake Schema: Poise on Paper (Org 1: Journaling Essentials)](diagrams/png/15_snowflake_poise.png)

*Figure 11.2 — Snowflake Schema: Poise on Paper (Org 1: Journaling Essentials)*

![Figure 11.3 — Snowflake Schema: Allure (Org 2: Skin Care & Beauty)](diagrams/png/16_snowflake_allure.png)

*Figure 11.3 — Snowflake Schema: Allure (Org 2: Skin Care & Beauty)*

![Figure 11.4 — Snowflake Schema: Fitte (Org 3: Boutique Apparel & Accessories)](diagrams/png/17_snowflake_fitte.png)

*Figure 11.4 — Snowflake Schema: Fitte (Org 3: Boutique Apparel & Accessories)*


### 11.3 Galaxy (Fact Constellation) Schemas (Superadmin & All Three Organizations)

![Figure 11.5 — Galaxy Schema (Fact Constellation): Superadmin Executive Hub](diagrams/png/18_galaxy_superadmin.png)

*Figure 11.5 — Galaxy Schema (Fact Constellation): Superadmin Executive Hub*

![Figure 11.6 — Galaxy Schema (Fact Constellation): Poise on Paper (Org 1)](diagrams/png/19_galaxy_poise.png)

*Figure 11.6 — Galaxy Schema (Fact Constellation): Poise on Paper (Org 1)*

![Figure 11.7 — Galaxy Schema (Fact Constellation): Allure (Org 2)](diagrams/png/20_galaxy_allure.png)

*Figure 11.7 — Galaxy Schema (Fact Constellation): Allure (Org 2)*

![Figure 11.8 — Galaxy Schema (Fact Constellation): Fitte (Org 3)](diagrams/png/21_galaxy_fitte.png)

*Figure 11.8 — Galaxy Schema (Fact Constellation): Fitte (Org 3)*


### 11.4 Paper Reconciliation & Live Verification Audit Log

Prior drafts submitted across the three organization folders contained mutual contradictions and stale mock descriptions. Table 11.3 documents all discrepancies resolved against the running 4-Supabase ecosystem.

**Table 11.3 — Cross-Paper Audit Discrepancy & Live System Alignment Matrix**

| Discrepancy Found in Draft Papers | Unified Live-Verified Resolution in Final Paper |

| --- | --- |

| Contradictory Org Numbering across Papers 1, 2, and 3 | Standardized uniformly across all sections and figures: Org 1 = Poise on Paper, Org 2 = Allure, Org 3 = Fitte, HQ = Superadmin. |

| Outdated Next.js 16 + Silk Blush (#F7E8F0) / Deep Plum palette claimed for Superadmin | Corrected to actual live React 19 + Vite + TypeScript + Tailwind v4 stack with Ivory (#FFF6F2), Blush (#FFDCE8), Powder Blue (#B6DFF8), Crimson (#AF1718), Ink (#2A1216) and Playfair Display / Cinzel / Jost typography. |

| Incorrect Superadmin 5-strike 15m lock / PII modal / HMAC claims | Updated to actual live 3-attempt / 5-hour lockout timer (/house-admin) + Safety PIN 111805 account CRUD gate + read-only catalog/inventory + 12 real PH suppliers + two-way restock clearance. |

| Missing live stg_suppliers, stg_purchase_orders, stg_restock_requests, stg_inquiries, stg_damages in Superadmin ERD | Modeled all 12 verified stg_* tables cleanly in Figure 8.1 and live staging metrics in Table 2.4 (148 SKUs, 843 facts, ₱2,677,640 net rev). |

| Copy-pasted CUSTOMER/COURIER labels on Superadmin DFD + literal \n in ETL box + crossing Galaxy connectors | Regenerated all 21 figures from scratch in crisp monochrome with non-intersecting orthogonal channels and verified editable .drawio companions. |


