'use client';

import React, { useEffect, useMemo, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import {
  Check,
  CheckCircle2,
  Download,
  Printer,
  Search,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { StudioShell } from '@/components/studio/StudioShell';
import { getOrders, getProducts, updateOrderStatus } from '@/lib/data';
import { syncOrderToSuperadmin } from '@/lib/superadmin-sync';
import {
  buildThreeYearBiFacts,
  downloadCsv,
  getVerifiedMops,
  inferFulfilmentStage,
  logSystemEmail,
  markSaleReturnedInHq,
  recordAdminAuditEvent,
  reverseOrderPointsOnCancel,
  setOrderMopStatus,
  updateOrderFulfilment,
} from '@/lib/admin-data';
import { subscribeToTable } from '@/lib/supabase';
import { getOrderPaymentLabel } from '@/lib/payment-methods';
import { parseOrderPointsMeta } from '@/lib/points';
import { FulfilmentStage, Order, OrderStatus, Product, ProductCategory } from '@/lib/types';
import { formatCurrency } from '@/lib/format';
import { useToast } from '@/components/Toaster';

type OrderStepLabel = 'Pending' | 'Paid' | 'Packed' | 'Shipped' | 'Out for delivery' | 'Delivered';

const ORDER_PROGRESSION: OrderStepLabel[] = [
  'Pending',
  'Paid',
  'Packed',
  'Shipped',
  'Out for delivery',
  'Delivered',
];

export default function StudioOrdersPage() {
  const { toast } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [catalog, setCatalog] = useState<Product[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [yearFilter, setYearFilter] = useState('All');
  const [monthFilter, setMonthFilter] = useState('All');
  const [mopMap, setMopMap] = useState<Record<string, 'verified' | 'rejected'>>({});
  const [slipOrder, setSlipOrder] = useState<Order | null>(null);

  const loadOrders = async () => {
    const [liveOrders, prodRes, biFacts] = await Promise.all([
      getOrders(),
      getProducts({ includeDrafts: true, limit: 100 }),
      buildThreeYearBiFacts(),
    ]);

    const seenNumbers = new Set(liveOrders.map((o) => o.order_number));
    const archiveMap = new Map<string, Order>();

    // Merge 2024–2025 historical archive orders from BI facts
    for (const f of biFacts) {
      if (f.year >= 2026 || seenNumbers.has(f.orderNumber)) continue;
      if (!archiveMap.has(f.orderNumber)) {
        const pay = f.payment.includes('wallet')
          ? 'e_wallet'
          : f.payment.includes('card')
          ? 'card'
          : f.payment.includes('bank')
          ? 'bank_transfer'
          : 'cash_on_delivery';
        archiveMap.set(f.orderNumber, {
          id: `arch-${f.orderNumber}`,
          order_number: f.orderNumber,
          customer_name: f.customer,
          customer_email: `${f.customer.toLowerCase().replace(/\s+/g, '.')}@example.com`,
          customer_phone: '+63 917 555 0100',
          address: `${f.province} Atelier Dispatch`,
          city: f.province,
          province: f.province,
          postal_code: '1000',
          items: [],
          subtotal: 0,
          shipping: 0,
          total: 0,
          status: 'fulfilled',
          payment_method: pay,
          channel: 'web',
          order_date: f.date,
          item_count: 0,
          fulfilment_stage: 'Delivered',
        });
      }
      const ord = archiveMap.get(f.orderNumber)!;
      ord.items.push({
        product_id: 'prod-1',
        product_slug: f.product.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        name: f.product,
        category: f.category.toLowerCase() as ProductCategory,
        size: 'M',
        color: 'Terracotta',
        quantity: f.qty,
        unit_price: Math.round(f.sales / Math.max(1, f.qty)),
        line_total: f.sales,
      });
      ord.subtotal += f.sales;
      ord.total += f.sales;
      ord.item_count += f.qty;
    }

    const merged = [...liveOrders, ...Array.from(archiveMap.values())].sort((a, b) =>
      b.order_date.localeCompare(a.order_date)
    );

    setOrders(merged);
    setCatalog(prodRes.items);
    setMopMap(getVerifiedMops());
  };

  useEffect(() => {
    loadOrders();
    const unsub = subscribeToTable('orders', loadOrders);
    return () => unsub();
  }, []);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (yearFilter !== 'All' && !o.order_date.startsWith(yearFilter)) return false;
      if (monthFilter !== 'All' && Number(o.order_date.slice(5, 7)) !== Number(monthFilter)) return false;
      if (q) {
        const hit =
          o.order_number.toLowerCase().includes(q) ||
          o.customer_name.toLowerCase().includes(q) ||
          o.customer_email.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [orders, statusFilter, searchQuery, yearFilter, monthFilter]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: orders.length, pending: 0, paid: 0, fulfilled: 0, cancelled: 0, refunded: 0 };
    for (const o of orders) c[o.status] = (c[o.status] || 0) + 1;
    return c;
  }, [orders]);

  const getMopLabel = (o: Pick<Order, 'payment_method' | 'notes'>) => getOrderPaymentLabel(o);

  const getCurrentStep = (o: Order): OrderStepLabel => {
    if (o.status === 'pending') return 'Pending';
    const stage = inferFulfilmentStage(o);
    if (stage === 'Placed') return 'Paid';
    return stage;
  };

  const handleVerifyMop = async (order: Order, state: 'verified' | 'rejected') => {
    setOrderMopStatus(order.id, state);
    setMopMap(getVerifiedMops());
    const nextStatus: OrderStatus = state === 'verified' ? 'paid' : 'cancelled';
    const updatedOrder: Order = { ...order, status: nextStatus };
    setOrders((prev) => prev.map((x) => (x.id === order.id ? updatedOrder : x)));

    try {
      await updateOrderStatus(order.id, nextStatus);
    } catch {
      // local state + HQ sync proceed
    }

    if (state === 'verified') {
      try {
        await syncOrderToSuperadmin(updatedOrder, catalog);
      } catch {
        // best-effort HQ sync
      }
    } else {
      await markSaleReturnedInHq(order.order_number);
      await reverseOrderPointsOnCancel(order);
    }

    logSystemEmail({
      category: 'Payment Verification',
      recipient: order.customer_email,
      subject: `${getMopLabel(order)} Payment ${state === 'verified' ? 'Verified' : 'Rejected'} — ${order.order_number}`,
      preview: `Payment verification marked ${state} for ₱${order.total.toLocaleString('en-PH')}.`,
      status: 'Dispatched',
    });
    recordAdminAuditEvent('ORDER_MOP_VERIFIED', 'jadericsaldua.fitte@stg.ph', `${order.order_number} ${getMopLabel(order)} ${state}`, 'info');
    toast({ title: `MOP ${state}`, description: `${order.order_number} synced to Fitte & Superadmin HQ.` });
  };

  const handleAcceptPending = async (order: Order, accept: boolean) => {
    const nextStatus: OrderStatus = accept ? 'paid' : 'cancelled';
    const updatedOrder: Order = { ...order, status: nextStatus, fulfilment_stage: accept ? 'Placed' : order.fulfilment_stage };
    setOrders((prev) => prev.map((x) => (x.id === order.id ? updatedOrder : x)));

    try {
      await updateOrderStatus(order.id, nextStatus);
    } catch {
      // local preserved
    }

    if (accept) {
      try {
        await syncOrderToSuperadmin(updatedOrder, catalog);
      } catch {
        // best-effort HQ sync
      }
      logSystemEmail({
        category: 'Order Confirmation',
        recipient: order.customer_email,
        subject: `Order ${order.order_number} Accepted — fitte Manila`,
        preview: `Your order for ₱${order.total.toLocaleString('en-PH')} is confirmed and preparing for dispatch.`,
        status: 'Dispatched',
      });
    } else {
      await markSaleReturnedInHq(order.order_number);
      await reverseOrderPointsOnCancel(order);
    }

    recordAdminAuditEvent(accept ? 'ORDER_ACCEPTED' : 'ORDER_REJECTED', 'jadericsaldua.fitte@stg.ph', `${order.order_number} -> ${nextStatus}`, 'info');
    toast({ title: accept ? 'Order accepted' : 'Order rejected', description: `${order.order_number} synced to Fitte & HQ.` });
  };

  const handleProgressionChange = async (order: Order, nextStep: OrderStepLabel) => {
    let nextStatus: OrderStatus = order.status;
    let nextStage: FulfilmentStage = 'Placed';

    if (nextStep === 'Pending') {
      nextStatus = 'pending';
      nextStage = 'Placed';
    } else if (nextStep === 'Paid') {
      nextStatus = 'paid';
      nextStage = 'Placed';
    } else if (nextStep === 'Delivered') {
      nextStatus = 'fulfilled';
      nextStage = 'Delivered';
    } else {
      nextStatus = order.status === 'pending' ? 'paid' : order.status;
      nextStage = nextStep;
    }

    const updatedOrder: Order = { ...order, status: nextStatus, fulfilment_stage: nextStage };
    setOrders((prev) => prev.map((x) => (x.id === order.id ? updatedOrder : x)));

    try {
      await updateOrderStatus(order.id, nextStatus);
      await updateOrderFulfilment(order.id, nextStage);
    } catch {
      // local preserved
    }

    if (order.status === 'pending' && nextStatus !== 'pending') {
      try {
        await syncOrderToSuperadmin(updatedOrder, catalog);
      } catch {
        // best-effort HQ sync
      }
    }

    recordAdminAuditEvent('ORDER_PROGRESSION', 'jadericsaldua.fitte@stg.ph', `${order.order_number} -> ${nextStep}`, 'info');
    toast({ title: 'Order status updated', description: `${order.order_number} moved to ${nextStep} & synced.` });
  };

  return (
    <StudioShell>
      <div className="flex flex-col gap-6 max-w-7xl mx-auto">
        {/* Header & 3-Year Archive Filters */}
        <div className="flex flex-col gap-4 border-b border-alabaster/15 pb-5 animate-fade-up">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
            <div>
              <span className="text-[9px] uppercase tracking-[0.26em] text-terracotta block mb-1 font-semibold">
                3-YEAR ORDER BOOK (2024–2026)
              </span>
              <h1 className="display text-3xl md:text-4xl text-alabaster">Orders &amp; Transactions</h1>
              <p className="text-[12px] text-alabaster/55 mt-1">
                {filtered.length} shown of {orders.length} orders · every change syncs live to Fitte DB &amp; Superadmin HQ
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                downloadCsv(
                  `fitte-orders-${new Date().toISOString().slice(0, 10)}.csv`,
                  ['Order #', 'Date', 'Customer', 'Email', 'Address', 'Total', 'MOP', 'Stage', 'Status'],
                  filtered.map((o) => [
                    o.order_number,
                    o.order_date,
                    o.customer_name,
                    o.customer_email,
                    `${o.address}, ${o.city}, ${o.province}`,
                    o.total,
                    getMopLabel(o),
                    getCurrentStep(o),
                    o.status,
                  ])
                )
              }
              className="border border-alabaster/25 px-4 h-9 text-[10px] uppercase tracking-wider text-alabaster/80 hover:border-terracotta hover:text-terracotta flex items-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download CSV</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-alabaster/40" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by order #, customer, email..."
                className="w-full h-9 bg-alabaster/5 border border-alabaster/20 pl-9 pr-3 text-[11px] text-alabaster focus:outline-none focus:border-terracotta"
              />
            </div>

            <select
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
              aria-label="Filter by year"
              className="h-9 bg-alabaster/5 border border-alabaster/20 px-3 text-[11px] text-alabaster focus:outline-none focus:border-terracotta"
            >
              <option value="All" className="bg-espresso">All Years (2024–2026)</option>
              <option value="2026" className="bg-espresso">2026</option>
              <option value="2025" className="bg-espresso">2025</option>
              <option value="2024" className="bg-espresso">2024</option>
            </select>

            <select
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              aria-label="Filter by month"
              className="h-9 bg-alabaster/5 border border-alabaster/20 px-3 text-[11px] text-alabaster focus:outline-none focus:border-terracotta"
            >
              <option value="All" className="bg-espresso">All Months</option>
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <option key={m} value={String(m)} className="bg-espresso">
                  Month {m}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Status Chips */}
        <div className="flex flex-wrap gap-2 text-[10px]">
          {(['all', 'pending', 'paid', 'fulfilled', 'cancelled', 'refunded'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`border px-3 py-1.5 uppercase tracking-wider transition-colors ${
                statusFilter === s
                  ? 'border-terracotta bg-terracotta/15 text-terracotta'
                  : 'border-alabaster/15 text-alabaster/65 hover:border-alabaster/35'
              }`}
            >
              {s} ({counts[s] || 0})
            </button>
          ))}
        </div>

        {/* Orders & Transactions Table */}
        <div className="border border-alabaster/15 bg-espresso overflow-x-auto animate-fade-up">
          <table className="w-full text-left text-[12px] border-collapse">
            <thead>
              <tr className="border-b border-alabaster/15 bg-alabaster/[0.04] text-alabaster/55 text-[10px] uppercase tracking-wider">
                <th className="p-3.5">Order # &amp; Timestamp</th>
                <th className="p-3.5">Customer Name + Full Shipping Address</th>
                <th className="p-3.5">Total (₱)</th>
                <th className="p-3.5">Mode of Payment (MOP)</th>
                <th className="p-3.5">Fulfillment Status</th>
                <th className="p-3.5 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-alabaster/10">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-alabaster/50">
                    No matching orders for current filter.
                  </td>
                </tr>
              ) : (
                filtered.map((o) => {
                  const isCod = o.payment_method === 'cash_on_delivery';
                  const mopState = mopMap[o.id];
                  const stepLabel = getCurrentStep(o);
                  return (
                    <tr key={o.id} className="hover:bg-alabaster/[0.03] transition-colors">
                      <td className="p-3.5 whitespace-nowrap">
                        <span className="font-mono font-medium text-alabaster block">{o.order_number}</span>
                        <span className="text-[10px] text-alabaster/45 font-mono">{o.order_date} 12:00</span>
                      </td>
                      <td className="p-3.5 max-w-xs">
                        <p className="font-medium text-alabaster">{o.customer_name}</p>
                        <p className="text-[10.5px] text-alabaster/45">{o.customer_email}</p>
                        <p className="text-[11px] text-alabaster/60 truncate">
                          {o.address}, {o.city}, {o.province} {o.postal_code}
                        </p>
                      </td>
                      <td className="p-3.5 tabular-nums font-medium text-alabaster whitespace-nowrap">
                        <span>{formatCurrency(o.total)}</span>
                        {(() => {
                          const meta = parseOrderPointsMeta(o.notes, o.total);
                          const pts = o.points_redeemed || meta.pointsRedeemed;
                          if (!pts) return null;
                          return (
                            <span className="mt-1 flex items-center gap-1 text-[9.5px] uppercase tracking-wider text-terracotta">
                              <Sparkles className="w-2.5 h-2.5" />
                              {pts} pts redeemed
                            </span>
                          );
                        })()}
                      </td>
                      <td className="p-3.5">
                        <div className="flex flex-col gap-1.5 items-start">
                          <span className="text-[11px] text-alabaster/80">{getMopLabel(o)}</span>
                          {isCod ? (
                            mopState === 'verified' || o.status === 'fulfilled' || o.status === 'paid' ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 border border-sage/50 text-sage bg-sage/10 text-[9px] uppercase">
                                <CheckCircle2 className="w-2.5 h-2.5" /> Collected
                              </span>
                            ) : (
                              <div className="flex flex-col items-start gap-1">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 border border-terracotta/50 text-terracotta bg-terracotta/10 text-[9px] uppercase">
                                  Awaiting collection
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleVerifyMop(o, 'verified')}
                                  className="px-2 py-0.5 bg-sage/20 border border-sage/50 text-sage hover:bg-sage hover:text-espresso text-[9px] uppercase tracking-wider transition-colors"
                                >
                                  Confirm Collected
                                </button>
                              </div>
                            )
                          ) : mopState === 'verified' || o.status === 'fulfilled' ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 border border-sage/50 text-sage bg-sage/10 text-[9px] uppercase">
                              <CheckCircle2 className="w-2.5 h-2.5" /> Verified
                            </span>
                          ) : mopState === 'rejected' ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 border border-red-400/50 text-red-300 text-[9px] uppercase">
                              Rejected
                            </span>
                          ) : (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleVerifyMop(o, 'verified')}
                                className="px-2 py-0.5 bg-sage/20 border border-sage/50 text-sage hover:bg-sage hover:text-espresso text-[9px] uppercase tracking-wider transition-colors"
                              >
                                Verify &amp; Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => handleVerifyMop(o, 'rejected')}
                                className="px-2 py-0.5 border border-red-400/40 text-red-300 hover:bg-red-900/30 text-[9px] uppercase tracking-wider transition-colors"
                              >
                                Reject
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="p-3.5">
                        <select
                          value={stepLabel}
                          disabled={!isCod && !mopState && o.status === 'pending'}
                          onChange={(e) => handleProgressionChange(o, e.target.value as OrderStepLabel)}
                          className="h-8 bg-alabaster/5 border border-alabaster/20 px-2 text-[10px] uppercase tracking-wider text-alabaster disabled:opacity-40"
                        >
                          {ORDER_PROGRESSION.map((st) => (
                            <option key={st} value={st} className="bg-espresso">{st}</option>
                          ))}
                        </select>
                        {!isCod && !mopState && o.status === 'pending' && (
                          <span className="block text-[9px] text-[#E6B8BE] mt-1 flex items-center gap-1">
                            <ShieldAlert className="w-2.5 h-2.5" /> Verify payment first
                          </span>
                        )}
                      </td>
                      <td className="p-3.5 text-center whitespace-nowrap">
                        <div className="inline-flex items-center justify-center gap-1.5">
                          {o.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleAcceptPending(o, true)}
                                className="px-2.5 py-1 bg-terracotta text-alabaster text-[9px] uppercase tracking-wider hover:bg-terracotta/90 inline-flex items-center gap-1"
                              >
                                <Check className="w-3 h-3" /> Accept
                              </button>
                              <button
                                type="button"
                                onClick={() => handleAcceptPending(o, false)}
                                className="px-2.5 py-1 border border-red-400/40 text-red-300 text-[9px] uppercase tracking-wider hover:bg-red-900/30"
                              >
                                Reject
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => setSlipOrder(o)}
                            className="border border-alabaster/25 px-2.5 py-1 text-[9px] uppercase tracking-wider text-alabaster/80 hover:border-terracotta hover:text-terracotta inline-flex items-center gap-1 transition-colors"
                          >
                            <Printer className="w-3 h-3" />
                            <span>Packing Slip</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Packing Slip Print Preview Modal */}
      <Dialog.Root open={!!slipOrder} onOpenChange={(o) => !o && setSlipOrder(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-espresso/80 backdrop-blur-sm" />
          <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-[92vw] max-w-lg bg-alabaster text-espresso border border-espresso/20 p-7 animate-fade-up focus:outline-none">
            <div className="flex justify-between items-start border-b border-espresso/15 pb-4 mb-4">
              <div>
                <p className="label-xs text-terracotta mb-1">PACKING SLIP · MANILA ATELIER</p>
                <Dialog.Title className="display text-3xl text-espresso">{slipOrder?.order_number}</Dialog.Title>
              </div>
              <Dialog.Close asChild>
                <button className="p-1 text-espresso/60 hover:text-espresso" aria-label="Close"><X className="w-4 h-4" /></button>
              </Dialog.Close>
            </div>
            {slipOrder && (
              <div className="space-y-4 text-[12px]">
                <div className="grid grid-cols-2 gap-4 border-b border-espresso/15 pb-3">
                  <div>
                    <p className="label-xs text-espresso/50 mb-1">Ship To</p>
                    <p className="font-medium">{slipOrder.customer_name}</p>
                    <p className="text-espresso/70">{slipOrder.customer_phone}</p>
                    <p className="text-espresso/70">{slipOrder.address}, {slipOrder.city}, {slipOrder.province} {slipOrder.postal_code}</p>
                  </div>
                  <div>
                    <p className="label-xs text-espresso/50 mb-1">Order Details</p>
                    <p>Date: {slipOrder.order_date}</p>
                    <p>MOP: {getMopLabel(slipOrder)}</p>
                    <p>Stage: {getCurrentStep(slipOrder)}</p>
                  </div>
                </div>
                <div className="divide-y divide-espresso/10">
                  {slipOrder.items.map((it, i) => (
                    <div key={i} className="py-2 flex justify-between">
                      <span>{it.name} ({it.size} · {it.color}) × {it.quantity}</span>
                      <span className="font-medium tabular-nums">{formatCurrency(it.line_total)}</span>
                    </div>
                  ))}
                </div>
                <div className="border-t border-espresso/15 pt-3 flex justify-between font-medium text-[13px]">
                  <span>Total ({slipOrder.item_count} pcs)</span>
                  <span>{formatCurrency(slipOrder.total)}</span>
                </div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="w-full h-10 bg-espresso text-alabaster text-[10px] uppercase tracking-[0.22em] hover:bg-terracotta transition-colors flex items-center justify-center gap-2"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Packing Slip</span>
                </button>
              </div>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </StudioShell>
  );
}
