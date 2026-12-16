import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Package,
  Boxes,
  TrendingUp,
  ShoppingCart,
  UserCheck,
  MessageSquare,
  Users,
  Key,
  ScrollText,
  BarChart3,
  Settings,
  Bell,
  AlertTriangle,
  Lock,
  ExternalLink,
  CheckCheck,
  Truck,
  ChevronDown,
  Check,
  Server,
  Globe,
  Activity,
  ShieldCheck,
} from 'lucide-react';
import {
  appendActivity,
  clearAdminSession,
  fetchSyncedOrgProducts,
  fetchSyncedRestockRequests,
  getAdminSession,
  loadStore,
  mergeExternalOrgProducts,
  mergeExternalRestockRequests,
  ORG_PRODUCTS_INBOX_KEY,
  recordAuthEvent,
  saveStore,
  type AdminStoreState,
  type HouseFilter,
} from '../../data/adminStore';
import {
  hydrateStoreFromSupabase,
  pushStoreToSupabase,
  subscribeSupabaseRealtime,
  type SupabaseSyncStatus,
} from '../../data/supabaseSync';
import {
  pullAllOrgsIntoSuperadmin,
  subscribeAllOrgRealtime,
  type OrgSyncHealth,
} from '../../data/orgFederationSync';
import { MonogramGLogo, AlternateWordmarkLogo } from '../../components/BrandLogos';
import { OverviewTab } from './OverviewTab';
import { OlapTab } from './OlapTab';
import { EtlWarehouseTab } from './EtlWarehouseTab';
import { AccountsTab } from './AccountsTab';
import { InquiriesTab } from './InquiriesTab';
import { SuppliersTab } from './SuppliersTab';
import { ReportsTab } from './ReportsTab';
import { SecurityTab } from './SecurityTab';
import { RolesView } from './RolesView';
import { ConnectedSystemsTab } from './ConnectedSystemsTab';
import {
  ProductsView,
  InventoryView,
  SalesView,
  OrdersView,
  CustomersView,
} from './CompanyModules';

type AdminTab =
  | 'dashboard'
  | 'products'
  | 'inventory'
  | 'suppliers'
  | 'sales'
  | 'orders'
  | 'customers'
  | 'inquiries'
  | 'users'
  | 'roles'
  | 'audit'
  | 'reports'
  | 'settings'
  | 'sys1'
  | 'sys2'
  | 'sys3'
  | 'ext-accounts'
  | 'ext-logs'
  | 'integrations';

type ReportSubView = 'Overview' | 'OLAP Cube Explorer' | 'ETL & Warehouse';

const SIDEBAR_GROUPS: {
  heading?: string;
  items: { id: AdminTab; label: string; crumb: string; icon: React.ComponentType<{ className?: string }> }[];
}[] = [
  {
    items: [{ id: 'dashboard', label: 'Dashboard', crumb: 'Executive / Dashboard', icon: LayoutDashboard }],
  },
  {
    heading: 'Company',
    items: [
      { id: 'products', label: 'Products', crumb: 'Company / Products', icon: Package },
      { id: 'inventory', label: 'Inventory', crumb: 'Company / Inventory', icon: Boxes },
      { id: 'suppliers', label: 'Suppliers', crumb: 'Company / Suppliers', icon: Truck },
      { id: 'sales', label: 'Sales', crumb: 'Company / Sales', icon: TrendingUp },
      { id: 'orders', label: 'Orders', crumb: 'Company / Orders', icon: ShoppingCart },
      { id: 'customers', label: 'Customers', crumb: 'Company / Customers', icon: UserCheck },
      { id: 'inquiries', label: 'Inquiries', crumb: 'Company / Inquiries', icon: MessageSquare },
    ],
  },
  {
    heading: 'Administration',
    items: [
      { id: 'users', label: 'Users', crumb: 'Administration / Users', icon: Users },
      { id: 'roles', label: 'Roles', crumb: 'Administration / Roles', icon: Key },
      { id: 'audit', label: 'Audit Logs', crumb: 'Administration / Audit Logs', icon: ScrollText },
    ],
  },
  {
    heading: 'Analytics',
    items: [
      { id: 'reports', label: 'Reports', crumb: 'Analytics / OLAP Cube Explorer', icon: BarChart3 },
      { id: 'settings', label: 'Settings', crumb: 'Administration / My Account & Settings', icon: Settings },
    ],
  },
  {
    heading: 'Connected Systems',
    items: [
      { id: 'sys1', label: 'Sys 1: Poise', crumb: 'Connected / System 1 (Poise on Paper)', icon: Globe },
      { id: 'sys2', label: 'Sys 2: Allure', crumb: 'Connected / System 2 (Allure)', icon: Globe },
      { id: 'sys3', label: 'Sys 3: Fitte', crumb: 'Connected / System 3 (Fitte)', icon: Globe },
      { id: 'ext-accounts', label: 'External Users', crumb: 'Connected / Global External User Directory', icon: ShieldCheck },
      { id: 'ext-logs', label: 'External Logs', crumb: 'Connected / External System Activity Logs', icon: Activity },
      { id: 'integrations', label: 'Integrations', crumb: 'Connected / Integration Health & Config', icon: Server },
    ],
  },
];

