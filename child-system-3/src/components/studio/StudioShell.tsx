'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import * as Dialog from '@radix-ui/react-dialog';
import {
  Lock,
  LayoutDashboard,
  Boxes,
  Receipt,
  Package,
  Ticket,
  Users,
  Sparkles,
  Truck,
  Headphones,
  Cuboid,
  FileBarChart2,
  ShieldCheck,
  LogOut,
  Search,
  Bell,
  Mail,
  ExternalLink,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  CheckCheck,
  AlertTriangle,
  CreditCard,
  RotateCcw,
  Tag,
  CheckCircle2,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { useAuth } from '@/context/AuthContext';
import { getOrders, getProducts } from '@/lib/data';
import { subscribeToTable } from '@/lib/supabase';
import {
  getArchiveRequests,
  getCoupons,
  getHqRestockNotes,
  getLoginAttempts,
  getReturnDamages,
  getSystemEmails,
  getVerifiedMops,
  markAllEmailsRead,
} from '@/lib/admin-data';
import { SystemEmail } from '@/lib/types';

interface StudioShellProps {
  children: React.ReactNode;
}

export const STUDIO_MODULES = [
  { href: '/studio', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/studio/products', label: 'Products', icon: Package },
  { href: '/studio/inventory', label: 'Inventory', icon: Boxes },
  { href: '/studio/orders', label: 'Orders', icon: Receipt },
  { href: '/studio/shipping', label: 'Shipping', icon: Truck },
  { href: '/studio/coupons', label: 'Coupons', icon: Ticket },
  { href: '/studio/customers', label: 'Customers', icon: Users },
  { href: '/studio/rewards', label: 'Rewards & Credits', icon: Sparkles },
  { href: '/studio/support', label: 'Service Desk', icon: Headphones },
  { href: '/studio/reports', label: 'Reports', icon: FileBarChart2 },
  { href: '/studio/olap', label: 'Analytics', icon: Cuboid },
  { href: '/studio/security', label: 'Settings & Admin', icon: ShieldCheck },
];

interface StudioNotification {
  id: string;
  kind: 'order' | 'payment' | 'return' | 'security' | 'voucher' | 'stock' | 'hq';
  title: string;
  detail: string;
  href: string;
  severity: 'rose' | 'terracotta' | 'sage';
}

export function StudioShell({ children }: StudioShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { isManager, isHydrated, user, logout } = useAuth();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');
  const [bellOpen, setBellOpen] = useState(false);
  const [outboxOpen, setOutboxOpen] = useState(false);
  const [emails, setEmails] = useState<SystemEmail[]>([]);
  const [emailFilter, setEmailFilter] = useState<'All' | SystemEmail['category']>('All');
  const [notifications, setNotifications] = useState<StudioNotification[]>([]);
  const inactivityTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (isHydrated && !user) {
      router.push('/studio/login');
    }
  }, [isHydrated, user, pathname, router]);

  const refreshTopbarFeeds = useCallback(async () => {
    if (!isManager) return;
    const [prodRes, orders, coupons, returnsList, archives, attempts] = await Promise.all([
      getProducts({ includeDrafts: true, limit: 100 }),
      getOrders(),
      getCoupons(),
      getReturnDamages(),
      getArchiveRequests(),
      getLoginAttempts(),
    ]);

    setEmails(getSystemEmails());

    const alerts: StudioNotification[] = [];
    const verifiedMops = getVerifiedMops();

    // 1. Low & Out-of-Stock SKUs
    for (const p of prodRes.items) {
      if (p.stock === 0) {
        alerts.push({
          id: `stk-out-${p.id}`,
          kind: 'stock',
          title: `Out of stock: ${p.name}`,
          detail: '0 pcs left — restock recommended',
          href: '/studio/inventory',
          severity: 'rose',
        });
      } else if (p.stock <= (p.reorder_point ?? 10)) {
        alerts.push({
          id: `stk-low-${p.id}`,
          kind: 'stock',
          title: `Low stock: ${p.name}`,
          detail: `${p.stock} left (reorder <= ${p.reorder_point ?? 10})`,
          href: '/studio/inventory',
          severity: 'terracotta',
        });
      }
    }

    // 2. Pending Orders
    for (const o of orders.filter((x) => x.status === 'pending').slice(0, 4)) {
      alerts.push({
        id: `ord-${o.id}`,
        kind: 'order',
        title: `Pending Order ${o.order_number}`,
        detail: `${o.customer_name} · ₱${o.total.toLocaleString('en-PH')}`,
        href: '/studio/orders',
        severity: 'terracotta',
      });
    }

    // 3. Online payments awaiting manual MOP verification (GCash / Card / Bank)
    for (const o of orders
      .filter(
        (x) =>
          x.payment_method !== 'cash_on_delivery' &&
          (x.status === 'pending' || x.status === 'paid') &&
          !verifiedMops[x.id]
      )
      .slice(0, 4)) {
      const mopLabel = o.payment_method === 'e_wallet' ? 'GCash' : o.payment_method === 'card' ? 'Card' : 'Bank';
      alerts.push({
        id: `mop-${o.id}`,
        kind: 'payment',
        title: `Verify ${mopLabel}: ${o.order_number}`,
        detail: `₱${o.total.toLocaleString('en-PH')} awaiting verification`,
        href: '/studio/orders',
        severity: 'rose',
      });
    }

    // 4. Return / Refund requests pending
    const pendingArchives = archives.filter((a) => a.status === 'Pending');
    for (const a of pendingArchives.slice(0, 3)) {
      alerts.push({
        id: `arc-${a.id}`,
        kind: 'return',
        title: `${a.kind === 'refund' ? 'Refund' : 'Return'} Request: ${a.order_number}`,
        detail: `${a.buyer_name} · ${a.product_name}`,
        href: '/studio/support',
        severity: 'rose',
      });
    }
    for (const r of returnsList.filter((x) => x.status === 'Pending').slice(0, 2)) {
      alerts.push({
        id: `ret-${r.id}`,
        kind: 'return',
        title: `Return Logged: ${r.order_number}`,
        detail: `${r.product_name} (${r.qty} qty)`,
        href: '/studio/support',
        severity: 'terracotta',
      });
    }

    // 5. Expired & Expiring (<= 7 days) vouchers
    const todayMs = Date.now();
    for (const c of coupons) {
      const expMs = new Date(c.expiry_date).getTime();
      const daysLeft = Math.ceil((expMs - todayMs) / (1000 * 60 * 60 * 24));
      if (c.status === 'Expired' || daysLeft < 0) {
        alerts.push({
          id: `cpn-exp-${c.id}`,
          kind: 'voucher',
          title: `Voucher Expired: ${c.code}`,
          detail: `Ended ${c.expiry_date}`,
          href: '/studio/coupons',
          severity: 'rose',
        });
      } else if (daysLeft <= 7) {
        alerts.push({
          id: `cpn-soon-${c.id}`,
          kind: 'voucher',
          title: `Voucher Expiring (${daysLeft}d): ${c.code}`,
          detail: `Expires ${c.expiry_date}`,
          href: '/studio/coupons',
          severity: 'terracotta',
        });
      }
    }

    // 6. Failed login strikes & lockouts
    const recentFails = attempts.filter((a) => !a.success);
    if (recentFails.length > 0) {
      alerts.push({
        id: `sec-fail-${recentFails[0].id}`,
        kind: 'security',
        title: `${recentFails.length} Failed Sign-In Alert${recentFails.length > 1 ? 's' : ''}`,
        detail: `Latest: ${recentFails[0].email}`,
        href: '/studio/security',
        severity: 'rose',
      });
    }

    // 7. Superadmin HQ supplier clearances
    for (const hq of getHqRestockNotes().filter((n) => n.status === 'Cleared').slice(0, 2)) {
      alerts.push({
        id: `hq-${hq.id}`,
        kind: 'hq',
        title: `HQ Supplier Cleared: ${hq.sku}`,
        detail: `${hq.product_name} (${hq.need_qty} pcs)`,
        href: '/studio/inventory',
        severity: 'sage',
      });
    }

    setNotifications(alerts);
  }, [isManager]);

  useEffect(() => {
    refreshTopbarFeeds();
    const unsubProd = subscribeToTable('products', refreshTopbarFeeds);
    const unsubOrd = subscribeToTable('orders', refreshTopbarFeeds);
    const onCustom = () => refreshTopbarFeeds();
    window.addEventListener('fitte:studio-notify', onCustom);
    return () => {
      unsubProd();
      unsubOrd();
      window.removeEventListener('fitte:studio-notify', onCustom);
    };
  }, [refreshTopbarFeeds]);

  // Inactivity auto sign-out (15 minutes idle)
  useEffect(() => {
    if (!isManager) return;
    const resetTimer = () => {
      if (inactivityTimerRef.current) clearTimeout(inactivityTimerRef.current);
      inactivityTimerRef.current = setTimeout(() => {
        logout();
        router.push('/studio/login');
      }, 15 * 60 * 1000);
    };
    resetTimer();
    const events = ['mousemove', 'keydown', 'click', 'scroll'] as const;
    events.forEach((ev) => window.addEventListener(ev, resetTimer, { passive: true }));
    return () => {
      if (inactivityTimerRef.current) clearTimeout(inactivityTimerRef.current);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
    };
  }, [isManager, logout, router]);

  const currentModule =
    STUDIO_MODULES.find((m) =>
      m.href === '/studio' ? pathname === '/studio' : pathname.startsWith(m.href)
    ) || STUDIO_MODULES[0];

  const matchingModules = globalQuery.trim()
    ? STUDIO_MODULES.filter((m) =>
        m.label.toLowerCase().includes(globalQuery.trim().toLowerCase())
      )
    : [];

  const unreadEmailsCount = emails.filter((e) => e.unread).length;
  const visibleEmails =
    emailFilter === 'All' ? emails : emails.filter((e) => e.category === emailFilter);

  const renderAlertIcon = (kind: StudioNotification['kind']) => {
    switch (kind) {
      case 'payment':
        return <CreditCard className="w-3.5 h-3.5 text-[#E6B8BE] shrink-0" />;
      case 'return':
        return <RotateCcw className="w-3.5 h-3.5 text-[#E6B8BE] shrink-0" />;
      case 'security':
        return <ShieldCheck className="w-3.5 h-3.5 text-[#E6B8BE] shrink-0" />;
      case 'voucher':
        return <Tag className="w-3.5 h-3.5 text-terracotta shrink-0" />;
      case 'hq':
        return <CheckCircle2 className="w-3.5 h-3.5 text-sage shrink-0" />;
      case 'order':
        return <Receipt className="w-3.5 h-3.5 text-terracotta shrink-0" />;
      default:
        return <AlertTriangle className="w-3.5 h-3.5 text-terracotta shrink-0" />;
    }
  };

  if (!isHydrated) {
    return (
      <div className="min-h-screen bg-espresso text-alabaster flex flex-col justify-center items-center select-none">
        <BrandLogo variant="submark" theme="terracotta" className="h-10 w-auto mb-4 animate-pulse" />
        <BrandLogo variant="alternative" theme="light" className="h-7 w-auto mb-2" />
        <span className="text-[11px] uppercase tracking-[0.24em] text-alabaster/60">
          Opening the studio…
        </span>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-espresso text-alabaster flex flex-col justify-center items-center select-none">
        <BrandLogo variant="submark" theme="terracotta" className="h-10 w-auto mb-4 animate-pulse" />
        <span className="text-[12px] uppercase tracking-[0.2em] text-alabaster/60">
          Redirecting to login…
        </span>
      </div>
    );
  }

  if (!isManager) {
    return (
      <div className="min-h-screen bg-espresso text-alabaster flex flex-col justify-center items-center px-6 py-16 text-center select-none">
        <div className="w-16 h-16 border border-alabaster/20 flex items-center justify-center mb-6">
          <BrandLogo variant="submark" theme="terracotta" className="h-9 w-auto" />
        </div>
        <BrandLogo variant="alternative" theme="light" className="h-8 w-auto mb-3" />
        <h1 className="display text-3xl md:text-4xl text-alabaster mb-4">
          Studio access only
        </h1>
        <p className="text-[13px] text-alabaster/70 max-w-md mx-auto mb-8 leading-relaxed">
          This portal belongs to She&apos;s That Girl Co. managers. Your account is a customer account, so the storefront is all yours — the studio stays closed.
        </p>
        <div className="flex flex-col sm:flex-row items-center gap-4">
          <Link
            href="/"
            className="w-full sm:w-auto border border-alabaster/40 px-6 py-3 text-[10px] uppercase tracking-[0.24em] text-alabaster hover:bg-alabaster/10 transition-colors"
          >
            Back to the store
          </Link>
          <Link
            href="/studio/login"
            className="w-full sm:w-auto bg-terracotta text-alabaster px-6 py-3 text-[10px] uppercase tracking-[0.24em] font-medium hover:bg-terracotta/90 transition-colors flex items-center gap-2"
          >
            <Lock className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Sign in as a manager</span>
          </Link>
        </div>
      </div>
    );
  }

  const renderSidebarLinks = (isCollapsed: boolean, onNavigate?: () => void) => (
    <nav aria-label="Studio modules" className="p-2 flex flex-col gap-0.5 flex-1">
      {STUDIO_MODULES.map((item) => {
        const Icon = item.icon;
        const isActive =
          item.href === '/studio'
            ? pathname === '/studio'
            : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            title={isCollapsed ? item.label : undefined}
            className={`group relative flex items-center gap-3 px-3 py-2 text-[11px] uppercase tracking-[0.14em] transition-all duration-200 whitespace-nowrap ${
              isActive
                ? 'bg-alabaster/12 text-alabaster font-medium border-l-2 border-terracotta'
                : 'text-alabaster/60 hover:bg-alabaster/5 hover:text-alabaster hover:translate-x-0.5 border-l-2 border-transparent'
            } ${isCollapsed ? 'justify-center px-0' : ''}`}
          >
            <Icon className={`w-4 h-4 shrink-0 transition-colors ${isActive ? 'text-terracotta' : 'group-hover:text-terracotta'}`} strokeWidth={1.4} />
            {!isCollapsed && <span className="truncate">{item.label}</span>}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-espresso text-alabaster flex">
      {/* Fixed Zero-Scroll Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col justify-between h-screen sticky top-0 border-r border-alabaster/15 bg-espresso shrink-0 transition-all duration-300 ${
          collapsed ? 'w-[68px]' : 'w-[236px]'
        }`}
      >
        <div className="p-4 border-b border-alabaster/15 flex items-center justify-between gap-2 shrink-0">
          {!collapsed ? (
            <div>
              <BrandLogo
                variant="horizontal"
                theme="light"
                href="/"
                className="h-5 w-auto mb-1"
                submarkClassName="h-4 w-auto"
              />
              <span className="text-[9px] uppercase tracking-[0.22em] text-alabaster/45 block">
                MANAGER STUDIO
              </span>
            </div>
          ) : (
            <Link href="/" aria-label="fitte home" className="mx-auto">
              <BrandLogo variant="submark" theme="terracotta" className="h-5 w-auto" />
            </Link>
          )}
          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              className="p-1 text-alabaster/50 hover:text-alabaster transition-colors"
              aria-label="Collapse sidebar"
            >
              <PanelLeftClose className="w-4 h-4" strokeWidth={1.4} />
            </button>
          )}
        </div>

        {collapsed && (
          <div className="py-2 border-b border-alabaster/10 flex justify-center shrink-0">
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              className="p-1.5 text-alabaster/50 hover:text-alabaster transition-colors"
              aria-label="Expand sidebar"
            >
              <PanelLeftOpen className="w-4 h-4" strokeWidth={1.4} />
            </button>
          </div>
        )}

        {renderSidebarLinks(collapsed)}

        <div className={`p-3.5 border-t border-alabaster/15 shrink-0 ${collapsed ? 'flex justify-center' : ''}`}>
          {!collapsed && (
            <>
              <span className="text-[9px] uppercase tracking-[0.2em] text-alabaster/40 block">
                SIGNED IN
              </span>
              <p className="text-[12px] font-medium text-alabaster truncate mb-2">
                {user?.name || user?.email}
              </p>
            </>
          )}
          <button
            type="button"
            onClick={() => setConfirmSignOut(true)}
            title="Sign out"
            className="text-[10px] uppercase tracking-wider text-alabaster/55 hover:text-terracotta flex items-center gap-1.5 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" strokeWidth={1.4} />
            {!collapsed && <span>Sign out</span>}
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky Top Bar */}
        <header className="sticky top-0 z-30 h-14 bg-espresso/95 backdrop-blur border-b border-alabaster/15 px-4 md:px-7 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 text-alabaster/75 hover:text-alabaster"
              aria-label="Open studio navigation"
            >
              <Menu className="w-5 h-5" strokeWidth={1.4} />
            </button>
            <span className="text-[11px] uppercase tracking-[0.2em] text-alabaster font-medium truncate">
              {currentModule.label}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Global Search Jump */}
            <div className="relative hidden sm:block w-52 md:w-64">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-alabaster/40" strokeWidth={1.4} />
              <input
                type="text"
                value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && matchingModules.length > 0) {
                    router.push(matchingModules[0].href);
                    setGlobalQuery('');
                  }
                }}
                placeholder="Jump to module..."
                aria-label="Global studio search"
                className="w-full h-8 bg-alabaster/5 border border-alabaster/15 pl-8 pr-3 text-[11px] text-alabaster placeholder:text-alabaster/35 focus:outline-none focus:border-terracotta transition-colors"
              />
              {matchingModules.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-espresso border border-alabaster/20 shadow-xl z-50 divide-y divide-alabaster/10 animate-fade-up">
                  {matchingModules.slice(0, 5).map((m) => (
                    <button
                      key={m.href}
                      type="button"
                      onClick={() => {
                        router.push(m.href);
                        setGlobalQuery('');
                      }}
                      className="w-full text-left px-3 py-2 text-[11px] uppercase tracking-wider text-alabaster/80 hover:bg-alabaster/10 hover:text-terracotta transition-colors"
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Mail Icon: System Email Outbox */}
            <button
              type="button"
              onClick={() => {
                setBellOpen(false);
                setOutboxOpen(true);
              }}
              className="relative p-2 border border-alabaster/15 text-alabaster/75 hover:border-terracotta hover:text-terracotta transition-colors"
              aria-label="System Email Outbox"
              title="System Email Outbox"
            >
              <Mail className="w-4 h-4" strokeWidth={1.4} />
              {unreadEmailsCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-terracotta text-alabaster text-[9px] flex items-center justify-center font-medium">
                  {unreadEmailsCount > 9 ? '9+' : unreadEmailsCount}
                </span>
              )}
            </button>

            {/* Bell Icon: Live System Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setBellOpen((o) => !o)}
                className="relative p-2 border border-alabaster/15 text-alabaster/75 hover:border-terracotta hover:text-terracotta transition-colors"
                aria-label="Live System Notifications"
                title="Live System Notifications"
              >
                <Bell className="w-4 h-4" strokeWidth={1.4} />
                {notifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#E6B8BE] text-espresso text-[9px] flex items-center justify-center font-semibold">
                    {notifications.length > 99 ? '99+' : notifications.length}
                  </span>
                )}
              </button>

              {bellOpen && (
                <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-espresso border border-alabaster/20 shadow-2xl z-50 animate-fade-up">
                  <div className="px-4 py-3 border-b border-alabaster/15 flex items-center justify-between">
                    <span className="text-[10px] uppercase tracking-[0.2em] text-terracotta font-medium">
                      Live Alerts ({notifications.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setBellOpen(false)}
                      className="text-alabaster/50 hover:text-alabaster"
                      aria-label="Close alerts"
                    >
                      <X className="w-3.5 h-3.5" strokeWidth={1.4} />
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-alabaster/10">
                    {notifications.length === 0 ? (
                      <p className="p-4 text-[12px] text-alabaster/50">All operations nominal.</p>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            setBellOpen(false);
                            router.push(n.href);
                          }}
                          className="w-full text-left px-4 py-2.5 flex items-start gap-2.5 hover:bg-alabaster/[0.06] transition-colors text-[12px]"
                        >
                          <div className="mt-0.5">{renderAlertIcon(n.kind)}</div>
                          <div className="min-w-0 flex-1">
                            <p className="text-alabaster font-medium truncate">{n.title}</p>
                            <p className="text-[11px] text-alabaster/55 truncate">{n.detail}</p>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* View Storefront */}
            <Link
              href="/"
              className="border border-alabaster/25 px-3 py-1.5 text-[10px] uppercase tracking-[0.18em] text-alabaster/80 hover:border-terracotta hover:text-terracotta flex items-center gap-1.5 transition-colors shrink-0"
            >
              <span className="hidden sm:inline">View Storefront</span>
              <span className="sm:hidden">Store</span>
              <ExternalLink className="w-3 h-3" strokeWidth={1.4} />
            </Link>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 md:px-7 md:py-8 overflow-x-hidden">
          {children}
        </main>
      </div>

      {/* System Email Outbox Modal */}
      <Dialog.Root open={outboxOpen} onOpenChange={setOutboxOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-espresso/75 backdrop-blur-sm" />
          <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-[94vw] max-w-2xl max-h-[85vh] overflow-hidden flex flex-col bg-espresso border border-alabaster/20 text-alabaster focus:outline-none animate-fade-up">
            <div className="p-5 border-b border-alabaster/15 flex items-center justify-between gap-4">
              <div>
                <span className="text-[9px] uppercase tracking-[0.24em] text-terracotta block mb-0.5">
                  SYSTEM DISPATCH TRAIL
                </span>
                <Dialog.Title className="display text-2xl text-alabaster">
                  System Email Outbox ({emails.length})
                </Dialog.Title>
              </div>
              <div className="flex items-center gap-2">
                {unreadEmailsCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setEmails(markAllEmailsRead())}
                    className="border border-alabaster/25 px-3 py-1.5 text-[10px] uppercase tracking-wider text-alabaster/80 hover:border-terracotta hover:text-terracotta flex items-center gap-1.5 transition-colors"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>Mark all read</span>
                  </button>
                )}
                <Dialog.Close asChild>
                  <button className="p-1.5 text-alabaster/60 hover:text-alabaster" aria-label="Close outbox">
                    <X className="w-4 h-4" />
                  </button>
                </Dialog.Close>
              </div>
            </div>

            <div className="px-5 py-2.5 border-b border-alabaster/10 flex flex-wrap gap-1.5 text-[10px]">
              {(['All', 'Order Confirmation', 'Payment Verification', 'HQ PO Clearance', 'Password Reset', 'Customer Reply'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setEmailFilter(cat)}
                  className={`border px-2.5 py-1 uppercase tracking-wider transition-colors ${
                    emailFilter === cat
                      ? 'border-terracotta bg-terracotta/15 text-terracotta'
                      : 'border-alabaster/15 text-alabaster/60 hover:border-alabaster/35'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-alabaster/10">
              {visibleEmails.map((em) => (
                <div key={em.id} className="p-4 hover:bg-alabaster/[0.03] transition-colors">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                    <div className="flex items-center gap-2">
                      {em.unread && <span className="w-2 h-2 rounded-full bg-terracotta shrink-0" />}
                      <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 border border-alabaster/20 text-alabaster/75">
                        {em.category}
                      </span>
                      <span className="text-[11px] text-alabaster/50">{em.recipient}</span>
                    </div>
                    <span className="text-[10px] font-mono text-alabaster/45">
                      {em.created_at.replace('T', ' ').slice(0, 16)}
                    </span>
                  </div>
                  <p className="text-[13px] font-medium text-alabaster mb-1">{em.subject}</p>
                  <p className="text-[12px] text-alabaster/65 leading-relaxed">{em.preview}</p>
                </div>
              ))}
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Mobile Drawer */}
      <Dialog.Root open={mobileOpen} onOpenChange={setMobileOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-espresso/60 backdrop-blur-sm" />
          <Dialog.Content className="fixed inset-y-0 left-0 z-50 w-64 bg-espresso border-r border-alabaster/15 flex flex-col justify-between focus:outline-none overflow-y-auto">
            <Dialog.Title className="sr-only">Studio Navigation</Dialog.Title>
            <div>
              <div className="p-4 border-b border-alabaster/15 flex items-center justify-between">
                <BrandLogo variant="horizontal" theme="light" className="h-5 w-auto" submarkClassName="h-4 w-auto" />
                <Dialog.Close asChild>
                  <button className="text-alabaster/60 hover:text-alabaster p-1" aria-label="Close drawer">
                    <X className="w-4 h-4" strokeWidth={1.4} />
                  </button>
                </Dialog.Close>
              </div>
              {renderSidebarLinks(false, () => setMobileOpen(false))}
            </div>
            <div className="p-4 border-t border-alabaster/15">
              <p className="text-[12px] text-alabaster/80 mb-2 truncate">{user?.name || user?.email}</p>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setConfirmSignOut(true);
                }}
                className="text-[10px] uppercase tracking-wider text-alabaster/60 hover:text-terracotta flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" strokeWidth={1.4} />
                <span>Sign out</span>
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Sign-out Confirmation Dialog */}
      <Dialog.Root open={confirmSignOut} onOpenChange={setConfirmSignOut}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-espresso/70 backdrop-blur-sm" />
          <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-[90vw] max-w-sm bg-espresso border border-alabaster/20 p-6 text-alabaster focus:outline-none animate-fade-up">
            <Dialog.Title className="display text-2xl text-alabaster mb-2">
              Leave the studio?
            </Dialog.Title>
            <p className="text-[13px] text-alabaster/65 mb-6">
              You will be signed out of Manager Studio. Auto sign-out also triggers after 15 minutes of inactivity.
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmSignOut(false)}
                className="border border-alabaster/25 px-4 py-2 text-[10px] uppercase tracking-[0.2em] text-alabaster/80 hover:border-alabaster"
              >
                Stay
              </button>
              <button
                type="button"
                onClick={() => {
                  if (typeof window !== 'undefined') sessionStorage.removeItem('fitte:studio_pin_ok');
                  setConfirmSignOut(false);
                  logout();
                  router.push('/');
                }}
                className="bg-terracotta text-alabaster px-5 py-2 text-[10px] uppercase tracking-[0.2em] font-medium hover:bg-terracotta/90"
              >
                Sign out
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
