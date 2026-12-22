import {
  appendMasterAudit,
  fetchTableRows,
  findAdapterByOrgName,
  getHqConfig,
  manilaNow,
  newRequestId,
  SYSTEM_ADAPTERS,
  verifyAdminRequest,
} from '../_lib/adapters.mjs';

function fromDb(r) {
  return {
    id: String(r.id),
    date: String(r.date || ''),
    timestamp: String(r.timestamp || ''),
    org: String(r.org || ''),
    requestedBy: String(r.requested_by || ''),
    productId: String(r.product_id || ''),
    product: String(r.product || ''),
    currentStock: Number(r.current_stock || 0),
    requestedQty: Number(r.requested_qty || 0),
    note: String(r.note || ''),
    status: String(r.status || 'Pending'),
    supplierId: r.supplier_id ? String(r.supplier_id) : undefined,
    supplierName: r.supplier_name ? String(r.supplier_name) : undefined,
    poNumber: r.po_number ? String(r.po_number) : undefined,
    adminReply: r.admin_reply ? String(r.admin_reply) : undefined,
    notifiedBackAt: r.notified_back_at ? String(r.notified_back_at) : undefined,
  };
}

function toDb(r) {
  return {
    id: String(r.id),
    date: String(r.date),
    timestamp: String(r.timestamp),
    org: String(r.org),
    requested_by: String(r.requestedBy),
    product_id: String(r.productId || ''),
    product: String(r.product),
    current_stock: Number(r.currentStock || 0),
    requested_qty: Number(r.requestedQty || 0),
    note: String(r.note || ''),
    status: String(r.status || 'Pending'),
    supplier_id: r.supplierId || null,
    supplier_name: r.supplierName || null,
    po_number: r.poNumber || null,
    admin_reply: r.adminReply || null,
    notified_back_at: r.notifiedBackAt || null,
  };
}

const STATUS_RANK = {
  Pending: 0,
  'Supplier Contacted': 1,
  'Cleared & Delivery Scheduled': 2,
};

