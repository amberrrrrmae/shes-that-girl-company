import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Download, X, ArrowUpRight, RotateCcw, Calendar, ChevronDown, ChevronUp } from 'lucide-react';
import {
  appendActivity,
  createServerRecalculatedOrder,
  formatPHP,
  type AdminStoreState,
  type HouseFilter,
  type SalesFactRow,
} from '../../data/adminStore';
import { AnimatedSearchBar } from '../../components/admin/AnimatedSearchBar';

interface ModuleProps {
  state: AdminStoreState;
  orgFilter: HouseFilter;
  actorEmail: string;
  onUpdateState: (next: AdminStoreState) => void;
  onSelectOrg?: (org: HouseFilter) => void;
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/* 1. SUBSYSTEMS (3 Houses / Organizations) */
export const SubsystemsView: React.FC<ModuleProps> = ({ state, orgFilter, onSelectOrg }) => {
  const allHouses: {
    name: 'Poise on Paper' | 'Allure' | 'Fitte';
    headerBg: string;
    headerText: string;
    tag: string;
  }[] = [
    { name: 'Poise on Paper', headerBg: '#B6DFF8', headerText: '#0F2735', tag: 'Journal Essentials' },
    { name: 'Allure', headerBg: '#FFDCE8', headerText: '#3A1220', tag: 'Beauty Essentials' },
    { name: 'Fitte', headerBg: '#AF1718', headerText: '#FFF1EC', tag: 'Fashion Essentials' },
  ];
  const houses =
    orgFilter === 'All Houses' ? allHouses : allHouses.filter((h) => h.name === orgFilter);

  const scopedActivity = state.activityLogs.filter(
    (l) => orgFilter === 'All Houses' || l.org === orgFilter
  );

  const telemetry = houses.map((h) => {
    const rows = state.sales.filter((s) => s.org === h.name);
    const rev = rows.reduce((a, s) => a + s.netRevenue, 0);
    const prof = rows.reduce((a, s) => a + s.profit, 0);
    const aov = rows.length ? rev / rows.length : 0;
    const marginPct = rev ? ((prof / rev) * 100).toFixed(1) : '0.0';
    const retCount = rows.filter((r) => r.returned).length;
    const skus = state.products.filter((p) => p.org === h.name);
    const lowStock = skus.filter((p) => p.stock <= p.reorderPoint).length;
    const dmgLoss = state.damages.filter((d) => d.org === h.name).reduce((a, d) => a + d.lossAmount, 0);
    const users = state.accounts.filter((a) => a.org === h.name);
    const locked = users.filter((u) => u.status === 'locked').length;
    const inq = state.inquiries.filter((i) => i.house === h.name && i.status === 'New').length;
    const topSku = skus.slice().sort((a, b) => b.unitPrice - a.unitPrice)[0]?.name || '—';
    return { ...h, rev, prof, orders: rows.length, aov, marginPct, retCount, skusCount: skus.length, lowStock, dmgLoss, usersCount: users.length, locked, inq, topSku };
  });

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {telemetry.map((h, i) => (
          <motion.div
            key={h.name}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
            whileHover={{ y: -2 }}
            className="overflow-hidden rounded-xl border border-[#AF1718]/20 bg-[#FFFBF8] shadow-xs"
          >
            <div
              className="px-4 py-3 flex items-center justify-between"
              style={{ backgroundColor: h.headerBg, color: h.headerText }}
            >
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.18em] opacity-80">
                  {h.tag}
                </div>
                <h3 className="font-heading text-lg font-bold">{h.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => onSelectOrg?.(h.name)}
                className="inline-flex items-center gap-1 rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold text-[#2A1216] hover:bg-white cursor-pointer shadow-2xs"
              >
                <span>Scope</span>
                <ArrowUpRight className="w-3 h-3 text-[#AF1718]" />
              </button>
            </div>

            <div className="p-4 grid grid-cols-2 gap-3 text-xs">
              <div>
                <div className="text-[#6E5A5E]">3Y Revenue</div>
                <div className="font-semibold text-sm tabular-nums text-[#2A1216]">{formatPHP(h.rev)}</div>
              </div>
              <div>
                <div className="text-[#6E5A5E]">Net Profit</div>
                <div className="font-semibold text-sm tabular-nums text-emerald-700">{formatPHP(h.prof)}</div>
              </div>
              <div>
                <div className="text-[#6E5A5E]">Orders / AOV</div>
                <div className="font-semibold tabular-nums text-[#2A1216]">
                  {h.orders} · {formatPHP(h.aov)}
                </div>
              </div>
              <div>
                <div className="text-[#6E5A5E]">Locked / New Inq</div>
                <div className="font-semibold text-[#AF1718]">
                  {h.locked} / {h.inq}
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-7 rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8] p-4 overflow-x-auto">
          <h3 className="font-heading text-base font-bold text-[#2A1216] mb-3">
            House Telemetry &amp; Health
          </h3>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#AF1718]/15 text-[10px] font-semibold uppercase tracking-wider text-[#AF1718]">
                <th className="py-2 pr-3">House</th>
                <th className="py-2 px-2 text-right">Margin</th>
                <th className="py-2 px-2 text-right">Damage Loss</th>
                <th className="py-2 px-2 text-right">Low Stock</th>
                <th className="py-2 px-2 text-right">Accounts</th>
                <th className="py-2 pl-3">Flagship Piece</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#AF1718]/10">
              {telemetry.map((t) => (
                <tr key={t.name} className="hover:bg-[#FFDCE8]/25">
                  <td className="py-2.5 pr-3 font-semibold text-[#2A1216]">{t.name}</td>
                  <td className="py-2.5 px-2 text-right tabular-nums text-emerald-700 font-medium">{t.marginPct}%</td>
                  <td className="py-2.5 px-2 text-right tabular-nums text-[#AF1718]">{formatPHP(t.dmgLoss)}</td>
                  <td className="py-2.5 px-2 text-right">
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${t.lowStock > 0 ? 'bg-[#FFDCE8] text-[#AF1718]' : 'bg-emerald-50 text-emerald-700'}`}>
                      {t.lowStock} / {t.skusCount}
                    </span>
                  </td>
                  <td className="py-2.5 px-2 text-right tabular-nums">{t.usersCount}</td>
                  <td className="py-2.5 pl-3 text-[#2A1216]/80">{t.topSku}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="xl:col-span-5 rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8] p-4">
          <h3 className="font-heading text-base font-bold text-[#2A1216] mb-3">
            Latest Cross-House Activity
          </h3>
          <div className="space-y-2 max-h-56 overflow-y-auto pr-1 text-xs">
            {scopedActivity.slice(0, 6).map((log) => (
              <div
                key={log.id}
                className="flex items-start justify-between gap-2 rounded-lg border border-[#AF1718]/10 bg-[#FFF6F2] px-3 py-2"
              >
                <div>
                  <div className="font-semibold text-[#2A1216]">
                    {log.org} · <span className="text-[#AF1718]">{log.action}</span>
                  </div>
                  <div className="text-[11px] text-[#6E5A5E]">{log.detail}</div>
                </div>
                <span className="shrink-0 font-mono text-[10px] text-[#6E5A5E]">{log.timestamp}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

/* 2. PRODUCTS (Strictly Read-Only Catalog — No Add / Delete) */
export const ProductsView: React.FC<{ state: AdminStoreState; orgFilter: HouseFilter }> = ({
  state,
  orgFilter,
}) => {
  const [search, setSearch] = useState('');

  const items = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.products.filter((p) => {
      const orgOk = orgFilter === 'All Houses' || p.org === orgFilter;
      const qOk =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return orgOk && qOk;
    });
  }, [state.products, orgFilter, search]);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8] p-3.5 flex flex-wrap items-center justify-between gap-3">
        <AnimatedSearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search SKU, product, category…"
        />
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-[11px] font-medium text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Live Org Sync
          </span>
          <span className="rounded-full bg-[#FFDCE8]/70 px-3 py-1 text-[11px] font-medium text-[#AF1718]">
            Read-Only Catalog · {items.length} SKUs
          </span>
        </div>
      </div>

      <div className="rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8] overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[#AF1718]/15 bg-[#FFDCE8]/25 text-[11px] font-medium text-[#AF1718]">
              <th className="py-2.5 px-4">SKU</th>
              <th className="py-2.5 px-3">Product</th>
              <th className="py-2.5 px-3">House</th>
              <th className="py-2.5 px-3">Category</th>
              <th className="py-2.5 px-3 text-right">Cost</th>
              <th className="py-2.5 px-3 text-right">Price</th>
              <th className="py-2.5 px-3 text-right">Margin</th>
              <th className="py-2.5 px-4 text-right">Stock</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F2ECEA]">
            {items.map((p) => {
              const margin = p.unitPrice ? (((p.unitPrice - p.unitCost) / p.unitPrice) * 100).toFixed(0) : '0';
              return (
                <tr key={p.id} className="hover:bg-[#FFDCE8]/20">
                  <td className="py-2.5 px-4 font-mono text-[11px] text-[#6E5A5E]">{p.sku}</td>
                  <td className="py-2.5 px-3 font-medium text-[#2A1216]">
                    <span>{p.name}</span>
                    {p.source === 'Org Sync' && (
                      <span className="ml-2 rounded-full bg-[#B6DFF8]/65 px-2 py-0.5 text-[9px] font-semibold text-[#0F2735]">
                        Org Sync
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-[#6E5A5E]">{p.org}</td>
                  <td className="py-2.5 px-3 text-[#6E5A5E]">{p.category}</td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-[#6E5A5E]">{formatPHP(p.unitCost)}</td>
                  <td className="py-2.5 px-3 text-right font-semibold tabular-nums">{formatPHP(p.unitPrice)}</td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-emerald-700">{margin}%</td>
                  <td className="py-2.5 px-4 text-right tabular-nums font-semibold text-[#2A1216]">{p.stock}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* 3. INVENTORY (Strictly Read-Only Stock Levels, Damages & Movements Across Houses) */
export const InventoryView: React.FC<{ state: AdminStoreState; orgFilter: HouseFilter }> = ({
  state,
  orgFilter,
}) => {
  const products = useMemo(
    () => state.products.filter((p) => orgFilter === 'All Houses' || p.org === orgFilter),
    [state.products, orgFilter]
  );
  const movements = useMemo(
    () => state.stockMovements.filter((m) => orgFilter === 'All Houses' || m.org === orgFilter),
    [state.stockMovements, orgFilter]
  );
  const damages = useMemo(
    () => state.damages.filter((d) => orgFilter === 'All Houses' || d.org === orgFilter),
    [state.damages, orgFilter]
  );
  const totalDamageLoss = damages.reduce((a, d) => a + d.lossAmount, 0);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-7 rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8] overflow-x-auto">
          <div className="px-4 py-3 border-b border-[#AF1718]/15 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-heading text-base font-bold text-[#2A1216]">Stock Levels</h3>
            <span className="rounded-full bg-[#FFDCE8]/70 px-3 py-1 text-[11px] font-medium text-[#AF1718]">
              Read-Only · Synced from Houses
            </span>
          </div>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#AF1718]/15 bg-[#FFDCE8]/20 text-[11px] font-medium text-[#AF1718]">
                <th className="py-2.5 px-4">SKU</th>
                <th className="py-2.5 px-3">Product</th>
                <th className="py-2.5 px-3">House</th>
                <th className="py-2.5 px-3 text-right">Stock</th>
                <th className="py-2.5 px-3 text-right">Reorder Pt</th>
                <th className="py-2.5 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2ECEA]">
              {products.map((p) => {
                const isLow = p.stock <= p.reorderPoint;
                return (
                  <tr key={p.id} className="hover:bg-[#FFDCE8]/20">
                    <td className="py-2.5 px-4 font-mono text-[11px] text-[#6E5A5E]">{p.sku}</td>
                    <td className="py-2.5 px-3 font-medium text-[#2A1216]">{p.name}</td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          p.org === 'Poise on Paper'
                            ? 'bg-[#B6DFF8]/65 text-[#0F2735]'
                            : p.org === 'Allure'
                            ? 'bg-[#FFDCE8] text-[#6B152B]'
                            : 'bg-[#AF1718]/12 text-[#AF1718]'
                        }`}
                      >
                        {p.org}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                          isLow ? 'bg-[#FFDCE8] text-[#AF1718]' : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {p.stock}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums text-[#6E5A5E]">
                      {p.reorderPoint}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          isLow
                            ? 'bg-[#FFDCE8] text-[#AF1718]'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {isLow ? 'Low Stock' : 'In Stock'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="xl:col-span-5 space-y-4">
          {/* Damages & Write-Offs */}
          <div className="rounded-xl border border-[#AF1718]/20 bg-[#FFFBF8] p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-base font-bold text-[#2A1216]">Damages &amp; Write-Offs</h3>
              <span className="text-xs font-semibold text-[#AF1718]">
                Loss: {formatPHP(totalDamageLoss)}
              </span>
            </div>
            <div className="max-h-48 overflow-y-auto divide-y divide-[#F2ECEA] text-xs">
              {damages.map((d) => (
                <div key={d.id} className="py-2 flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold text-[#2A1216]">
                      {d.qty}× {d.product} <span className="text-[#6E5A5E] font-normal">({d.org})</span>
                    </div>
                    <div className="text-[11px] text-[#6E5A5E]">{d.reason}</div>
                    <div className="text-[10px] font-mono text-[#8E7E81]">
                      {d.date} {d.timestamp} · {d.reportedBy}
                    </div>
                  </div>
                  <span className="font-semibold text-[#AF1718] tabular-nums">
                    -{formatPHP(d.lossAmount)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Stock Movements */}
          <div className="rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8] p-4 space-y-2.5">
            <div className="font-heading text-base font-bold text-[#2A1216]">Stock Movements</div>
            <div className="max-h-48 overflow-y-auto divide-y divide-[#F2ECEA] text-xs">
              {movements.slice(0, 15).map((m) => (
                <div key={m.id} className="py-2 flex items-center justify-between">
                  <div>
                    <div className="font-medium text-[#2A1216]">
                      {m.product} <span className="text-[11px] text-[#8E7E81] font-normal">({m.org})</span>
                    </div>
                    <div className="text-[11px] text-[#8E7E81]">
                      {m.date} {m.timestamp} · {m.reason} · {m.ref}
                    </div>
                  </div>
                  <span className={`font-semibold tabular-nums ${m.delta >= 0 ? 'text-emerald-700' : 'text-[#AF1718]'}`}>
                    {m.delta >= 0 ? `+${m.delta}` : m.delta}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* 4. SALES (3-Year Transaction Ledger + Date/Month/Year Filters) */
export const SalesView: React.FC<ModuleProps> = ({
  state,
  orgFilter,
  actorEmail,
  onUpdateState,
}) => {
  const [year, setYear] = useState<'All' | '2026' | '2025' | '2024'>('All');
  const [month, setMonth] = useState<'All' | number>('All');
  const [exactDate, setExactDate] = useState('');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const [prodId, setProdId] = useState(state.products[0]?.id || 'p1');
  const [qty, setQty] = useState(1);
  const [disc, setDisc] = useState(0);
  const [cust, setCust] = useState('Camille Villanueva');
  const [pay, setPay] = useState<SalesFactRow['paymentMethod']>('GCash');

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.sales.filter((s) => {
      if (orgFilter !== 'All Houses' && s.org !== orgFilter) return false;
      if (exactDate) return s.date === exactDate;
      if (year !== 'All' && String(s.year) !== year) return false;
      if (month !== 'All' && s.month !== month) return false;
      if (q && !s.customer.toLowerCase().includes(q) && !s.product.toLowerCase().includes(q) && !s.orderNumber.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [state.sales, orgFilter, year, month, exactDate, search]);

  const exportCsv = () => {
    const header = 'Order,Date,Time,Org,Product,Customer,MOP,Qty,Gross,Discount,Net,Profit';
    const body = rows.map((r) =>
      [r.orderNumber, r.date, r.timestamp, `"${r.org}"`, `"${r.product}"`, `"${r.customer}"`, `"${r.paymentMethod}"`, r.qty, r.grossSales, r.discount, r.netRevenue, r.profit].join(',')
    );
    const blob = new Blob([[header, ...body].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sales-${year}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleNewSale = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateState(
      createServerRecalculatedOrder(state, {
        productId: prodId,
        qty,
        discountPct: disc,
        customer: cust,
        segment: 'Returning',
        region: 'Negros Occidental',
        city: 'Bacolod City',
        paymentMethod: pay,
        actor: actorEmail,
      })
    );
    setModalOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8] p-3.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <AnimatedSearchBar value={search} onChange={setSearch} placeholder="Search order, product, customer…" className="w-56" />
          <div className="inline-flex rounded-lg border border-[#AF1718]/20 bg-[#FFDCE8]/35 p-0.5 text-xs">
            {(['All', '2026', '2025', '2024'] as const).map((y) => (
              <button
                key={y}
                type="button"
                onClick={() => {
                  setExactDate('');
                  setYear(y);
                }}
                className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                  !exactDate && year === y ? 'bg-[#AF1718] text-white' : 'text-[#2A1216]/75'
                }`}
              >
                {y === 'All' ? '3Y' : y}
              </button>
            ))}
          </div>
          <select
            value={month}
            onChange={(e) => {
              setExactDate('');
              setMonth(e.target.value === 'All' ? 'All' : Number(e.target.value));
            }}
            className="rounded-lg border border-[#AF1718]/20 bg-white px-2 py-1.5 text-xs"
          >
            <option value="All">Month: All</option>
            {MONTH_NAMES.map((m, i) => (
              <option key={m} value={i + 1}>{m}</option>
            ))}
          </select>
          <div className="inline-flex items-center gap-1 rounded-lg border border-[#AF1718]/20 bg-white px-2 py-1 text-xs">
            <Calendar className="w-3 h-3 text-[#AF1718]" />
            <input type="date" value={exactDate} min="2024-01-01" max="2026-12-31" onChange={(e) => setExactDate(e.target.value)} className="bg-transparent text-xs focus:outline-none" />
          </div>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#AF1718]/25 px-3 py-1.5 text-xs font-medium hover:bg-[#FFDCE8]/40 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#AF1718]" /> CSV
          </button>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#AF1718] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#8E1213] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Record Sale
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8] overflow-x-auto max-h-[540px] overflow-y-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead className="sticky top-0 bg-[#FFF6F2]">
            <tr className="border-b border-[#AF1718]/15 text-[11px] font-medium text-[#AF1718]">
              <th className="py-2.5 px-4">Order</th>
              <th className="py-2.5 px-3">Date &amp; Time</th>
              <th className="py-2.5 px-3">House</th>
              <th className="py-2.5 px-3">Product</th>
              <th className="py-2.5 px-3">Customer</th>
              <th className="py-2.5 px-3">MOP</th>
              <th className="py-2.5 px-3 text-right">Net</th>
              <th className="py-2.5 px-4 text-right">Profit</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F2ECEA]">
            {rows.slice(0, 80).map((r) => (
              <tr key={r.id} className="hover:bg-[#FFDCE8]/20">
                <td className="py-2 px-4 font-mono text-[11px]">{r.orderNumber}</td>
                <td className="py-2 px-3 tabular-nums text-[#6E5A5E]">{r.date} {r.timestamp}</td>
                <td className="py-2 px-3 text-[#6E5A5E]">{r.org}</td>
                <td className="py-2 px-3 font-medium">{r.product} ({r.qty})</td>
                <td className="py-2 px-3">{r.customer}</td>
                <td className="py-2 px-3 text-[#6E5A5E]">{r.paymentMethod}</td>
                <td className="py-2 px-3 text-right font-semibold tabular-nums">{formatPHP(r.netRevenue)}</td>
                <td className="py-2 px-4 text-right tabular-nums text-emerald-700">{formatPHP(r.profit)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A1216]/55 p-4" onClick={() => setModalOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-2xl border border-[#AF1718]/25 bg-[#FFFBF8] p-5 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#AF1718]/15">
              <h3 className="font-heading text-base font-bold">Record Sale</h3>
              <button type="button" onClick={() => setModalOpen(false)} className="cursor-pointer"><X className="w-4 h-4 text-[#AF1718]" /></button>
            </div>
            <form onSubmit={handleNewSale} className="mt-4 space-y-3 text-xs">
              <select value={prodId} onChange={(e) => setProdId(e.target.value)} className="w-full rounded-lg border border-[#AF1718]/20 bg-white px-3 py-2">
                {state.products.map((p) => (
                  <option key={p.id} value={p.id}>{p.org} — {p.name} ({formatPHP(p.unitPrice)})</option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <input type="number" min={1} value={qty} onChange={(e) => setQty(Number(e.target.value) || 1)} placeholder="Qty" className="rounded-lg border border-[#AF1718]/20 bg-white px-3 py-2" />
                <input type="number" min={0} max={40} value={disc} onChange={(e) => setDisc(Number(e.target.value) || 0)} placeholder="Discount %" className="rounded-lg border border-[#AF1718]/20 bg-white px-3 py-2" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input required value={cust} onChange={(e) => setCust(e.target.value)} placeholder="Customer" className="rounded-lg border border-[#AF1718]/20 bg-white px-3 py-2" />
                <select value={pay} onChange={(e) => setPay(e.target.value as SalesFactRow['paymentMethod'])} className="rounded-lg border border-[#AF1718]/20 bg-white px-3 py-2">
                  <option>GCash</option>
                  <option>Credit Card</option>
                  <option>Bank Transfer</option>
                  <option>Cash on Delivery</option>
                </select>
              </div>
              <button type="submit" className="w-full rounded-full bg-[#AF1718] py-2 font-subheading tracking-widest text-white hover:bg-[#8E1213] cursor-pointer">Commit Sale</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

/* 5. ORDERS (Fulfillment & Returns Toggle) */
export const OrdersView: React.FC<ModuleProps> = ({
  state,
  orgFilter,
  actorEmail,
  onUpdateState,
}) => {
  const [status, setStatus] = useState<'All' | 'Fulfilled' | 'Returned'>('All');
  const [search, setSearch] = useState('');

  const orders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.sales.filter((s) => {
      const orgOk = orgFilter === 'All Houses' || s.org === orgFilter;
      const stOk = status === 'All' || (status === 'Returned' ? s.returned : !s.returned);
      const qOk = !q || s.orderNumber.toLowerCase().includes(q) || s.customer.toLowerCase().includes(q) || s.product.toLowerCase().includes(q);
      return orgOk && stOk && qOk;
    });
  }, [state.sales, orgFilter, status, search]);

  const toggleReturn = (row: SalesFactRow) => {
    const nextSales = state.sales.map((s) =>
      s.id === row.id ? { ...s, returned: !s.returned } : s
    );
    onUpdateState(
      appendActivity(
        { ...state, sales: nextSales },
        {
          actor: actorEmail,
          org: row.org,
          action: row.returned ? 'Restored Order' : 'Marked Returned',
          detail: `${row.orderNumber} · ${row.product}`,
          category: 'Order',
        }
      )
    );
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8] p-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <AnimatedSearchBar value={search} onChange={setSearch} placeholder="Search order or customer…" />
          <div className="inline-flex rounded-lg border border-[#AF1718]/20 bg-[#FFDCE8]/35 p-0.5 text-xs">
            {(['All', 'Fulfilled', 'Returned'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatus(s)}
                className={`rounded-md px-3 py-1 font-medium cursor-pointer ${
                  status === s ? 'bg-[#AF1718] text-white' : 'text-[#2A1216]/75'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
        <span className="text-xs text-[#6E5A5E]">{orders.length} orders</span>
      </div>

      <div className="rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8] overflow-x-auto max-h-[540px] overflow-y-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead className="sticky top-0 bg-[#FFF6F2]">
            <tr className="border-b border-[#AF1718]/15 text-[11px] font-medium text-[#AF1718]">
              <th className="py-2.5 px-4">Order</th>
              <th className="py-2.5 px-3">Date &amp; Time</th>
              <th className="py-2.5 px-3">Customer</th>
              <th className="py-2.5 px-3">House</th>
              <th className="py-2.5 px-3">MOP</th>
              <th className="py-2.5 px-3">Status</th>
              <th className="py-2.5 px-3 text-right">Total</th>
              <th className="py-2.5 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F2ECEA]">
            {orders.slice(0, 60).map((o) => (
              <tr key={o.id} className="hover:bg-[#FFDCE8]/20">
                <td className="py-2.5 px-4 font-mono text-[11px]">{o.orderNumber}</td>
                <td className="py-2.5 px-3 tabular-nums text-[#6E5A5E]">{o.date} {o.timestamp}</td>
                <td className="py-2.5 px-3 font-medium">{o.customer}</td>
                <td className="py-2.5 px-3 text-[#6E5A5E]">{o.org}</td>
                <td className="py-2.5 px-3 text-[#6E5A5E]">{o.paymentMethod}</td>
                <td className="py-2.5 px-3">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      o.returned ? 'bg-[#FFDCE8] text-[#AF1718]' : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {o.returned ? 'Returned' : 'Fulfilled'}
                  </span>
                </td>
                <td className="py-2.5 px-3 text-right font-semibold tabular-nums">{formatPHP(o.netRevenue)}</td>
                <td className="py-2.5 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => toggleReturn(o)}
                    className="inline-flex items-center gap-1 rounded border border-[#AF1718]/25 px-2 py-1 text-[11px] hover:bg-[#AF1718] hover:text-white cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" /> {o.returned ? 'Restore' : 'Return'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* 6. CUSTOMERS (House Logged Into + Login Timestamp + Order History w/ MOP & Total) */
export const CustomersView: React.FC<{ state: AdminStoreState; orgFilter: HouseFilter }> = ({
  state,
  orgFilter,
}) => {
  const [search, setSearch] = useState('');
  const [expandedName, setExpandedName] = useState<string | null>(null);

  const customers = useMemo(() => {
    const map = new Map<
      string,
      {
        name: string;
        segment: string;
        region: string;
        housesLoggedIn: Set<string>;
        lastLoginAt: string;
        orders: SalesFactRow[];
        spend: number;
      }
    >();

    state.sales
      .filter((s) => orgFilter === 'All Houses' || s.org === orgFilter)
      .forEach((s) => {
        const cur = map.get(s.customer) || {
          name: s.customer,
          segment: s.segment,
          region: s.region,
          housesLoggedIn: new Set<string>(),
          lastLoginAt: `${s.date} ${s.timestamp}`,
          orders: [],
          spend: 0,
        };
        cur.housesLoggedIn.add(s.org);
        const dt = `${s.date} ${s.timestamp}`;
        if (dt > cur.lastLoginAt) cur.lastLoginAt = dt;
        cur.orders.push(s);
        cur.spend += s.netRevenue;
        map.set(s.customer, cur);
      });

    const q = search.trim().toLowerCase();
    return [...map.values()]
      .filter(
        (c) =>
          !q ||
          c.name.toLowerCase().includes(q) ||
          c.region.toLowerCase().includes(q) ||
          Array.from(c.housesLoggedIn).some((h) => h.toLowerCase().includes(q))
      )
      .sort((a, b) => b.spend - a.spend);
  }, [state.sales, orgFilter, search]);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8] p-3.5 flex flex-wrap items-center justify-between gap-2">
        <AnimatedSearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search patron, house, region…"
        />
        <span className="text-xs text-[#6E5A5E]">
          {customers.length} patrons · Click any row to view orders &amp; MOP
        </span>
      </div>

      <div className="rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8] overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[#AF1718]/15 bg-[#FFDCE8]/20 text-[11px] font-medium text-[#AF1718]">
              <th className="py-2.5 px-4">Customer</th>
              <th className="py-2.5 px-3">Houses Logged Into</th>
              <th className="py-2.5 px-3">Last Login / Order Time</th>
              <th className="py-2.5 px-3">Latest MOP</th>
              <th className="py-2.5 px-3 text-right">Orders</th>
              <th className="py-2.5 px-3 text-right">Total Spend</th>
              <th className="py-2.5 px-4 text-right">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F2ECEA]">
            {customers.map((c) => {
              const isOpen = expandedName === c.name;
              const latestOrder = c.orders[0];
              return (
                <React.Fragment key={c.name}>
                  <tr
                    onClick={() => setExpandedName(isOpen ? null : c.name)}
                    className="hover:bg-[#FFDCE8]/25 cursor-pointer"
                  >
                    <td className="py-2.5 px-4">
                      <div className="font-semibold text-[#2A1216]">{c.name}</div>
                      <div className="text-[10px] text-[#AF1718]">{c.segment} · {c.region}</div>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex flex-wrap gap-1">
                        {Array.from(c.housesLoggedIn).map((h) => (
                          <span
                            key={h}
                            className="rounded-full bg-[#B6DFF8]/65 px-2 py-0.5 text-[10px] font-semibold text-[#0F2735]"
                          >
                            {h}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-[#6E5A5E]">
                      {c.lastLoginAt}
                    </td>
                    <td className="py-2.5 px-3 text-[#2A1216] font-medium">
                      {latestOrder?.paymentMethod || '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums">{c.orders.length}</td>
                    <td className="py-2.5 px-3 text-right font-bold tabular-nums text-[#AF1718]">
                      {formatPHP(c.spend)}
                    </td>
                    <td className="py-2.5 px-4 text-right text-[#AF1718]">
                      {isOpen ? <ChevronUp className="w-4 h-4 inline" /> : <ChevronDown className="w-4 h-4 inline" />}
                    </td>
                  </tr>

                  {isOpen && (
                    <tr>
                      <td colSpan={7} className="bg-[#FFF6F2] px-6 py-3 border-t border-[#AF1718]/10">
                        <div className="text-[11px] font-semibold text-[#AF1718] mb-2">
                          Order &amp; House Activity History for {c.name}
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {c.orders.slice(0, 8).map((o) => (
                            <div
                              key={o.id}
                              className="flex items-center justify-between rounded-lg border border-[#AF1718]/15 bg-white px-3 py-2 text-[11px]"
                            >
                              <div>
                                <div className="font-semibold text-[#2A1216]">
                                  {o.org} · {o.product} ×{o.qty}
                                </div>
                                <div className="text-[#6E5A5E] font-mono text-[10px]">
                                  {o.date} {o.timestamp} · {o.orderNumber}
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="font-bold text-[#AF1718]">{formatPHP(o.netRevenue)}</div>
                                <div className="text-[10px] text-[#6E5A5E]">{o.paymentMethod}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
