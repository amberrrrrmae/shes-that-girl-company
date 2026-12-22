import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, Calendar } from 'lucide-react';
import {
  formatPHP,
  type AdminStoreState,
  type HouseFilter,
} from '../../data/adminStore';

interface OverviewTabProps {
  state: AdminStoreState;
  orgFilter: HouseFilter;
  actorEmail?: string;
  onUpdateState?: (next: AdminStoreState) => void;
  onSelectOrg: (org: HouseFilter) => void;
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const OverviewTab: React.FC<OverviewTabProps> = ({
  state,
  orgFilter,
  onSelectOrg,
}) => {
  const [yearScope, setYearScope] = useState<'All 3Y' | 2024 | 2025 | 2026>(2026);
  const [monthScope, setMonthScope] = useState<'All' | number>('All');
  const [exactDate, setExactDate] = useState<string>('');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const scopedSales = useMemo(() => {
    return state.sales.filter((s) => {
      if (orgFilter !== 'All Houses' && s.org !== orgFilter) return false;
      if (exactDate) return s.date === exactDate;
      if (yearScope !== 'All 3Y' && s.year !== yearScope) return false;
      if (monthScope !== 'All' && s.month !== monthScope) return false;
      return true;
    });
  }, [state.sales, orgFilter, yearScope, monthScope, exactDate]);

  const scopedProducts = useMemo(
    () => state.products.filter((p) => orgFilter === 'All Houses' || p.org === orgFilter),
    [state.products, orgFilter]
  );

  const kpis = useMemo(() => {
    const netRev = scopedSales.reduce((acc, s) => acc + s.netRevenue, 0);
    const grossRev = scopedSales.reduce((acc, s) => acc + s.grossSales, 0);
    const profit = scopedSales.reduce((acc, s) => acc + s.profit, 0);
    const orders = new Set(scopedSales.map((s) => s.orderNumber)).size;
    const aov = orders ? Math.round(netRev / orders) : 0;
    const lowStock = scopedProducts.filter((p) => p.stock <= p.reorderPoint).length;
    const returns = new Set(scopedSales.filter((s) => s.returned).map((s) => s.orderNumber)).size;
    return { netRev, grossRev, profit, orders, aov, lowStock, returns };
  }, [scopedSales, scopedProducts]);

  // 12-Month Interactive SVG Line/Area Series
  const chartData = useMemo(() => {
    const monthOrderSets = MONTH_NAMES.map(() => new Set<string>());
    const pts = MONTH_NAMES.map((m, idx) => ({ month: m, revenue: 0, profit: 0, orders: 0, idx }));
    state.sales
      .filter((s) => {
        if (orgFilter !== 'All Houses' && s.org !== orgFilter) return false;
        if (yearScope !== 'All 3Y' && s.year !== yearScope) return false;
        return true;
      })
      .forEach((s) => {
        pts[s.month - 1].revenue += s.netRevenue;
        pts[s.month - 1].profit += s.profit;
        monthOrderSets[s.month - 1].add(s.orderNumber);
      });
    pts.forEach((p, idx) => {
      p.orders = monthOrderSets[idx].size;
    });
    const maxVal = Math.max(...pts.map((p) => p.revenue), 1000);
    const W = 640;
    const H = 190;
    const padX = 22;
    const padY = 14;
    const usableW = W - padX * 2;
    const usableH = H - padY * 2;

    const toXY = (val: number, i: number) => ({
      x: padX + (i / 11) * usableW,
      y: padY + usableH - (Math.max(0, val) / maxVal) * usableH,
    });

    const revPts = pts.map((p, i) => toXY(p.revenue, i));
    const profPts = pts.map((p, i) => toXY(p.profit, i));

    const revPath = revPts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
    const areaPath = `${revPath} L ${revPts[11].x.toFixed(1)} ${(H - padY).toFixed(1)} L ${revPts[0].x.toFixed(1)} ${(H - padY).toFixed(1)} Z`;
    const profPath = profPts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');

    return { pts, maxVal, W, H, padY, revPath, areaPath, profPath, revPts, profPts };
  }, [state.sales, orgFilter, yearScope]);

  const orgBreakdown = useMemo(() => {
    const orgs: ('Poise on Paper' | 'Allure' | 'Fitte')[] =
      orgFilter === 'All Houses' ? ['Poise on Paper', 'Allure', 'Fitte'] : [orgFilter];
    const items = orgs.map((org) => {
      const rows = state.sales.filter((s) => {
        if (s.org !== org) return false;
        if (exactDate) return s.date === exactDate;
        if (yearScope !== 'All 3Y' && s.year !== yearScope) return false;
        if (monthScope !== 'All' && s.month !== monthScope) return false;
        return true;
      });
      const rev = rows.reduce((a, r) => a + r.netRevenue, 0);
      const prof = rows.reduce((a, r) => a + r.profit, 0);
      return { org, rev, prof, orders: new Set(rows.map((r) => r.orderNumber)).size };
    });
    const total = items.reduce((a, i) => a + i.rev, 0) || 1;
    return items.map((i) => ({ ...i, share: Math.round((i.rev / total) * 100) }));
  }, [state.sales, orgFilter, yearScope, monthScope, exactDate]);

  const topProducts = useMemo(() => {
    const map = new Map<string, { name: string; org: string; units: number; rev: number }>();
    scopedSales.forEach((s) => {
      const cur = map.get(s.product) || { name: s.product, org: s.org, units: 0, rev: 0 };
      cur.units += s.qty;
      cur.rev += s.netRevenue;
      map.set(s.product, cur);
    });
    return [...map.values()].sort((a, b) => b.rev - a.rev).slice(0, 5);
  }, [scopedSales]);

  return (
    <div className="space-y-4">
      {/* 3-Year Date / Month / Year Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8] p-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-[#AF1718]/20 bg-[#FFDCE8]/35 p-0.5">
            {([2026, 2025, 2024, 'All 3Y'] as const).map((y) => (
              <button
                key={String(y)}
                type="button"
                onClick={() => {
                  setExactDate('');
                  setYearScope(y);
                }}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                  !exactDate && yearScope === y
                    ? 'bg-[#AF1718] text-white'
                    : 'text-[#2A1216]/75 hover:text-[#AF1718]'
                }`}
              >
                {y}
              </button>
            ))}
          </div>

          <select
            value={monthScope}
            onChange={(e) => {
              setExactDate('');
              setMonthScope(e.target.value === 'All' ? 'All' : Number(e.target.value));
            }}
            className="rounded-lg border border-[#AF1718]/20 bg-white px-2.5 py-1.5 text-xs text-[#2A1216]"
          >
            <option value="All">Month: All</option>
            {MONTH_NAMES.map((m, idx) => (
              <option key={m} value={idx + 1}>
                {m}
              </option>
            ))}
          </select>

          <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#AF1718]/20 bg-white px-2.5 py-1 text-xs">
            <Calendar className="w-3.5 h-3.5 text-[#AF1718]" />
            <input
              type="date"
              value={exactDate}
              min="2024-01-01"
              max="2026-12-31"
              onChange={(e) => setExactDate(e.target.value)}
              className="bg-transparent text-xs text-[#2A1216] focus:outline-none"
            />
            {exactDate && (
              <button
                type="button"
                onClick={() => setExactDate('')}
                className="text-[#AF1718] hover:underline text-[10px] font-semibold cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <div className="text-xs text-[#6E5A5E] px-2">
          {scopedSales.length} transactions in scope
        </div>
      </div>

      {/* 4 Animated KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {[
          {
            label: 'Net Revenue',
            value: formatPHP(kpis.netRev),
            sub: `Gross ${formatPHP(kpis.grossRev)} · Profit ${formatPHP(kpis.profit)}`,
          },
          {
            label: 'Orders',
            value: String(kpis.orders),
            sub: `Returns: ${kpis.returns} (${kpis.orders ? ((kpis.returns / kpis.orders) * 100).toFixed(1) : '0'}%)`,
          },
          {
            label: 'Avg. Order Value',
            value: formatPHP(kpis.aov),
            sub: exactDate ? `${orgFilter} · ${exactDate}` : `${orgFilter} · ${yearScope}`,
          },
          {
            label: 'Low-Stock SKUs',
            value: String(kpis.lowStock),
            sub: `of ${scopedProducts.length} active SKUs`,
            alert: kpis.lowStock > 0,
          },
        ].map((card, i) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04 }}
            whileHover={{ y: -2 }}
            className="rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8] p-4 shadow-2xs"
          >
            <div className="flex items-center justify-between">
              <span className="font-subheading text-[10px] tracking-[0.18em] text-[#AF1718]">
                {card.label}
              </span>
              {card.alert && (
                <span className="rounded-full bg-[#FFDCE8] px-2 py-0.5 text-[10px] font-semibold text-[#AF1718]">
                  Reorder
                </span>
              )}
            </div>
            <div className="mt-1.5 font-heading text-2xl font-bold tabular-nums text-[#2A1216]">
              {card.value}
            </div>
            <div className="mt-1 text-xs text-[#6E5A5E]">{card.sub}</div>
          </motion.div>
        ))}
      </div>

      {/* Main Interactive Chart + House Share */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-8 rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8] p-5 relative">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-heading text-base font-bold text-[#2A1216]">
              Monthly Revenue &amp; Profit ({yearScope})
            </h2>
            <div className="flex items-center gap-4 text-xs text-[#6E5A5E]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#AF1718]" /> Revenue
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#4A89B8]" /> Profit
              </span>
            </div>
          </div>

          <div className="relative w-full">
            {hoverIdx !== null && (
              <div
                className="pointer-events-none absolute top-0 z-20 rounded-xl border border-[#AF1718]/25 bg-[#2A1216] px-3 py-2 text-[11px] text-[#FFF6F2] shadow-lg"
                style={{
                  left: `${Math.min(72, Math.max(4, (hoverIdx / 11) * 84))}%`,
                }}
              >
                <div className="font-semibold text-[#FFDCE8]">
                  {chartData.pts[hoverIdx].month} {yearScope}
                </div>
                <div>Revenue: {formatPHP(chartData.pts[hoverIdx].revenue)}</div>
                <div>Profit: {formatPHP(chartData.pts[hoverIdx].profit)}</div>
                <div>Orders: {chartData.pts[hoverIdx].orders}</div>
              </div>
            )}

            <svg viewBox={`0 0 ${chartData.W} ${chartData.H + 24}`} className="w-full h-56">
              <defs>
                <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#AF1718" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#AF1718" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {[0.25, 0.5, 0.75, 1].map((ratio) => {
                const y = chartData.padY + (chartData.H - chartData.padY * 2) * (1 - ratio);
                return (
                  <g key={ratio}>
                    <line
                      x1={16}
                      x2={chartData.W - 16}
                      y1={y}
                      y2={y}
                      stroke="#F0E4E1"
                      strokeDasharray="3 3"
                    />
                    <text x={18} y={y - 3} fontSize="9" fill="#8C7A7D">
                      {formatPHP(chartData.maxVal * ratio)}
                    </text>
                  </g>
                );
              })}

              <path d={chartData.areaPath} fill="url(#revGrad)" />
              <path d={chartData.revPath} fill="none" stroke="#AF1718" strokeWidth="2.4" />
              <path d={chartData.profPath} fill="none" stroke="#4A89B8" strokeWidth="1.8" strokeDasharray="4 3" />

              {hoverIdx !== null && (
                <line
                  x1={chartData.revPts[hoverIdx].x}
                  x2={chartData.revPts[hoverIdx].x}
                  y1={chartData.padY}
                  y2={chartData.H - chartData.padY}
                  stroke="#AF1718"
                  strokeOpacity="0.35"
                  strokeDasharray="2 2"
                />
              )}

              {chartData.revPts.map((pt, idx) => (
                <g
                  key={idx}
                  onMouseEnter={() => setHoverIdx(idx)}
                  onMouseLeave={() => setHoverIdx(null)}
                  className="cursor-pointer"
                >
                  <rect
                    x={pt.x - 22}
                    y={0}
                    width={44}
                    height={chartData.H}
                    fill="transparent"
                  />
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={hoverIdx === idx ? 5.5 : 3.2}
                    fill={hoverIdx === idx ? '#AF1718' : '#FFFFFF'}
                    stroke="#AF1718"
                    strokeWidth="2"
                  />
                  <circle
                    cx={chartData.profPts[idx].x}
                    cy={chartData.profPts[idx].y}
                    r={hoverIdx === idx ? 4.2 : 2.2}
                    fill="#4A89B8"
                  />
                  <text
                    x={pt.x}
                    y={chartData.H + 14}
                    textAnchor="middle"
                    fontSize="10"
                    fill={hoverIdx === idx ? '#AF1718' : '#6E5A5E'}
                    fontWeight={hoverIdx === idx ? 700 : 400}
                  >
                    {chartData.pts[idx].month}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </div>

        {/* House Breakdown */}
        <div className="xl:col-span-4 rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8] p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-heading text-base font-bold text-[#2A1216]">Sales by Organization</h2>
              <button
                type="button"
                onClick={() => onSelectOrg('All Houses')}
                className="text-xs font-medium text-[#AF1718] hover:underline cursor-pointer"
              >
                Show all
              </button>
            </div>

            <div className="space-y-3">
              {orgBreakdown.map((item) => (
                <motion.button
                  key={item.org}
                  type="button"
                  whileHover={{ x: 2 }}
                  onClick={() => onSelectOrg(item.org)}
                  className={`w-full text-left rounded-xl border p-3 transition cursor-pointer ${
                    orgFilter === item.org
                      ? 'border-[#AF1718] bg-[#FFDCE8]/45'
                      : 'border-[#AF1718]/15 bg-white hover:border-[#AF1718]/45'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-[#2A1216]">
                    <span className="inline-flex items-center gap-1">
                      {item.org}
                      <ArrowUpRight className="w-3 h-3 text-[#AF1718]" />
                    </span>
                    <span className="tabular-nums">{formatPHP(item.rev)}</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-[#F1EAE8] overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${item.share}%` }}
                      transition={{ duration: 0.5 }}
                      className="h-full bg-[#AF1718] rounded-full"
                    />
                  </div>
                  <div className="mt-1.5 flex justify-between text-[11px] text-[#6E5A5E]">
                    <span>{item.orders} orders</span>
                    <span>{item.share}% share</span>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8] p-5">
          <h2 className="font-heading text-base font-bold text-[#2A1216] mb-3">Top Products</h2>
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#AF1718]/15 text-[11px] font-medium text-[#6E5A5E]">
                <th className="py-2">Product</th>
                <th className="py-2 text-right">Units</th>
                <th className="py-2 text-right">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2ECEA]">
              {topProducts.map((p) => (
                <tr key={p.name} className="hover:bg-[#FFDCE8]/20">
                  <td className="py-2.5">
                    <div className="font-medium text-[#2A1216]">{p.name}</div>
                    <div className="text-[11px] text-[#6E5A5E]">{p.org}</div>
                  </td>
                  <td className="py-2.5 text-right tabular-nums text-[#6E5A5E]">{p.units}</td>
                  <td className="py-2.5 text-right font-semibold tabular-nums text-[#AF1718]">
                    {formatPHP(p.rev)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="lg:col-span-7 rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8] p-5">
          <h2 className="font-heading text-base font-bold text-[#2A1216] mb-3">Recent Orders</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#AF1718]/15 text-[11px] font-medium text-[#6E5A5E]">
                  <th className="py-2 pr-3">Order</th>
                  <th className="py-2 px-3">Customer</th>
                  <th className="py-2 px-3">House</th>
                  <th className="py-2 px-3">Date &amp; Time</th>
                  <th className="py-2 px-3">MOP</th>
                  <th className="py-2 pl-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2ECEA]">
                {scopedSales.slice(0, 6).map((o) => (
                  <tr key={o.id} className="hover:bg-[#FFDCE8]/20">
                    <td className="py-2.5 pr-3 font-mono text-[11px] font-medium text-[#2A1216]">
                      {o.orderNumber}
                    </td>
                    <td className="py-2.5 px-3 text-[#2A1216]">{o.customer}</td>
                    <td className="py-2.5 px-3 text-[#6E5A5E]">{o.org}</td>
                    <td className="py-2.5 px-3 tabular-nums text-[#6E5A5E]">
                      {o.date} {o.timestamp}
                    </td>
                    <td className="py-2.5 px-3 text-[#6E5A5E]">{o.paymentMethod}</td>
                    <td className="py-2.5 pl-3 text-right font-semibold tabular-nums text-[#AF1718]">
                      {formatPHP(o.netRevenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
