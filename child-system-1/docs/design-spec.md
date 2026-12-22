# Atelier Backstage — Design Specification

## 1. Design Tokens (CSS Variables)

### Light Theme
- `canvas`: `#FBFAF4` (warm off-white page background)
- `surface`: `#FFFFFF` (cards, sidebar, top bar)
- `surface-subtle`: `#F5F4EA` (hover fills, chips, inset panels)
- `hairline`: `#ECEBDA` (1px borders and dividers)
- `hairline-strong`: `#DDDCC5` (input and control borders)
- `ink`: `#2C1C1D` (primary text — near-black warm burgundy)
- `ink-muted`: `#796967` (secondary text)
- `ink-faint`: `#A99C98` (labels, meta, placeholders)
- `primary`: `#671012` (deep burgundy — primary actions, active nav)
- `primary-hover`: `#4F0B0D`
- `primary-soft`: `#F6E9EA` (active nav fill, avatar fill)
- `on-primary`: `#FCF9F3` (cream text on burgundy)
- `cobalt`: `#3B5DAA` (links, focus rings, informational)
- `cobalt-soft`: `#E7EEF8`
- `success`: `#307E51` (soft `#EAF3EC`)
- `warning`: `#B77A1F` (soft `#FBF1DE`)
- `danger`: `#B32318` (soft `#FBEDEB`)
- `chart series`: `#3B5DAA`, `#671012`, `#307E51`, `#B77A1F`, `#C97290`

### Dark Theme (Toggle in Top Bar)
- `canvas`: `#15100E` · `surface`: `#1D1716` · `surface-subtle`: `#261F1C` · `hairline`: `#2E2724`
- `ink`: `#F2EDE7` · `ink-muted`: `#A79A92` · `ink-faint`: `#756A64`
- `primary`: `#E7A9AD` · `primary-soft`: `#3A2325` · `cobalt`: `#8FAEE6` · `cobalt-soft`: `#1E2739`
- `success`: `#6FBF92` · `warning`: `#E0A85A` · `danger`: `#E4796F`

### Radii, Borders & Shadows
- Radii: `6px` (small controls, menu items), `10px` (default: cards, inputs, buttons, panels), `14px` max (large overlays), `999px` pills only.
- Borders: `1px` hairline everywhere. No `2px` borders except focus rings.
- Shadows: `soft: 0 1px 2px rgba(44,28,29,0.04)`, `lift: 0 12px 32px -16px rgba(44,28,29,0.22), 0 2px 6px rgba(44,28,29,0.04)` (overlays/menus only).
- No gradients except `12% -> 0%` chart area fill.

## 2. Typography
- UI font: `Inter` (`400/500/600/700`), base `14px`, `line-height: 1.5`, `letter-spacing: -0.01em` on headings.
- Display font: `Fraunces` ONLY for sidebar logo `"P"` glyph.
- Mono font: `JetBrains Mono` for `⌘K` hints and codes only.
- Scale: `10px` group labels, `11px` meta/deltas, `12px` th/labels, `12.5px` dense/nav, `13px` UI/buttons, `13.5px` inputs, `15px` card titles, `17px` drawer/modal titles, `24px` page titles, `28px` KPI numbers (`tabular-nums`).

## 3. App Shell
- **Sidebar (`>=768px`)**: Fixed, `248px` expanded / `64px` collapsed (`localStorage`), `100dvh`, `overflow: hidden`, white `#FFFFFF`, `1px` right border `#ECEBDA`, `z-40`. Structure: `aside > header + nav + footer`. Must NEVER scroll (`nav { overflow: hidden }`, `row-h = min(30px, calc((100dvh - 52px - 56px - 110px) / 13))`, `<=700px` hides group labels, `<=560px` rows `24px`).
- **13 Navigation Items (5 Groups)**:
  - Overview: Dashboard
  - Commerce: Products & catalog · Inventory & stock · Orders & gift cards · Shipping (J&T) · Coupons & vouchers
  - People: Customers · Rewards & credits · Service desk
  - Insights: Reports & P&L · Analytics
  - System: Security center · Settings & admin
- **Footer**: Pinned `40px` profile row (always visible, no logout icon in sidebar).
- **Top Bar**: `56px` sticky top-0 `z-30`, white 80% opacity + `12px` blur, `1px` hairline bottom. Left: breadcrumb (`11.5px` ink-faint). Center: `36px` search bar (`max-w-[448px]`, `⌘K`). Right cluster: **ONLY 3 controls** — notifications bell (`6px` burgundy dot), theme toggle, and `36px` avatar.
- **Content Area**: `max-width: 1280px` centered, `16px / 24px / 32px` horizontal padding, `400ms cubic-bezier(0.16, 1, 0.3, 1)` `6px` upward fade.

## 4. Hard Rules
- Apply visual tokens only; preserve all existing data, auth, routes, and logic.
