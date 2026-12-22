import React, { useMemo, useState } from "react";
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
} from "recharts";
import { Download } from "lucide-react";
import { Customer, DamageRecord, Order, Product } from "../../../types/database";
import { PH_REGIONS } from "../../../data/phRegions";
import { buildThreeYearArchive } from "../../../data/historicalArchive";

interface AdminReportsViewProps {
  orders: Order[];
  products: Product[];
  customers: Customer[];
  damages: DamageRecord[];
}

const CHART_PALETTE = [
  "#5B0F15",
  "#2F4E94",
  "#2B6B47",
  "#7A5B0B",
  "#9C2A33",
  "#4A7C59",
  "#3B5DAA",
  "#B77A1F",
  "#7D1B22",
];

const MONTH_OPTIONS = [
  { val: "ALL", label: "All Months" },
  { val: "1", label: "January" },
  { val: "2", label: "February" },
  { val: "3", label: "March" },
  { val: "4", label: "April" },
  { val: "5", label: "May" },
  { val: "6", label: "June" },
  { val: "7", label: "July" },
  { val: "8", label: "August" },
  { val: "9", label: "September" },
  { val: "10", label: "October" },
  { val: "11", label: "November" },
  { val: "12", label: "December" },
];

function triggerDownload(filename: string, content: string, mime = "text/csv;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const AdminReportsView: React.FC<AdminReportsViewProps> = ({
  orders,
  products,
  customers,
  damages,
}) => {
  const [filterYear, setFilterYear] = useState<string>("ALL");
  const [filterMonth, setFilterMonth] = useState<string>("ALL");
  const [filterDate, setFilterDate] = useState<string>("");
  const [filterRegion, setFilterRegion] = useState<string>("ALL");
  const [dmgYear, setDmgYear] = useState<string>("ALL");
  const [dmgMonth, setDmgMonth] = useState<string>("ALL");

  const { allOrders, allDamages } = useMemo(
    () => buildThreeYearArchive(orders, products, customers, damages),
    [orders, products, customers, damages]
  );

  const filterTag = useMemo(() => {
    const parts = [
      filterYear === "ALL" ? "2024-2026" : filterYear,
      filterMonth === "ALL" ? "all-months" : `m${filterMonth}`,
      filterDate || "all-dates",
      filterRegion === "ALL" ? "all-regions" : filterRegion.replace(/[^a-z0-9]+/gi, "-"),
    ];
    return parts.join("_");
  }, [filterYear, filterMonth, filterDate, filterRegion]);

  // Helper to compare order/damage date safely across UTC/Manila local dates
  const toLocalYmd = (iso: string) => {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  };

  // Filtered 3-year orders (Year, Month, Exact Date, PH Region)
  const filteredOrders = useMemo(() => {
    return allOrders.filter((o) => {
      if (o.status === "Cancelled" || o.status === "Refunded") return false;
      if (filterYear !== "ALL" && o.year !== Number(filterYear)) return false;
      if (filterMonth !== "ALL" && o.month !== Number(filterMonth)) return false;
      if (filterDate && o.created_at.slice(0, 10) !== filterDate && toLocalYmd(o.created_at) !== filterDate) {
        return false;
      }
      if (filterRegion !== "ALL" && o.region !== filterRegion) return false;
      return true;
    });
  }, [allOrders, filterYear, filterMonth, filterDate, filterRegion]);

  // Filtered 3-year damages (global report filter + dedicated damages year/month filter)
  const filteredDamages = useMemo(() => {
    return allDamages.filter((d) => {
      if (filterYear !== "ALL" && d.year !== Number(filterYear)) return false;
      if (filterMonth !== "ALL" && d.month !== Number(filterMonth)) return false;
      if (filterDate && d.created_at.slice(0, 10) !== filterDate && toLocalYmd(d.created_at) !== filterDate) {
        return false;
      }
      if (dmgYear !== "ALL" && d.year !== Number(dmgYear)) return false;
      if (dmgMonth !== "ALL" && d.month !== Number(dmgMonth)) return false;
      return true;
    });
  }, [allDamages, filterYear, filterMonth, filterDate, dmgYear, dmgMonth]);

  const handleDownloadDamagesCsv = () => {
    const lines = [
      "Date,Year,Month,SKU,Product Name,Reason,Quantity,Unit Cost PHP,Total Loss PHP,Reported By",
      ...filteredDamages.map(
        (d) =>
          `"${d.created_at.slice(0, 10)}",${d.year},${d.month},"${d.sku}","${d.product_name}","${d.reason}",${d.quantity},${d.unit_cost},${d.total_loss},"${d.logged_by}"`
      ),
    ];
    triggerDownload(`poise-reported-damages-${dmgYear}-${dmgMonth}.csv`, lines.join("\n"));
  };

  // Core KPIs
  const grossSales = useMemo(() => filteredOrders.reduce((s, o) => s + o.subtotal, 0), [filteredOrders]);
  const discountTotal = useMemo(() => filteredOrders.reduce((s, o) => s + o.discount_amount, 0), [filteredOrders]);
  const shippingCollected = useMemo(() => filteredOrders.reduce((s, o) => s + o.shipping_fee, 0), [filteredOrders]);
  const damageLossTotal = useMemo(() => filteredDamages.reduce((s, d) => s + d.total_loss, 0), [filteredDamages]);
  const netRevenue = grossSales - discountTotal + shippingCollected - damageLossTotal;
  const avgOrder = filteredOrders.length > 0 ? Math.round(grossSales / filteredOrders.length) : 0;
  const unitsSold = useMemo(() => filteredOrders.reduce((s, o) => s + o.units_sold, 0), [filteredOrders]);

  // 1. Weekly Sales Performance (Column Chart)
  const weeklyData = useMemo(() => {
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const buckets = days.map((d) => ({ day: d, sales: 0, units: 0 }));
    filteredOrders.forEach((o) => {
      const idx = new Date(o.created_at).getDay();
      if (buckets[idx]) {
        buckets[idx].sales += o.subtotal;
        buckets[idx].units += o.units_sold;
      }
    });
    return [...buckets.slice(1), buckets[0]];
  }, [filteredOrders]);

  // 2. Monthly Sales by Year (Line Chart: 2024 vs 2025 vs 2026)
  const monthlyByYearData = useMemo(() => {
    const labels = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const rows = labels.map((m) => ({ month: m, y2024: 0, y2025: 0, y2026: 0 }));
    filteredOrders.forEach((o) => {
      const mIdx = o.month - 1;
      if (!rows[mIdx]) return;
      if (o.year === 2024) rows[mIdx].y2024 += o.subtotal;
      else if (o.year === 2025) rows[mIdx].y2025 += o.subtotal;
      else if (o.year === 2026) rows[mIdx].y2026 += o.subtotal;
    });
    return rows;
  }, [filteredOrders]);

  // 3. Sales by Location (Circular Donut Chart across all 17 PH Regions)
  const locationData = useMemo(() => {
    const regMap = new Map<string, number>();
    PH_REGIONS.forEach((r) => regMap.set(r, 0));
    filteredOrders.forEach((o) => {
      regMap.set(o.region, (regMap.get(o.region) || 0) + o.subtotal);
    });
    const list = Array.from(regMap.entries())
      .filter(([, val]) => val > 0)
      .map(([name, value]) => ({ name, value: Math.round(value) }))
      .sort((a, b) => b.value - a.value);
    const total = list.reduce((s, x) => s + x.value, 0) || 1;
    return list.map((x) => ({ ...x, pct: Math.round((x.value / total) * 100) }));
  }, [filteredOrders]);

  // 4. Units Sold by Category & Payment Method (Column Chart)
  const categoryPaymentData = useMemo(() => {
    const map = new Map<string, { category: string; GCash: number; CardBank: number; COD: number }>();
    filteredOrders.forEach((o) => {
      o.items.forEach((it) => {
        const cat = it.category || "Journal";
        const cur = map.get(cat) || { category: cat, GCash: 0, CardBank: 0, COD: 0 };
        if (o.payment_method === "GCash") cur.GCash += it.quantity;
        else if (o.payment_method === "Card / Bank") cur.CardBank += it.quantity;
        else cur.COD += it.quantity;
        map.set(cat, cur);
      });
    });
    return Array.from(map.values()).slice(0, 7);
  }, [filteredOrders]);

  // 5. Top Customers List (top to bottom)
  const topCustomers = useMemo(() => {
    const map = new Map<
      string,
      { name: string; email: string; region: string; orders: number; units: number; spent: number }
    >();
    filteredOrders.forEach((o) => {
      const key = o.customer_email || o.customer_name;
      const cur = map.get(key) || {
        name: o.customer_name,
        email: o.customer_email,
        region: o.region,
        orders: 0,
        units: 0,
        spent: 0,
      };
      cur.orders += 1;
      cur.units += o.units_sold;
      cur.spent += o.total_amount;
      map.set(key, cur);
    });
    return Array.from(map.values()).sort((a, b) => b.spent - a.spent);
  }, [filteredOrders]);

  // Downloads (all depend cleanly on selected Year, Month, Exact Date & PH Region)
  const handleDownloadSalesSummaryCsv = () => {
    const lines = [
      "Order Number,Date,Year,Month,Customer,Region,City,Payment Method,Units Sold,Subtotal,Discount,Shipping,Total,Source",
      ...filteredOrders.map(
        (o) =>
          `"${o.order_number}","${o.created_at.slice(0, 10)}",${o.year},${o.month},"${o.customer_name}","${o.region}","${o.city}","${o.payment_method}",${o.units_sold},${o.subtotal},${o.discount_amount},${o.shipping_fee},${o.total_amount},"${o.isHistorical ? "Archive (2024-2025)" : "Live Supabase"}"`
      ),
    ];
    triggerDownload(`poise-sales-summary-${filterTag}.csv`, lines.join("\n"));
  };

  const handleDownloadInventoryCsv = () => {
    const soldMap = new Map<string, { units: number; revenue: number }>();
    filteredOrders.forEach((o) => {
      o.items.forEach((it) => {
        const cur = soldMap.get(it.product_id) || { units: 0, revenue: 0 };
        cur.units += it.quantity;
        cur.revenue += it.total_price;
        soldMap.set(it.product_id, cur);
      });
    });

    const lines = [
      "SKU,Product Name,Category,Filtered Units Sold,Filtered Revenue PHP,Price,Sale Price,Units On Hand,Reorder Level,Stock Status,Filter Scope",
      ...products.map((p) => {
        const st =
          p.units_on_hand === 0 ? "Out of Stock" : p.units_on_hand < p.reorder_level ? "Low Stock" : "Healthy";
        const stats = soldMap.get(p.product_id) || { units: 0, revenue: 0 };
        return `"${p.sku}","${p.name}","${p.product_type}",${stats.units},${Math.round(stats.revenue)},${p.price},${p.sale_price ?? ""},${p.units_on_hand},${p.reorder_level},"${st}","${filterTag}"`;
      }),
    ];
    triggerDownload(`poise-inventory-status-${filterTag}.csv`, lines.join("\n"));
  };

  const handleDownloadCustomersCsv = () => {
    const lines = [
      "Rank,Customer Name,Email,Region,Orders,Units Purchased,Total Spent PHP,Filter Scope",
      ...topCustomers.map(
        (c, idx) =>
          `${idx + 1},"${c.name}","${c.email}","${c.region}",${c.orders},${c.units},${Math.round(c.spent)},"${filterTag}"`
      ),
    ];
    triggerDownload(`poise-customer-list-${filterTag}.csv`, lines.join("\n"));
  };

  const handleExportAllData = () => {
    const bundle = {
      exported_at: new Date().toISOString(),
      filters: { year: filterYear, month: filterMonth, exact_date: filterDate || null, region: filterRegion },
      kpis: { grossSales, netRevenue, avgOrder, unitsSold, discountTotal, shippingCollected, damageLossTotal },
      sales_by_region: locationData,
      units_by_category_payment: categoryPaymentData,
      sales_orders: filteredOrders,
      inventory_status: products,
      top_customers: topCustomers,
      reported_damages: filteredDamages,
    };
    triggerDownload(
      `poise-complete-reports-archive-${filterTag}.json`,
      JSON.stringify(bundle, null, 2),
      "application/json"
    );
  };

  return (
    <div className="space-y-4">
      {/* Header + Export All Button */}
      <div className="head" style={{ marginTop: 12 }}>
        <div>
          <h1>
            Reports &amp; <span>Archive</span>
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportAllData}
            className="h-[38px] px-4 rounded-full text-[12.5px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
            style={{ background: "var(--wine)", color: "var(--cream)", border: 0 }}
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download All Report Data</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadSalesSummaryCsv}
            className="h-[38px] px-3.5 rounded-full text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
            style={{ background: "var(--card)", color: "var(--ink)", border: "1px solid var(--line)" }}
          >
            <Download className="w-3.5 h-3.5" />
            <span>Sales Summary (CSV)</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadInventoryCsv}
            className="h-[38px] px-3.5 rounded-full text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
            style={{ background: "var(--card)", color: "var(--ink)", border: "1px solid var(--line)" }}
          >
            <Download className="w-3.5 h-3.5" />
            <span>Inventory Status (CSV)</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadCustomersCsv}
            className="h-[38px] px-3.5 rounded-full text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
            style={{ background: "var(--card)", color: "var(--ink)", border: "1px solid var(--line)" }}
          >
            <Download className="w-3.5 h-3.5" />
            <span>Customer List (CSV)</span>
          </button>
        </div>
      </div>

      {/* 3-Year Research Filter Bar (Year, Month, Exact Date, PH Region) */}
      <div className="tile" style={{ padding: "16px 20px" }}>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div>
            <label className="block text-[11px] font-bold uppercase mb-1" style={{ color: "var(--faint)" }}>
              Year (3-Year Dataset)
            </label>
            <select
              value={filterYear}
              onChange={(e) => {
                setFilterYear(e.target.value);
                setFilterDate("");
              }}
              className="w-full h-9 px-3 rounded-xl text-[13px] font-semibold"
              style={{ background: "var(--bg)", border: "1px solid var(--line)", color: "var(--ink)" }}
            >
              <option value="ALL">All Years (2024–2026)</option>
              <option value="2026">2026 (Live)</option>
              <option value="2025">2025 (Archive)</option>
              <option value="2024">2024 (Archive)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase mb-1" style={{ color: "var(--faint)" }}>
              Month
            </label>
            <select
              value={filterMonth}
              onChange={(e) => {
                setFilterMonth(e.target.value);
                setFilterDate("");
              }}
              className="w-full h-9 px-3 rounded-xl text-[13px] font-semibold"
              style={{ background: "var(--bg)", border: "1px solid var(--line)", color: "var(--ink)" }}
            >
              {MONTH_OPTIONS.map((m) => (
                <option key={m.val} value={m.val}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase mb-1" style={{ color: "var(--faint)" }}>
              Exact Date
            </label>
            <input
              type="date"
              value={filterDate}
              onChange={(e) => {
                const v = e.target.value;
                setFilterDate(v);
                if (v) {
                  setFilterYear(v.slice(0, 4));
                  setFilterMonth(String(Number(v.slice(5, 7))));
                }
              }}
              className="w-full h-9 px-3 rounded-xl text-[13px] font-semibold"
              style={{ background: "var(--bg)", border: "1px solid var(--line)", color: "var(--ink)" }}
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase mb-1" style={{ color: "var(--faint)" }}>
              Philippine Region
            </label>
            <select
              value={filterRegion}
              onChange={(e) => setFilterRegion(e.target.value)}
              className="w-full h-9 px-3 rounded-xl text-[13px] font-semibold"
              style={{ background: "var(--bg)", border: "1px solid var(--line)", color: "var(--ink)" }}
            >
              <option value="ALL">All 17 PH Regions</option>
              {PH_REGIONS.map((reg) => (
                <option key={reg} value={reg}>
                  {reg}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              setFilterYear("ALL");
              setFilterMonth("ALL");
              setFilterDate("");
              setFilterRegion("ALL");
            }}
            className="h-9 px-4 rounded-xl text-[12.5px] font-bold cursor-pointer whitespace-nowrap"
            style={{ background: "var(--bg)", border: "1px solid var(--line)", color: "var(--ink)" }}
          >
            Reset Filter
          </button>
        </div>
      </div>

      {/* 4 Normal-Sized KPI Cards (no wasted vertical whitespace) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5" style={{ marginTop: 0 }}>
        <div
          className="tile t-wine"
          style={{ padding: "16px 20px", minHeight: "unset", justifyContent: "flex-start", gap: 4 }}
        >
          <div className="lbl">Gross Sales</div>
          <div className="val num" style={{ fontSize: 26, lineHeight: 1.15, marginTop: 4 }}>
            <small>₱</small>
            {Math.round(grossSales).toLocaleString()}
          </div>
          <div className="meta num" style={{ marginTop: 2 }}>{filteredOrders.length} active orders</div>
        </div>

        <div
          className="tile t-powder"
          style={{ padding: "16px 20px", minHeight: "unset", justifyContent: "flex-start", gap: 4 }}
        >
          <div className="lbl">Net Revenue</div>
          <div className="val num" style={{ fontSize: 26, lineHeight: 1.15, marginTop: 4 }}>
            <small>₱</small>
            {Math.round(netRevenue).toLocaleString()}
          </div>
          <div className="meta num" style={{ marginTop: 2 }}>
            After discounts &amp; ₱{damageLossTotal.toLocaleString()} loss
          </div>
        </div>

        <div
          className="tile t-blush"
          style={{ padding: "16px 20px", minHeight: "unset", justifyContent: "flex-start", gap: 4 }}
        >
          <div className="lbl">Average Order</div>
          <div className="val num" style={{ fontSize: 26, lineHeight: 1.15, marginTop: 4 }}>
            <small>₱</small>
            {avgOrder.toLocaleString()}
          </div>
          <div className="meta num" style={{ marginTop: 2 }}>Across filtered archive</div>
        </div>

        <div
          className="tile t-sage"
          style={{ padding: "16px 20px", minHeight: "unset", justifyContent: "flex-start", gap: 4 }}
        >
          <div className="lbl">Units Sold</div>
          <div className="val num" style={{ fontSize: 26, lineHeight: 1.15, marginTop: 4 }}>
            {unitsSold.toLocaleString()}
          </div>
          <div className="meta num" style={{ marginTop: 2 }}>Journals, pens &amp; charms</div>
        </div>
      </div>

      {/* Charts Row 1: Weekly Sales Performance (Column) + Monthly Sales (Line) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 tile">
          <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>Weekly sales performance</h3>
          <p style={{ margin: "2px 0 14px", fontSize: 12.5, color: "var(--muted)" }}>
            Column breakdown by weekday (Mon–Sun)
          </p>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: "var(--faint)" }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: "var(--faint)" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `₱${v >= 1000 ? `${Math.round(v / 1000)}K` : v}`}
                />
                <Tooltip formatter={(v: any) => [`₱${Number(v).toLocaleString()}`, "Sales"]} />
                <Bar dataKey="sales" fill="#5B0F15" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-7 tile">
          <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>Monthly sales (3-year comparison)</h3>
          <p style={{ margin: "2px 0 14px", fontSize: 12.5, color: "var(--muted)" }}>
            Monthly performance across 2024, 2025, and 2026
          </p>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyByYearData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "var(--faint)" }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: "var(--faint)" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `₱${v >= 1000 ? `${Math.round(v / 1000)}K` : v}`}
                />
                <Tooltip formatter={(v: any, name: any) => [`₱${Number(v).toLocaleString()}`, String(name).replace("y", "")]} />
                <Legend />
                <Line type="monotone" dataKey="y2024" name="2024" stroke="#7A5B0B" strokeWidth={2} dot={{ r: 2.5 }} />
                <Line type="monotone" dataKey="y2025" name="2025" stroke="#2F4E94" strokeWidth={2} dot={{ r: 2.5 }} />
                <Line type="monotone" dataKey="y2026" name="2026" stroke="#5B0F15" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2: Sales by Location (Circular) + Units Sold by Category & Payment (Column) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 tile">
          <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>Sales by location (Philippines)</h3>
          <p style={{ margin: "2px 0 8px", fontSize: 12.5, color: "var(--muted)" }}>
            Circular share across all {PH_REGIONS.length} Philippine regions
          </p>
          <div className="h-[200px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={locationData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={78}
                  paddingAngle={2}
                >
                  {locationData.map((entry, idx) => (
                    <Cell key={entry.name} fill={CHART_PALETTE[idx % CHART_PALETTE.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: any) => [`₱${Number(v).toLocaleString()}`, "Sales"]} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 mt-2">
            {locationData.map((loc, idx) => (
              <div key={loc.name} className="flex items-center justify-between gap-2 text-[11px]">
                <span className="flex items-center gap-1.5 min-w-0" style={{ color: "var(--muted)" }}>
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ background: CHART_PALETTE[idx % CHART_PALETTE.length] }}
                  />
                  <span>{loc.name}</span>
                </span>
                <span className="font-bold num shrink-0" style={{ color: "var(--ink)" }}>
                  {loc.pct}%
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 tile flex flex-col">
          <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>Units sold by category &amp; payment</h3>
          <p style={{ margin: "2px 0 10px", fontSize: 12.5, color: "var(--muted)" }}>
            Column comparison by product category &amp; payment method
          </p>
          <div className="flex-1 min-h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryPaymentData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
                <XAxis dataKey="category" tick={{ fontSize: 10.5, fill: "var(--faint)" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "var(--faint)" }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="GCash" name="GCash" fill="#2F4E94" radius={[6, 6, 0, 0]} />
                <Bar dataKey="CardBank" name="Card / Bank" fill="#5B0F15" radius={[6, 6, 0, 0]} />
                <Bar dataKey="COD" name="Cash on Delivery" fill="#2B6B47" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Row: Top Customers (Ranked Top-to-Bottom) + Reported Damages List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 tile">
          <div className="row mb-3">
            <div>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>Top customers</h3>
              <p style={{ margin: 0, fontSize: 12.5, color: "var(--muted)" }}>
                Ranked highest to lowest total spend
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadCustomersCsv}
              className="text-[12px] font-bold cursor-pointer"
              style={{ color: "var(--powder-ink)", background: "none", border: 0 }}
            >
              CSV ↓
            </button>
          </div>
          <div className="w-full overflow-x-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr style={{ borderBottom: "1px solid var(--line)", color: "var(--faint)", fontSize: 11 }}>
                  <th className="py-2 px-1.5">#</th>
                  <th className="py-2 px-1.5">Customer</th>
                  <th className="py-2 px-1.5">Region</th>
                  <th className="py-2 px-1.5 text-right">Orders</th>
                  <th className="py-2 px-1.5 text-right">Total Spend</th>
                </tr>
              </thead>
              <tbody>
                {topCustomers.slice(0, 10).map((c, idx) => (
                  <tr key={c.email || c.name} style={{ borderBottom: "1px solid var(--line)", fontSize: 12 }}>
                    <td className="py-2 px-1.5 num font-bold" style={{ color: "var(--faint)" }}>
                      {idx + 1}
                    </td>
                    <td className="py-2 px-1.5">
                      <div className="font-bold" style={{ color: "var(--ink)" }}>{c.name}</div>
                      <div className="text-[10.5px]" style={{ color: "var(--faint)" }}>{c.email}</div>
                    </td>
                    <td className="py-2 px-1.5 text-[11px]" style={{ color: "var(--muted)" }}>
                      {c.region}
                    </td>
                    <td className="py-2 px-1.5 text-right num font-semibold">{c.orders}</td>
                    <td className="py-2 px-1.5 text-right num font-bold whitespace-nowrap" style={{ color: "var(--wine)" }}>
                      ₱{Math.round(c.spent).toLocaleString()}
                    </td>
                  </tr>
                ))}
                {topCustomers.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-[12px]" style={{ color: "var(--muted)" }}>
                      No customer orders for this filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-6 tile">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>Reported damages ({filteredDamages.length})</h3>
              <p style={{ margin: 0, fontSize: 12.5, color: "var(--muted)" }}>
                All logged damage &amp; loss incidents (2024–2026)
              </p>
            </div>
            <span
              className="px-3 py-1 rounded-full text-[11px] font-bold num whitespace-nowrap shrink-0"
              style={{ background: "var(--blush)", color: "var(--blush-ink)" }}
            >
              −₱{damageLossTotal.toLocaleString()} loss
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-2" style={{ borderBottom: "1px solid var(--line)" }}>
            <div className="flex flex-wrap items-center gap-1.5">
              <select
                value={dmgYear}
                onChange={(e) => setDmgYear(e.target.value)}
                aria-label="Filter reported damages by year"
                className="h-8 px-2.5 rounded-full text-[11.5px] font-semibold cursor-pointer"
                style={{ background: "var(--bg)", border: "1px solid var(--line)", color: "var(--ink)" }}
              >
                <option value="ALL">All Years</option>
                <option value="2026">2026</option>
                <option value="2025">2025</option>
                <option value="2024">2024</option>
              </select>

              <select
                value={dmgMonth}
                onChange={(e) => setDmgMonth(e.target.value)}
                aria-label="Filter reported damages by month"
                className="h-8 px-2.5 rounded-full text-[11.5px] font-semibold cursor-pointer"
                style={{ background: "var(--bg)", border: "1px solid var(--line)", color: "var(--ink)" }}
              >
                {MONTH_OPTIONS.map((m) => (
                  <option key={m.val} value={m.val}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleDownloadDamagesCsv}
              className="h-8 px-3 rounded-full text-[11.5px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              style={{ background: "var(--wine)", color: "var(--cream)", border: 0 }}
            >
              <Download className="w-3.5 h-3.5" />
              <span>Save CSV</span>
            </button>
          </div>

          <div className="w-full overflow-x-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr style={{ borderBottom: "1px solid var(--line)", color: "var(--faint)", fontSize: 11 }}>
                  <th className="py-2 px-1.5">Date</th>
                  <th className="py-2 px-1.5">Product</th>
                  <th className="py-2 px-1.5">Reason</th>
                  <th className="py-2 px-1.5 text-right">Qty</th>
                  <th className="py-2 px-1.5 text-right">Loss</th>
                </tr>
              </thead>
              <tbody>
                {filteredDamages.map((d) => (
                  <tr key={d.damage_id} style={{ borderBottom: "1px solid var(--line)", fontSize: 12 }}>
                    <td className="py-2 px-1.5 num text-[11px] whitespace-nowrap" style={{ color: "var(--faint)" }}>
                      {d.created_at.slice(0, 10)}
                    </td>
                    <td className="py-2 px-1.5">
                      <div className="font-bold" style={{ color: "var(--ink)" }}>{d.product_name}</div>
                      <div className="text-[10.5px] font-mono" style={{ color: "var(--faint)" }}>
                        {d.sku} · {d.logged_by}
                      </div>
                    </td>
                    <td className="py-2 px-1.5 text-[11px]" style={{ color: "var(--muted)" }}>
                      {d.reason}
                    </td>
                    <td className="py-2 px-1.5 text-right num font-bold">{d.quantity}</td>
                    <td className="py-2 px-1.5 text-right num font-bold whitespace-nowrap" style={{ color: "var(--blush-ink)" }}>
                      −₱{Number(d.total_loss).toLocaleString()}
                    </td>
                  </tr>
                ))}
                {filteredDamages.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-[12px]" style={{ color: "var(--muted)" }}>
                      No reported damages for this filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
