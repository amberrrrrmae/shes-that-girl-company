import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeftRight,
  RotateCcw,
  Download,
  ArrowUp,
  ArrowDown,
  Database,
  Calendar,
  Layers,
  SlidersHorizontal,
} from 'lucide-react';
import {
  appendActivity,
  formatPHP,
  type AdminStoreState,
  type HouseFilter,
  type SalesFactRow,
} from '../../data/adminStore';

interface OlapTabProps {
  state: AdminStoreState;
  orgFilter: HouseFilter;
  actorEmail: string;
  onUpdateState: (next: AdminStoreState) => void;
}

type TimeLevel = 'year' | 'quarter' | 'monthLabel';
type ProductLevel = 'org' | 'category' | 'product';
type LocationLevel = 'region' | 'city';
type CustomerLevel = 'segment' | 'customer';
type AxisDim = 'time' | 'product' | 'location' | 'customer' | 'payment';
type MeasureKey = 'netRevenue' | 'grossSales' | 'profit' | 'orders' | 'units' | 'aov' | 'returnRate';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const MEASURES: { key: MeasureKey; label: string }[] = [
  { key: 'netRevenue', label: 'Net Sales' },
  { key: 'grossSales', label: 'Gross Sales' },
  { key: 'profit', label: 'Net Profit' },
  { key: 'orders', label: 'Transactions' },
  { key: 'units', label: 'Units Sold' },
  { key: 'aov', label: 'Avg Order Value' },
  { key: 'returnRate', label: 'Return Rate %' },
];

