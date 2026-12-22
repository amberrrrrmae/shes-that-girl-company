import {
  appendMasterAudit,
  fetchTableRows,
  newRequestId,
  SYSTEM_ADAPTERS,
  verifyAdminRequest,
} from '../_lib/adapters.mjs';

function mapAuthUser(u, adapter) {
  const bannedUntil = u.banned_until ? new Date(u.banned_until).getTime() : 0;
  const isBannedActive = bannedUntil > Date.now();
  const metaState = String(u.user_metadata?.account_state || '').toLowerCase();
  let status = 'Active';
  if (isBannedActive) {
    const yearsLeft = (bannedUntil - Date.now()) / (1000 * 60 * 60 * 24 * 365);
    status = metaState === 'locked' || yearsLeft < 1 ? 'Locked' : 'Banned';
  }
  const role =
    u.app_metadata?.role ||
    u.user_metadata?.role ||
    (String(u.email || '').includes('admin') || String(u.email || '').includes('studio') ? 'Manager' : 'Customer');

  return {
    id: u.id,
    systemId: adapter.id,
    systemName: adapter.name,
    username: u.user_metadata?.username || String(u.email || '').split('@')[0] || u.id.slice(0, 8),
    name: u.user_metadata?.full_name || u.user_metadata?.name || String(u.email || '').split('@')[0] || 'User',
    email: u.email || '—',
    role: String(role),
    status,
    bannedUntil: isBannedActive ? u.banned_until : null,
    registeredAt: u.created_at ? String(u.created_at).slice(0, 19).replace('T', ' ') : '—',
    lastLogin: u.last_sign_in_at ? String(u.last_sign_in_at).slice(0, 19).replace('T', ' ') : 'Never',
    emailConfirmed: Boolean(u.email_confirmed_at),
  };
}

async function listSystemUsers(adapter) {
  if (!adapter.url || !adapter.secret) {
    return { systemId: adapter.id, name: adapter.name, status: 'Failed', error: 'Not configured', users: [] };
  }
  try {
    const r = await fetch(`${adapter.url}/auth/v1/admin/users?page=1&per_page=100`, {
      headers: {
        apikey: adapter.secret,
        Authorization: `Bearer ${adapter.secret}`,
      },
    });
    if (!r.ok) {
      return { systemId: adapter.id, name: adapter.name, status: 'Failed', error: `HTTP ${r.status}`, users: [] };
    }
    const payload = await r.json();
    const users = (payload.users || []).map((u) => mapAuthUser(u, adapter));

    // Also attach profile counts / fallback metadata cleanly without passwords
    if (adapter.tables.customers === 'profiles') {
      const prof = await fetchTableRows(adapter, 'profiles', 'select=id,email,full_name,role');
      if (prof.ok) {
        for (const p of prof.rows) {
          const hit = users.find((u) => u.id === p.id || (p.email && u.email === p.email));
          if (hit) {
            if (p.full_name) hit.name = String(p.full_name);
            if (p.role) hit.role = String(p.role);
          }
        }
      }
    }

    return { systemId: adapter.id, name: adapter.name, status: 'Connected', users };
  } catch (err) {
    return {
      systemId: adapter.id,
      name: adapter.name,
      status: 'Failed',
      error: err instanceof Error ? err.message : 'Network error',
      users: [],
    };
  }
}

