import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle,
  Phone,
  Mail,
  MapPin,
  Clock,
  PackageCheck,
  Send,
  Truck,
  X,
  Globe,
  Plus,
  MessageSquarePlus,
  CheckCircle2,
  BellRing,
} from 'lucide-react';
import { sendRestockAction } from '../../lib/integrationApi';
import {
  createPurchaseOrder,
  createRestockRequest,
  formatPHP,
  markPoReceived,
  notifyOrgRestockCleared,
  type AdminStoreState,
  type HouseFilter,
  type RestockRequest,
  type Supplier,
} from '../../data/adminStore';
import { AnimatedSearchBar } from '../../components/admin/AnimatedSearchBar';

interface SuppliersTabProps {
  state: AdminStoreState;
  orgFilter: HouseFilter;
  actorEmail: string;
  onUpdateState: (next: AdminStoreState) => void;
}

const ORG_BADGE: Record<'Poise on Paper' | 'Allure' | 'Fitte', string> = {
  'Poise on Paper': 'bg-[#B6DFF8]/65 text-[#0F2735] border-[#4A89B8]/30',
  Allure: 'bg-[#FFDCE8] text-[#6B152B] border-[#E07A96]/35',
  Fitte: 'bg-[#AF1718]/12 text-[#AF1718] border-[#AF1718]/25',
};

const REQ_STATUS_STYLE: Record<RestockRequest['status'], string> = {
  Pending: 'bg-amber-100 text-amber-800 border-amber-200',
  'Supplier Contacted': 'bg-[#B6DFF8]/70 text-[#0F2735] border-[#4A89B8]/30',
  'Cleared & Delivery Scheduled': 'bg-emerald-100 text-emerald-800 border-emerald-200',
};

