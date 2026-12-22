import crypto from 'node:crypto';

export const SAFETY_PIN = process.env.ADMIN_SAFETY_PIN || '';

export const SYSTEM_ADAPTERS = {
  sys1: {
    id: 'sys1',
    name: 'Poise on Paper',
    label: 'System 1 · Poise on Paper',
    storefrontUrl: 'https://poiseonpaper-ph.vercel.app',
    url: process.env.VITE_POISE_SUPABASE_URL || '',
    secret: process.env.POISE_SUPABASE_SECRET_KEY || '',
    publishable: process.env.VITE_POISE_SUPABASE_KEY || '',
    tables: {
      products: 'stg_products',
      customers: 'customers',
      inventory: 'inventory_movements',
      salesHistory: 'stg_sales_facts',
      orders: 'orders',
      activityLogs: 'audit_logs',
      loginAttempts: 'login_attempts',
      coupons: 'vouchers',
      shipping: 'shipping_zones',
      rewards: 'points_transactions',
      support: 'support_tickets',
      returns: 'stg_damages',
      reviews: 'reviews',
      restockRequests: 'stg_restock_requests',
      inquiries: 'stg_inquiries',
    },
  },
  sys2: {
    id: 'sys2',
    name: 'Allure',
    label: 'System 2 · Allure',
    storefrontUrl: 'https://allure-ph.vercel.app',
    url: process.env.VITE_ALLURE_SUPABASE_URL || '',
    secret: process.env.ALLURE_SUPABASE_SECRET_KEY || '',
    publishable: process.env.VITE_ALLURE_SUPABASE_KEY || '',
    tables: {
      products: 'stg_products',
      customers: 'customers',
      inventory: 'inventory_movements',
      salesHistory: 'stg_sales_facts',
      orders: 'orders',
      activityLogs: 'security_logs',
      loginAttempts: 'login_attempts',
      coupons: 'coupons',
      shipping: 'shipping_zones',
      rewards: 'rewards_ledger',
      support: 'tickets',
      returns: 'return_damages',
      reviews: null,
      restockRequests: 'stg_restock_requests',
      inquiries: 'stg_inquiries',
    },
  },
  sys3: {
    id: 'sys3',
    name: 'Fitte',
    label: 'System 3 · Fitte',
    storefrontUrl: 'https://fitte-omega.vercel.app',
    url: process.env.VITE_FITTE_SUPABASE_URL || '',
    secret: process.env.FITTE_SUPABASE_SECRET_KEY || '',
    publishable: process.env.VITE_FITTE_SUPABASE_KEY || '',
    tables: {
      products: 'stg_products',
      customers: 'profiles',
      inventory: 'stg_stock_movements',
      salesHistory: 'stg_sales_facts',
      orders: 'orders',
      activityLogs: 'security_logs',
      loginAttempts: 'login_attempts',
      coupons: 'coupons',
      shipping: 'shipping_zones',
      rewards: 'rewards_ledger',
      support: 'support_tickets',
      returns: 'return_damages',
      reviews: 'reviews',
      restockRequests: 'stg_restock_requests',
      inquiries: 'stg_inquiries',
    },
  },
};

export function findAdapterByOrgName(orgName) {
  return Object.values(SYSTEM_ADAPTERS).find(
    (a) => a.name.toLowerCase() === String(orgName || '').trim().toLowerCase()
  );
}

export function getHqConfig() {
  return {
    url: process.env.VITE_SUPABASE_URL || '',
    secret: process.env.SUPABASE_SECRET_KEY || '',
  };
}

export function manilaNow() {
  const now = new Date();
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const parts = Object.fromEntries(fmt.formatToParts(now).map((p) => [p.type, p.value]));
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    timestamp: `${parts.hour}:${parts.minute}:${parts.second}`,
    full: `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}:${parts.second}`,
  };
}

