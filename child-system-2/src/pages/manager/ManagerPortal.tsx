import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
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
  Search,
  Bell,
  Mail,
  LogOut,
  X,
  SlidersHorizontal,
  Upload,
  Menu,
  Plus,
  Trash2,
  Star,
  RotateCw,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { BRAND_ASSETS, CATEGORIES } from '../../data/allureData';
import { formatPrice, formatDateTime } from '../../lib/formatters';
import { uploadProductImage, validateImageFile } from '../../lib/storageUpload';
import { Product, ProductVariant, Order, Coupon } from '../../types';

const SKIN_TYPE_OPTIONS = ['Dry', 'Combination', 'Oily', 'Sensitive', 'Normal'] as const;
const SKIN_CONCERN_OPTIONS = ['Acne', 'Brightening', 'Anti-aging', 'Hydration', 'Sensitive Skin'] as const;
const MAX_PRODUCT_PHOTOS = 3;
const PHOTO_SLOT_LABELS = ['Cover photo', 'Photo 2', 'Photo 3'] as const;
import {
  DashboardModule,
  ProductsCatalogModule,
  InventoryStockModule,
  OrdersModule,
  ShippingRegionsModule,
  CouponsModule,
  CustomersAndRewardsModule,
  ReturnsDamagesModule,
  ServiceDeskModule,
} from './modules/OperationsModules';
import { AnalyticsCubeModule } from './modules/AnalyticsCubeModule';
import { ReportsModule, SecuritySettingsModule } from './modules/GovernanceModules';

type ModuleId =
  | 'dashboard'
  | 'inventory'
  | 'orders'
  | 'returns'
  | 'products'
  | 'coupons'
  | 'customers'
  | 'shipping'
  | 'service'
  | 'olap'
  | 'reports'
  | 'security';

