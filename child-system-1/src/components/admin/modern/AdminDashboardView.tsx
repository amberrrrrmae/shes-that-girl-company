import React, { useMemo } from "react";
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
} from "recharts";
import { Customer, Order, Product } from "../../../types/database";
import { AdminPageHeader } from "./AdminPageHeader";
import { BentoTile } from "./AdminTile";
import {
  CouponsIcon,
  CustomersIcon,
  InventoryIcon,
  OrdersIcon,
  ReportsIcon,
} from "./AdminIcons";

interface ModuleSummaryItem {
  id: string;
  label: string;
  metric: string;
  status: string;
  available?: boolean;
}

interface AdminDashboardViewProps {
  orders: Order[];
  products: Product[];
  customers: Customer[];
  userName: string;
  moduleSummaries?: ModuleSummaryItem[];
  onNavigate: (moduleId: string) => void;
  onVerifyGCash: (orderId: string, approved: boolean) => void;
}

const CHART_COLORS = ["#5B0F15", "#2F4E94", "#2B6B47", "#7A5B0B", "#9C2A33", "#7D1B22"];
const WEEK_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  orders,
  products,
  customers,
  userName,
  moduleSummaries = [],
  onNavigate,
  onVerifyGCash,
}) => {
  const hr = new Date().getHours();
  const greeting = hr < 12 ? "Good morning" : hr < 18 ? "Good afternoon" : "Good evening";
  const firstName = userName.trim().split(" ")[0] || "Earl";
  const todayStr = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const currentYear = new Date().getFullYear();

  // Live current-year orders (auto-updates via Supabase Realtime whenever customers buy)
  const orders2026 = useMemo(() => {
    const valid = orders.filter((o) => {
      const y = new Date(o.created_at || 0).getFullYear();
      return y === currentYear && o.status !== "Cancelled";
    });
    return valid.length > 0 ? valid : orders.filter((o) => o.status !== "Cancelled");
  }, [orders, currentYear]);

  const totalRevenue2026 = useMemo(
    () => orders2026.reduce((s, o) => s + Number(o.total_amount || 0), 0),
    [orders2026]
  );
  const totalOrders2026 = orders2026.length;
  const aov2026 = totalOrders2026 > 0 ? Math.round(totalRevenue2026 / totalOrders2026) : 0;

  // Weekly sales performance (Column chart grouped by day of week from live 2026 orders)
  const weeklyData = useMemo(() => {
    const map = WEEK_DAYS.map((day) => ({ day, revenue: 0, orders: 0 }));
    orders2026.forEach((o) => {
      const d = new Date(o.created_at || Date.now());
      const idx = d.getDay();
      if (map[idx]) {
        map[idx].revenue += Number(o.total_amount || 0);
        map[idx].orders += 1;
      }
    });
    // Mon-Sun order for crisp column reading
    return [...map.slice(1), map[0]];
  }, [orders2026]);

  // Low stock SKUs (< 15 units, sorted lowest first)
  const lowStockItems = useMemo(
    () =>
      [...products]
        .filter((p) => Number(p.units_on_hand) < Math.max(15, Number(p.reorder_level || 12)))
        .sort((a, b) => Number(a.units_on_hand) - Number(b.units_on_hand)),
    [products]
  );

  // Last 30 Days Daily Sales Trend (anchored to today for real-time daily tracking)
  const trend30Days = useMemo(() => {
    const anchor = new Date();
    anchor.setHours(0, 0, 0, 0);

    const dayBuckets: { key: string; dateLabel: string; revenue: number; orders: number }[] = [];
    const lookup = new Map<string, number>();

    for (let i = 29; i >= 0; i--) {
      const d = new Date(anchor.getTime() - i * 86400000);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const dateLabel = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      lookup.set(key, dayBuckets.length);
      dayBuckets.push({ key, dateLabel, revenue: 0, orders: 0 });
    }

    orders2026.forEach((o) => {
      const d = new Date(o.created_at || 0);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const idx = lookup.get(key);
      if (idx !== undefined) {
        dayBuckets[idx].revenue += Number(o.total_amount || 0);
        dayBuckets[idx].orders += 1;
      }
    });

    return dayBuckets;
  }, [orders2026]);

  // Sales by Category (Circular Donut chart)
  const categoryData = useMemo(() => {
    const prodTypeMap = new Map<string, string>();
    products.forEach((p) => prodTypeMap.set(p.product_id, p.product_type));
    const catTotals = new Map<string, number>();

    orders2026.forEach((o) => {
      (o.items || []).forEach((it) => {
        const cat = prodTypeMap.get(it.product_id) || "Journal";
        const amt = Number(it.total_price || Number(it.unit_price || 0) * Number(it.quantity || 1));
        catTotals.set(cat, (catTotals.get(cat) || 0) + amt);
      });
    });

    const sorted = Array.from(catTotals.entries())
      .map(([name, value]) => ({ name, value: Math.round(value) }))
      .sort((a, b) => b.value - a.value);
    const total = sorted.reduce((s, c) => s + c.value, 0) || 1;
    return sorted.slice(0, 6).map((c) => ({ ...c, pct: Math.round((c.value / total) * 100) }));
  }, [orders2026, products]);

  // Top Products (Bar chart)
  const topProducts = useMemo(() => {
    const map = new Map<string, { name: string; revenue: number; units: number }>();
    orders2026.forEach((o) => {
      (o.items || []).forEach((it) => {
        const fullName = it.product_name || "Journal Edition";
        const shortName = fullName.length > 22 ? `${fullName.slice(0, 20)}…` : fullName;
        const cur = map.get(fullName) || { name: shortName, revenue: 0, units: 0 };
        cur.revenue += Number(it.total_price || Number(it.unit_price || 0) * Number(it.quantity || 1));
        cur.units += Number(it.quantity || 1);
        map.set(fullName, cur);
      });
    });
    return Array.from(map.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6);
  }, [orders2026]);

  // Recent Orders sorted newest first with live timestamps
  const recentOrders = useMemo(
    () =>
      [...orders2026]
        .sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime())
        .slice(0, 6),
    [orders2026]
  );

  return (
    <>
      <AdminPageHeader
        dateLabel={todayStr}
        greeting={greeting}
        firstName={firstName}
      />

      {/* Row 1: 5 Normal KPI Cards */}
      <section className="bento-5" aria-label="Overview">
        <div className="tile t-wine">
          <div className="row">
            <span className="chip">
              <ReportsIcon />
            </span>
          </div>
          <div className="lbl">Total revenue</div>
          <div className="val num">
            <small>₱</small>
            {Math.round(totalRevenue2026).toLocaleString()}
            <small>.00</small>
          </div>
        </div>

        <BentoTile
          tone="powder"
          icon={<OrdersIcon />}
          label="Orders"
          value={totalOrders2026}
        />

        <BentoTile
          tone="blush"
          icon={<CouponsIcon />}
          label="Average order value"
          value={
            <>
              <small>₱</small>
              {aov2026.toLocaleString()}
              <small>.00</small>
            </>
          }
        />

        <BentoTile
          tone="butter"
          icon={<CustomersIcon />}
          label="Total customers"
          value={customers.length}
        />

        <BentoTile
          tone="sage"
          icon={<InventoryIcon />}
          label="Inventory"
          value={
            <>
              {products.length} <small>SKUs</small>
            </>
          }
        />
      </section>

      {/* Row 2: Weekly Sales Performance (Column Chart) + Low Stocks */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-7 tile">
          <div className="row mb-4">
            <div>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, letterSpacing: "-0.025em" }}>
                Weekly sales performance
              </h3>
              <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", fontWeight: 500 }}>
                Live 2026 column breakdown (Mon–Sun)
              </p>
            </div>
          </div>

          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: "var(--faint)" }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: "var(--faint)" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `₱${v >= 1000 ? `${Math.round(v / 1000)}K` : v}`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--card)",
                    border: "1px solid var(--line)",
                    borderRadius: 14,
                    fontSize: 12,
                  }}
                  formatter={(v: any, name: any) => [
                    name === "revenue" ? `₱${Number(v).toLocaleString()}` : `${v} orders`,
                    name === "revenue" ? "Revenue" : "Orders",
                  ]}
                />
                <Bar dataKey="revenue" fill="#5B0F15" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 tile flex flex-col justify-between">
          <div>
            <div className="row mb-3">
              <div>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, letterSpacing: "-0.025em" }}>
                  Low stocks
                </h3>
                <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", fontWeight: 500 }}>
                  {lowStockItems.length} items need restock
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("inventory")}
                className="px-3.5 py-1.5 rounded-full text-[12px] font-bold cursor-pointer"
                style={{ background: "var(--wine)", color: "var(--cream)", border: 0 }}
              >
                View inventory →
              </button>
            </div>

            {lowStockItems.length === 0 ? (
              <div className="p-6 rounded-2xl text-center" style={{ background: "var(--bg)" }}>
                <p className="text-[13px] font-semibold" style={{ color: "var(--sage-ink)" }}>
                  All SKUs healthy above reorder level.
                </p>
              </div>
            ) : (
              <div className="space-y-2 max-h-[205px] overflow-y-auto pr-1">
                {lowStockItems.slice(0, 6).map((item) => (
                  <div
                    key={item.product_id}
                    className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-2xl"
                    style={{ background: "var(--bg)" }}
                  >
                    <div className="min-w-0">
                      <div className="text-[13px] font-bold truncate" style={{ color: "var(--ink)" }}>
                        {item.name}
                      </div>
                      <div className="text-[11px] font-mono" style={{ color: "var(--faint)" }}>
                        {item.sku} · {item.product_type}
                      </div>
                    </div>
                    <span
                      className="px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 num"
                      style={
                        item.units_on_hand === 0
                          ? { background: "var(--blush)", color: "var(--blush-ink)" }
                          : { background: "var(--butter)", color: "var(--butter-ink)" }
                      }
                    >
                      {item.units_on_hand} left
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Row 3: Sales Trend Last 30 Days (Line Chart) + Sales by Category (Circular Donut Chart) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-8 tile flex flex-col">
          <div className="row mb-4">
            <div>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, letterSpacing: "-0.025em" }}>
                Sales trend (Last 30 days)
              </h3>
              <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", fontWeight: 500 }}>
                Daily live 2026 revenue performance
              </p>
            </div>
          </div>

          <div className="flex-1 min-h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trend30Days} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
                <XAxis
                  dataKey="dateLabel"
                  interval={4}
                  tick={{ fontSize: 11, fill: "var(--faint)" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "var(--faint)" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `₱${v >= 1000 ? `${Math.round(v / 1000)}K` : v}`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--card)",
                    border: "1px solid var(--line)",
                    borderRadius: 14,
                    fontSize: 12,
                  }}
                  formatter={(v: any, name: any) => [
                    name === "revenue" ? `₱${Number(v).toLocaleString()}` : `${v} orders`,
                    name === "revenue" ? "Revenue" : "Orders",
                  ]}
                />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  stroke="#2F4E94"
                  strokeWidth={2.5}
                  dot={{ r: 2.5, fill: "#2F4E94" }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 tile flex flex-col justify-between">
          <div>
            <div className="row mb-2">
              <div>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, letterSpacing: "-0.025em" }}>
                  Sales by category
                </h3>
                <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", fontWeight: 500 }}>
                  Circular category share
                </p>
              </div>
            </div>

            <div className="h-[180px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={72}
                    paddingAngle={2}
                  >
                    {categoryData.map((entry, idx) => (
                      <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--card)",
                      border: "1px solid var(--line)",
                      borderRadius: 12,
                      fontSize: 12,
                    }}
                    formatter={(v: any) => [`₱${Number(v).toLocaleString()}`, "Sales"]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="space-y-1.5 mt-2">
            {categoryData.map((c, idx) => (
              <div key={c.name} className="flex items-center justify-between text-[12px] min-w-0">
                <span className="flex items-center gap-2 min-w-0" style={{ color: "var(--muted)" }}>
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ background: CHART_COLORS[idx % CHART_COLORS.length] }}
                  />
                  <span className="truncate">{c.name}</span>
                </span>
                <span className="font-bold num shrink-0 ml-2">{c.pct}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 4: Top Products (Bar Chart) + Recent Orders (Live Timestamp List) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4 items-stretch">
        <div className="lg:col-span-5 tile flex flex-col">
          <div className="row mb-4">
            <div>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, letterSpacing: "-0.025em" }}>
                Top products
              </h3>
              <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", fontWeight: 500 }}>
                2026 bar ranking by revenue
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("products")}
              style={{ fontSize: 13, fontWeight: 700, color: "var(--powder-ink)", background: "none", border: 0 }}
            >
              Catalog →
            </button>
          </div>

          <div className="flex-1 min-h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topProducts} layout="vertical" margin={{ top: 4, right: 14, left: 4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11, fill: "var(--faint)" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `₱${v >= 1000 ? `${Math.round(v / 1000)}K` : v}`}
                />
                <YAxis
                  dataKey="name"
                  type="category"
                  width={140}
                  tick={{ fontSize: 11, fill: "var(--ink)" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--card)",
                    border: "1px solid var(--line)",
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                  formatter={(v: any) => [`₱${Number(v).toLocaleString()}`, "Revenue"]}
                />
                <Bar dataKey="revenue" fill="#2F4E94" barSize={22} radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-7 tile flex flex-col">
          <div className="row mb-3">
            <div>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, letterSpacing: "-0.025em" }}>
                Recent orders
              </h3>
              <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", fontWeight: 500 }}>
                Live storefront checkout stream with timestamps
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("orders")}
              style={{ fontSize: 13, fontWeight: 700, color: "var(--powder-ink)", background: "none", border: 0 }}
            >
              View all →
            </button>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr style={{ borderBottom: "1px solid var(--line)", color: "var(--faint)", fontSize: 12, fontWeight: 600 }}>
                  <th className="py-2 px-1.5 whitespace-nowrap">Order</th>
                  <th className="py-2 px-1.5">Customer</th>
                  <th className="py-2 px-1.5">Status</th>
                  <th className="py-2 px-1.5 text-right whitespace-nowrap">Total</th>
                  <th className="py-2 px-1.5 text-right whitespace-nowrap">Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((ord) => {
                  const needsVerify =
                    (ord.payment_method === "MariBank QR" ||
                      ord.payment_method === "LANDBANK QR" ||
                      ord.payment_method === "GCash" ||
                      ord.payment_method === "Card / Bank") &&
                    ord.payment_status === "Awaiting Verification";
                  const ts = ord.created_at
                    ? new Date(ord.created_at).toLocaleString("en-US", {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : "Just now";
                  return (
                    <tr key={ord.order_id} style={{ borderBottom: "1px solid var(--line)", fontSize: 12.5 }}>
                      <td className="py-2.5 px-1.5 num font-semibold whitespace-nowrap" style={{ color: "var(--ink)" }}>
                        {ord.order_number}
                      </td>
                      <td className="py-2.5 px-1.5 truncate max-w-[125px]" style={{ color: "var(--ink)" }}>
                        {ord.customer_name}
                      </td>
                      <td className="py-2.5 px-1.5 whitespace-nowrap">
                        {needsVerify ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onVerifyGCash(ord.order_id, true)}
                              style={{ background: "var(--sage)", color: "var(--sage-ink)", border: 0 }}
                              className="px-2 py-0.5 rounded-full text-[11px] font-bold cursor-pointer"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => onVerifyGCash(ord.order_id, false)}
                              style={{ background: "var(--blush)", color: "var(--blush-ink)", border: 0 }}
                              className="px-2 py-0.5 rounded-full text-[11px] font-bold cursor-pointer"
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span
                            className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                            style={{ background: "var(--butter)", color: "var(--butter-ink)" }}
                          >
                            {ord.status}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-1.5 text-right num font-semibold whitespace-nowrap" style={{ color: "var(--ink)" }}>
                        ₱{Number(ord.total_amount).toLocaleString()}.00
                      </td>
                      <td className="py-2.5 px-1.5 text-right text-[11px] num whitespace-nowrap" style={{ color: "var(--faint)" }}>
                        {ts}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* All Modules Quick Summary Grid */}
      {moduleSummaries.length > 0 && (
        <div className="tile p-5 mt-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "var(--ink)" }}>
                Modules overview
              </h3>
              <p style={{ margin: 0, fontSize: 12, color: "var(--muted)" }}>
                Live counts &amp; status across all Poise on Paper modules. Click any card to open.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-2.5">
            {moduleSummaries.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onNavigate(m.id)}
                className="text-left p-3 rounded-xl transition-colors hover:bg-[#F3EFE8]/70 cursor-pointer flex flex-col justify-between gap-1.5"
                style={{ background: "var(--bg)", border: "1px solid var(--line)" }}
              >
                <span className="text-[11px] font-bold uppercase tracking-wider truncate" style={{ color: "var(--muted)" }}>
                  {m.label}
                </span>
                <span className="text-[18px] font-extrabold num leading-tight" style={{ color: "var(--ink)" }}>
                  {m.available === false ? "—" : m.metric}
                </span>
                <span className="text-[11px] font-semibold truncate" style={{ color: "var(--powder-ink)" }}>
                  {m.available === false ? "Unavailable" : m.status}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
};