export function newRequestId() {
  return `REQ-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
}

export async function appendMasterAudit({ actor, org, action, detail, category = 'Auth' }) {
  const hq = getHqConfig();
  if (!hq.url || !hq.secret) return;
  const { date, timestamp } = manilaNow();
  const id = `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  try {
    await fetch(`${hq.url}/rest/v1/stg_activity_logs`, {
      method: 'POST',
      headers: {
        apikey: hq.secret,
        Authorization: `Bearer ${hq.secret}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify([
        {
          id,
          date,
          timestamp,
          actor: actor || 'admin@shesthatgirlco.com',
          org: org || "She's That Girl Co.",
          action,
          detail,
          category,
        },
      ]),
    });
  } catch {
    // non-fatal if log write temporarily fails
  }
}

export async function verifyAdminRequest(req, { requirePin = false } = {}) {
  const authHeader = String(req.headers['authorization'] || req.headers['Authorization'] || '').trim();
  const pin = String(req.headers['x-safety-pin'] || '').trim();
  const hq = getHqConfig();

  if (!authHeader.toLowerCase().startsWith('bearer ')) {
    const reqId = newRequestId();
    await appendMasterAudit({
      actor: 'anonymous',
      org: "She's That Girl Co.",
      action: 'UNAUTHORIZED ACCESS ATTEMPT',
      detail: `Blocked ${req.method} ${req.url} (missing Bearer token) | RequestId: ${reqId} | Remote result: FAILURE`,
      category: 'Auth',
    });
    return { ok: false, status: 401, error: 'Missing Authorization Bearer token', requestId: reqId };
  }

  const token = authHeader.slice(7).trim();
  if (!token || !hq.url || !hq.secret) {
    const reqId = newRequestId();
    return { ok: false, status: 401, error: 'Invalid or unconfigured auth verification', requestId: reqId };
  }

  let user = null;
  try {
    const uRes = await fetch(`${hq.url}/auth/v1/user`, {
      headers: {
        apikey: hq.secret,
        Authorization: `Bearer ${token}`,
      },
    });
    if (!uRes.ok) {
      const reqId = newRequestId();
      await appendMasterAudit({
        actor: 'anonymous',
        org: "She's That Girl Co.",
        action: 'UNAUTHORIZED ACCESS ATTEMPT',
        detail: `Blocked ${req.method} ${req.url} (invalid/expired JWT, HTTP ${uRes.status}) | RequestId: ${reqId} | Remote result: FAILURE`,
        category: 'Auth',
      });
      return { ok: false, status: 401, error: 'Invalid or expired session token', requestId: reqId };
    }
    user = await uRes.json();
  } catch {
    const reqId = newRequestId();
    return { ok: false, status: 502, error: 'Auth verification failed', requestId: reqId };
  }

  const email = String(user?.email || '').trim().toLowerCase();
  let authorized = String(user?.app_metadata?.role || '').toLowerCase() === 'superadmin';
  if (!authorized && email) {
    try {
      const r = await fetch(
        `${hq.url}/rest/v1/stg_org_accounts?email=eq.${encodeURIComponent(email)}&select=role,status&limit=1`,
        {
          headers: {
            apikey: hq.secret,
            Authorization: `Bearer ${hq.secret}`,
          },
        }
      );
      const rows = await r.json();
      if (Array.isArray(rows) && rows[0]?.role === 'Superadmin' && rows[0]?.status === 'active') {
        authorized = true;
      }
    } catch {
      // fallback false
    }
  }

  if (!authorized) {
    const reqId = newRequestId();
    await appendMasterAudit({
      actor: email || 'anonymous',
      org: "She's That Girl Co.",
      action: 'UNAUTHORIZED ACCESS ATTEMPT',
      detail: `Blocked ${req.method} ${req.url} (insufficient role) | RequestId: ${reqId} | Remote result: FAILURE`,
      category: 'Auth',
    });
    return { ok: false, status: 403, error: 'Unauthorized administrator account', requestId: reqId };
  }

  if (requirePin && (!SAFETY_PIN || pin !== SAFETY_PIN)) {
    const reqId = newRequestId();
    await appendMasterAudit({
      actor: email,
      org: "She's That Girl Co.",
      action: 'UNAUTHORIZED PIN ATTEMPT',
      detail: `Blocked privileged action without valid Safety PIN | RequestId: ${reqId} | Remote result: FAILURE`,
      category: 'Auth',
    });
    return { ok: false, status: 403, error: 'Valid Safety PIN required for remote account mutation', requestId: reqId };
  }

  return { ok: true, email };
}

export async function probeTable(adapter, table) {
  if (!adapter.url || !adapter.secret || !table) {
    return { status: 'Unsupported', count: null, error: 'No endpoint or table configured' };
  }
  const start = Date.now();
  try {
    const r = await fetch(`${adapter.url}/rest/v1/${table}?select=*&limit=1`, {
      headers: {
        apikey: adapter.secret,
        Authorization: `Bearer ${adapter.secret}`,
        Prefer: 'count=exact',
      },
    });
    const ms = Date.now() - start;
    if (r.status === 404) {
      return { status: 'Unsupported', count: null, latencyMs: ms, error: `Table ${table} not found` };
    }
    if (!r.ok) {
      return { status: 'Failed', count: null, latencyMs: ms, error: `HTTP ${r.status}` };
    }
    const cr = r.headers.get('content-range') || '';
    const totalStr = cr.includes('/') ? cr.split('/')[1] : '';
    const count = totalStr && totalStr !== '*' ? Number(totalStr) : null;
    return { status: 'Connected', count, latencyMs: ms };
  } catch (err) {
    return { status: 'Failed', count: null, error: err instanceof Error ? err.message : 'Network error' };
  }
}

export async function fetchTableRows(adapter, table, query = 'select=*&limit=200') {
  if (!adapter.url || !adapter.secret || !table) return { ok: false, rows: [], unsupported: true };
  try {
    const r = await fetch(`${adapter.url}/rest/v1/${table}?${query}`, {
      headers: {
        apikey: adapter.secret,
        Authorization: `Bearer ${adapter.secret}`,
      },
    });
    if (r.status === 404) return { ok: false, rows: [], unsupported: true };
    if (!r.ok) return { ok: false, rows: [], error: `HTTP ${r.status}` };
    const rows = await r.json();
    return { ok: true, rows: Array.isArray(rows) ? rows : [] };
  } catch (err) {
    return { ok: false, rows: [], error: err instanceof Error ? err.message : 'Network error' };
  }
}
