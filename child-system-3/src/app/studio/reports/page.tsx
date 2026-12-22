'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, RotateCcw } from 'lucide-react';
import { StudioShell } from '@/components/studio/StudioShell';
import { getOrders, getProducts } from '@/lib/data';
import {
  BiFactRow,
  buildThreeYearBiFacts,
  downloadCsv,
  getProductSku,
  getReturnDamages,
  mapProvinceToPh17Region,
  PH_17_REGIONS,
} from '@/lib/admin-data';
import { Order, Product, ReturnDamage } from '@/lib/types';
import { formatCompactCurrency, formatCurrency } from '@/lib/format';

const DONUT_COLORS = ['#C87D65', '#E6B8BE', '#7F8E7B', '#D9C4A3', '#A66F5B', '#8E7364'];

export default function StudioReportsPage() {
  const [facts, setFacts] = useState<BiFactRow[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [damages, setDamages] = useState<ReturnDamage[]>([]);

  // Global Filter Bar
  const [yearFilter, setYearFilter] = useState('All');
  const [monthFilter, setMonthFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');
  const [regionFilter, setRegionFilter] = useState('All');

  // Damages local filters
  const [dmgYear, setDmgYear] = useState('All');
  const [dmgMonth, setDmgMonth] = useState('All');

  useEffect(() => {
    Promise.all([
      buildThreeYearBiFacts(),
      getProducts({ includeDrafts: true, limit: 100 }),
      getOrders(),
      getReturnDamages(),
    ]).then(([f, pRes, o, r]) => {
      setFacts(f);
      setProducts(pRes.items);
      setOrders(o);
      setDamages(r.filter((x) => x.type === 'damage'));
    });
  }, []);

  const availableYears = useMemo(() => {
    const s = new Set<string>(['2024', '2025', '2026']);
    facts.forEach((f) => { if (f.year) s.add(String(f.year)); });
    return Array.from(s).sort((a, b) => b.localeCompare(a));
  }, [facts]);

  const filtered = useMemo(() => {
    return facts.filter((f) => {
      if (yearFilter !== 'All' && String(f.year) !== yearFilter) return false;
      if (monthFilter !== 'All' && Number(f.month.slice(5, 7)) !== Number(monthFilter)) return false;
      if (dateFilter && f.date !== dateFilter) return false;
      if (regionFilter !== 'All' && mapProvinceToPh17Region(f.province) !== regionFilter) return false;
      return true;
    });
  }, [facts, yearFilter, monthFilter, dateFilter, regionFilter]);

  const grossSales = useMemo(() => filtered.reduce((s, f) => s + f.sales + f.discount, 0), [filtered]);
  const netRevenue = useMemo(() => filtered.reduce((s, f) => s + f.sales, 0), [filtered]);
  const unitsSold = useMemo(() => filtered.reduce((s, f) => s + f.qty, 0), [filtered]);
  const distinctOrders = useMemo(() => new Set(filtered.map((f) => f.orderNumber)).size, [filtered]);
  const avgOrder = distinctOrders ? Math.round(netRevenue / distinctOrders) : 0;

  const weeklyChart = useMemo(() => {
    const map: Record<string, { week: string; revenue: number }> = {};
    for (const f of filtered) {
      const d = new Date(f.date);
      const firstJan = new Date(d.getFullYear(), 0, 1);
      const wk = Math.ceil(((d.getTime() - firstJan.getTime()) / 86400000 + firstJan.getDay() + 1) / 7);
      const key = `${f.year}-W${String(wk).padStart(2, '0')}`;
      if (!map[key]) map[key] = { week: key.slice(2), revenue: 0 };
      map[key].revenue += f.sales;
    }
    return Object.values(map).slice(-12);
  }, [filtered]);

  const monthlyLine = useMemo(() => {
    const map: Record<string, number> = {};
    for (const f of filtered) {
      map[f.month] = (map[f.month] || 0) + f.sales;
    }
    return Object.entries(map)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([month, sales]) => ({ month, sales }));
  }, [filtered]);

  const locationDonut = useMemo(() => {
    const map: Record<string, number> = {};
    for (const f of filtered) {
      const reg = mapProvinceToPh17Region(f.province);
      map[reg] = (map[reg] || 0) + f.sales;
    }
    return Object.entries(map)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [filtered]);

  const catPaymentGrouped = useMemo(() => {
    const map: Record<string, { category: string; GCash: number; CardBank: number; COD: number }> = {};
    for (const f of filtered) {
      if (!map[f.category]) map[f.category] = { category: f.category, GCash: 0, CardBank: 0, COD: 0 };
      const pay = f.payment.toLowerCase();
      if (pay.includes('wallet') || pay.includes('gcash')) map[f.category].GCash += f.qty;
      else if (pay.includes('card') || pay.includes('bank')) map[f.category].CardBank += f.qty;
      else map[f.category].COD += f.qty;
    }
    return Object.values(map);
  }, [filtered]);

  const topCustomers = useMemo(() => {
    const map: Record<string, { customer: string; spend: number; orders: Set<string> }> = {};
    for (const f of filtered) {
      if (!map[f.customer]) map[f.customer] = { customer: f.customer, spend: 0, orders: new Set() };
      map[f.customer].spend += f.sales;
      map[f.customer].orders.add(f.orderNumber);
    }
    return Object.values(map)
      .map((c) => ({ customer: c.customer, spend: c.spend, orderCount: c.orders.size }))
      .sort((a, b) => b.spend - a.spend)
      .slice(0, 8);
  }, [filtered]);

  const allDamages2426 = useMemo(() => {
    const list: { id: string; date: string; product: string; qty: number; loss: number; reason: string }[] = damages.map((d) => ({
      id: d.id,
      date: d.created_at.slice(0, 10),
      product: d.product_name,
      qty: d.qty,
      loss: d.refund_amount,
      reason: d.reason,
    }));
    for (const f of facts) {
      if (f.damaged > 0) {
        list.push({
          id: `dmg-${f.id}`,
          date: f.date,
          product: f.product,
          qty: f.damaged,
          loss: Math.round(f.sales / Math.max(1, f.qty)) * f.damaged,
          reason: 'Transit / atelier QC damage',
        });
      }
    }
    return list
      .filter((d) => {
        if (dmgYear !== 'All' && !d.date.startsWith(dmgYear)) return false;
        if (dmgMonth !== 'All' && Number(d.date.slice(5, 7)) !== Number(dmgMonth)) return false;
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [damages, facts, dmgYear, dmgMonth]);

  const resetFilters = () => {
    setYearFilter('All');
    setMonthFilter('All');
    setDateFilter('');
    setRegionFilter('All');
  };

  return (
    <StudioShell>
      <div className="flex flex-col gap-6 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-alabaster/15 pb-5 animate-fade-up">
          <div>
            <span className="text-[9px] uppercase tracking-[0.26em] text-terracotta block mb-1 font-semibold">
              3-YEAR DATASET (2024–2026)
            </span>
            <h1 className="display text-3xl md:text-4xl text-alabaster">Reports</h1>
          </div>

          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => downloadCsv('fitte-sales-summary.csv', ['Order #', 'Date', 'Region', 'Category', 'Product', 'Qty', 'Payment', 'Net Sales'], filtered.map((f) => [f.orderNumber, f.date, mapProvinceToPh17Region(f.province), f.category, f.product, f.qty, f.payment, f.sales]))} className="border border-alabaster/25 px-3 py-1.5 text-[10px] uppercase tracking-wider hover:border-terracotta flex items-center gap-1.5">
              <Download className="w-3 h-3" /> Sales Summary CSV
            </button>
            <button type="button" onClick={() => downloadCsv('fitte-inventory-status.csv', ['SKU', 'Product', 'Stock', 'Status'], products.map((p) => [getProductSku(p), p.name, p.stock, p.status]))} className="border border-alabaster/25 px-3 py-1.5 text-[10px] uppercase tracking-wider hover:border-terracotta flex items-center gap-1.5">
              <Download className="w-3 h-3" /> Inventory Status CSV
            </button>
            <button type="button" onClick={() => downloadCsv('fitte-customer-list.csv', ['Customer', 'Orders', 'Spend'], topCustomers.map((c) => [c.customer, c.orderCount, c.spend]))} className="border border-alabaster/25 px-3 py-1.5 text-[10px] uppercase tracking-wider hover:border-terracotta flex items-center gap-1.5">
              <Download className="w-3 h-3" /> Customer List CSV
            </button>
            <button type="button" onClick={() => downloadCsv('fitte-export-all-2024-2026.csv', ['Order #', 'Date', 'Province', 'Region17', 'Customer', 'Category', 'Product', 'Qty', 'Sales', 'Profit'], filtered.map((f) => [f.orderNumber, f.date, f.province, mapProvinceToPh17Region(f.province), f.customer, f.category, f.product, f.qty, f.sales, f.profit]))} className="bg-terracotta text-alabaster px-3.5 py-1.5 text-[10px] uppercase tracking-wider font-medium flex items-center gap-1.5">
              <Download className="w-3 h-3" /> Export All
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="border border-alabaster/15 bg-espresso p-4 flex flex-wrap items-center gap-3 text-[11px] animate-fade-up">
          <select value={yearFilter} onChange={(e) => setYearFilter(e.target.value)} className="h-9 bg-alabaster/5 border border-alabaster/20 px-3">
            <option value="All" className="bg-espresso">All Years</option>
            {availableYears.map((y) => (
              <option key={y} value={y} className="bg-espresso">{y}</option>
            ))}
          </select>
          <select value={monthFilter} onChange={(e) => setMonthFilter(e.target.value)} className="h-9 bg-alabaster/5 border border-alabaster/20 px-3">
            <option value="All" className="bg-espresso">All Months</option>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
              <option key={m} value={String(m)} className="bg-espresso">Month {m}</option>
            ))}
          </select>
          <input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} className="h-9 bg-alabaster/5 border border-alabaster/20 px-3" />
          <select value={regionFilter} onChange={(e) => setRegionFilter(e.target.value)} className="h-9 bg-alabaster/5 border border-alabaster/20 px-3 max-w-[220px]">
            <option value="All" className="bg-espresso">All 17 Philippine Regions</option>
            {PH_17_REGIONS.map((r) => (
              <option key={r} value={r} className="bg-espresso">{r}</option>
            ))}
          </select>
          <button type="button" onClick={resetFilters} className="border border-alabaster/25 px-3 h-9 text-[10px] uppercase tracking-wider hover:border-terracotta hover:text-terracotta flex items-center gap-1.5 ml-auto">
            <RotateCcw className="w-3 h-3" /> Reset Filter
          </button>
        </div>

        {/* 4 KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 bg-alabaster/15 gap-px border border-alabaster/15">
          <div className="bg-espresso p-5">
            <span className="text-[9px] uppercase tracking-[0.2em] text-alabaster/45 block mb-2">Gross Sales</span>
            <span className="display text-3xl text-alabaster">{formatCurrency(grossSales)}</span>
          </div>
          <div className="bg-espresso p-5">
            <span className="text-[9px] uppercase tracking-[0.2em] text-alabaster/45 block mb-2">Net Revenue</span>
            <span className="display text-3xl text-terracotta">{formatCurrency(netRevenue)}</span>
          </div>
          <div className="bg-espresso p-5">
            <span className="text-[9px] uppercase tracking-[0.2em] text-alabaster/45 block mb-2">Average Order</span>
            <span className="display text-3xl text-alabaster">{formatCurrency(avgOrder)}</span>
          </div>
          <div className="bg-espresso p-5">
            <span className="text-[9px] uppercase tracking-[0.2em] text-alabaster/45 block mb-2">Units Sold</span>
            <span className="display text-3xl text-sage">{unitsSold}</span>
          </div>
        </div>

        {/* Charts Row 1 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="border border-alabaster/15 bg-espresso p-5">
            <h2 className="display text-xl text-alabaster mb-3">Weekly Sales Performance</h2>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyChart}>
                  <CartesianGrid vertical={false} stroke="rgba(248,245,240,0.08)" />
                  <XAxis dataKey="week" stroke="rgba(248,245,240,0.45)" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="rgba(248,245,240,0.45)" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v) => formatCompactCurrency(Number(v))} />
                  <Tooltip contentStyle={{ backgroundColor: '#2C221E', borderColor: 'rgba(248,245,240,0.2)', color: '#F8F5F0' }} formatter={(v) => formatCurrency(Number(v ?? 0))} />
                  <Bar dataKey="revenue" fill="#C87D65" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="border border-alabaster/15 bg-espresso p-5">
            <h2 className="display text-xl text-alabaster mb-3">Monthly Sales</h2>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthlyLine}>
                  <CartesianGrid vertical={false} stroke="rgba(248,245,240,0.08)" />
                  <XAxis dataKey="month" stroke="rgba(248,245,240,0.45)" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="rgba(248,245,240,0.45)" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v) => formatCompactCurrency(Number(v))} />
                  <Tooltip contentStyle={{ backgroundColor: '#2C221E', borderColor: 'rgba(248,245,240,0.2)', color: '#F8F5F0' }} formatter={(v) => formatCurrency(Number(v ?? 0))} />
                  <Line type="monotone" dataKey="sales" stroke="#E6B8BE" strokeWidth={1.8} dot={{ r: 2, fill: '#E6B8BE' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Charts Row 2 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="border border-alabaster/15 bg-espresso p-5">
            <h2 className="display text-xl text-alabaster mb-3">Sales by Location (All 17 PH Regions)</h2>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={locationDonut} dataKey="value" nameKey="name" innerRadius={48} outerRadius={80} paddingAngle={2}>
                    {locationDonut.map((_, i) => <Cell key={i} fill={DONUT_COLORS[i % DONUT_COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: '#2C221E', borderColor: 'rgba(248,245,240,0.2)', color: '#F8F5F0' }} formatter={(v) => formatCurrency(Number(v ?? 0))} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="border border-alabaster/15 bg-espresso p-5">
            <h2 className="display text-xl text-alabaster mb-3">Units Sold by Category &amp; Payment</h2>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={catPaymentGrouped}>
                  <CartesianGrid vertical={false} stroke="rgba(248,245,240,0.08)" />
                  <XAxis dataKey="category" stroke="rgba(248,245,240,0.45)" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="rgba(248,245,240,0.45)" fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#2C221E', borderColor: 'rgba(248,245,240,0.2)', color: '#F8F5F0' }} />
                  <Legend wrapperStyle={{ fontSize: '10px' }} />
                  <Bar dataKey="GCash" fill="#C87D65" />
                  <Bar dataKey="CardBank" name="Card / Bank" fill="#E6B8BE" />
                  <Bar dataKey="COD" name="Cash on Delivery" fill="#7F8E7B" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Bottom Row: Top Customers + Reported Damages */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="border border-alabaster/15 bg-espresso p-5">
            <h2 className="display text-xl text-alabaster mb-3">Top Customers List ({orders.length ? 'Live' : 'Seeded'})</h2>
            <div className="divide-y divide-alabaster/10 text-[12px]">
              {topCustomers.map((c, idx) => (
                <div key={c.customer} className="py-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-[10px] text-terracotta w-5">#{idx + 1}</span>
                    <span className="font-medium text-alabaster">{c.customer}</span>
                  </div>
                  <div className="tabular-nums">
                    <span className="text-alabaster">{formatCurrency(c.spend)}</span>
                    <span className="text-[10px] text-alabaster/45 ml-2">{c.orderCount} orders</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="border border-alabaster/15 bg-espresso p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-alabaster/15 pb-3">
              <h2 className="display text-xl text-alabaster">Reported Damages (2024–2026)</h2>
              <div className="flex gap-2 text-[10px]">
                <select value={dmgYear} onChange={(e) => setDmgYear(e.target.value)} className="h-7 bg-alabaster/5 border border-alabaster/20 px-2">
                  <option value="All" className="bg-espresso">All Yrs</option>
                  {availableYears.map((y) => <option key={y} value={y} className="bg-espresso">{y}</option>)}
                </select>
                <select value={dmgMonth} onChange={(e) => setDmgMonth(e.target.value)} className="h-7 bg-alabaster/5 border border-alabaster/20 px-2">
                  <option value="All" className="bg-espresso">All Mos</option>
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => <option key={m} value={String(m)} className="bg-espresso">M{m}</option>)}
                </select>
                <button type="button" onClick={() => downloadCsv('fitte-reported-damages.csv', ['Date', 'Product', 'Qty', 'Loss', 'Reason'], allDamages2426.map((d) => [d.date, d.product, d.qty, d.loss, d.reason]))} className="border border-alabaster/25 px-2.5 h-7 uppercase">Save CSV</button>
              </div>
            </div>
            <div className="divide-y divide-alabaster/10 text-[12px] max-h-60 overflow-y-auto">
              {allDamages2426.map((d) => (
                <div key={d.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-medium text-alabaster">{d.product} ({d.qty} qty)</p>
                    <p className="text-[11px] text-alabaster/55">{d.date} · {d.reason}</p>
                  </div>
                  <span className="px-2.5 py-0.5 border border-[#E6B8BE]/45 bg-[#E6B8BE]/10 text-[#E6B8BE] font-mono whitespace-nowrap">
                    -{formatCurrency(d.loss)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </StudioShell>
  );
}
