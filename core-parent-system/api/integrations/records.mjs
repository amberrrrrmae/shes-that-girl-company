import { fetchTableRows, SYSTEM_ADAPTERS, verifyAdminRequest } from '../_lib/adapters.mjs';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const auth = await verifyAdminRequest(req);
  if (!auth.ok) return res.status(auth.status).json({ error: auth.error, requestId: auth.requestId });

  const sysParam = String(req.query?.system || 'sys1');
  const adapter = SYSTEM_ADAPTERS[sysParam];
  if (!adapter) return res.status(400).json({ error: 'Unknown systemId' });

  const syncedAt = new Date().toISOString();
  const [
    custRes,
    prodRes,
    invRes,
    histRes,
    ordRes,
    coupRes,
    shipRes,
    rewRes,
    supRes,
    retRes,
    revRes,
    rrRes,
  ] = await Promise.all([
    fetchTableRows(adapter, adapter.tables.customers, 'select=*&limit=200'),
    fetchTableRows(adapter, adapter.tables.products, 'select=*&limit=200'),
    fetchTableRows(adapter, adapter.tables.inventory, 'select=*&limit=200'),
    fetchTableRows(adapter, adapter.tables.salesHistory, 'select=*&limit=500'),
    fetchTableRows(adapter, adapter.tables.orders, 'select=*&limit=200'),
    fetchTableRows(adapter, adapter.tables.coupons, 'select=*&limit=100'),
    fetchTableRows(adapter, adapter.tables.shipping, 'select=*&limit=100'),
    fetchTableRows(adapter, adapter.tables.rewards, 'select=*&limit=150'),
    fetchTableRows(adapter, adapter.tables.support, 'select=*&limit=150'),
    fetchTableRows(adapter, adapter.tables.returns, 'select=*&limit=150'),
    fetchTableRows(adapter, adapter.tables.reviews, 'select=*&limit=150'),
    fetchTableRows(adapter, adapter.tables.restockRequests, 'select=*&limit=100'),
  ]);

  const avail = (r) => (r.ok ? 'Connected' : r.unsupported ? 'Unsupported' : 'Failed');

  const customers = (custRes.rows || []).map((c, i) => ({
    id: String(c.id || c.customer_id || `cust-${i}`),
    name: String(c.full_name || c.name || c.email || 'Patron'),
    email: String(c.email || '—'),
    tier: String(c.tier || c.segment || c.role || 'Standard'),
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

  // Strip private payment proofs (gcash_screenshot_url, payment_proof, etc.)
  const orders = (ordRes.rows || []).map((o, i) => ({
    id: String(o.id || o.order_id || o.order_number || `ord-${i}`),
    orderNumber: String(o.order_number || o.receipt_number || `ORD-${i}`),
    date: String(o.placed_at || o.created_at || o.order_date || '—').slice(0, 10),
    customer: String(o.customer_name || o.user_email || o.customer_email || 'Patron'),
    status: String(o.status || o.fulfillment_stage || 'Placed'),
    paymentMethod: String(o.payment_method || 'GCash'),
    paymentStatus: String(o.payment_status || (o.status === 'paid' || o.status === 'Paid' ? 'Paid' : 'Recorded')),
    total: Number(o.total_amount ?? o.total ?? 0),
    sourceSystem: adapter.name,
  }));

  const coupons = (coupRes.rows || []).map((c, i) => ({
    id: String(c.id || c.voucher_id || c.code || `cp-${i}`),
    code: String(c.code || '—'),
    type: String(c.discount_type || c.type || 'percent'),
    value: Number(c.discount_value ?? c.value ?? 0),
    minSpend: Number(c.min_spend ?? 0),
    usageCount: Number(c.usage_count ?? c.used_count ?? 0),
    active: c.is_active !== false && String(c.status || 'Active').toLowerCase() !== 'disabled',
    sourceSystem: adapter.name,
  }));

  const shipping = (shipRes.rows || []).map((z, i) => ({
    id: String(z.id || z.zone_id || `ship-${i}`),
    region: String(z.region || z.name || z.zone_name || 'Region'),
    fee: Number(z.standard_fee ?? z.fee ?? z.courier_fee ?? z.shipping_fee ?? 0),
    eta: String(z.eta_days || z.eta || '3–5 days'),
    sourceSystem: adapter.name,
  }));

  const rewards = (rewRes.rows || []).map((r, i) => ({
    id: String(r.id || r.transaction_id || `rew-${i}`),
    date: String(r.created_at || r.date || '—').slice(0, 10),
    customer: String(r.customer_id || r.email || r.user_email || '—'),
    type: String(r.type || r.tx_type || r.reason || 'Adjustment'),
    points: Number(r.points ?? r.points_delta ?? r.delta ?? 0),
    balanceAfter: r.balance_after !== undefined ? Number(r.balance_after) : null,
    sourceSystem: adapter.name,
  }));

  const support = (supRes.rows || []).map((t, i) => ({
    id: String(t.id || t.ticket_id || `tkt-${i}`),
    date: String(t.created_at || t.date || '—').slice(0, 10),
    customer: String(t.customer_email || t.user_email || t.email || t.customer_name || '—'),
    subject: String(t.subject || t.issue_type || t.category || 'Support Ticket'),
    status: String(t.status || 'Open'),
    sourceSystem: adapter.name,
  }));

  const returns = (retRes.rows || []).map((d, i) => ({
    id: String(d.id || d.return_id || `ret-${i}`),
    date: String(d.created_at || d.date || '—').slice(0, 10),
    product: String(d.product || d.product_name || d.product_id || 'Item'),
    kind: String(d.type || d.kind || d.condition || 'Return/Damage'),
    qty: Number(d.qty ?? d.quantity ?? 1),
    lossOrRefund: Number(d.loss_amount ?? d.refund_amount ?? 0),
    reason: String(d.reason || d.disposition || '—'),
    status: String(d.status || 'Logged'),
    sourceSystem: adapter.name,
  }));

  const reviews = (revRes.rows || []).map((rv, i) => ({
    id: String(rv.id || `rev-${i}`),
    date: String(rv.created_at || rv.date || '—').slice(0, 10),
    product: String(rv.product_id || rv.product_slug || 'Item'),
    author: String(rv.author_name || rv.customer_name || 'Patron'),
    rating: Number(rv.rating || 5),
    comment: String(rv.body || rv.comment || ''),
    sourceSystem: adapter.name,
  }));

  const restockRequests = (rrRes.rows || []).map((r) => ({
    id: String(r.id),
    date: String(r.date || ''),
    timestamp: String(r.timestamp || ''),
    org: String(r.org || adapter.name),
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
  }));

  return res.status(200).json({
    systemId: adapter.id,
    systemName: adapter.name,
    storefrontUrl: adapter.storefrontUrl,
    syncedAt,
    readOnly: true,
    availability: {
      customers: avail(custRes),
      products: avail(prodRes),
      inventory: avail(invRes),
      historical: avail(histRes),
      orders: avail(ordRes),
      coupons: avail(coupRes),
      shipping: avail(shipRes),
      rewards: avail(rewRes),
      support: avail(supRes),
      returns: avail(retRes),
      reviews: avail(revRes),
      restockRequests: avail(rrRes),
    },
    customers,
    products,
    inventory,
    historical,
    orders,
    coupons,
    shipping,
    rewards,
    support,
    returns,
    reviews,
    restockRequests,
  });
}