export default async function handler(req, res) {
  if (req.method === 'GET') {
    const auth = await verifyAdminRequest(req);
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error, requestId: auth.requestId });

    const sysParam = String(req.query?.system || 'all');
    const targets =
      sysParam === 'all'
        ? Object.values(SYSTEM_ADAPTERS)
        : SYSTEM_ADAPTERS[sysParam]
        ? [SYSTEM_ADAPTERS[sysParam]]
        : [];

    if (!targets.length) return res.status(400).json({ error: 'Unknown system parameter' });

    const results = await Promise.all(targets.map(listSystemUsers));
    const accounts = results.flatMap((r) => r.users);
    return res.status(200).json({
      systems: results.map(({ systemId, name, status, error, users }) => ({
        systemId,
        name,
        status,
        error,
        count: users.length,
      })),
      accounts,
    });
  }

  if (req.method === 'POST') {
    const auth = await verifyAdminRequest(req, { requirePin: true });
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error, requestId: auth.requestId });

    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    const { systemId, action, userId, email, password, fullName, role, reason } = body;
    const adapter = SYSTEM_ADAPTERS[systemId];
    const requestId = newRequestId();

    if (!adapter || !adapter.url || !adapter.secret) {
      return res.status(400).json({ ok: false, requestId, remoteResult: 'FAILURE', error: 'Invalid or unconfigured destination system' });
    }

    const headers = {
      apikey: adapter.secret,
      Authorization: `Bearer ${adapter.secret}`,
      'Content-Type': 'application/json',
    };

    let remoteRes;
    let actionLabel = '';
    let targetDesc = email || userId || 'unknown';

    try {
      if (action === 'create') {
        if (!email || !password || String(password).length < 6) {
          return res.status(400).json({ ok: false, requestId, remoteResult: 'FAILURE', error: 'Valid email and password (min 6 chars) required' });
        }
        actionLabel = 'CREATE EXTERNAL ACCOUNT';
        const rawRole = String(role || 'Customer').trim();
        const safeRole =
          adapter.id === 'sys2'
            ? /admin|manager/i.test(rawRole)
              ? 'admin'
              : 'customer'
            : rawRole;
        remoteRes = await fetch(`${adapter.url}/auth/v1/admin/users`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            email: String(email).trim(),
            password: String(password),
            email_confirm: true,
            user_metadata: { full_name: fullName || String(email).split('@')[0], role: safeRole, account_state: 'active' },
            app_metadata: { role: safeRole },
          }),
        });
      } else if (action === 'reset_password') {
        if (!userId && !email) {
          return res.status(400).json({ ok: false, requestId, remoteResult: 'FAILURE', error: 'Target userId or email required' });
        }
        actionLabel = 'RESET EXTERNAL PASSWORD';
        if (password && String(password).length >= 6 && userId) {
          remoteRes = await fetch(`${adapter.url}/auth/v1/admin/users/${encodeURIComponent(userId)}`, {
            method: 'PUT',
            headers,
            body: JSON.stringify({
              password: String(password),
              user_metadata: { force_password_change: true, last_reset_by: auth.email },
            }),
          });
        } else {
          remoteRes = await fetch(`${adapter.url}/auth/v1/admin/generate_link`, {
            method: 'POST',
            headers,
            body: JSON.stringify({ type: 'recovery', email: String(email) }),
          });
        }
      } else if (action === 'lock') {
        if (!userId) return res.status(400).json({ ok: false, requestId, remoteResult: 'FAILURE', error: 'userId required' });
        actionLabel = 'LOCK EXTERNAL ACCOUNT';
        remoteRes = await fetch(`${adapter.url}/auth/v1/admin/users/${encodeURIComponent(userId)}`, {
          method: 'PUT',
          headers,
          body: JSON.stringify({
            ban_duration: '24h',
            user_metadata: { account_state: 'locked', lock_reason: reason || 'Administrative lock' },
          }),
        });
      } else if (action === 'unlock') {
        if (!userId) return res.status(400).json({ ok: false, requestId, remoteResult: 'FAILURE', error: 'userId required' });
        actionLabel = 'UNLOCK EXTERNAL ACCOUNT';
        remoteRes = await fetch(`${adapter.url}/auth/v1/admin/users/${encodeURIComponent(userId)}`, {
          method: 'PUT',
          headers,
          body: JSON.stringify({
            ban_duration: 'none',
            user_metadata: { account_state: 'active', lock_reason: null },
          }),
        });
      } else if (action === 'ban') {
        if (!userId) return res.status(400).json({ ok: false, requestId, remoteResult: 'FAILURE', error: 'userId required' });
        actionLabel = 'BAN EXTERNAL ACCOUNT';
        remoteRes = await fetch(`${adapter.url}/auth/v1/admin/users/${encodeURIComponent(userId)}`, {
          method: 'PUT',
          headers,
          body: JSON.stringify({
            ban_duration: '876000h',
            user_metadata: { account_state: 'banned', ban_reason: reason || 'Administrative ban' },
          }),
        });
      } else if (action === 'unban') {
        if (!userId) return res.status(400).json({ ok: false, requestId, remoteResult: 'FAILURE', error: 'userId required' });
        actionLabel = 'UNBAN EXTERNAL ACCOUNT';
        remoteRes = await fetch(`${adapter.url}/auth/v1/admin/users/${encodeURIComponent(userId)}`, {
          method: 'PUT',
          headers,
          body: JSON.stringify({
            ban_duration: 'none',
            user_metadata: { account_state: 'active', ban_reason: null },
          }),
        });
      } else if (action === 'delete') {
        if (!userId) return res.status(400).json({ ok: false, requestId, remoteResult: 'FAILURE', error: 'userId required' });
        actionLabel = 'DELETE EXTERNAL ACCOUNT';
        remoteRes = await fetch(`${adapter.url}/auth/v1/admin/users/${encodeURIComponent(userId)}`, {
          method: 'DELETE',
          headers,
        });
      } else {
        return res.status(400).json({ ok: false, requestId, remoteResult: 'FAILURE', error: `Unsupported action: ${action}` });
      }

      const data = await remoteRes.json().catch(() => ({}));
      const remoteResult = remoteRes.ok ? 'SUCCESS' : 'FAILURE';
      const resolvedEmail = data?.user?.email || data?.email || targetDesc;

      await appendMasterAudit({
        actor: auth.email,
        org: adapter.name,
        action: actionLabel,
        detail: `Destination: ${adapter.label} | Target: ${resolvedEmail} | Reason: ${reason || 'Administrative action'} | Remote result: ${remoteResult} | RequestId: ${requestId}`,
        category: 'Auth',
      });

      if (!remoteRes.ok) {
        return res.status(remoteRes.status).json({
          ok: false,
          requestId,
          remoteResult: 'FAILURE',
          error: data?.msg || data?.message || data?.error_description || `Remote HTTP ${remoteRes.status}`,
        });
      }

      const updatedUser = data?.user || (data?.id ? data : null);
      return res.status(200).json({
        ok: true,
        requestId,
        remoteResult: 'SUCCESS',
        systemId: adapter.id,
        action,
        targetAccount: resolvedEmail,
        account: updatedUser ? mapAuthUser(updatedUser, adapter) : null,
      });
    } catch (err) {
      await appendMasterAudit({
        actor: auth.email,
        org: adapter.name,
        action: actionLabel || 'REMOTE ACCOUNT OP',
        detail: `Destination: ${adapter.label} | Target: ${targetDesc} | Remote result: FAILURE | Error: ${err instanceof Error ? err.message : 'Network failure'} | RequestId: ${requestId}`,
        category: 'Auth',
      });
      return res.status(502).json({
        ok: false,
        requestId,
        remoteResult: 'FAILURE',
        error: err instanceof Error ? err.message : 'Remote connection error',
      });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
