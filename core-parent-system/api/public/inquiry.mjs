import { findAdapterByOrgName, getHqConfig, manilaNow } from '../_lib/adapters.mjs';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  const name = String(body.name || '').trim().slice(0, 120);
  const email = String(body.email || '').trim().toLowerCase().slice(0, 160);
  const rawHouse = String(body.house || '').trim();
  const piece = body.piece ? String(body.piece).trim().slice(0, 160) : null;
  const note = String(body.note || '').trim().slice(0, 2000);

  if (!name || !email || !email.includes('@') || !note) {
    return res.status(400).json({ ok: false, error: 'Name, valid email, and note are required.' });
  }

  const house =
    rawHouse === 'Poise on Paper' || rawHouse === 'Allure' || rawHouse === 'Fitte'
      ? rawHouse
      : 'All Houses';

  const { date, timestamp } = manilaNow();
  const id = body.id ? String(body.id).slice(0, 64) : `inq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const row = {
    id,
    name,
    email,
    house,
    piece,
    note,
    date,
    timestamp,
    status: 'New',
  };

  const hq = getHqConfig();
  if (!hq.url || !hq.secret) {
    return res.status(500).json({ ok: false, error: 'Inquiry service unavailable' });
  }

  const hqRes = await fetch(`${hq.url}/rest/v1/stg_inquiries`, {
    method: 'POST',
    headers: {
      apikey: hq.secret,
      Authorization: `Bearer ${hq.secret}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify([row]),
  });

  if (!hqRes.ok) {
    return res.status(502).json({ ok: false, error: `Failed to record inquiry (HTTP ${hqRes.status})` });
  }

  let forwardedToOrg = false;
  if (house !== 'All Houses') {
    const adapter = findAdapterByOrgName(house);
    if (adapter?.url && adapter?.secret) {
      const oRes = await fetch(`${adapter.url}/rest/v1/stg_inquiries`, {
        method: 'POST',
        headers: {
          apikey: adapter.secret,
          Authorization: `Bearer ${adapter.secret}`,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=minimal',
        },
        body: JSON.stringify([row]),
      });
      forwardedToOrg = oRes.ok;
    }
  }

  return res.status(200).json({
    ok: true,
    id,
    house,
    date,
    timestamp,
    forwardedToOrg,
  });
}
