'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowRight,
  Package,
  Receipt,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react';
import { StudioShell } from '@/components/studio/StudioShell';
import { getOrders, getProducts } from '@/lib/data';
import { subscribeToTable } from '@/lib/supabase';
import {
  buildThreeYearBiFacts,
  getCoupons,
  getCustomerRewards,
  getInventoryMovements,
  getProductSku,
  getReturnDamages,
  getSecurityLogs,
  getShippingZones,
  getSupportTickets,
} from '@/lib/admin-data';
import { Order, Product, SupportTicket } from '@/lib/types';
import { formatCompactCurrency, formatCurrency } from '@/lib/format';

const CAT_COLORS = ['#C87D65', '#E6B8BE', '#7F8E7B', '#D9C4A3', '#8E7364'];

export default function StudioDashboardPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [moduleStats, setModuleStats] = useState<{
    key: string;
    label: string;
    href: string;
    metric: string;
    sub: string;
  }[]>([]);
  const [loading, setLoading] = useState(true);

  const loadAll = async () => {
    setLoading(true);
    const [prodRes, ordRes, tktRes, mvRes, retRes, cpnRes, rewRes, zoneRes, biRes, logRes] =
      await Promise.allSettled([
        getProducts({ includeDrafts: true, limit: 150 }),
        getOrders(),
        getSupportTickets(),
        getInventoryMovements(),
        getReturnDamages(),
        getCoupons(),
        getCustomerRewards(),
        getShippingZones(),
        buildThreeYearBiFacts(),
        getSecurityLogs(),
      ]);

    const prods = prodRes.status === 'fulfilled' ? prodRes.value.items : [];
    const ords = ordRes.status === 'fulfilled' ? ordRes.value : [];
    const tkts = tktRes.status === 'fulfilled' ? tktRes.value : [];
    setProducts(prods);
    setOrders(ords);
    setTickets(tkts);

    const uniqueCustomers = new Set(ords.map((o) => o.customer_email.toLowerCase())).size;
    const totalUnits = prods.reduce((s, p) => s + p.stock, 0);
    const activeCoupons =
      cpnRes.status === 'fulfilled' ? cpnRes.value.filter((c) => c.status === 'Active').length : 0;
    const pendingReturns =
      retRes.status === 'fulfilled' ? retRes.value.filter((r) => r.status === 'Pending').length : 0;
    const openTkts = tkts.filter((t) => t.status !== 'Resolved').length;
    const totalPoints =
      rewRes.status === 'fulfilled' ? rewRes.value.reduce((s, r) => s + r.points, 0) : 0;
    const biYears =
      biRes.status === 'fulfilled'
        ? Array.from(new Set(biRes.value.map((f) => f.year))).sort()
        : [];

    setModuleStats([
      {
        key: 'products',
        label: 'Products',
        href: '/studio/products',
        metric: prodRes.status === 'fulfilled' ? `${prods.length} SKUs` : 'Unavailable',
        sub: prodRes.status === 'fulfilled' ? `${prods.filter((p) => p.status === 'active').length} live on store` : 'Check query',
      },
      {
        key: 'inventory',
        label: 'Inventory',
        href: '/studio/inventory',
        metric: prodRes.status === 'fulfilled' ? `${totalUnits} units` : 'Unavailable',
        sub: mvRes.status === 'fulfilled' ? `${mvRes.value.length} movements` : 'Unavailable',
      },
      {
        key: 'orders',
        label: 'Orders',
        href: '/studio/orders',
        metric: ordRes.status === 'fulfilled' ? `${ords.length}` : 'Unavailable',
        sub: ordRes.status === 'fulfilled' ? `${ords.filter((o) => o.status === 'pending').length} pending` : 'Unavailable',
      },
      {
        key: 'shipping',
        label: 'Shipping',
        href: '/studio/shipping',
        metric: zoneRes.status === 'fulfilled' ? `${zoneRes.value.filter((z) => z.is_active).length} zones` : 'Unavailable',
        sub: zoneRes.status === 'fulfilled' ? `${zoneRes.value.length} PH regions configured` : 'Unavailable',
      },
      {
        key: 'coupons',
        label: 'Coupons',
        href: '/studio/coupons',
        metric: cpnRes.status === 'fulfilled' ? `${activeCoupons} active` : 'Unavailable',
        sub: cpnRes.status === 'fulfilled' ? `${cpnRes.value.length} total vouchers` : 'Unavailable',
      },
      {
        key: 'customers',
        label: 'Customers',
        href: '/studio/customers',
        metric: ordRes.status === 'fulfilled' ? `${uniqueCustomers}` : 'Unavailable',
        sub: 'Unique order emails',
      },
      {
        key: 'rewards',
        label: 'Rewards & Credits',
        href: '/studio/rewards',
        metric: rewRes.status === 'fulfilled' ? `${totalPoints.toLocaleString('en-PH')} pts` : 'Unavailable',
        sub: rewRes.status === 'fulfilled' ? `${rewRes.value.length} members` : 'Unavailable',
      },
      {
        key: 'support',
        label: 'Service Desk',
        href: '/studio/support',
        metric: tktRes.status === 'fulfilled' ? `${openTkts} open` : 'Unavailable',
        sub: retRes.status === 'fulfilled' ? `${pendingReturns} pending returns` : 'Unavailable',
      },
      {
        key: 'reports',
        label: 'Reports',
        href: '/studio/reports',
        metric: biRes.status === 'fulfilled' ? `${biRes.value.length} rows` : 'Unavailable',
        sub: biYears.length ? `${biYears[0]}–${biYears[biYears.length - 1]}` : 'No data',
      },
      {
        key: 'olap',
        label: 'Analytics OLAP',
        href: '/studio/olap',
        metric: biRes.status === 'fulfilled' ? `${biYears.length} yrs` : 'Unavailable',
        sub: 'Interactive pivot cube',
      },
      {
        key: 'settings',
        label: 'Settings & Admin',
        href: '/studio/security',
        metric: logRes.status === 'fulfilled' ? `${logRes.value.length} events` : 'Unavailable',
        sub: 'Audit & lockout trail',
      },
    ]);
    setLoading(false);
  };

  useEffect(() => {
    loadAll();
    const unsubO = subscribeToTable('orders', loadAll);
    const unsubP = subscribeToTable('products', loadAll);
    return () => {
      unsubO();
      unsubP();
    };
  }, []);

  const completedOrders = useMemo(
    () => orders.filter((o) => o.status === 'paid' || o.status === 'fulfilled'),
    [orders]
  );

  const totalRevenue = useMemo(
    () => completedOrders.reduce((s, o) => s + o.total, 0),
    [completedOrders]
  );

  const aov = completedOrders.length
    ? Math.round(totalRevenue / completedOrders.length)
    : 0;

  const lowStockList = useMemo(
    () => products.filter((p) => p.stock <= (p.reorder_point ?? 10)),
    [products]
  );

  const pendingOrdersList = useMemo(
    () => orders.filter((o) => o.status === 'pending'),
    [orders]
  );

  const openTicketsList = useMemo(
    () => tickets.filter((t) => t.status !== 'Resolved'),
    [tickets]
  );

  // Weekly Sales Performance (Column Chart)
  const weeklyData = useMemo(() => {
    const map: Record<string, { week: string; revenue: number; orders: number }> = {};
    const sorted = [...completedOrders].sort((a, b) =>
      a.order_date.localeCompare(b.order_date)
    );
    for (const o of sorted) {
      const d = new Date(o.order_date);
      const yr = d.getFullYear();
      const firstJan = new Date(yr, 0, 1);
      const wk = Math.ceil(((d.getTime() - firstJan.getTime()) / 86400000 + firstJan.getDay() + 1) / 7);
      const label = `W${String(wk).padStart(2, '0')}`;
      if (!map[label]) map[label] = { week: label, revenue: 0, orders: 0 };
      map[label].revenue += o.total;
      map[label].orders += 1;
    }
    return Object.values(map).slice(-10);
  }, [completedOrders]);

  // Last 30 Days Daily Revenue (Line/Area Chart)
  const dailyTrend = useMemo(() => {
    const byDay: Record<string, number> = {};
    for (const o of completedOrders) {
      byDay[o.order_date] = (byDay[o.order_date] || 0) + o.total;
    }
    return Object.entries(byDay)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-30)
      .map(([date, revenue]) => ({
        date: date.slice(5),
        revenue,
      }));
  }, [completedOrders]);

  // Sales by Category (Donut Chart)
  const categoryMix = useMemo(() => {
    const map: Record<string, number> = {};
    for (const o of completedOrders) {
      for (const it of o.items) {
        const cat = it.category.charAt(0).toUpperCase() + it.category.slice(1);
        map[cat] = (map[cat] || 0) + it.line_total;
      }
    }
    return Object.entries(map)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [completedOrders]);

  // Top Products Horizontal Bar Chart
  const topProducts = useMemo(() => {
    const map: Record<string, { name: string; revenue: number; units: number }> = {};
    for (const o of completedOrders) {
      for (const it of o.items) {
        if (!map[it.name]) map[it.name] = { name: it.name, revenue: 0, units: 0 };
        map[it.name].revenue += it.line_total;
        map[it.name].units += it.quantity;
      }
    }
    return Object.values(map)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6);
  }, [completedOrders]);

  const recentOrders = useMemo(
    () =>
      [...orders]
        .sort((a, b) => b.order_date.localeCompare(a.order_date))
        .slice(0, 6),
    [orders]
  );

  const statusPillStyle = (s: Order['status']) => {
    switch (s) {
      case 'fulfilled':
        return 'border-alabaster/30 text-alabaster bg-alabaster/10';
      case 'paid':
        return 'border-sage/50 text-sage bg-sage/10';
      case 'pending':
        return 'border-[#E6B8BE]/50 text-[#E6B8BE] bg-[#E6B8BE]/10';
      case 'refunded':
        return 'border-terracotta/50 text-terracotta bg-terracotta/10';
      default:
        return 'border-red-400/50 text-red-300 bg-red-900/20';
    }
  };

  return (
    <StudioShell>
      <div className="flex flex-col gap-6 max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-alabaster/15 pb-5 animate-fade-up">
          <div>
            <span className="text-[9px] uppercase tracking-[0.26em] text-terracotta block mb-1 font-semibold">
              2026 LIVE OPERATIONS
            </span>
            <h1 className="display text-3xl md:text-4xl text-alabaster">
              Atelier Dashboard
            </h1>
            <p className="text-[12px] text-alabaster/55 mt-1">
              Live commercial metrics from Fitte Supabase orders, inventory, and Manila dispatch queues.
            </p>
          </div>
          <button
            type="button"
            onClick={loadAll}
            className="border border-alabaster/25 px-4 py-2 text-[10px] uppercase tracking-[0.22em] text-alabaster/80 hover:border-terracotta hover:text-terracotta flex items-center gap-2 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Sync live</span>
          </button>
        </div>

        {/* 4 KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 bg-alabaster/15 gap-px border border-alabaster/15 animate-fade-up">
          <div className="bg-espresso p-5 hover:bg-alabaster/[0.03] transition-colors">
            <div className="flex items-center justify-between text-[9px] uppercase tracking-[0.2em] text-alabaster/45 mb-2">
              <span>Total Revenue</span>
              <TrendingUp className="w-3.5 h-3.5 text-terracotta" />
            </div>
            <div className="display text-3xl text-alabaster mb-1">
              {formatCurrency(totalRevenue)}
            </div>
            <p className="text-[11px] text-alabaster/45">
              Paid + fulfilled orders
            </p>
          </div>

          <div className="bg-espresso p-5 hover:bg-alabaster/[0.03] transition-colors">
            <div className="flex items-center justify-between text-[9px] uppercase tracking-[0.2em] text-alabaster/45 mb-2">
              <span>Total Orders</span>
              <Receipt className="w-3.5 h-3.5 text-[#E6B8BE]" />
            </div>
            <div className="display text-3xl text-alabaster mb-1">
              {completedOrders.length}
            </div>
            <p className="text-[11px] text-alabaster/45">
              {pendingOrdersList.length} pending confirmation
            </p>
          </div>

          <div className="bg-espresso p-5 hover:bg-alabaster/[0.03] transition-colors">
            <div className="flex items-center justify-between text-[9px] uppercase tracking-[0.2em] text-alabaster/45 mb-2">
              <span>Average Order Value</span>
              <ShoppingBag className="w-3.5 h-3.5 text-sage" />
            </div>
            <div className="display text-3xl text-alabaster mb-1">
              {formatCurrency(aov)}
            </div>
            <p className="text-[11px] text-alabaster/45">
              Across {orders.length} all-status orders
            </p>
          </div>

          <div className="bg-espresso p-5 hover:bg-alabaster/[0.03] transition-colors">
            <div className="flex items-center justify-between text-[9px] uppercase tracking-[0.2em] text-alabaster/45 mb-2">
              <span>Active / Low-Stock SKUs</span>
              <Package className="w-3.5 h-3.5 text-terracotta" />
            </div>
            <div className="display text-3xl text-alabaster mb-1">
              {products.filter((p) => p.status === 'active').length}{' '}
              <span className="text-terracotta text-xl">
                / {lowStockList.length} low
              </span>
            </div>
            <p className="text-[11px] text-alabaster/45">
              {products.length} catalog SKUs total
            </p>
          </div>
        </div>

        {/* Charts Row 1: Weekly Column + Last 30 Days Line */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="border border-alabaster/15 bg-espresso p-5 animate-fade-up">
            <div className="flex justify-between items-center mb-4">
              <div>
                <span className="text-[10px] uppercase tracking-[0.2em] text-alabaster/45 block">
                  Weekly Sales Performance
                </span>
                <h2 className="display text-xl text-alabaster">
                  Revenue by Week
                </h2>
              </div>
              <span className="text-[10px] text-terracotta uppercase tracking-wider">
                {weeklyData.length} weeks
              </span>
            </div>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyData}>
                  <CartesianGrid vertical={false} stroke="rgba(248,245,240,0.08)" />
                  <XAxis dataKey="week" stroke="rgba(248,245,240,0.45)" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="rgba(248,245,240,0.45)" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v) => formatCompactCurrency(Number(v))} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#2C221E', borderColor: 'rgba(248,245,240,0.2)', fontSize: '12px', color: '#F8F5F0' }}
                    formatter={(value) => [formatCurrency(Number(value ?? 0)), 'Revenue']}
                  />
                  <Bar dataKey="revenue" fill="#C87D65" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="border border-alabaster/15 bg-espresso p-5 animate-fade-up">
            <div className="flex justify-between items-center mb-4">
              <div>
                <span className="text-[10px] uppercase tracking-[0.2em] text-alabaster/45 block">
                  Sales Trend — Last 30 Entries
                </span>
                <h2 className="display text-xl text-alabaster">
                  Daily Revenue Curve
                </h2>
              </div>
              <span className="text-[10px] text-[#E6B8BE] uppercase tracking-wider">
                ₱ Live Curve
              </span>
            </div>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailyTrend}>
                  <defs>
                    <linearGradient id="dashTerracotta" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#C87D65" stopOpacity={0.5} />
                      <stop offset="100%" stopColor="#C87D65" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke="rgba(248,245,240,0.08)" />
                  <XAxis dataKey="date" stroke="rgba(248,245,240,0.45)" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="rgba(248,245,240,0.45)" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v) => formatCompactCurrency(Number(v))} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#2C221E', borderColor: 'rgba(248,245,240,0.2)', fontSize: '12px', color: '#F8F5F0' }}
                    formatter={(value) => [formatCurrency(Number(value ?? 0)), 'Daily Sales']}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#C87D65" strokeWidth={1.6} fill="url(#dashTerracotta)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Charts Row 2: Category Donut + Top Products Horizontal Bar */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="border border-alabaster/15 bg-espresso p-5">
            <span className="text-[10px] uppercase tracking-[0.2em] text-alabaster/45 block">
              Sales by Category
            </span>
            <h2 className="display text-xl text-alabaster mb-3">
              Fitte Collection Share
            </h2>
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryMix}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={48}
                    outerRadius={78}
                    paddingAngle={2}
                  >
                    {categoryMix.map((_, idx) => (
                      <Cell key={idx} fill={CAT_COLORS[idx % CAT_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: '#2C221E', borderColor: 'rgba(248,245,240,0.2)', fontSize: '12px', color: '#F8F5F0' }}
                    formatter={(value) => formatCurrency(Number(value ?? 0))}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-1.5 mt-2 border-t border-alabaster/10 pt-3">
              {categoryMix.map((c, idx) => (
                <div key={c.name} className="flex items-center justify-between text-[11px]">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 shrink-0" style={{ backgroundColor: CAT_COLORS[idx % CAT_COLORS.length] }} />
                    <span className="text-alabaster/80">{c.name}</span>
                  </div>
                  <span className="tabular-nums text-alabaster/65">{formatCurrency(c.value)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-2 border border-alabaster/15 bg-espresso p-5">
            <span className="text-[10px] uppercase tracking-[0.2em] text-alabaster/45 block">
              Top Products
            </span>
            <h2 className="display text-xl text-alabaster mb-3">
              Best-Selling SKUs by Revenue
            </h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topProducts} layout="vertical" margin={{ left: 10, right: 20 }}>
                  <CartesianGrid horizontal={false} stroke="rgba(248,245,240,0.08)" />
                  <XAxis type="number" stroke="rgba(248,245,240,0.45)" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v) => formatCompactCurrency(Number(v))} />
                  <YAxis type="category" dataKey="name" width={150} stroke="rgba(248,245,240,0.75)" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#2C221E', borderColor: 'rgba(248,245,240,0.2)', fontSize: '12px', color: '#F8F5F0' }}
                    formatter={(value) => [formatCurrency(Number(value ?? 0)), 'Revenue']}
                  />
                  <Bar dataKey="revenue" fill="#E6B8BE" radius={[0, 2, 2, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Bottom Row: Needs Attention Panel + Recent Orders Feed */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Needs Attention / Low Stock Panel */}
          <div className="border border-alabaster/15 bg-espresso p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-alabaster/15 pb-3 mb-4">
                <div>
                  <span className="text-[10px] uppercase tracking-[0.2em] text-terracotta block">
                    ACTION QUEUE
                  </span>
                  <h2 className="display text-xl text-alabaster">Needs Attention</h2>
                </div>
                <Link
                  href="/studio/inventory"
                  className="border border-terracotta text-terracotta hover:bg-terracotta hover:text-alabaster px-3 py-1.5 text-[10px] uppercase tracking-wider flex items-center gap-1.5 transition-colors"
                >
                  <span>View Inventory</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>

              <div className="space-y-3 text-[12px]">
                {lowStockList.map((p) => (
                  <div key={p.id} className="p-3 border border-alabaster/15 bg-alabaster/[0.03] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <AlertTriangle className="w-4 h-4 text-terracotta shrink-0" />
                      <div className="min-w-0">
                        <p className="font-medium text-alabaster truncate">{p.name}</p>
                        <p className="text-[10px] text-alabaster/50 font-mono">{getProductSku(p)} · Reorder &lt; {p.reorder_point ?? 10}</p>
                      </div>
                    </div>
                    <span className="text-terracotta font-medium tabular-nums shrink-0">
                      {p.stock === 0 ? 'Sold out' : `${p.stock} left`}
                    </span>
                  </div>
                ))}

                {pendingOrdersList.slice(0, 2).map((o) => (
                  <Link
                    key={o.id}
                    href="/studio/orders"
                    className="p-3 border border-[#E6B8BE]/30 bg-[#E6B8BE]/[0.05] flex items-center justify-between gap-3 hover:border-[#E6B8BE] transition-colors"
                  >
                    <div>
                      <p className="font-medium text-alabaster">Pending Order {o.order_number}</p>
                      <p className="text-[11px] text-alabaster/55">{o.customer_name} · {o.payment_method.replace(/_/g, ' ')}</p>
                    </div>
                    <span className="text-[#E6B8BE] tabular-nums">{formatCurrency(o.total)}</span>
                  </Link>
                ))}

                {openTicketsList.slice(0, 2).map((t) => (
                  <Link
                    key={t.id}
                    href="/studio/support"
                    className="p-3 border border-alabaster/15 flex items-center justify-between gap-3 hover:border-terracotta transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-alabaster truncate">Open Ticket: {t.subject}</p>
                      <p className="text-[11px] text-alabaster/55">{t.customer_name} · {t.priority} priority</p>
                    </div>
                    <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 border border-alabaster/25 text-alabaster/75 shrink-0">
                      {t.status}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* Recent Orders Feed */}
          <div className="border border-alabaster/15 bg-espresso p-5">
            <div className="flex items-center justify-between border-b border-alabaster/15 pb-3 mb-4">
              <div>
                <span className="text-[10px] uppercase tracking-[0.2em] text-alabaster/45 block">
                  LIVE STREAM
                </span>
                <h2 className="display text-xl text-alabaster">Recent Orders</h2>
              </div>
              <Link
                href="/studio/orders"
                className="text-[10px] uppercase tracking-wider text-terracotta hover:underline flex items-center gap-1"
              >
                <span>All Orders</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            <div className="divide-y divide-alabaster/10">
              {recentOrders.map((o) => (
                <div key={o.id} className="py-3 flex items-center justify-between gap-3 text-[12px] hover:bg-alabaster/[0.02] px-1 transition-colors">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-alabaster font-medium">{o.order_number}</span>
                      <span className="text-[10px] text-alabaster/45">{o.order_date}</span>
                    </div>
                    <p className="text-alabaster/70 truncate">
                      {o.customer_name} &middot;{' '}
                      <span className="uppercase text-[10px] text-alabaster/50">
                        {o.payment_method.replace(/_/g, ' ')}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className={`px-2 py-0.5 border text-[9px] uppercase tracking-wider ${statusPillStyle(o.status)}`}>
                      {o.status}
                    </span>
                    <span className="tabular-nums font-medium text-alabaster w-20 text-right">
                      {formatCurrency(o.total)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* All Studio Modules Compact Summary Grid */}
        {moduleStats.length > 0 && (
          <section className="border border-alabaster/15 bg-espresso p-5">
            <div className="flex items-center justify-between border-b border-alabaster/15 pb-3 mb-4">
              <div>
                <span className="text-[10px] uppercase tracking-[0.2em] text-terracotta block">
                  SYSTEM OVERVIEW
                </span>
                <h2 className="display text-xl text-alabaster">All Studio Modules</h2>
              </div>
              <span className="text-[10px] uppercase tracking-wider text-alabaster/45">
                {moduleStats.length} active modules
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 bg-alabaster/15 gap-px border border-alabaster/15">
              {moduleStats.map((m) => (
                <Link
                  key={m.key}
                  href={m.href}
                  className="bg-espresso p-3.5 hover:bg-alabaster/[0.05] transition-colors flex flex-col justify-between gap-1.5"
                >
                  <span className="text-[9.5px] uppercase tracking-[0.2em] text-alabaster/55">
                    {m.label}
                  </span>
                  <span className="display text-xl text-alabaster leading-none">
                    {m.metric}
                  </span>
                  <span className="text-[10.5px] text-terracotta inline-flex items-center gap-1">
                    {m.sub} <ArrowRight className="w-2.5 h-2.5" />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </StudioShell>
  );
}