export const AdminDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const session = getAdminSession();

  const [store, setStore] = useState<AdminStoreState>(() => loadStore());
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [reportView, setReportView] = useState<ReportSubView>('OLAP Cube Explorer');
  const [orgFilter, setOrgFilter] = useState<HouseFilter>('All Houses');
  const [notifOpen, setNotifOpen] = useState(false);
  const [houseMenuOpen, setHouseMenuOpen] = useState(false);
  const [dismissedNotifs, setDismissedNotifs] = useState<string[]>([]);
  const [sbStatus, setSbStatus] = useState<SupabaseSyncStatus>('connecting');
  const [orgStatuses, setOrgStatuses] = useState<
    Record<'Poise on Paper' | 'Allure' | 'Fitte', OrgSyncHealth>
  >({
    'Poise on Paper': 'offline',
    Allure: 'offline',
    Fitte: 'offline',
  });

  useEffect(() => {
    if (!session) {
      navigate('/house-admin', { replace: true });
    }
  }, [session, navigate]);

  useEffect(() => {
    let mounted = true;
    const syncSupabase = async () => {
      const res = await hydrateStoreFromSupabase(loadStore());
      if (!mounted) return;
      setSbStatus(res.status);
      const baseState = res.status === 'live' ? res.state : loadStore();
      if (res.status === 'live') {
        setStore(res.state);
      }
      const fed = await pullAllOrgsIntoSuperadmin(baseState);
      if (!mounted) return;
      setOrgStatuses(fed.orgStatuses);
      if (fed.changed) {
        setStore(fed.next);
      }
    };
    const syncOrgsOnly = async () => {
      const fed = await pullAllOrgsIntoSuperadmin(loadStore());
      if (!mounted) return;
      setOrgStatuses(fed.orgStatuses);
      if (fed.changed) {
        setStore(fed.next);
      }
    };
    void syncSupabase();
    const timer = window.setInterval(() => {
      void syncOrgsOnly();
    }, 10000);
    const unsubscribe = subscribeSupabaseRealtime(() => {
      void syncSupabase();
    });
    const unsubscribeOrgs = subscribeAllOrgRealtime(() => {
      void syncOrgsOnly();
    });
    return () => {
      mounted = false;
      window.clearInterval(timer);
      unsubscribe();
      unsubscribeOrgs();
    };
  }, []);

  useEffect(() => {
    let active = true;
    const syncOrgProducts = async () => {
      const [items, reqs] = await Promise.all([
        fetchSyncedOrgProducts(),
        fetchSyncedRestockRequests(),
      ]);
      if (!active) return;
      if (items.length || reqs.length) {
        setStore((prev) => {
          let current = prev;
          let dirty = false;
          if (items.length) {
            const r1 = mergeExternalOrgProducts(current, items);
            if (r1.changed) {
              current = r1.next;
              dirty = true;
            }
          }
          if (reqs.length) {
            const r2 = mergeExternalRestockRequests(current, reqs);
            if (r2.changed) {
              current = r2.next;
              dirty = true;
            }
          }
          return dirty ? current : prev;
        });
      }
    };
    void syncOrgProducts();
    const timer = window.setInterval(() => {
      void syncOrgProducts();
    }, 4000);
    const onStorage = (e: StorageEvent) => {
      if (e.key === ORG_PRODUCTS_INBOX_KEY) {
        void syncOrgProducts();
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const notifications = useMemo(() => {
    const items: { id: string; title: string; detail: string; time: string; tab: AdminTab; kind: 'warn' | 'lock' | 'inq' | 'dmg' }[] = [];
    store.restockRequests
      .filter((r) => (orgFilter === 'All Houses' || r.org === orgFilter) && r.status === 'Pending')
      .forEach((r) => {
        items.push({
          id: `rr-${r.id}`,
          title: `Restock Note · ${r.org}`,
          detail: `${r.product} (+${r.requestedQty} pcs) — "${r.note.slice(0, 48)}…"`,
          time: `${r.date} ${r.timestamp}`,
          tab: 'suppliers',
          kind: 'inq',
        });
      });
    store.products
      .filter((p) => (orgFilter === 'All Houses' || p.org === orgFilter) && p.stock <= p.reorderPoint)
      .forEach((p) => {
        const sup = store.suppliers.find((s) => s.org === p.org);
        items.push({
          id: `low-${p.id}`,
          title: `Low Stock · ${p.name}`,
          detail: `${p.org} · ${p.stock} left (min ${p.reorderPoint})${sup ? ` · ${sup.name}` : ''}`,
          time: 'Send PO',
          tab: 'suppliers',
          kind: 'warn',
        });
      });
    store.accounts
      .filter((a) => (orgFilter === 'All Houses' || a.org === orgFilter) && a.status === 'locked')
      .forEach((a) => {
        items.push({
          id: `lock-${a.id}`,
          title: `Locked Account · ${a.email}`,
          detail: `${a.org} · 3 failed attempts`,
          time: a.lockedUntil || 'Active lock',
          tab: 'users',
          kind: 'lock',
        });
      });
    store.inquiries
      .filter((i) => (orgFilter === 'All Houses' || i.house === orgFilter) && i.status === 'New')
      .forEach((i) => {
        items.push({
          id: `inq-${i.id}`,
          title: `New Inquiry · ${i.name}`,
          detail: `${i.house} · ${i.note.slice(0, 56)}…`,
          time: `${i.date} ${i.timestamp}`,
          tab: 'inquiries',
          kind: 'inq',
        });
      });
    store.damages
      .filter((d) => orgFilter === 'All Houses' || d.org === orgFilter)
      .slice(0, 2)
      .forEach((d) => {
        items.push({
          id: `dmg-${d.id}`,
          title: `Damage Logged · ${d.product}`,
          detail: `${d.org} · ${d.qty} unit(s) · ${d.reason}`,
          time: `${d.date} ${d.timestamp}`,
          tab: 'inventory',
          kind: 'dmg',
        });
      });
    return items.filter((n) => !dismissedNotifs.includes(n.id));
  }, [store.restockRequests, store.products, store.accounts, store.inquiries, store.damages, dismissedNotifs, orgFilter]);

  if (!session) return null;

  const allItems = SIDEBAR_GROUPS.flatMap((g) => g.items);
  const currentItem = allItems.find((i) => i.id === activeTab) || allItems[0];

  const handleUpdateState = (next: AdminStoreState) => {
    saveStore(next);
    setStore(next);
    pushStoreToSupabase(next);
  };

  const handleSwitchTab = (tab: AdminTab) => {
    setActiveTab(tab);
    setNotifOpen(false);
    setHouseMenuOpen(false);
    const label = allItems.find((t) => t.id === tab)?.label || tab;
    handleUpdateState(
      appendActivity(store, {
        actor: session.email,
        org: orgFilter === 'All Houses' ? "She's That Girl Co." : orgFilter,
        action: 'Viewed Module',
        detail: `${label} (${orgFilter})`,
        category: tab === 'reports' ? 'OLAP' : 'Settings',
      })
    );
  };

  const handleLogout = () => {
    recordAuthEvent(
      {
        email: session.email,
        org: "She's That Girl Co.",
        status: 'Logged Out',
        reason: 'Signed out from Settings',
      },
      'Logged Out',
      'Ended admin session'
    );
    clearAdminSession();
    navigate('/house-admin', { replace: true });
  };

  const newInqCount = store.inquiries.filter(
    (i) => i.status === 'New' && (orgFilter === 'All Houses' || i.house === orgFilter)
  ).length;
  const pendingReqCount = store.restockRequests.filter(
    (r) => r.status === 'Pending' && (orgFilter === 'All Houses' || r.org === orgFilter)
  ).length;
  const lowStockCount =
    pendingReqCount +
    store.products.filter(
      (p) => p.stock <= p.reorderPoint && (orgFilter === 'All Houses' || p.org === orgFilter)
    ).length;
  const activeCrumb = activeTab === 'reports' ? `Analytics / ${reportView}` : currentItem.crumb;

  return (
    <div className="min-h-screen flex bg-[#FFF6F2] text-[#2A1216] font-sans">
      {/* Editorial Sidebar with auto-scroll for Connected Systems */}
      <aside className="hidden lg:flex h-screen sticky top-0 w-56 shrink-0 flex-col justify-between bg-[#FFFBF8] border-r border-[#AF1718]/15 overflow-y-auto">
        <div>
          <div className="h-14 px-3 flex items-center gap-2 bg-[#FFDCE8] border-b border-[#AF1718]/20">
            <MonogramGLogo className="w-7 h-7 shrink-0" color="#AF1718" accentColor="#AF1718" />
            <AlternateWordmarkLogo className="w-38 h-auto" color="#AF1718" accentColor="#AF1718" />
          </div>

          <nav className="px-2 py-1.5 space-y-1.5">
            {SIDEBAR_GROUPS.map((grp, gi) => (
              <div key={gi}>
                {grp.heading && (
                  <div className="px-2.5 pb-0.5 text-[8.5px] font-semibold uppercase tracking-[0.16em] text-[#AF1718]/75">
                    {grp.heading}
                  </div>
                )}
                <div className="space-y-0.5">
                  {grp.items.map((t) => {
                    const Icon = t.icon;
                    const active = activeTab === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => handleSwitchTab(t.id)}
                        className={`flex w-full items-center justify-between rounded-md px-2.5 py-[3px] text-[11px] font-medium transition cursor-pointer ${
                          active
                            ? 'bg-[#FFDCE8]/75 text-[#AF1718] font-semibold border-l-2 border-[#AF1718]'
                            : 'text-[#2A1216]/75 hover:bg-[#FFDCE8]/35 hover:text-[#2A1216]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2">
                          <Icon className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-[#AF1718]' : 'text-[#2A1216]/55'}`} />
                          <span>{t.label}</span>
                        </span>
                        {t.id === 'inquiries' && newInqCount > 0 && (
                          <span className="rounded-full bg-[#AF1718] px-1.5 py-0.5 text-[9px] font-semibold text-white leading-none">
                            {newInqCount}
                          </span>
                        )}
                        {t.id === 'suppliers' && lowStockCount > 0 && (
                          <span className="rounded-full bg-amber-600 px-1.5 py-0.5 text-[9px] font-semibold text-white leading-none">
                            {lowStockCount}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </div>

        {/* Account Trigger (opens Settings -> My Account) */}
        <div className="px-3 py-2.5 border-t border-[#AF1718]/15 bg-[#FFDCE8]/25">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => handleSwitchTab('settings')}
              className="flex items-center gap-2 min-w-0 text-left hover:opacity-80 cursor-pointer"
            >
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#AF1718] text-[10px] font-semibold text-white">
                {session.email.includes('cindy') ? 'CT' : 'AG'}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#2A1216] truncate">
                  {store.accounts.find((a) => a.email.toLowerCase() === session.email.toLowerCase())?.name ||
                    (session.email.includes('cindy') ? 'Cindy Mae Tabusares' : 'Angelie')}
                </div>
                <div className="text-[10px] text-[#2A1216]/65 truncate">Account &amp; Settings</div>
              </div>
            </button>
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              title="Open Storefront"
              className="rounded-md p-1 text-[#2A1216]/65 hover:bg-[#FFDCE8] hover:text-[#AF1718]"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Modern Animated Top Bar with Org Switcher & Live Notifications */}
        <header className="sticky top-0 z-30 min-h-13 bg-[#FFFBF8]/95 backdrop-blur-md border-b border-[#AF1718]/15 px-4 py-2 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-subheading text-[10px] tracking-[0.2em] text-[#AF1718]">
              {activeCrumb.split(' / ')[0]}
            </span>
            <span className="text-[#2A1216]/30">/</span>
            <span className="font-heading text-sm font-bold text-[#2A1216]">
              {activeCrumb.split(' / ')[1]}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Live Supabase Connection Pill */}
            <span
              title="Supabase Warehouse Connection Status"
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                sbStatus === 'live'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : sbStatus === 'schema_missing'
                  ? 'border-amber-200 bg-amber-50 text-amber-800'
                  : 'border-[#AF1718]/20 bg-white text-[#6E5A5E]'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  sbStatus === 'live'
                    ? 'bg-emerald-500 animate-pulse'
                    : sbStatus === 'schema_missing'
                    ? 'bg-amber-500'
                    : 'bg-[#AF1718]/50'
                }`}
              />
              <span>
                {sbStatus === 'live'
                  ? 'Supabase Live'
                  : sbStatus === 'schema_missing'
                  ? 'Run schema.sql'
                  : sbStatus === 'connecting'
                  ? 'Syncing…'
                  : 'Local Cache'}
              </span>
            </span>

            {/* Single Aesthetic Animated House Dropdown */}
            {(() => {
              const houses = [
                { name: 'All Houses' as const, dot: '#2A1216', tag: 'Overview' },
                { name: 'Poise on Paper' as const, dot: '#4A89B8', tag: 'Paper' },
                { name: 'Allure' as const, dot: '#E07A96', tag: 'Beauty' },
                { name: 'Fitte' as const, dot: '#AF1718', tag: 'Fashion' },
              ];
              const activeHouse = houses.find((h) => h.name === orgFilter) || houses[0];
              return (
                <div className="relative">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02, y: -1 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => {
                      setHouseMenuOpen((o) => !o);
                      setNotifOpen(false);
                    }}
                    className="inline-flex items-center gap-2 rounded-full border border-[#AF1718]/25 bg-white/95 backdrop-blur-md px-3.5 py-1.5 text-xs font-medium text-[#2A1216] shadow-sm hover:border-[#AF1718]/50 transition cursor-pointer"
                  >
                    <span
                      className="h-2 w-2 rounded-full shrink-0"
                      style={{ backgroundColor: activeHouse.dot }}
                    />
                    <span className="font-semibold text-[#AF1718]">Choose</span>
                    <span className="text-[#2A1216]/30">·</span>
                    <span className="font-medium text-[#2A1216]">{activeHouse.name}</span>
                    <motion.span
                      animate={{ rotate: houseMenuOpen ? 180 : 0 }}
                      transition={{ duration: 0.2 }}
                      className="text-[#AF1718]"
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </motion.span>
                  </motion.button>

                  <AnimatePresence>
                    {houseMenuOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 6, scale: 0.95 }}
                        transition={{ duration: 0.16 }}
                        className="absolute right-0 mt-2 w-56 rounded-2xl border border-[#AF1718]/20 bg-[#FFFBF8] p-1.5 shadow-2xl z-50"
                      >
                        <div className="px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.18em] text-[#AF1718]/75">
                          Select House Scope
                        </div>
                        <div className="space-y-0.5 mt-0.5">
                          {houses.map((h, i) => {
                            const selected = orgFilter === h.name;
                            return (
                              <motion.button
                                key={h.name}
                                type="button"
                                initial={{ opacity: 0, x: -4 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: i * 0.03 }}
                                whileHover={{ x: 2 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => {
                                  setOrgFilter(h.name);
                                  setHouseMenuOpen(false);
                                }}
                                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs transition cursor-pointer ${
                                  selected
                                    ? 'bg-gradient-to-r from-[#AF1718] to-[#8E1213] text-white font-semibold shadow-xs'
                                    : 'text-[#2A1216] hover:bg-[#FFDCE8]/55'
                                }`}
                              >
                                <span className="inline-flex items-center gap-2">
                                  <span
                                    className={`h-2 w-2 rounded-full ${selected ? 'ring-2 ring-white/60' : ''}`}
                                    style={{ backgroundColor: selected ? '#FFDCE8' : h.dot }}
                                  />
                                  <span>{h.name}</span>
                                </span>
                                {selected ? (
                                  <Check className="w-3.5 h-3.5 text-[#FFDCE8]" />
                                ) : h.name === 'All Houses' ? (
                                  <span className="text-[10px] text-[#6E5A5E]">{h.tag}</span>
                                ) : (
                                  <span
                                    className={`text-[9px] font-semibold px-1.5 py-0.5 rounded-full ${
                                      orgStatuses[h.name] === 'live'
                                        ? 'bg-emerald-50 text-emerald-700'
                                        : orgStatuses[h.name] === 'schema_missing'
                                        ? 'bg-amber-50 text-amber-700'
                                        : 'bg-gray-100 text-[#6E5A5E]'
                                    }`}
                                  >
                                    {orgStatuses[h.name] === 'live'
                                      ? 'Live'
                                      : orgStatuses[h.name] === 'schema_missing'
                                      ? 'SQL'
                                      : h.tag}
                                  </span>
                                )}
                              </motion.button>
                            );
                          })}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })()}

            {/* Interactive Notifications Bell */}
            <div className="relative">
              <motion.button
                type="button"
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.94 }}
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setHouseMenuOpen(false);
                }}
                aria-label="Notifications"
                className="relative flex h-8 w-8 items-center justify-center rounded-full border border-[#AF1718]/25 bg-white text-[#AF1718] hover:bg-[#FFDCE8] transition cursor-pointer"
              >
                <Bell className="w-3.5 h-3.5" />
                {notifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#AF1718] px-1 text-[9px] font-bold text-white">
                    {notifications.length}
                  </span>
                )}
              </motion.button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.96 }}
                    transition={{ duration: 0.18 }}
                    className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-[#AF1718]/25 bg-[#FFFBF8] shadow-2xl overflow-hidden z-50"
                  >
                    <div className="flex items-center justify-between bg-[#FFDCE8]/65 px-4 py-2.5 border-b border-[#AF1718]/15">
                      <span className="font-heading text-sm font-bold text-[#2A1216]">
                        House Notifications ({notifications.length})
                      </span>
                      {notifications.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setDismissedNotifs(notifications.map((n) => n.id))}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#AF1718] hover:underline cursor-pointer"
                        >
                          <CheckCheck className="w-3 h-3" /> Clear all
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-[#AF1718]/10">
                      {notifications.length === 0 ? (
                        <div className="p-6 text-center text-xs text-[#6E5A5E]">
                          All caught up. No active alerts.
                        </div>
                      ) : (
                        notifications.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => handleSwitchTab(n.tab)}
                            className="flex w-full items-start gap-2.5 p-3 text-left hover:bg-[#FFDCE8]/35 transition cursor-pointer"
                          >
                            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FFDCE8] text-[#AF1718]">
                              {n.kind === 'lock' ? (
                                <Lock className="w-3 h-3" />
                              ) : n.kind === 'inq' ? (
                                <MessageSquare className="w-3 h-3" />
                              ) : (
                                <AlertTriangle className="w-3 h-3" />
                              )}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-semibold text-[#2A1216]">{n.title}</div>
                              <div className="text-[11px] text-[#6E5A5E] truncate">{n.detail}</div>
                              <div className="text-[10px] text-[#AF1718] mt-0.5">{n.time}</div>
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="lg:hidden w-full flex gap-1 overflow-x-auto pt-1">
            {allItems.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => handleSwitchTab(t.id)}
                className={`shrink-0 rounded-md px-2.5 py-1 text-xs font-medium ${
                  activeTab === t.id ? 'bg-[#AF1718] text-white' : 'bg-[#FFDCE8]/40 text-[#2A1216]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </header>

        <main className="flex-1 w-full p-3.5 sm:p-4 space-y-3">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${activeTab}-${reportView}-${orgFilter}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className="space-y-3"
            >
              {activeTab === 'reports' && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h1 className="font-heading text-xl font-bold text-[#2A1216]">Reports</h1>
                  <div className="inline-flex rounded-lg border border-[#AF1718]/20 bg-[#FFFBF8] p-0.5 text-xs">
                    {(['Overview', 'OLAP Cube Explorer', 'ETL & Warehouse'] as const).map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setReportView(v)}
                        className={`rounded-md px-3 py-1 font-medium transition cursor-pointer ${
                          reportView === v
                            ? 'bg-[#AF1718] text-white'
                            : 'text-[#2A1216]/70 hover:text-[#AF1718]'
                        }`}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'dashboard' && (
                <OverviewTab
                  state={store}
                  orgFilter={orgFilter}
                  actorEmail={session.email}
                  onUpdateState={handleUpdateState}
                  onSelectOrg={setOrgFilter}
                />
              )}
              {activeTab === 'products' && (
                <ProductsView state={store} orgFilter={orgFilter} />
              )}
              {activeTab === 'inventory' && (
                <InventoryView state={store} orgFilter={orgFilter} />
              )}
              {activeTab === 'suppliers' && (
                <SuppliersTab
                  state={store}
                  orgFilter={orgFilter}
                  actorEmail={session.email}
                  onUpdateState={handleUpdateState}
                />
              )}
              {activeTab === 'sales' && (
                <SalesView
                  state={store}
                  orgFilter={orgFilter}
                  actorEmail={session.email}
                  onUpdateState={handleUpdateState}
                />
              )}
              {activeTab === 'orders' && (
                <OrdersView
                  state={store}
                  orgFilter={orgFilter}
                  actorEmail={session.email}
                  onUpdateState={handleUpdateState}
                />
              )}
              {activeTab === 'customers' && <CustomersView state={store} orgFilter={orgFilter} />}
              {activeTab === 'inquiries' && (
                <InquiriesTab
                  state={store}
                  orgFilter={orgFilter}
                  actorEmail={session.email}
                  onUpdateState={handleUpdateState}
                  onSelectOrg={setOrgFilter}
                />
              )}
              {activeTab === 'users' && (
                <AccountsTab
                  state={store}
                  orgFilter={orgFilter}
                  actorEmail={session.email}
                  onUpdateState={handleUpdateState}
                  onSelectOrg={setOrgFilter}
                />
              )}
              {activeTab === 'roles' && <RolesView />}
              {activeTab === 'audit' && (
                <SecurityTab
                  mode="audit"
                  state={store}
                  orgFilter={orgFilter}
                  actorEmail={session.email}
                  sessionLoginAt={session.loginAt}
                  onLogout={handleLogout}
                  onUpdateState={handleUpdateState}
                />
              )}
              {activeTab === 'settings' && (
                <SecurityTab
                  mode="settings"
                  state={store}
                  orgFilter={orgFilter}
                  actorEmail={session.email}
                  sessionLoginAt={session.loginAt}
                  onLogout={handleLogout}
                  onUpdateState={handleUpdateState}
                />
              )}
              {activeTab === 'reports' && reportView === 'Overview' && (
                <ReportsTab
                  state={store}
                  orgFilter={orgFilter}
                  actorEmail={session.email}
                  onUpdateState={handleUpdateState}
                />
              )}
              {activeTab === 'reports' && reportView === 'OLAP Cube Explorer' && (
                <OlapTab
                  state={store}
                  orgFilter={orgFilter}
                  actorEmail={session.email}
                  onUpdateState={handleUpdateState}
                />
              )}
              {activeTab === 'reports' && reportView === 'ETL & Warehouse' && (
                <EtlWarehouseTab
                  state={store}
                  orgFilter={orgFilter}
                  actorEmail={session.email}
                  onUpdateState={handleUpdateState}
                />
              )}
              {(activeTab === 'sys1' ||
                activeTab === 'sys2' ||
                activeTab === 'sys3' ||
                activeTab === 'ext-accounts' ||
                activeTab === 'ext-logs' ||
                activeTab === 'integrations') && (
                <ConnectedSystemsTab
                  mode={activeTab}
                  adminEmail={session.email}
                  onSyncAll={() => {
                    void pullAllOrgsIntoSuperadmin(loadStore()).then((fed) => {
                      setOrgStatuses(fed.orgStatuses);
                      if (fed.changed) setStore(fed.next);
                    });
                  }}
                  onAuditChanged={() => {
                    void hydrateStoreFromSupabase(loadStore()).then((res) => {
                      if (res.status === 'live') setStore(res.state);
                    });
                  }}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
};