export const ManagerPortal: React.FC = () => {
  const {
    isManager,
    managerUser,
    logoutManager,
    products,
    productsLoading,
    productsError,
    reloadProducts,
    updateProduct,
    addProduct,
    deleteProduct,
    customers,
    adjustCustomerPoints,
    shippingZones,
    saveShippingZones,
    orders,
    updateOrderStatus,
    updateOrderMopStatus,
    markOrderRefunded,
    coupons,
    createCoupon,
    updateCoupon,
    deleteCoupon,
    tickets,
    updateTicketStatus,
    inventoryMovements,
    returnDamages,
    addInventoryMovement,
    addReturnDamage,
    updateReturnStatus,
    loginAttempts,
    securityLogs,
    facts,
    refreshCubeFacts,
    systemEmails,
    markAllEmailsRead,
    hqRestockNotes,
    addHqRestockNote,
    refreshHqRestockReplies,
    recordAuditEvent,
  } = useStore();

  const navigate = useNavigate();

  const [activeModule, setActiveModule] = useState<ModuleId>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [signOutConfirm, setSignOutConfirm] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');

  // Topbar Popovers
  const [showBellMenu, setShowBellMenu] = useState(false);
  const [showOutboxModal, setShowOutboxModal] = useState(false);

  // Modals
  const [editProductModal, setEditProductModal] = useState<Product | null>(null);
  const [isNewProduct, setIsNewProduct] = useState(false);
  const [customCategoryInput, setCustomCategoryInput] = useState('');
  const [productVariantsInput, setProductVariantsInput] = useState('');
  const [productShades, setProductShades] = useState<{ name: string; color?: string }[]>([]);
  const [productModalSaving, setProductModalSaving] = useState(false);
  const [productModalError, setProductModalError] = useState('');
  const [uploadingSlots, setUploadingSlots] = useState<Record<number, boolean>>({});
  const [slotErrors, setSlotErrors] = useState<Record<number, string>>({});
  const [slotFailedFiles, setSlotFailedFiles] = useState<Record<number, File>>({});
  const [dragOverSlot, setDragOverSlot] = useState<number | null>(null);
  const [pendingPhotoNotice, setPendingPhotoNotice] = useState('');
  const [showGlobalSearch, setShowGlobalSearch] = useState(false);

  const imageUploading = Object.values(uploadingSlots).some(Boolean);

  const [stockAdjustmentModal, setStockAdjustmentModal] = useState<Product | null>(null);
  const [stockAdjQty, setStockAdjQty] = useState(10);
  const [stockAdjMode, setStockAdjMode] = useState<'restock' | 'set'>('restock');
  const [stockAdjNote, setStockAdjNote] = useState('Warehouse restock batch');

  const [logDamageModal, setLogDamageModal] = useState(false);
  const [dmgForm, setDmgForm] = useState({
    product_id: '',
    quantity: 1,
    reason: 'Transit drop / packaging crushed',
    note: '',
  });

  const [editCouponModal, setEditCouponModal] = useState<Coupon | null>(null);
  const [isNewCoupon, setIsNewCoupon] = useState(false);
  const [selectedOrderDetails, setSelectedOrderDetails] = useState<Order | null>(null);

  // Upload a single file into a specific slot (0=Cover, 1=Photo 2, 2=Photo 3)
  const uploadToPhotoSlot = async (file: File, slotIndex: number) => {
    if (!editProductModal) return;
    setSlotErrors(prev => {
      const next = { ...prev };
      delete next[slotIndex];
      return next;
    });
    setPendingPhotoNotice('');

    const validationErr = validateImageFile(file);
    if (validationErr) {
      setSlotErrors(prev => ({ ...prev, [slotIndex]: validationErr }));
      setSlotFailedFiles(prev => {
        const next = { ...prev };
        delete next[slotIndex];
        return next;
      });
      return;
    }

    setUploadingSlots(prev => ({ ...prev, [slotIndex]: true }));
    const res = await uploadProductImage(file, editProductModal.id);
    setUploadingSlots(prev => ({ ...prev, [slotIndex]: false }));

    if (res.error || !res.url) {
      setSlotErrors(prev => ({
        ...prev,
        [slotIndex]: res.error || 'Upload failed. Previous photo was kept.',
      }));
      setSlotFailedFiles(prev => ({ ...prev, [slotIndex]: file }));
      return;
    }

    setSlotFailedFiles(prev => {
      const next = { ...prev };
      delete next[slotIndex];
      return next;
    });

    setEditProductModal(prev => {
      if (!prev) return prev;
      const nextImages = [...(prev.images || [])].slice(0, MAX_PRODUCT_PHOTOS);
      if (slotIndex < nextImages.length) {
        nextImages[slotIndex] = res.url!;
      } else {
        while (nextImages.length < slotIndex) {
          nextImages.push('');
        }
        nextImages[slotIndex] = res.url!;
      }
      const cleaned = nextImages.filter(Boolean).slice(0, MAX_PRODUCT_PHOTOS);
      return { ...prev, images: cleaned };
    });
    setPendingPhotoNotice('Photo uploaded. Click Save Product to apply.');
  };

  // Handle single or batch files dropped/selected for a photo slot
  const handlePhotoFiles = async (files: FileList | File[], startSlot: number) => {
    if (!editProductModal) return;
    const arr = Array.from(files);
    if (arr.length === 0) return;

    if (arr.length === 1) {
      await uploadToPhotoSlot(arr[0], Math.min(startSlot, Math.min((editProductModal.images || []).length, MAX_PRODUCT_PHOTOS - 1)));
      return;
    }

    const currentImages = [...(editProductModal.images || [])].filter(Boolean);
    const slotsToUse: number[] = [];
    if (startSlot < currentImages.length && currentImages.length >= MAX_PRODUCT_PHOTOS) {
      slotsToUse.push(startSlot);
    } else {
      for (let i = 0; i < MAX_PRODUCT_PHOTOS && slotsToUse.length < arr.length; i++) {
        if (!currentImages[i]) slotsToUse.push(i);
      }
      if (slotsToUse.length === 0) {
        setSlotErrors(prev => ({
          ...prev,
          [startSlot]: 'Maximum of 3 photos reached. Remove or replace an existing photo.',
        }));
        return;
      }
    }

    if (arr.length > slotsToUse.length) {
      setSlotErrors(prev => ({
        ...prev,
        [MAX_PRODUCT_PHOTOS - 1]: `Only ${slotsToUse.length} photo slot${slotsToUse.length === 1 ? '' : 's'} available (max 3 photos per product).`,
      }));
    }

    for (let i = 0; i < slotsToUse.length; i++) {
      await uploadToPhotoSlot(arr[i], slotsToUse[i]);
    }
  };

  const removePhotoAt = (slotIndex: number) => {
    setSlotErrors(prev => {
      const next = { ...prev };
      delete next[slotIndex];
      return next;
    });
    setSlotFailedFiles(prev => {
      const next = { ...prev };
      delete next[slotIndex];
      return next;
    });
    setEditProductModal(prev => {
      if (!prev) return prev;
      const nextImages = (prev.images || []).filter((_, i) => i !== slotIndex);
      return { ...prev, images: nextImages };
    });
  };

  const setCoverPhotoAt = (slotIndex: number) => {
    if (slotIndex <= 0) return;
    setEditProductModal(prev => {
      if (!prev) return prev;
      const imgs = [...(prev.images || [])];
      if (!imgs[slotIndex]) return prev;
      const [chosen] = imgs.splice(slotIndex, 1);
      return { ...prev, images: [chosen, ...imgs] };
    });
  };

  const toggleMultiTag = (field: 'skin_types' | 'concerns', value: string) => {
    setEditProductModal(prev => {
      if (!prev) return prev;
      const current = Array.isArray(prev[field]) ? prev[field] : [];
      const exists = current.includes(value);
      const next = exists ? current.filter(v => v !== value) : [...current, value];
      return { ...prev, [field]: next };
    });
  };

  // Aggregated Live System Notifications (Bell Icon)
  const notifications = useMemo(() => {
    const list: { id: string; title: string; detail: string; module: ModuleId; tag: string }[] = [];

    orders
      .filter(o => o.status === 'Placed' || o.status === 'Pending')
      .forEach(o =>
        list.push({
          id: `ord_${o.order_number}`,
          title: `New Pending Order ${o.order_number}`,
          detail: `${o.customer_name} · ${formatPrice(o.total)}`,
          module: 'orders',
          tag: 'Order',
        })
      );

    orders
      .filter(
        o =>
          !o.payment_method.toLowerCase().includes('cash') &&
          !o.payment_method.toLowerCase().includes('cod') &&
          o.mop_verified !== 'Verified' &&
          o.mop_verified !== 'Rejected' &&
          o.status === 'Placed'
      )
      .forEach(o =>
        list.push({
          id: `mop_${o.order_number}`,
          title: `MOP Verification Needed (${o.payment_method})`,
          detail: `${o.order_number} · ${formatPrice(o.total)}`,
          module: 'orders',
          tag: 'Payment',
        })
      );

    returnDamages
      .filter(r => r.status === 'Pending')
      .forEach(r =>
        list.push({
          id: `ret_${r.id}`,
          title: `Pending ${r.type.toUpperCase()} Request`,
          detail: `${r.order_number} · ${r.product_name}`,
          module: 'returns',
          tag: 'Return',
        })
      );

    securityLogs
      .filter(s => s.severity === 'high' || s.strikes >= 5)
      .slice(0, 3)
      .forEach(s =>
        list.push({
          id: `sec_${s.id}`,
          title: s.event,
          detail: `${s.email} · ${formatDateTime(s.created_at)}`,
          module: 'security',
          tag: 'Security',
        })
      );

    const now = Date.now();
    coupons.forEach(c => {
      const exp = new Date(c.expiry_date).getTime();
      const diffDays = (exp - now) / (1000 * 60 * 60 * 24);
      if (!Number.isNaN(diffDays) && diffDays <= 7) {
        list.push({
          id: `cpn_${c.code}`,
          title: diffDays < 0 ? `Voucher ${c.code} Expired` : `Voucher ${c.code} Expiring Soon`,
          detail: `Valid until ${c.expiry_date}`,
          module: 'coupons',
          tag: 'Voucher',
        });
      }
    });

    products
      .filter(p => p.stock <= (p.reorder_level || 10))
      .slice(0, 6)
      .forEach(p =>
        list.push({
          id: `stk_${p.id}`,
          title: p.stock <= 0 ? `Out of Stock: ${p.name}` : `Low Stock: ${p.name}`,
          detail: `SKU ${p.sku} · ${p.stock} remaining`,
          module: 'inventory',
          tag: 'Stock',
        })
      );

    hqRestockNotes
      .filter(n => n.status === 'Cleared')
      .forEach(n =>
        list.push({
          id: `hq_${n.id}`,
          title: `HQ Supplier Cleared: ${n.product_name}`,
          detail: `${n.qty} pcs cleared by Superadmin HQ`,
          module: 'inventory',
          tag: 'HQ',
        })
      );

    return list;
  }, [orders, returnDamages, securityLogs, coupons, products, hqRestockNotes]);

  const unreadEmailCount = systemEmails.filter(e => !e.read).length;

  // Security Gate
  if (!isManager && !managerUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#4E122D] p-6 text-center text-[#FFF7FB]">
        <div className="max-w-md space-y-4">
          <Shield className="h-12 w-12 text-[#E86A9B] mx-auto" />
          <h2 className="font-heading text-3xl font-semibold">Manager Access Required</h2>
          <p className="font-body text-xs text-[#FFF7FB]/70">
            This module is restricted to store administrators and authorized managers.
          </p>
          <Link
            to="/manager/login"
            className="inline-block rounded-full bg-[#E86A9B] px-8 py-3 font-body text-xs font-semibold text-white shadow-md hover:bg-[#d05080]"
          >
            Sign in to Manager Portal
          </Link>
        </div>
      </div>
    );
  }

  const lowStockCount = products.filter(p => p.stock <= (p.reorder_level || 10)).length;

  const navModules: { id: ModuleId; label: string; icon: React.ComponentType<any>; badge?: number }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'inventory', label: 'Inventory', icon: Boxes, badge: lowStockCount },
    { id: 'orders', label: 'Orders', icon: ShoppingBag, badge: orders.filter(o => o.status === 'Placed' || o.status === 'Pending').length },
    { id: 'returns', label: 'Returns & Damages', icon: RotateCcw },
    { id: 'products', label: 'Products', icon: Sparkles },
    { id: 'coupons', label: 'Coupons', icon: Tag },
    { id: 'customers', label: 'Customers & Rewards', icon: Users },
    { id: 'shipping', label: 'Shipping', icon: Truck },
    { id: 'service', label: 'Service Desk', icon: MessageSquare, badge: tickets.filter(t => t.status === 'Open').length },
    { id: 'olap', label: 'Analytics (OLAP)', icon: Database },
    { id: 'reports', label: 'Reports', icon: BarChart3 },
    { id: 'security', label: 'Settings & Admin', icon: Shield },
  ];

  const dynamicProductCategories = Array.from(
    new Set([...CATEGORIES.map(c => c.name), ...products.map(p => p.category)])
  );

  const openNewProductModal = () => {
    setIsNewProduct(true);
    setCustomCategoryInput('');
    setProductVariantsInput('');
    setProductShades([]);
    setProductModalError('');
    setUploadingSlots({});
    setSlotErrors({});
    setSlotFailedFiles({});
    setDragOverSlot(null);
    setPendingPhotoNotice('');
    setEditProductModal({
      id: `prod_${Date.now()}`,
      name: '',
      slug: '',
      brand: 'Allure Atelier',
      category: 'Skincare',
      sub_category: 'Serums & Treatments',
      sku: `ALL-SKI-${Date.now().toString().slice(-5)}`,
      description: '',
      ingredients: '',
      how_to_use: '',
      price: 990,
      sale_price: 0,
      cost: 450,
      stock: 30,
      reserved: 0,
      sold: 0,
      damaged: 0,
      returned: 0,
      reorder_level: 10,
      skin_types: [],
      concerns: [],
      variants: [],
      rating: 5.0,
      review_count: 0,
      images: [],
      is_new: true,
      is_best_seller: false,
      status: 'active',
    });
  };

  const openEditProductModal = (p: Product) => {
    setIsNewProduct(false);
    setCustomCategoryInput('');
    const allowedSkin = new Set<string>(SKIN_TYPE_OPTIONS);
    const allowedConcern = new Set<string>(SKIN_CONCERN_OPTIONS);
    const loadedSkin = Array.from(
      new Set((Array.isArray(p.skin_types) ? p.skin_types : []).filter(t => allowedSkin.has(t)))
    );
    const loadedConcerns = Array.from(
      new Set((Array.isArray(p.concerns) ? p.concerns : []).filter(c => allowedConcern.has(c)))
    );
    const loadedShades = (Array.isArray(p.variants) ? p.variants : [])
      .map(v =>
        typeof v === 'string'
          ? { name: v.trim(), color: undefined }
          : { name: (v?.name || '').trim(), color: v?.color || undefined }
      )
      .filter(s => Boolean(s.name) && s.name !== 'Standard');

    setProductShades(loadedShades);
    setProductVariantsInput(
      (Array.isArray(p.variants) ? p.variants : [])
        .map(v => (typeof v === 'string' ? v : v.name))
        .filter(Boolean)
        .join(', ')
    );
    setProductModalError('');
    setUploadingSlots({});
    setSlotErrors({});
    setSlotFailedFiles({});
    setDragOverSlot(null);
    setPendingPhotoNotice('');
    setEditProductModal({
      ...p,
      skin_types: loadedSkin,
      concerns: loadedConcerns,
      images: Array.isArray(p.images) ? p.images.filter(Boolean).slice(0, MAX_PRODUCT_PHOTOS) : [],
      variants: Array.isArray(p.variants) ? [...p.variants] : [],
    });
  };

  const globalSearchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return { modules: [], products: [], orders: [] };
    return {
      modules: navModules.filter(m => m.label.toLowerCase().includes(q)).slice(0, 4),
      products: products
        .filter(p => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) || p.category.toLowerCase().includes(q))
        .slice(0, 5),
      orders: orders
        .filter(o => o.order_number.toLowerCase().includes(q) || o.customer_name.toLowerCase().includes(q))
        .slice(0, 4),
    };
  }, [globalSearch, products, orders]);

  return (
    <div className="min-h-screen flex bg-[#FFF7FB] text-[#702044]">
      {/* Desktop Fixed Zero-Scroll Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col bg-[#4E122D] text-[#FFF7FB] transition-all duration-300 ${
          sidebarCollapsed ? 'w-20' : 'w-[250px]'
        } hidden md:flex`}
      >
        <div className="shrink-0 flex items-center gap-2 px-3.5 py-2.5 border-b border-white/10">
          <img
            src={BRAND_ASSETS.monogram}
            alt="Allure"
            className="h-7 w-7 object-contain brightness-0 invert"
          />
          {!sidebarCollapsed && (
            <div>
              <img
                src={BRAND_ASSETS.wordmark}
                alt="ALLURE"
                className="h-4 object-contain brightness-0 invert"
              />
              <span className="font-body text-[8px] font-semibold uppercase tracking-[0.2em] text-[#E86A9B] block mt-0.5">
                Manager Portal
              </span>
            </div>
          )}
        </div>

        <nav className="flex-1 flex flex-col justify-between overflow-hidden px-2.5 py-1.5">
          {navModules.map(m => {
            const Icon = m.icon;
            const isActive = activeModule === m.id;
            return (
              <button
                key={m.id}
                onClick={() => setActiveModule(m.id)}
                className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left font-body text-[12px] font-medium transition-all ${
                  isActive
                    ? 'bg-white/15 text-white border-l-[3px] border-[#E86A9B]'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon className={`h-3.5 w-3.5 shrink-0 ${isActive ? 'text-[#E86A9B]' : 'text-white/60'}`} />
                  {!sidebarCollapsed && <span className="truncate">{m.label}</span>}
                </div>
                {!sidebarCollapsed && m.badge && m.badge > 0 ? (
                  <span className="rounded-full bg-[#E86A9B] px-1.5 py-0.5 text-[9px] font-bold text-white">
                    {m.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0 px-3 py-2 border-t border-white/10">
          {!sidebarCollapsed && (
            <div className="mb-1 font-body text-[11px] leading-tight text-white/75">
              <p className="font-semibold text-white truncate">{managerUser?.name || 'Nica Panezalis'}</p>
              <p className="text-[9.5px] text-white/50 truncate">{managerUser?.email || 'manager@allure.ph'}</p>
            </div>
          )}
          <div className="flex items-center justify-between">
            <button
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="rounded-lg p-1 text-white/60 hover:bg-white/10 hover:text-white"
              title="Toggle sidebar"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setSignOutConfirm(true)}
              className="flex items-center gap-1.5 rounded-lg p-1 text-white/60 hover:bg-[#E86A9B]/20 hover:text-[#E86A9B]"
              title="Sign out"
            >
              <LogOut className="h-3.5 w-3.5" />
              {!sidebarCollapsed && <span className="font-body text-[11px]">Sign out</span>}
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileSidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[120] bg-[#4E122D]/50 backdrop-blur-sm md:hidden"
            onClick={() => setMobileSidebarOpen(false)}
          >
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'tween', duration: 0.25 }}
              onClick={e => e.stopPropagation()}
              className="h-full w-64 bg-[#4E122D] text-[#FFF7FB] p-4 flex flex-col justify-between"
            >
              <div className="space-y-1">
                {navModules.map(m => {
                  const Icon = m.icon;
                  return (
                    <button
                      key={m.id}
                      onClick={() => {
                        setActiveModule(m.id);
                        setMobileSidebarOpen(false);
                      }}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium ${
                        activeModule === m.id ? 'bg-white/15 text-white' : 'text-white/75'
                      }`}
                    >
                      <Icon className="h-4 w-4 text-[#E86A9B]" />
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>
              <button
                onClick={() => {
                  setMobileSidebarOpen(false);
                  setSignOutConfirm(true);
                }}
                className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-[#E86A9B]"
              >
                <LogOut className="h-4 w-4" /> Sign out
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div
        className={`flex-1 min-w-0 overflow-x-hidden transition-all duration-300 ${
          sidebarCollapsed ? 'md:ml-20' : 'md:ml-[250px]'
        }`}
      >
        {/* Topbar with Search, Mail Icon (System Outbox), Bell Icon (Live Notifications) */}
        <header className="sticky top-0 z-40 flex items-center justify-between border-b border-[#702044]/10 bg-white/90 px-6 py-3.5 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileSidebarOpen(true)} className="md:hidden rounded-full p-2 hover:bg-[#FBE4EE]">
              <Menu className="h-5 w-5 text-[#702044]" />
            </button>
            <h1 className="font-heading text-xl font-semibold capitalize text-[#702044]">
              {navModules.find(n => n.id === activeModule)?.label || activeModule}
            </h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="relative hidden sm:block w-56 lg:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#702044]/40" />
              <input
                type="text"
                value={globalSearch}
                onFocus={() => setShowGlobalSearch(true)}
                onBlur={() => setTimeout(() => setShowGlobalSearch(false), 180)}
                onChange={e => {
                  setGlobalSearch(e.target.value);
                  setShowGlobalSearch(true);
                }}
                placeholder="Quick jump or search..."
                className="h-9 w-full rounded-full border border-[#702044]/15 bg-[#FFF7FB] pl-9 pr-3 font-body text-xs text-[#702044] focus:outline-none focus:border-[#702044]"
              />
              {showGlobalSearch && globalSearch.trim().length > 0 && (
                <div className="absolute right-0 top-full mt-2 w-80 rounded-[20px] bg-white p-3 shadow-lift border border-[#702044]/12 z-50 text-xs max-h-80 overflow-y-auto space-y-2">
                  {globalSearchResults.modules.length === 0 &&
                    globalSearchResults.products.length === 0 &&
                    globalSearchResults.orders.length === 0 && (
                      <p className="py-2 text-center text-[#702044]/50">No matches for &ldquo;{globalSearch}&rdquo;</p>
                    )}
                  {globalSearchResults.modules.length > 0 && (
                    <div>
                      <p className="px-2 pb-1 text-[9.5px] font-semibold uppercase tracking-widest text-[#E86A9B]">Modules</p>
                      {globalSearchResults.modules.map(m => (
                        <button
                          key={m.id}
                          onMouseDown={() => {
                            setActiveModule(m.id);
                            setGlobalSearch('');
                            setShowGlobalSearch(false);
                          }}
                          className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-[#FFF7FB] font-semibold text-[#702044]"
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  )}
                  {globalSearchResults.products.length > 0 && (
                    <div>
                      <p className="px-2 pb-1 text-[9.5px] font-semibold uppercase tracking-widest text-[#E86A9B]">Products</p>
                      {globalSearchResults.products.map(p => (
                        <button
                          key={p.id}
                          onMouseDown={() => {
                            setActiveModule('products');
                            openEditProductModal(p);
                            setGlobalSearch('');
                            setShowGlobalSearch(false);
                          }}
                          className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-[#FFF7FB] flex items-center justify-between gap-2"
                        >
                          <span className="truncate font-semibold text-[#702044]">{p.name}</span>
                          <span className="shrink-0 text-[10px] text-[#702044]/55">{p.sku}</span>
                        </button>
                      ))}
                    </div>
                  )}
                  {globalSearchResults.orders.length > 0 && (
                    <div>
                      <p className="px-2 pb-1 text-[9.5px] font-semibold uppercase tracking-widest text-[#E86A9B]">Orders</p>
                      {globalSearchResults.orders.map(o => (
                        <button
                          key={o.order_number}
                          onMouseDown={() => {
                            setActiveModule('orders');
                            setSelectedOrderDetails(o);
                            setGlobalSearch('');
                            setShowGlobalSearch(false);
                          }}
                          className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-[#FFF7FB] flex items-center justify-between gap-2"
                        >
                          <span className="font-semibold text-[#702044]">{o.order_number}</span>
                          <span className="truncate text-[10px] text-[#702044]/60">{o.customer_name}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Mail Icon (System Email Outbox) */}
            <button
              onClick={() => {
                markAllEmailsRead();
                setShowOutboxModal(true);
              }}
              className="relative rounded-full p-2 text-[#702044] hover:bg-[#FBE4EE] transition-colors"
              title="System Email Outbox"
            >
              <Mail className="h-5 w-5" />
              {unreadEmailCount > 0 && (
                <span className="absolute top-0.5 right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#702044] text-[9px] font-bold text-white">
                  {unreadEmailCount}
                </span>
              )}
            </button>

            {/* Bell Icon (Live System Notifications) */}
            <div className="relative">
              <button
                onClick={() => setShowBellMenu(s => !s)}
                className="relative rounded-full p-2 text-[#702044] hover:bg-[#FBE4EE] transition-colors"
                title="Live System Notifications"
              >
                <Bell className="h-5 w-5" />
                {notifications.length > 0 && (
                  <span className="absolute top-0.5 right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#E86A9B] text-[9px] font-bold text-white">
                    {notifications.length > 9 ? '9+' : notifications.length}
                  </span>
                )}
              </button>

              {showBellMenu && (
                <div className="absolute right-0 top-full mt-2 w-80 rounded-[22px] bg-white p-4 shadow-lift border border-[#702044]/12 z-50">
                  <div className="flex items-center justify-between mb-2">
                    <p className="font-heading text-sm font-semibold text-[#702044]">
                      Live Alerts ({notifications.length})
                    </p>
                    <button onClick={() => setShowBellMenu(false)} className="text-[#702044]/50">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="divide-y divide-[#702044]/10 text-xs max-h-72 overflow-y-auto">
                    {notifications.map(n => (
                      <button
                        key={n.id}
                        onClick={() => {
                          setActiveModule(n.module);
                          setShowBellMenu(false);
                        }}
                        className="w-full py-2.5 px-2 text-left hover:bg-[#FFF7FB] rounded-xl flex items-start justify-between gap-2 transition-colors"
                      >
                        <div>
                          <p className="font-semibold text-[#702044]">{n.title}</p>
                          <p className="text-[11px] text-[#702044]/60">{n.detail}</p>
                        </div>
                        <span className="shrink-0 rounded-full bg-[#FBE4EE] px-2 py-0.5 text-[9.5px] font-bold text-[#702044]">
                          {n.tag}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <Link
              to="/"
              className="hidden lg:inline-block rounded-full border border-[#702044]/20 px-4 py-1.5 text-xs font-semibold text-[#702044] hover:bg-[#FBE4EE]"
            >
              View Storefront →
            </Link>
          </div>
        </header>

        {/* Active Module Viewport */}
        <main className="p-6 sm:p-8 max-w-[1440px] mx-auto">
          {activeModule === 'dashboard' && (
            <DashboardModule
              facts={facts}
              orders={orders}
              products={products}
              tickets={tickets}
              returnDamages={returnDamages}
              coupons={coupons}
              customers={customers}
              shippingZones={shippingZones}
              securityLogs={securityLogs}
              onJumpInventory={() => setActiveModule('inventory')}
              onNavigateModule={mod => setActiveModule(mod as ModuleId)}
              onSelectOrder={o => setSelectedOrderDetails(o)}
            />
          )}

          {activeModule === 'products' && (
            <ProductsCatalogModule
              products={products}
              loading={productsLoading}
              error={productsError}
              onRetry={() => {
                void reloadProducts();
              }}
              onAddNew={openNewProductModal}
              onEdit={openEditProductModal}
              onToggleVisibility={async p => {
                const nextStatus = p.status === 'active' ? 'draft' : 'active';
                const res = await updateProduct(p.id, { status: nextStatus });
                if (res.success) {
                  recordAuditEvent('Product Visibility Changed', `${p.name} set to ${nextStatus}`, 'low');
                } else {
                  window.alert(res.error || 'Could not update visibility.');
                }
              }}
              onDelete={async id => {
                const prod = products.find(p => p.id === id);
                if (!window.confirm(`Delete "${prod?.name || id}" from the live catalog?`)) return;
                const res = await deleteProduct(id);
                if (!res.success) window.alert(res.error || 'Could not delete product.');
              }}
            />
          )}

          {activeModule === 'inventory' && (
            <InventoryStockModule
              products={products}
              movements={inventoryMovements}
              returnDamages={returnDamages}
              hqRestockNotes={hqRestockNotes}
              onAdjustStock={p => {
                setStockAdjustmentModal(p);
                setStockAdjQty(10);
                setStockAdjMode('restock');
                setStockAdjNote('Warehouse restock batch');
              }}
              onReportDamage={() => {
                setDmgForm({
                  product_id: products[0]?.id || '',
                  quantity: 1,
                  reason: 'Transit drop / packaging crushed',
                  note: '',
                });
                setLogDamageModal(true);
              }}
              onNotifyHq={(pid, qty, note) => addHqRestockNote(pid, qty, note)}
              onCheckHqReplies={refreshHqRestockReplies}
            />
          )}

          {activeModule === 'orders' && (
            <OrdersModule
              orders={orders}
              onVerifyMop={(num, st) => updateOrderMopStatus(num, st)}
              onUpdateStatus={(num, st) => {
                updateOrderStatus(num, st);
                recordAuditEvent('Order Status Updated', `${num} → ${st}`, 'low');
              }}
              onSelectOrder={o => setSelectedOrderDetails(o)}
            />
          )}

          {activeModule === 'shipping' && (
            <ShippingRegionsModule
              shippingZones={shippingZones}
              onSaveShippingZones={saveShippingZones}
              recordAuditEvent={recordAuditEvent}
            />
          )}

          {activeModule === 'coupons' && (
            <CouponsModule
              coupons={coupons}
              onCreateCoupon={() => {
                setIsNewCoupon(true);
                setEditCouponModal({
                  code: '',
                  type: 'percent',
                  value: 15,
                  min_spend: 500,
                  usage_limit: 200,
                  per_customer_limit: 1,
                  start_date: '2026-01-01',
                  expiry_date: '2027-12-31',
                  categories: ['All'],
                  status: 'Active',
                  used_count: 0,
                  description: '',
                  target_audience: 'All',
                });
              }}
              onUpdateStatus={(code, status) => updateCoupon(code, { status })}
              onDeleteCoupon={code => deleteCoupon(code)}
            />
          )}

          {activeModule === 'customers' && (
            <CustomersAndRewardsModule
              orders={orders}
              customers={customers}
              onAdjustPoints={adjustCustomerPoints}
              recordAuditEvent={recordAuditEvent}
            />
          )}

          {activeModule === 'returns' && (
            <ReturnsDamagesModule
              returnDamages={returnDamages}
              products={products}
              onUpdateReturnStatus={(id, st) => updateReturnStatus(id, st)}
              onReportDamage={() => {
                setDmgForm({
                  product_id: products[0]?.id || '',
                  quantity: 1,
                  reason: 'Transit drop / packaging crushed',
                  note: '',
                });
                setLogDamageModal(true);
              }}
            />
          )}

          {activeModule === 'service' && (
            <ServiceDeskModule
              tickets={tickets}
              orders={orders}
              onMarkOrderRefunded={num => markOrderRefunded(num)}
              onUpdateTicketStatus={(id, st) => updateTicketStatus(id, st)}
            />
          )}

          {activeModule === 'olap' && (
            <AnalyticsCubeModule
              facts={facts}
              onResetFacts={refreshCubeFacts}
              recordAuditEvent={recordAuditEvent}
            />
          )}

          {activeModule === 'reports' && (
            <ReportsModule
              facts={facts}
              products={products}
              orders={orders}
              returnDamages={returnDamages}
              recordAuditEvent={recordAuditEvent}
            />
          )}

          {activeModule === 'security' && (
            <SecuritySettingsModule
              securityLogs={securityLogs}
              loginAttempts={loginAttempts}
            />
          )}
        </main>
      </div>

      {/* System Email Outbox Modal */}
      {showOutboxModal && (
        <div
          className="fixed inset-0 z-[220] flex items-center justify-center bg-[#4E122D]/45 backdrop-blur-sm p-4"
          onClick={() => setShowOutboxModal(false)}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-[28px] bg-white p-7 shadow-lift space-y-4 text-xs text-[#702044]"
          >
            <div className="flex items-center justify-between border-b border-[#702044]/10 pb-3">
              <div>
                <span className="label-caps text-[#E86A9B]">System Email Outbox</span>
                <h3 className="font-heading text-2xl font-semibold">Dispatched Communications</h3>
              </div>
              <button onClick={() => setShowOutboxModal(false)}><X className="h-5 w-5" /></button>
            </div>
            <div className="divide-y divide-[#702044]/10">
              {systemEmails.map(em => (
                <div key={em.id} className="py-3 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm">{em.subject}</span>
                    <span className="rounded-full bg-[#FBE4EE] px-2.5 py-0.5 text-[10px] font-bold">{em.category}</span>
                  </div>
                  <p className="text-[11px] text-[#702044]/55">To: {em.to} · {formatDateTime(em.created_at)}</p>
                  <p className="text-[#702044]/80">{em.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Product Modal */}
      {editProductModal && (
        <div
          className="fixed inset-0 z-[220] flex items-center justify-center bg-[#4E122D]/40 backdrop-blur-sm p-4"
          onClick={() => {
            if (!productModalSaving && !imageUploading) setEditProductModal(null);
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-[28px] bg-white p-8 shadow-lift space-y-4"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-heading text-2xl font-semibold text-[#702044]">
                  {isNewProduct ? 'Add New Beauty Ritual' : `Edit Formula: ${editProductModal.name}`}
                </h3>
                <p className="text-[11px] text-[#702044]/55 mt-0.5">
                  ID: {editProductModal.id} · Changes persist straight to Supabase &amp; Superadmin HQ.
                </p>
              </div>
              <button
                type="button"
                disabled={productModalSaving || imageUploading}
                onClick={() => setEditProductModal(null)}
                className="rounded-full p-1.5 text-[#702044]/60 hover:bg-[#FBE4EE] disabled:opacity-40"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {productModalError && (
              <div className="rounded-2xl border border-[#E86A9B]/45 bg-[#FBE4EE]/70 px-4 py-3 text-xs font-semibold text-[#702044]">
                Save failed: {productModalError}
              </div>
            )}

            <form
              onSubmit={async e => {
                e.preventDefault();
                if (imageUploading || productModalSaving) return;
                setProductModalError('');
                if (!editProductModal.name.trim()) {
                  setProductModalError('Product name is required.');
                  return;
                }
                if (!editProductModal.sku.trim()) {
                  setProductModalError('SKU is required.');
                  return;
                }
                if (Number(editProductModal.price) <= 0) {
                  setProductModalError('Price must be greater than ₱0.');
                  return;
                }
                const finalCat = customCategoryInput.trim() || editProductModal.category;
                const isMakeupCat = finalCat.trim().toLowerCase() === 'makeup';

                let finalVariants: (string | ProductVariant)[] = [];
                if (isMakeupCat) {
                  const seenShadeNames = new Set<string>();
                  const cleanedShades: ProductVariant[] = [];
                  for (const s of productShades) {
                    const nm = s.name.trim();
                    if (!nm) continue;
                    const key = nm.toLowerCase();
                    if (seenShadeNames.has(key)) {
                      setProductModalError(`Duplicate shade name: "${nm}". Each shade must be unique.`);
                      return;
                    }
                    seenShadeNames.add(key);
                    cleanedShades.push(s.color ? { name: nm, color: s.color } : { name: nm });
                  }
                  finalVariants = cleanedShades;
                } else {
                  finalVariants = productVariantsInput
                    .split(',')
                    .map(v => v.trim())
                    .filter(Boolean);
                  if (finalVariants.length === 0) finalVariants = ['Standard'];
                }

                const allowedSkin = new Set<string>(SKIN_TYPE_OPTIONS);
                const allowedConcern = new Set<string>(SKIN_CONCERN_OPTIONS);
                const cleanSkinTypes = Array.from(
                  new Set((editProductModal.skin_types || []).filter(t => allowedSkin.has(t)))
                );
                const cleanConcerns = Array.from(
                  new Set((editProductModal.concerns || []).filter(c => allowedConcern.has(c)))
                );
                const cleanImages = (editProductModal.images || [])
                  .filter(Boolean)
                  .slice(0, MAX_PRODUCT_PHOTOS);

                const finalProd: Product = {
                  ...editProductModal,
                  name: editProductModal.name.trim(),
                  sku: editProductModal.sku.trim(),
                  category: finalCat,
                  skin_types: cleanSkinTypes,
                  concerns: cleanConcerns,
                  images: cleanImages,
                  variants: finalVariants,
                };

                setProductModalSaving(true);
                const res = isNewProduct
                  ? await addProduct(finalProd)
                  : await updateProduct(finalProd.id, finalProd);
                setProductModalSaving(false);

                if (!res.success) {
                  setProductModalError(res.error || 'Could not save product. Previous data was kept.');
                  return;
                }

                recordAuditEvent(
                  isNewProduct ? 'Product Added' : 'Product Updated',
                  `${isNewProduct ? 'Added' : 'Updated'} ${res.product?.name || finalProd.name} (${res.product?.sku || finalProd.sku})`,
                  'medium'
                );
                setEditProductModal(null);
              }}
              className="space-y-4 font-body text-xs text-[#702044]"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="font-semibold">Product Name *</label>
                  <input
                    type="text"
                    required
                    value={editProductModal.name}
                    onChange={e =>
                      setEditProductModal({
                        ...editProductModal,
                        name: e.target.value,
                        slug: isNewProduct
                          ? e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
                          : editProductModal.slug,
                      })
                    }
                    className="mt-1 h-10 w-full rounded-xl border border-[#702044]/20 px-3"
                  />
                </div>
                <div>
                  <label className="font-semibold">SKU (unique) *</label>
                  <input
                    type="text"
                    required
                    value={editProductModal.sku}
                    onChange={e => setEditProductModal({ ...editProductModal, sku: e.target.value })}
                    className="mt-1 h-10 w-full rounded-xl border border-[#702044]/20 px-3"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="font-semibold">Brand</label>
                  <input
                    type="text"
                    value={editProductModal.brand || ''}
                    onChange={e => setEditProductModal({ ...editProductModal, brand: e.target.value })}
                    className="mt-1 h-10 w-full rounded-xl border border-[#702044]/20 px-3"
                  />
                </div>
                <div>
                  <label className="font-semibold">Category</label>
                  <select
                    value={editProductModal.category}
                    onChange={e => setEditProductModal({ ...editProductModal, category: e.target.value })}
                    className="mt-1 h-10 w-full rounded-xl border border-[#702044]/20 px-3"
                  >
                    {dynamicProductCategories.map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-semibold">Or New Category</label>
                  <input
                    type="text"
                    value={customCategoryInput}
                    onChange={e => setCustomCategoryInput(e.target.value)}
                    placeholder="Optional..."
                    className="mt-1 h-10 w-full rounded-xl border border-[#702044]/20 px-3"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="font-semibold">Sub-Category</label>
                  <input
                    type="text"
                    value={editProductModal.sub_category || ''}
                    onChange={e => setEditProductModal({ ...editProductModal, sub_category: e.target.value })}
                    className="mt-1 h-10 w-full rounded-xl border border-[#702044]/20 px-3"
                  />
                </div>
                <div>
                  <label className="font-semibold">Visibility Status</label>
                  <select
                    value={editProductModal.status || 'active'}
                    onChange={e =>
                      setEditProductModal({
                        ...editProductModal,
                        status: e.target.value as Product['status'],
                      })
                    }
                    className="mt-1 h-10 w-full rounded-xl border border-[#702044]/20 px-3"
                  >
                    <option value="active">Active (Live on Store)</option>
                    <option value="draft">Draft (Hidden)</option>
                    <option value="archived">Archived (Hidden)</option>
                  </select>
                </div>
                {(customCategoryInput.trim() || editProductModal.category).trim().toLowerCase() === 'makeup' ? (
                  <div>
                    <label className="font-semibold">Variants</label>
                    <div className="mt-1 flex h-10 items-center rounded-xl border border-[#702044]/10 bg-[#FDF0F6]/60 px-3 text-[11px] text-[#702044]/65">
                      Managed in Shades below
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="font-semibold">Variants (comma-sep)</label>
                    <input
                      type="text"
                      value={productVariantsInput}
                      onChange={e => setProductVariantsInput(e.target.value)}
                      placeholder="e.g. 30ml, 50ml"
                      className="mt-1 h-10 w-full rounded-xl border border-[#702044]/20 px-3"
                    />
                  </div>
                )}
              </div>

              {/* Optional Multi-Select Skin Type & Skin Concerns */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Skin Type */}
                <div className="rounded-2xl border border-[#702044]/15 bg-[#FFF7FB]/65 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#702044]">
                      Skin Type <span className="font-normal text-[#702044]/50">(optional)</span>
                    </span>
                    {(editProductModal.skin_types || []).length > 0 && (
                      <button
                        type="button"
                        onClick={() => setEditProductModal({ ...editProductModal, skin_types: [] })}
                        className="text-[10.5px] font-semibold text-[#E86A9B] hover:text-[#702044]"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5" role="group" aria-label="Skin Type">
                    {SKIN_TYPE_OPTIONS.map(opt => {
                      const active = (editProductModal.skin_types || []).includes(opt);
                      return (
                        <button
                          key={opt}
                          type="button"
                          aria-pressed={active}
                          onClick={() => toggleMultiTag('skin_types', opt)}
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E86A9B] ${
                            active
                              ? 'border-[#702044] bg-[#702044] text-[#FFF7FB]'
                              : 'border-[#702044]/20 bg-white text-[#702044]/80 hover:border-[#702044]/45'
                          }`}
                        >
                          <span>{opt}</span>
                          {active && <X className="h-3 w-3 opacity-85" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Skin Concerns */}
                <div className="rounded-2xl border border-[#702044]/15 bg-[#FFF7FB]/65 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#702044]">
                      Skin Concerns <span className="font-normal text-[#702044]/50">(optional)</span>
                    </span>
                    {(editProductModal.concerns || []).length > 0 && (
                      <button
                        type="button"
                        onClick={() => setEditProductModal({ ...editProductModal, concerns: [] })}
                        className="text-[10.5px] font-semibold text-[#E86A9B] hover:text-[#702044]"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5" role="group" aria-label="Skin Concerns">
                    {SKIN_CONCERN_OPTIONS.map(opt => {
                      const active = (editProductModal.concerns || []).includes(opt);
                      return (
                        <button
                          key={opt}
                          type="button"
                          aria-pressed={active}
                          onClick={() => toggleMultiTag('concerns', opt)}
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E86A9B] ${
                            active
                              ? 'border-[#E86A9B] bg-[#E86A9B] text-white'
                              : 'border-[#702044]/20 bg-white text-[#702044]/80 hover:border-[#702044]/45'
                          }`}
                        >
                          <span>{opt}</span>
                          {active && <X className="h-3 w-3 opacity-85" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Makeup Shades Section (shown only when Category is Makeup; preserved across switches) */}
              {(customCategoryInput.trim() || editProductModal.category).trim().toLowerCase() === 'makeup' && (
                <div className="rounded-2xl border border-[#702044]/15 bg-[#FDF0F6]/70 p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="font-semibold text-[#702044]">
                        Shades <span className="font-normal text-[#702044]/50">(optional)</span>
                      </span>
                      <p className="text-[10.5px] text-[#702044]/55">
                        Add named shades with an optional color swatch. Duplicate names are blocked.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setProductShades(prev => [...prev, { name: '', color: '#C87D8C' }])}
                      className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#702044] px-3 py-1.5 text-[11px] font-semibold text-[#FFF7FB] hover:bg-[#4E122D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E86A9B]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add shade
                    </button>
                  </div>

                  {productShades.length === 0 ? (
                    <p className="text-[11px] text-[#702044]/55 italic">
                      No shades added yet — leave empty for single/unlabelled makeup items.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {productShades.map((shade, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <label className="flex items-center gap-1.5 shrink-0" title="Optional color swatch">
                            <input
                              type="color"
                              aria-label={`Color swatch for shade ${idx + 1}`}
                              value={shade.color || '#C87D8C'}
                              onChange={e => {
                                const val = e.target.value;
                                setProductShades(prev =>
                                  prev.map((s, i) => (i === idx ? { ...s, color: val } : s))
                                );
                              }}
                              className="h-9 w-9 cursor-pointer rounded-lg border border-[#702044]/20 bg-white p-0.5"
                            />
                          </label>
                          <input
                            type="text"
                            placeholder="Shade name (e.g. Rose Nude)"
                            value={shade.name}
                            onChange={e => {
                              const val = e.target.value;
                              setProductShades(prev =>
                                prev.map((s, i) => (i === idx ? { ...s, name: val } : s))
                              );
                            }}
                            className="h-9 flex-1 min-w-0 rounded-xl border border-[#702044]/20 bg-white px-3 text-xs text-[#702044]"
                          />
                          {shade.color && (
                            <button
                              type="button"
                              title="Remove swatch color"
                              onClick={() =>
                                setProductShades(prev =>
                                  prev.map((s, i) => (i === idx ? { ...s, color: undefined } : s))
                                )
                              }
                              className="rounded-full border border-[#702044]/15 bg-white px-2 py-1 text-[10px] text-[#702044]/65 hover:text-[#702044]"
                            >
                              No swatch
                            </button>
                          )}
                          <button
                            type="button"
                            aria-label={`Remove shade ${shade.name || idx + 1}`}
                            onClick={() => setProductShades(prev => prev.filter((_, i) => i !== idx))}
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#702044]/60 hover:bg-[#FBE4EE] hover:text-[#c52d5c]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div>
                  <label className="font-semibold">Price (₱) *</label>
                  <input type="number" min={1} required value={editProductModal.price} onChange={e => setEditProductModal({ ...editProductModal, price: Number(e.target.value) })} className="mt-1 h-10 w-full rounded-xl border border-[#702044]/20 px-3" />
                </div>
                <div>
                  <label className="font-semibold">Sale Price</label>
                  <input type="number" min={0} value={editProductModal.sale_price || 0} onChange={e => setEditProductModal({ ...editProductModal, sale_price: Number(e.target.value) })} className="mt-1 h-10 w-full rounded-xl border border-[#702044]/20 px-3" />
                </div>
                <div>
                  <label className="font-semibold">Unit Cost</label>
                  <input type="number" min={0} value={editProductModal.cost || 0} onChange={e => setEditProductModal({ ...editProductModal, cost: Number(e.target.value) })} className="mt-1 h-10 w-full rounded-xl border border-[#702044]/20 px-3" />
                </div>
                <div>
                  <label className="font-semibold">Stock</label>
                  <input type="number" min={0} required value={editProductModal.stock} onChange={e => setEditProductModal({ ...editProductModal, stock: Number(e.target.value) })} className="mt-1 h-10 w-full rounded-xl border border-[#702044]/20 px-3" />
                </div>
                <div>
                  <label className="font-semibold">Reorder Lvl</label>
                  <input type="number" min={0} required value={editProductModal.reorder_level} onChange={e => setEditProductModal({ ...editProductModal, reorder_level: Number(e.target.value) })} className="mt-1 h-10 w-full rounded-xl border border-[#702044]/20 px-3" />
                </div>
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="font-semibold text-[#702044]">Product Photos</label>
                  <span className="text-[10.5px] text-[#702044]/55">
                    JPEG, PNG, WebP, GIF, AVIF · max 5 MB each · up to 3 photos
                  </span>
                </div>

                <div className="mt-2 grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[0, 1, 2].map(slotIdx => {
                    const imgUrl = editProductModal.images?.[slotIdx] || '';
                    const isUploading = Boolean(uploadingSlots[slotIdx]);
                    const slotErr = slotErrors[slotIdx];
                    const failedFile = slotFailedFiles[slotIdx];
                    const isDragOver = dragOverSlot === slotIdx;

                    return (
                      <div
                        key={slotIdx}
                        onDragOver={e => {
                          e.preventDefault();
                          setDragOverSlot(slotIdx);
                        }}
                        onDragLeave={() => setDragOverSlot(prev => (prev === slotIdx ? null : prev))}
                        onDrop={e => {
                          e.preventDefault();
                          setDragOverSlot(null);
                          if (e.dataTransfer.files?.length) {
                            void handlePhotoFiles(e.dataTransfer.files, slotIdx);
                          }
                        }}
                        className={`flex flex-col rounded-2xl border p-2.5 transition-colors ${
                          isDragOver
                            ? 'border-[#E86A9B] bg-[#FBE4EE]/75'
                            : 'border-[#702044]/15 bg-[#FFF7FB]/60'
                        }`}
                      >
                        <div className="mb-1.5 flex items-center justify-between gap-1">
                          <span className="text-[10.5px] font-semibold text-[#702044]">
                            {PHOTO_SLOT_LABELS[slotIdx]}
                          </span>
                          {slotIdx === 0 && imgUrl && (
                            <span className="rounded-full bg-[#702044] px-1.5 py-0.5 text-[9px] font-semibold text-[#FFF7FB]">
                              Cover
                            </span>
                          )}
                        </div>

                        <div className="relative h-28 w-full overflow-hidden rounded-xl border border-dashed border-[#702044]/20 bg-[#FBE4EE]/45 flex items-center justify-center">
                          {imgUrl ? (
                            <img
                              src={imgUrl}
                              alt={`${PHOTO_SLOT_LABELS[slotIdx]} preview`}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <label
                              className={`flex h-full w-full cursor-pointer flex-col items-center justify-center gap-1 px-2 text-center text-[11px] font-semibold text-[#702044]/70 hover:text-[#702044] ${
                                isUploading ? 'pointer-events-none opacity-60' : ''
                              }`}
                            >
                              <Upload className="h-4 w-4 text-[#E86A9B]" />
                              <span>{isUploading ? 'Uploading…' : 'Upload photo'}</span>
                              <span className="text-[9.5px] font-normal text-[#702044]/50">
                                Click or drop
                              </span>
                              <input
                                type="file"
                                multiple
                                accept="image/jpeg,image/png,image/webp,image/gif,image/avif,.jpg,.jpeg,.png,.webp,.gif,.avif"
                                className="hidden"
                                onChange={e => {
                                  const files = e.target.files;
                                  e.target.value = '';
                                  if (files?.length) void handlePhotoFiles(files, slotIdx);
                                }}
                              />
                            </label>
                          )}
                          {isUploading && imgUrl && (
                            <div className="absolute inset-0 flex items-center justify-center bg-[#4E122D]/55 text-[11px] font-semibold text-white">
                              Uploading…
                            </div>
                          )}
                        </div>

                        {imgUrl && (
                          <div className="mt-2 flex flex-wrap items-center gap-1">
                            <label
                              className={`inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#702044]/20 bg-white px-2 py-0.5 text-[10px] font-semibold text-[#702044] hover:border-[#702044] ${
                                isUploading ? 'pointer-events-none opacity-50' : ''
                              }`}
                            >
                              Replace
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp,image/gif,image/avif,.jpg,.jpeg,.png,.webp,.gif,.avif"
                                className="hidden"
                                onChange={e => {
                                  const file = e.target.files?.[0];
                                  e.target.value = '';
                                  if (file) void uploadToPhotoSlot(file, slotIdx);
                                }}
                              />
                            </label>
                            {slotIdx > 0 && (
                              <button
                                type="button"
                                disabled={isUploading}
                                onClick={() => setCoverPhotoAt(slotIdx)}
                                className="inline-flex items-center gap-0.5 rounded-full border border-[#E86A9B]/40 bg-white px-2 py-0.5 text-[10px] font-semibold text-[#E86A9B] hover:bg-[#FBE4EE]/60"
                              >
                                <Star className="h-2.5 w-2.5" />
                                Cover
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={isUploading}
                              onClick={() => removePhotoAt(slotIdx)}
                              className="inline-flex items-center gap-0.5 rounded-full border border-[#702044]/15 bg-white px-2 py-0.5 text-[10px] font-semibold text-[#c52d5c] hover:bg-[#FBE4EE]/60"
                            >
                              Remove
                            </button>
                          </div>
                        )}

                        {slotErr && (
                          <div className="mt-1.5 space-y-1">
                            <p className="text-[10px] font-semibold leading-tight text-[#c52d5c]">
                              {slotErr}
                            </p>
                            {failedFile && (
                              <button
                                type="button"
                                disabled={isUploading}
                                onClick={() => void uploadToPhotoSlot(failedFile, slotIdx)}
                                className="inline-flex items-center gap-1 rounded-full bg-[#702044] px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-[#4E122D]"
                              >
                                <RotateCw className="h-2.5 w-2.5" />
                                Retry
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {pendingPhotoNotice && (
                  <p className="mt-1.5 text-[11px] font-semibold text-[#4E122D]">
                    {pendingPhotoNotice}
                  </p>
                )}
              </div>

              <div>
                <label className="font-semibold">Description</label>
                <textarea rows={2} value={editProductModal.description} onChange={e => setEditProductModal({ ...editProductModal, description: e.target.value })} className="mt-1 w-full rounded-xl border border-[#702044]/20 p-3" />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  disabled={productModalSaving || imageUploading}
                  onClick={() => setEditProductModal(null)}
                  className="rounded-full border border-[#702044]/20 px-6 py-2.5 font-semibold disabled:opacity-40"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={productModalSaving || imageUploading}
                  className="rounded-full bg-[#702044] px-8 py-2.5 font-semibold text-white hover:bg-[#4E122D] disabled:opacity-50"
                >
                  {productModalSaving
                    ? 'Saving to Database…'
                    : imageUploading
                    ? 'Waiting for Photo…'
                    : 'Save Product (Live Sync)'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Adjust Stock Modal */}
      {stockAdjustmentModal && (
        <div className="fixed inset-0 z-[220] flex items-center justify-center bg-[#4E122D]/40 backdrop-blur-sm p-4" onClick={() => setStockAdjustmentModal(null)}>
          <form
            onClick={e => e.stopPropagation()}
            onSubmit={e => {
              e.preventDefault();
              const nextBal = stockAdjMode === 'set' ? Math.max(0, stockAdjQty) : Math.max(0, stockAdjustmentModal.stock + stockAdjQty);
              const delta = nextBal - stockAdjustmentModal.stock;
              addInventoryMovement({
                product_id: stockAdjustmentModal.id,
                sku: stockAdjustmentModal.sku,
                product_name: stockAdjustmentModal.name,
                type: stockAdjMode === 'set' ? 'adjustment' : 'stock-in',
                quantity: delta,
                note: stockAdjNote,
                balance_after: nextBal,
              });
              recordAuditEvent('Stock Adjusted', `${stockAdjustmentModal.sku}: ${delta >= 0 ? '+' : ''}${delta} (New bal: ${nextBal})`, 'medium');
              setStockAdjustmentModal(null);
            }}
            className="w-full max-w-md rounded-[28px] bg-white p-7 shadow-lift space-y-4 text-xs text-[#702044]"
          >
            <h3 className="font-heading text-xl font-semibold">Adjust Stock — {stockAdjustmentModal.name}</h3>
            <p className="text-[#702044]/65">Current on hand: <strong>{stockAdjustmentModal.stock} pcs</strong></p>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setStockAdjMode('restock')} className={`rounded-full py-2 font-semibold ${stockAdjMode === 'restock' ? 'bg-[#702044] text-white' : 'border border-[#702044]/20'}`}>
                Receive Restock (+)
              </button>
              <button type="button" onClick={() => setStockAdjMode('set')} className={`rounded-full py-2 font-semibold ${stockAdjMode === 'set' ? 'bg-[#702044] text-white' : 'border border-[#702044]/20'}`}>
                Set Physical Count
              </button>
            </div>
            <input type="number" min={0} value={stockAdjQty} onChange={e => setStockAdjQty(Number(e.target.value))} className="h-10 w-full rounded-xl border border-[#702044]/20 px-3" />
            <input type="text" value={stockAdjNote} onChange={e => setStockAdjNote(e.target.value)} placeholder="Reference / batch note" className="h-10 w-full rounded-xl border border-[#702044]/20 px-3" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setStockAdjustmentModal(null)} className="rounded-full border border-[#702044]/20 px-5 py-2 font-semibold">Cancel</button>
              <button type="submit" className="rounded-full bg-[#702044] px-6 py-2 font-semibold text-white">Save Stock</button>
            </div>
          </form>
        </div>
      )}

      {/* Report Damage Modal */}
      {logDamageModal && (
        <div className="fixed inset-0 z-[220] flex items-center justify-center bg-[#4E122D]/40 backdrop-blur-sm p-4" onClick={() => setLogDamageModal(false)}>
          <form
            onClick={e => e.stopPropagation()}
            onSubmit={e => {
              e.preventDefault();
              const prod = products.find(p => p.id === dmgForm.product_id);
              if (!prod) return;
              const nextBal = Math.max(0, prod.stock - dmgForm.quantity);
              addReturnDamage({
                order_number: 'DMG-INV',
                product_id: prod.id,
                sku: prod.sku,
                product_name: prod.name,
                type: 'damage',
                quantity: dmgForm.quantity,
                reason: dmgForm.reason,
                disposition: 'write-off',
                status: 'Completed',
                customer_email: managerUser?.email || 'manager@allure.ph',
                note: dmgForm.note,
              });
              addInventoryMovement({
                product_id: prod.id,
                sku: prod.sku,
                product_name: prod.name,
                type: 'damage',
                quantity: -dmgForm.quantity,
                note: dmgForm.reason,
                balance_after: nextBal,
              });
              recordAuditEvent('Damage Reported', `${prod.name} (-${dmgForm.quantity} units): ${dmgForm.reason}`, 'high');
              setLogDamageModal(false);
            }}
            className="w-full max-w-md rounded-[28px] bg-white p-7 shadow-lift space-y-4 text-xs text-[#702044]"
          >
            <h3 className="font-heading text-xl font-semibold">Report Damaged Stock</h3>
            <select value={dmgForm.product_id} onChange={e => setDmgForm({ ...dmgForm, product_id: e.target.value })} className="h-10 w-full rounded-xl border border-[#702044]/20 px-3">
              {products.map(p => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}
            </select>
            <input type="number" min={1} value={dmgForm.quantity} onChange={e => setDmgForm({ ...dmgForm, quantity: Number(e.target.value) })} className="h-10 w-full rounded-xl border border-[#702044]/20 px-3" />
            <input type="text" required value={dmgForm.reason} onChange={e => setDmgForm({ ...dmgForm, reason: e.target.value })} placeholder="Reason (e.g. Water damage, Transit drop)" className="h-10 w-full rounded-xl border border-[#702044]/20 px-3" />
            <textarea rows={2} value={dmgForm.note} onChange={e => setDmgForm({ ...dmgForm, note: e.target.value })} placeholder="Additional notes" className="w-full rounded-xl border border-[#702044]/20 p-3" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setLogDamageModal(false)} className="rounded-full border border-[#702044]/20 px-5 py-2 font-semibold">Cancel</button>
              <button type="submit" className="rounded-full bg-[#E86A9B] px-6 py-2 font-semibold text-white">Log Damage</button>
            </div>
          </form>
        </div>
      )}

      {/* Order Detail Modal */}
      {selectedOrderDetails && (
        <div className="fixed inset-0 z-[220] flex items-center justify-center bg-[#4E122D]/40 backdrop-blur-sm p-4" onClick={() => setSelectedOrderDetails(null)}>
          <div onClick={e => e.stopPropagation()} className="w-full max-w-lg rounded-[28px] bg-white p-7 shadow-lift space-y-4 text-xs text-[#702044]">
            <div className="flex justify-between items-center border-b border-[#702044]/10 pb-3">
              <h3 className="font-heading text-xl font-bold">{selectedOrderDetails.order_number}</h3>
              <button onClick={() => setSelectedOrderDetails(null)}><X className="h-5 w-5" /></button>
            </div>
            <p><strong>Customer:</strong> {selectedOrderDetails.customer_name} ({selectedOrderDetails.user_email})</p>
            <p><strong>Address:</strong> {selectedOrderDetails.address_line}, {selectedOrderDetails.city}, {selectedOrderDetails.region}</p>
            <div className="space-y-1">
              {selectedOrderDetails.items.map((it, i) => (
                <div key={i} className="flex justify-between rounded-xl bg-[#FFF7FB] px-3 py-2">
                  <span>{it.name} × {it.quantity}</span>
                  <strong>{formatPrice(it.line_total)}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Coupon Modal */}
      {editCouponModal && (
        <div className="fixed inset-0 z-[220] flex items-center justify-center bg-[#4E122D]/40 backdrop-blur-sm p-4" onClick={() => setEditCouponModal(null)}>
          <form
            onClick={e => e.stopPropagation()}
            onSubmit={e => {
              e.preventDefault();
              const cleanCode = editCouponModal.code.trim().toUpperCase();
              if (!cleanCode) return;
              const payload: Coupon = { ...editCouponModal, code: cleanCode };
              if (isNewCoupon) createCoupon(payload);
              else updateCoupon(cleanCode, payload);
              setEditCouponModal(null);
            }}
            className="w-full max-w-lg rounded-[28px] bg-white p-7 shadow-lift space-y-4 text-xs text-[#702044]"
          >
            <h3 className="font-heading text-xl font-semibold">{isNewCoupon ? 'Create New Voucher' : `Edit Voucher — ${editCouponModal.code}`}</h3>
            <div className="grid grid-cols-2 gap-3">
              <input type="text" required disabled={!isNewCoupon} value={editCouponModal.code} onChange={e => setEditCouponModal(p => p && { ...p, code: e.target.value.toUpperCase() })} placeholder="Code (e.g. GLOW15)" className="h-10 rounded-xl border border-[#702044]/20 px-3 uppercase font-bold" />
              <select value={editCouponModal.type} onChange={e => setEditCouponModal(p => p && { ...p, type: e.target.value as Coupon['type'] })} className="h-10 rounded-xl border border-[#702044]/20 px-3">
                <option value="percent">Percentage (%)</option>
                <option value="fixed">Fixed (₱)</option>
                <option value="free_shipping">Free Shipping</option>
              </select>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <input type="number" min={0} disabled={editCouponModal.type === 'free_shipping'} value={editCouponModal.value} onChange={e => setEditCouponModal(p => p && { ...p, value: Number(e.target.value) })} placeholder="Discount Value" className="h-10 rounded-xl border border-[#702044]/20 px-3" />
              <input type="number" min={0} value={editCouponModal.min_spend} onChange={e => setEditCouponModal(p => p && { ...p, min_spend: Number(e.target.value) })} placeholder="Min Spend" className="h-10 rounded-xl border border-[#702044]/20 px-3" />
              <input type="number" min={1} value={editCouponModal.usage_limit} onChange={e => setEditCouponModal(p => p && { ...p, usage_limit: Number(e.target.value) })} placeholder="Usage Limit" className="h-10 rounded-xl border border-[#702044]/20 px-3" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input type="date" required value={editCouponModal.expiry_date} onChange={e => setEditCouponModal(p => p && { ...p, expiry_date: e.target.value })} className="h-10 rounded-xl border border-[#702044]/20 px-3" />
              <select value={editCouponModal.target_audience || 'All'} onChange={e => setEditCouponModal(p => p && { ...p, target_audience: e.target.value as Coupon['target_audience'] })} className="h-10 rounded-xl border border-[#702044]/20 px-3">
                <option value="All">Audience: All</option>
                <option value="VIP">Audience: VIP</option>
                <option value="First-Time">Audience: First-Time</option>
              </select>
            </div>
            <input type="text" required value={editCouponModal.description} onChange={e => setEditCouponModal(p => p && { ...p, description: e.target.value })} placeholder="Benefit description" className="h-10 w-full rounded-xl border border-[#702044]/20 px-3" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditCouponModal(null)} className="rounded-full border border-[#702044]/20 px-5 py-2 font-semibold">Cancel</button>
              <button type="submit" className="rounded-full bg-[#702044] px-6 py-2 font-semibold text-white">Save Voucher</button>
            </div>
          </form>
        </div>
      )}

      {/* Sign Out Confirm Dialog */}
      {signOutConfirm && (
        <div className="fixed inset-0 z-[250] flex items-center justify-center bg-[#4E122D]/40 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-[26px] bg-white p-6 shadow-lift text-center space-y-4">
            <h3 className="font-heading text-xl font-semibold text-[#702044]">Sign out of Manager Suite?</h3>
            <div className="flex gap-3 pt-2">
              <button onClick={() => setSignOutConfirm(false)} className="flex-1 rounded-full border border-[#702044]/20 py-2.5 text-xs font-semibold">Cancel</button>
              <button
                onClick={async () => {
                  recordAuditEvent('Admin Sign-Out', `${managerUser?.email || 'Admin'} signed out`, 'low');
                  await logoutManager();
                  navigate('/manager/login');
                }}
                className="flex-1 rounded-full bg-[#702044] py-2.5 text-xs font-semibold text-[#FFF7FB]"
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
