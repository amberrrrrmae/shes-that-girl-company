import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Database,
  Download,
  RefreshCw,
  ArrowUpDown,
  ChevronUp,
  X,
  TrendingUp,
  Layers,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import { FactSales } from '../../../types';
import { CATEGORIES, PH_17_REGIONS } from '../../../data/allureData';
import { formatPrice, getAvailableYears, formatYearRange } from '../../../lib/formatters';
import { downloadCSV, ALLURE_PALETTE } from './csvHelpers';

type DimKey = 'Time' | 'Product' | 'Location' | 'Customer' | 'Payment';
type TimeLevel = 'Year' | 'Quarter' | 'Month' | 'Day';
type ProdLevel = 'Category' | 'Product';
type CubeMeasure = 'net_sales' | 'gross_sales' | 'profit' | 'orders' | 'units' | 'aov' | 'return_rate';

const MEASURE_OPTS: { key: CubeMeasure; label: string }[] = [
  { key: 'net_sales', label: 'Net Sales (₱)' },
  { key: 'gross_sales', label: 'Gross Sales (₱)' },
  { key: 'profit', label: 'Net Profit (₱)' },
  { key: 'orders', label: 'Transactions' },
  { key: 'units', label: 'Units Sold' },
  { key: 'aov', label: 'Avg Order Value (₱)' },
  { key: 'return_rate', label: 'Return Rate (%)' },
];

interface Props {
  facts: FactSales[];
  onResetFacts: () => void;
  recordAuditEvent: (event: string, detail: string, severity?: 'low' | 'medium' | 'high') => void;
}

