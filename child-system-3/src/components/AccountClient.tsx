'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  ArrowRight,
  ChevronDown,
  Download,
  Edit2,
  Heart,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  MapPin,
  Package,
  Plus,
  Sparkles,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { BrandLogo } from '@/components/BrandLogo';
import { OrderDetailsPanel } from '@/components/account/OrderDetailsPanel';
import { PhAddressSelector } from '@/components/PhAddressSelector';
import { getPostalCodeOptions, PsgcAddressValue, validatePsgcAddress } from '@/lib/psgc-data';
import { useAuth } from '@/context/AuthContext';
import { useWishlist } from '@/context/WishlistContext';
import { useToast } from '@/components/Toaster';
import { getProducts } from '@/lib/data';
import { subscribeToTable } from '@/lib/supabase';
import {
  formatPhDate,
  formatPhDateTime,
  getCustomerHelpData,
  getCustomerOrders,
  getCustomerRewardsData,
  getPaymentDisplay,
  getSavedAddresses,
  isActiveOrder,
  openPrintableReceipt,
  SavedAddress,
  saveSavedAddresses,
  updateCustomerProfileName,
} from '@/lib/account-data';
import { inferFulfilmentStage } from '@/lib/admin-data';
import {
  CustomerReward,
  Order,
  Product,
  ReturnDamage,
  RewardsLedgerEntry,
  SupportTicket,
} from '@/lib/types';
import { formatCurrency } from '@/lib/format';

type SectionId =
  | 'overview'
  | 'orders'
  | 'saved'
  | 'rewards'
  | 'addresses'
  | 'profile'
  | 'help';

const NAV_ITEMS: { id: SectionId; label: string; icon: React.ComponentType<{ className?: string; strokeWidth?: number }> }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'orders', label: 'My Orders', icon: Package },
  { id: 'saved', label: 'Saved Items', icon: Heart },
  { id: 'rewards', label: 'Atelier Rewards', icon: Sparkles },
  { id: 'addresses', label: 'Addresses', icon: MapPin },
  { id: 'profile', label: 'Profile', icon: UserIcon },
  { id: 'help', label: 'Help & Returns', icon: HelpCircle },
];

