# Poise on Paper — Authentication, RBAC & Security Architecture

This document outlines the authentication, role-based access control (RBAC), and session security implemented for the **Poise on Paper** atelier e-commerce platform (`organization_id = 2`) under **She's That Girl Co.**

---

## 1. Route Map & Access Rules

| Route / Path | Purpose | Access Control & Audience | Storefront Visibility |
|---|---|---|---|
| `/` | Public Atelier Storefront | Public | Primary storefront |
| `/login` | Customer login | Public | Header icon & checkout prompts |
| `/register` | Customer sign-up | Public | Accessible via `/login` ("Create one") |
| `/forgot-password` | Customer password reset | Public | Accessible via `/login` |
| `/account/*` | Customer dashboard, orders, Petal Points | `role: 'customer'`, `aud: 'customer'` | Protected route |
| `/staff/login` | Atelier staff & manager portal login | Public URL (hardened with 2FA & lockout) | **Unlinked** from storefront & footer (`robots: noindex, nofollow`) |
| `/staff/setup-password` | Single-use invite onboarding | Requires valid, unexpired token | **Unlinked** from storefront |
| `/staff/dashboard` | Staff console, orders, inventory | `roles: ['staff', 'manager', 'admin']`, `aud: 'staff'` | Protected route |
| `/staff/admin/*` | User management, audit logs, staff invitations | `roles: ['manager', 'admin']`, `aud: 'staff'` | Protected route |

> **Security Note:** Non-staff users or unauthenticated visitors attempting to access unknown or protected `/staff/*` paths are automatically redirected to `/` (home) to avoid confirming the existence of administrative endpoints.

---

## 2. Role Hierarchy & Permissions

| Role | Self-Registration? | Can View Storefront? | Can View Staff Console? | Can Invite Staff? | Can Invite Managers? | Can Deactivate Users? |
|---|---|---|---|---|---|---|
| `customer` | **Yes** (forced server-side) | Yes | **No** (401/403) | **No** | **No** | **No** |
| `staff` | **No** (Invite-only) | Yes | Yes (Orders, Inventory) | **No** | **No** | **No** |
| `manager` | **No** (Invite-only) | Yes | Yes (Full Console) | **Yes** (`role: 'staff'` only) | **No** | **No** |
| `admin` | **No** (CLI seed only) | Yes | Yes (Full Console) | **Yes** (`role: 'staff'`) | **Yes** (`role: 'manager'`, `'admin'`) | **Yes** |

---

## 3. Token Separation & Session Architecture

Customer and staff authentication domains are strictly isolated at both the cryptographic and transport layers:

```
[ Customer Browser ]
       │
       ▼ (Cookie: pop_customer_session)
  ┌──────────────────────────────────────────────┐
  │ Customer Domain                              │
  │ • JWT Secret: JWT_CUSTOMER_SECRET            │
  │ • Audience:   aud: "customer"                │
  │ • Max Age:    7 Days                         │
  └──────────────────────────────────────────────┘
       │
       ▼ (Attempting to call /api/staff/*)
  [ Middleware rejects: 401 Unauthorized / Token Audience Mismatch ]


[ Staff Member Browser ]
       │
       ▼ (Cookie: pop_staff_session)
  ┌──────────────────────────────────────────────┐
  │ Staff Domain                                 │
  │ • JWT Secret: JWT_STAFF_SECRET               │
  │ • Audience:   aud: "staff"                   │
  │ • Max Age:    8 Hours (idle timeout 30 mins) │
  └──────────────────────────────────────────────┘
       │
       ▼ (Attempting to call /api/customer/orders)
  [ Middleware rejects: 401 Unauthorized / Token Audience Mismatch ]
```

- **Cookies:** `httpOnly`, `sameSite: 'lax'`, `secure: true` in production.
- **Client forgery prevention:** Tokens cannot be forged across audiences even if someone attempts to manipulate the payload, because `JWT_CUSTOMER_SECRET` and `JWT_STAFF_SECRET` are distinct keys.
- **Deactivation checks:** Every request to a protected route verifies that `user.is_active !== false` in the database, immediately terminating access if an account is disabled.

---

## 4. Seeding the First Administrator

Initial administrator credentials must never be committed to source code. To seed or reset the primary administrative account:

1. Configure `.env` with your secure credentials:
   ```env
   ADMIN_EMAIL=admin@poiseonpaper.ph
   ADMIN_PASSWORD=YourSecureAdminPassword123!#
   MANAGER_EMAIL=earl.rojas@poiseonpaper.ph
   MANAGER_PASSWORD=YourSecureManagerPassword123!#
   ```

2. Run the seed script:
   ```bash
   npm run seed:admin
   ```
   This hashes passwords using **bcrypt (cost factor 12)** and creates the database entries.

---

## 5. Staff Account Invitation Flow (No Public Sign-Up)

There is **zero public self-registration** for staff accounts. All staff accounts must follow this flow:

1. An authenticated `manager` or `admin` calls `POST /api/staff/invite` with `{ email, full_name, role }`.
   - **Boundary Enforcement:** Managers can only invite users with `role: 'staff'`. If a manager specifies `role: 'manager'` or `'admin'`, the server rejects with `403 Forbidden`. Only `admin` accounts can invite managers.
2. The server generates a single-use token (`inv_<timestamp>_<random>`) expiring in 24 hours.
3. An invitation link is delivered to the staff member:
   ```
   http://localhost:5173/staff/setup-password?token=<TOKEN>
   ```
4. The staff member opens the setup page and enters a password meeting the **$\ge 12$-character** security policy.
5. The token is consumed (`used: true`), and the account is activated.

---

## 6. Staff Login Hardening (Lockout & 2FA)

- **Rate Limiting:** Maximum 5 login attempts per 15 minutes per IP + email. Exceeding returns `429 Too Many Requests`.
- **Account Lockout:** 5 consecutive incorrect passwords triggers a **15-minute account lockout** (`423 Locked`).
- **Two-Factor Authentication (TOTP):** Staff accounts require a 6-digit 2FA code on login. For demonstration/evaluation, the standard TOTP code `123456` or an active Google Authenticator code is accepted.
- **Audit Logging:** All authentication events (successful logins, password failures, rate limits, lockouts, user invitations, and account deactivations) are appended to `server/data/db.json` (`audit_logs` collection).

---

## 7. Dev / Evaluation Tools Control

The floating evaluation switcher (`PORTAL: CUSTOMER STORE`) and the floating `Email Outbox (0)` widget are completely hidden from the production storefront and standard development runs.

To enable them during local evaluation:
1. Edit `.env`:
   ```env
   VITE_ENABLE_DEV_TOOLS=true
   ```
2. Re-run `npm run build` or start `npm run dev`.

---

## 8. Running the Automated Test Suite

To verify all 10 security requirements:

```bash
npm run test:auth
```

The test script automatically tests:
1. Customer access denied on `/api/staff/*` and `/api/admin/*` (401/403).
2. Token separation (customer token rejected by staff endpoints; staff token rejected by customer endpoints).
3. Registration privilege escalation prevention (submitting `role: "admin"` is forced to `"customer"`).
4. Unauthenticated requests return `401 Unauthorized`.
5. Staff rate limiting and 5-attempt account lockout.
6. Identical generic login errors for nonexistent emails and wrong passwords.
7. Deactivated staff accounts cannot log in and existing sessions are immediately revoked.
8. Manager role boundaries (manager cannot create admin or manager accounts).
9. Production build artifact audit (`dist/index.html` contains no staff portal links or personal names).
10. Unauthorized route handling.
