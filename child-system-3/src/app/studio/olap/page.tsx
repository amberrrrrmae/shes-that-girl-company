'use client';

import React, { useEffect, useMemo, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowUpDown,
  Download,
  RotateCcw,
  X,
  ZoomOut,
} from 'lucide-react';
import { StudioShell } from '@/components/studio/StudioShell';
import { subscribeToTable } from '@/lib/supabase';
import {
  BiFactRow,
  buildThreeYearBiFacts,
  downloadCsv,
  mapProvinceToPh17Region,
  PH_17_REGIONS,
} from '@/lib/admin-data';
import { formatCompactCurrency, formatCurrency } from '@/lib/format';

type DimKey = 'time' | 'product' | 'location' | 'customer' | 'payment';
type TimeGrain = 'year' | 'quarter' | 'month' | 'day';
type ProdGrain = 'category' | 'product';
type MeasureKey = 'net_sales' | 'gross_sales' | 'net_profit' | 'transactions' | 'units' | 'aov' | 'return_rate';

function dimMember(
  r: BiFactRow,
  dim: DimKey,
  timeGrain: TimeGrain,
  prodGrain: ProdGrain
): string {
  switch (dim) {
    case 'time':
      if (timeGrain === 'year') return String(r.year);
      if (timeGrain === 'quarter') return r.quarter;
      if (timeGrain === 'month') return r.month;
      return r.date;
    case 'product':
      return prodGrain === 'category' ? r.category : r.product;
    case 'location':
      return mapProvinceToPh17Region(r.province);
    case 'customer':
      return r.tier;
    case 'payment':
      return r.payment;
  }
}

