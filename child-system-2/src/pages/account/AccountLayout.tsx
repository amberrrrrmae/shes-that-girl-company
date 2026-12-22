import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  LayoutGrid,
  Package,
  Heart,
  Sparkles,
  Tag,
  MapPin,
  User as UserIcon,
  HelpCircle,
  LogOut,
  Truck,
  ChevronRight,
  Copy,
  Check,
  ShoppingBag,
  Trash2,
  Plus,
  Edit3,
  RefreshCw,
  ShieldCheck,
  Download,
  ArrowRight,
} from 'lucide-react';
import { BRAND_ASSETS } from '../../data/allureData';
import { useAccountData } from './useAccountData';
import { AccountOrdersSection } from './AccountOrdersSection';
import { OrderDetailsDrawer } from './OrderDetailsDrawer';
import {
  downloadOrderReceiptPdf,
  formatFulfillmentLabel,
  formatPhtDateTime,
  getReceiptMeta,
  isActiveOrder,
  isAwaitingPaymentReview,
} from './receiptPdf';
import { formatPrice } from '../../lib/formatters';
import { Order, SavedAddress } from '../../types';
import { PhilippineAddressSelector } from '../../components/common/PhilippineAddressSelector';
import { loadPsgcDataset, resolveLegacyAddress, validatePhilippineAddress } from '../../lib/psgc';

type TabId =
  | 'overview'
  | 'orders'
  | 'favorites'
  | 'points'
  | 'vouchers'
  | 'addresses'
  | 'profile'
  | 'support';

const EASE = [0.22, 0.8, 0.28, 1] as const;

function tabFromPath(pathname: string): TabId {
  if (pathname.startsWith('/account/orders')) return 'orders';
  if (pathname.startsWith('/account/favorites')) return 'favorites';
  if (pathname.startsWith('/account/rewards')) return 'points';
  if (pathname.startsWith('/account/coupons')) return 'vouchers';
  if (pathname.startsWith('/account/addresses')) return 'addresses';
  if (pathname.startsWith('/account/profile')) return 'profile';
  if (pathname.startsWith('/account/support')) return 'support';
  return 'overview';
}

function pathFromTab(tab: TabId): string {
  switch (tab) {
    case 'orders':
      return '/account/orders';
    case 'favorites':
      return '/account/favorites';
    case 'points':
      return '/account/rewards';
    case 'vouchers':
      return '/account/coupons';
    case 'addresses':
      return '/account/addresses';
    case 'profile':
      return '/account/profile';
    case 'support':
      return '/account/support';
    default:
      return '/account';
  }
}