async function upsertRow(url, secret, row) {
  const r = await fetch(`${url}/rest/v1/stg_restock_requests`, {
    method: 'POST',
    headers: {
      apikey: secret,
      Authorization: `Bearer ${secret}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=representation',
    },
    body: JSON.stringify([row]),
  });
  const data = await r.json().catch(() => []);
  return { ok: r.ok, status: r.status, row: Array.isArray(data) ? data[0] : null };
}

export default async function handler(req, res) {
  const auth = await verifyAdminRequest(req);
  if (!auth.ok) return res.status(auth.status).json({ error: auth.error, requestId: auth.requestId });

  const hq = getHqConfig();

  if (req.method === 'GET') {
    if (!hq.url || !hq.secret) {
      return res.status(500).json({ error: 'HQ Supabase server credentials missing' });
    }
    const [hqRes, ...orgResults] = await Promise.all([
      fetchTableRows(hq, 'stg_restock_requests', 'select=*&order=date.desc&limit=200'),
      ...Object.values(SYSTEM_ADAPTERS).map(async (adapter) => ({
        adapter,
        res: await fetchTableRows(adapter, 'stg_restock_requests', 'select=*&order=date.desc&limit=200'),
      })),
    ]);

    const byId = new Map();
    for (const r of hqRes.rows || []) byId.set(String(r.id), fromDb(r));

    const toSyncBackToHq = [];
    const orgStatus = {};

    for (const { adapter, res: oRes } of orgResults) {
      orgStatus[adapter.id] = oRes.ok ? 'Connected' : oRes.unsupported ? 'Unsupported' : 'Failed';
      if (!oRes.ok) continue;

      for (const raw of oRes.rows || []) {
        const incoming = fromDb({ ...raw, org: raw.org || adapter.name });
        const existing = byId.get(incoming.id);
        if (!existing) {
          byId.set(incoming.id, incoming);
          toSyncBackToHq.push(toDb(incoming));
        } else {
          // Preserve higher HQ status (never revert Cleared/Contacted back to Pending)
          const exRank = STATUS_RANK[existing.status] ?? 0;
          const inRank = STATUS_RANK[incoming.status] ?? 0;
          const winnerStatus = inRank > exRank ? incoming.status : existing.status;
          const merged = {
            ...existing,
            product: incoming.product || existing.product,
            productId: incoming.productId || existing.productId,
            currentStock: incoming.currentStock,
            requestedQty: incoming.requestedQty || existing.requestedQty,
            note: incoming.note || existing.note,
            status: winnerStatus,
            adminReply: existing.adminReply || incoming.adminReply,
            notifiedBackAt: existing.notifiedBackAt || incoming.notifiedBackAt,
            poNumber: existing.poNumber || incoming.poNumber,
            supplierId: existing.supplierId || incoming.supplierId,
            supplierName: existing.supplierName || incoming.supplierName,
          };
          const changed =
            merged.product !== existing.product ||
            merged.productId !== existing.productId ||
            merged.currentStock !== existing.currentStock ||
            merged.note !== existing.note ||
            merged.status !== existing.status ||
            merged.adminReply !== existing.adminReply;
          if (changed) {
            byId.set(incoming.id, merged);
            toSyncBackToHq.push(toDb(merged));
          }
        }
      }
    }

    if (toSyncBackToHq.length) {
      await fetch(`${hq.url}/rest/v1/stg_restock_requests`, {
        method: 'POST',
        headers: {
          apikey: hq.secret,
          Authorization: `Bearer ${hq.secret}`,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=minimal',
        },
        body: JSON.stringify(toSyncBackToHq),
      });
    }

    const requests = [...byId.values()].sort((a, b) =>
      `${b.date} ${b.timestamp}`.localeCompare(`${a.date} ${a.timestamp}`)
    );
    return res.status(200).json({ ok: true, orgStatus, requests });
  }

  if (req.method === 'POST') {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    const { action, requestId: targetId, adminReply, supplierId, supplierName, poNumber, org } = body;
    const reqTrace = newRequestId();

    if (!targetId) {
      return res.status(400).json({ ok: false, requestId: reqTrace, error: 'requestId required' });
    }

    const hqLookup = await fetch(
      `${hq.url}/rest/v1/stg_restock_requests?id=eq.${encodeURIComponent(String(targetId))}&limit=1`,
      { headers: { apikey: hq.secret, Authorization: `Bearer ${hq.secret}` } }
    );
    const hqRows = await hqLookup.json().catch(() => []);
    let existing = Array.isArray(hqRows) && hqRows[0] ? fromDb(hqRows[0]) : null;

    if (!existing && org) {
      const adapter = findAdapterByOrgName(org);
      if (adapter?.url && adapter?.secret) {
        const oLookup = await fetch(
          `${adapter.url}/rest/v1/stg_restock_requests?id=eq.${encodeURIComponent(String(targetId))}&limit=1`,
          { headers: { apikey: adapter.secret, Authorization: `Bearer ${adapter.secret}` } }
        );
        const oRows = await oLookup.json().catch(() => []);
        if (Array.isArray(oRows) && oRows[0]) existing = fromDb(oRows[0]);
      }
    }

    if (!existing) {
      return res.status(404).json({ ok: false, requestId: reqTrace, error: `Restock request ${targetId} not found` });
    }

    const adapter = findAdapterByOrgName(existing.org);
    if (!adapter || !adapter.url || !adapter.secret) {
      return res.status(400).json({ ok: false, requestId: reqTrace, error: `No adapter configured for ${existing.org}` });
    }

    const now = manilaNow();
    let updated;
    if (action === 'dispatch_po') {
      updated = {
        ...existing,
        status: existing.status === 'Cleared & Delivery Scheduled' ? existing.status : 'Supplier Contacted',
        supplierId: supplierId || existing.supplierId,
        supplierName: supplierName || existing.supplierName,
        poNumber: poNumber || existing.poNumber,
      };
    } else if (action === 'notify_clear') {
      updated = {
        ...existing,
        status: 'Cleared & Delivery Scheduled',
        supplierId: supplierId || existing.supplierId,
        supplierName: supplierName || existing.supplierName,
        poNumber: poNumber || existing.poNumber,
        adminReply:
          String(adminReply || '').trim() ||
          existing.adminReply ||
          'Supplier contacted & PO confirmed. Delivery scheduled — transaction is now clear.',
        // Preserve timestamp on idempotent retry
        notifiedBackAt: existing.notifiedBackAt || now.full,
      };
    } else {
      return res.status(400).json({ ok: false, requestId: reqTrace, error: `Unsupported action: ${action}` });
    }

    const dbRow = toDb(updated);
    const [hqRes, orgRes] = await Promise.all([
      upsertRow(hq.url, hq.secret, dbRow),
      upsertRow(adapter.url, adapter.secret, dbRow),
    ]);

    const ok = hqRes.ok && orgRes.ok;
    await appendMasterAudit({
      actor: auth.email,
      org: existing.org,
      action: action === 'notify_clear' ? 'RESTOCK CLEARANCE SENT TO ORG' : 'RESTOCK PO DISPATCHED',
      detail: `Target: ${existing.id} (${existing.product}) | Dest: ${adapter.label} | HQ: ${hqRes.ok ? 'SUCCESS' : 'FAILURE'} | Org: ${orgRes.ok ? 'SUCCESS' : 'FAILURE'} | RequestId: ${reqTrace}`,
      category: 'Inventory',
    });

    return res.status(ok ? 200 : 502).json({
      ok,
      requestId: reqTrace,
      hqResult: hqRes.ok ? 'SUCCESS' : 'FAILURE',
      orgResult: orgRes.ok ? 'SUCCESS' : 'FAILURE',
      hqStatus: hqRes.status,
      orgStatus: orgRes.status,
      request: updated,
    });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