export default function StudioOlapPage() {
  const [facts, setFacts] = useState<BiFactRow[]>([]);

  // Cube axes & measure
  const [rowDim, setRowDim] = useState<DimKey>('product');
  const [colDim, setColDim] = useState<DimKey>('time');
  const [timeGrain, setTimeGrain] = useState<TimeGrain>('year');
  const [prodGrain, setProdGrain] = useState<ProdGrain>('category');
  const [measure, setMeasure] = useState<MeasureKey>('net_sales');

  // Slice / Dice Panel
  const [sliceYear, setSliceYear] = useState<string>('All');
  const [sliceQuarter, setSliceQuarter] = useState<string>('All');
  const [sliceMonth, setSliceMonth] = useState<string>('All');
  const [sliceDate, setSliceDate] = useState<string>('');
  const [sliceRegion, setSliceRegion] = useState<string>('All');
  const [sliceCategory, setSliceCategory] = useState<string>('All');

  // Heatmap toggle
  const [heatRows, setHeatRows] = useState<'category' | 'product'>('product');
  const [heatCols, setHeatCols] = useState<'quarter' | 'month'>('quarter');

  // Export CSV Modal
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [expYear, setExpYear] = useState('All');
  const [expMonth, setExpMonth] = useState('All');
  const [expDate, setExpDate] = useState('');
  const [expRegion, setExpRegion] = useState('All');
  const [expCategory, setExpCategory] = useState('All');

  const refreshCube = async () => {
    setFacts(await buildThreeYearBiFacts());
  };

  useEffect(() => {
    refreshCube();
    const unsub = subscribeToTable('orders', refreshCube);
    return () => unsub();
  }, []);

  const availableYears = useMemo(() => {
    const s = new Set<string>(['2024', '2025', '2026']);
    facts.forEach((f) => { if (f.year) s.add(String(f.year)); });
    return Array.from(s).sort((a, b) => b.localeCompare(a));
  }, [facts]);

  const filtered = useMemo(() => {
    return facts.filter((f) => {
      if (sliceYear !== 'All' && String(f.year) !== sliceYear) return false;
      if (sliceQuarter !== 'All' && f.quarter !== sliceQuarter) return false;
      if (sliceMonth !== 'All' && f.month !== sliceMonth) return false;
      if (sliceDate && f.date !== sliceDate) return false;
      if (sliceRegion !== 'All' && mapProvinceToPh17Region(f.province) !== sliceRegion) return false;
      if (sliceCategory !== 'All' && f.category !== sliceCategory) return false;
      return true;
    });
  }, [facts, sliceYear, sliceQuarter, sliceMonth, sliceDate, sliceRegion, sliceCategory]);

  // 4 Reactive KPIs
  const kpiNetSales = useMemo(() => filtered.reduce((s, f) => s + f.sales, 0), [filtered]);
  const kpiUnits = useMemo(() => filtered.reduce((s, f) => s + f.qty, 0), [filtered]);
  const kpiOrders = useMemo(() => new Set(filtered.map((f) => f.orderNumber)).size, [filtered]);
  const kpiAov = kpiOrders ? Math.round(kpiNetSales / kpiOrders) : 0;

  const calcMeasure = (list: BiFactRow[]) => {
    if (!list.length) return 0;
    switch (measure) {
      case 'net_sales': return list.reduce((s, x) => s + x.sales, 0);
      case 'gross_sales': return list.reduce((s, x) => s + x.sales + x.discount, 0);
      case 'net_profit': return list.reduce((s, x) => s + x.profit, 0);
      case 'units': return list.reduce((s, x) => s + x.qty, 0);
      case 'transactions': return new Set(list.map((x) => x.orderNumber)).size;
      case 'aov': {
        const ord = new Set(list.map((x) => x.orderNumber)).size || 1;
        return Math.round(list.reduce((s, x) => s + x.sales, 0) / ord);
      }
      case 'return_rate': {
        const ret = list.reduce((s, x) => s + x.returns, 0);
        return Number(((ret / Math.max(1, list.length)) * 100).toFixed(1));
      }
    }
  };

  const formatVal = (v: number) => {
    if (v === 0) return '—';
    if (measure === 'units' || measure === 'transactions') return String(v);
    if (measure === 'return_rate') return `${v}%`;
    return formatCurrency(v);
  };

  // Interactive Pivot Matrix
  const pivot = useMemo(() => {
    const rSet = new Set<string>();
    const cSet = new Set<string>();
    const buckets: Record<string, Record<string, BiFactRow[]>> = {};
    for (const f of filtered) {
      const rk = dimMember(f, rowDim, timeGrain, prodGrain);
      const ck = dimMember(f, colDim, timeGrain, prodGrain);
      rSet.add(rk);
      cSet.add(ck);
      if (!buckets[rk]) buckets[rk] = {};
      if (!buckets[rk][ck]) buckets[rk][ck] = [];
      buckets[rk][ck].push(f);
    }
    const cols = Array.from(cSet).sort();
    const rowKeys = Array.from(rSet).sort();
    let maxCell = 1;
    const rows = rowKeys.map((rk) => {
      const cells = cols.map((ck) => {
        const v = calcMeasure(buckets[rk]?.[ck] || []);
        if (v > maxCell) maxCell = v;
        return v;
      });
      const total = calcMeasure(Object.values(buckets[rk] || {}).flat());
      return { rk, cells, total };
    });
    return { cols, rows, maxCell, grandTotal: calcMeasure(filtered) };
  }, [filtered, rowDim, colDim, timeGrain, prodGrain, measure]);

  // Drill-down Line Chart
  const overTimeData = useMemo(() => {
    const map: Record<string, number> = {};
    for (const f of filtered) {
      const key = dimMember(f, 'time', timeGrain, prodGrain);
      map[key] = (map[key] || 0) + f.sales;
    }
    return Object.entries(map)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([period, sales]) => ({ period, sales }));
  }, [filtered, timeGrain, prodGrain]);

  // Net Sales Breakdown Bar Chart
  const breakdownData = useMemo(() => {
    const map: Record<string, number> = {};
    for (const f of filtered) {
      const key = prodGrain === 'category' ? f.category : f.product;
      map[key] = (map[key] || 0) + f.sales;
    }
    return Object.entries(map)
      .map(([name, sales]) => ({ name, sales }))
      .sort((a, b) => b.sales - a.sales)
      .slice(0, 8);
  }, [filtered, prodGrain]);

  // Cube Heatmap Matrix
  const heatmap = useMemo(() => {
    const rKeys = new Set<string>();
    const cKeys = new Set<string>();
    const map: Record<string, Record<string, number>> = {};
    for (const f of filtered) {
      const rk = heatRows === 'category' ? f.category : f.product;
      const ck = heatCols === 'quarter' ? f.quarter : f.month;
      rKeys.add(rk);
      cKeys.add(ck);
      if (!map[rk]) map[rk] = {};
      map[rk][ck] = (map[rk][ck] || 0) + f.sales;
    }
    const cols = Array.from(cKeys).sort().slice(-8);
    const rows = Array.from(rKeys)
      .map((rk) => {
        const total = cols.reduce((s, ck) => s + (map[rk]?.[ck] || 0), 0);
        return { rk, total, map: map[rk] || {} };
      })
      .sort((a, b) => b.total - a.total);
    let maxVal = 1;
    rows.forEach((r) => cols.forEach((c) => { if ((r.map[c] || 0) > maxVal) maxVal = r.map[c]; }));
    return { cols, rows, maxVal };
  }, [filtered, heatRows, heatCols]);

  const rollUpAxis = (dim: DimKey) => {
    if (dim === 'time') {
      setTimeGrain((g) => (g === 'day' ? 'month' : g === 'month' ? 'quarter' : 'year'));
    } else if (dim === 'product') {
      setProdGrain('category');
    }
  };

  const drillTimePeriod = (period: string) => {
    if (timeGrain === 'year') {
      setSliceYear(period);
      setTimeGrain('quarter');
    } else if (timeGrain === 'quarter') {
      setSliceQuarter(period);
      setTimeGrain('month');
    } else if (timeGrain === 'month') {
      setSliceMonth(period);
      setTimeGrain('day');
    } else {
      setSliceDate(period);
    }
  };

  const clearSlices = () => {
    setSliceYear('All');
    setSliceQuarter('All');
    setSliceMonth('All');
    setSliceDate('');
    setSliceRegion('All');
    setSliceCategory('All');
  };

  const resetCube = () => {
    clearSlices();
    setRowDim('product');
    setColDim('time');
    setTimeGrain('year');
    setProdGrain('category');
    setMeasure('net_sales');
  };

  const handleExportFromModal = (all2024_2026: boolean) => {
    const rows = all2024_2026
      ? facts
      : facts.filter((f) => {
          if (expYear !== 'All' && String(f.year) !== expYear) return false;
          if (expMonth !== 'All' && Number(f.month.slice(5, 7)) !== Number(expMonth)) return false;
          if (expDate && f.date !== expDate) return false;
          if (expRegion !== 'All' && mapProvinceToPh17Region(f.province) !== expRegion) return false;
          if (expCategory !== 'All' && f.category !== expCategory) return false;
          return true;
        });
    downloadCsv(
      all2024_2026 ? 'fitte-olap-2024-2026-all.csv' : 'fitte-olap-filtered.csv',
      ['Order #', 'Date', 'Year', 'Quarter', 'Region', 'Category', 'Product', 'Payment', 'Qty', 'Sales', 'Profit'],
      rows.map((r) => [r.orderNumber, r.date, r.year, r.quarter, mapProvinceToPh17Region(r.province), r.category, r.product, r.payment, r.qty, r.sales, r.profit])
    );
    setExportModalOpen(false);
  };

  return (
    <StudioShell>
      <div className="flex flex-col gap-6 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-alabaster/15 pb-5 animate-fade-up">
          <div>
            <span className="text-[9px] uppercase tracking-[0.26em] text-terracotta block mb-1 font-semibold">
              INTERACTIVE 3-YEAR OLAP CUBE
            </span>
            <h1 className="display text-3xl md:text-4xl text-alabaster">Analytics &amp; Pivot Cube</h1>
          </div>
          <button
            type="button"
            onClick={() => setExportModalOpen(true)}
            className="border border-terracotta text-terracotta hover:bg-terracotta hover:text-alabaster px-4 h-9 text-[10px] uppercase tracking-[0.2em] flex items-center gap-2 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export to CSV</span>
          </button>
        </div>

        {/* 4 Reactive KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 bg-alabaster/15 gap-px border border-alabaster/15">
          <div className="bg-espresso p-5">
            <span className="text-[9px] uppercase tracking-[0.2em] text-alabaster/45 block mb-2">Net Sales</span>
            <span className="display text-3xl text-terracotta">{formatCurrency(kpiNetSales)}</span>
          </div>
          <div className="bg-espresso p-5">
            <span className="text-[9px] uppercase tracking-[0.2em] text-alabaster/45 block mb-2">Units Sold</span>
            <span className="display text-3xl text-alabaster">{kpiUnits}</span>
          </div>
          <div className="bg-espresso p-5">
            <span className="text-[9px] uppercase tracking-[0.2em] text-alabaster/45 block mb-2">Orders</span>
            <span className="display text-3xl text-sage">{kpiOrders}</span>
          </div>
          <div className="bg-espresso p-5">
            <span className="text-[9px] uppercase tracking-[0.2em] text-alabaster/45 block mb-2">Average Order</span>
            <span className="display text-3xl text-alabaster">{formatCurrency(kpiAov)}</span>
          </div>
        </div>

        {/* Cube Controls + Slice/Dice Panel */}
        <div className="border border-alabaster/15 bg-espresso p-4 space-y-4 text-[11px]">
          <div className="flex flex-wrap items-center gap-2.5">
            <select value={rowDim} onChange={(e) => setRowDim(e.target.value as DimKey)} className="h-8 bg-alabaster/10 border border-alabaster/20 px-2.5 uppercase">
              {['product', 'time', 'location', 'customer', 'payment'].map((d) => <option key={d} value={d} className="bg-espresso">Row: {d}</option>)}
            </select>
            <select value={colDim} onChange={(e) => setColDim(e.target.value as DimKey)} className="h-8 bg-alabaster/10 border border-alabaster/20 px-2.5 uppercase">
              {['time', 'location', 'product', 'customer', 'payment'].map((d) => <option key={d} value={d} className="bg-espresso">Col: {d}</option>)}
            </select>
            <select value={timeGrain} onChange={(e) => setTimeGrain(e.target.value as TimeGrain)} className="h-8 bg-alabaster/10 border border-alabaster/20 px-2.5 uppercase">
              {['year', 'quarter', 'month', 'day'].map((g) => <option key={g} value={g} className="bg-espresso">Time: {g}</option>)}
            </select>
            <select value={prodGrain} onChange={(e) => setProdGrain(e.target.value as ProdGrain)} className="h-8 bg-alabaster/10 border border-alabaster/20 px-2.5 uppercase">
              <option value="category" className="bg-espresso">Product: Category</option>
              <option value="product" className="bg-espresso">Product: SKU Name</option>
            </select>
            <select value={measure} onChange={(e) => setMeasure(e.target.value as MeasureKey)} className="h-8 bg-alabaster/10 border border-alabaster/20 px-2.5 uppercase">
              <option value="net_sales" className="bg-espresso">Net Sales (₱)</option>
              <option value="gross_sales" className="bg-espresso">Gross Sales</option>
              <option value="net_profit" className="bg-espresso">Net Profit</option>
              <option value="transactions" className="bg-espresso">Transactions</option>
              <option value="units" className="bg-espresso">Units Sold</option>
              <option value="aov" className="bg-espresso">Avg Order Value</option>
              <option value="return_rate" className="bg-espresso">Return Rate (%)</option>
            </select>

            <button type="button" onClick={() => rollUpAxis(rowDim)} className="border border-alabaster/20 px-2.5 h-8 uppercase flex items-center gap-1 hover:border-terracotta">
              <ZoomOut className="w-3.5 h-3.5" /> Roll up rows
            </button>
            <button type="button" onClick={() => rollUpAxis(colDim)} className="border border-alabaster/20 px-2.5 h-8 uppercase flex items-center gap-1 hover:border-terracotta">
              <ZoomOut className="w-3.5 h-3.5" /> Roll up cols
            </button>
            <button type="button" onClick={() => { setRowDim(colDim); setColDim(rowDim); }} className="border border-alabaster/20 px-2.5 h-8 uppercase flex items-center gap-1 hover:border-terracotta">
              <ArrowUpDown className="w-3.5 h-3.5" /> Pivot
            </button>
            <button type="button" onClick={clearSlices} className="border border-alabaster/20 px-2.5 h-8 uppercase hover:border-terracotta">
              Clear slice/dice
            </button>
            <button type="button" onClick={resetCube} className="border border-terracotta/50 text-terracotta px-2.5 h-8 uppercase flex items-center gap-1 ml-auto">
              <RotateCcw className="w-3 h-3" /> Reset cube
            </button>
          </div>

          <div className="border-t border-alabaster/10 pt-3 flex flex-wrap items-center gap-2.5 text-[10px]">
            <select value={sliceYear} onChange={(e) => setSliceYear(e.target.value)} className="h-8 bg-alabaster/5 border border-alabaster/15 px-2.5">
              <option value="All" className="bg-espresso">Year: All</option>
              {availableYears.map((y) => <option key={y} value={y} className="bg-espresso">{y}</option>)}
            </select>
            <input type="date" value={sliceDate} onChange={(e) => setSliceDate(e.target.value)} className="h-8 bg-alabaster/5 border border-alabaster/15 px-2.5" />
            <select value={sliceRegion} onChange={(e) => setSliceRegion(e.target.value)} className="h-8 bg-alabaster/5 border border-alabaster/15 px-2.5 max-w-[200px]">
              <option value="All" className="bg-espresso">Region: All 17 PH</option>
              {PH_17_REGIONS.map((r) => <option key={r} value={r} className="bg-espresso">{r}</option>)}
            </select>
            <select value={sliceCategory} onChange={(e) => setSliceCategory(e.target.value)} className="h-8 bg-alabaster/5 border border-alabaster/15 px-2.5">
              <option value="All" className="bg-espresso">Category: All</option>
              {['Clothing', 'Bottoms', 'Bags', 'Footwear', 'Jewelry'].map((c) => <option key={c} value={c} className="bg-espresso">{c}</option>)}
            </select>
          </div>
        </div>

        {/* Interactive Pivot Matrix */}
        <div className="border border-alabaster/15 bg-espresso overflow-x-auto">
          <table className="w-full text-left text-[12px] border-collapse">
            <thead>
              <tr className="border-b border-alabaster/15 bg-alabaster/5 text-alabaster/70 text-[10px] uppercase tracking-wider">
                <th className="p-3 sticky left-0 bg-espresso border-r border-alabaster/15 capitalize">{rowDim}</th>
                {pivot.cols.map((c) => (
                  <th
                    key={c}
                    onClick={() => colDim === 'time' && drillTimePeriod(c)}
                    className={`p-3 text-right border-r border-alabaster/10 ${colDim === 'time' ? 'cursor-pointer hover:text-terracotta' : ''}`}
                  >
                    {c}
                  </th>
                ))}
                <th className="p-3 text-right text-terracotta">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-alabaster/10">
              {pivot.rows.map((r) => (
                <tr key={r.rk} className="hover:bg-alabaster/[0.03]">
                  <td
                    onClick={() => {
                      if (rowDim === 'product' && prodGrain === 'category') {
                        setSliceCategory(r.rk);
                        setProdGrain('product');
                      } else if (rowDim === 'location') {
                        setSliceRegion(r.rk);
                      } else if (rowDim === 'time') {
                        drillTimePeriod(r.rk);
                      }
                    }}
                    className="p-3 sticky left-0 bg-espresso border-r border-alabaster/15 font-medium text-alabaster cursor-pointer hover:text-terracotta"
                  >
                    {r.rk}
                  </td>
                  {r.cells.map((v, idx) => {
                    const alpha = v > 0 ? 0.06 + 0.42 * (v / pivot.maxCell) : 0;
                    return (
                      <td
                        key={idx}
                        style={{ backgroundColor: alpha > 0 ? `hsl(14 47% 59% / ${alpha})` : undefined }}
                        className="p-3 text-right tabular-nums border-r border-alabaster/10"
                      >
                        {formatVal(v)}
                      </td>
                    );
                  })}
                  <td className="p-3 text-right tabular-nums font-medium text-terracotta">{formatVal(r.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Interactive Drill-Down Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="border border-alabaster/15 bg-espresso p-5">
            <div className="flex justify-between items-center mb-3">
              <h2 className="display text-xl text-alabaster">Net Sales Over Time ({timeGrain})</h2>
              <span className="text-[10px] text-terracotta uppercase">Click point to drill</span>
            </div>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={overTimeData} onClick={(s) => s?.activeLabel && drillTimePeriod(String(s.activeLabel))}>
                  <CartesianGrid vertical={false} stroke="rgba(248,245,240,0.08)" />
                  <XAxis dataKey="period" stroke="rgba(248,245,240,0.45)" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="rgba(248,245,240,0.45)" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v) => formatCompactCurrency(Number(v))} />
                  <Tooltip contentStyle={{ backgroundColor: '#2C221E', borderColor: 'rgba(248,245,240,0.2)', color: '#F8F5F0' }} formatter={(v) => formatCurrency(Number(v ?? 0))} />
                  <Line type="monotone" dataKey="sales" stroke="#C87D65" strokeWidth={1.8} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="border border-alabaster/15 bg-espresso p-5">
            <div className="flex justify-between items-center mb-3">
              <h2 className="display text-xl text-alabaster">Net Sales Breakdown</h2>
              <button type="button" onClick={() => setProdGrain((g) => g === 'category' ? 'product' : 'category')} className="text-[10px] uppercase text-terracotta underline">
                Switch to {prodGrain === 'category' ? 'Product' : 'Category'}
              </button>
            </div>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={breakdownData}>
                  <CartesianGrid vertical={false} stroke="rgba(248,245,240,0.08)" />
                  <XAxis dataKey="name" stroke="rgba(248,245,240,0.45)" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="rgba(248,245,240,0.45)" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v) => formatCompactCurrency(Number(v))} />
                  <Tooltip contentStyle={{ backgroundColor: '#2C221E', borderColor: 'rgba(248,245,240,0.2)', color: '#F8F5F0' }} formatter={(v) => formatCurrency(Number(v ?? 0))} />
                  <Bar dataKey="sales" fill="#E6B8BE" onClick={(d) => prodGrain === 'category' && d?.name && setSliceCategory(String(d.name))} className="cursor-pointer" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Cube Heatmap */}
        <div className="border border-alabaster/15 bg-espresso p-5 space-y-4">
          <div className="flex flex-wrap justify-between items-center gap-3">
            <div>
              <span className="text-[10px] uppercase tracking-[0.2em] text-terracotta block">INTENSITY MATRIX</span>
              <h2 className="display text-2xl text-alabaster">Cube Heatmap</h2>
            </div>
            <div className="flex gap-2 text-[10px]">
              <button type="button" onClick={() => setHeatRows((r) => r === 'product' ? 'category' : 'product')} className="border border-alabaster/25 px-3 py-1.5 uppercase">Rows: {heatRows}</button>
              <button type="button" onClick={() => setHeatCols((c) => c === 'quarter' ? 'month' : 'quarter')} className="border border-alabaster/25 px-3 py-1.5 uppercase">Cols: {heatCols}</button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[11px] border-collapse">
              <thead>
                <tr className="border-b border-alabaster/15 text-alabaster/55 text-[10px] uppercase">
                  <th className="p-2.5">Rank / Member</th>
                  {heatmap.cols.map((c) => <th key={c} className="p-2.5 text-right">{c}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-alabaster/10">
                {heatmap.rows.map((r, i) => (
                  <tr key={r.rk}>
                    <td className="p-2.5 font-medium text-alabaster whitespace-nowrap">
                      {i < 3 && (
                        <span className="inline-block mr-2 px-1.5 py-0.5 bg-terracotta text-alabaster text-[9px] font-mono">
                          #{i + 1}
                        </span>
                      )}
                      {r.rk}
                    </td>
                    {heatmap.cols.map((c) => {
                      const val = r.map[c] || 0;
                      const intensity = val > 0 ? 0.08 + 0.55 * (val / heatmap.maxVal) : 0;
                      return (
                        <td
                          key={c}
                          onClick={() => {
                            if (heatCols === 'quarter') setSliceQuarter(c);
                            else setSliceMonth(c);
                          }}
                          style={{ backgroundColor: intensity > 0 ? `hsl(14 47% 59% / ${intensity})` : undefined }}
                          className="p-2.5 text-right tabular-nums cursor-pointer hover:outline hover:outline-1 hover:outline-alabaster/50"
                        >
                          {val > 0 ? formatCompactCurrency(val) : '—'}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Export All to CSV Modal */}
      <Dialog.Root open={exportModalOpen} onOpenChange={setExportModalOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-espresso/75 backdrop-blur-sm" />
          <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-[92vw] max-w-md bg-espresso border border-alabaster/20 p-6 text-alabaster animate-fade-up focus:outline-none">
            <div className="flex justify-between items-center border-b border-alabaster/15 pb-3 mb-4">
              <Dialog.Title className="display text-2xl">Export OLAP Cube to CSV</Dialog.Title>
              <Dialog.Close asChild><button aria-label="Close"><X className="w-4 h-4" /></button></Dialog.Close>
            </div>
            <div className="space-y-3 text-[12px]">
              <div className="grid grid-cols-2 gap-3">
                <select value={expYear} onChange={(e) => setExpYear(e.target.value)} className="h-9 bg-alabaster/5 border border-alabaster/20 px-2.5">
                  <option value="All" className="bg-espresso">All Years</option>
                  {availableYears.map((y) => <option key={y} value={y} className="bg-espresso">{y}</option>)}
                </select>
                <select value={expMonth} onChange={(e) => setExpMonth(e.target.value)} className="h-9 bg-alabaster/5 border border-alabaster/20 px-2.5">
                  <option value="All" className="bg-espresso">All Months</option>
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => <option key={m} value={String(m)} className="bg-espresso">Month {m}</option>)}
                </select>
              </div>
              <input type="date" value={expDate} onChange={(e) => setExpDate(e.target.value)} className="w-full h-9 bg-alabaster/5 border border-alabaster/20 px-2.5" />
              <select value={expRegion} onChange={(e) => setExpRegion(e.target.value)} className="w-full h-9 bg-alabaster/5 border border-alabaster/20 px-2.5">
                <option value="All" className="bg-espresso">All 17 PH Regions</option>
                {PH_17_REGIONS.map((r) => <option key={r} value={r} className="bg-espresso">{r}</option>)}
              </select>
              <select value={expCategory} onChange={(e) => setExpCategory(e.target.value)} className="w-full h-9 bg-alabaster/5 border border-alabaster/20 px-2.5">
                <option value="All" className="bg-espresso">All Categories</option>
                {['Clothing', 'Bottoms', 'Bags', 'Footwear', 'Jewelry'].map((c) => <option key={c} value={c} className="bg-espresso">{c}</option>)}
              </select>
              <div className="flex flex-col gap-2 pt-2">
                <button type="button" onClick={() => handleExportFromModal(false)} className="w-full h-10 bg-terracotta text-alabaster text-[10px] uppercase tracking-[0.2em]">Export Filtered CSV</button>
                <button type="button" onClick={() => handleExportFromModal(true)} className="w-full h-10 border border-alabaster/30 text-alabaster text-[10px] uppercase tracking-[0.2em] hover:border-terracotta">Export All (2024–2026)</button>
              </div>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </StudioShell>
  );
}