export const SuppliersTab: React.FC<SuppliersTabProps> = ({
  state,
  orgFilter,
  actorEmail,
  onUpdateState,
}) => {
  const [search, setSearch] = useState('');
  const [reqFilter, setReqFilter] = useState<'All' | RestockRequest['status']>('All');
  const [poModal, setPoModal] = useState<{
    supplierId: string;
    productId?: string;
    productName: string;
    qty: number;
    note: string;
    restockRequestId?: string;
    lockSupplier?: boolean;
  } | null>(null);

  const [replyModal, setReplyModal] = useState<{
    req: RestockRequest;
    message: string;
  } | null>(null);

  const [newReqOpen, setNewReqOpen] = useState(false);
  const [syncNotice, setSyncNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [submittingSync, setSubmittingSync] = useState(false);
  const defaultProd =
    state.products.find((p) => orgFilter === 'All Houses' || p.org === orgFilter) ||
    state.products[0];
  const [reqProdId, setReqProdId] = useState(defaultProd?.id || 'p1');
  const [reqQty, setReqQty] = useState(40);
  const [reqBy, setReqBy] = useState('clara@poiseonpaper.ph');
  const [reqNote, setReqNote] = useState('');

  const scopedRequests = useMemo(() => {
    return state.restockRequests.filter((r) => {
      const orgOk = orgFilter === 'All Houses' || r.org === orgFilter;
      const stOk = reqFilter === 'All' || r.status === reqFilter;
      return orgOk && stOk;
    });
  }, [state.restockRequests, orgFilter, reqFilter]);

  const scopedSuppliers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.suppliers.filter((s) => {
      const orgOk = orgFilter === 'All Houses' || s.org === orgFilter;
      const qOk =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.specialty.toLowerCase().includes(q) ||
        s.location.toLowerCase().includes(q) ||
        s.org.toLowerCase().includes(q);
      return orgOk && qOk;
    });
  }, [state.suppliers, orgFilter, search]);

  const lowStockSkus = useMemo(
    () =>
      state.products.filter(
        (p) => (orgFilter === 'All Houses' || p.org === orgFilter) && p.stock <= p.reorderPoint
      ),
    [state.products, orgFilter]
  );

  const scopedOrders = useMemo(
    () =>
      state.purchaseOrders.filter(
        (po) => orgFilter === 'All Houses' || po.org === orgFilter
      ),
    [state.purchaseOrders, orgFilter]
  );

  const getPrimarySupplier = (org: Supplier['org']): Supplier | undefined =>
    state.suppliers.find((s) => s.org === org);

  const openOrderForLowStock = (
    productId: string,
    org: Supplier['org'],
    qtyHint: number,
    restockRequestId?: string
  ) => {
    const sup = getPrimarySupplier(org);
    const prod = state.products.find((p) => p.id === productId);
    if (!sup) return;
    setPoModal({
      supplierId: sup.id,
      productId,
      productName: prod?.name || '',
      qty: Math.max(sup.moq, qtyHint),
      note: '',
      restockRequestId,
    });
  };

  const openOrderForSupplier = (sup: Supplier) => {
    setPoModal({
      supplierId: sup.id,
      productName: '',
      qty: sup.moq,
      note: '',
      lockSupplier: true,
    });
  };

  const openNotifyBackModal = (r: RestockRequest) => {
    const supText = r.supplierName || getPrimarySupplier(r.org)?.name || 'verified PH supplier';
    const poText = r.poNumber ? ` (${r.poNumber})` : '';
    setReplyModal({
      req: r,
      message: `${supText} contacted${poText}. ${r.requestedQty}x ${r.product} scheduled for delivery — transaction is now clear.`,
    });
  };

  const handleSubmitPo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!poModal || !poModal.productName.trim()) return;
    const next = createPurchaseOrder(state, {
      supplierId: poModal.supplierId,
      productId: poModal.productId,
      productName: poModal.productName,
      qty: poModal.qty,
      note: poModal.note,
      actor: actorEmail,
      restockRequestId: poModal.restockRequestId,
    });
    onUpdateState(next);
    const linkedReq = poModal.restockRequestId
      ? next.restockRequests.find((r) => r.id === poModal.restockRequestId)
      : undefined;
    setPoModal(null);
    if (linkedReq) {
      setSubmittingSync(true);
      try {
        const res = await sendRestockAction(actorEmail, {
          action: 'dispatch_po',
          requestId: linkedReq.id,
          org: linkedReq.org,
          supplierId: linkedReq.supplierId,
          supplierName: linkedReq.supplierName,
          poNumber: linkedReq.poNumber,
        });
        setSyncNotice({
          ok: true,
          text: `PO synced to HQ (${res.hqResult}) & ${linkedReq.org} (${res.orgResult}) · ${res.requestId}`,
        });
      } catch (err) {
        setSyncNotice({
          ok: false,
          text: err instanceof Error ? err.message : 'Failed to push PO status to org',
        });
      } finally {
        setSubmittingSync(false);
      }
    }
  };

  const handleSendNotifyBack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyModal) return;
    const reqTarget = replyModal.req;
    const replyMsg = replyModal.message;
    const next = notifyOrgRestockCleared(state, reqTarget.id, replyMsg, actorEmail);
    onUpdateState(next);
    setReplyModal(null);
    setSubmittingSync(true);
    try {
      const res = await sendRestockAction(actorEmail, {
        action: 'notify_clear',
        requestId: reqTarget.id,
        org: reqTarget.org,
        supplierId: reqTarget.supplierId,
        supplierName: reqTarget.supplierName,
        poNumber: reqTarget.poNumber,
        adminReply: replyMsg,
      });
      setSyncNotice({
        ok: true,
        text: `Reply delivered to HQ (${res.hqResult}) & ${reqTarget.org} (${res.orgResult}) · ${res.requestId}`,
      });
    } catch (err) {
      setSyncNotice({
        ok: false,
        text: err instanceof Error ? err.message : 'Failed to persist reply to target org',
      });
    } finally {
      setSubmittingSync(false);
    }
  };

  const handleCreateOrgReq = (e: React.FormEvent) => {
    e.preventDefault();
    const next = createRestockRequest(state, {
      productId: reqProdId,
      requestedQty: reqQty,
      note: reqNote,
      requestedBy: reqBy,
    });
    onUpdateState(next);
    setReqNote('');
    setNewReqOpen(false);
  };

  const activeSupplier = poModal
    ? state.suppliers.find((s) => s.id === poModal.supplierId)
    : undefined;
  const modalProducts = activeSupplier
    ? state.products.filter((p) => p.org === activeSupplier.org)
    : [];
  const activeProduct = poModal
    ? state.products.find(
        (p) =>
          p.id === poModal.productId ||
          (activeSupplier &&
            p.org === activeSupplier.org &&
            p.name.toLowerCase() === poModal.productName.trim().toLowerCase())
      )
    : undefined;

  return (
    <div className="space-y-4">
      {syncNotice && (
        <div
          className={`flex items-center justify-between rounded-xl border px-4 py-2.5 text-xs font-semibold ${
            syncNotice.ok
              ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
              : 'border-[#AF1718]/30 bg-[#FFDCE8] text-[#AF1718]'
          }`}
        >
          <span>{submittingSync ? 'Syncing with organization...' : syncNotice.text}</span>
          <button
            type="button"
            onClick={() => setSyncNotice(null)}
            className="ml-3 rounded p-0.5 hover:bg-black/5 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
      {/* Section 0: Two-Way Org Restock Notes & Delivery Clearance */}
      <section className="rounded-xl border border-[#AF1718]/20 bg-[#FFFBF8] p-4 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#AF1718] text-white">
              <BellRing className="w-3.5 h-3.5" />
            </span>
            <div>
              <h2 className="font-heading text-base font-bold text-[#2A1216]">
                Org Restock Notes &amp; Delivery Clearance ({scopedRequests.length})
              </h2>
              <p className="text-[11px] text-[#6E5A5E]">
                Orgs notify you here when low on stock. Contact supplier, dispatch PO, then notify org back that delivery is clear.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(['All', 'Pending', 'Supplier Contacted', 'Cleared & Delivery Scheduled'] as const).map(
              (f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setReqFilter(f)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                    reqFilter === f
                      ? 'bg-[#AF1718] text-white'
                      : 'bg-[#FFDCE8]/45 text-[#2A1216] hover:bg-[#FFDCE8]'
                  }`}
                >
                  {f === 'Cleared & Delivery Scheduled' ? 'Cleared' : f}
                </button>
              )
            )}
            <button
              type="button"
              onClick={() => setNewReqOpen(true)}
              className="inline-flex items-center gap-1 rounded-full border border-[#AF1718]/25 bg-white px-3 py-1 text-[11px] font-semibold text-[#AF1718] hover:bg-[#FFDCE8]/50 transition cursor-pointer"
            >
              <MessageSquarePlus className="w-3 h-3" />
              <span>Log Org Note</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {scopedRequests.map((r, idx) => (
              <motion.div
                key={r.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04 }}
                className="rounded-xl border border-[#AF1718]/20 bg-white p-3.5 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${ORG_BADGE[r.org]}`}
                    >
                      {r.org}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${REQ_STATUS_STYLE[r.status]}`}
                    >
                      {r.status}
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-heading text-sm font-bold text-[#2A1216]">{r.product}</h3>
                    <span className="text-xs font-bold text-[#AF1718] tabular-nums">
                      Need +{r.requestedQty} pcs
                    </span>
                  </div>

                  <div className="rounded-lg bg-[#FFF6F2] border border-[#AF1718]/10 p-2.5 text-xs text-[#2A1216]/90 leading-relaxed">
                    "{r.note}"
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-[#6E5A5E] font-mono">
                    <span>From: {r.requestedBy}</span>
                    <span>
                      {r.date} {r.timestamp}
                    </span>
                  </div>

                  {r.status === 'Cleared & Delivery Scheduled' && r.adminReply && (
                    <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-2 text-[11px] text-emerald-800 space-y-0.5">
                      <div className="font-semibold flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 shrink-0" />
                        <span>Notified Org Back · Clear</span>
                      </div>
                      <div>{r.adminReply}</div>
                      {r.notifiedBackAt && (
                        <div className="text-[10px] opacity-75 font-mono">
                          Sent {r.notifiedBackAt}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {r.status !== 'Cleared & Delivery Scheduled' && (
                  <div className="flex items-center gap-2 pt-1.5 border-t border-[#AF1718]/10">
                    <button
                      type="button"
                      onClick={() => openOrderForLowStock(r.productId, r.org, r.requestedQty, r.id)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#AF1718]/25 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#2A1216] hover:border-[#AF1718] hover:text-[#AF1718] transition cursor-pointer"
                    >
                      <Send className="w-3 h-3 text-[#AF1718]" />
                      <span>{r.poNumber ? r.poNumber : 'Send PO'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openNotifyBackModal(r)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#AF1718] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#8E1213] transition cursor-pointer"
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Notify Org Back</span>
                    </button>
                  </div>
                )}
              </motion.div>
            ))}
        </div>
      </section>

      {/* Section 1: Low-Stock Reorder Alerts */}
      <section className="rounded-xl border border-[#AF1718]/20 bg-[#FFFBF8] p-4 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#AF1718] text-white">
              <AlertTriangle className="w-3.5 h-3.5" />
            </span>
            <div>
              <h2 className="font-heading text-base font-bold text-[#2A1216]">
                Low-Stock Reorder Alerts ({lowStockSkus.length})
              </h2>
              <p className="text-[11px] text-[#6E5A5E]">
                Purchase Order dispatch for SKUs at or below reorder point.
              </p>
            </div>
          </div>
          {lowStockSkus.length === 0 && (
            <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-medium text-emerald-700">
              All SKUs stocked above reorder threshold
            </span>
          )}
        </div>

        {lowStockSkus.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
            {lowStockSkus.map((p, idx) => {
              const sup = getPrimarySupplier(p.org);
              const pendingPo = scopedOrders.find(
                (po) => po.productId === p.id && po.status === 'Ordered'
              );
              return (
                <motion.div
                  key={p.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.04 }}
                  className="rounded-xl border border-[#AF1718]/25 bg-white p-3.5 flex flex-col justify-between gap-3 shadow-2xs"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${ORG_BADGE[p.org]}`}
                      >
                        {p.org}
                      </span>
                      <span className="text-[11px] font-bold text-[#AF1718] tabular-nums">
                        {p.stock} / {p.reorderPoint} min
                      </span>
                    </div>
                    <div className="font-heading text-sm font-bold text-[#2A1216] leading-snug">
                      {p.name}
                    </div>
                    <div className="text-[11px] text-[#6E5A5E] font-mono">
                      {p.sku} · {p.category}
                    </div>
                    {sup && (
                      <div className="pt-1 border-t border-[#AF1718]/10 text-[11px]">
                        <div className="font-semibold text-[#2A1216] truncate">{sup.name}</div>
                        <div className="text-[#6E5A5E] font-mono">{sup.phone}</div>
                      </div>
                    )}
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={() => openOrderForLowStock(p.id, p.org, p.reorderPoint * 2)}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#AF1718] px-2.5 py-2 text-xs font-semibold text-white hover:bg-[#8E1213] transition cursor-pointer"
                    >
                      <Send className="w-3 h-3" />
                      <span>{pendingPo ? 'Reorder' : 'Send PO'}</span>
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 2: Verified Philippine Suppliers Directory */}
      <section className="rounded-xl border border-[#AF1718]/20 bg-[#FFFBF8] p-4 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Truck className="w-4 h-4 text-[#AF1718]" />
            <h2 className="font-heading text-base font-bold text-[#2A1216]">
              Verified Philippine Suppliers ({scopedSuppliers.length})
            </h2>
          </div>
          <AnimatedSearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search PH supplier, city, craft…"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {scopedSuppliers.map((s, idx) => (
            <motion.div
              key={s.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.03 }}
              whileHover={{ y: -2 }}
              className="rounded-xl border border-[#AF1718]/15 bg-white p-3.5 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span
                      className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold mb-1 ${ORG_BADGE[s.org]}`}
                    >
                      {s.org}
                    </span>
                    <h3 className="font-heading text-sm font-bold text-[#2A1216] leading-snug">
                      {s.name}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => openOrderForSupplier(s)}
                    className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[#AF1718] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#8E1213] transition cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Order</span>
                  </button>
                </div>

                <p className="text-xs text-[#6E5A5E] leading-relaxed">{s.specialty}</p>

                <div className="grid grid-cols-2 gap-1.5 pt-1 text-[11px] text-[#2A1216]/80">
                  <div className="inline-flex items-center gap-1 truncate">
                    <MapPin className="w-3 h-3 text-[#AF1718] shrink-0" />
                    <span className="truncate">{s.location}</span>
                  </div>
                  <div className="inline-flex items-center gap-1 justify-end tabular-nums">
                    <Clock className="w-3 h-3 text-[#AF1718] shrink-0" />
                    <span>
                      {s.leadTimeDays}d lead · MOQ {s.moq}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#AF1718]/10 text-[11px]">
                <span className="inline-flex items-center gap-1 rounded-md bg-[#FFF6F2] border border-[#AF1718]/15 px-2 py-1 font-mono text-[#2A1216]">
                  <Phone className="w-3 h-3 text-[#AF1718]" />
                  <span>{s.phone}</span>
                </span>
                <a
                  href={`mailto:${s.email}`}
                  className="inline-flex items-center gap-1 rounded-md bg-[#FFF6F2] border border-[#AF1718]/15 px-2 py-1 text-[#2A1216] hover:border-[#AF1718] hover:text-[#AF1718] transition truncate max-w-full"
                >
                  <Mail className="w-3 h-3 text-[#AF1718] shrink-0" />
                  <span className="truncate">{s.email}</span>
                </a>
                {s.website && (
                  <a
                    href={`https://${s.website}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[#AF1718] hover:underline ml-auto"
                  >
                    <Globe className="w-3 h-3" />
                    <span>{s.website}</span>
                  </a>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Section 3: Purchase Orders Ledger */}
      <section className="rounded-xl border border-[#AF1718]/20 bg-[#FFFBF8] p-4 shadow-2xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <PackageCheck className="w-4 h-4 text-[#AF1718]" />
            <h2 className="font-heading text-base font-bold text-[#2A1216]">
              Purchase Orders Ledger ({scopedOrders.length})
            </h2>
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg border border-[#AF1718]/15 bg-white">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FFDCE8]/45 text-[10px] font-semibold uppercase tracking-wider text-[#AF1718]">
              <tr>
                <th className="py-2.5 px-3">PO #</th>
                <th className="py-2.5 px-3">Timestamp</th>
                <th className="py-2.5 px-3">Org</th>
                <th className="py-2.5 px-3">Supplier</th>
                <th className="py-2.5 px-3">Product</th>
                <th className="py-2.5 px-3 text-right">Qty</th>
                <th className="py-2.5 px-3 text-right">Total Cost</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#AF1718]/10">
              {scopedOrders.map((po) => (
                <tr key={po.id} className="hover:bg-[#FFF6F2]/70 transition">
                  <td className="py-2.5 px-3 font-mono font-semibold text-[#2A1216]">
                    {po.poNumber}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-[11px] text-[#6E5A5E]">
                    {po.date} {po.timestamp}
                  </td>
                  <td className="py-2.5 px-3">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${ORG_BADGE[po.org]}`}
                    >
                      {po.org}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 font-medium text-[#2A1216]">{po.supplierName}</td>
                  <td className="py-2.5 px-3 text-[#2A1216]">
                    <div>{po.product}</div>
                    {po.note && (
                      <div className="text-[10px] text-[#6E5A5E] italic mt-0.5">
                        Note: {po.note}
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums font-semibold">{po.qty}</td>
                  <td className="py-2.5 px-3 text-right tabular-nums font-semibold text-[#AF1718]">
                    {formatPHP(po.totalCost)}
                  </td>
                  <td className="py-2.5 px-3">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        po.status === 'Received'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {po.status}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    {po.status === 'Ordered' ? (
                      <button
                        type="button"
                        onClick={() => onUpdateState(markPoReceived(state, po.id, actorEmail))}
                        className="rounded-md bg-[#AF1718] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#8E1213] transition cursor-pointer"
                      >
                        Mark Received (+Stock)
                      </button>
                    ) : (
                      <span className="text-[11px] text-[#6E5A5E]">Restocked</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modal 1: Dispatch Purchase Order */}
      <AnimatePresence>
        {poModal && activeSupplier && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A1216]/45 backdrop-blur-xs p-4"
          >
            <motion.form
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onSubmit={handleSubmitPo}
              className="w-full max-w-md rounded-2xl border border-[#AF1718]/25 bg-[#FFFBF8] p-5 shadow-2xl space-y-4"
            >
              <div className="flex items-start justify-between border-b border-[#AF1718]/15 pb-3">
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#AF1718]">
                    {activeSupplier.org} · Dispatch PO
                  </div>
                  <h3 className="font-heading text-lg font-bold text-[#2A1216]">
                    {activeSupplier.name}
                  </h3>
                  <div className="text-[11px] text-[#6E5A5E] font-mono">
                    {activeSupplier.phone} · Lead {activeSupplier.leadTimeDays}d
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPoModal(null)}
                  className="rounded-full p-1 text-[#6E5A5E] hover:bg-[#FFDCE8] hover:text-[#AF1718] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                {!poModal.lockSupplier && (
                  <div>
                    <label className="block font-semibold text-[#2A1216] mb-1">Supplier</label>
                    <select
                      value={poModal.supplierId}
                      onChange={(e) => {
                        const nextSup = state.suppliers.find((s) => s.id === e.target.value);
                        if (!nextSup) return;
                        const firstProd =
                          state.products.find((p) => p.org === nextSup.org) || state.products[0];
                        setPoModal({
                          ...poModal,
                          supplierId: nextSup.id,
                          productId: firstProd?.id,
                          productName: firstProd?.name || poModal.productName,
                          qty: Math.max(poModal.qty, nextSup.moq),
                        });
                      }}
                      className="w-full rounded-lg border border-[#AF1718]/20 bg-white px-3 py-2 text-xs text-[#2A1216] focus:border-[#AF1718] focus:outline-none"
                    >
                      {state.suppliers
                        .filter((s) => s.org === activeSupplier.org)
                        .map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name} (MOQ {s.moq})
                          </option>
                        ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block font-semibold text-[#2A1216] mb-1">
                    Product / Material
                  </label>
                  <input
                    type="text"
                    required
                    list="org-sku-hints"
                    value={poModal.productName}
                    onChange={(e) => {
                      const val = e.target.value;
                      const match = modalProducts.find(
                        (p) => p.name.toLowerCase() === val.trim().toLowerCase()
                      );
                      setPoModal({
                        ...poModal,
                        productName: val,
                        productId: match?.id,
                      });
                    }}
                    placeholder="Type product or material name…"
                    className="w-full rounded-lg border border-[#AF1718]/20 bg-white px-3 py-2 text-xs text-[#2A1216] focus:border-[#AF1718] focus:outline-none"
                  />
                  <datalist id="org-sku-hints">
                    {modalProducts.map((p) => (
                      <option key={p.id} value={p.name}>
                        {p.sku} · Stock {p.stock}
                      </option>
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block font-semibold text-[#2A1216] mb-1">
                    Order Quantity (Supplier MOQ: {activeSupplier.moq})
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={5000}
                    value={poModal.qty}
                    onChange={(e) =>
                      setPoModal({ ...poModal, qty: Math.max(1, Number(e.target.value) || 1) })
                    }
                    className="w-full rounded-lg border border-[#AF1718]/20 bg-white px-3 py-2 text-xs text-[#2A1216] focus:border-[#AF1718] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#2A1216] mb-1">
                    Note to Supplier (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={poModal.note}
                    onChange={(e) => setPoModal({ ...poModal, note: e.target.value })}
                    placeholder="Specs, shade/size breakdown, or urgent delivery instructions…"
                    className="w-full rounded-lg border border-[#AF1718]/20 bg-white px-3 py-2 text-xs text-[#2A1216] focus:border-[#AF1718] focus:outline-none"
                  />
                </div>

                <div className="rounded-lg bg-[#FFDCE8]/45 border border-[#AF1718]/15 p-3 flex items-center justify-between">
                  <span className="text-[#6E5A5E]">
                    Estimated PO Cost ({poModal.qty} × {formatPHP(activeProduct?.unitCost ?? 500)})
                  </span>
                  <span className="font-heading text-base font-bold text-[#AF1718] tabular-nums">
                    {formatPHP(poModal.qty * (activeProduct?.unitCost ?? 500))}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPoModal(null)}
                  className="rounded-full border border-[#AF1718]/20 px-4 py-2 text-xs font-semibold text-[#2A1216] hover:bg-[#FFDCE8]/40 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#AF1718] px-5 py-2 text-xs font-semibold text-white hover:bg-[#8E1213] transition cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Issue Purchase Order</span>
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal 2: Notify Org Back (Delivery & Transaction Clear) */}
      <AnimatePresence>
        {replyModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A1216]/45 backdrop-blur-xs p-4"
          >
            <motion.form
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onSubmit={handleSendNotifyBack}
              className="w-full max-w-md rounded-2xl border border-[#AF1718]/25 bg-[#FFFBF8] p-5 shadow-2xl space-y-4"
            >
              <div className="flex items-start justify-between border-b border-[#AF1718]/15 pb-3">
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#AF1718]">
                    Notify {replyModal.req.org} Back
                  </div>
                  <h3 className="font-heading text-lg font-bold text-[#2A1216]">
                    Confirm Delivery &amp; Transaction Clear
                  </h3>
                  <div className="text-[11px] text-[#6E5A5E]">
                    To: {replyModal.req.requestedBy} · {replyModal.req.product} (+
                    {replyModal.req.requestedQty} pcs)
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setReplyModal(null)}
                  className="rounded-full p-1 text-[#6E5A5E] hover:bg-[#FFDCE8] hover:text-[#AF1718] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2 text-xs">
                <label className="block font-semibold text-[#2A1216]">
                  Superadmin Clearance Note to Org
                </label>
                <textarea
                  rows={3}
                  value={replyModal.message}
                  onChange={(e) => setReplyModal({ ...replyModal, message: e.target.value })}
                  className="w-full rounded-xl border border-[#AF1718]/20 bg-white px-3 py-2 text-xs text-[#2A1216] focus:border-[#AF1718] focus:outline-none"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReplyModal(null)}
                  className="rounded-full border border-[#AF1718]/20 px-4 py-2 text-xs font-semibold text-[#2A1216] hover:bg-[#FFDCE8]/40 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#AF1718] px-5 py-2 text-xs font-semibold text-white hover:bg-[#8E1213] transition cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Send Clearance Notice</span>
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal 3: Log New Org Restock Request */}
      <AnimatePresence>
        {newReqOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A1216]/45 backdrop-blur-xs p-4"
          >
            <motion.form
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onSubmit={handleCreateOrgReq}
              className="w-full max-w-md rounded-2xl border border-[#AF1718]/25 bg-[#FFFBF8] p-5 shadow-2xl space-y-4"
            >
              <div className="flex items-start justify-between border-b border-[#AF1718]/15 pb-3">
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#AF1718]">
                    Org Restock Inbox
                  </div>
                  <h3 className="font-heading text-lg font-bold text-[#2A1216]">
                    Log Org Low-Stock Note
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setNewReqOpen(false)}
                  className="rounded-full p-1 text-[#6E5A5E] hover:bg-[#FFDCE8] hover:text-[#AF1718] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-[#2A1216] mb-1">Product SKU</label>
                  <select
                    value={reqProdId}
                    onChange={(e) => setReqProdId(e.target.value)}
                    className="w-full rounded-lg border border-[#AF1718]/20 bg-white px-3 py-2"
                  >
                    {state.products
                      .filter((p) => orgFilter === 'All Houses' || p.org === orgFilter)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          [{p.org}] {p.name} (Stock: {p.stock})
                        </option>
                      ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-semibold text-[#2A1216] mb-1">
                      Requested Qty
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={reqQty}
                      onChange={(e) => setReqQty(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full rounded-lg border border-[#AF1718]/20 bg-white px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#2A1216] mb-1">
                      Org Representative
                    </label>
                    <input
                      type="text"
                      value={reqBy}
                      onChange={(e) => setReqBy(e.target.value)}
                      className="w-full rounded-lg border border-[#AF1718]/20 bg-white px-3 py-2"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-[#2A1216] mb-1">Restock Note</label>
                  <textarea
                    rows={3}
                    value={reqNote}
                    onChange={(e) => setReqNote(e.target.value)}
                    placeholder="e.g. Low stocks on shelf, requesting supplier restock."
                    className="w-full rounded-xl border border-[#AF1718]/20 bg-white px-3 py-2"
                    required
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setNewReqOpen(false)}
                  className="rounded-full border border-[#AF1718]/20 px-4 py-2 text-xs font-semibold text-[#2A1216] hover:bg-[#FFDCE8]/40 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#AF1718] px-5 py-2 text-xs font-semibold text-white hover:bg-[#8E1213] transition cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Submit Note</span>
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