export function AccountClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user, isHydrated, openSignIn, logout } = useAuth();
  const { savedSlugs, removeFromWishlist } = useWishlist();
  const { toast } = useToast();

  const viewParam = (searchParams.get('view') || 'overview') as SectionId;
  const activeSection: SectionId = NAV_ITEMS.some((n) => n.id === viewParam)
    ? viewParam
    : 'overview';

  const [orders, setOrders] = useState<Order[]>([]);
  const [catalog, setCatalog] = useState<Product[]>([]);
  const [reward, setReward] = useState<CustomerReward | null>(null);
  const [ledger, setLedger] = useState<RewardsLedgerEntry[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [returnsList, setReturnsList] = useState<ReturnDamage[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [highlightedOrderId, setHighlightedOrderId] = useState<string | null>(null);
  const prevStatusMapRef = useRef<Record<string, string>>({});

  // Order history filters & pagination
  const [yearFilter, setYearFilter] = useState('All');
  const [monthFilter, setMonthFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [historyLimit, setHistoryLimit] = useState(6);

  // Addresses state
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [addrFormOpen, setAddrFormOpen] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [editingLegacyPostal, setEditingLegacyPostal] = useState<string | undefined>(undefined);
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrName, setAddrName] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrPsgc, setAddrPsgc] = useState<PsgcAddressValue>({
    region: 'NCR (Metro Manila)',
    province: '',
    city: 'City of Makati',
    barangay: 'Legaspi Village (San Lorenzo)',
    postalCode: '1229',
  });
  const [addrError, setAddrError] = useState<string | null>(null);

  // Profile state
  const [profileName, setProfileName] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  // Help accordion
  const [openHelpId, setOpenHelpId] = useState<string>('shipping');

  const navigateSection = (id: SectionId) => {
    if (id === 'overview') router.push('/account');
    else router.push(`/account?view=${id}`);
  };

  const loadAccountData = useCallback(async (isRefresh = false) => {
    if (!user?.email) {
      setOrders([]);
      setReward(null);
      setLedger([]);
      setTickets([]);
      setReturnsList([]);
      const prodRes = await getProducts({ limit: 100 });
      setCatalog(prodRes.items);
      setLoading(false);
      return;
    }

    if (!isRefresh) setLoading(true);
    const [ordRes, prodRes, rewRes] = await Promise.all([
      getCustomerOrders(user.email),
      getProducts({ limit: 100 }),
      getCustomerRewardsData(user.email),
    ]);

    // Detect live order status change for one-time highlight
    for (const o of ordRes.orders) {
      const sig = `${o.status}:${inferFulfilmentStage(o)}`;
      if (isRefresh && prevStatusMapRef.current[o.id] && prevStatusMapRef.current[o.id] !== sig) {
        setHighlightedOrderId(o.id);
        setTimeout(() => setHighlightedOrderId((cur) => (cur === o.id ? null : cur)), 2400);
      }
      prevStatusMapRef.current[o.id] = sig;
    }

    setOrders(ordRes.orders);
    setCatalog(prodRes.items);
    setReward(rewRes.reward);
    setLedger(rewRes.ledger);

    const helpRes = await getCustomerHelpData(
      user.email,
      ordRes.orders.map((o) => o.order_number)
    );
    setTickets(helpRes.tickets);
    setReturnsList(helpRes.returns);

    setAddresses(getSavedAddresses(user.email));
    setProfileName(user.name || '');
    setAddrName(user.name || '');
    setLoading(false);
  }, [user]);

  useEffect(() => {
    loadAccountData(false);
    const unsubOrders = subscribeToTable('orders', () => loadAccountData(true));
    const unsubProducts = subscribeToTable('products', () => loadAccountData(true));
    return () => {
      unsubOrders();
      unsubProducts();
    };
  }, [loadAccountData]);

  const savedProducts = useMemo(
    () =>
      savedSlugs
        .map((slug) => catalog.find((p) => p.slug === slug))
        .filter((p): p is Product => Boolean(p)),
    [savedSlugs, catalog]
  );

  const activeOrders = useMemo(() => orders.filter(isActiveOrder), [orders]);
  const pastOrders = useMemo(() => orders.filter((o) => !isActiveOrder(o)), [orders]);
  const leadOrder = activeOrders[0] || orders[0] || null;
  const recentOrders = useMemo(
    () => orders.filter((o) => o.id !== leadOrder?.id).slice(0, 3),
    [orders, leadOrder]
  );

  const availableYears = useMemo(() => {
    const set = new Set(pastOrders.map((o) => o.order_date.slice(0, 4)).filter(Boolean));
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [pastOrders]);

  const filteredPastOrders = useMemo(() => {
    return pastOrders.filter((o) => {
      if (yearFilter !== 'All' && !o.order_date.startsWith(yearFilter)) return false;
      if (monthFilter !== 'All' && Number(o.order_date.slice(5, 7)) !== Number(monthFilter)) return false;
      if (statusFilter !== 'All' && o.status !== statusFilter) return false;
      if (
        categoryFilter !== 'All' &&
        !o.items.some((it) => (it.category || '').toLowerCase() === categoryFilter.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [pastOrders, yearFilter, monthFilter, statusFilter, categoryFilter]);

  const visiblePastOrders = useMemo(
    () => filteredPastOrders.slice(0, historyLimit),
    [filteredPastOrders, historyLimit]
  );

  const hasOrderFilters =
    yearFilter !== 'All' || monthFilter !== 'All' || statusFilter !== 'All' || categoryFilter !== 'All';

  const clearOrderFilters = () => {
    setYearFilter('All');
    setMonthFilter('All');
    setCategoryFilter('All');
    setStatusFilter('All');
    setHistoryLimit(6);
  };

  const openNewAddressForm = () => {
    setEditingAddressId(null);
    setEditingLegacyPostal(undefined);
    setAddrLabel('Home');
    setAddrName(user?.name || '');
    setAddrPhone('');
    setAddrStreet('');
    setAddrPsgc({
      region: 'NCR (Metro Manila)',
      province: '',
      city: 'City of Makati',
      barangay: 'Legaspi Village (San Lorenzo)',
      postalCode: '1229',
    });
    setAddrError(null);
    setAddrFormOpen(true);
  };

  const openEditAddressForm = (a: SavedAddress) => {
    const inferredRegion = a.region || (a.province ? '' : 'NCR (Metro Manila)');
    const inferredBrgy =
      a.barangay || (a.address.includes(', Brgy. ') ? a.address.split(', Brgy. ')[1].trim() : '');
    const inferredStreet =
      a.street || (a.address.includes(', Brgy. ') ? a.address.split(', Brgy. ')[0].trim() : a.address);
    const verifiedOpts = getPostalCodeOptions(inferredRegion, a.province, a.city, inferredBrgy);
    const matchesVerified = verifiedOpts.some((o) => o.code === a.postalCode);

    setEditingAddressId(a.id);
    setEditingLegacyPostal(!matchesVerified && a.postalCode ? a.postalCode : undefined);
    setAddrLabel(a.label);
    setAddrName(a.fullName);
    setAddrPhone(a.phone);
    setAddrStreet(inferredStreet);
    setAddrPsgc({
      region: inferredRegion,
      province: a.province || '',
      city: a.city,
      barangay: inferredBrgy,
      postalCode: a.postalCode || (verifiedOpts.length === 1 ? verifiedOpts[0].code : ''),
    });
    setAddrError(null);
    setAddrFormOpen(true);
  };

  const handleSaveAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.email) return;
    const psgcErr = validatePsgcAddress(addrPsgc);
    if (psgcErr) {
      setAddrError(psgcErr);
      return;
    }
    const chosenPostal = (addrPsgc.postalCode || '').trim();
    if (!chosenPostal) {
      setAddrError('Please select a verified postal code.');
      return;
    }
    setAddrError(null);
    const composedStreet = addrPsgc.barangay
      ? `${addrStreet.trim()}, Brgy. ${addrPsgc.barangay}`
      : addrStreet.trim();
    const record: SavedAddress = {
      id: editingAddressId || `addr-${Date.now()}`,
      label: addrLabel.trim() || 'Home',
      fullName: addrName.trim(),
      phone: addrPhone.trim(),
      address: composedStreet,
      street: addrStreet.trim(),
      region: addrPsgc.region,
      barangay: addrPsgc.barangay,
      city: addrPsgc.city,
      province: addrPsgc.province || '',
      postalCode: chosenPostal,
      isDefault: editingAddressId
        ? addresses.find((x) => x.id === editingAddressId)?.isDefault || false
        : addresses.length === 0,
    };
    const next = editingAddressId
      ? addresses.map((x) => (x.id === editingAddressId ? record : x))
      : [record, ...addresses];
    setAddresses(next);
    saveSavedAddresses(user.email, next);
    setAddrFormOpen(false);
    setEditingAddressId(null);
    setEditingLegacyPostal(undefined);
    setAddrStreet('');
    toast({
      title: editingAddressId ? 'Address updated' : 'Address saved',
      description: `${record.label} (${chosenPostal}) saved to your address book.`,
    });
  };

  const handleDeleteAddress = (id: string) => {
    if (!user?.email) return;
    const next = addresses.filter((a) => a.id !== id);
    setAddresses(next);
    saveSavedAddresses(user.email, next);
    toast({ title: 'Address removed', description: 'Removed from your address book.' });
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setProfileSaving(true);
    setProfileMsg(null);
    const res = await updateCustomerProfileName(user.id, user.email, profileName);
    setProfileSaving(false);
    if (res.ok) {
      setProfileMsg('Profile saved.');
      toast({ title: 'Profile updated', description: 'Your display name has been saved.' });
    } else {
      setProfileMsg(res.error || 'Could not save profile.');
    }
  };

  const firstName = user?.name?.trim() ? user.name.trim().split(' ')[0] : '';

  const renderOrderRow = (order: Order, compact = false) => {
    const pay = getPaymentDisplay(order);
    const stage = inferFulfilmentStage(order);
    const thumb = order.items[0]?.image || '/assets/3e16ff8dea6796e9d9ce5ba607a11905_generated_3baffef2.png';
    const isExpanded = expandedOrderId === order.id;
    const isHighlighted = highlightedOrderId === order.id;

    return (
      <div
        key={order.id}
        className={`border border-espresso/15 bg-alabaster transition-colors duration-500 ${
          isHighlighted ? 'ring-1 ring-terracotta bg-terracotta/[0.06]' : ''
        }`}
      >
        <div className="px-4 py-3 flex flex-wrap sm:flex-nowrap items-center gap-3.5">
          {/* Thumbnail */}
          <div className="w-11 h-14 bg-muted shrink-0 overflow-hidden border border-espresso/10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={thumb} alt={order.items[0]?.name || order.order_number} className="w-full h-full object-cover" />
          </div>

          {/* Ref & Date */}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[13px] font-medium text-espresso">{order.order_number}</span>
              <span className="text-[11px] text-espresso/55">{formatPhDateTime(order.order_date)} PHT</span>
            </div>
            <p className="text-[12px] text-espresso/70 sm:truncate leading-snug mt-0.5">
              {order.item_count} {order.item_count === 1 ? 'piece' : 'pieces'} · {pay.statusText} ·{' '}
              <span className="font-medium text-espresso/85">
                {order.status === 'cancelled'
                  ? 'Cancelled'
                  : order.status === 'refunded'
                  ? 'Refunded'
                  : stage}
              </span>
            </p>
          </div>

          {/* Total & Expand */}
          <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto pt-2 sm:pt-0 border-t border-espresso/10 sm:border-t-0 shrink-0 sm:ml-auto">
            <span className="text-[13px] font-medium text-espresso tabular-nums">
              {formatCurrency(order.total)}
            </span>
            <button
              type="button"
              onClick={() => {
                if (compact) {
                  setExpandedOrderId(order.id);
                  navigateSection('orders');
                } else {
                  setExpandedOrderId(isExpanded ? null : order.id);
                }
              }}
              aria-expanded={!compact && isExpanded}
              className="h-8 px-3 border border-espresso/25 text-[10px] uppercase tracking-[0.18em] text-espresso hover:border-terracotta hover:text-terracotta inline-flex items-center gap-1 transition-colors"
            >
              <span>{isActiveOrder(order) && pay.isPaidOrVerified ? 'Track order' : 'View order'}</span>
              {!compact && (
                <ChevronDown
                  className={`w-3 h-3 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}
                  strokeWidth={1.5}
                />
              )}
            </button>
          </div>
        </div>

        {!compact && isExpanded && (
          <OrderDetailsPanel
            order={order}
            onFeedback={(msg) => toast({ title: 'Receipt', description: msg })}
          />
        )}
      </div>
    );
  };

  // Signed-out gate — ZERO sample orders leaked
  if (isHydrated && !user) {
    return (
      <div className="min-h-screen flex flex-col bg-alabaster text-espresso">
        <Header />
        <main className="flex-1 flex items-center justify-center px-5 py-10">
          <div className="w-full max-w-md border border-espresso/15 bg-alabaster p-7 text-center motion-safe:animate-fade-up">
            <BrandLogo variant="submark" theme="terracotta" className="h-7 w-auto mx-auto mb-3" />
            <span className="label-xs text-terracotta block mb-1.5">My Account</span>
            <h1 className="display text-3xl text-espresso mb-2">Welcome to fitte</h1>
            <p className="text-[13px] text-espresso/65 leading-relaxed mb-5">
              Sign in to view your real orders, delivery tracking, receipts, Atelier Rewards, and saved pieces.
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
              <button
                type="button"
                onClick={() => openSignIn('customer')}
                className="h-11 px-6 bg-espresso text-alabaster text-[10.5px] uppercase tracking-[0.22em] hover:bg-terracotta transition-colors"
              >
                Sign in
              </button>
              <Link
                href="/register"
                className="h-11 px-6 border border-espresso/30 text-espresso text-[10.5px] uppercase tracking-[0.22em] hover:border-espresso inline-flex items-center justify-center transition-colors"
              >
                Create account
              </Link>
            </div>
            {savedSlugs.length > 0 && (
              <div className="mt-5 pt-4 border-t border-espresso/10">
                <Link
                  href="/account?view=saved"
                  className="text-[11px] uppercase tracking-[0.18em] text-terracotta hover:underline"
                >
                  View {savedSlugs.length} guest saved {savedSlugs.length === 1 ? 'item' : 'items'} &rarr;
                </Link>
              </div>
            )}
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-alabaster text-espresso">
      <Header />

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 py-6 sm:px-6 md:px-8 md:py-7">
        <div className="space-y-5">
          {/* Compact One-Row Greeting */}
          <header className="space-y-3 motion-safe:animate-fade-up">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-baseline gap-2.5 min-w-0">
                <h1 className="display text-[30px] sm:text-4xl text-espresso leading-none">
                  {firstName ? `Welcome, ${firstName}` : 'Welcome'}
                </h1>
                {reward?.tier && (
                  <span className="px-2 py-0.5 border border-terracotta/45 bg-terracotta/10 text-terracotta text-[10px] tracking-[0.12em] uppercase">
                    {reward.tier}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => logout()}
                className="text-[12px] text-espresso/60 hover:text-terracotta inline-flex items-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-terracotta"
              >
                <LogOut className="w-3.5 h-3.5" strokeWidth={1.4} />
                <span>Sign out</span>
              </button>
            </div>

            {/* Desktop Boutique Horizontal Navigation (sentence-case + terracotta underline) */}
            <nav
              aria-label="Account sections"
              className="hidden md:flex items-center gap-6 border-b border-espresso/15"
            >
              {NAV_ITEMS.map((item) => {
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateSection(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`relative pb-2.5 text-[13.5px] whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-terracotta ${
                      active
                        ? 'text-espresso font-medium'
                        : 'text-espresso/60 hover:text-espresso'
                    }`}
                  >
                    <span>{item.label}</span>
                    <span
                      className={`absolute left-0 right-0 -bottom-[1px] h-[2px] bg-terracotta origin-left transition-transform duration-200 ${
                        active ? 'scale-x-100' : 'scale-x-0'
                      }`}
                    />
                  </button>
                );
              })}
            </nav>

            {/* Mobile Compact Section Selector (reachable at 320px, zero horizontal scroll) */}
            <div className="md:hidden border-b border-espresso/15 pb-3">
              <label htmlFor="mobile-account-nav" className="sr-only">
                Account section
              </label>
              <div className="relative">
                <select
                  id="mobile-account-nav"
                  value={activeSection}
                  onChange={(e) => navigateSection(e.target.value as SectionId)}
                  aria-label="Select account section"
                  className="w-full h-11 bg-[#F4EFE8] border border-espresso/20 px-3.5 pr-9 text-[13.5px] font-medium text-espresso appearance-none focus:outline-none focus:border-terracotta"
                >
                  {NAV_ITEMS.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="w-4 h-4 text-espresso/60 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2"
                  strokeWidth={1.5}
                />
              </div>
            </div>
          </header>

          {/* Section Views */}
          <div key={activeSection} className="motion-safe:animate-fade-in space-y-6">
            {/* OVERVIEW */}
            {activeSection === 'overview' && (
              <>
                {loading ? (
                  <div className="grid grid-cols-1 md:grid-cols-[1.05fr_1fr] border border-espresso/15 animate-pulse">
                    <div className="aspect-[16/10] md:aspect-auto md:min-h-[250px] bg-espresso/10" />
                    <div className="bg-[#3C2D27]/80 p-8 min-h-[180px]" />
                  </div>
                ) : leadOrder ? (
                  /* RETURNING CUSTOMER: Image-led active / latest order lead */
                  <section className="space-y-4 motion-safe:animate-fade-up">
                    {(() => {
                      const pay = getPaymentDisplay(leadOrder);
                      const stage = inferFulfilmentStage(leadOrder);
                      const thumb =
                        leadOrder.items[0]?.image ||
                        '/assets/3e16ff8dea6796e9d9ce5ba607a11905_generated_3baffef2.png';
                      return (
                        <div className="border border-espresso/15 bg-[#F4EFE8] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4">
                          <Link
                            href={`/product/${leadOrder.items[0]?.product_slug || ''}`}
                            className="w-20 h-24 sm:w-20 sm:h-24 bg-muted shrink-0 overflow-hidden border border-espresso/10"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={thumb}
                              alt={leadOrder.items[0]?.name || leadOrder.order_number}
                              className="w-full h-full object-cover"
                            />
                          </Link>
                          <div className="min-w-0 flex-1 space-y-1">
                            <span className="label-xs text-terracotta block">
                              {isActiveOrder(leadOrder) ? 'Active Order' : 'Latest Purchase'}
                            </span>
                            <div className="flex flex-wrap items-baseline gap-2">
                              <span className="font-mono text-[14px] font-medium text-espresso">
                                {leadOrder.order_number}
                              </span>
                              <span className="text-[11.5px] text-espresso/60">
                                {formatPhDateTime(leadOrder.order_date)} PHT
                              </span>
                            </div>
                            <p className="text-[13px] text-espresso/80 leading-snug">
                              {leadOrder.items[0]?.name}
                              {leadOrder.items.length > 1
                                ? ` + ${leadOrder.items.length - 1} more`
                                : ''}{' '}
                              · <span className="font-medium text-espresso">{pay.statusText}</span> ·{' '}
                              {leadOrder.status === 'cancelled'
                                ? 'Cancelled'
                                : leadOrder.status === 'refunded'
                                ? 'Refunded'
                                : stage}
                            </p>
                          </div>
                          <div className="flex flex-wrap sm:flex-col items-center sm:items-end justify-between gap-2 pt-3 sm:pt-0 border-t border-espresso/10 sm:border-t-0 shrink-0">
                            <span className="display text-2xl text-espresso tabular-nums leading-none">
                              {formatCurrency(leadOrder.total)}
                            </span>
                            <div className="flex items-center gap-2">
                              {pay.isPaidOrVerified && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const ok = openPrintableReceipt(leadOrder, 'pdf');
                                    toast({
                                      title: 'Receipt',
                                      description: ok
                                        ? `Opened receipt for ${leadOrder.order_number}.`
                                        : 'Allow pop-ups to open receipt.',
                                    });
                                  }}
                                  className="h-9 px-3 border border-espresso/20 bg-alabaster text-[10.5px] uppercase tracking-[0.16em] text-espresso/80 hover:border-espresso inline-flex items-center gap-1 transition-colors"
                                >
                                  <Download className="w-3 h-3" strokeWidth={1.5} />
                                  <span>Receipt</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setExpandedOrderId(leadOrder.id);
                                  navigateSection('orders');
                                }}
                                className="h-9 px-4 bg-espresso text-alabaster text-[10.5px] uppercase tracking-[0.18em] hover:bg-terracotta inline-flex items-center gap-1.5 transition-colors"
                              >
                                <span>
                                  {isActiveOrder(leadOrder) && pay.isPaidOrVerified
                                    ? 'Track order'
                                    : 'View order'}
                                </span>
                                <ArrowRight className="w-3 h-3" strokeWidth={1.5} />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })()}

                    {/* Recent Purchases (slim rows) */}
                    {recentOrders.length > 0 && (
                      <div className="space-y-2.5 pt-1">
                        <div className="flex items-center justify-between">
                          <h2 className="label-sm text-espresso">Recent Purchases</h2>
                          <button
                            type="button"
                            onClick={() => navigateSection('orders')}
                            className="text-[11px] text-terracotta hover:underline inline-flex items-center gap-1"
                          >
                            <span>View full order history</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>
                        <div className="space-y-2">
                          {recentOrders.map((o) => renderOrderRow(o, true))}
                        </div>
                      </div>
                    )}

                    {recentOrders.length === 0 && (
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => navigateSection('orders')}
                          className="text-[11.5px] text-terracotta hover:underline inline-flex items-center gap-1"
                        >
                          <span>View full order history</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </section>
                ) : (
                  /* NEW CUSTOMER (NO ORDERS): Compact Editorial Split Panel */
                  <section className="grid grid-cols-1 md:grid-cols-[1.05fr_1fr] md:h-[300px] border border-espresso/15 overflow-hidden">
                    <div className="relative aspect-[16/10] md:aspect-auto md:h-full bg-[#E8E0D5] overflow-hidden motion-safe:animate-fade-in">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/assets/3e16ff8dea6796e9d9ce5ba607a11905_generated_3baffef2.png"
                        alt="fitte washed linen atelier edit"
                        className="w-full h-full object-cover object-[center_22%] transition-transform duration-700 hover:scale-[1.03]"
                      />
                    </div>
                    <div className="bg-[#3C2D27] text-[#F5EDE3] px-6 py-7 md:px-9 md:py-8 flex flex-col justify-center gap-3.5 motion-safe:animate-fade-up">
                      <span className="label-xs text-[#E6B8BE]">Your atelier</span>
                      <h2 className="display text-[32px] md:text-[38px] text-[#F5EDE3] leading-[1.05]">
                        Your first Fitte piece awaits
                      </h2>
                      <p className="text-[13.5px] text-[#F5EDE3]/78 leading-relaxed max-w-sm">
                        Your orders, delivery tracking, and digital receipts will appear here after your first purchase.
                      </p>
                      <div className="pt-1">
                        <Link
                          href="/shop?collection=new"
                          className="h-10 px-6 bg-[#F5EDE3] text-[#2C211D] text-[10.5px] uppercase tracking-[0.2em] font-medium inline-flex items-center gap-2 hover:bg-terracotta hover:text-[#F5EDE3] transition-colors group"
                        >
                          <span>Explore New In</span>
                          <ArrowRight
                            className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5"
                            strokeWidth={1.5}
                          />
                        </Link>
                      </div>
                    </div>
                  </section>
                )}

                {/* Slim Text-and-Icon Shortcut Strip (replaces boxed zero counters) */}
                <nav
                  aria-label="Account shortcuts"
                  className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-espresso/15 border-y border-espresso/15"
                >
                  <button
                    type="button"
                    onClick={() => navigateSection('saved')}
                    className="py-4 md:px-5 md:first:pl-0 text-left flex items-center justify-between gap-3 group hover:bg-espresso/[0.02] transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-espresso font-medium text-[13.5px]">
                        <Heart className="w-4 h-4 text-terracotta shrink-0" strokeWidth={1.4} />
                        <span>Saved Items</span>
                      </div>
                      <p className="text-[12px] text-espresso/60 mt-0.5">
                        {savedProducts.length > 0
                          ? `${savedProducts.length} saved ${savedProducts.length === 1 ? 'piece' : 'pieces'} waiting`
                          : 'Browse your saved pieces'}
                      </p>
                    </div>
                    {savedProducts.length > 0 ? (
                      <div className="flex -space-x-1.5 shrink-0">
                        {savedProducts.slice(0, 3).map((p) => (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            key={p.slug}
                            src={p.images[0]}
                            alt={p.name}
                            className="w-8 h-10 object-cover border border-alabaster bg-muted"
                          />
                        ))}
                      </div>
                    ) : (
                      <ArrowRight className="w-3.5 h-3.5 text-espresso/40 group-hover:text-terracotta group-hover:translate-x-0.5 transition-all shrink-0" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => navigateSection('rewards')}
                    className="py-4 md:px-5 text-left flex items-center justify-between gap-3 group hover:bg-espresso/[0.02] transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-espresso font-medium text-[13.5px]">
                        <Sparkles className="w-4 h-4 text-terracotta shrink-0" strokeWidth={1.4} />
                        <span>Atelier Rewards</span>
                      </div>
                      <p className="text-[12px] text-espresso/60 mt-0.5">
                        {reward && reward.points > 500
                          ? `${reward.points.toLocaleString('en-PH')} pts (above 500 cap — paused)`
                          : reward && reward.points >= 500
                          ? '500 / 500 points · Ready to redeem'
                          : `${reward?.points ?? 0} / 500 points · ${reward?.tier || 'Blush'} tier`}
                      </p>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-espresso/40 group-hover:text-terracotta group-hover:translate-x-0.5 transition-all shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={() => navigateSection('help')}
                    className="py-4 md:px-5 md:last:pr-0 text-left flex items-center justify-between gap-3 group hover:bg-espresso/[0.02] transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-espresso font-medium text-[13.5px]">
                        <HelpCircle className="w-4 h-4 text-terracotta shrink-0" strokeWidth={1.4} />
                        <span>Client Care</span>
                      </div>
                      <p className="text-[12px] text-espresso/60 mt-0.5">
                        Shipping, sizing &amp; returns concierge
                      </p>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-espresso/40 group-hover:text-terracotta group-hover:translate-x-0.5 transition-all shrink-0" />
                  </button>
                </nav>
              </>
            )}

              {/* MY ORDERS */}
              {activeSection === 'orders' && (
                <div className="space-y-5">
                  {activeOrders.length > 0 && (
                    <section className="space-y-2.5">
                      <h2 className="label-sm text-terracotta">Orders In Progress ({activeOrders.length})</h2>
                      <div className="space-y-2">
                        {activeOrders.map((o) => renderOrderRow(o))}
                      </div>
                    </section>
                  )}

                  <section className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                      <h2 className="label-sm text-espresso">
                        Purchase History ({filteredPastOrders.length})
                      </h2>
                      <div className="flex flex-wrap gap-2 text-[11px]">
                        <select
                          value={yearFilter}
                          onChange={(e) => { setYearFilter(e.target.value); setHistoryLimit(6); }}
                          aria-label="Filter orders by year"
                          className="h-8 bg-alabaster border border-espresso/20 px-2.5 text-espresso"
                        >
                          <option value="All">All Years</option>
                          {availableYears.map((y) => (
                            <option key={y} value={y}>{y}</option>
                          ))}
                        </select>
                        <select
                          value={monthFilter}
                          onChange={(e) => { setMonthFilter(e.target.value); setHistoryLimit(6); }}
                          aria-label="Filter orders by month"
                          className="h-8 bg-alabaster border border-espresso/20 px-2.5 text-espresso"
                        >
                          <option value="All">All Months</option>
                          {['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'].map((mn, i) => (
                            <option key={mn} value={String(i + 1)}>{mn}</option>
                          ))}
                        </select>
                        <select
                          value={categoryFilter}
                          onChange={(e) => { setCategoryFilter(e.target.value); setHistoryLimit(6); }}
                          aria-label="Filter orders by product category"
                          className="h-8 bg-alabaster border border-espresso/20 px-2.5 text-espresso"
                        >
                          <option value="All">All Categories</option>
                          <option value="clothing">Clothing</option>
                          <option value="bottoms">Bottoms</option>
                          <option value="bags">Bags</option>
                          <option value="footwear">Footwear</option>
                          <option value="jewelry">Jewelry</option>
                          <option value="makeup">Makeup</option>
                        </select>
                        <select
                          value={statusFilter}
                          onChange={(e) => { setStatusFilter(e.target.value); setHistoryLimit(6); }}
                          aria-label="Filter orders by status"
                          className="h-8 bg-alabaster border border-espresso/20 px-2.5 text-espresso"
                        >
                          <option value="All">All Statuses</option>
                          <option value="fulfilled">Delivered</option>
                          <option value="cancelled">Cancelled</option>
                          <option value="refunded">Refunded</option>
                        </select>
                        {hasOrderFilters && (
                          <button
                            type="button"
                            onClick={clearOrderFilters}
                            className="h-8 px-2.5 border border-terracotta/50 text-terracotta text-[10px] uppercase tracking-wider hover:bg-terracotta hover:text-alabaster transition-colors"
                          >
                            Clear filters
                          </button>
                        )}
                      </div>
                    </div>

                    {orders.length === 0 ? (
                      <div className="border border-espresso/15 px-5 py-8 text-center">
                        <h3 className="display text-2xl text-espresso mb-1.5">No orders yet</h3>
                        <p className="text-[13px] text-espresso/60 mb-4">
                          You haven&apos;t placed an order with this account yet.
                        </p>
                        <Link
                          href="/shop"
                          className="inline-flex h-10 px-6 bg-espresso text-alabaster text-[10px] uppercase tracking-[0.2em] items-center hover:bg-terracotta transition-colors"
                        >
                          Shop the collection
                        </Link>
                      </div>
                    ) : filteredPastOrders.length === 0 ? (
                      <div className="border border-espresso/15 px-5 py-6 text-center text-[13px] text-espresso/60">
                        No orders match the selected filters.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {visiblePastOrders.map((o) => renderOrderRow(o))}
                        {filteredPastOrders.length > visiblePastOrders.length && (
                          <div className="pt-2 flex justify-center">
                            <button
                              type="button"
                              onClick={() => setHistoryLimit((n) => n + 6)}
                              className="h-9 px-6 border border-espresso/25 text-[10px] uppercase tracking-[0.2em] text-espresso hover:bg-espresso hover:text-alabaster transition-colors"
                            >
                              Load more ({filteredPastOrders.length - visiblePastOrders.length} remaining)
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </section>
                </div>
              )}

              {/* SAVED ITEMS */}
              {activeSection === 'saved' && (
                <section className="space-y-3">
                  <h2 className="label-sm text-espresso">Saved Items ({savedProducts.length})</h2>
                  {savedProducts.length === 0 ? (
                    <div className="border border-espresso/15 px-5 py-8 text-center">
                      <h3 className="display text-2xl text-espresso mb-1.5">No saved items yet</h3>
                      <p className="text-[13px] text-espresso/60 mb-4">
                        Tap the heart on any piece to keep it here.
                      </p>
                      <Link
                        href="/shop"
                        className="inline-flex h-10 px-6 border border-espresso/30 text-espresso text-[10px] uppercase tracking-[0.2em] items-center hover:bg-espresso hover:text-alabaster transition-colors"
                      >
                        Shop the collection
                      </Link>
                    </div>
                  ) : (
                    <div className="divide-y divide-espresso/12 border border-espresso/15">
                      {savedProducts.map((p) => (
                        <div key={p.slug} className="p-3.5 flex items-center gap-3.5 bg-alabaster">
                          <Link href={`/product/${p.slug}`} className="w-14 aspect-[3/4] bg-muted shrink-0 overflow-hidden">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={p.images[0]} alt={p.name} className="w-full h-full object-cover" />
                          </Link>
                          <div className="flex-1 min-w-0">
                            <Link href={`/product/${p.slug}`} className="text-[13.5px] font-medium text-espresso hover:text-terracotta truncate block">
                              {p.name}
                            </Link>
                            <p className="text-[12.5px] text-espresso/80 tabular-nums">{formatCurrency(p.price)}</p>
                            <p className="text-[10.5px] text-espresso/55 uppercase tracking-wider mt-0.5">
                              {p.stock > 0 ? 'In stock' : 'Sold out'}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await removeFromWishlist(p.slug);
                              if (res.ok) toast({ title: 'Removed', description: `${p.name} removed from Saved Items.` });
                              else toast({ title: 'Error', description: res.error || 'Could not remove item.' });
                            }}
                            className="text-[10px] uppercase tracking-[0.18em] text-espresso/65 hover:text-terracotta px-2.5 py-1.5 border border-espresso/20 hover:border-terracotta transition-colors"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {/* ATELIER REWARDS */}
              {activeSection === 'rewards' && (() => {
                const pts = reward?.points ?? 0;
                const cap = 500;
                const pct = Math.min(100, Math.round((pts / cap) * 100));
                const atCap = pts === cap;
                const aboveCap = pts > cap;
                return (
                <section className="space-y-4">
                  <div className="border border-espresso/15 bg-alabaster p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <span className="label-xs text-terracotta block mb-1">Atelier Balance</span>
                        <p className="display text-4xl text-espresso">
                          {aboveCap ? `${pts.toLocaleString('en-PH')} pts` : `${pts} / ${cap} points`}
                        </p>
                      </div>
                      <div className="text-left sm:text-right text-[12px] text-espresso/65 space-y-1">
                        <p className="font-medium text-espresso uppercase tracking-wider">
                          {reward?.tier || 'Blush'} Tier
                        </p>
                        {aboveCap ? (
                          <p className="text-terracotta font-medium">
                            Preserved above 500 cap · new earnings paused until balance drops below 500.
                          </p>
                        ) : atCap ? (
                          <p className="text-terracotta font-medium">
                            500 / 500 points · Cap reached (new earnings paused until redeemed).
                          </p>
                        ) : (
                          <p>Earn 1 pt per ₱100 spent · {cap - pts} pts to unlock a free eligible piece.</p>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="h-2 w-full bg-espresso/10 overflow-hidden">
                        <div
                          className="h-full bg-terracotta transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-espresso/55">
                        <span>{aboveCap ? `${pts.toLocaleString('en-PH')} pts preserved` : `${pts} / ${cap} points`}</span>
                        {pts >= 500 ? (
                          <Link href="/shop" className="text-terracotta font-medium uppercase tracking-[0.14em] hover:underline">
                            Redeem 500 points →
                          </Link>
                        ) : (
                          <span>1 eligible unit free at 500 pts</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {ledger.length > 0 ? (
                    <div className="border border-espresso/15 divide-y divide-espresso/10">
                      {ledger.map((l) => (
                        <div key={l.id} className="px-4 py-3 flex items-center justify-between gap-3 text-[12.5px]">
                          <div>
                            <p className="text-espresso font-medium">{l.reason}</p>
                            <p className="text-[11px] text-espresso/50">{formatPhDate(l.created_at)}</p>
                          </div>
                          <div className="text-right font-mono shrink-0">
                            <span className={l.delta >= 0 ? 'text-[#4F5D4B]' : 'text-terracotta'}>
                              {l.delta >= 0 ? `+${l.delta}` : l.delta} pts
                            </span>
                            <p className="text-[10px] text-espresso/50">Bal {l.balance_after}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[13px] text-espresso/60 border border-espresso/15 p-4">
                      No points transactions recorded yet for this account.
                    </p>
                  )}
                </section>
                );
              })()}

              {/* ADDRESSES */}
              {activeSection === 'addresses' && (
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="label-sm text-espresso">Saved Addresses</h2>
                    <button
                      type="button"
                      onClick={() => (addrFormOpen && !editingAddressId ? setAddrFormOpen(false) : openNewAddressForm())}
                      className="h-8 px-3 border border-espresso/30 text-[10px] uppercase tracking-[0.18em] text-espresso hover:bg-espresso hover:text-alabaster inline-flex items-center gap-1 transition-colors"
                    >
                      <Plus className="w-3 h-3" /> Add address
                    </button>
                  </div>

                  {addrFormOpen && (
                    <form onSubmit={handleSaveAddress} className="border border-espresso/15 p-4 bg-[#F4EFE8] space-y-3 text-[12.5px]">
                      <div className="flex items-center justify-between border-b border-espresso/10 pb-2">
                        <span className="label-xs text-terracotta">
                          {editingAddressId ? 'Edit Address' : 'Add Address'}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <input required value={addrLabel} onChange={(e) => setAddrLabel(e.target.value)} placeholder="Label (Home, Office)" className="h-10 border border-espresso/25 bg-alabaster px-3" />
                        <input required value={addrName} onChange={(e) => setAddrName(e.target.value)} placeholder="Recipient name" className="h-10 border border-espresso/25 bg-alabaster px-3" />
                        <input required value={addrPhone} onChange={(e) => setAddrPhone(e.target.value)} placeholder="Mobile number" className="h-10 border border-espresso/25 bg-alabaster px-3" />
                      </div>
                      <PhAddressSelector
                        value={addrPsgc}
                        showPostalCode={true}
                        legacyPostalCode={editingLegacyPostal}
                        onChange={(next) => {
                          setAddrPsgc(next);
                          if (addrError) setAddrError(null);
                        }}
                      />
                      <input required value={addrStreet} onChange={(e) => setAddrStreet(e.target.value)} placeholder="House/unit number, building, street" className="w-full h-10 border border-espresso/25 bg-alabaster px-3" />
                      {addrError && (
                        <p role="alert" className="text-[11px] text-red-700">{addrError}</p>
                      )}
                      <div className="flex gap-2 justify-end">
                        <button type="button" onClick={() => { setAddrFormOpen(false); setEditingAddressId(null); setEditingLegacyPostal(undefined); }} className="h-9 px-4 border border-espresso/25 text-[10px] uppercase tracking-wider">Cancel</button>
                        <button type="submit" className="h-9 px-5 bg-espresso text-alabaster text-[10px] uppercase tracking-wider hover:bg-terracotta transition-colors">
                          {editingAddressId ? 'Update address' : 'Save address'}
                        </button>
                      </div>
                    </form>
                  )}

                  {addresses.length === 0 ? (
                    <p className="text-[13px] text-espresso/60 border border-espresso/15 p-4">
                      No saved addresses yet. Past orders keep their original delivery address snapshots.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {addresses.map((a) => (
                        <div key={a.id} className="border border-espresso/15 p-4 bg-alabaster flex justify-between gap-3 text-[12.5px]">
                          <div>
                            <p className="label-xs text-terracotta mb-1">{a.label}</p>
                            <p className="font-medium text-espresso">{a.fullName}</p>
                            <p className="text-espresso/70">{a.phone}</p>
                            <p className="text-espresso/70">{a.address}, {a.city}, {a.province} {a.postalCode}</p>
                          </div>
                          <div className="flex items-start gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => openEditAddressForm(a)}
                              aria-label="Edit address"
                              className="text-espresso/55 hover:text-terracotta p-1"
                            >
                              <Edit2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteAddress(a.id)}
                              aria-label="Remove address"
                              className="text-espresso/45 hover:text-terracotta p-1"
                            >
                              <Trash2 className="w-4 h-4" strokeWidth={1.4} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {/* PROFILE */}
              {activeSection === 'profile' && (
                <form onSubmit={handleSaveProfile} className="border border-espresso/15 p-5 bg-alabaster max-w-lg space-y-4 text-[13px]">
                  <h2 className="label-sm text-espresso">Profile Details</h2>
                  <div>
                    <label htmlFor="profile-name" className="label-xs text-espresso/60 block mb-1">Full Name</label>
                    <input
                      id="profile-name"
                      type="text"
                      required
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                      className="w-full h-10 border border-espresso/25 bg-transparent px-3 focus:outline-none focus:border-espresso"
                    />
                  </div>
                  <div>
                    <label className="label-xs text-espresso/60 block mb-1">Email</label>
                    <input
                      type="email"
                      disabled
                      value={user?.email || ''}
                      className="w-full h-10 border border-espresso/15 bg-espresso/5 px-3 text-espresso/65"
                    />
                  </div>
                  {profileMsg && (
                    <p role="status" className="text-[12px] text-terracotta">{profileMsg}</p>
                  )}
                  <button
                    type="submit"
                    disabled={profileSaving}
                    className="h-10 px-6 bg-espresso text-alabaster text-[10px] uppercase tracking-[0.22em] hover:bg-terracotta disabled:opacity-50 transition-colors"
                  >
                    {profileSaving ? 'Saving…' : 'Save profile'}
                  </button>
                </form>
              )}

              {/* HELP & RETURNS */}
              {activeSection === 'help' && (
                <section className="space-y-4">
                  {(returnsList.length > 0 || tickets.length > 0) && (
                    <div className="border border-espresso/15 divide-y divide-espresso/10">
                      {returnsList.map((r) => (
                        <div key={r.id} className="p-3.5 flex items-center justify-between gap-3 text-[12.5px]">
                          <div>
                            <p className="font-medium text-espresso">Return {r.order_number} · {r.product_name}</p>
                            <p className="text-[11px] text-espresso/60">{r.reason}</p>
                          </div>
                          <span className="px-2 py-0.5 border border-terracotta/50 text-terracotta text-[9.5px] uppercase">{r.status}</span>
                        </div>
                      ))}
                      {tickets.map((t) => (
                        <div key={t.id} className="p-3.5 flex items-center justify-between gap-3 text-[12.5px]">
                          <div>
                            <p className="font-medium text-espresso">{t.subject}</p>
                            <p className="text-[11px] text-espresso/60">{formatPhDate(t.updated_at)}</p>
                          </div>
                          <span className="px-2 py-0.5 border border-espresso/25 text-[9.5px] uppercase">{t.status}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="border border-espresso/15 divide-y divide-espresso/15">
                    {[
                      {
                        id: 'shipping',
                        title: 'Shipping & Delivery',
                        body: 'Dispatched from Manila within 1–2 business days (2–3 days Metro Manila, 3–5 days provincial).',
                        href: '/shipping-returns',
                        cta: 'Full shipping policy',
                      },
                      {
                        id: 'returns',
                        title: 'Returns & Exchanges',
                        body: 'Unworn pieces with tags may be returned or exchanged within 14 days of delivery. Contact our studio concierge with your order number.',
                        href: '/contact',
                        cta: 'Contact the studio',
                      },
                      {
                        id: 'sizing',
                        title: 'Sizing & Care',
                        body: 'Reference cm measurements for XS–XL clothing, EU 36–41 footwear, and fabric care instructions.',
                        href: '/size-guide',
                        cta: 'Open size guide',
                      },
                    ].map((item) => {
                      const open = openHelpId === item.id;
                      return (
                        <div key={item.id}>
                          <button
                            type="button"
                            onClick={() => setOpenHelpId(open ? '' : item.id)}
                            aria-expanded={open}
                            className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-espresso/[0.03] transition-colors"
                          >
                            <span className="label-sm text-espresso">{item.title}</span>
                            <ChevronDown className={`w-4 h-4 text-espresso/60 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} strokeWidth={1.4} />
                          </button>
                          {open && (
                            <div className="px-4 pb-4 text-[12.5px] text-espresso/75 leading-relaxed space-y-2 motion-safe:animate-fade-in">
                              <p>{item.body}</p>
                              <Link href={item.href} className="inline-block text-[10.5px] uppercase tracking-[0.2em] text-terracotta hover:underline">
                                {item.cta} &rarr;
                              </Link>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>
          </div>
      </main>

      <Footer />
    </div>
  );
}
