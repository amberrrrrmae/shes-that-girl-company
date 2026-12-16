import { fetchTableRows, SYSTEM_ADAPTERS, verifyAdminRequest } from '../_lib/adapters.mjs';

function normalizeExternalEvent(row, sourceSystem, sourceTable) {
  const ts = String(row.created_at || row.timestamp || row.attempted_at || row.date || '');
  const datePart = ts ? ts.slice(0, 10) : String(row.date || '—');
  const timePart = ts.includes('T') ? ts.slice(11, 19) : String(row.time || ts.slice(11, 19) || '00:00:00');
  const eventType = String(
    row.action || row.event_type || row.event || (sourceTable === 'login_attempts' ? (row.success ? 'LOGIN_SUCCESS' : 'LOGIN_FAILED') : 'ACTIVITY')
  );
  const actor = String(row.actor_email || row.user_email || row.email || row.actor || 'System');
  const detail = String(
    row.details || row.detail || row.message || row.reason || (row.ip_address ? `IP ${row.ip_address}` : `${sourceTable} event`)
  );
  const status = String(
    row.severity || row.status || (typeof row.success === 'boolean' ? (row.success ? 'Success' : 'Failed') : 'Recorded')
  );

  return {
    id: `${sourceSystem.id}-${sourceTable}-${String(row.id || `${ts}-${actor}`)}`,
    sourceEventId: String(row.id || '—'),
    sourceSystemId: sourceSystem.id,
    sourceSystemName: sourceSystem.name,
    sourceTable,
    date: datePart,
    timestamp: timePart,
    sortKey: ts || datePart,
    eventType,
    actor,
    status,
    detail,
  };
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const auth = await verifyAdminRequest(req);
  if (!auth.ok) {
    return res.status(auth.status).json({ error: auth.error, requestId: auth.requestId });
  }

  const sysParam = String(req.query?.system || 'all');
  const targets =
    sysParam === 'all'
      ? Object.values(SYSTEM_ADAPTERS)
      : SYSTEM_ADAPTERS[sysParam]
      ? [SYSTEM_ADAPTERS[sysParam]]
      : [];

  if (!targets.length) return res.status(400).json({ error: 'Unknown system parameter' });

  const perSystem = await Promise.all(
    targets.map(async (adapter) => {
      const [actRes, loginRes] = await Promise.all([
        fetchTableRows(adapter, adapter.tables.activityLogs, 'select=*&limit=150'),
        fetchTableRows(adapter, adapter.tables.loginAttempts, 'select=*&limit=150'),
      ]);

      const events = [
        ...(actRes.ok ? actRes.rows.map((r) => normalizeExternalEvent(r, adapter, adapter.tables.activityLogs)) : []),
        ...(loginRes.ok ? loginRes.rows.map((r) => normalizeExternalEvent(r, adapter, adapter.tables.loginAttempts)) : []),
      ];

      return {
        systemId: adapter.id,
        name: adapter.name,
        activityStatus: actRes.ok ? 'Connected' : actRes.unsupported ? 'Unsupported' : 'Failed',
        loginAttemptsStatus: loginRes.ok ? 'Connected' : loginRes.unsupported ? 'Unsupported' : 'Failed',
        events,
      };
    })
  );

  const logs = perSystem.flatMap((s) => s.events).sort((a, b) => (a.sortKey < b.sortKey ? 1 : -1));
  return res.status(200).json({
    systems: perSystem.map(({ events, ...meta }) => ({ ...meta, count: events.length })),
    logs,
  });
}