export const OlapTab: React.FC<OlapTabProps> = ({
  state,
  orgFilter,
  actorEmail,
  onUpdateState,
}) => {
  const [engineMode, setEngineMode] = useState<'ROLAP' | 'MOLAP' | 'HOLAP'>('ROLAP');
  const [rowAxis, setRowAxis] = useState<AxisDim>('product');
  const [colAxis, setColAxis] = useState<AxisDim>('time');
  const [measure, setMeasure] = useState<MeasureKey>('netRevenue');

  const [timeLevel, setTimeLevel] = useState<TimeLevel>('year');
  const [productLevel, setProductLevel] = useState<ProductLevel>('product');
  const [locationLevel, setLocationLevel] = useState<LocationLevel>('region');
  const [customerLevel, setCustomerLevel] = useState<CustomerLevel>('segment');

  const [sliceHouse, setSliceHouse] = useState<HouseFilter>('All Houses');
  const [diceYear, setDiceYear] = useState<'All' | '2024' | '2025' | '2026'>('All');
  const [diceMonth, setDiceMonth] = useState<'All' | number>('All');
  const [exactDate, setExactDate] = useState<string>('');
  const [diceRegion, setDiceRegion] = useState<string>('All');
  const [dicePayment, setDicePayment] = useState<string>('All');

  const [timeGrain, setTimeGrain] = useState<'Year' | 'Quarter' | 'Month'>('Year');
  const [heatGrain, setHeatGrain] = useState<'Quarter' | 'Month'>('Quarter');
  const [skuChartMode, setSkuChartMode] = useState<'Product' | 'Org'>('Product');

  // Interactive pointer-hover states for all 4 charts
  const [hoverSku, setHoverSku] = useState<{ name: string; val: number } | null>(null);
  const [hoverTimeIdx, setHoverTimeIdx] = useState<number | null>(null);
  const [hoverHouseBar, setHoverHouseBar] = useState<{ year: string; house: string; val: number } | null>(null);
  const [hoverHeatCell, setHoverHeatCell] = useState<{ sku: string; period: string; val: number } | null>(null);

  const effectiveHouse = sliceHouse !== 'All Houses' ? sliceHouse : orgFilter;
  const activeFilterCount =
    (sliceHouse !== 'All Houses' ? 1 : 0) +
    (diceYear !== 'All' ? 1 : 0) +
    (diceMonth !== 'All' ? 1 : 0) +
    (exactDate ? 1 : 0) +
    (diceRegion !== 'All' ? 1 : 0) +
    (dicePayment !== 'All' ? 1 : 0);

  const toggleSlicePreset = () => {
    if (activeFilterCount === 1) {
      setSliceHouse('All Houses');
      setDiceYear('All');
      setDiceMonth('All');
      setExactDate('');
      setDiceRegion('All');
      setDicePayment('All');
    } else {
      setSliceHouse('All Houses');
      setDiceYear('2026');
      setDiceMonth('All');
      setExactDate('');
      setDiceRegion('All');
      setDicePayment('All');
    }
  };

  const toggleDicePreset = () => {
    if (activeFilterCount >= 2) {
      setSliceHouse('All Houses');
      setDiceYear('All');
      setDiceMonth('All');
      setExactDate('');
      setDiceRegion('All');
      setDicePayment('All');
    } else {
      setDiceYear('2026');
      setDiceMonth('All');
      setExactDate('');
      setDiceRegion('Metro Manila');
      setDicePayment('GCash');
    }
  };

  const slicedFacts = useMemo(() => {
    return state.sales.filter((s) => {
      if (effectiveHouse !== 'All Houses' && s.org !== effectiveHouse) return false;
      if (exactDate) return s.date === exactDate;
      if (diceYear !== 'All' && String(s.year) !== diceYear) return false;
      if (diceMonth !== 'All' && s.month !== diceMonth) return false;
      if (diceRegion !== 'All' && s.region !== diceRegion) return false;
      if (dicePayment !== 'All' && s.paymentMethod !== dicePayment) return false;
      return true;
    });
  }, [state.sales, effectiveHouse, exactDate, diceYear, diceMonth, diceRegion, dicePayment]);

  const kpis = useMemo(() => {
    const net = slicedFacts.reduce((a, r) => a + r.netRevenue, 0);
    const gross = slicedFacts.reduce((a, r) => a + r.grossSales, 0);
    const disc = slicedFacts.reduce((a, r) => a + r.discount, 0);
    const units = slicedFacts.reduce((a, r) => a + r.qty, 0);
    const tx = new Set(slicedFacts.map((r) => r.orderNumber)).size;
    const aov = tx ? Math.round(net / tx) : 0;
    const discPct = gross ? ((disc / gross) * 100).toFixed(1) : '0.0';
    return { net, gross, disc, discPct, units, tx, aov };
  }, [slicedFacts]);

  const getDimValue = (row: SalesFactRow, axis: AxisDim): string => {
    if (axis === 'time') return String(row[timeLevel]);
    if (axis === 'product') return row[productLevel];
    if (axis === 'location') return row[locationLevel];
    if (axis === 'customer') return row[customerLevel];
    return row.paymentMethod;
  };

  const computeMeasure = (rows: SalesFactRow[], key: MeasureKey): number => {
    if (!rows.length) return 0;
    switch (key) {
      case 'netRevenue':
        return rows.reduce((a, r) => a + r.netRevenue, 0);
      case 'grossSales':
        return rows.reduce((a, r) => a + r.grossSales, 0);
      case 'profit':
        return rows.reduce((a, r) => a + r.profit, 0);
      case 'orders':
        return new Set(rows.map((r) => r.orderNumber)).size;
      case 'units':
        return rows.reduce((a, r) => a + r.qty, 0);
      case 'aov': {
        const ordCnt = new Set(rows.map((r) => r.orderNumber)).size;
        return ordCnt ? Math.round(rows.reduce((a, r) => a + r.netRevenue, 0) / ordCnt) : 0;
      }
      case 'returnRate':
        return (rows.filter((r) => r.returned).length / rows.length) * 100;
    }
  };

  const formatCell = (val: number, key: MeasureKey): string => {
    if (key === 'orders' || key === 'units') return Math.round(val).toLocaleString();
    if (key === 'returnRate') return `${val.toFixed(1)}%`;
    return formatPHP(val);
  };

  const cubeGrid = useMemo(() => {
    const rowKeys = Array.from(new Set(slicedFacts.map((r) => getDimValue(r, rowAxis)))).sort();
    const colKeys = Array.from(new Set(slicedFacts.map((r) => getDimValue(r, colAxis)))).sort();
    const grandTotal = computeMeasure(slicedFacts, measure);
    let maxCell = 0;

    const matrix = rowKeys.map((rk) => {
      const rowSlice = slicedFacts.filter((r) => getDimValue(r, rowAxis) === rk);
      const cells = colKeys.map((ck) => {
        const v = computeMeasure(rowSlice.filter((r) => getDimValue(r, colAxis) === ck), measure);
        if (v > maxCell) maxCell = v;
        return v;
      });
      const total = computeMeasure(rowSlice, measure);
      const share = grandTotal ? (total / grandTotal) * 100 : 0;
      return { rowKey: rk, cells, total, share };
    });

    const colTotals = colKeys.map((ck) =>
      computeMeasure(slicedFacts.filter((r) => getDimValue(r, colAxis) === ck), measure)
    );
    return { rowKeys, colKeys, matrix, colTotals, grandTotal, maxCell: maxCell || 1 };
  }, [slicedFacts, rowAxis, colAxis, measure, timeLevel, productLevel, locationLevel, customerLevel]);

  const handleDrillRow = (rowVal: string) => {
    if (rowAxis === 'product') {
      if (productLevel === 'org') {
        setSliceHouse(rowVal as HouseFilter);
        setProductLevel('category');
      } else if (productLevel === 'category') {
        setProductLevel('product');
      }
    } else if (rowAxis === 'time') {
      if (timeLevel === 'year') {
        setDiceYear(rowVal as typeof diceYear);
        setTimeLevel('quarter');
      } else if (timeLevel === 'quarter') {
        setTimeLevel('monthLabel');
      }
    } else if (rowAxis === 'location' && locationLevel === 'region') {
      setDiceRegion(rowVal);
      setLocationLevel('city');
    }
  };

  const resetCube = () => {
    setRowAxis('product');
    setColAxis('time');
    setMeasure('netRevenue');
    setTimeLevel('year');
    setProductLevel('product');
    setLocationLevel('region');
    setCustomerLevel('segment');
    setSliceHouse('All Houses');
    setDiceYear('All');
    setDiceMonth('All');
    setExactDate('');
    setDiceRegion('All');
    setDicePayment('All');
    onUpdateState(
      appendActivity(state, {
        actor: actorEmail,
        org: effectiveHouse === 'All Houses' ? "She's That Girl Co." : effectiveHouse,
        action: 'Reset OLAP Cube',
        detail: `${engineMode} cube reset to all 3 years`,
        category: 'OLAP',
      })
    );
  };

  const exportCsv = () => {
    const header = [rowAxis, ...cubeGrid.colKeys, 'Total', 'Share%'].join(',');
    const lines = cubeGrid.matrix.map((row) =>
      [`"${row.rowKey}"`, ...row.cells.map((c) => c.toFixed(2)), row.total.toFixed(2), `${row.share.toFixed(1)}%`].join(',')
    );
    const blob = new Blob([[header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `olap-cube-${measure}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const skuBars = useMemo(() => {
    const map = new Map<string, number>();
    slicedFacts.forEach((s) => {
      const k = skuChartMode === 'Product' ? s.product : s.org;
      map.set(k, (map.get(k) || 0) + s.netRevenue);
    });
    const list = [...map.entries()].map(([name, val]) => ({ name, val })).sort((a, b) => b.val - a.val).slice(0, 6);
    const max = Math.max(...list.map((i) => i.val), 1);
    return { list, max };
  }, [slicedFacts, skuChartMode]);

  const timeCurve = useMemo(() => {
    const keys =
      timeGrain === 'Year'
        ? ['2024', '2025', '2026']
        : timeGrain === 'Quarter'
        ? ['Q1', 'Q2', 'Q3', 'Q4']
        : MONTH_NAMES;

    const series = keys.map((k) => {
      const rows = slicedFacts.filter((s) =>
        timeGrain === 'Year' ? String(s.year) === k : timeGrain === 'Quarter' ? s.quarter === k : s.monthLabel === k
      );
      return {
        label: k,
        pop: rows.filter((r) => r.org === 'Poise on Paper').reduce((a, r) => a + r.netRevenue, 0),
        allure: rows.filter((r) => r.org === 'Allure').reduce((a, r) => a + r.netRevenue, 0),
        fitte: rows.filter((r) => r.org === 'Fitte').reduce((a, r) => a + r.netRevenue, 0),
      };
    });
    const max = Math.max(...series.flatMap((s) => [s.pop, s.allure, s.fitte]), 1000);
    const W = 500;
    const H = 175;
    const px = 22;
    const py = 14;
    const mkPath = (vals: number[]) =>
      vals
        .map((v, i) => {
          const x = px + (i / Math.max(1, vals.length - 1)) * (W - px * 2);
          const y = py + (H - py * 2) * (1 - v / max);
          return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
        })
        .join(' ');
    const mkDots = (vals: number[]) =>
      vals.map((v, i) => ({
        x: px + (i / Math.max(1, vals.length - 1)) * (W - px * 2),
        y: py + (H - py * 2) * (1 - v / max),
        v,
      }));
    return {
      series,
      max,
      W,
      H,
      py,
      popPath: mkPath(series.map((s) => s.pop)),
      allurePath: mkPath(series.map((s) => s.allure)),
      fittePath: mkPath(series.map((s) => s.fitte)),
      fitteDots: mkDots(series.map((s) => s.fitte)),
      allureDots: mkDots(series.map((s) => s.allure)),
      popDots: mkDots(series.map((s) => s.pop)),
    };
  }, [slicedFacts, timeGrain]);

  const showPop = effectiveHouse === 'All Houses' || effectiveHouse === 'Poise on Paper';
  const showAllure = effectiveHouse === 'All Houses' || effectiveHouse === 'Allure';
  const showFitte = effectiveHouse === 'All Houses' || effectiveHouse === 'Fitte';

  const houseCompare = useMemo(() => {
    const years: (2024 | 2025 | 2026)[] = [2024, 2025, 2026];
    const items = years.map((y) => {
      const rows = slicedFacts.filter((s) => s.year === y);
      return {
        year: String(y),
        pop: rows.filter((r) => r.org === 'Poise on Paper').reduce((a, r) => a + r.netRevenue, 0),
        allure: rows.filter((r) => r.org === 'Allure').reduce((a, r) => a + r.netRevenue, 0),
        fitte: rows.filter((r) => r.org === 'Fitte').reduce((a, r) => a + r.netRevenue, 0),
      };
    });
    const max = Math.max(
      ...items.flatMap((i) => [
        showPop ? i.pop : 0,
        showAllure ? i.allure : 0,
        showFitte ? i.fitte : 0,
      ]),
      1
    );
    return { items, max };
  }, [slicedFacts, showPop, showAllure, showFitte]);

  const heatmap = useMemo(() => {
    const periods =
      heatGrain === 'Quarter' ? ['Q1', 'Q2', 'Q3', 'Q4'] : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
    const skus = skuBars.list.slice(0, 4).map((s) => s.name);
    let max = 1;
    const rows = skus.map((sku) => {
      const vals = periods.map((p) => {
        const v = slicedFacts
          .filter(
            (s) =>
              (skuChartMode === 'Product' ? s.product === sku : s.org === sku) &&
              (heatGrain === 'Quarter' ? s.quarter === p : s.monthLabel === p)
          )
          .reduce((a, r) => a + r.netRevenue, 0);
        if (v > max) max = v;
        return v;
      });
      return { sku, vals };
    });
    return { periods, rows, max };
  }, [slicedFacts, heatGrain, skuBars.list, skuChartMode]);

  const regions = useMemo(() => ['All', ...Array.from(new Set(state.sales.map((s) => s.region)))], [state.sales]);

  return (
    <div className="space-y-4">
      {/* 1. Explorer Top Control Bar */}
      <div className="rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8] p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div>
              <span className="block text-[9px] font-semibold uppercase tracking-wider text-[#AF1718]">Rows</span>
              <select
                value={rowAxis}
                onChange={(e) => setRowAxis(e.target.value as AxisDim)}
                className="rounded-lg border border-[#AF1718]/20 bg-white px-2.5 py-1.5 text-xs font-medium"
              >
                <option value="product">Product · {productLevel}</option>
                <option value="time">Time · {timeLevel}</option>
                <option value="location">Location · {locationLevel}</option>
                <option value="customer">Customer · {customerLevel}</option>
                <option value="payment">Payment Method</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => {
                setRowAxis(colAxis);
                setColAxis(rowAxis);
              }}
              className="mt-3.5 inline-flex items-center gap-1 rounded-lg border border-[#AF1718]/20 bg-[#FFDCE8]/45 px-2.5 py-1.5 text-xs font-medium text-[#AF1718] hover:bg-[#FFDCE8] cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>Pivot</span>
            </button>

            <div>
              <span className="block text-[9px] font-semibold uppercase tracking-wider text-[#AF1718]">Columns</span>
              <select
                value={colAxis}
                onChange={(e) => setColAxis(e.target.value as AxisDim)}
                className="rounded-lg border border-[#AF1718]/20 bg-white px-2.5 py-1.5 text-xs font-medium"
              >
                <option value="time">Time · {timeLevel}</option>
                <option value="product">Product · {productLevel}</option>
                <option value="location">Location · {locationLevel}</option>
                <option value="customer">Customer · {customerLevel}</option>
                <option value="payment">Payment Method</option>
              </select>
            </div>

            <div>
              <span className="block text-[9px] font-semibold uppercase tracking-wider text-[#AF1718]">Measure</span>
              <select
                value={measure}
                onChange={(e) => setMeasure(e.target.value as MeasureKey)}
                className="rounded-lg border border-[#AF1718]/20 bg-white px-2.5 py-1.5 text-xs font-medium"
              >
                {MEASURES.map((m) => (
                  <option key={m.key} value={m.key}>{m.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={toggleSlicePreset}
              className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                activeFilterCount === 1
                  ? 'border-[#AF1718] bg-[#AF1718] text-white'
                  : 'border-[#AF1718]/20 bg-[#FFDCE8]/45 text-[#AF1718] hover:bg-[#FFDCE8]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Slice{activeFilterCount === 1 ? ' (1)' : ''}</span>
            </button>
            <button
              type="button"
              onClick={toggleDicePreset}
              className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                activeFilterCount >= 2
                  ? 'border-[#AF1718] bg-[#AF1718] text-white'
                  : 'border-[#AF1718]/20 bg-[#FFDCE8]/45 text-[#AF1718] hover:bg-[#FFDCE8]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Dice{activeFilterCount >= 2 ? ` (${activeFilterCount})` : ''}</span>
            </button>
            <button
              type="button"
              onClick={() =>
                setEngineMode((prev) =>
                  prev === 'ROLAP' ? 'MOLAP' : prev === 'MOLAP' ? 'HOLAP' : 'ROLAP'
                )
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" />
              <span>Database {engineMode}</span>
            </button>
            <button
              type="button"
              onClick={resetCube}
              className="inline-flex items-center gap-1 rounded-lg border border-[#AF1718]/20 px-3 py-1.5 text-xs font-medium text-[#2A1216] hover:bg-[#FFDCE8]/40 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Cube</span>
            </button>
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1 rounded-lg bg-[#AF1718] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#8E1213] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV</span>
            </button>
          </div>
        </div>

        {/* SLICE & DICE + Year / Month / Exact Date Filters */}
        <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-[#AF1718]/10 text-xs">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#AF1718]">Slice</span>
          {(['All Houses', 'Poise on Paper', 'Allure', 'Fitte'] as const).map((h) => (
            <button
              key={h}
              type="button"
              onClick={() => setSliceHouse(h)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                sliceHouse === h ? 'bg-[#AF1718] text-white' : 'bg-[#FFDCE8]/35 text-[#2A1216]'
              }`}
            >
              {h}
            </button>
          ))}

          <span className="ml-1 text-[10px] font-semibold uppercase tracking-wider text-[#AF1718]">Dice</span>
          <select
            value={diceYear}
            onChange={(e) => {
              setExactDate('');
              setDiceYear(e.target.value as typeof diceYear);
            }}
            className="rounded-md border border-[#AF1718]/20 bg-white px-2 py-1 text-xs"
          >
            <option value="All">Year: All (3Y)</option>
            <option value="2026">2026</option>
            <option value="2025">2025</option>
            <option value="2024">2024</option>
          </select>
          <select
            value={diceMonth}
            onChange={(e) => {
              setExactDate('');
              setDiceMonth(e.target.value === 'All' ? 'All' : Number(e.target.value));
            }}
            className="rounded-md border border-[#AF1718]/20 bg-white px-2 py-1 text-xs"
          >
            <option value="All">Month: All</option>
            {MONTH_NAMES.map((m, i) => (
              <option key={m} value={i + 1}>{m}</option>
            ))}
          </select>
          <div className="inline-flex items-center gap-1 rounded-md border border-[#AF1718]/20 bg-white px-2 py-1 text-xs">
            <Calendar className="w-3 h-3 text-[#AF1718]" />
            <input
              type="date"
              value={exactDate}
              min="2024-01-01"
              max="2026-12-31"
              onChange={(e) => setExactDate(e.target.value)}
              className="bg-transparent text-xs focus:outline-none"
            />
          </div>
          <select value={diceRegion} onChange={(e) => setDiceRegion(e.target.value)} className="rounded-md border border-[#AF1718]/20 bg-white px-2 py-1 text-xs">
            {regions.map((r) => (
              <option key={r} value={r}>{r === 'All' ? 'Region: All' : r}</option>
            ))}
          </select>
          <select value={dicePayment} onChange={(e) => setDicePayment(e.target.value)} className="rounded-md border border-[#AF1718]/20 bg-white px-2 py-1 text-xs">
            <option value="All">MOP: All</option>
            <option value="GCash">GCash</option>
            <option value="Credit Card">Credit Card</option>
            <option value="Bank Transfer">Bank Transfer</option>
            <option value="Cash on Delivery">COD</option>
          </select>
        </div>

        {/* Hierarchy Breadcrumbs (Roll-Up & Drill-Down) */}
        <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-[#AF1718]/10 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-semibold uppercase text-[#6E5A5E]">Time</span>
            <span className="rounded-md bg-[#FFDCE8]/65 px-2 py-0.5 font-medium text-[#AF1718]">{timeLevel}</span>
            {timeLevel !== 'year' && (
              <button
                type="button"
                onClick={() => setTimeLevel(timeLevel === 'monthLabel' ? 'quarter' : 'year')}
                className="inline-flex items-center gap-0.5 rounded border border-[#AF1718]/20 bg-white px-2 py-0.5 text-[11px] text-[#AF1718] hover:bg-[#FFDCE8]/50 cursor-pointer"
              >
                <ArrowUp className="w-3 h-3" /> Roll-up
              </button>
            )}
            {timeLevel !== 'monthLabel' && (
              <button
                type="button"
                onClick={() => setTimeLevel(timeLevel === 'year' ? 'quarter' : 'monthLabel')}
                className="inline-flex items-center gap-0.5 rounded border border-[#AF1718]/20 bg-white px-2 py-0.5 text-[11px] text-[#AF1718] hover:bg-[#FFDCE8]/50 cursor-pointer"
              >
                <ArrowDown className="w-3 h-3" /> Drill-down
              </button>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-semibold uppercase text-[#6E5A5E]">Product</span>
            <span className="rounded-md bg-[#FFDCE8]/65 px-2 py-0.5 font-medium text-[#AF1718]">{productLevel}</span>
            {productLevel !== 'org' && (
              <button
                type="button"
                onClick={() => setProductLevel(productLevel === 'product' ? 'category' : 'org')}
                className="inline-flex items-center gap-0.5 rounded border border-[#AF1718]/20 bg-white px-2 py-0.5 text-[11px] text-[#AF1718] hover:bg-[#FFDCE8]/50 cursor-pointer"
              >
                <ArrowUp className="w-3 h-3" /> Roll-up
              </button>
            )}
            {productLevel !== 'product' && (
              <button
                type="button"
                onClick={() => setProductLevel(productLevel === 'org' ? 'category' : 'product')}
                className="inline-flex items-center gap-0.5 rounded border border-[#AF1718]/20 bg-white px-2 py-0.5 text-[11px] text-[#AF1718] hover:bg-[#FFDCE8]/50 cursor-pointer"
              >
                <ArrowDown className="w-3 h-3" /> Drill-down
              </button>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-semibold uppercase text-[#6E5A5E]">Location</span>
            <span className="rounded-md bg-[#FFDCE8]/65 px-2 py-0.5 font-medium text-[#AF1718]">{locationLevel}</span>
            {locationLevel !== 'region' && (
              <button
                type="button"
                onClick={() => setLocationLevel('region')}
                className="inline-flex items-center gap-0.5 rounded border border-[#AF1718]/20 bg-white px-2 py-0.5 text-[11px] text-[#AF1718] hover:bg-[#FFDCE8]/50 cursor-pointer"
              >
                <ArrowUp className="w-3 h-3" /> Roll-up
              </button>
            )}
            {locationLevel !== 'city' && (
              <button
                type="button"
                onClick={() => setLocationLevel('city')}
                className="inline-flex items-center gap-0.5 rounded border border-[#AF1718]/20 bg-white px-2 py-0.5 text-[11px] text-[#AF1718] hover:bg-[#FFDCE8]/50 cursor-pointer"
              >
                <ArrowDown className="w-3 h-3" /> Drill-down
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 2. Five Flat KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { label: 'Net sales', val: formatPHP(kpis.net), sub: 'after discounts' },
          { label: 'Gross sales', val: formatPHP(kpis.gross), sub: 'before discounts' },
          { label: 'Discounts', val: formatPHP(kpis.disc), sub: `${kpis.discPct}% of gross` },
          { label: 'Units sold', val: kpis.units.toLocaleString(), sub: 'items dispatched' },
          { label: 'Transactions', val: kpis.tx.toLocaleString(), sub: `avg ${formatPHP(kpis.aov)}` },
        ].map((k) => (
          <div key={k.label} className="rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8] p-4">
            <div className="text-xs text-[#6E5A5E]">{k.label}</div>
            <div className="mt-1 font-heading text-2xl font-bold tracking-tight tabular-nums text-[#2A1216]">{k.val}</div>
            <div className="mt-0.5 text-[11px] text-[#8E7E81]">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* 3. Pivot Matrix */}
      <div className="rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8] p-4 overflow-x-auto">
        <div className="mb-2">
          <div className="font-heading text-sm font-bold text-[#2A1216]">Pivot matrix</div>
          <div className="text-[11px] text-[#6E5A5E]">
            {rowAxis.toUpperCase()} × {colAxis.toUpperCase()} · Click any row to drill down
          </div>
        </div>

        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[#AF1718]/15 text-[10px] font-semibold uppercase tracking-wider text-[#AF1718]">
              <th className="py-2 pr-4">{rowAxis} \ {colAxis}</th>
              {cubeGrid.colKeys.map((ck) => (
                <th key={ck} className="py-2 px-3 text-right">{ck}</th>
              ))}
              <th className="py-2 px-3 text-right text-[#2A1216]">Total</th>
              <th className="py-2 pl-3 text-right text-[#2A1216]">Share</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F2ECEA]">
            {cubeGrid.matrix.map((row) => (
              <tr
                key={row.rowKey}
                onClick={() => handleDrillRow(row.rowKey)}
                className="hover:bg-[#FFDCE8]/25 cursor-pointer"
              >
                <td className="py-2 pr-4 font-medium text-[#2A1216] whitespace-nowrap">{row.rowKey}</td>
                {row.cells.map((val, i) => {
                  const intensity = Math.min(0.28, (val / cubeGrid.maxCell) * 0.28);
                  return (
                    <td
                      key={i}
                      style={{ backgroundColor: val > 0 ? `rgba(175, 23, 24, ${intensity.toFixed(2)})` : undefined }}
                      className="py-2 px-3 text-right tabular-nums text-[#2A1216]"
                    >
                      {val > 0 ? formatCell(val, measure) : '—'}
                    </td>
                  );
                })}
                <td className="py-2 px-3 text-right font-semibold tabular-nums text-[#AF1718]">
                  {formatCell(row.total, measure)}
                </td>
                <td className="py-2 pl-3 text-right tabular-nums text-[#6E5A5E]">
                  {row.share.toFixed(1)}%
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-[#AF1718]/20 bg-[#FFDCE8]/30 font-semibold">
              <td className="py-2.5 pr-4">Grand total</td>
              {cubeGrid.colTotals.map((t, i) => (
                <td key={i} className="py-2.5 px-3 text-right tabular-nums">{formatCell(t, measure)}</td>
              ))}
              <td className="py-2.5 px-3 text-right tabular-nums text-[#AF1718]">
                {formatCell(cubeGrid.grandTotal, measure)}
              </td>
              <td className="py-2.5 pl-3 text-right tabular-nums">100%</td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* 4. 2x2 Interactive Visual Analytics Grid with Live Pointer Tooltips */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Card A: Net sales by SKU */}
        <div className="relative rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-heading text-sm font-bold text-[#2A1216]">
                Net sales by {skuChartMode.toLowerCase()}
              </div>
              <div className="text-[11px] text-[#6E5A5E]">
                {hoverSku ? `${hoverSku.name}: ${formatPHP(hoverSku.val)}` : 'Hover bar for exact sales'}
              </div>
            </div>
            <div className="inline-flex rounded-md border border-[#AF1718]/20 bg-[#FFDCE8]/40 p-0.5 text-[11px]">
              {(['Product', 'Org'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setSkuChartMode(m)}
                  className={`rounded px-2 py-0.5 cursor-pointer ${skuChartMode === m ? 'bg-[#AF1718] text-white font-semibold' : 'text-[#2A1216]/75'}`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-2.5 pt-1">
            {skuBars.list.map((b) => (
              <div
                key={b.name}
                onMouseEnter={() => setHoverSku(b)}
                onMouseLeave={() => setHoverSku(null)}
                className="space-y-1 cursor-pointer group"
              >
                <div className="flex justify-between text-xs">
                  <span className="truncate pr-2 text-[#2A1216] font-medium group-hover:text-[#AF1718]">
                    {b.name}
                  </span>
                  <span className="tabular-nums text-[#6E5A5E] group-hover:font-semibold group-hover:text-[#AF1718]">
                    {formatPHP(b.val)}
                  </span>
                </div>
                <div className="h-3 w-full rounded-sm bg-[#F4EFEF] overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.max(4, Math.round((b.val / skuBars.max) * 100))}%` }}
                    transition={{ duration: 0.45 }}
                    className="h-full rounded-sm bg-[#AF1718] group-hover:bg-[#8E1213] transition-colors"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Card B: Net sales over time (Interactive Hover Tooltip) */}
        <div className="relative rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8] p-4 space-y-2">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-heading text-sm font-bold text-[#2A1216]">Net sales over time</div>
              <div className="text-[11px] text-[#6E5A5E]">Move pointer over chart to inspect values</div>
            </div>
            <div className="inline-flex rounded-md border border-[#AF1718]/20 bg-[#FFDCE8]/40 p-0.5 text-[11px]">
              {(['Year', 'Quarter', 'Month'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setTimeGrain(g)}
                  className={`rounded px-2 py-0.5 cursor-pointer ${timeGrain === g ? 'bg-[#AF1718] text-white font-semibold' : 'text-[#2A1216]/75'}`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          <div className="relative">
            {hoverTimeIdx !== null && timeCurve.series[hoverTimeIdx] && (
              <div
                className="pointer-events-none absolute top-0 z-20 rounded-xl border border-[#AF1718]/25 bg-[#2A1216] px-3 py-2 text-[11px] text-[#FFF6F2] shadow-lg"
                style={{
                  left: `${Math.min(64, Math.max(4, (hoverTimeIdx / Math.max(1, timeCurve.series.length - 1)) * 78))}%`,
                }}
              >
                <div className="font-semibold text-[#FFDCE8]">{timeCurve.series[hoverTimeIdx].label}</div>
                {showFitte && <div>Fitte: {formatPHP(timeCurve.series[hoverTimeIdx].fitte)}</div>}
                {showAllure && <div>Allure: {formatPHP(timeCurve.series[hoverTimeIdx].allure)}</div>}
                {showPop && <div>Poise: {formatPHP(timeCurve.series[hoverTimeIdx].pop)}</div>}
              </div>
            )}

            <svg viewBox={`0 0 ${timeCurve.W} ${timeCurve.H + 22}`} className="w-full h-48">
              {showFitte && <path d={timeCurve.fittePath} fill="none" stroke="#AF1718" strokeWidth="2.2" />}
              {showAllure && <path d={timeCurve.allurePath} fill="none" stroke="#E07A96" strokeWidth="2" />}
              {showPop && <path d={timeCurve.popPath} fill="none" stroke="#4A89B8" strokeWidth="2" />}
              {hoverTimeIdx !== null && timeCurve.fitteDots[hoverTimeIdx] && (
                <line
                  x1={timeCurve.fitteDots[hoverTimeIdx].x}
                  x2={timeCurve.fitteDots[hoverTimeIdx].x}
                  y1={timeCurve.py}
                  y2={timeCurve.H - timeCurve.py}
                  stroke="#AF1718"
                  strokeOpacity="0.35"
                  strokeDasharray="2 2"
                />
              )}
              {timeCurve.fitteDots.map((d, i) => (
                <g
                  key={i}
                  onMouseEnter={() => setHoverTimeIdx(i)}
                  onMouseLeave={() => setHoverTimeIdx(null)}
                  className="cursor-pointer"
                >
                  <rect x={d.x - 18} y={0} width={36} height={timeCurve.H} fill="transparent" />
                  {showFitte && <circle cx={d.x} cy={d.y} r={hoverTimeIdx === i ? 5 : 3} fill={hoverTimeIdx === i ? '#AF1718' : '#FFF'} stroke="#AF1718" strokeWidth="1.8" />}
                  {showAllure && <circle cx={timeCurve.allureDots[i].x} cy={timeCurve.allureDots[i].y} r={hoverTimeIdx === i ? 4.5 : 2.5} fill="#E07A96" />}
                  {showPop && <circle cx={timeCurve.popDots[i].x} cy={timeCurve.popDots[i].y} r={hoverTimeIdx === i ? 4.5 : 2.5} fill="#4A89B8" />}
                  <text
                    x={d.x}
                    y={timeCurve.H + 14}
                    textAnchor="middle"
                    fontSize="9.5"
                    fill={hoverTimeIdx === i ? '#AF1718' : '#6E5A5E'}
                    fontWeight={hoverTimeIdx === i ? 700 : 400}
                  >
                    {timeCurve.series[i].label}
                  </text>
                </g>
              ))}
            </svg>
          </div>

          <div className="flex items-center justify-center gap-5 text-[11px] text-[#55474A]">
            {showFitte && <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#AF1718]" /> Fitte</span>}
            {showAllure && <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#E07A96]" /> Allure</span>}
            {showPop && <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#4A89B8]" /> Poise on Paper</span>}
          </div>
        </div>

        {/* Card C: House Comparison Grouped Vertical Bars with Live Tooltip */}
        <div className="relative rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-heading text-sm font-bold text-[#2A1216]">
                {effectiveHouse === 'All Houses' ? 'Poise vs Allure vs Fitte' : `${effectiveHouse} Yearly Sales`}
              </div>
              <div className="text-[11px] text-[#6E5A5E]">
                {hoverHouseBar
                  ? `${hoverHouseBar.house} (${hoverHouseBar.year}): ${formatPHP(hoverHouseBar.val)}`
                  : 'Hover bar to inspect house yearly total'}
              </div>
            </div>
            <div className="flex items-center gap-3 text-[10px] text-[#2A1216]/75">
              {showPop && <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#4A89B8]" /> Poise</span>}
              {showAllure && <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#E07A96]" /> Allure</span>}
              {showFitte && <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#AF1718]" /> Fitte</span>}
            </div>
          </div>
          <div className="grid grid-cols-3 gap-6 items-end h-44 pt-4 px-4">
            {houseCompare.items.map((y, idx) => (
              <div key={y.year} className="flex flex-col items-center h-full justify-end">
                <div className="flex items-end gap-2 h-36">
                  {showPop && (
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${Math.max(12, Math.round((y.pop / houseCompare.max) * 100))}%` }}
                      transition={{ duration: 0.45, delay: idx * 0.06 }}
                      whileHover={{ scaleY: 1.05 }}
                      onMouseEnter={() => setHoverHouseBar({ year: y.year, house: 'Poise on Paper', val: y.pop })}
                      onMouseLeave={() => setHoverHouseBar(null)}
                      className="w-6 rounded-t-md bg-[#4A89B8] cursor-pointer origin-bottom"
                    />
                  )}
                  {showAllure && (
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${Math.max(12, Math.round((y.allure / houseCompare.max) * 100))}%` }}
                      transition={{ duration: 0.45, delay: idx * 0.06 + 0.05 }}
                      whileHover={{ scaleY: 1.05 }}
                      onMouseEnter={() => setHoverHouseBar({ year: y.year, house: 'Allure', val: y.allure })}
                      onMouseLeave={() => setHoverHouseBar(null)}
                      className="w-6 rounded-t-md bg-[#E07A96] cursor-pointer origin-bottom"
                    />
                  )}
                  {showFitte && (
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${Math.max(12, Math.round((y.fitte / houseCompare.max) * 100))}%` }}
                      transition={{ duration: 0.45, delay: idx * 0.06 + 0.1 }}
                      whileHover={{ scaleY: 1.05 }}
                      onMouseEnter={() => setHoverHouseBar({ year: y.year, house: 'Fitte', val: y.fitte })}
                      onMouseLeave={() => setHoverHouseBar(null)}
                      className="w-6 rounded-t-md bg-[#AF1718] cursor-pointer origin-bottom"
                    />
                  )}
                </div>
                <span className="mt-2 text-xs font-medium text-[#2A1216]/75">{y.year}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Card D: Cube Heatmap — Zero Scroll + Live Cell Tooltip */}
        <div className="rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-heading text-sm font-bold text-[#2A1216]">
                Cube heatmap · {skuChartMode} × {heatGrain}
              </div>
              <div className="text-[11px] text-[#6E5A5E]">
                {hoverHeatCell
                  ? `${hoverHeatCell.sku} (${hoverHeatCell.period}): ${formatPHP(hoverHeatCell.val)}`
                  : 'Hover cell for exact revenue'}
              </div>
            </div>
            <div className="inline-flex rounded-md border border-[#AF1718]/20 bg-[#FFDCE8]/40 p-0.5 text-[11px]">
              {(['Quarter', 'Month'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setHeatGrain(g)}
                  className={`rounded px-2 py-0.5 cursor-pointer ${heatGrain === g ? 'bg-[#AF1718] text-white font-semibold' : 'text-[#2A1216]/75'}`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          <div className="w-full">
            <table className="w-full table-fixed text-[11px] border-separate border-spacing-1">
              <thead>
                <tr className="text-[10px] text-[#6E5A5E]">
                  <th className="w-[34%] text-left font-medium py-1">{skuChartMode}</th>
                  {heatmap.periods.map((p) => (
                    <th key={p} className="text-center font-medium py-1">{p}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {heatmap.rows.map((r) => (
                  <tr key={r.sku}>
                    <td className="pr-1.5 font-medium text-[#2A1216] truncate" title={r.sku}>{r.sku}</td>
                    {r.vals.map((v, i) => {
                      const ratio = v / heatmap.max;
                      const dark = ratio > 0.55;
                      return (
                        <td
                          key={i}
                          onMouseEnter={() => setHoverHeatCell({ sku: r.sku, period: heatmap.periods[i], val: v })}
                          onMouseLeave={() => setHoverHeatCell(null)}
                          style={{ backgroundColor: `rgba(175, 23, 24, ${(0.08 + ratio * 0.82).toFixed(2)})` }}
                          className={`rounded-md py-2 px-1 text-center tabular-nums font-semibold cursor-pointer transition-transform hover:scale-105 ${dark ? 'text-white' : 'text-[#2A1216]'}`}
                        >
                          {v > 0 ? `₱${(v / 1000).toFixed(1)}K` : '—'}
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
    </div>
  );
};