export const AnalyticsCubeModule: React.FC<Props> = ({ facts, onResetFacts, recordAuditEvent }) => {
  const [rowDim, setRowDim] = useState<DimKey>('Product');
  const [colDim, setColDim] = useState<DimKey>('Time');
  const [timeLevel, setTimeLevel] = useState<TimeLevel>('Quarter');
  const [prodLevel, setProdLevel] = useState<ProdLevel>('Category');
  const [measure, setMeasure] = useState<CubeMeasure>('net_sales');

  // Slice / Dice Filters
  const [sliceYear, setSliceYear] = useState<string>('All');
  const [sliceQuarter, setSliceQuarter] = useState<string>('All');
  const [sliceMonth, setSliceMonth] = useState<string>('All');
  const [sliceDate, setSliceDate] = useState<string>('');
  const [sliceRegion, setSliceRegion] = useState<string>('All');
  const [sliceCategory, setSliceCategory] = useState<string>('All');

  // Heatmap toggle
  const [heatRows, setHeatRows] = useState<'Category' | 'Product'>('Category');
  const [heatCols, setHeatCols] = useState<'Quarter' | 'Month'>('Quarter');
  const [breakdownBy, setBreakdownBy] = useState<'Product' | 'Category' | 'Payment'>('Category');

  // Export CSV Modal
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [expYear, setExpYear] = useState('All');
  const [expMonth, setExpMonth] = useState('All');
  const [expDate, setExpDate] = useState('');
  const [expRegion, setExpRegion] = useState('All');
  const [expCategory, setExpCategory] = useState('All');

  const availableYears = useMemo(
    () => getAvailableYears(facts.map(f => f.year)),
    [facts]
  );
  const yearRangeLabel = useMemo(() => formatYearRange(availableYears), [availableYears]);

  const slicedFacts = useMemo(() => {
    return facts.filter(f => {
      if (sliceYear !== 'All' && String(f.year) !== sliceYear) return false;
      if (sliceQuarter !== 'All' && f.quarter !== sliceQuarter) return false;
      if (sliceMonth !== 'All' && f.month !== sliceMonth) return false;
      if (sliceDate && f.order_date !== sliceDate) return false;
      if (sliceRegion !== 'All' && !f.region.toLowerCase().includes(sliceRegion.split(' ')[0].toLowerCase()) && f.region !== sliceRegion)
        return false;
      if (sliceCategory !== 'All' && f.category !== sliceCategory) return false;
      return true;
    });
  }, [facts, sliceYear, sliceQuarter, sliceMonth, sliceDate, sliceRegion, sliceCategory]);

  // Live 4 KPI Cards
  const kpis = useMemo(() => {
    const gross = slicedFacts.reduce((a, f) => a + f.sales_amount, 0);
    const net = slicedFacts.reduce((a, f) => a + Math.max(0, f.sales_amount - f.discount_amount), 0);
    const units = slicedFacts.reduce((a, f) => a + f.quantity_sold, 0);
    const orderSet = new Set(slicedFacts.map(f => f.order_number));
    const ordCount = orderSet.size;
    return {
      netSales: net,
      grossSales: gross,
      units,
      orders: ordCount,
      aov: ordCount > 0 ? Math.round(net / ordCount) : 0,
    };
  }, [slicedFacts]);

  const getDimValue = (f: FactSales, dim: DimKey): string => {
    if (dim === 'Product') return prodLevel === 'Category' ? f.category : f.product_name;
    if (dim === 'Location') return f.region;
    if (dim === 'Customer') return f.customer_segment;
    if (dim === 'Payment') return f.payment_method;
    if (timeLevel === 'Year') return String(f.year);
    if (timeLevel === 'Quarter') return `${f.year} ${f.quarter}`;
    if (timeLevel === 'Month') return `${f.month} ${f.year}`;
    return f.order_date;
  };

  const evalMeasure = (list: FactSales[]): number => {
    if (list.length === 0) return 0;
    const net = list.reduce((a, f) => a + Math.max(0, f.sales_amount - f.discount_amount), 0);
    const gross = list.reduce((a, f) => a + f.sales_amount, 0);
    const profit = list.reduce((a, f) => a + f.profit, 0);
    const units = list.reduce((a, f) => a + f.quantity_sold, 0);
    const orders = new Set(list.map(f => f.order_number)).size;
    const ret = list.reduce((a, f) => a + f.returns_qty, 0);
    if (measure === 'net_sales') return net;
    if (measure === 'gross_sales') return gross;
    if (measure === 'profit') return profit;
    if (measure === 'units') return units;
    if (measure === 'orders') return orders;
    if (measure === 'aov') return orders > 0 ? Math.round(net / orders) : 0;
    return units > 0 ? Number(((ret / units) * 100).toFixed(1)) : 0;
  };

  const formatMeasure = (v: number) => {
    if (measure === 'return_rate') return `${v}%`;
    if (measure === 'orders' || measure === 'units') return v.toLocaleString('en-PH');
    return formatPrice(v);
  };

  const pivot = useMemo(() => {
    const rKeys = Array.from(new Set(slicedFacts.map(f => getDimValue(f, rowDim)))).slice(0, 14);
    const cKeys = Array.from(new Set(slicedFacts.map(f => getDimValue(f, colDim)))).sort().slice(0, 12);
    const cellMap: Record<string, Record<string, number>> = {};
    const rowTots: Record<string, number> = {};
    const colTots: Record<string, number> = {};

    rKeys.forEach(r => {
      cellMap[r] = {};
      const rowFacts = slicedFacts.filter(f => getDimValue(f, rowDim) === r);
      rowTots[r] = evalMeasure(rowFacts);
      cKeys.forEach(c => {
        cellMap[r][c] = evalMeasure(rowFacts.filter(f => getDimValue(f, colDim) === c));
      });
    });

    cKeys.forEach(c => {
      colTots[c] = evalMeasure(slicedFacts.filter(f => getDimValue(f, colDim) === c));
    });

    return { rKeys, cKeys, cellMap, rowTots, colTots, grand: evalMeasure(slicedFacts) };
  }, [slicedFacts, rowDim, colDim, timeLevel, prodLevel, measure]);

  // Interactive Drill-Down Over Time Line Chart
  const timeSeries = useMemo(() => {
    const map: Record<string, number> = {};
    slicedFacts.forEach(f => {
      const k =
        timeLevel === 'Year'
          ? String(f.year)
          : timeLevel === 'Quarter'
          ? `${f.year} ${f.quarter}`
          : timeLevel === 'Month'
          ? `${f.month} ${f.year}`
          : f.order_date;
      map[k] = (map[k] || 0) + Math.max(0, f.sales_amount - f.discount_amount);
    });
    return Object.entries(map)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(0, 24)
      .map(([period, netSales]) => ({ period, netSales }));
  }, [slicedFacts, timeLevel]);

  // Breakdown Bar Chart
  const breakdownSeries = useMemo(() => {
    const map: Record<string, number> = {};
    slicedFacts.forEach(f => {
      const k = breakdownBy === 'Category' ? f.category : breakdownBy === 'Payment' ? f.payment_method : f.product_name;
      map[k] = (map[k] || 0) + Math.max(0, f.sales_amount - f.discount_amount);
    });
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([name, netSales]) => ({ name, netSales }));
  }, [slicedFacts, breakdownBy]);

  // Heatmap matrix + #1/#2/#3 top cell badges
  const heatmap = useMemo(() => {
    const rList = Array.from(
      new Set(slicedFacts.map(f => (heatRows === 'Category' ? f.category : f.product_name)))
    ).slice(0, 10);
    const cList =
      heatCols === 'Quarter'
        ? ['Q1', 'Q2', 'Q3', 'Q4']
        : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    const vals: Record<string, Record<string, number>> = {};
    const flat: { r: string; c: string; v: number }[] = [];
    let maxV = 1;

    rList.forEach(r => {
      vals[r] = {};
      cList.forEach(c => {
        const sub = slicedFacts.filter(
          f => (heatRows === 'Category' ? f.category === r : f.product_name === r) && (heatCols === 'Quarter' ? f.quarter === c : f.month === c)
        );
        const v = sub.reduce((a, f) => a + Math.max(0, f.sales_amount - f.discount_amount), 0);
        vals[r][c] = v;
        if (v > maxV) maxV = v;
        if (v > 0) flat.push({ r, c, v });
      });
    });

    const top3 = flat.sort((a, b) => b.v - a.v).slice(0, 3);
    return { rList, cList, vals, maxV, top3 };
  }, [slicedFacts, heatRows, heatCols]);

  const rollUpDim = (dim: DimKey) => {
    if (dim === 'Time') {
      setTimeLevel(l => (l === 'Day' ? 'Month' : l === 'Month' ? 'Quarter' : 'Year'));
    } else if (dim === 'Product') {
      setProdLevel('Category');
    }
    recordAuditEvent('OLAP Roll-Up', `Rolled up ${dim} hierarchy`);
  };

  const drillDownTimePoint = (period: string) => {
    if (timeLevel === 'Year') {
      setSliceYear(period);
      setTimeLevel('Quarter');
    } else if (timeLevel === 'Quarter') {
      const [yr, q] = period.split(' ');
      if (yr) setSliceYear(yr);
      if (q) setSliceQuarter(q);
      setTimeLevel('Month');
    } else if (timeLevel === 'Month') {
      const [mo, yr] = period.split(' ');
      if (yr) setSliceYear(yr);
      if (mo) setSliceMonth(mo);
      setTimeLevel('Day');
    }
    recordAuditEvent('OLAP Drill-Down', `Drilled into time period ${period}`);
  };

  const handleClearSlice = () => {
    setSliceYear('All');
    setSliceQuarter('All');
    setSliceMonth('All');
    setSliceDate('');
    setSliceRegion('All');
    setSliceCategory('All');
  };

  const handleResetCube = () => {
    handleClearSlice();
    setRowDim('Product');
    setColDim('Time');
    setTimeLevel('Quarter');
    setProdLevel('Category');
    setMeasure('net_sales');
    onResetFacts();
    recordAuditEvent('OLAP Cube Reset', 'Reset dimensions, filters, and refreshed 3-year facts');
  };

  const runFilteredCsvExport = (allData: boolean) => {
    const rows = (
      allData
        ? facts
        : facts.filter(f => {
            if (expYear !== 'All' && String(f.year) !== expYear) return false;
            if (expMonth !== 'All' && f.month !== expMonth) return false;
            if (expDate && f.order_date !== expDate) return false;
            if (expRegion !== 'All' && f.region !== expRegion) return false;
            if (expCategory !== 'All' && f.category !== expCategory) return false;
            return true;
          })
    ).map(f => [
      f.order_number,
      f.order_date,
      f.year,
      f.quarter,
      f.month,
      f.category,
      f.product_name,
      f.region,
      f.city,
      f.customer_segment,
      f.payment_method,
      f.quantity_sold,
      f.sales_amount,
      f.discount_amount,
      f.profit,
      f.returns_qty,
    ]);

    downloadCSV(
      allData ? `allure-olap-${yearRangeLabel}-all.csv` : 'allure-olap-filtered.csv',
      [
        'Order #',
        'Date',
        'Year',
        'Quarter',
        'Month',
        'Category',
        'Product',
        'Region',
        'City',
        'Segment',
        'Payment',
        'Units',
        'Gross Sales',
        'Discount',
        'Profit',
        'Returned',
      ],
      rows
    );
    recordAuditEvent('OLAP CSV Export', `Exported ${rows.length} fact rows`, 'low');
    setExportModalOpen(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-6"
    >
      {/* Header Banner */}
      <div className="rounded-[28px] bg-gradient-to-r from-[#702044] via-[#4E122D] to-[#3a0c20] p-6 sm:p-8 text-[#FFF7FB] shadow-lift flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="label-caps text-[#E86A9B] flex items-center gap-1.5">
            <Database className="h-3.5 w-3.5" /> Interactive MOLAP Cube ({yearRangeLabel})
          </span>
          <h2 className="mt-1 font-heading text-2xl sm:text-3xl font-medium">
            OLAP Multidimensional Cube Explorer
          </h2>
          <p className="mt-1 font-body text-xs text-[#FFF7FB]/70">
            Click any header or chart point to drill Year → Quarter → Month → Day or slice any dimension live.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setExportModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#E86A9B] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#d05080] transition-colors"
          >
            <Download className="h-3.5 w-3.5" />
            Export All to CSV
          </button>
          <button
            onClick={handleResetCube}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-5 py-2.5 text-xs font-semibold text-white hover:bg-white/25 transition-colors"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Reset Cube
          </button>
        </div>
      </div>

      {/* 4 Live KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Net Sales', value: formatPrice(kpis.netSales), sub: 'Post-discount revenue' },
          { label: 'Units Sold', value: kpis.units.toLocaleString('en-PH'), sub: 'Active slice volume' },
          { label: 'Orders', value: kpis.orders.toLocaleString('en-PH'), sub: 'Distinct transactions' },
          { label: 'Average Order', value: formatPrice(kpis.aov), sub: 'Net revenue / order' },
        ].map(k => (
          <div key={k.label} className="rounded-[24px] bg-white p-5 border border-[#702044]/10 shadow-sm">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#702044]/55">{k.label}</p>
            <p className="mt-1.5 font-heading text-2xl font-bold text-[#702044]">{k.value}</p>
            <p className="text-[11px] text-[#E86A9B] mt-0.5">{k.sub}</p>
          </div>
        ))}
      </div>

      {/* Cube Controls + Slice / Dice Panel */}
      <div className="rounded-[28px] bg-white p-6 border border-[#702044]/10 shadow-sm space-y-5">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#702044]/60">Row Axis</label>
            <select
              value={rowDim}
              onChange={e => setRowDim(e.target.value as DimKey)}
              className="mt-1 h-9 rounded-xl border border-[#702044]/20 bg-[#FFF7FB] px-3 text-xs text-[#702044]"
            >
              {(['Product', 'Time', 'Location', 'Customer', 'Payment'] as DimKey[]).map(d => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#702044]/60">Column Axis</label>
            <select
              value={colDim}
              onChange={e => setColDim(e.target.value as DimKey)}
              className="mt-1 h-9 rounded-xl border border-[#702044]/20 bg-[#FFF7FB] px-3 text-xs text-[#702044]"
            >
              {(['Time', 'Location', 'Product', 'Customer', 'Payment'] as DimKey[]).map(d => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#702044]/60">Measure</label>
            <select
              value={measure}
              onChange={e => setMeasure(e.target.value as CubeMeasure)}
              className="mt-1 h-9 rounded-xl border border-[#702044]/20 bg-[#FFF7FB] px-3 text-xs text-[#702044]"
            >
              {MEASURE_OPTS.map(m => (
                <option key={m.key} value={m.key}>{m.label}</option>
              ))}
            </select>
          </div>

          <button
            onClick={() => rollUpDim(rowDim)}
            className="inline-flex items-center gap-1 rounded-full border border-[#702044]/20 px-4 py-2 text-xs font-semibold text-[#702044] hover:bg-[#FBE4EE]/50"
          >
            <ChevronUp className="h-3.5 w-3.5" /> Roll up rows
          </button>
          <button
            onClick={() => rollUpDim(colDim)}
            className="inline-flex items-center gap-1 rounded-full border border-[#702044]/20 px-4 py-2 text-xs font-semibold text-[#702044] hover:bg-[#FBE4EE]/50"
          >
            <ChevronUp className="h-3.5 w-3.5" /> Roll up columns
          </button>
          <button
            onClick={() => {
              const prev = rowDim;
              setRowDim(colDim);
              setColDim(prev);
              recordAuditEvent('OLAP Pivot', `Swapped ${rowDim} × ${colDim}`);
            }}
            className="inline-flex items-center gap-1 rounded-full bg-[#702044] px-4 py-2 text-xs font-semibold text-white hover:bg-[#4E122D]"
          >
            <ArrowUpDown className="h-3.5 w-3.5" /> Pivot
          </button>
          <button
            onClick={handleClearSlice}
            className="inline-flex items-center gap-1 rounded-full border border-[#E86A9B]/35 px-4 py-2 text-xs font-semibold text-[#E86A9B] hover:bg-[#FBE4EE]/40"
          >
            Clear slice / dice
          </button>
        </div>

        {/* Slice / Dice Filters */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-4 border-t border-[#702044]/10 text-xs">
          <select value={sliceYear} onChange={e => setSliceYear(e.target.value)} className="h-9 rounded-xl border border-[#702044]/15 px-2.5 text-[#702044]">
            <option value="All">All Years ({yearRangeLabel})</option>
            {availableYears.map(y => (
              <option key={y} value={String(y)}>{y}</option>
            ))}
          </select>
          <select value={sliceQuarter} onChange={e => setSliceQuarter(e.target.value)} className="h-9 rounded-xl border border-[#702044]/15 px-2.5 text-[#702044]">
            <option value="All">All Quarters</option>
            <option value="Q1">Q1</option>
            <option value="Q2">Q2</option>
            <option value="Q3">Q3</option>
            <option value="Q4">Q4</option>
          </select>
          <select value={sliceMonth} onChange={e => setSliceMonth(e.target.value)} className="h-9 rounded-xl border border-[#702044]/15 px-2.5 text-[#702044]">
            <option value="All">All Months</option>
            {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map(m => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
          <input
            type="date"
            value={sliceDate}
            onChange={e => setSliceDate(e.target.value)}
            className="h-9 rounded-xl border border-[#702044]/15 px-2.5 text-[#702044]"
            title="Exact Day Slice"
          />
          <select value={sliceRegion} onChange={e => setSliceRegion(e.target.value)} className="h-9 rounded-xl border border-[#702044]/15 px-2.5 text-[#702044]">
            <option value="All">All 17 PH Regions</option>
            {PH_17_REGIONS.map(r => (
              <option key={r.id} value={r.region}>{r.name}</option>
            ))}
          </select>
          <select value={sliceCategory} onChange={e => setSliceCategory(e.target.value)} className="h-9 rounded-xl border border-[#702044]/15 px-2.5 text-[#702044]">
            <option value="All">All Categories</option>
            {CATEGORIES.map(c => (
              <option key={c.name} value={c.name}>{c.name}</option>
            ))}
          </select>
        </div>

        {/* Interactive OLAP Pivot Matrix */}
        <div className="overflow-x-auto rounded-2xl border border-[#702044]/10">
          <table className="w-full text-left font-body text-xs text-[#702044]">
            <thead className="bg-[#FDF0F6] text-[11px] font-semibold">
              <tr>
                <th className="p-3 border-b border-[#702044]/10">
                  {rowDim} ({rowDim === 'Product' ? prodLevel : rowDim === 'Time' ? timeLevel : 'All'})
                </th>
                {pivot.cKeys.map(c => (
                  <th
                    key={c}
                    onClick={() => (colDim === 'Time' ? drillDownTimePoint(c) : colDim === 'Product' ? setProdLevel('Product') : null)}
                    className="p-3 border-b border-[#702044]/10 text-right cursor-pointer hover:text-[#E86A9B]"
                  >
                    {c}
                  </th>
                ))}
                <th className="p-3 border-b border-[#702044]/10 text-right font-bold">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#702044]/8">
              {pivot.rKeys.map(r => (
                <tr key={r} className="hover:bg-[#FFF7FB]">
                  <td
                    onClick={() => (rowDim === 'Product' && prodLevel === 'Category' ? (setSliceCategory(r), setProdLevel('Product')) : rowDim === 'Time' ? drillDownTimePoint(r) : null)}
                    className="p-3 font-semibold cursor-pointer hover:text-[#E86A9B]"
                  >
                    {r}
                  </td>
                  {pivot.cKeys.map(c => {
                    const v = pivot.cellMap[r]?.[c] || 0;
                    return (
                      <td
                        key={c}
                        onClick={() => {
                          if (rowDim === 'Product' && prodLevel === 'Category') setSliceCategory(r);
                          if (colDim === 'Location') setSliceRegion(c);
                        }}
                        className="p-3 text-right cursor-pointer hover:bg-[#FBE4EE]/50 transition-colors"
                      >
                        {formatMeasure(v)}
                      </td>
                    );
                  })}
                  <td className="p-3 text-right font-bold bg-[#FFF7FB]">{formatMeasure(pivot.rowTots[r] || 0)}</td>
                </tr>
              ))}
              <tr className="bg-[#FDF0F6] font-bold">
                <td className="p-3">Grand Total</td>
                {pivot.cKeys.map(c => (
                  <td key={c} className="p-3 text-right">{formatMeasure(pivot.colTots[c] || 0)}</td>
                ))}
                <td className="p-3 text-right text-[#E86A9B]">{formatMeasure(pivot.grand)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Interactive Drill-Down Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-[28px] bg-white p-6 border border-[#702044]/10 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-heading text-lg font-semibold text-[#702044] flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-[#E86A9B]" /> Net Sales Over Time ({timeLevel})
              </h3>
              <p className="text-[11px] text-[#702044]/60">Click a point or use pills to drill Year → Quarter → Month → Day</p>
            </div>
            <div className="flex gap-1">
              {(['Year', 'Quarter', 'Month', 'Day'] as TimeLevel[]).map(lv => (
                <button
                  key={lv}
                  onClick={() => setTimeLevel(lv)}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-semibold ${
                    timeLevel === lv ? 'bg-[#702044] text-white' : 'bg-[#FFF7FB] text-[#702044]/70'
                  }`}
                >
                  {lv}
                </button>
              ))}
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={timeSeries}
                onClick={state => {
                  const lbl = state?.activeLabel;
                  if (lbl) drillDownTimePoint(String(lbl));
                }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#702044" strokeOpacity={0.08} />
                <XAxis dataKey="period" stroke="#702044" opacity={0.6} fontSize={11} />
                <YAxis stroke="#702044" opacity={0.6} fontSize={11} tickFormatter={v => `₱${Math.round(v / 1000)}k`} />
                <Tooltip formatter={(v: any) => [formatPrice(Number(v)), 'Net Sales']} />
                <Line type="monotone" dataKey="netSales" stroke="#702044" strokeWidth={2.5} dot={{ fill: '#E86A9B', r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-[28px] bg-white p-6 border border-[#702044]/10 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-heading text-lg font-semibold text-[#702044] flex items-center gap-2">
                <Layers className="h-4 w-4 text-[#E86A9B]" /> Net Sales Breakdown
              </h3>
              <p className="text-[11px] text-[#702044]/60">Click a bar to slice category/channel</p>
            </div>
            <div className="flex gap-1">
              {(['Category', 'Product', 'Payment'] as const).map(b => (
                <button
                  key={b}
                  onClick={() => setBreakdownBy(b)}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-semibold ${
                    breakdownBy === b ? 'bg-[#702044] text-white' : 'bg-[#FFF7FB] text-[#702044]/70'
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={breakdownSeries}
                onClick={state => {
                  const lbl = state?.activeLabel;
                  if (lbl && breakdownBy === 'Category') setSliceCategory(String(lbl));
                }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#702044" strokeOpacity={0.08} />
                <XAxis dataKey="name" stroke="#702044" opacity={0.6} fontSize={10} />
                <YAxis stroke="#702044" opacity={0.6} fontSize={11} tickFormatter={v => `₱${Math.round(v / 1000)}k`} />
                <Tooltip formatter={(v: any) => [formatPrice(Number(v)), 'Net Sales']} />
                <Bar dataKey="netSales" radius={[6, 6, 0, 0]}>
                  {breakdownSeries.map((_, i) => (
                    <Cell key={i} fill={ALLURE_PALETTE[i % ALLURE_PALETTE.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Cube Heatmap */}
      <div className="rounded-[28px] bg-white p-6 border border-[#702044]/10 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-heading text-lg font-semibold text-[#702044]">Cube Heatmap</h3>
            <p className="text-[11px] text-[#702044]/60">Intensity scales by share of strongest cell; click any cell to slice cube.</p>
          </div>
          <div className="flex gap-2 text-xs">
            <select value={heatRows} onChange={e => setHeatRows(e.target.value as 'Category' | 'Product')} className="h-8 rounded-full border border-[#702044]/20 px-3 text-[#702044]">
              <option value="Category">Rows: Category</option>
              <option value="Product">Rows: Product</option>
            </select>
            <select value={heatCols} onChange={e => setHeatCols(e.target.value as 'Quarter' | 'Month')} className="h-8 rounded-full border border-[#702044]/20 px-3 text-[#702044]">
              <option value="Quarter">Cols: Quarter</option>
              <option value="Month">Cols: Month</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs font-body text-[#702044]">
            <thead>
              <tr>
                <th className="p-2 text-left">{heatRows}</th>
                {heatmap.cList.map(c => (
                  <th key={c} className="p-2 text-center">{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {heatmap.rList.map(r => (
                <tr key={r}>
                  <td className="p-2 font-semibold whitespace-nowrap">{r}</td>
                  {heatmap.cList.map(c => {
                    const v = heatmap.vals[r]?.[c] || 0;
                    const ratio = heatmap.maxV > 0 ? v / heatmap.maxV : 0;
                    const rankIdx = heatmap.top3.findIndex(t => t.r === r && t.c === c);
                    return (
                      <td key={c} className="p-1">
                        <button
                          type="button"
                          onClick={() => {
                            if (heatRows === 'Category') setSliceCategory(r);
                            if (heatCols === 'Quarter') setSliceQuarter(c);
                            else setSliceMonth(c);
                          }}
                          style={{
                            backgroundColor: v > 0 ? `rgba(112, 32, 68, ${Math.max(0.08, ratio * 0.85)})` : '#FFF7FB',
                            color: ratio > 0.45 ? '#FFF7FB' : '#702044',
                          }}
                          className="relative w-full rounded-xl py-2 px-1 text-[11px] font-medium transition-transform hover:scale-105"
                        >
                          {rankIdx >= 0 && (
                            <span className="mr-1 rounded-full bg-[#E86A9B] px-1.5 py-0.5 text-[8.5px] font-bold text-white">
                              #{rankIdx + 1}
                            </span>
                          )}
                          {v > 0 ? formatPrice(v) : '—'}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Export All to CSV Modal */}
      {exportModalOpen && (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center bg-[#4E122D]/45 backdrop-blur-sm p-4"
          onClick={() => setExportModalOpen(false)}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="w-full max-w-lg rounded-[28px] bg-white p-7 shadow-lift space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-xl font-semibold text-[#702044]">Export OLAP Data to CSV</h3>
              <button onClick={() => setExportModalOpen(false)} className="text-[#702044]/60 hover:text-[#702044]">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <select value={expYear} onChange={e => setExpYear(e.target.value)} className="h-10 rounded-xl border border-[#702044]/20 px-3 text-[#702044]">
                <option value="All">All Years ({yearRangeLabel})</option>
                {availableYears.map(y => (
                  <option key={y} value={String(y)}>{y}</option>
                ))}
              </select>
              <select value={expMonth} onChange={e => setExpMonth(e.target.value)} className="h-10 rounded-xl border border-[#702044]/20 px-3 text-[#702044]">
                <option value="All">All Months</option>
                {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map(m => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
              <input type="date" value={expDate} onChange={e => setExpDate(e.target.value)} className="h-10 rounded-xl border border-[#702044]/20 px-3 text-[#702044]" />
              <select value={expRegion} onChange={e => setExpRegion(e.target.value)} className="h-10 rounded-xl border border-[#702044]/20 px-3 text-[#702044]">
                <option value="All">All 17 PH Regions</option>
                {PH_17_REGIONS.map(r => (
                  <option key={r.id} value={r.region}>{r.name}</option>
                ))}
              </select>
              <select value={expCategory} onChange={e => setExpCategory(e.target.value)} className="col-span-2 h-10 rounded-xl border border-[#702044]/20 px-3 text-[#702044]">
                <option value="All">All Categories</option>
                {CATEGORIES.map(c => (
                  <option key={c.name} value={c.name}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => runFilteredCsvExport(true)}
                className="rounded-full border border-[#702044]/25 px-5 py-2.5 text-xs font-semibold text-[#702044] hover:bg-[#FBE4EE]/50"
              >
                Export All ({yearRangeLabel})
              </button>
              <button
                type="button"
                onClick={() => runFilteredCsvExport(false)}
                className="rounded-full bg-[#702044] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#4E122D]"
              >
                Export Filtered CSV
              </button>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
};
