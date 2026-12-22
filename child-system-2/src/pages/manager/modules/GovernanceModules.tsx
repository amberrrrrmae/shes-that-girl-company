import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Download,
  RefreshCw,
  Shield,
  Search,
  AlertTriangle,
  FileSpreadsheet,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { FactSales, Product, Order, ReturnDamage, SecurityLog, LoginAttempt } from '../../../types';
import { PH_17_REGIONS } from '../../../data/allureData';
import { formatPrice, formatDateTime, getAvailableYears, formatYearRange } from '../../../lib/formatters';
import { downloadCSV, ALLURE_PALETTE } from './csvHelpers';

interface ReportsProps {
  facts: FactSales[];
  products: Product[];
  orders: Order[];
  returnDamages: ReturnDamage[];
  recordAuditEvent: (event: string, detail: string, severity?: 'low' | 'medium' | 'high') => void;
}

export const ReportsModule: React.FC<ReportsProps> = ({
  facts,
  products,
  orders,
  returnDamages,
  recordAuditEvent,
}) => {
  const [yearFilter, setYearFilter] = useState('All');
  const [monthFilter, setMonthFilter] = useState('All');
  const [exactDate, setExactDate] = useState('');
  const [regionFilter, setRegionFilter] = useState('All');

  const [dmgYear, setDmgYear] = useState('All');
  const [dmgMonth, setDmgMonth] = useState('All');

  const availableYears = useMemo(
    () => getAvailableYears([...facts.map(f => f.year), ...orders.map(o => o.placed_at)]),
    [facts, orders]
  );
  const damageYears = useMemo(
    () => getAvailableYears(returnDamages.map(d => d.logged_at)),
    [returnDamages]
  );
  const yearRangeLabel = useMemo(() => formatYearRange(availableYears), [availableYears]);
  const damageRangeLabel = useMemo(() => formatYearRange(damageYears), [damageYears]);

  const filteredFacts = useMemo(() => {
    return facts.filter(f => {
      if (yearFilter !== 'All' && String(f.year) !== yearFilter) return false;
      if (monthFilter !== 'All' && f.month !== monthFilter) return false;
      if (exactDate && f.order_date !== exactDate) return false;
      if (regionFilter !== 'All' && !f.region.toLowerCase().includes(regionFilter.split(' ')[0].toLowerCase()) && f.region !== regionFilter)
        return false;
      return true;
    });
  }, [facts, yearFilter, monthFilter, exactDate, regionFilter]);

  const kpis = useMemo(() => {
    const gross = filteredFacts.reduce((a, f) => a + f.sales_amount, 0);
    const net = filteredFacts.reduce((a, f) => a + Math.max(0, f.sales_amount - f.discount_amount), 0);
    const units = filteredFacts.reduce((a, f) => a + f.quantity_sold, 0);
    const orderSet = new Set(filteredFacts.map(f => f.order_number));
    const avg = orderSet.size > 0 ? Math.round(net / orderSet.size) : 0;
    return { gross, net, units, avg };
  }, [filteredFacts]);

  // 1. Weekly Sales Performance (Column Chart)
  const weeklyData = useMemo(() => {
    const buckets = [
      { week: 'Week 1', sales: 0, orders: 0 },
      { week: 'Week 2', sales: 0, orders: 0 },
      { week: 'Week 3', sales: 0, orders: 0 },
      { week: 'Week 4', sales: 0, orders: 0 },
    ];
    filteredFacts.forEach((f, i) => {
      const dayNum = Number((f.order_date || '').split('-')[2] || ((i % 28) + 1));
      const idx = Math.min(3, Math.floor((Math.max(1, dayNum) - 1) / 7));
      buckets[idx].sales += Math.max(0, f.sales_amount - f.discount_amount);
      buckets[idx].orders += 1;
    });
    return buckets;
  }, [filteredFacts]);

  // 2. Monthly Sales Line Chart
  const monthlyData = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return months.map(m => {
      const sub = filteredFacts.filter(f => f.month === m);
      return {
        month: m,
        revenue: sub.reduce((a, f) => a + Math.max(0, f.sales_amount - f.discount_amount), 0),
      };
    });
  }, [filteredFacts]);

  // 3. Sales by Location (Donut across 17 PH Regions)
  const locationDonut = useMemo(() => {
    const map: Record<string, number> = {};
    filteredFacts.forEach(f => {
      map[f.region] = (map[f.region] || 0) + Math.max(0, f.sales_amount - f.discount_amount);
    });
    return Object.entries(map)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [filteredFacts]);

  // 4. Units Sold by Category & Payment (Grouped Column)
  const catPaymentData = useMemo(() => {
    const cats = Array.from(new Set(filteredFacts.map(f => f.category)));
    return cats.map(cat => {
      const sub = filteredFacts.filter(f => f.category === cat);
      const sumPay = (match: (pm: string) => boolean) =>
        sub.filter(f => match(f.payment_method.toLowerCase())).reduce((a, f) => a + f.quantity_sold, 0);
      return {
        category: cat.split(' ')[0],
        GCash: sumPay(p => p.includes('gcash') || p.includes('maya')),
        'Card / Bank': sumPay(p => p.includes('card') || p.includes('bank')),
        'Cash on Delivery': sumPay(p => p.includes('cash') || p.includes('cod')),
      };
    });
  }, [filteredFacts]);

  // Top Customers List
  const topCustomers = useMemo(() => {
    const map: Record<string, { email: string; spend: number; orders: Set<string> }> = {};
    filteredFacts.forEach(f => {
      if (!map[f.customer_email]) map[f.customer_email] = { email: f.customer_email, spend: 0, orders: new Set() };
      map[f.customer_email].spend += Math.max(0, f.sales_amount - f.discount_amount);
      map[f.customer_email].orders.add(f.order_number);
    });
    return Object.values(map)
      .map(c => ({ email: c.email, spend: c.spend, orderCount: c.orders.size }))
      .sort((a, b) => b.spend - a.spend)
      .slice(0, 8);
  }, [filteredFacts]);

  // Reported Damages (2024–2026)
  const damagesFiltered = useMemo(() => {
    const allDmg = returnDamages.filter(r => r.type === 'damage');
    return allDmg.filter(d => {
      const dt = new Date(d.logged_at);
      const yr = String(dt.getFullYear());
      const mo = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][dt.getMonth()];
      if (dmgYear !== 'All' && yr !== dmgYear) return false;
      if (dmgMonth !== 'All' && mo !== dmgMonth) return false;
      return true;
    });
  }, [returnDamages, dmgYear, dmgMonth]);

  const resetFilters = () => {
    setYearFilter('All');
    setMonthFilter('All');
    setExactDate('');
    setRegionFilter('All');
  };

  const exportSalesSummary = () => {
    downloadCSV(
      'allure-sales-summary.csv',
      ['Order #', 'Date', 'Category', 'Product', 'Region', 'Payment', 'Units', 'Gross', 'Net', 'Profit'],
      filteredFacts.map(f => [
        f.order_number,
        f.order_date,
        f.category,
        f.product_name,
        f.region,
        f.payment_method,
        f.quantity_sold,
        f.sales_amount,
        Math.max(0, f.sales_amount - f.discount_amount),
        f.profit,
      ])
    );
    recordAuditEvent('Report Exported', 'Downloaded Sales Summary CSV');
  };

  const exportInventoryCsv = () => {
    downloadCSV(
      'allure-inventory-status.csv',
      ['SKU', 'Name', 'Category', 'Stock', 'Sold', 'Reorder Level', 'Price', 'Cost'],
      products.map(p => [p.sku, p.name, p.category, p.stock, p.sold, p.reorder_level, p.price, p.cost])
    );
    recordAuditEvent('Report Exported', 'Downloaded Inventory Status CSV');
  };

  const exportCustomersCsv = () => {
    downloadCSV(
      'allure-customers-report.csv',
      ['Customer', 'Orders', 'Net Spend'],
      topCustomers.map(c => [c.email, c.orderCount, c.spend])
    );
    recordAuditEvent('Report Exported', 'Downloaded Customer List CSV');
  };

  const exportAllCsv = () => {
    exportSalesSummary();
    exportInventoryCsv();
    exportCustomersCsv();
    recordAuditEvent('Report Exported', 'Downloaded All Reports (Sales, Inventory, Customers)');
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      {/* Filter Bar */}
      <div className="rounded-[28px] bg-white p-5 border border-[#702044]/10 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="label-caps text-[#E86A9B]">Dataset ({yearRangeLabel})</span>
            <h2 className="font-heading text-2xl font-semibold text-[#702044]">Executive Reports &amp; Exports</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={exportSalesSummary} className="inline-flex items-center gap-1 rounded-full border border-[#702044]/20 px-3.5 py-2 text-[11px] font-semibold text-[#702044] hover:bg-[#FBE4EE]/50">
              <FileSpreadsheet className="h-3.5 w-3.5" /> Sales Summary CSV
            </button>
            <button onClick={exportInventoryCsv} className="inline-flex items-center gap-1 rounded-full border border-[#702044]/20 px-3.5 py-2 text-[11px] font-semibold text-[#702044] hover:bg-[#FBE4EE]/50">
              <FileSpreadsheet className="h-3.5 w-3.5" /> Inventory Status CSV
            </button>
            <button onClick={exportCustomersCsv} className="inline-flex items-center gap-1 rounded-full border border-[#702044]/20 px-3.5 py-2 text-[11px] font-semibold text-[#702044] hover:bg-[#FBE4EE]/50">
              <FileSpreadsheet className="h-3.5 w-3.5" /> Customer List CSV
            </button>
            <button onClick={exportAllCsv} className="inline-flex items-center gap-1 rounded-full bg-[#702044] px-4 py-2 text-[11px] font-semibold text-white hover:bg-[#4E122D]">
              <Download className="h-3.5 w-3.5" /> Export All
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs pt-2 border-t border-[#702044]/10">
          <select value={yearFilter} onChange={e => setYearFilter(e.target.value)} className="h-9 rounded-xl border border-[#702044]/15 px-3 text-[#702044]">
            <option value="All">All Years ({yearRangeLabel})</option>
            {availableYears.map(y => (
              <option key={y} value={String(y)}>{y}</option>
            ))}
          </select>
          <select value={monthFilter} onChange={e => setMonthFilter(e.target.value)} className="h-9 rounded-xl border border-[#702044]/15 px-3 text-[#702044]">
            <option value="All">All Months</option>
            {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map(m => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
          <input type="date" value={exactDate} onChange={e => setExactDate(e.target.value)} className="h-9 rounded-xl border border-[#702044]/15 px-3 text-[#702044]" />
          <select value={regionFilter} onChange={e => setRegionFilter(e.target.value)} className="h-9 rounded-xl border border-[#702044]/15 px-3 text-[#702044]">
            <option value="All">All 17 Philippine Regions</option>
            {PH_17_REGIONS.map(r => (
              <option key={r.id} value={r.region}>{r.name}</option>
            ))}
          </select>
          <button onClick={resetFilters} className="inline-flex items-center justify-center gap-1 rounded-full border border-[#E86A9B]/35 px-4 text-xs font-semibold text-[#E86A9B] hover:bg-[#FBE4EE]/40">
            <RefreshCw className="h-3.5 w-3.5" /> Reset Filter
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Gross Sales', value: formatPrice(kpis.gross) },
          { label: 'Net Revenue', value: formatPrice(kpis.net) },
          { label: 'Average Order', value: formatPrice(kpis.avg) },
          { label: 'Units Sold', value: kpis.units.toLocaleString('en-PH') },
        ].map(k => (
          <div key={k.label} className="rounded-[24px] bg-white p-5 border border-[#702044]/10 shadow-sm">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#702044]/55">{k.label}</p>
            <p className="mt-1.5 font-heading text-2xl font-bold text-[#702044]">{k.value}</p>
          </div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-[28px] bg-white p-6 border border-[#702044]/10 shadow-sm">
          <h3 className="font-heading text-lg font-semibold text-[#702044] mb-3">Weekly Sales Performance</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#702044" strokeOpacity={0.08} />
                <XAxis dataKey="week" stroke="#702044" fontSize={11} />
                <YAxis stroke="#702044" fontSize={11} tickFormatter={v => `₱${Math.round(v / 1000)}k`} />
                <Tooltip formatter={(v: any) => formatPrice(Number(v))} />
                <Bar dataKey="sales" fill="#702044" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-[28px] bg-white p-6 border border-[#702044]/10 shadow-sm">
          <h3 className="font-heading text-lg font-semibold text-[#702044] mb-3">Monthly Sales</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#702044" strokeOpacity={0.08} />
                <XAxis dataKey="month" stroke="#702044" fontSize={11} />
                <YAxis stroke="#702044" fontSize={11} tickFormatter={v => `₱${Math.round(v / 1000)}k`} />
                <Tooltip formatter={(v: any) => formatPrice(Number(v))} />
                <Line type="monotone" dataKey="revenue" stroke="#E86A9B" strokeWidth={2.5} dot={{ fill: '#702044', r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-[28px] bg-white p-6 border border-[#702044]/10 shadow-sm">
          <h3 className="font-heading text-lg font-semibold text-[#702044] mb-3">Sales by Location (Philippine Regions)</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={locationDonut} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85} paddingAngle={2}>
                  {locationDonut.map((_, i) => (
                    <Cell key={i} fill={ALLURE_PALETTE[i % ALLURE_PALETTE.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: any) => formatPrice(Number(v))} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-[28px] bg-white p-6 border border-[#702044]/10 shadow-sm">
          <h3 className="font-heading text-lg font-semibold text-[#702044] mb-3">Units Sold by Category &amp; Payment</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={catPaymentData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#702044" strokeOpacity={0.08} />
                <XAxis dataKey="category" stroke="#702044" fontSize={11} />
                <YAxis stroke="#702044" fontSize={11} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="GCash" fill="#702044" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Card / Bank" fill="#E86A9B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Cash on Delivery" fill="#C597BB" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Top Customers + Reported Damages */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-[28px] bg-white p-6 border border-[#702044]/10 shadow-sm">
          <h3 className="font-heading text-lg font-semibold text-[#702044] mb-3">Top Customers (Ranked)</h3>
          <div className="divide-y divide-[#702044]/10 text-xs">
            {topCustomers.map((c, idx) => (
              <div key={c.email} className="py-2.5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="font-heading font-bold text-[#E86A9B] w-5">#{idx + 1}</span>
                  <div>
                    <p className="font-semibold text-[#702044]">{c.email}</p>
                    <p className="text-[11px] text-[#702044]/55">{c.orderCount} orders</p>
                  </div>
                </div>
                <span className="font-heading font-bold text-[#702044]">{formatPrice(c.spend)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[28px] bg-white p-6 border border-[#702044]/10 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-heading text-lg font-semibold text-[#702044]">Reported Damages ({damageRangeLabel})</h3>
            <div className="flex gap-2 text-xs">
              <select value={dmgYear} onChange={e => setDmgYear(e.target.value)} className="h-8 rounded-full border border-[#702044]/20 px-2.5">
                <option value="All">All Years ({damageRangeLabel})</option>
                {damageYears.map(y => (
                  <option key={y} value={String(y)}>{y}</option>
                ))}
              </select>
              <select value={dmgMonth} onChange={e => setDmgMonth(e.target.value)} className="h-8 rounded-full border border-[#702044]/20 px-2.5">
                <option value="All">All Months</option>
                {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map(m => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
              <button
                onClick={() =>
                  downloadCSV(
                    `allure-damages-${damageRangeLabel}.csv`,
                    ['Date', 'SKU', 'Product', 'Qty', 'Reason', 'Cost Loss'],
                    damagesFiltered.map(d => {
                      const prod = products.find(p => p.id === d.product_id);
                      return [d.logged_at, d.sku, d.product_name, d.quantity, d.reason, (prod?.cost || 450) * d.quantity];
                    })
                  )
                }
                className="inline-flex items-center gap-1 rounded-full bg-[#702044] px-3 text-[11px] font-semibold text-white"
              >
                <Download className="h-3 w-3" /> Save CSV
              </button>
            </div>
          </div>

          <div className="divide-y divide-[#702044]/10 text-xs max-h-64 overflow-y-auto">
            {damagesFiltered.map(d => {
              const prod = products.find(p => p.id === d.product_id);
              const loss = (prod?.cost || 450) * d.quantity;
              return (
                <div key={d.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-[#702044]">{d.product_name}</p>
                    <p className="text-[11px] text-[#702044]/60">
                      {d.sku} · {d.quantity} units · {d.reason}
                    </p>
                  </div>
                  <span className="shrink-0 whitespace-nowrap rounded-full bg-[#E86A9B]/15 px-3 py-1 font-bold text-[#E86A9B]">
                    -{formatPrice(loss)}
                  </span>
                </div>
              );
            })}
            {damagesFiltered.length === 0 && (
              <p className="py-6 text-center text-[#702044]/50">No damages logged for the active filter.</p>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
};

interface SecurityProps {
  securityLogs: SecurityLog[];
  loginAttempts: Record<string, LoginAttempt>;
}

export const SecuritySettingsModule: React.FC<SecurityProps> = ({ securityLogs, loginAttempts }) => {
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState('All');

  const kpis = useMemo(() => {
    const total = securityLogs.length;
    const authCount = securityLogs.filter(s => s.event.toLowerCase().includes('sign') || s.event.toLowerCase().includes('log')).length;
    const failedLock = securityLogs.filter(s => s.severity === 'high' || s.strikes > 0).length;
    const adminChanges = securityLogs.filter(s => s.severity === 'medium' || s.event.toLowerCase().includes('updated') || s.event.toLowerCase().includes('created')).length;
    return { total, authCount, failedLock, adminChanges };
  }, [securityLogs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return securityLogs.filter(s => {
      if (severityFilter !== 'All' && s.severity !== severityFilter) return false;
      if (
        q &&
        !s.email.toLowerCase().includes(q) &&
        !s.event.toLowerCase().includes(q) &&
        !s.detail.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [securityLogs, search, severityFilter]);

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      {/* 4 Audit Log KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Logged Events', value: kpis.total },
          { label: 'Logins & Logouts', value: kpis.authCount },
          { label: 'Failed Logins & Lockouts', value: kpis.failedLock },
          { label: 'Admin Changes', value: kpis.adminChanges },
        ].map(k => (
          <div key={k.label} className="rounded-[24px] bg-white p-5 border border-[#702044]/10 shadow-sm">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#702044]/55">{k.label}</p>
            <p className="mt-1.5 font-heading text-2xl font-bold text-[#702044]">{k.value}</p>
          </div>
        ))}
      </div>

      {/* Append-Only Audit Log Trail */}
      <div className="rounded-[28px] bg-white p-6 border border-[#702044]/10 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="label-caps text-[#E86A9B] flex items-center gap-1.5">
              <Shield className="h-3.5 w-3.5" /> Append-Only Live Trail
            </span>
            <h3 className="font-heading text-xl font-semibold text-[#702044]">Security &amp; Admin Audit Log</h3>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#702044]/40" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search actor, event..."
                className="h-9 rounded-full border border-[#702044]/15 pl-8 pr-3 text-[#702044]"
              />
            </div>
            <select value={severityFilter} onChange={e => setSeverityFilter(e.target.value)} className="h-9 rounded-full border border-[#702044]/15 px-3 text-[#702044]">
              <option value="All">All Severities</option>
              <option value="high">High (Lockouts / Strikes)</option>
              <option value="medium">Medium (Admin Edits)</option>
              <option value="low">Low (Sign-In / Info)</option>
            </select>
            <button
              onClick={() =>
                downloadCSV(
                  'allure-audit-log.csv',
                  ['Timestamp', 'Actor', 'Event', 'Detail', 'Strikes', 'Severity'],
                  filtered.map(s => [s.created_at, s.email, s.event, s.detail, s.strikes, s.severity])
                )
              }
              className="inline-flex items-center gap-1 rounded-full bg-[#702044] px-4 py-2 text-xs font-semibold text-white hover:bg-[#4E122D]"
            >
              <Download className="h-3.5 w-3.5" /> Download CSV
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left font-body text-xs text-[#702044]">
            <thead className="border-b border-[#702044]/10 text-[10.5px] uppercase text-[#702044]/60">
              <tr>
                <th className="py-2.5 pr-3">Timestamp</th>
                <th className="py-2.5 pr-3">Admin / User</th>
                <th className="py-2.5 pr-3">Event</th>
                <th className="py-2.5 pr-3">Details</th>
                <th className="py-2.5 text-right">Severity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#702044]/8">
              {filtered.map(s => (
                <tr key={s.id} className="hover:bg-[#FFF7FB]">
                  <td className="py-2.5 pr-3 whitespace-nowrap text-[#702044]/70">{formatDateTime(s.created_at)}</td>
                  <td className="py-2.5 pr-3 font-medium">{s.email}</td>
                  <td className="py-2.5 pr-3 font-semibold">{s.event}</td>
                  <td className="py-2.5 pr-3 text-[#702044]/75">{s.detail}</td>
                  <td className="py-2.5 text-right">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                        s.severity === 'high'
                          ? 'bg-[#E86A9B]/20 text-[#702044]'
                          : s.severity === 'medium'
                          ? 'bg-[#C597BB]/25 text-[#702044]'
                          : 'bg-[#A7B897]/25 text-[#4E122D]'
                      }`}
                    >
                      {s.severity}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5-Strike Lockout Monitor */}
      <div className="rounded-[28px] bg-white p-6 border border-[#702044]/10 shadow-sm space-y-3">
        <h3 className="font-heading text-lg font-semibold text-[#702044] flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-[#E86A9B]" /> Active Strike &amp; 15-Min Lockout Rule
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {Object.values(loginAttempts).map(a => (
            <div key={a.email} className="rounded-2xl border border-[#702044]/12 bg-[#FFF7FB] p-3.5 flex items-center justify-between">
              <div>
                <p className="font-semibold text-[#702044]">{a.email}</p>
                <p className="text-[11px] text-[#702044]/60">Strikes: {a.failed_count}/5 · {a.last_status}</p>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${a.last_status === 'locked' ? 'bg-[#E86A9B] text-white' : 'bg-[#A7B897]/25 text-[#4E122D]'}`}>
                {a.last_status === 'locked' ? 'Locked 15m' : 'Active'}
              </span>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
};
