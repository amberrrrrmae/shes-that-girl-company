import { probeTable, SYSTEM_ADAPTERS, verifyAdminRequest } from '../_lib/adapters.mjs';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const auth = await verifyAdminRequest(req);
  if (!auth.ok) {
    return res.status(auth.status).json({ error: auth.error, requestId: auth.requestId });
  }

  const checkedAt = new Date().toISOString();
  const entries = await Promise.all(
    Object.values(SYSTEM_ADAPTERS).map(async (adapter) => {
      const configured = Boolean(adapter.url && adapter.secret);
      let accountsProbe = { status: 'Failed', count: null, error: 'Not configured' };

      if (configured) {
        const t0 = Date.now();
        try {
          const ar = await fetch(`${adapter.url}/auth/v1/admin/users?page=1&per_page=100`, {
            headers: {
              apikey: adapter.secret,
              Authorization: `Bearer ${adapter.secret}`,
            },
          });
          const latencyMs = Date.now() - t0;
          if (ar.ok) {
            const payload = await ar.json();
            const total = typeof payload.total === 'number' ? payload.total : (payload.users || []).length;
            accountsProbe = { status: 'Connected', count: total, latencyMs };
          } else {
            accountsProbe = { status: 'Failed', count: null, latencyMs, error: `HTTP ${ar.status}` };
          }
        } catch (err) {
          accountsProbe = { status: 'Failed', count: null, error: err instanceof Error ? err.message : 'Auth API error' };
        }
      }

      const [
        customers,
        products,
        inventory,
        activityLogs,
        historical,
        coupons,
        shipping,
        rewards,
        support,
        returns,
        reviews,
        restockRequests,
      ] = await Promise.all([
        probeTable(adapter, adapter.tables.customers),
        probeTable(adapter, adapter.tables.products),
        probeTable(adapter, adapter.tables.inventory),
        probeTable(adapter, adapter.tables.activityLogs),
        probeTable(adapter, adapter.tables.salesHistory),
        probeTable(adapter, adapter.tables.coupons),
        probeTable(adapter, adapter.tables.shipping),
        probeTable(adapter, adapter.tables.rewards),
        probeTable(adapter, adapter.tables.support),
        probeTable(adapter, adapter.tables.returns),
        probeTable(adapter, adapter.tables.reviews),
        probeTable(adapter, adapter.tables.restockRequests),
      ]);

      let yearsAvailable = [];
      if (historical.status === 'Connected') {
        try {
          const yr = await fetch(`${adapter.url}/rest/v1/${adapter.tables.salesHistory}?select=year&limit=500`, {
            headers: { apikey: adapter.secret, Authorization: `Bearer ${adapter.secret}` },
          });
          if (yr.ok) {
            const yRows = await yr.json();
            yearsAvailable = [...new Set((yRows || []).map((r) => Number(r.year)).filter(Boolean))].sort();
          }
        } catch {
          // ignore
        }
      }

      const historicalStatus =
        historical.status !== 'Connected'
          ? historical.status
          : yearsAvailable.length >= 3
          ? 'Connected'
          : yearsAvailable.length > 0
          ? 'Partial'
          : 'Pending';

      return {
        systemId: adapter.id,
        name: adapter.name,
        label: adapter.label,
        storefrontUrl: adapter.storefrontUrl,
        appUrl: adapter.url ? adapter.url.replace('https://', '') : '',
        authMethod: 'Supabase Service Role (Server-Only)',
        credentialsConfigured: configured,
        checkedAt,
        yearsAvailable,
        resources: {
          accounts: accountsProbe,
          customers,
          products,
          inventory,
          activityLogs,
          historicalData: { ...historical, status: historicalStatus, coverageYears: yearsAvailable },
          coupons,
          shipping,
          rewards,
          support,
          returns,
          reviews,
          restockRequests,
        },
        capabilities: {
          viewAccounts: accountsProbe.status === 'Connected',
          createAccount: accountsProbe.status === 'Connected',
          resetPassword: accountsProbe.status === 'Connected',
          lockAccount: accountsProbe.status === 'Connected',
          unlockAccount: accountsProbe.status === 'Connected',
          banAccount: accountsProbe.status === 'Connected',
          unbanAccount: accountsProbe.status === 'Connected',
          deleteAccount: accountsProbe.status === 'Connected',
          readCustomers: customers.status === 'Connected',
          readProducts: products.status === 'Connected',
          readInventory: inventory.status === 'Connected',
          readLogs: activityLogs.status === 'Connected',
          readCoupons: coupons.status === 'Connected',
          readShipping: shipping.status === 'Connected',
          readRewards: rewards.status === 'Connected',
          readSupport: support.status === 'Connected',
          readReturns: returns.status === 'Connected',
          readReviews: reviews.status === 'Connected',
          twoWayRestock: restockRequests.status === 'Connected',
        },
      };
    })
  );

  return res.status(200).json({ checkedAt, systems: entries });
}
