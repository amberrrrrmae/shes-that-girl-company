import { fetchTableRows, SYSTEM_ADAPTERS, verifyAdminRequest } from '../_lib/adapters.mjs';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const auth = await verifyAdminRequest(req);
  if (!auth.ok) return res.status(auth.status).json({ error: auth.error, requestId: auth.requestId });

  const sysParam = String(req.query?.system || 'sys1');
  const adapter = SYSTEM_ADAPTERS[sysParam];
  if (!adapter) return res.status(400).json({ error: 'Unknown systemId' });

  const syncedAt = new Date().toISOString();
  const [custRes, prodRes, invRes, histRes, ordRes] = await Promise.all([
    fetchTableRows(adapter, adapter.tables.customers, 'select=*&limit=200'),
    fetchTableRows(adapter, adapter.tables.products, 'select=*&limit=200'),
    fetchTableRows(adapter, adapter.tables.inventory, 'select=*&limit=200'),
    fetchTableRows(adapter, adapter.tables.salesHistory, 'select=*&limit=500'),
    fetchTableRows(adapter, adapter.tables.orders, 'select=*&limit=200'),
  ]);

  const customers = (custRes.rows || []).map((c, i) => ({
    id: String(c.id || c.customer_id || `cust-${i}`),
    name: String(c.full_name || c.name || c.email || 'Patron'),
    email: String(c.email || '—'),
    tier: String(c.tier || c.segment || 'Standard'),
    points: Number(c.points_balance ?? c.points ?? 0),
    location: [c.city, c.province || c.region].filter(Boolean).join(', ') || 'Philippines',
    createdAt: String(c.created_at || c.joined_at || '—').slice(0, 10),
    sourceSystem: adapter.name,
  }));

  const products = (prodRes.rows || []).map((p, i) => ({
    id: String(p.id || p.product_id || `prod-${i}`),
    sku: String(p.sku || '—'),
    name: String(p.name || 'Item'),
    category: String(p.category || p.product_type || 'Collection'),
    unitPrice: Number(p.unit_price ?? p.price ?? p.sale_price ?? 0),
    stock: Number(p.stock ?? p.units_on_hand ?? 0),
    reorderPoint: Number(p.reorder_point ?? p.reorder_level ?? 10),
    sourceSystem: adapter.name,
  }));

  const inventory = (invRes.rows || []).map((m, i) => ({
    id: String(m.id || m.movement_id || `inv-${i}`),
    date: String(m.date || m.created_at || '—').slice(0, 10),
    product: String(m.product || m.product_name || m.product_id || 'Item'),
    delta: Number(m.delta ?? m.qty_change ?? m.quantity ?? 0),
    reason: String(m.reason || m.type || m.movement_type || 'Movement'),
    ref: String(m.ref || m.order_number || m.reference || '—'),
    sourceSystem: adapter.name,
  }));

  const historical = (histRes.rows || []).map((s, i) => ({
    id: String(s.id || `hist-${i}`),
    orderNumber: String(s.order_number || `ORD-${i}`),
    date: String(s.date || '—').slice(0, 10),
    year: Number(s.year || String(s.date || '').slice(0, 4) || 2026),
    quarter: String(s.quarter || 'Q1'),
    month: Number(s.month || 1),
    monthLabel: String(s.month_label || 'Jan'),
    product: String(s.product || s.product_name || 'Item'),
    customer: String(s.customer || s.customer_name || 'Patron'),
    region: String(s.region || 'Philippines'),
    paymentMethod: String(s.payment_method || 'GCash'),
    qty: Number(s.qty || s.quantity_sold || 1),
    netRevenue: Number(s.net_revenue || s.sales_amount || 0),
    profit: Number(s.profit || 0),
    returned: Boolean(s.returned),
    sourceSystem: adapter.name,
  }));

  const orders = (ordRes.rows || []).map((o, i) => ({
    id: String(o.id || o.order_id || `ord-${i}`),
    orderNumber: String(o.order_number || o.receipt_number || `ORD-${i}`),
    date: String(o.placed_at || o.created_at || o.order_date || '—').slice(0, 10),
    customer: String(o.customer_name || o.user_email || o.customer_email || 'Patron'),
    status: String(o.status || o.fulfillment_stage || 'Placed'),
    paymentMethod: String(o.payment_method || 'GCash'),
    total: Number(o.total_amount ?? o.total ?? 0),
    sourceSystem: adapter.name,
  }));

  return res.status(200).json({
    systemId: adapter.id,
    systemName: adapter.name,
    syncedAt,
    readOnly: true,
    availability: {
      customers: custRes.ok ? 'Connected' : custRes.unsupported ? 'Unsupported' : 'Failed',
      products: prodRes.ok ? 'Connected' : prodRes.unsupported ? 'Unsupported' : 'Failed',
      inventory: invRes.ok ? 'Connected' : invRes.unsupported ? 'Unsupported' : 'Failed',
      historical: histRes.ok ? 'Connected' : histRes.unsupported ? 'Unsupported' : 'Failed',
      orders: ordRes.ok ? 'Connected' : ordRes.unsupported ? 'Unsupported' : 'Failed',
    },
    customers,
    products,
    inventory,
    historical,
    orders,
  });
}
