import React, { useMemo, useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  Search,
  X,
  Plus,
  Edit3,
  Trash2,
  Eye,
  EyeOff,
  AlertTriangle,
  Download,
  Printer,
  Check,
  Send,
  RefreshCw,
  MoreVertical,
  Mail,
  ShieldCheck,
  Package,
  ArrowUpRight,
  Boxes,
  ShoppingBag,
  RotateCcw,
  Sparkles,
  Tag,
  Users,
  Truck,
  MessageSquare,
  Database,
  BarChart3,
  Shield,
  Star,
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
import {
  Product,
  Order,
  Coupon,
  User,
  SupportTicket,
  InventoryMovement,
  ReturnDamage,
  FactSales,
  ShippingZone,
  HqRestockNote,
  SecurityLog,
} from '../../../types';
import { CATEGORIES, PH_17_REGIONS } from '../../../data/allureData';
import { formatPrice, formatDateTime, getAvailableYears, formatYearRange, getManilaYear } from '../../../lib/formatters';
import { getEffectivePaymentState, parseOrderPaymentMeta } from '../../../lib/paymentMeta';
import { downloadCSV, ALLURE_PALETTE } from './csvHelpers';
import { supabase } from '../../../lib/supabase';

/* =========================================================================
   1. DASHBOARD MODULE (Compact Executive Overview of All 11 Modules · 2026)
   ========================================================================= */
export const DashboardModule: React.FC<{
  facts: FactSales[];
  orders: Order[];
  products: Product[];
  tickets: SupportTicket[];
  returnDamages?: ReturnDamage[];
  coupons?: Coupon[];
  customers?: User[];
  shippingZones?: ShippingZone[];
  securityLogs?: SecurityLog[];
  onJumpInventory: () => void;
  onNavigateModule?: (moduleId: string) => void;
  onSelectOrder: (o: Order) => void;
}> = ({
  facts,
  orders,
  products,
  tickets,
  returnDamages = [],
  coupons = [],
  customers = [],
  shippingZones = [],
  securityLogs = [],
  onJumpInventory,
  onNavigateModule,
  onSelectOrder,
}) => {
  const go = (moduleId: string) => {
    if (onNavigateModule) onNavigateModule(moduleId);
    else if (moduleId === 'inventory') onJumpInventory();
  };

  // Active period year derived dynamically from Asia/Manila time & data
  const activeYear = useMemo(() => {
    const years = getAvailableYears([...facts.map(f => f.year), ...orders.map(o => o.placed_at)]);
    const nowYear = getManilaYear();
    return facts.some(f => Number(f.year) === nowYear) || orders.some(o => o.placed_at && getManilaYear(o.placed_at) === nowYear)
      ? nowYear
      : years[0];
  }, [facts, orders]);

  const facts2026 = useMemo(() => facts.filter(f => Number(f.year) === activeYear), [facts, activeYear]);
  const orders2026 = useMemo(
    () => orders.filter(o => !o.placed_at || getManilaYear(o.placed_at) === activeYear),
    [orders, activeYear]
  );

  const totalRevenue = useMemo(
    () => facts2026.reduce((a, f) => a + Number(f.sales_amount || 0), 0),
    [facts2026]
  );
  const totalUnits2026 = useMemo(
    () => facts2026.reduce((a, f) => a + Number(f.quantity_sold || 0), 0),
    [facts2026]
  );
  const totalOrdersCount = useMemo(
    () => new Set(facts2026.map(f => f.order_number)).size,
    [facts2026]
  );
  const aov = totalOrdersCount > 0 ? Math.round(totalRevenue / totalOrdersCount) : 0;

  // Inventory & Products
  const lowStockList = useMemo(
    () => products.filter(p => p.stock > 0 && p.stock <= (p.reorder_level || 10)),
    [products]
  );
  const outOfStockList = useMemo(() => products.filter(p => p.stock <= 0), [products]);
  const restockCount = lowStockList.length + outOfStockList.length;
  const liveProductCount = useMemo(
    () => products.filter(p => p.status === 'active').length,
    [products]
  );
  const draftProductCount = useMemo(
    () => products.filter(p => p.status !== 'active').length,
    [products]
  );

  // Orders & Payments
  const pendingOrdersCount = useMemo(
    () => orders.filter(o => o.status === 'Pending' || o.status === 'Placed').length,
    [orders]
  );
  const awaitingPaymentCount = useMemo(
    () =>
      orders.filter(o => {
        const pm = (o.payment_method || '').toLowerCase();
        const isOnline = pm.includes('gcash') || pm.includes('card') || pm.includes('bank') || pm.includes('maya');
        return isOnline && o.mop_verified !== 'Verified' && o.mop_verified !== 'Rejected' && o.status !== 'Cancelled';
      }).length,
    [orders]
  );

  // Returns & Damages
  const pendingReturnsCount = useMemo(
    () => returnDamages.filter(r => r.status === 'Pending').length,
    [returnDamages]
  );

  // Coupons (Active + expiring <= 7 days)
  const nowTs = Date.now();
  const activeCouponsCount = useMemo(
    () => coupons.filter(c => c.status === 'Active').length,
    [coupons]
  );
  const expiringSoonCouponsCount = useMemo(
    () =>
      coupons.filter(c => {
        if (c.status !== 'Active' || !c.expiry_date) return false;
        const exp = new Date(c.expiry_date).getTime();
        const diffDays = (exp - nowTs) / (1000 * 60 * 60 * 24);
        return diffDays >= 0 && diffDays <= 7;
      }).length,
    [coupons, nowTs]
  );

  // Customers & VIP
  const vipCustomerCount = useMemo(
    () => customers.filter(c => c.tier === 'Plum' || c.segment === 'VIP').length,
    [customers]
  );

  // Shipping (18 official PSGC regions)
  const configuredRegionsCount = useMemo(() => {
    const active = shippingZones.filter(z => z.is_active !== false);
    return active.length > 0 ? active.length : PH_17_REGIONS.length;
  }, [shippingZones]);
  const missingRegionCount = Math.max(0, PH_17_REGIONS.length - configuredRegionsCount);

  // Service Desk
  const openTicketsCount = useMemo(
    () => tickets.filter(t => t.status !== 'Resolved').length,
    [tickets]
  );

  // Analytics top category & compact trend
  const categoryBreakdown = useMemo(() => {
    const map: Record<string, number> = {};
    facts2026.forEach(f => {
      map[f.category] = (map[f.category] || 0) + Number(f.sales_amount || 0);
    });
    return Object.entries(map)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [facts2026]);
  const topCategory = categoryBreakdown[0] || null;
  const topCategoryShare =
    topCategory && totalRevenue > 0
      ? Math.round((topCategory.value / totalRevenue) * 100)
      : 0;

  const monthlyTrend = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const map: Record<string, number> = {};
    months.forEach(m => { map[m] = 0; });
    facts2026.forEach(f => {
      const m = months.includes(String(f.month))
        ? String(f.month)
        : months[(Number(f.month) || 1) - 1] || 'Jan';
      map[m] = (map[m] || 0) + Number(f.sales_amount || 0);
    });
    return months.map(m => ({ month: m, revenue: map[m] }));
  }, [facts2026]);

  const latestLog = securityLogs[0] || null;

  const attentionItems = [
    { id: 'pending-ord', label: 'Pending Orders', count: pendingOrdersCount, module: 'orders' },
    { id: 'await-pay', label: 'Payments to Verify', count: awaitingPaymentCount, module: 'orders' },
    { id: 'restock', label: 'Low / Out of Stock', count: restockCount, module: 'inventory' },
    { id: 'returns', label: 'Pending Returns', count: pendingReturnsCount, module: 'returns' },
    { id: 'tickets', label: 'Open Inquiries', count: openTicketsCount, module: 'service' },
    { id: 'expiring', label: 'Vouchers ≤ 7d', count: expiringSoonCouponsCount, module: 'coupons' },
  ];

  const moduleCards: {
    id: string;
    title: string;
    icon: React.ComponentType<{ className?: string }>;
    primary: string;
    secondary: string;
    urgent?: boolean;
    cta: string;
  }[] = [
    {
      id: 'inventory',
      title: 'Inventory & Stock',
      icon: Boxes,
      primary: `${lowStockList.length} low`,
      secondary: `${outOfStockList.length} out of stock`,
      urgent: restockCount > 0,
      cta: 'Open',
    },
    {
      id: 'orders',
      title: 'Orders & Transactions',
      icon: ShoppingBag,
      primary: `${pendingOrdersCount} pending`,
      secondary: `${awaitingPaymentCount} awaiting verification`,
      urgent: pendingOrdersCount > 0 || awaitingPaymentCount > 0,
      cta: 'Open',
    },
    {
      id: 'returns',
      title: 'Returns & Damages',
      icon: RotateCcw,
      primary: `${pendingReturnsCount} awaiting review`,
      secondary: `${returnDamages.length} total logged`,
      urgent: pendingReturnsCount > 0,
      cta: 'Open',
    },
    {
      id: 'products',
      title: 'Products & Catalog',
      icon: Sparkles,
      primary: `${liveProductCount} live`,
      secondary: `${draftProductCount} draft / hidden`,
      cta: 'Manage',
    },
    {
      id: 'coupons',
      title: 'Coupons & Vouchers',
      icon: Tag,
      primary: `${activeCouponsCount} active`,
      secondary: `${expiringSoonCouponsCount} expiring ≤ 7d`,
      urgent: expiringSoonCouponsCount > 0,
      cta: 'Manage',
    },
    {
      id: 'customers',
      title: 'Customers & Rewards',
      icon: Users,
      primary: `${customers.length} customers`,
      secondary: `${vipCustomerCount} VIP / Plum`,
      cta: 'View',
    },
    {
      id: 'shipping',
      title: 'Shipping',
      icon: Truck,
      primary: `${configuredRegionsCount} / ${PH_17_REGIONS.length} regions`,
      secondary: missingRegionCount > 0 ? `${missingRegionCount} need rate` : 'All PSGC zones active',
      urgent: missingRegionCount > 0,
      cta: 'Rates',
    },
    {
      id: 'service',
      title: 'Service Desk',
      icon: MessageSquare,
      primary: `${openTicketsCount} open`,
      secondary: `${tickets.length} total tickets`,
      urgent: openTicketsCount > 0,
      cta: 'Inbox',
    },
    {
      id: 'olap',
      title: 'Analytics',
      icon: Database,
      primary: topCategory ? topCategory.name : `No ${activeYear} data`,
      secondary: topCategory ? `${topCategoryShare}% of ${activeYear} revenue` : '0 facts loaded',
      cta: 'Cube',
    },
    {
      id: 'reports',
      title: 'Reports',
      icon: BarChart3,
      primary: formatPrice(totalRevenue),
      secondary: `${totalUnits2026} units sold (${activeYear})`,
      cta: 'Export',
    },
    {
      id: 'security',
      title: 'Settings & Admin',
      icon: Shield,
      primary: `${securityLogs.length} audit logs`,
      secondary: latestLog ? latestLog.event : 'No recent alerts',
      cta: 'Logs',
    },
  ];

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
      {/* Compact Plum Hero + 4 Primary KPIs */}
      <div className="rounded-[24px] bg-gradient-to-r from-[#702044] via-[#4E122D] to-[#3a0c20] px-5 py-4 sm:px-6 sm:py-5 text-[#FFF7FB] shadow-soft">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <span className="label-caps text-[#F6B4CE]">{activeYear} Live Operations</span>
            <h2 className="font-heading text-2xl font-medium leading-tight">Executive Overview</h2>
          </div>
          <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-body text-[10.5px] text-white/85">
            Period: Jan – Dec {activeYear}
          </span>
        </div>

        <div className="mt-3.5 grid grid-cols-2 lg:grid-cols-4 gap-3 pt-3.5 border-t border-white/15">
          <div>
            <p className="text-[10.5px] uppercase tracking-wider text-[#FFF7FB]/65">Revenue ({activeYear})</p>
            <p className="mt-0.5 font-heading text-xl sm:text-2xl font-semibold tabular-nums">
              {formatPrice(totalRevenue)}
            </p>
          </div>
          <div>
            <p className="text-[10.5px] uppercase tracking-wider text-[#FFF7FB]/65">Orders ({activeYear})</p>
            <p className="mt-0.5 font-heading text-xl sm:text-2xl font-semibold tabular-nums">
              {totalOrdersCount}
            </p>
          </div>
          <div>
            <p className="text-[10.5px] uppercase tracking-wider text-[#FFF7FB]/65">Avg Order Value ({activeYear})</p>
            <p className="mt-0.5 font-heading text-xl sm:text-2xl font-semibold tabular-nums">
              {formatPrice(aov)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => go('inventory')}
            className="text-left rounded-xl px-2 -mx-2 py-0.5 hover:bg-white/10 transition-colors"
          >
            <p className="text-[10.5px] uppercase tracking-wider text-[#FFF7FB]/65">Needs Restock</p>
            <p className="mt-0.5 font-heading text-xl sm:text-2xl font-semibold tabular-nums text-[#F6B4CE]">
              {restockCount}{' '}
              <span className="font-body text-[11px] font-normal text-white/75">
                ({outOfStockList.length} out)
              </span>
            </p>
          </button>
        </div>
      </div>

      {/* Actionable Needs Attention Strip */}
      <div className="rounded-[20px] border border-[#702044]/12 bg-white px-4 py-3 shadow-xs">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <h3 className="flex items-center gap-1.5 font-heading text-sm font-semibold text-[#702044]">
            <AlertTriangle className="h-3.5 w-3.5 text-[#E86A9B]" />
            Needs Attention
          </h3>
          <span className="font-body text-[10.5px] text-[#702044]/55">Click any item to open module</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {attentionItems.map(item => {
            const urgent = item.count > 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => go(item.module)}
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-all ${
                  urgent
                    ? 'border-[#E86A9B]/35 bg-[#FDF0F6] hover:border-[#702044]/40'
                    : 'border-[#702044]/10 bg-[#FFF7FB]/60 hover:border-[#702044]/25'
                }`}
              >
                <span className="min-w-0 truncate font-body text-[11px] font-medium text-[#702044]/85">
                  {item.label}
                </span>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 font-body text-[10.5px] font-bold tabular-nums ${
                    urgent ? 'bg-[#702044] text-[#FFF7FB]' : 'bg-[#702044]/10 text-[#702044]/60'
                  }`}
                >
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 11-Module Executive Overview Grid (compact, zero dead whitespace) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {moduleCards.map(card => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => go(card.id)}
              className={`group flex flex-col justify-between rounded-[18px] border p-3.5 text-left transition-all hover:shadow-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E86A9B] ${
                card.urgent
                  ? 'border-[#E86A9B]/35 bg-[#FFFDF9] hover:border-[#702044]/40'
                  : 'border-[#702044]/10 bg-white hover:border-[#702044]/30'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#FDF0F6] text-[#702044]">
                  <Icon className="h-4 w-4" />
                </span>
                <span className="inline-flex items-center gap-0.5 font-body text-[10.5px] font-semibold text-[#702044]/55 group-hover:text-[#E86A9B]">
                  {card.cta}
                  <ArrowUpRight className="h-3 w-3" />
                </span>
              </div>
              <div className="mt-2.5 min-w-0">
                <p className="font-body text-[10.5px] font-semibold uppercase tracking-wider text-[#702044]/55 truncate">
                  {card.title}
                </p>
                <p className="mt-0.5 font-heading text-lg font-semibold text-[#702044] leading-snug truncate">
                  {card.primary}
                </p>
                <p
                  className={`font-body text-[11px] truncate ${
                    card.urgent ? 'font-medium text-[#E86A9B]' : 'text-[#702044]/60'
                  }`}
                >
                  {card.secondary}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Compact Visual Row: 2026 Monthly Trend + Recent Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.3fr_1fr] gap-3">
        <div className="rounded-[20px] border border-[#702044]/10 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2 mb-2">
            <h3 className="font-heading text-base font-semibold text-[#702044]">{activeYear} Monthly Sales Trend</h3>
            <button
              type="button"
              onClick={() => go('olap')}
              className="font-body text-[11px] font-semibold text-[#E86A9B] hover:text-[#702044]"
            >
              Open Analytics →
            </button>
          </div>
          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#702044" strokeOpacity={0.08} />
                <XAxis dataKey="month" stroke="#702044" fontSize={10} />
                <YAxis stroke="#702044" fontSize={10} width={44} tickFormatter={v => `₱${Math.round(v / 1000)}k`} />
                <Tooltip formatter={(v: any) => formatPrice(Number(v))} />
                <Line type="monotone" dataKey="revenue" stroke="#702044" strokeWidth={2.2} dot={{ r: 2.5, fill: '#E86A9B' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-[20px] border border-[#702044]/10 bg-white p-4 shadow-xs flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-2">
            <h3 className="font-heading text-base font-semibold text-[#702044]">Recent Orders ({activeYear})</h3>
            <button
              type="button"
              onClick={() => go('orders')}
              className="font-body text-[11px] font-semibold text-[#E86A9B] hover:text-[#702044]"
            >
              View Orders →
            </button>
          </div>
          {orders2026.length === 0 ? (
            <div className="flex flex-1 items-center justify-center rounded-xl bg-[#FFF7FB] px-4 py-6 text-center font-body text-xs text-[#702044]/60">
              No live {activeYear} orders yet — new checkout orders appear here immediately.
            </div>
          ) : (
            <div className="divide-y divide-[#702044]/10 text-xs">
              {orders2026.slice(0, 4).map(o => (
                <button
                  key={o.order_number}
                  type="button"
                  onClick={() => onSelectOrder(o)}
                  className="flex w-full items-center justify-between gap-2 py-2 px-1.5 rounded-lg text-left hover:bg-[#FFF7FB] transition-colors"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-[#702044] truncate">
                      {o.order_number} · {o.customer_name}
                    </p>
                    <p className="text-[10.5px] text-[#702044]/55 truncate">
                      {formatDateTime(o.placed_at)} · {o.payment_method}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="inline-block rounded-full bg-[#FBE4EE] px-2 py-0.5 text-[9.5px] font-semibold text-[#702044]">
                      {o.status}
                    </span>
                    <p className="font-heading text-xs font-bold text-[#702044] tabular-nums">
                      {formatPrice(o.total)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};

/* =========================================================================
   2. PRODUCTS & CATALOG MODULE (Continuous Scrollable + Custom Category)
   ========================================================================= */
export const ProductsCatalogModule: React.FC<{
  products: Product[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onAddNew: () => void;
  onEdit: (p: Product) => void;
  onToggleVisibility: (p: Product) => void;
  onDelete: (id: string) => void;
}> = ({ products, loading, error, onRetry, onAddNew, onEdit, onToggleVisibility, onDelete }) => {
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [priceFilter, setPriceFilter] = useState('All');
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [reviewsModalProduct, setReviewsModalProduct] = useState<Product | null>(null);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewsError, setReviewsError] = useState<string | null>(null);
  const [reviewsData, setReviewsData] = useState<{
    average: number;
    count: number;
    reviews: Array<{
      id: string;
      reviewer_name: string;
      variant?: string;
      rating: number;
      comment?: string;
      status: 'published' | 'pending' | 'hidden';
      verified_purchase?: boolean;
      created_at: string;
    }>;
  } | null>(null);

  const openReviewsModal = async (product: Product) => {
    setReviewsModalProduct(product);
    setReviewsLoading(true);
    setReviewsError(null);
    setReviewsData(null);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;
      const res = await fetch(`/api/reviews?adminProductId=${encodeURIComponent(product.id)}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || `Failed to load reviews (${res.status})`);
      }
      setReviewsData({
        average: Number(json.average || 0),
        count: Number(json.count || 0),
        reviews: Array.isArray(json.reviews) ? json.reviews : [],
      });
    } catch (err: any) {
      setReviewsError(err?.message || 'Unable to load reviews.');
    } finally {
      setReviewsLoading(false);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const dynamicCategories = useMemo(
    () => Array.from(new Set([...CATEGORIES.map(c => c.name), ...products.map(p => p.category)])),
    [products]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter(p => {
      if (catFilter !== 'All' && p.category !== catFilter) return false;
      if (priceFilter === 'under500' && p.price >= 500) return false;
      if (priceFilter === '500to1500' && (p.price < 500 || p.price > 1500)) return false;
      if (priceFilter === 'over1500' && p.price <= 1500) return false;
      if (q && !p.name.toLowerCase().includes(q) && !p.sku.toLowerCase().includes(q) && !p.description.toLowerCase().includes(q))
        return false;
      return true;
    });
  }, [products, query, catFilter, priceFilter]);

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
      <div className="rounded-[28px] bg-white p-5 border border-[#702044]/10 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#702044]/40" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search products, SKU, description… (⌘K)"
            className="h-10 w-full rounded-full border border-[#702044]/15 bg-[#FFF7FB] pl-10 pr-10 text-xs text-[#702044] focus:outline-none focus:border-[#E86A9B]"
          />
          {query && (
            <button onClick={() => setQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#702044]/50 hover:text-[#702044]">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select value={catFilter} onChange={e => setCatFilter(e.target.value)} className="h-10 rounded-full border border-[#702044]/15 px-4 text-[#702044]">
            <option value="All">All Categories</option>
            {dynamicCategories.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select value={priceFilter} onChange={e => setPriceFilter(e.target.value)} className="h-10 rounded-full border border-[#702044]/15 px-4 text-[#702044]">
            <option value="All">All Prices</option>
            <option value="under500">Under ₱500</option>
            <option value="500to1500">₱500 – ₱1,500</option>
            <option value="over1500">Above ₱1,500</option>
          </select>
          <button onClick={onAddNew} className="inline-flex items-center gap-1.5 rounded-full bg-[#702044] px-5 py-2.5 font-semibold text-white hover:bg-[#4E122D]">
            <Plus className="h-4 w-4" /> Add product
          </button>
        </div>
      </div>

      {/* Continuous Scrollable List */}
      <div className="rounded-[28px] bg-white border border-[#702044]/10 shadow-sm overflow-hidden">
        <div className="px-5 py-3 border-b border-[#702044]/10 flex items-center justify-between text-[11px] font-semibold text-[#702044]/65">
          <span>
            {loading
              ? 'Loading live catalog from Supabase…'
              : `Showing ${filtered.length} of ${products.length} database products`}
          </span>
          {onRetry && (
            <button onClick={onRetry} className="inline-flex items-center gap-1 text-[#702044] hover:text-[#E86A9B]">
              <RefreshCw className="h-3 w-3" /> Refresh
            </button>
          )}
        </div>
        {error && (
          <div className="m-4 rounded-2xl border border-[#E86A9B]/40 bg-[#FBE4EE]/60 px-4 py-3 text-xs text-[#702044] flex items-center justify-between gap-3">
            <span>Unable to load live catalog: {error}</span>
            {onRetry && (
              <button onClick={onRetry} className="rounded-full bg-[#702044] px-4 py-1.5 text-[11px] font-semibold text-white">
                Retry
              </button>
            )}
          </div>
        )}
        <div className="max-h-[65vh] overflow-y-auto divide-y divide-[#702044]/10">
          {loading && products.length === 0 && (
            <div className="p-10 text-center text-xs text-[#702044]/60">Loading live products…</div>
          )}
          {!loading && !error && filtered.length === 0 && (
            <div className="p-10 text-center text-xs text-[#702044]/60">
              {products.length === 0
                ? 'No products exist in the database yet. Click "Add product" to create your first item.'
                : 'No products match the current search or filter.'}
            </div>
          )}
          {filtered.map(p => {
            const isLive = p.status !== 'archived' && p.status !== 'draft';
            const stockLabel = p.stock <= 0 ? 'Sold Out' : p.stock <= (p.reorder_level || 10) ? 'Low' : 'In Stock';
            return (
              <div key={p.id} className="p-4 flex flex-wrap items-center justify-between gap-4 hover:bg-[#FFF7FB] transition-colors">
                <div className="flex items-center gap-3.5 min-w-[240px] flex-1">
                  <img src={p.images?.[0]} alt={p.name} className="h-12 w-12 rounded-2xl object-cover bg-[#FBE4EE] shrink-0" />
                  <div>
                    <p className="font-heading text-sm font-semibold text-[#702044]">{p.name}</p>
                    <p className="text-[11px] text-[#702044]/60">
                      SKU: {p.sku} · {p.category}
                    </p>
                  </div>
                </div>

                <div className="text-right min-w-[100px]">
                  <p className="font-heading text-sm font-bold text-[#702044]">
                    {p.sale_price && p.sale_price > 0 ? formatPrice(p.sale_price) : formatPrice(p.price)}
                  </p>
                  {p.sale_price && p.sale_price > 0 ? (
                    <p className="text-[10px] line-through text-[#702044]/45">{formatPrice(p.price)}</p>
                  ) : null}
                </div>

                <div className="flex items-center gap-2 min-w-[120px]">
                  <span className="text-xs font-semibold text-[#702044]">{p.stock} pcs</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      stockLabel === 'Sold Out'
                        ? 'bg-[#702044]/15 text-[#702044]'
                        : stockLabel === 'Low'
                        ? 'bg-[#E86A9B]/20 text-[#E86A9B]'
                        : 'bg-[#A7B897]/25 text-[#4E122D]'
                    }`}
                  >
                    {stockLabel}
                  </span>
                </div>

                <button
                  onClick={() => onToggleVisibility(p)}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                    isLive ? 'bg-[#A7B897]/25 text-[#4E122D]' : 'bg-[#702044]/10 text-[#702044]/60'
                  }`}
                >
                  {isLive ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  {isLive ? 'Live on Store' : 'Hidden'}
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => openReviewsModal(p)}
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-semibold text-[#702044] hover:bg-[#FBE4EE] border border-[#702044]/10"
                    title="View reviews"
                  >
                    <Star className="h-3.5 w-3.5 text-[#E86A9B]" />
                    <span className="hidden xl:inline">Reviews</span>
                  </button>
                  <button onClick={() => onEdit(p)} className="rounded-full p-2 text-[#702044] hover:bg-[#FBE4EE]" title="Edit">
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button onClick={() => onDelete(p.id)} className="rounded-full p-2 text-[#E86A9B] hover:bg-[#FBE4EE]" title="Delete">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {reviewsModalProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#4E122D]/45 p-4 backdrop-blur-sm"
          onClick={() => setReviewsModalProduct(null)}
        >
          <div
            className="w-full max-w-lg max-h-[85vh] flex flex-col rounded-[28px] bg-[#FFF7FB] border border-[#702044]/15 shadow-2xl overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 px-6 py-4 bg-white border-b border-[#702044]/10">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={reviewsModalProduct.images?.[0]}
                  alt={reviewsModalProduct.name}
                  className="h-11 w-11 rounded-2xl object-cover bg-[#FBE4EE] shrink-0"
                />
                <div className="min-w-0">
                  <h3 className="font-heading text-base font-bold text-[#702044] truncate">
                    {reviewsModalProduct.name}
                  </h3>
                  <p className="text-[11px] text-[#702044]/65">
                    {reviewsLoading
                      ? 'Loading ratings…'
                      : reviewsData && reviewsData.count > 0
                      ? `${reviewsData.average.toFixed(1)} out of 5 · ${reviewsData.count} ${reviewsData.count === 1 ? 'rating' : 'ratings'}`
                      : 'No ratings yet'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setReviewsModalProduct(null)}
                className="rounded-full p-1.5 text-[#702044]/60 hover:bg-[#FBE4EE] hover:text-[#702044]"
                aria-label="Close reviews"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {reviewsLoading && (
                <div className="py-10 text-center text-xs text-[#702044]/60">Loading product reviews…</div>
              )}
              {!reviewsLoading && reviewsError && (
                <div className="rounded-2xl border border-[#E86A9B]/40 bg-[#FBE4EE]/60 px-4 py-3 text-xs text-[#702044] space-y-2">
                  <p className="font-semibold">Could not load reviews</p>
                  <p className="text-[11px] text-[#702044]/80">{reviewsError}</p>
                  <button
                    onClick={() => openReviewsModal(reviewsModalProduct)}
                    className="rounded-full bg-[#702044] px-3.5 py-1 text-[11px] font-semibold text-white hover:bg-[#4E122D]"
                  >
                    Retry
                  </button>
                </div>
              )}
              {!reviewsLoading && !reviewsError && reviewsData && reviewsData.reviews.length === 0 && (
                <div className="py-10 text-center text-xs text-[#702044]/60">
                  No customer reviews submitted for this product yet.
                </div>
              )}
              {!reviewsLoading &&
                !reviewsError &&
                reviewsData?.reviews.map(rev => (
                  <div
                    key={rev.id}
                    className="rounded-2xl bg-white border border-[#702044]/10 p-4 space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-[#702044]">{rev.reviewer_name || 'Verified Buyer'}</span>
                        <span className="inline-flex items-center gap-0.5 text-[#E86A9B]">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={`h-3 w-3 ${i < rev.rating ? 'fill-[#E86A9B] text-[#E86A9B]' : 'text-[#702044]/20'}`}
                            />
                          ))}
                        </span>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold capitalize ${
                          rev.status === 'published'
                            ? 'bg-[#A7B897]/25 text-[#4E122D]'
                            : rev.status === 'pending'
                            ? 'bg-[#E86A9B]/20 text-[#702044]'
                            : 'bg-[#702044]/10 text-[#702044]/65'
                        }`}
                      >
                        {rev.status}
                      </span>
                    </div>
                    <p className="text-[10px] text-[#702044]/55">
                      {rev.created_at ? formatDateTime(rev.created_at) : ''}
                      {rev.variant ? ` · ${rev.variant}` : ''}
                      {rev.verified_purchase ? ' · Verified purchase' : ''}
                    </p>
                    <p className="text-xs text-[#702044]/85 leading-relaxed">
                      {rev.comment?.trim() ? rev.comment : <span className="italic text-[#702044]/45">Star-only rating (no written comment).</span>}
                    </p>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
};

/* =========================================================================
   3. INVENTORY & STOCK + SUPPLIERS HQ RESTOCK MODULE
   ========================================================================= */
export const InventoryStockModule: React.FC<{
  products: Product[];
  movements: InventoryMovement[];
  returnDamages: ReturnDamage[];
  hqRestockNotes: HqRestockNote[];
  onAdjustStock: (p: Product) => void;
  onReportDamage: () => void;
  onNotifyHq: (productId: string, qty: number, note: string) => void;
  onCheckHqReplies: () => Promise<number>;
}> = ({
  products,
  movements,
  returnDamages,
  hqRestockNotes,
  onAdjustStock,
  onReportDamage,
  onNotifyHq,
  onCheckHqReplies,
}) => {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [levelFilter, setLevelFilter] = useState('All');

  const [hqProdId, setHqProdId] = useState(products[0]?.id || '');
  const [hqQty, setHqQty] = useState(30);
  const [hqNote, setHqNote] = useState('');
  const [replyBanner, setReplyBanner] = useState('');

  const totalUnits = products.reduce((a, p) => a + p.stock, 0);
  const outCount = products.filter(p => p.stock <= 0).length;
  const lowCount = products.filter(p => p.stock > 0 && p.stock <= (p.reorder_level || 10)).length;
  const inCount = products.length - lowCount - outCount;

  const statusDonut = [
    { name: 'In Stock', value: inCount },
    { name: 'Low Stock', value: lowCount },
    { name: 'Out of Stock', value: outCount },
  ];

  const stockByCat = useMemo(() => {
    const map: Record<string, number> = {};
    products.forEach(p => {
      map[p.category] = (map[p.category] || 0) + p.stock;
    });
    return Object.entries(map).map(([category, units]) => ({ category: category.split(' ')[0], units }));
  }, [products]);

  const filteredStock = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter(p => {
      if (catFilter !== 'All' && p.category !== catFilter) return false;
      const lvl = p.stock <= 0 ? 'out' : p.stock <= (p.reorder_level || 10) ? 'low' : 'in';
      if (levelFilter !== 'All' && lvl !== levelFilter) return false;
      if (q && !p.name.toLowerCase().includes(q) && !p.sku.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [products, search, catFilter, levelFilter]);

  const damages = returnDamages.filter(r => r.type === 'damage');

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Units', value: totalUnits.toLocaleString('en-PH') },
          { label: 'Products in Stock', value: inCount },
          { label: 'Low Stock', value: lowCount },
          { label: 'Out of Stock', value: outCount },
        ].map(k => (
          <div key={k.label} className="rounded-[24px] bg-white p-5 border border-[#702044]/10 shadow-sm">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#702044]/55">{k.label}</p>
            <p className="mt-1.5 font-heading text-2xl font-bold text-[#702044]">{k.value}</p>
          </div>
        ))}
      </div>

      {/* 2 Visual Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-[28px] bg-white p-6 border border-[#702044]/10 shadow-sm">
          <h3 className="font-heading text-lg font-semibold text-[#702044] mb-3">Stock Status Split</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={statusDonut} dataKey="value" nameKey="name" innerRadius={48} outerRadius={80}>
                  <Cell fill="#A7B897" />
                  <Cell fill="#E86A9B" />
                  <Cell fill="#702044" />
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-[28px] bg-white p-6 border border-[#702044]/10 shadow-sm">
          <h3 className="font-heading text-lg font-semibold text-[#702044] mb-3">Units on Hand by Category</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stockByCat}>
                <CartesianGrid strokeDasharray="3 3" stroke="#702044" strokeOpacity={0.08} />
                <XAxis dataKey="category" stroke="#702044" fontSize={11} />
                <YAxis stroke="#702044" fontSize={11} />
                <Tooltip />
                <Bar dataKey="units" fill="#702044" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Stock Directory Table */}
      <div className="rounded-[28px] bg-white p-6 border border-[#702044]/10 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-heading text-xl font-semibold text-[#702044]">Stock Directory</h3>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search SKU or product..."
              className="h-9 rounded-full border border-[#702044]/15 px-4 text-[#702044]"
            />
            <select value={catFilter} onChange={e => setCatFilter(e.target.value)} className="h-9 rounded-full border border-[#702044]/15 px-3 text-[#702044]">
              <option value="All">All Categories</option>
              {CATEGORIES.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
            </select>
            <select value={levelFilter} onChange={e => setLevelFilter(e.target.value)} className="h-9 rounded-full border border-[#702044]/15 px-3 text-[#702044]">
              <option value="All">All Stock Levels</option>
              <option value="in">In Stock</option>
              <option value="low">Low Stock</option>
              <option value="out">Out of Stock</option>
            </select>
            <button
              onClick={() =>
                downloadCSV(
                  'allure-stock-directory.csv',
                  ['SKU', 'Name', 'Category', 'Quantity', 'Reorder Level'],
                  filteredStock.map(p => [p.sku, p.name, p.category, p.stock, p.reorder_level])
                )
              }
              className="inline-flex items-center gap-1 rounded-full border border-[#702044]/20 px-4 py-2 font-semibold text-[#702044]"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </button>
          </div>
        </div>

        <div className="max-h-72 overflow-y-auto overflow-x-auto">
          <table className="w-full text-left font-body text-xs text-[#702044]">
            <thead className="border-b border-[#702044]/10 text-[10.5px] uppercase text-[#702044]/60">
              <tr>
                <th className="py-2.5">Product &amp; SKU</th>
                <th className="py-2.5">Category</th>
                <th className="py-2.5">Quantity on Hand</th>
                <th className="py-2.5">Status</th>
                <th className="py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#702044]/8">
              {filteredStock.map(p => {
                const st = p.stock <= 0 ? 'Out of Stock' : p.stock <= (p.reorder_level || 10) ? 'Low Stock' : 'In Stock';
                return (
                  <tr key={p.id}>
                    <td className="py-2.5 font-semibold">{p.name} <span className="font-normal text-[#702044]/55">({p.sku})</span></td>
                    <td className="py-2.5">{p.category}</td>
                    <td className="py-2.5 font-bold">{p.stock} pcs</td>
                    <td className="py-2.5">
                      <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${st === 'Out of Stock' ? 'bg-[#702044]/15' : st === 'Low Stock' ? 'bg-[#E86A9B]/20 text-[#E86A9B]' : 'bg-[#A7B897]/25 text-[#4E122D]'}`}>
                        {st}
                      </span>
                    </td>
                    <td className="py-2.5 text-right">
                      <button onClick={() => onAdjustStock(p)} className="rounded-full bg-[#FBE4EE] px-3.5 py-1 text-[11px] font-semibold text-[#702044] hover:bg-[#702044] hover:text-white transition-colors">
                        Adjust Stock
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Movements + Damages Logged */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-[28px] bg-white p-6 border border-[#702044]/10 shadow-sm">
          <h3 className="font-heading text-lg font-semibold text-[#702044] mb-3">Inventory Movement Ledger</h3>
          <div className="divide-y divide-[#702044]/10 text-xs max-h-60 overflow-y-auto">
            {movements.map(m => (
              <div key={m.id} className="py-2.5 flex items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-[#702044]">{m.product_name} <span className="uppercase text-[10px] text-[#E86A9B]">[{m.type}]</span></p>
                  <p className="text-[11px] text-[#702044]/55">{formatDateTime(m.created_at)} · {m.order_ref || m.note}</p>
                </div>
                <span className={`font-bold ${m.quantity >= 0 ? 'text-[#4E122D]' : 'text-[#E86A9B]'}`}>
                  {m.quantity >= 0 ? `+${m.quantity}` : m.quantity} (Bal: {m.balance_after})
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[28px] bg-white p-6 border border-[#702044]/10 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-heading text-lg font-semibold text-[#702044]">Damages Logged</h3>
            <button onClick={onReportDamage} className="inline-flex items-center gap-1 rounded-full bg-[#E86A9B] px-4 py-1.5 text-[11px] font-semibold text-white hover:bg-[#d05080]">
              <Plus className="h-3.5 w-3.5" /> Report Damage
            </button>
          </div>
          <div className="divide-y divide-[#702044]/10 text-xs max-h-56 overflow-y-auto">
            {damages.map(d => {
              const p = products.find(x => x.id === d.product_id);
              const costLoss = (p?.cost || 450) * d.quantity;
              return (
                <div key={d.id} className="py-2.5 flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-[#702044]">{d.product_name}</p>
                    <p className="text-[11px] text-[#702044]/60">{d.quantity} units · {d.reason} · {formatDateTime(d.logged_at)}</p>
                  </div>
                  <span className="rounded-full bg-[#E86A9B]/15 px-2.5 py-0.5 font-bold text-[#E86A9B]">-{formatPrice(costLoss)}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Suppliers & Superadmin HQ Restock */}
      <div className="rounded-[28px] bg-white p-6 border border-[#702044]/10 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="label-caps text-[#E86A9B]">Superadmin HQ Supply Link</span>
            <h3 className="font-heading text-xl font-semibold text-[#702044]">Suppliers &amp; Superadmin HQ Restock</h3>
          </div>
          <button
            onClick={async () => {
              const cnt = await onCheckHqReplies();
              setReplyBanner(cnt > 0 ? `Synced ${cnt} HQ supplier status update(s) + logged to Outbox.` : 'HQ status checked — all dispatches up to date.');
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#702044]/20 px-4 py-2 text-xs font-semibold text-[#702044] hover:bg-[#FBE4EE]/50"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Check HQ Replies
          </button>
        </div>

        {replyBanner && (
          <div className="rounded-2xl bg-[#A7B897]/20 px-4 py-2.5 text-xs font-semibold text-[#4E122D]">
            {replyBanner}
          </div>
        )}

        <form
          onSubmit={e => {
            e.preventDefault();
            if (!hqNote.trim()) return;
            onNotifyHq(hqProdId || products[0]?.id, hqQty, hqNote);
            setHqNote('');
            setReplyBanner('Restock request pushed to Superadmin HQ (org_restock_notes + stg_stock_movements).');
          }}
          className="space-y-3 text-xs"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select value={hqProdId} onChange={e => setHqProdId(e.target.value)} className="sm:col-span-2 h-10 rounded-xl border border-[#702044]/20 px-3 text-[#702044]">
              {products.map(p => (
                <option key={p.id} value={p.id}>{p.name} ({p.sku} — {p.stock} left)</option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              value={hqQty}
              onChange={e => setHqQty(Number(e.target.value))}
              placeholder="Need Qty (pcs)"
              className="h-10 rounded-xl border border-[#702044]/20 px-3 text-[#702044]"
            />
          </div>
          <textarea
            rows={2}
            required
            value={hqNote}
            onChange={e => setHqNote(e.target.value)}
            placeholder="Supplier note for Superadmin HQ (batch urgency, Manila/Iloilo hub destination)..."
            className="w-full rounded-xl border border-[#702044]/20 p-3 text-[#702044]"
          />
          <button type="submit" className="inline-flex items-center gap-1.5 rounded-full bg-[#702044] px-6 py-2.5 font-semibold text-white hover:bg-[#4E122D]">
            <Send className="h-3.5 w-3.5" /> Notify Superadmin HQ
          </button>
        </form>

        <div className="divide-y divide-[#702044]/10 text-xs">
          {hqRestockNotes.map(n => (
            <div key={n.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-semibold text-[#702044]">{n.product_name} · {n.qty} pcs</p>
                <p className="text-[11px] text-[#702044]/65">{n.note}</p>
              </div>
              <span className={`rounded-full px-3 py-1 text-[10px] font-bold ${n.status === 'Cleared' ? 'bg-[#A7B897]/25 text-[#4E122D]' : 'bg-[#FBE4EE] text-[#702044]'}`}>
                {n.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
};

/* =========================================================================
   4. ORDERS & TRANSACTIONS (MOP Verification + Packing Slip)
   ========================================================================= */
export const OrdersModule: React.FC<{
  orders: Order[];
  onVerifyMop: (orderNumber: string, status: 'Verified' | 'Rejected') => void;
  onUpdateStatus: (orderNumber: string, status: Order['status']) => void;
  onSelectOrder: (o: Order) => void;
}> = ({ orders, onVerifyMop, onUpdateStatus, onSelectOrder }) => {
  const [packingSlip, setPackingSlip] = useState<Order | null>(null);
  const [search, setSearch] = useState('');
  const [yearFilter, setYearFilter] = useState('All');
  const [monthFilter, setMonthFilter] = useState('All');
  const [filter, setFilter] = useState('All');

  const availableOrderYears = useMemo(
    () => getAvailableYears(orders.map(o => o.placed_at)),
    [orders]
  );
  const orderYearRange = useMemo(() => formatYearRange(availableOrderYears), [availableOrderYears]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return orders.filter(o => {
      if (filter !== 'All' && o.status !== filter) return false;
      const dt = new Date(o.placed_at);
      if (!Number.isNaN(dt.getTime())) {
        if (yearFilter !== 'All' && String(dt.getFullYear()) !== yearFilter) return false;
        if (monthFilter !== 'All' && months[dt.getMonth()] !== monthFilter) return false;
      }
      if (
        q &&
        !o.order_number.toLowerCase().includes(q) &&
        !o.customer_name.toLowerCase().includes(q) &&
        !o.user_email.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [orders, search, yearFilter, monthFilter, filter]);

  const exportOrdersCsv = () => {
    downloadCSV(
      'allure-orders-archive.csv',
      ['Order #', 'Placed At', 'Customer', 'Email', 'Address', 'Total', 'Payment Method', 'Status'],
      filtered.map(o => [
        o.order_number,
        o.placed_at,
        o.customer_name,
        o.user_email,
        `${o.address_line}, ${o.city}, ${o.region}`,
        o.total,
        o.payment_method,
        o.status,
      ])
    );
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
      <div className="rounded-[28px] bg-white p-5 border border-[#702044]/10 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="label-caps text-[#E86A9B]">3-Year Order Archive &amp; Fulfilment</span>
            <h2 className="font-heading text-xl font-semibold text-[#702044]">Orders &amp; MOP Verification</h2>
            <p className="text-[11px] text-[#702044]/60">COD auto-verifies; GCash &amp; Card / Bank require manual Verify &amp; Approve before packing. Live synced to Allure DB &amp; Superadmin HQ.</p>
          </div>
          <button
            onClick={exportOrdersCsv}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#702044] px-4 py-2 text-xs font-semibold text-white hover:bg-[#4E122D]"
          >
            <Download className="h-3.5 w-3.5" /> Download CSV
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-2 border-t border-[#702044]/10">
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search order #, customer, email..."
            className="h-9 rounded-full border border-[#702044]/15 px-3 text-[#702044]"
          />
          <select value={yearFilter} onChange={e => setYearFilter(e.target.value)} className="h-9 rounded-full border border-[#702044]/15 px-3 text-[#702044]">
            <option value="All">All Years ({orderYearRange})</option>
            {availableOrderYears.map(y => (
              <option key={y} value={String(y)}>{y}</option>
            ))}
          </select>
          <select value={monthFilter} onChange={e => setMonthFilter(e.target.value)} className="h-9 rounded-full border border-[#702044]/15 px-3 text-[#702044]">
            <option value="All">All Months</option>
            {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map(m => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
          <select value={filter} onChange={e => setFilter(e.target.value)} className="h-9 rounded-full border border-[#702044]/15 px-3 text-[#702044]">
            <option value="All">All Statuses</option>
            {['Pending', 'Placed', 'Paid', 'Packed', 'Shipped', 'Out for delivery', 'Delivered', 'Cancelled'].map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="rounded-[28px] bg-white p-6 border border-[#702044]/10 shadow-sm overflow-x-auto">
        <table className="w-full text-left font-body text-xs text-[#702044]">
          <thead className="border-b border-[#702044]/10 text-[10.5px] uppercase text-[#702044]/60">
            <tr>
              <th className="py-3 pr-3">Order # &amp; Timestamp</th>
              <th className="py-3 pr-3">Customer &amp; Shipping Address</th>
              <th className="py-3 pr-3">Total (₱)</th>
              <th className="py-3 pr-3">Mode of Payment (MOP)</th>
              <th className="py-3 pr-3">Fulfilment Status</th>
              <th className="py-3 text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#702044]/8">
            {filtered.map(o => {
              const isCod = o.payment_method.toLowerCase().includes('cash') || o.payment_method.toLowerCase().includes('cod');
              const payState = getEffectivePaymentState(o);
              const payMeta = parseOrderPaymentMeta(o.notes);
              return (
                <tr key={o.order_number} className="hover:bg-[#FFF7FB]">
                  <td className="py-3 pr-3">
                    <button onClick={() => onSelectOrder(o)} className="font-bold hover:underline">{o.order_number}</button>
                    <p className="text-[10.5px] text-[#702044]/55">{formatDateTime(o.placed_at)}</p>
                  </td>
                  <td className="py-3 pr-3 max-w-[240px]">
                    <p className="font-semibold">{o.customer_name}</p>
                    <p className="text-[10.5px] text-[#702044]/65 truncate">
                      {o.address_line}, {o.city}, {o.region}
                    </p>
                  </td>
                  <td className="py-3 pr-3 font-heading font-bold">{formatPrice(o.total)}</td>
                  <td className="py-3 pr-3">
                    <p className="font-semibold">{o.payment_method}</p>
                    {payMeta.payment_reference && (
                      <p className="text-[10px] font-mono text-[#702044]/65">Ref: {payMeta.payment_reference}</p>
                    )}
                    {payMeta.payment_proof_name && (
                      <p className="text-[10px] text-[#702044]/55 truncate max-w-[160px]" title={payMeta.payment_proof_name}>
                        Proof: {payMeta.payment_proof_name}
                      </p>
                    )}
                    {payState === 'Paid' ? (
                      <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#A7B897]/25 px-2.5 py-0.5 text-[10px] font-bold text-[#4E122D]">
                        <ShieldCheck className="h-3 w-3" /> Paid
                      </span>
                    ) : payState === 'Awaiting collection' ? (
                      <div className="mt-1 flex flex-col items-start gap-1">
                        <span className="inline-flex rounded-full bg-[#FBE4EE] px-2.5 py-0.5 text-[10px] font-bold text-[#702044]">
                          Awaiting collection
                        </span>
                        <button
                          onClick={() => onVerifyMop(o.order_number, 'Verified')}
                          className="rounded-full bg-[#702044] px-2.5 py-0.5 text-[10px] font-semibold text-white hover:bg-[#4E122D]"
                        >
                          Mark Cash Collected
                        </button>
                      </div>
                    ) : payState === 'Rejected' ? (
                      <span className="mt-1 inline-flex rounded-full bg-[#E86A9B]/20 px-2.5 py-0.5 text-[10px] font-bold text-[#E86A9B]">
                        Rejected
                      </span>
                    ) : (
                      <div className="mt-1 flex flex-col items-start gap-1">
                        <span className="inline-flex rounded-full bg-[#FBE4EE] px-2.5 py-0.5 text-[10px] font-bold text-[#702044]">
                          Pending verification
                        </span>
                        <div className="flex gap-1">
                          <button onClick={() => onVerifyMop(o.order_number, 'Verified')} className="rounded-full bg-[#702044] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                            Verify &amp; Approve
                          </button>
                          <button onClick={() => onVerifyMop(o.order_number, 'Rejected')} className="rounded-full border border-[#E86A9B]/40 px-2 py-0.5 text-[10px] font-semibold text-[#E86A9B]">
                            Reject
                          </button>
                        </div>
                      </div>
                    )}
                  </td>
                  <td className="py-3 pr-3">
                    <select
                      value={o.status}
                      onChange={e => onUpdateStatus(o.order_number, e.target.value as Order['status'])}
                      className="h-8 rounded-full border border-[#702044]/20 bg-white px-3 text-[11px] font-semibold text-[#702044]"
                    >
                      {['Pending', 'Placed', 'Paid', 'Packed', 'Shipped', 'Out for delivery', 'Delivered', 'Cancelled'].map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3 text-center">
                    <div className="flex items-center justify-center gap-1.5 flex-wrap">
                      {(o.status === 'Placed' || o.status === 'Pending') && (
                        <>
                          <button onClick={() => onUpdateStatus(o.order_number, 'Paid')} className="rounded-full bg-[#A7B897]/30 px-2.5 py-1 text-[10px] font-bold text-[#4E122D]">
                            Accept
                          </button>
                          <button onClick={() => onUpdateStatus(o.order_number, 'Cancelled')} className="rounded-full border border-[#E86A9B]/40 px-2.5 py-1 text-[10px] font-bold text-[#E86A9B]">
                            Reject
                          </button>
                        </>
                      )}
                      <button
                        onClick={() => setPackingSlip(o)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#702044]/20 px-2.5 py-1 text-[10px] font-semibold text-[#702044] hover:bg-[#FBE4EE]"
                      >
                        <Printer className="h-3 w-3" /> Packing Slip
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Packing Slip Print Preview Modal */}
      {packingSlip && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[#4E122D]/45 backdrop-blur-sm p-4" onClick={() => setPackingSlip(null)}>
          <div onClick={e => e.stopPropagation()} className="w-full max-w-lg rounded-[28px] bg-white p-7 shadow-lift space-y-4 text-xs text-[#702044]">
            <div className="flex items-center justify-between border-b border-[#702044]/10 pb-3">
              <div>
                <p className="label-caps text-[#E86A9B]">ALLURE PACKING SLIP</p>
                <h3 className="font-heading text-xl font-bold">{packingSlip.order_number}</h3>
              </div>
              <button onClick={() => setPackingSlip(null)}><X className="h-5 w-5" /></button>
            </div>
            <div>
              <p className="font-semibold">Ship To: {packingSlip.customer_name} ({packingSlip.phone})</p>
              <p className="text-[#702044]/70">{packingSlip.address_line}, {packingSlip.barangay}, {packingSlip.city}, {packingSlip.province}, {packingSlip.region}</p>
            </div>
            <div className="divide-y divide-[#702044]/10 border-y border-[#702044]/10 py-2">
              {packingSlip.items.map((it, i) => (
                <div key={i} className="py-1.5 flex justify-between">
                  <span>{it.name} × {it.quantity}</span>
                  <span className="font-semibold">{formatPrice(it.line_total)}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-between font-heading text-base font-bold">
              <span>Total ({packingSlip.payment_method})</span>
              <span>{formatPrice(packingSlip.total)}</span>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-full bg-[#702044] px-5 py-2 font-semibold text-white">
                <Printer className="h-3.5 w-3.5" /> Print Packing Slip
              </button>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
};

/* =========================================================================
   5. SHIPPING MODULE (Editable Default Fee ₱120 + All 17 PH Regions)
   ========================================================================= */
export const ShippingRegionsModule: React.FC<{
  shippingZones: ShippingZone[];
  onSaveShippingZones: (zones: ShippingZone[], defaultFee: number) => Promise<{ success: boolean; error?: string }>;
  recordAuditEvent: (event: string, detail: string, severity?: 'low' | 'medium' | 'high') => void;
}> = ({ shippingZones, onSaveShippingZones, recordAuditEvent }) => {
  const [defaultFee, setDefaultFee] = useState<number>(() => {
    try {
      const s = localStorage.getItem('allure_default_shipping_fee');
      return s ? Number(s) : 120;
    } catch {
      return 120;
    }
  });
  const [regions, setRegions] = useState<ShippingZone[]>(() => {
    const merged = PH_17_REGIONS.map(base => {
      const match = shippingZones.find(
        z =>
          (base.region_code && z.region_code === base.region_code) ||
          z.id === base.id ||
          z.name.toLowerCase() === base.name.toLowerCase()
      );
      return match ? { ...base, standard_fee: match.standard_fee, express_fee: match.express_fee, days: match.days || base.days } : base;
    });
    return merged;
  });
  useEffect(() => {
    if (shippingZones.length === 0) return;
    setRegions(prev =>
      prev.map(base => {
        const match = shippingZones.find(
          z =>
            (base.region_code && z.region_code === base.region_code) ||
            z.id === base.id ||
            z.name.toLowerCase() === base.name.toLowerCase()
        );
        return match ? { ...base, standard_fee: match.standard_fee, express_fee: match.express_fee, days: match.days || base.days } : base;
      })
    );
  }, [shippingZones]);

  const [savedNotice, setSavedNotice] = useState('');
  const [saving, setSaving] = useState(false);

  const saveAll = async (nextDefault: number, nextRegions: ShippingZone[]) => {
    setSaving(true);
    try {
      localStorage.setItem('allure_default_shipping_fee', String(nextDefault));
      localStorage.setItem('allure_17_regions_v1', JSON.stringify(nextRegions));
    } catch {
      // ignore
    }
    const res = await onSaveShippingZones(nextRegions, nextDefault);
    setSaving(false);
    if (!res.success) {
      setSavedNotice(`Save warning: ${res.error || 'Could not sync all zones.'}`);
      return;
    }
    setSavedNotice('Shipping configuration saved live to Supabase.');
    recordAuditEvent('Shipping Updated', `Standard fee ₱${nextDefault}; updated 18 official PSGC region rates`, 'medium');
    setTimeout(() => setSavedNotice(''), 3000);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="rounded-[28px] bg-white p-6 border border-[#702044]/10 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="label-caps text-[#E86A9B]">Default Rule · Free Shipping via Voucher Only</span>
          <h2 className="font-heading text-xl font-semibold text-[#702044]">Default Standard Shipping Fee</h2>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="number"
            min={0}
            value={defaultFee}
            onChange={e => setDefaultFee(Number(e.target.value))}
            className="h-10 w-28 rounded-full border border-[#702044]/20 px-4 text-sm font-bold text-[#702044]"
          />
          <button
            disabled={saving}
            onClick={() => { void saveAll(defaultFee, regions); }}
            className="rounded-full bg-[#702044] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#4E122D] disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Save Default Fee'}
          </button>
        </div>
      </div>

      {savedNotice && (
        <div className="rounded-2xl bg-[#A7B897]/25 px-4 py-2.5 text-xs font-semibold text-[#4E122D]">
          {savedNotice}
        </div>
      )}

      <div className="rounded-[28px] bg-white p-6 border border-[#702044]/10 shadow-sm overflow-x-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-heading text-lg font-semibold text-[#702044]">All 18 Official PSGC Philippine Regions (incl. NIR)</h3>
          <button disabled={saving} onClick={() => { void saveAll(defaultFee, regions); }} className="rounded-full bg-[#702044] px-5 py-2 text-xs font-semibold text-white disabled:opacity-50">
            {saving ? 'Saving…' : 'Save All 18 Regions'}
          </button>
        </div>
        <table className="w-full text-left font-body text-xs text-[#702044]">
          <thead className="border-b border-[#702044]/10 text-[10.5px] uppercase text-[#702044]/60">
            <tr>
              <th className="py-2.5">Philippine Region</th>
              <th className="py-2.5">Key Hubs</th>
              <th className="py-2.5">Standard Fee (₱)</th>
              <th className="py-2.5">Express Fee (₱)</th>
              <th className="py-2.5">ETA</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#702044]/8">
            {regions.map(r => (
              <tr key={r.id}>
                <td className="py-2 font-semibold">{r.name}</td>
                <td className="py-2 text-[#702044]/65">{r.cities.join(', ')}</td>
                <td className="py-2">
                  <input
                    type="number"
                    value={r.standard_fee}
                    onChange={e =>
                      setRegions(prev => prev.map(x => (x.id === r.id ? { ...x, standard_fee: Number(e.target.value) } : x)))
                    }
                    className="h-8 w-24 rounded-xl border border-[#702044]/20 px-2.5 font-semibold"
                  />
                </td>
                <td className="py-2">
                  <input
                    type="number"
                    value={r.express_fee}
                    onChange={e =>
                      setRegions(prev => prev.map(x => (x.id === r.id ? { ...x, express_fee: Number(e.target.value) } : x)))
                    }
                    className="h-8 w-24 rounded-xl border border-[#702044]/20 px-2.5 font-semibold"
                  />
                </td>
                <td className="py-2 text-[#702044]/75">{r.days}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </motion.div>
  );
};

/* =========================================================================
   6. COUPONS & VOUCHERS (Status Dots + 3-Dot Menu)
   ========================================================================= */
export const CouponsModule: React.FC<{
  coupons: Coupon[];
  onCreateCoupon: () => void;
  onUpdateStatus: (code: string, status: Coupon['status']) => void;
  onDeleteCoupon: (code: string) => void;
}> = ({ coupons, onCreateCoupon, onUpdateStatus, onDeleteCoupon }) => {
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-heading text-xl font-semibold text-[#702044]">Vouchers &amp; Promo Codes</h2>
          <p className="text-xs text-[#702044]/60">Green = Active · Yellow = Paused · Red = Expired (auto-checked by Valid Until date)</p>
        </div>
        <button onClick={onCreateCoupon} className="inline-flex items-center gap-1.5 rounded-full bg-[#702044] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#4E122D]">
          <Plus className="h-4 w-4" /> Create Voucher
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {coupons.map(c => {
          const isExpiredDate = c.expiry_date && new Date(c.expiry_date) < new Date();
          const effectiveStatus = isExpiredDate ? 'Expired' : c.status;
          const dotColor =
            effectiveStatus === 'Active'
              ? 'bg-emerald-500'
              : effectiveStatus === 'Paused'
              ? 'bg-amber-400'
              : 'bg-rose-500';
          return (
            <div key={c.code} className="relative rounded-[26px] bg-white p-5 border border-[#702044]/10 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className={`h-2.5 w-2.5 rounded-full ${dotColor}`} />
                  <span className="rounded-full bg-[#FBE4EE] px-3 py-1 font-heading text-xs font-bold text-[#702044]">{c.code}</span>
                </div>
                <div className="relative">
                  <button onClick={() => setOpenMenu(openMenu === c.code ? null : c.code)} className="rounded-full p-1.5 hover:bg-[#FBE4EE]">
                    <MoreVertical className="h-4 w-4 text-[#702044]" />
                  </button>
                  {openMenu === c.code && (
                    <div className="absolute right-0 top-full mt-1 w-32 rounded-2xl bg-white border border-[#702044]/15 shadow-lift py-1 z-30 text-xs">
                      <button onClick={() => { onUpdateStatus(c.code, 'Active'); setOpenMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#FFF7FB]">Active</button>
                      <button onClick={() => { onUpdateStatus(c.code, 'Paused'); setOpenMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[#FFF7FB]">Pause</button>
                      <button onClick={() => { onDeleteCoupon(c.code); setOpenMenu(null); }} className="w-full text-left px-3 py-1.5 text-[#E86A9B] hover:bg-[#FBE4EE]/50">Delete</button>
                    </div>
                  )}
                </div>
              </div>
              <p className="font-heading text-lg font-bold text-[#702044]">
                {c.type === 'percent' ? `${c.value}% OFF` : c.type === 'fixed' ? `${formatPrice(c.value)} OFF` : 'Free Shipping'}
              </p>
              <p className="text-xs text-[#702044]/70">{c.description}</p>
              <div className="pt-2 border-t border-[#702044]/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#702044]/55">
                <span>Min: {formatPrice(c.min_spend)} · {c.target_audience || 'All'}</span>
                <span>Valid until {c.expiry_date}</span>
              </div>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
};

/* =========================================================================
   7 & 8. CUSTOMERS & REWARDS CREDITS MODULE
   ========================================================================= */
export const CustomersAndRewardsModule: React.FC<{
  orders: Order[];
  customers: User[];
  onAdjustPoints: (email: string, delta: number, reason: string) => Promise<{ success: boolean; points?: number; error?: string }>;
  recordAuditEvent: (event: string, detail: string, severity?: 'low' | 'medium' | 'high') => void;
}> = ({ orders, customers, onAdjustPoints, recordAuditEvent }) => {
  const [search, setSearch] = useState('');
  const [earnRate, setEarnRate] = useState(100); // ₱100 per 1 point
  const [redeemVal, setRedeemVal] = useState(50); // ₱50 per 100 pts
  const [maxCap, setMaxCap] = useState(2000);
  const [adjEmail, setAdjEmail] = useState('');
  const [adjDelta, setAdjDelta] = useState(50);
  const [adjReason, setAdjReason] = useState('Loyalty goodwill credit');
  const [notice, setNotice] = useState('');

  const directory = useMemo(() => {
    const map: Record<string, { name: string; cityProv: string; email: string; phone: string; addr: string; spend: number; count: number; points: number }> = {};
    customers.forEach(cu => {
      const em = cu.email.toLowerCase();
      map[em] = {
        name: cu.full_name,
        cityProv: cu.addresses?.[0] ? `${cu.addresses[0].city}, ${cu.addresses[0].province}` : 'Philippines',
        email: cu.email,
        phone: cu.phone || '',
        addr: cu.addresses?.[0] ? `${cu.addresses[0].address_line}, ${cu.addresses[0].city}` : '—',
        spend: Number(cu.total_spent || 0),
        count: Number(cu.order_count || 0),
        points: Number(cu.points || 0),
      };
    });
    orders.forEach(o => {
      const em = o.user_email.toLowerCase();
      if (!map[em]) {
        map[em] = {
          name: o.customer_name,
          cityProv: `${o.city}, ${o.province}`,
          email: o.user_email,
          phone: o.phone,
          addr: `${o.address_line}, ${o.barangay}, ${o.city}, ${o.region}`,
          spend: 0,
          count: 0,
          points: 0,
        };
      }
      map[em].spend = Math.max(map[em].spend, o.total);
      map[em].count += 1;
    });
    const q = search.trim().toLowerCase();
    return Object.values(map).filter(c => !q || c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q) || c.cityProv.toLowerCase().includes(q));
  }, [orders, customers, search]);

  const applyPointsAdj = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = adjEmail || directory[0]?.email;
    if (!target) return;
    const res = await onAdjustPoints(target, adjDelta, adjReason);
    if (!res.success) {
      setNotice(`Error: ${res.error || 'Could not update points.'}`);
      return;
    }
    setNotice(`Saved live: ${target} balance is now ${res.points ?? 0} pts.`);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      {/* Segment Directory */}
      <div className="rounded-[28px] bg-white p-6 border border-[#702044]/10 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-heading text-xl font-semibold text-[#702044]">Customer Directory</h3>
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search customer, email, city..."
            className="h-9 rounded-full border border-[#702044]/15 px-4 text-xs text-[#702044]"
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left font-body text-xs text-[#702044] whitespace-nowrap">
            <thead className="border-b border-[#702044]/10 text-[10.5px] uppercase text-[#702044]/60">
              <tr>
                <th className="py-2.5 pr-4">Customer Name</th>
                <th className="py-2.5 pr-4">Location (City, Province)</th>
                <th className="py-2.5 pr-4">Email</th>
                <th className="py-2.5 pr-4">Phone Number</th>
                <th className="py-2.5 pr-4">Full Address</th>
                <th className="py-2.5 pr-4">3-Year Spend &amp; Orders</th>
                <th className="py-2.5 text-right">Points Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#702044]/8">
              {directory.map(c => (
                <tr key={c.email} className="hover:bg-[#FFF7FB]">
                  <td className="py-2.5 pr-4 font-semibold">{c.name}</td>
                  <td className="py-2.5 pr-4">{c.cityProv}</td>
                  <td className="py-2.5 pr-4">{c.email}</td>
                  <td className="py-2.5 pr-4">{c.phone}</td>
                  <td className="py-2.5 pr-4 max-w-[220px] truncate">{c.addr}</td>
                  <td className="py-2.5 pr-4 font-semibold">{formatPrice(c.spend)} ({c.count} orders)</td>
                  <td className="py-2.5 text-right font-bold text-[#E86A9B]">{c.points} pts</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Rewards & Credits Rules + Adjustment */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-[28px] bg-white p-6 border border-[#702044]/10 shadow-sm space-y-4">
          <h3 className="font-heading text-lg font-semibold text-[#702044]">Rewards &amp; Credits Configuration</h3>
          <div className="grid grid-cols-3 gap-3 text-xs">
            <div>
              <label className="text-[10px] font-semibold uppercase text-[#702044]/60">₱ per Point</label>
              <input type="number" value={earnRate} onChange={e => setEarnRate(Number(e.target.value))} className="mt-1 h-9 w-full rounded-xl border border-[#702044]/20 px-3" />
            </div>
            <div>
              <label className="text-[10px] font-semibold uppercase text-[#702044]/60">₱ per 100 Pts</label>
              <input type="number" value={redeemVal} onChange={e => setRedeemVal(Number(e.target.value))} className="mt-1 h-9 w-full rounded-xl border border-[#702044]/20 px-3" />
            </div>
            <div>
              <label className="text-[10px] font-semibold uppercase text-[#702044]/60">Max Cap</label>
              <input type="number" value={maxCap} onChange={e => setMaxCap(Number(e.target.value))} className="mt-1 h-9 w-full rounded-xl border border-[#702044]/20 px-3" />
            </div>
          </div>

          <form onSubmit={applyPointsAdj} className="pt-3 border-t border-[#702044]/10 space-y-2.5 text-xs">
            <p className="font-semibold text-[#702044]">Manual Customer Points Adjustment</p>
            <div className="grid grid-cols-2 gap-2">
              <select value={adjEmail || directory[0]?.email || ''} onChange={e => setAdjEmail(e.target.value)} className="h-9 rounded-xl border border-[#702044]/20 px-3">
                {directory.map(c => <option key={c.email} value={c.email}>{c.name} ({c.email})</option>)}
              </select>
              <input type="number" value={adjDelta} onChange={e => setAdjDelta(Number(e.target.value))} placeholder="+/- points" className="h-9 rounded-xl border border-[#702044]/20 px-3" />
            </div>
            <input type="text" value={adjReason} onChange={e => setAdjReason(e.target.value)} placeholder="Adjustment reason" className="h-9 w-full rounded-xl border border-[#702044]/20 px-3" />
            <button type="submit" className="rounded-full bg-[#702044] px-5 py-2 font-semibold text-white">Apply Points Adjustment</button>
            {notice && <p className="text-[11px] font-semibold text-[#4E122D]">{notice}</p>}
          </form>
        </div>

        <div className="rounded-[28px] bg-[#FDF0F6] p-6 border border-[#702044]/12 space-y-3">
          <span className="label-caps text-[#E86A9B]">Charter of Allure Privileges</span>
          <h3 className="font-heading text-xl font-semibold text-[#702044]">Points Earning, Caps &amp; Stewardship</h3>
          <p className="font-body text-xs leading-relaxed text-[#702044]/80">
            Every verified ritual completed within the house earns <strong>1 Allure Point per ₱{earnRate}</strong> settled after discounts, stored delicately toward future indulgences. Points redeem strictly in blocks of <strong>100 points = ₱{redeemVal}</strong> and may not exceed the <strong>{maxCap.toLocaleString()} point treasury cap</strong>. Points carry no cash surrender value, expire 12 months from inactivity, and any fraudulent returns or split-order abuse forfeit accumulated credits immediately.
          </p>
        </div>
      </div>
    </motion.div>
  );
};

/* =========================================================================
   8.5 RETURNS & DAMAGES MODULE (Dedicated Module)
   ========================================================================= */
export const ReturnsDamagesModule: React.FC<{
  returnDamages: ReturnDamage[];
  products: Product[];
  onUpdateReturnStatus: (id: string, status: ReturnDamage['status']) => void;
  onReportDamage: () => void;
}> = ({ returnDamages, products, onUpdateReturnStatus, onReportDamage }) => {
  const [typeFilter, setTypeFilter] = useState<'All' | 'return' | 'damage'>('All');
  const [yearFilter, setYearFilter] = useState('All');
  const [monthFilter, setMonthFilter] = useState('All');
  const [search, setSearch] = useState('');

  const availableReturnYears = useMemo(
    () => getAvailableYears(returnDamages.map(r => r.logged_at)),
    [returnDamages]
  );
  const returnYearRange = useMemo(() => formatYearRange(availableReturnYears), [availableReturnYears]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return returnDamages.filter(r => {
      if (typeFilter !== 'All' && r.type !== typeFilter) return false;
      const dt = new Date(r.logged_at);
      if (!Number.isNaN(dt.getTime())) {
        if (yearFilter !== 'All' && String(dt.getFullYear()) !== yearFilter) return false;
        if (monthFilter !== 'All' && months[dt.getMonth()] !== monthFilter) return false;
      }
      if (
        q &&
        !r.order_number.toLowerCase().includes(q) &&
        !r.product_name.toLowerCase().includes(q) &&
        !r.customer_email.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [returnDamages, typeFilter, yearFilter, monthFilter, search]);

  const totalLoss = useMemo(() => {
    return returnDamages
      .filter(r => r.type === 'damage')
      .reduce((acc, d) => {
        const prod = products.find(p => p.id === d.product_id);
        return acc + (prod?.cost || 450) * d.quantity;
      }, 0);
  }, [returnDamages, products]);

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Incidents', value: returnDamages.length },
          { label: 'Pending Review', value: returnDamages.filter(r => r.status === 'Pending').length },
          { label: 'Customer Returns', value: returnDamages.filter(r => r.type === 'return').length },
          { label: 'Damages Cost Loss', value: `-${formatPrice(totalLoss)}` },
        ].map(k => (
          <div key={k.label} className="rounded-[24px] bg-white p-5 border border-[#702044]/10 shadow-sm">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#702044]/55">{k.label}</p>
            <p className="mt-1.5 font-heading text-2xl font-bold text-[#702044]">{k.value}</p>
          </div>
        ))}
      </div>

      <div className="rounded-[28px] bg-white p-6 border border-[#702044]/10 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="label-caps text-[#E86A9B]">Inventory &amp; Order Dispositions</span>
            <h2 className="font-heading text-xl font-semibold text-[#702044]">Returns &amp; Damages Ledger ({returnYearRange})</h2>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <button onClick={onReportDamage} className="inline-flex items-center gap-1 rounded-full bg-[#E86A9B] px-4 py-2 font-semibold text-white">
              <Plus className="h-3.5 w-3.5" /> Report Damage
            </button>
            <button
              onClick={() =>
                downloadCSV(
                  'allure-returns-damages.csv',
                  ['Order #', 'Type', 'SKU', 'Product', 'Qty', 'Reason', 'Disposition', 'Status', 'Logged At'],
                  filtered.map(r => [r.order_number, r.type, r.sku, r.product_name, r.quantity, r.reason, r.disposition, r.status, r.logged_at])
                )
              }
              className="inline-flex items-center gap-1 rounded-full border border-[#702044]/20 px-4 py-2 font-semibold text-[#702044]"
            >
              <Download className="h-3.5 w-3.5" /> Download CSV
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-2 border-t border-[#702044]/10">
          <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search order #, product, email..." className="h-9 rounded-full border border-[#702044]/15 px-3" />
          <select value={typeFilter} onChange={e => setTypeFilter(e.target.value as 'All' | 'return' | 'damage')} className="h-9 rounded-full border border-[#702044]/15 px-3">
            <option value="All">All Types</option>
            <option value="return">Returns Only</option>
            <option value="damage">Damages Only</option>
          </select>
          <select value={yearFilter} onChange={e => setYearFilter(e.target.value)} className="h-9 rounded-full border border-[#702044]/15 px-3">
            <option value="All">All Years ({returnYearRange})</option>
            {availableReturnYears.map(y => (
              <option key={y} value={String(y)}>{y}</option>
            ))}
          </select>
          <select value={monthFilter} onChange={e => setMonthFilter(e.target.value)} className="h-9 rounded-full border border-[#702044]/15 px-3">
            <option value="All">All Months</option>
            {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map(m => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left font-body text-xs text-[#702044]">
            <thead className="border-b border-[#702044]/10 text-[10.5px] uppercase text-[#702044]/60">
              <tr>
                <th className="py-2.5 pr-3">Order &amp; Date</th>
                <th className="py-2.5 pr-3">Product &amp; Type</th>
                <th className="py-2.5 pr-3">Reason &amp; Disposition</th>
                <th className="py-2.5 pr-3">Status</th>
                <th className="py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#702044]/8">
              {filtered.map(r => (
                <tr key={r.id} className="hover:bg-[#FFF7FB]">
                  <td className="py-3 pr-3">
                    <p className="font-bold">{r.order_number}</p>
                    <p className="text-[10.5px] text-[#702044]/55">{formatDateTime(r.logged_at)}</p>
                  </td>
                  <td className="py-3 pr-3">
                    <p className="font-semibold">{r.product_name} (×{r.quantity})</p>
                    <span className="uppercase text-[10px] font-bold text-[#E86A9B]">{r.type}</span>
                  </td>
                  <td className="py-3 pr-3">
                    <p>{r.reason}</p>
                    <p className="text-[10.5px] text-[#702044]/60">Disposition: {r.disposition} · {r.customer_email}</p>
                  </td>
                  <td className="py-3 pr-3">
                    <span className="rounded-full bg-[#FBE4EE] px-2.5 py-0.5 text-[10px] font-bold">{r.status}</span>
                  </td>
                  <td className="py-3 text-right">
                    <div className="flex justify-end gap-1.5">
                      {r.status === 'Pending' && (
                        <button onClick={() => onUpdateReturnStatus(r.id, 'Approved')} className="rounded-full border border-[#702044]/20 px-2.5 py-1 text-[10px] font-semibold">
                          Approve
                        </button>
                      )}
                      {r.status !== 'Completed' && (
                        <button onClick={() => onUpdateReturnStatus(r.id, 'Completed')} className="rounded-full bg-[#702044] px-3 py-1 text-[10px] font-semibold text-white">
                          Resolve (Sync HQ)
                        </button>
                      )}
                      {r.status !== 'Rejected' && (
                        <button onClick={() => onUpdateReturnStatus(r.id, 'Rejected')} className="rounded-full border border-[#E86A9B]/35 px-2.5 py-1 text-[10px] font-semibold text-[#E86A9B]">
                          Reject
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  );
};

/* =========================================================================
   9. SERVICE DESK MODULE (Customer Inquiries, Refunds Archive & Ticketing)
   ========================================================================= */
export const ServiceDeskModule: React.FC<{
  tickets: SupportTicket[];
  orders: Order[];
  onMarkOrderRefunded: (orderNumber: string) => void;
  onUpdateTicketStatus?: (id: string, status: SupportTicket['status']) => void;
}> = ({ tickets, orders, onMarkOrderRefunded, onUpdateTicketStatus }) => {
  const [inqSearch, setInqSearch] = useState('');
  const [topicFilter, setTopicFilter] = useState('All');
  const [refYear, setRefYear] = useState('All');
  const [refMonth, setRefMonth] = useState('All');

  const availableRefundYears = useMemo(
    () => getAvailableYears(orders.map(o => o.placed_at)),
    [orders]
  );
  const refundYearRange = useMemo(() => formatYearRange(availableRefundYears), [availableRefundYears]);

  const inquiries = useMemo(() => {
    const q = inqSearch.trim().toLowerCase();
    return tickets.filter(t => {
      if (topicFilter !== 'All' && !t.subject.toLowerCase().includes(topicFilter.toLowerCase())) return false;
      if (q && !t.name.toLowerCase().includes(q) && !t.subject.toLowerCase().includes(q) && !t.email.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [tickets, inqSearch, topicFilter]);

  const refundOrders = orders.filter(o => {
    const dt = new Date(o.placed_at);
    const yr = String(dt.getFullYear());
    const mo = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][dt.getMonth()];
    if (refYear !== 'All' && yr !== refYear) return false;
    if (refMonth !== 'All' && mo !== refMonth) return false;
    return o.return_status === 'Requested' || o.return_status === 'Refunded' || o.status === 'Cancelled' || o.order_number === 'ALR-202612-0209';
  });

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      {/* Section 1: Customer Inquiries & Messages */}
      <div className="rounded-[28px] bg-white p-6 border border-[#702044]/10 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-heading text-xl font-semibold text-[#702044]">1. Customer Inquiries &amp; Messages</h3>
          <div className="flex gap-2 text-xs">
            <input type="text" value={inqSearch} onChange={e => setInqSearch(e.target.value)} placeholder="Search inquiry..." className="h-9 rounded-full border border-[#702044]/15 px-3" />
            <select value={topicFilter} onChange={e => setTopicFilter(e.target.value)} className="h-9 rounded-full border border-[#702044]/15 px-3">
              <option value="All">All Inquiry Topics</option>
              <option value="delivery">Order Support</option>
              <option value="Points">Product Inquiry</option>
              <option value="exchange">Returns &amp; Exchanges</option>
              <option value="refund">Refunds</option>
            </select>
          </div>
        </div>
        <div className="divide-y divide-[#702044]/10 text-xs">
          {inquiries.map(t => (
            <div key={t.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="max-w-2xl">
                <p className="font-semibold text-[#702044]">{t.name} ({t.email}) · <span className="text-[#E86A9B]">{t.subject}</span></p>
                <p className="text-[#702044]/70 mt-0.5">{t.message}</p>
                <p className="text-[10.5px] text-[#702044]/50 mt-0.5">{formatDateTime(t.created_at)}</p>
              </div>
              <div className="flex items-center gap-2">
                {onUpdateTicketStatus && (
                  <select
                    value={t.status === ('In progress' as any) ? 'In Progress' : t.status}
                    onChange={e => onUpdateTicketStatus(t.id, e.target.value as SupportTicket['status'])}
                    className="h-8 rounded-full border border-[#702044]/20 bg-white px-3 text-[11px] font-semibold text-[#702044]"
                  >
                    <option value="Open">Open</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Resolved">Resolved</option>
                  </select>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Section 2: Refund Requests & 3-Year Archive */}
      <div className="rounded-[28px] bg-white p-6 border border-[#702044]/10 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-heading text-xl font-semibold text-[#702044]">2. Refund Requests &amp; Archive ({refundYearRange})</h3>
          <div className="flex gap-2 text-xs">
            <select value={refYear} onChange={e => setRefYear(e.target.value)} className="h-8 rounded-full border border-[#702044]/20 px-2.5">
              <option value="All">All Years ({refundYearRange})</option>
              {availableRefundYears.map(y => (
                <option key={y} value={String(y)}>{y}</option>
              ))}
            </select>
            <select value={refMonth} onChange={e => setRefMonth(e.target.value)} className="h-8 rounded-full border border-[#702044]/20 px-2.5">
              <option value="All">All Months</option>
              {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map(m => <option key={m} value={m}>{m}</option>)}
            </select>
            <button onClick={() => downloadCSV('allure-refunds-archive.csv', ['Order #', 'Customer', 'Phone', 'Address', 'Total', 'Status'], refundOrders.map(o => [o.order_number, o.customer_name, o.phone, o.address_line, o.total, o.return_status || o.status]))} className="rounded-full border border-[#702044]/20 px-3 font-semibold text-[#702044]">
              Download CSV
            </button>
          </div>
        </div>
        <div className="divide-y divide-[#702044]/10 text-xs">
          {refundOrders.map(o => (
            <div key={o.order_number} className="py-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-[#702044]">{o.customer_name} ({o.user_email}) · {o.phone}</p>
                <p className="text-[#702044]/70">{o.address_line}, {o.city} · Order {o.order_number} · {formatPrice(o.total)}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`rounded-full px-3 py-0.5 text-[10px] font-bold ${o.return_status === 'Refunded' ? 'bg-[#E86A9B] text-white' : 'bg-[#FBE4EE] text-[#702044]'}`}>
                  {o.return_status === 'Refunded' ? 'Refunded' : 'Pending Review'}
                </span>
                {o.return_status !== 'Refunded' && (
                  <button onClick={() => onMarkOrderRefunded(o.order_number)} className="rounded-full bg-[#702044] px-3 py-1 text-[10px] font-semibold text-white">
                    Refund
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Section 3: Core Support & Ticketing Features */}
      <div className="rounded-[28px] bg-[#FDF0F6] p-6 border border-[#702044]/12 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-[#702044]">
        <div className="rounded-2xl bg-white p-5 border border-[#702044]/10">
          <p className="label-caps text-[#E86A9B]">Incident &amp; Ticket Management</p>
          <p className="mt-1.5 leading-relaxed text-[#702044]/75">
            Priority routing for High/Medium/Low delivery exceptions, courier damage incidents, and live SLA tracking linked directly to customer email threads and audit logs.
          </p>
        </div>
        <div className="rounded-2xl bg-white p-5 border border-[#702044]/10">
          <p className="label-caps text-[#E86A9B]">Service Request Catalog</p>
          <p className="mt-1.5 leading-relaxed text-[#702044]/75">
            Standardized 7-day Return/Exchange workflows, GCash/Bank verification escalations, Loyalty Points adjustments, and Superadmin HQ restock coordination.
          </p>
        </div>
      </div>
    </motion.div>
  );
};