export const AccountLayout: React.FC = () => {
  const {
    currentUser,
    logoutCustomer,
    accountOrders,
    favorites,
    products,
    coupons,
    rewardsLedger,
    accountTickets,
    authProvider,
    authLoading,
    loading,
    error,
    reloadAccountData,
    saveProfile,
    saveAddresses,
    removeFavoritePersisted,
    addToCart,
  } = useAccountData();

  const location = useLocation();
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();

  const [activeTab, setActiveTab] = useState<TabId>(() => tabFromPath(location.pathname));
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [signOutConfirm, setSignOutConfirm] = useState(false);

  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [quickToast, setQuickToast] = useState<string | null>(null);

  const [favError, setFavError] = useState<string | null>(null);
  const [removingFavId, setRemovingFavId] = useState<string | null>(null);

  const [editingAddr, setEditingAddr] = useState<SavedAddress | null>(null);
  const [isNewAddr, setIsNewAddr] = useState(false);
  const [addrNeedsConfirm, setAddrNeedsConfirm] = useState(false);
  const [addrLegacyText, setAddrLegacyText] = useState('');
  const [addrSaving, setAddrSaving] = useState(false);
  const [addrMsg, setAddrMsg] = useState<{ text: string; isError?: boolean } | null>(null);

  const [profileName, setProfileName] = useState(currentUser?.full_name || '');
  const [profilePhone, setProfilePhone] = useState(currentUser?.phone || '');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ text: string; isError?: boolean } | null>(null);

  useEffect(() => {
    setActiveTab(tabFromPath(location.pathname));
  }, [location.pathname]);

  useEffect(() => {
    setProfileName(currentUser?.full_name || '');
    setProfilePhone(currentUser?.phone || '');
  }, [currentUser?.id, currentUser?.full_name, currentUser?.phone]);

  const selectTab = (tab: TabId) => {
    setActiveTab(tab);
    const nextPath = pathFromTab(tab);
    if (location.pathname !== nextPath) navigate(nextPath, { replace: false });
  };

  if (authLoading) {
    return (
      <div className="bg-gradient-to-b from-[#FBE8F0] via-[#FCEFF5] to-[#F9E3EE] py-6 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[1320px] grid grid-cols-1 gap-4 lg:gap-5 lg:grid-cols-[216px_1fr]">
          <div className="hidden lg:block h-64 rounded-[20px] border border-[#702044]/10 bg-[#FFFDF9]/75 animate-pulse" />
          <div className="space-y-3.5">
            <div className="h-20 rounded-[20px] border border-[#702044]/10 bg-[#FFFDF9]/75 animate-pulse" />
            <div className="h-24 rounded-[20px] border border-[#702044]/10 bg-[#FFFDF9]/75 animate-pulse" />
            <div className="h-16 rounded-[20px] border border-[#702044]/10 bg-[#FFFDF9]/75 animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="bg-gradient-to-b from-[#FDF0F6] to-[#FFF7FB] py-16 px-6 text-center">
        <h2 className="font-heading text-3xl text-[#702044]">Sign in to your account</h2>
        <p className="mt-1.5 font-body text-sm text-[#702044]/70">
          Track deliveries, revisit favorites, and check your Allure Points.
        </p>
        <Link
          to="/login"
          className="mt-5 inline-block rounded-full bg-[#702044] px-8 py-2.5 font-body text-xs font-semibold text-[#FFFDF9] hover:bg-[#4E122D] active:scale-95 transition-all"
        >
          Sign in
        </Link>
      </div>
    );
  }

  const resolvedFullName = (currentUser.full_name || '').trim();
  const firstName = resolvedFullName ? resolvedFullName.split(/\s+/)[0] : '';
  const memberDisplayName = resolvedFullName || 'Allure Member';
  const greetingText = firstName ? `Welcome back, ${firstName}` : 'Welcome';
  const mobileGreeting = firstName ? `Hi, ${firstName}` : 'Welcome';
  const activeOrders = accountOrders.filter(isActiveOrder);
  const primaryOrder = activeOrders[0] || accountOrders[0] || null;
  const primaryIsActive = primaryOrder ? isActiveOrder(primaryOrder) : false;
  const primaryAwaiting = primaryOrder ? isAwaitingPaymentReview(primaryOrder) : false;
  const recentOrders = accountOrders.slice(0, 3);

  const favoriteProducts = products.filter(p => favorites.includes(p.id) && p.status === 'active');
  const nowTs = Date.now();
  const eligibleCoupons = coupons.filter(c => {
    const exp = c.expiry_date ? new Date(c.expiry_date).getTime() : Infinity;
    return c.status === 'Active' && (Number.isNaN(exp) || exp >= nowTs);
  });

  const navItems: {
    id: TabId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutGrid },
    { id: 'orders', label: 'My Orders', icon: Package, badge: activeOrders.length || undefined },
    { id: 'favorites', label: 'Favorites', icon: Heart, badge: favoriteProducts.length || undefined },
    { id: 'points', label: 'Allure Points', icon: Sparkles },
    { id: 'vouchers', label: 'Vouchers', icon: Tag, badge: eligibleCoupons.length || undefined },
    { id: 'addresses', label: 'Addresses', icon: MapPin },
    { id: 'profile', label: 'Profile & Security', icon: UserIcon },
    {
      id: 'support',
      label: 'Help & Support',
      icon: HelpCircle,
      badge: accountTickets.filter(t => t.status !== 'Resolved').length || undefined,
    },
  ];

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // clipboard fallback ignored; show confirmation
    }
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleQuickPdf = (order: Order) => {
    const res = downloadOrderReceiptPdf(order, currentUser.email);
    setQuickToast(res.success ? `Saved PDF for ${order.order_number}` : res.error || 'PDF failed');
    setTimeout(() => setQuickToast(null), 2500);
  };

  const handleRemoveFavorite = async (productId: string) => {
    setFavError(null);
    setRemovingFavId(productId);
    const res = await removeFavoritePersisted(productId);
    setRemovingFavId(null);
    if (!res.success) {
      setFavError(res.error || 'Could not remove item. Please retry.');
    }
  };

  const openNewAddress = () => {
    setIsNewAddr(true);
    setAddrNeedsConfirm(false);
    setAddrLegacyText('');
    setAddrMsg(null);
    setEditingAddr({
      id: `addr_${Date.now()}`,
      label: 'Home',
      is_default: (currentUser.addresses || []).length === 0,
      full_name: currentUser.full_name,
      phone: currentUser.phone || '+63 ',
      address_line: '',
      barangay: '',
      city: '',
      province: '',
      region: '',
      postal_code: '',
      region_code: undefined,
      province_code: undefined,
      city_code: undefined,
      barangay_code: undefined,
    });
  };

  const openEditAddress = async (addr: SavedAddress) => {
    setIsNewAddr(false);
    setAddrMsg(null);
    setAddrLegacyText(
      [addr.barangay, addr.city, addr.province, addr.region].filter(Boolean).join(', ')
    );
    try {
      const ds = await loadPsgcDataset();
      const res = resolveLegacyAddress(ds, addr);
      setAddrNeedsConfirm(res.needsConfirmation);
      setEditingAddr({
        ...addr,
        ...res.resolved,
      });
    } catch {
      setAddrNeedsConfirm(!addr.region_code || !addr.city_code || !addr.barangay_code);
      setEditingAddr({ ...addr });
    }
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAddr) return;
    setAddrSaving(true);
    setAddrMsg(null);

    const validation = await validatePhilippineAddress(editingAddr);
    if (!validation.valid) {
      setAddrSaving(false);
      setAddrMsg({ text: validation.error || 'Please complete all Philippine address fields.', isError: true });
      return;
    }

    const toSave: SavedAddress = { ...editingAddr, psgc_version: '2025-nir-v1' };
    const existing = currentUser.addresses || [];
    let nextList: SavedAddress[] = isNewAddr
      ? [...existing, toSave]
      : existing.map(a => (a.id === toSave.id ? toSave : a));
    if (toSave.is_default) {
      nextList = nextList.map(a => ({ ...a, is_default: a.id === toSave.id }));
    }
    const res = await saveAddresses(nextList);
    setAddrSaving(false);
    if (!res.success) {
      setAddrMsg({ text: res.error || 'Could not save address.', isError: true });
      return;
    }
    setEditingAddr(null);
    setAddrNeedsConfirm(false);
    setAddrMsg({ text: 'Address saved.' });
    setTimeout(() => setAddrMsg(null), 2500);
  };

  const handleSetDefaultAddress = async (id: string) => {
    setAddrMsg(null);
    const nextList = (currentUser.addresses || []).map(a => ({ ...a, is_default: a.id === id }));
    const res = await saveAddresses(nextList);
    setAddrMsg(
      res.success
        ? { text: 'Default address updated.' }
        : { text: res.error || 'Update failed.', isError: true }
    );
    setTimeout(() => setAddrMsg(null), 2500);
  };

  const handleDeleteAddress = async (id: string) => {
    setAddrMsg(null);
    const nextList = (currentUser.addresses || []).filter(a => a.id !== id);
    const res = await saveAddresses(nextList);
    setAddrMsg(
      res.success
        ? { text: 'Address removed.' }
        : { text: res.error || 'Could not remove address.', isError: true }
    );
    setTimeout(() => setAddrMsg(null), 2500);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileMsg(null);
    const res = await saveProfile({ full_name: profileName, phone: profilePhone });
    setProfileSaving(false);
    setProfileMsg(
      res.success
        ? { text: 'Profile updated.' }
        : { text: res.error || 'Could not save profile.', isError: true }
    );
  };

  const tierTarget = currentUser.tier === 'Plum' ? 15000 : currentUser.tier === 'Rose' ? 15000 : 6000;
  const tierProgress = Math.min(100, Math.round(((currentUser.total_spent || 0) / tierTarget) * 100));

  return (
    <div className="bg-gradient-to-b from-[#FBE8F0] via-[#FCEFF5] to-[#F9E3EE] py-4 sm:py-6 overflow-x-clip">
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
        {/* Mobile compact header & pill nav */}
        <div className="lg:hidden mb-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h1 className="font-heading text-xl font-medium text-[#702044] truncate">
              {mobileGreeting}
            </h1>
            <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[#702044] px-2.5 py-0.5 font-body text-[10px] font-semibold text-[#FFFDF9]">
              <Sparkles className="h-2.5 w-2.5 text-[#F6B4CE]" />
              {currentUser.tier}
            </span>
          </div>

          <nav
            aria-label="Account sections"
            className="flex gap-1.5 overflow-x-auto pb-1 -mx-4 px-4"
            style={{ scrollbarWidth: 'none' }}
          >
            {navItems.map(item => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full px-3.5 font-body text-[11.5px] font-semibold whitespace-nowrap active:scale-95 transition-all focus:outline-none focus:ring-2 focus:ring-[#E86A9B] ${
                    active
                      ? 'bg-[#702044] text-[#FFFDF9]'
                      : 'border border-[#702044]/15 bg-[#FFFDF9]/90 text-[#702044]/80'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.badge !== undefined && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[9.5px] leading-none ${
                        active ? 'bg-white/20 text-white' : 'bg-[#FBE4EE] text-[#702044]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:gap-5 lg:grid-cols-[216px_1fr] items-start">
          {/* Desktop compact warm sidebar with gliding pill indicator */}
          <aside className="hidden lg:block sticky top-24 rounded-[20px] border border-[#702044]/12 bg-[#FFFDF9]/92 p-3 space-y-2.5 shadow-[0_10px_28px_-22px_rgba(112,32,68,0.35)]">
            <div className="px-2 pb-2.5 border-b border-[#702044]/10 space-y-1.5">
              <p className="font-heading text-lg font-medium text-[#702044] leading-tight break-words">
                {memberDisplayName}
              </p>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FBE4EE] px-2.5 py-0.5 font-body text-[10px] font-semibold text-[#702044]">
                <Sparkles className="h-2.5 w-2.5 text-[#E86A9B]" />
                {currentUser.tier} Member
              </span>
            </div>

            <nav aria-label="Account menu" className="space-y-0.5">
              {navItems.map(item => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectTab(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`relative flex min-h-[38px] w-full items-center justify-between rounded-xl px-3 py-1.5 font-body text-xs transition-colors active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-[#E86A9B] ${
                      active
                        ? 'text-[#FFFDF9] font-semibold'
                        : 'text-[#702044]/78 hover:bg-[#FBE4EE]/60 hover:text-[#702044]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="account-nav-pill"
                        transition={{ duration: reduceMotion ? 0 : 0.22, ease: EASE }}
                        className="absolute inset-0 rounded-xl bg-[#702044]"
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-2.5">
                      <Icon className={`h-3.5 w-3.5 ${active ? 'text-[#F6B4CE]' : 'text-[#702044]/55'}`} />
                      {item.label}
                    </span>
                    {item.badge !== undefined && (
                      <span
                        className={`relative z-10 rounded-full px-1.5 py-0.5 text-[9.5px] font-semibold leading-none ${
                          active ? 'bg-white/20 text-white' : 'bg-[#FBE4EE] text-[#702044]'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}

              <div className="pt-2 mt-2 border-t border-[#702044]/10">
                <button
                  type="button"
                  onClick={() => setSignOutConfirm(true)}
                  className="flex min-h-[36px] w-full items-center gap-2.5 rounded-xl px-3 py-1.5 font-body text-xs text-[#702044]/65 hover:bg-[#FBE4EE]/60 hover:text-[#702044] active:scale-[0.98] transition-all focus:outline-none focus:ring-2 focus:ring-[#E86A9B]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </div>
            </nav>
          </aside>

          {/* Main Content */}
          <main className="min-w-0 space-y-3.5">
            {error && (
              <div className="rounded-2xl border border-[#E86A9B]/35 bg-[#FFFDF9] px-4 py-2.5 text-xs font-body text-[#702044] flex flex-wrap items-center justify-between gap-2">
                <span>Could not refresh account data: {error}</span>
                <button
                  type="button"
                  onClick={() => { void reloadAccountData(); }}
                  className="inline-flex items-center gap-1 rounded-full bg-[#702044] px-3 py-1 text-[11px] font-semibold text-white"
                >
                  <RefreshCw className="h-3 w-3" /> Retry
                </button>
              </div>
            )}

            {quickToast && (
              <p
                role="status"
                aria-live="polite"
                className="rounded-xl bg-[#702044] px-3.5 py-2 text-xs font-body text-[#FFFDF9] inline-block"
              >
                {quickToast}
              </p>
            )}

            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0, y: -4 }}
                transition={{ duration: 0.18, ease: EASE }}
                className="space-y-3.5"
              >
                {/* 1. OVERVIEW — Compact, Blush/Cream, Zero Dead Space */}
                {activeTab === 'overview' && (
                  <>
                    {/* Focal Greeting Strip with subtle tonal gradient + faint monogram */}
                    <section className="relative overflow-hidden rounded-[20px] border border-[#702044]/10 bg-gradient-to-r from-[#F4CBE0] via-[#F9DFEC] to-[#FFFDF9] px-5 py-3.5 flex items-center justify-between gap-4">
                      <img
                        src={BRAND_ASSETS.monogram}
                        alt=""
                        aria-hidden="true"
                        className="pointer-events-none absolute -right-3 -bottom-5 h-28 w-28 object-contain opacity-[0.07]"
                      />
                      <div className="relative z-10 min-w-0">
                        <h1 className="font-heading text-2xl sm:text-[28px] font-medium text-[#702044] leading-tight">
                          {greetingText}
                        </h1>
                        {!resolvedFullName && (
                          <button
                            type="button"
                            onClick={() => selectTab('profile')}
                            className="mt-0.5 inline-flex items-center gap-1 font-body text-[11px] font-semibold text-[#702044] underline underline-offset-2 hover:text-[#4E122D]"
                          >
                            Add your name in Profile
                          </button>
                        )}
                        <p className="font-body text-xs text-[#702044]/72 mt-0.5">
                          {activeOrders.length > 0
                            ? `${activeOrders.length} ${activeOrders.length === 1 ? 'delivery' : 'deliveries'} in progress · ${currentUser.points} Allure pts`
                            : `${currentUser.points} Allure pts · ${eligibleCoupons.length} vouchers ready`}
                        </p>
                      </div>
                      <span className="relative z-10 hidden sm:inline-flex shrink-0 items-center gap-1 rounded-full bg-[#702044] px-3 py-1 font-body text-[10.5px] font-semibold text-[#FFFDF9]">
                        <Sparkles className="h-3 w-3 text-[#F6B4CE]" />
                        {currentUser.tier} Circle
                      </span>
                    </section>

                    {/* Active / Latest Order Summary — 2 Compact Groups */}
                    {loading && !primaryOrder ? (
                      <div className="h-24 rounded-[20px] border border-[#702044]/10 bg-[#FFFDF9]/80 animate-pulse" />
                    ) : primaryOrder ? (
                      <section className="group rounded-[20px] border border-[#702044]/12 bg-[#FFFDF9] p-4 shadow-[0_12px_30px_-24px_rgba(112,32,68,0.35)] flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 transition-colors hover:border-[#702044]/25">
                        {/* Left group: product thumbnail + order details + tracking + ETA */}
                        <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                          <div className="h-16 w-16 sm:h-[72px] sm:w-[72px] shrink-0 overflow-hidden rounded-2xl bg-[#FBE4EE] ring-1 ring-[#702044]/10 flex items-center justify-center">
                            {primaryOrder.items?.[0]?.image ? (
                              <img
                                src={primaryOrder.items[0].image}
                                alt={primaryOrder.items[0].name}
                                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                              />
                            ) : (
                              <Package className="h-6 w-6 text-[#702044]/40" />
                            )}
                          </div>
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-body text-[10px] font-semibold uppercase tracking-[0.18em] text-[#E86A9B]">
                                {primaryIsActive
                                  ? primaryAwaiting
                                    ? 'Payment review'
                                    : 'On the way'
                                  : 'Latest order'}
                              </span>
                              <span className="font-heading text-lg font-semibold text-[#702044] break-all">
                                {primaryOrder.order_number}
                              </span>
                            </div>
                            <p className="font-body text-xs text-[#702044]/70">
                              {formatPhtDateTime(primaryOrder.placed_at) || primaryOrder.placed_at} ·{' '}
                              {primaryOrder.items_count || primaryOrder.items?.length || 0}{' '}
                              {(primaryOrder.items_count || primaryOrder.items?.length || 0) === 1 ? 'item' : 'items'}
                            </p>
                            {(primaryOrder.tracking_number || (primaryIsActive && primaryOrder.eta)) && (
                              <p className="font-body text-[11.5px] text-[#4b6039] flex flex-wrap items-center gap-x-2">
                                {primaryOrder.tracking_number && (
                                  <span className="break-all">
                                    Tracking: <strong className="text-[#702044]">{primaryOrder.tracking_number}</strong>
                                  </span>
                                )}
                                {primaryIsActive && primaryOrder.eta && <span>· {primaryOrder.eta}</span>}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Right group: status pill + Playfair total + Track/View CTA */}
                        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0 border-t sm:border-t-0 border-[#702044]/10 pt-2.5 sm:pt-0">
                          <div className="flex sm:flex-col items-center sm:items-end gap-2 sm:gap-0.5">
                            <span className="rounded-full bg-[#FBE4EE] px-2.5 py-0.5 font-body text-[10.5px] font-semibold text-[#702044]">
                              {formatFulfillmentLabel(primaryOrder.status)}
                            </span>
                            <span className="font-heading text-xl font-semibold text-[#702044]">
                              {formatPrice(primaryOrder.total)}
                            </span>
                          </div>
                          {primaryIsActive && !primaryAwaiting ? (
                            <Link
                              to={`/track-order?ref=${encodeURIComponent(primaryOrder.order_number)}&email=${encodeURIComponent(primaryOrder.user_email)}`}
                              className="group/btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#702044] px-4 py-1.5 font-body text-xs font-semibold text-[#FFFDF9] hover:bg-[#4E122D] active:scale-95 transition-all"
                            >
                              <Truck className="h-3.5 w-3.5" />
                              <span>Track order</span>
                              <ArrowRight className="h-3 w-3 transition-transform group-hover/btn:translate-x-0.5" />
                            </Link>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setSelectedOrder(primaryOrder)}
                              className="group/btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#702044] px-4 py-1.5 font-body text-xs font-semibold text-[#FFFDF9] hover:bg-[#4E122D] active:scale-95 transition-all"
                            >
                              <span>View order</span>
                              <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover/btn:translate-x-0.5" />
                            </button>
                          )}
                        </div>
                      </section>
                    ) : (
                      <section className="rounded-[20px] border border-[#702044]/12 bg-[#FFFDF9] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="h-11 w-11 rounded-2xl bg-[#FBE4EE] flex items-center justify-center shrink-0">
                            <ShoppingBag className="h-5 w-5 text-[#702044]" />
                          </div>
                          <div>
                            <p className="font-heading text-lg font-medium text-[#702044]">Ready for your first ritual?</p>
                            <p className="font-body text-xs text-[#702044]/65">Your orders and receipts will appear right here.</p>
                          </div>
                        </div>
                        <Link
                          to="/shop"
                          className="inline-flex min-h-[40px] items-center justify-center rounded-full bg-[#702044] px-5 text-xs font-semibold text-[#FFFDF9] hover:bg-[#4E122D] active:scale-95 transition-all"
                        >
                          Start shopping
                        </Link>
                      </section>
                    )}

                    {/* Slim Tinted Shortcut Strip (Favorites · Allure Points · Vouchers) */}
                    <section
                      aria-label="Account shortcuts"
                      className="rounded-[18px] border border-[#702044]/10 bg-[#F4D5E5]/75 grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#702044]/10 overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => selectTab('favorites')}
                        className="group flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-[#EFC6DB]/75 active:scale-[0.99] transition-all focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#E86A9B]"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FFFDF9] text-[#E86A9B]">
                            <Heart className="h-4 w-4 transition-transform group-hover:scale-110" />
                          </span>
                          <div className="min-w-0">
                            <p className="font-body text-xs font-semibold text-[#702044]">Favorites</p>
                            <p className="font-body text-[11px] text-[#702044]/70 truncate">
                              {favoriteProducts.length} saved
                            </p>
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 text-[#702044]/45 transition-transform group-hover:translate-x-0.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => selectTab('points')}
                        className="group flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-[#EFC6DB]/75 active:scale-[0.99] transition-all focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#E86A9B]"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FFFDF9] text-[#702044]">
                            <Sparkles className="h-4 w-4 transition-transform group-hover:scale-110" />
                          </span>
                          <div className="min-w-0">
                            <p className="font-body text-xs font-semibold text-[#702044]">Allure Points</p>
                            <p className="font-body text-[11px] text-[#702044]/70 truncate">
                              {currentUser.points} pts · {currentUser.tier}
                            </p>
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 text-[#702044]/45 transition-transform group-hover:translate-x-0.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => selectTab('vouchers')}
                        className="group flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-[#EFC6DB]/75 active:scale-[0.99] transition-all focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#E86A9B]"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FFFDF9] text-[#E86A9B]">
                            <Tag className="h-4 w-4 transition-transform group-hover:scale-110" />
                          </span>
                          <div className="min-w-0">
                            <p className="font-body text-xs font-semibold text-[#702044]">Vouchers</p>
                            <p className="font-body text-[11px] text-[#702044]/70 truncate">
                              {eligibleCoupons.length} eligible {eligibleCoupons.length === 1 ? 'offer' : 'offers'}
                            </p>
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 text-[#702044]/45 transition-transform group-hover:translate-x-0.5" />
                      </button>
                    </section>

                    {/* Recent Purchases — Compact Rows directly beneath shortcuts */}
                    {recentOrders.length > 0 && (
                      <section className="rounded-[20px] border border-[#702044]/12 bg-[#FFFDF9] overflow-hidden">
                        <div className="flex items-center justify-between px-4 py-3 border-b border-[#702044]/10 bg-[#FDF3F7]">
                          <h2 className="font-heading text-base font-semibold text-[#702044]">
                            Recent Purchases
                          </h2>
                          <button
                            type="button"
                            onClick={() => selectTab('orders')}
                            className="inline-flex items-center gap-1 font-body text-xs font-semibold text-[#702044] hover:text-[#E86A9B] transition-colors"
                          >
                            Full history <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div className="divide-y divide-[#702044]/10">
                          {recentOrders.map(ord => {
                            const rMeta = getReceiptMeta(ord);
                            return (
                              <div
                                key={ord.order_number}
                                className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 px-4 py-2.5 hover:bg-[#FDF5F9] transition-colors"
                              >
                                <div className="flex items-center gap-3 min-w-0 flex-1">
                                  <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-[#FBE4EE] ring-1 ring-[#702044]/10 flex items-center justify-center">
                                    {ord.items?.[0]?.image ? (
                                      <img
                                        src={ord.items[0].image}
                                        alt={ord.items[0].name}
                                        className="h-full w-full object-cover"
                                      />
                                    ) : (
                                      <Package className="h-4 w-4 text-[#702044]/40" />
                                    )}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="font-body text-xs font-bold text-[#702044] break-all">
                                        {ord.order_number}
                                      </span>
                                      <span className="rounded-full bg-[#FBE4EE] px-2 py-0.5 font-body text-[9.5px] font-semibold text-[#702044]">
                                        {formatFulfillmentLabel(ord.status)}
                                      </span>
                                    </div>
                                    <p className="font-body text-[11px] text-[#702044]/60 truncate">
                                      {formatPhtDateTime(ord.placed_at) || ord.placed_at}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2 shrink-0 ml-auto">
                                  <span className="font-heading text-base font-semibold text-[#702044] mr-1">
                                    {formatPrice(ord.total)}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => setSelectedOrder(ord)}
                                    className="min-h-[34px] rounded-full border border-[#702044]/18 bg-white px-3 font-body text-[11px] font-semibold text-[#702044] hover:bg-[#FBE4EE] active:scale-95 transition-all"
                                  >
                                    View order
                                  </button>
                                  {rMeta.isOfficialReceipt && (
                                    <button
                                      type="button"
                                      onClick={() => handleQuickPdf(ord)}
                                      aria-label={`Download PDF receipt for ${ord.order_number}`}
                                      className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-full border border-[#702044]/18 bg-white text-[#702044] hover:bg-[#FBE4EE] active:scale-95 transition-all"
                                      title="Download PDF receipt"
                                    >
                                      <Download className="h-3.5 w-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </section>
                    )}
                  </>
                )}

                {/* 2. MY ORDERS & HISTORY */}
                {activeTab === 'orders' && (
                  <AccountOrdersSection
                    orders={accountOrders}
                    userEmail={currentUser.email}
                    loading={loading}
                    onSelectOrder={setSelectedOrder}
                  />
                )}

                {/* 3. FAVORITES */}
                {activeTab === 'favorites' && (
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between">
                      <h2 className="font-heading text-2xl font-medium text-[#702044]">
                        Favorites ({favoriteProducts.length})
                      </h2>
                      <Link to="/shop" className="font-body text-xs font-semibold text-[#E86A9B] hover:text-[#702044]">
                        Explore shop →
                      </Link>
                    </div>

                    {favError && (
                      <p role="alert" className="rounded-xl bg-[#E86A9B]/15 px-3.5 py-2 text-xs font-semibold text-[#7d1f44]">
                        {favError}
                      </p>
                    )}

                    {favoriteProducts.length === 0 ? (
                      <div className="rounded-[20px] border border-[#702044]/10 bg-[#FFFDF9] px-5 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FBE4EE] text-[#E86A9B]">
                            <Heart className="h-5 w-5" />
                          </span>
                          <div>
                            <p className="font-heading text-lg text-[#702044]">No saved products yet</p>
                            <p className="font-body text-xs text-[#702044]/65">Tap the heart on any item to keep it here.</p>
                          </div>
                        </div>
                        <Link
                          to="/shop"
                          className="inline-flex min-h-[38px] items-center justify-center rounded-full bg-[#702044] px-5 text-xs font-semibold text-[#FFFDF9] active:scale-95 transition-all"
                        >
                          Browse shop
                        </Link>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                        {favoriteProducts.map(prod => {
                          const hasSale = Boolean(prod.sale_price && prod.sale_price > 0 && prod.sale_price < prod.price);
                          const displayPrice = hasSale ? prod.sale_price! : prod.price;
                          const soldOut = prod.stock <= 0;
                          return (
                            <article
                              key={prod.id}
                              className="group flex flex-col rounded-[20px] border border-[#702044]/12 bg-[#FFFDF9] overflow-hidden"
                            >
                              <Link to={`/product/${prod.slug}`} className="aspect-[4/3] w-full bg-[#FBE4EE] overflow-hidden block">
                                {prod.images?.[0] ? (
                                  <img
                                    src={prod.images[0]}
                                    alt={prod.name}
                                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                  />
                                ) : (
                                  <div className="h-full w-full flex items-center justify-center">
                                    <Package className="h-8 w-8 text-[#702044]/30" />
                                  </div>
                                )}
                              </Link>
                              <div className="flex-1 p-3.5 flex flex-col justify-between gap-2.5">
                                <div>
                                  <p className="font-heading text-base font-medium text-[#702044] line-clamp-1">
                                    {prod.name}
                                  </p>
                                  <div className="mt-0.5 flex items-baseline gap-2">
                                    <span className="font-heading text-lg font-semibold text-[#702044]">
                                      {formatPrice(displayPrice)}
                                    </span>
                                    {hasSale && (
                                      <span className="text-xs line-through text-[#702044]/40">
                                        {formatPrice(prod.price)}
                                      </span>
                                    )}
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={soldOut}
                                    onClick={() => addToCart(prod, 1)}
                                    className="flex-1 min-h-[36px] rounded-full bg-[#702044] px-3 text-[11px] font-semibold text-[#FFFDF9] hover:bg-[#4E122D] active:scale-95 transition-all disabled:opacity-40"
                                  >
                                    {soldOut ? 'Sold out' : 'Add to bag'}
                                  </button>
                                  <Link
                                    to={`/product/${prod.slug}`}
                                    className="min-h-[36px] inline-flex items-center rounded-full border border-[#702044]/15 bg-white px-3 text-[11px] font-semibold text-[#702044] hover:bg-[#FBE4EE]"
                                  >
                                    View
                                  </Link>
                                  <motion.button
                                    whileTap={reduceMotion ? undefined : { scale: 0.86 }}
                                    type="button"
                                    aria-label={`Remove ${prod.name} from favorites`}
                                    disabled={removingFavId === prod.id}
                                    onClick={() => { void handleRemoveFavorite(prod.id); }}
                                    className="flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-full border border-[#702044]/15 bg-white text-[#702044]/60 hover:text-[#E86A9B] hover:border-[#E86A9B]/40 disabled:opacity-40"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </motion.button>
                                </div>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* 4. ALLURE POINTS */}
                {activeTab === 'points' && (
                  <div className="space-y-3.5">
                    <h2 className="font-heading text-2xl font-medium text-[#702044]">Allure Points</h2>

                    <div className="relative overflow-hidden rounded-[20px] bg-gradient-to-br from-[#702044] to-[#4E122D] p-5 text-[#FFFDF9] space-y-3.5">
                      <img
                        src={BRAND_ASSETS.monogram}
                        alt=""
                        aria-hidden="true"
                        className="pointer-events-none absolute -right-4 -bottom-6 h-28 w-28 object-contain brightness-0 invert opacity-[0.08]"
                      />
                      <div className="relative z-10 flex flex-wrap items-end justify-between gap-3">
                        <div>
                          <p className="font-body text-xs text-[#FFFDF9]/75">Available balance</p>
                          <p className="font-heading text-3xl sm:text-4xl font-semibold">
                            {currentUser.points} <span className="text-base font-normal text-[#FFFDF9]/75">pts</span>
                          </p>
                          <p className="font-body text-xs text-[#FBE4EE]">
                            Worth {formatPrice(Math.floor(currentUser.points / 100) * 50)} (100 pts = ₱50 · cap 2,000 pts)
                          </p>
                        </div>
                        <span className="rounded-full bg-white/15 px-3 py-1 font-body text-xs font-semibold">
                          {currentUser.tier} Tier
                        </span>
                      </div>

                      <div className="relative z-10 space-y-1 border-t border-white/15 pt-3">
                        <div className="flex justify-between font-body text-[11.5px] text-[#FFFDF9]/85">
                          <span>Lifetime spend: {formatPrice(currentUser.total_spent || 0)}</span>
                          <span>
                            {currentUser.tier === 'Plum'
                              ? 'Highest tier reached'
                              : `Next tier at ${formatPrice(tierTarget)}`}
                          </span>
                        </div>
                        <div
                          role="progressbar"
                          aria-valuenow={tierProgress}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-label="Tier progress"
                          className="h-2 w-full rounded-full bg-white/20 overflow-hidden"
                        >
                          <div className="h-full rounded-full bg-[#E86A9B]" style={{ width: `${tierProgress}%` }} />
                        </div>
                      </div>
                    </div>

                    <div className="rounded-[20px] border border-[#702044]/10 bg-[#FFFDF9] p-4 space-y-2">
                      <h3 className="font-heading text-base font-semibold text-[#702044]">Points history</h3>
                      {rewardsLedger.length === 0 ? (
                        <p className="font-body text-xs text-[#702044]/65 py-2">
                          No points transactions yet — earn 1 point per ₱100 spent.
                        </p>
                      ) : (
                        <div className="divide-y divide-[#702044]/10 font-body text-xs">
                          {rewardsLedger.map(row => (
                            <div key={row.id} className="py-2.5 flex items-center justify-between gap-3">
                              <div className="min-w-0">
                                <p className="font-semibold text-[#702044] break-words">{row.note || row.type}</p>
                                <p className="text-[11px] text-[#702044]/55">{formatPhtDateTime(row.created_at)}</p>
                              </div>
                              <div className="text-right shrink-0">
                                <p className={`font-semibold ${row.points >= 0 ? 'text-[#4b6039]' : 'text-[#9a2a59]'}`}>
                                  {row.points >= 0 ? `+${row.points}` : row.points} pts
                                </p>
                                <p className="text-[10.5px] text-[#702044]/55">Bal: {row.balance_after}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* 5. VOUCHERS */}
                {activeTab === 'vouchers' && (
                  <div className="space-y-3.5">
                    <h2 className="font-heading text-2xl font-medium text-[#702044]">Vouchers</h2>

                    {coupons.length === 0 ? (
                      <div className="rounded-[20px] border border-[#702044]/10 bg-[#FFFDF9] p-6 text-xs text-[#702044]/65">
                        No vouchers available right now.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        {coupons.map(cp => {
                          const exp = cp.expiry_date ? new Date(cp.expiry_date).getTime() : Infinity;
                          const expired = !Number.isNaN(exp) && exp < nowTs;
                          const eligible = cp.status === 'Active' && !expired;
                          const isCopied = copiedCode === cp.code;
                          return (
                            <div
                              key={cp.code}
                              className={`rounded-[20px] border bg-[#FFFDF9] p-4 space-y-2.5 ${
                                eligible ? 'border-[#702044]/15' : 'border-[#702044]/10 opacity-65'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="rounded-full bg-[#FBE4EE] px-3 py-0.5 font-heading text-sm font-bold text-[#702044] break-all">
                                  {cp.code}
                                </span>
                                <span
                                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                                    eligible ? 'bg-[#A7B897]/25 text-[#3e5231]' : 'bg-[#702044]/10 text-[#702044]/60'
                                  }`}
                                >
                                  {expired ? 'Expired' : cp.status}
                                </span>
                              </div>
                              <div>
                                <p className="font-heading text-lg font-medium text-[#702044]">
                                  {cp.type === 'percent'
                                    ? `${cp.value}% off`
                                    : cp.type === 'fixed'
                                    ? `${formatPrice(cp.value)} off`
                                    : 'Free shipping'}
                                </p>
                                <p className="font-body text-xs text-[#702044]/72">{cp.description}</p>
                              </div>
                              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                                <p className="font-body text-[11px] text-[#702044]/60">
                                  Min. {formatPrice(cp.min_spend)} · Expires {cp.expiry_date}
                                </p>
                                {eligible && (
                                  <motion.button
                                    whileTap={reduceMotion ? undefined : { scale: 0.94 }}
                                    type="button"
                                    onClick={() => { void handleCopyCode(cp.code); }}
                                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-[#702044] px-3.5 text-[11px] font-semibold text-[#FFFDF9] hover:bg-[#4E122D] transition-colors"
                                  >
                                    {isCopied ? <Check className="h-3.5 w-3.5 text-[#C7DFB3]" /> : <Copy className="h-3.5 w-3.5" />}
                                    {isCopied ? 'Copied!' : 'Copy code'}
                                  </motion.button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* 6. ADDRESSES */}
                {activeTab === 'addresses' && (
                  <div className="space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h2 className="font-heading text-2xl font-medium text-[#702044]">Addresses</h2>
                      <button
                        type="button"
                        onClick={openNewAddress}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#702044] px-4 text-xs font-semibold text-[#FFFDF9] hover:bg-[#4E122D] active:scale-95 transition-all"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add address
                      </button>
                    </div>

                    {addrMsg && (
                      <p
                        role="status"
                        aria-live="polite"
                        className={`rounded-xl px-3.5 py-2 text-xs font-body ${
                          addrMsg.isError ? 'bg-[#E86A9B]/15 text-[#7d1f44]' : 'bg-[#A7B897]/25 text-[#3e5231]'
                        }`}
                      >
                        {addrMsg.text}
                      </p>
                    )}

                    {(currentUser.addresses || []).length === 0 ? (
                      <div className="rounded-[20px] border border-[#702044]/10 bg-[#FFFDF9] px-5 py-6 text-xs text-[#702044]/68">
                        No saved delivery addresses yet — add one for faster checkout.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        {(currentUser.addresses || []).map(addr => (
                          <div
                            key={addr.id}
                            className="rounded-[20px] border border-[#702044]/12 bg-[#FFFDF9] p-4 space-y-1.5 font-body text-xs text-[#702044]/80"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-heading text-base font-semibold text-[#702044]">{addr.label}</span>
                              {addr.is_default && (
                                <span className="rounded-full bg-[#A7B897]/25 px-2.5 py-0.5 text-[10px] font-semibold text-[#3e5231]">
                                  Default
                                </span>
                              )}
                            </div>
                            <p className="font-semibold text-[#702044]">{addr.full_name}</p>
                            <p className="break-words">{addr.address_line}</p>
                            <p className="break-words">
                              {[addr.barangay, addr.city, addr.province, addr.region, addr.postal_code]
                                .filter(Boolean)
                                .join(', ')}
                            </p>
                            <p>{addr.phone}</p>
                            <div className="flex flex-wrap gap-3 pt-2 border-t border-[#702044]/10">
                              <button
                                type="button"
                                onClick={() => { void openEditAddress(addr); }}
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#702044] hover:text-[#E86A9B]"
                              >
                                <Edit3 className="h-3 w-3" /> Edit
                              </button>
                              {!addr.is_default && (
                                <button
                                  type="button"
                                  onClick={() => { void handleSetDefaultAddress(addr.id); }}
                                  className="text-[11px] font-semibold text-[#4b6039] hover:underline"
                                >
                                  Set default
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => { void handleDeleteAddress(addr.id); }}
                                className="text-[11px] font-semibold text-[#9a2a59] hover:underline"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <AnimatePresence>
                      {editingAddr && (
                        <motion.form
                          initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={reduceMotion ? undefined : { opacity: 0, y: -4 }}
                          transition={{ duration: 0.18 }}
                          onSubmit={handleSaveAddress}
                          className="rounded-[20px] border border-[#702044]/15 bg-[#FFFDF9] p-5 space-y-3 text-xs font-body"
                        >
                          <h3 className="font-heading text-lg font-semibold text-[#702044]">
                            {isNewAddr ? 'Add Delivery Address' : `Edit ${editingAddr.label}`}
                          </h3>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <input required placeholder="Label (Home, Office)" value={editingAddr.label} onChange={e => setEditingAddr({ ...editingAddr, label: e.target.value })} className="h-10 rounded-xl border border-[#702044]/20 bg-white px-3" />
                            <input required placeholder="Recipient Full Name" value={editingAddr.full_name} onChange={e => setEditingAddr({ ...editingAddr, full_name: e.target.value })} className="h-10 rounded-xl border border-[#702044]/20 bg-white px-3" />
                            <input required placeholder="Phone Number" value={editingAddr.phone} onChange={e => setEditingAddr({ ...editingAddr, phone: e.target.value })} className="h-10 rounded-xl border border-[#702044]/20 bg-white px-3" />
                            <input required placeholder="Postal Code" value={editingAddr.postal_code} onChange={e => setEditingAddr({ ...editingAddr, postal_code: e.target.value })} className="h-10 rounded-xl border border-[#702044]/20 bg-white px-3" />
                          </div>
                          <PhilippineAddressSelector
                            idPrefix="acct-addr"
                            value={editingAddr}
                            needsLegacyConfirmation={addrNeedsConfirm}
                            legacyOriginalText={addrLegacyText}
                            onChange={nextGeo => {
                              setEditingAddr(prev => (prev ? { ...prev, ...nextGeo } : prev));
                              if (nextGeo.region_code && nextGeo.city_code && nextGeo.barangay_code) {
                                setAddrNeedsConfirm(false);
                              }
                            }}
                          />
                          <input required placeholder="House #, Street, Building, Subdivision / Sitio" value={editingAddr.address_line} onChange={e => setEditingAddr({ ...editingAddr, address_line: e.target.value })} className="h-10 w-full rounded-xl border border-[#702044]/20 bg-white px-3" />
                          <label className="flex items-center gap-2 text-[#702044]/80">
                            <input type="checkbox" checked={editingAddr.is_default} onChange={e => setEditingAddr({ ...editingAddr, is_default: e.target.checked })} />
                            Set as default delivery address
                          </label>
                          <div className="flex gap-2 pt-1">
                            <button type="button" onClick={() => setEditingAddr(null)} className="rounded-full border border-[#702044]/20 px-4 py-2 font-semibold">Cancel</button>
                            <button type="submit" disabled={addrSaving} className="rounded-full bg-[#702044] px-5 py-2 font-semibold text-white active:scale-95 transition-all disabled:opacity-50">
                              {addrSaving ? 'Saving…' : 'Save address'}
                            </button>
                          </div>
                        </motion.form>
                      )}
                    </AnimatePresence>
                  </div>
                )}

                {/* 7. PROFILE & SECURITY */}
                {activeTab === 'profile' && (
                  <div className="space-y-3.5">
                    <h2 className="font-heading text-2xl font-medium text-[#702044]">Profile &amp; Security</h2>

                    <div className="grid grid-cols-1 md:grid-cols-[1.3fr_1fr] gap-3.5 items-start">
                      <form onSubmit={handleSaveProfile} className="rounded-[20px] border border-[#702044]/12 bg-[#FFFDF9] p-5 space-y-3 font-body text-xs">
                        <div>
                          <label className="font-semibold text-[#702044]/80">Full Name</label>
                          <input
                            type="text"
                            required
                            placeholder="Add your full name"
                            value={profileName}
                            onChange={e => setProfileName(e.target.value)}
                            className="mt-1 h-10 w-full rounded-xl border border-[#702044]/20 bg-white px-3 text-[#702044]"
                          />
                        </div>
                        <div>
                          <label className="font-semibold text-[#702044]/80">Email Address</label>
                          <input
                            type="email"
                            disabled
                            value={currentUser.email}
                            className="mt-1 h-10 w-full rounded-xl border border-[#702044]/10 bg-[#FBE8F0]/50 px-3 text-[#702044]/65"
                          />
                        </div>
                        <div>
                          <label className="font-semibold text-[#702044]/80">Phone Number</label>
                          <input
                            type="tel"
                            value={profilePhone}
                            onChange={e => setProfilePhone(e.target.value)}
                            className="mt-1 h-10 w-full rounded-xl border border-[#702044]/20 bg-white px-3 text-[#702044]"
                          />
                        </div>

                        {profileMsg && (
                          <p
                            role="status"
                            aria-live="polite"
                            className={`rounded-xl px-3 py-2 ${
                              profileMsg.isError ? 'bg-[#E86A9B]/15 text-[#7d1f44]' : 'bg-[#A7B897]/25 text-[#3e5231]'
                            }`}
                          >
                            {profileMsg.text}
                          </p>
                        )}

                        <button
                          type="submit"
                          disabled={profileSaving}
                          className="min-h-[40px] rounded-full bg-[#702044] px-6 font-semibold text-[#FFFDF9] hover:bg-[#4E122D] active:scale-95 transition-all disabled:opacity-50"
                        >
                          {profileSaving ? 'Saving…' : 'Save changes'}
                        </button>
                      </form>

                      <div className="rounded-[20px] border border-[#702044]/12 bg-[#FBE7F0]/65 p-5 space-y-3 font-body text-xs">
                        <div className="flex items-center gap-2 font-heading text-base font-semibold text-[#702044]">
                          <ShieldCheck className="h-4 w-4 text-[#E86A9B]" />
                          Sign-in &amp; Security
                        </div>
                        <p className="text-[#702044]/75">
                          Signed in via <strong>{authProvider === 'google' ? 'Google' : 'Email & Password'}</strong>.
                        </p>
                        <div className="flex flex-col gap-2 pt-1">
                          {authProvider !== 'google' && (
                            <Link
                              to="/forgot-password"
                              className="inline-flex min-h-[38px] items-center justify-center rounded-full border border-[#702044]/20 bg-[#FFFDF9] px-4 font-semibold text-[#702044] hover:bg-[#FBE4EE]"
                            >
                              Reset password
                            </Link>
                          )}
                          <Link
                            to="/mfa"
                            className="inline-flex min-h-[38px] items-center justify-center rounded-full border border-[#702044]/20 bg-[#FFFDF9] px-4 font-semibold text-[#702044] hover:bg-[#FBE4EE]"
                          >
                            Two-factor settings
                          </Link>
                          <button
                            type="button"
                            onClick={() => setSignOutConfirm(true)}
                            className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full border border-[#E86A9B]/40 bg-[#FFFDF9] px-4 font-semibold text-[#9a2a59] hover:bg-[#FBE4EE] active:scale-95 transition-all"
                          >
                            <LogOut className="h-3.5 w-3.5" />
                            Sign out
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 8. HELP & SUPPORT */}
                {activeTab === 'support' && (
                  <div className="space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h2 className="font-heading text-2xl font-medium text-[#702044]">Help &amp; Support</h2>
                      <Link
                        to="/help"
                        className="inline-flex min-h-[38px] items-center rounded-full bg-[#702044] px-5 text-xs font-semibold text-[#FFFDF9] hover:bg-[#4E122D] active:scale-95 transition-all"
                      >
                        Open Help Center
                      </Link>
                    </div>

                    {accountTickets.length === 0 ? (
                      <div className="rounded-[20px] border border-[#702044]/10 bg-[#FFFDF9] px-5 py-6 text-xs text-[#702044]/68">
                        No support tickets yet — reach out anytime via the Help Center.
                      </div>
                    ) : (
                      <div className="rounded-[20px] border border-[#702044]/12 bg-[#FFFDF9] divide-y divide-[#702044]/10 overflow-hidden">
                        {accountTickets.map(t => (
                          <div key={t.id} className="p-4 space-y-1 font-body text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="font-heading text-base font-medium text-[#702044] break-words">
                                {t.subject}
                              </p>
                              <span className="rounded-full bg-[#FBE4EE] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#702044]">
                                {t.status}
                              </span>
                            </div>
                            <p className="text-[#702044]/72 break-words">{t.message}</p>
                            <p className="text-[11px] text-[#702044]/52">
                              {t.order_number ? `Order ${t.order_number} · ` : ''}
                              {formatPhtDateTime(t.created_at)}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>

      <OrderDetailsDrawer
        order={selectedOrder}
        userEmail={currentUser.email}
        onClose={() => setSelectedOrder(null)}
      />

      <AnimatePresence>
        {signOutConfirm && (
          <motion.div
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.16 }}
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-[240] flex items-center justify-center bg-[#4E122D]/45 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={reduceMotion ? false : { scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={reduceMotion ? undefined : { scale: 0.96, opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="w-full max-w-sm rounded-[24px] bg-[#FFFDF9] p-6 shadow-lift text-center space-y-3.5"
            >
              <h3 className="font-heading text-xl font-semibold text-[#702044]">
                Sign out of Allure?
              </h3>
              <p className="font-body text-xs text-[#702044]/70">
                Sign in again anytime to track deliveries and redeem points.
              </p>
              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setSignOutConfirm(false)}
                  className="flex-1 min-h-[40px] rounded-full border border-[#702044]/20 text-xs font-semibold text-[#702044]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    logoutCustomer();
                    navigate('/');
                  }}
                  className="flex-1 min-h-[40px] rounded-full bg-[#702044] text-xs font-semibold text-[#FFFDF9] hover:bg-[#4E122D] active:scale-95 transition-all"
                >
                  Sign out
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
