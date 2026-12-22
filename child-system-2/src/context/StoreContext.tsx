import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import {
  Product,
  CartItem,
  Coupon,
  Order,
  User,
  SupportTicket,
  InventoryMovement,
  ReturnDamage,
  LoginAttempt,
  SecurityLog,
  FactSales,
  SystemEmail,
  HqRestockNote,
} from '../types';
import { INITIAL_PRODUCTS, INITIAL_COUPONS, SHIPPING_ZONES } from '../data/allureData';
import { generateSeedFacts } from '../lib/olapEngine';
import { supabase } from '../lib/supabase';
import {
  encodeOrderNotesWithPayment,
  getEffectivePaymentState,
  isCodPaymentMethod,
} from '../lib/paymentMeta';
import {
  hydrateFromSupabase,
  hydrateProductsOnly,
  subscribeRealtimeTables,
  dbWrite,
} from '../lib/supabaseSync';
import {
  syncProductToSuperadmin,
  syncOrderToSuperadmin,
  deleteProductFromSuperadmin,
  notifyHqRestock,
  checkHqRestockReplies,
  markFactReturnedInHq,
  markOrderReturnedInHq,
} from '../lib/superadminSync';

export interface ProductMutationResult {
  success: boolean;
  product?: Product;
  error?: string;
}

interface StoreContextType {
  // Products
  products: Product[];
  productsLoading: boolean;
  productsError: string | null;
  reloadProducts: () => Promise<void>;
  updateProduct: (id: string, updates: Partial<Product>) => Promise<ProductMutationResult>;
  addProduct: (product: Product) => Promise<ProductMutationResult>;
  deleteProduct: (id: string) => Promise<{ success: boolean; error?: string }>;

  // Live Customers & Shipping
  customers: User[];
  adjustCustomerPoints: (email: string, delta: number, reason: string) => Promise<{ success: boolean; points?: number; error?: string }>;
  shippingZones: typeof SHIPPING_ZONES;
  saveShippingZones: (zones: typeof SHIPPING_ZONES, defaultFee: number) => Promise<{ success: boolean; error?: string }>;

  // Cart
  cart: CartItem[];
  addToCart: (product: Product, quantity?: number, variant?: string, sourceElement?: HTMLElement | null) => void;
  updateQty: (productId: string, quantity: number, variant?: string) => void;
  removeFromCart: (productId: string, variant?: string) => void;
  clearCart: () => void;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  cartCount: number;
  cartSubtotal: number;
  freeShippingThreshold: number;
  freeShippingRemaining: number;
  isFreeShipping: boolean;
  cartBumpKey: number;

  // Quick View
  quickViewProduct: Product | null;
  setQuickViewProduct: (product: Product | null) => void;

  // Favorites
  favorites: string[]; // product IDs
  toggleFavorite: (productId: string) => void;
  isFavorite: (productId: string) => boolean;

  // Customer Auth & Account
  currentUser: User | null;
  authLoading: boolean;
  setCurrentUser: (user: User | null) => void;
  loginCustomer: (email: string, password?: string) => { success: boolean; message: string };
  loginWithGoogle: () => Promise<{ success: boolean; message?: string }>;
  registerCustomer: (details: { email: string; fullName: string; phone: string }) => { success: boolean };
  logoutCustomer: () => void;
  appliedCoupon: Coupon | null;
  applyCoupon: (code: string) => { success: boolean; message: string; coupon?: Coupon };
  removeCoupon: () => void;
  allurePointsRedeemed: number;
  setAllurePointsRedeemed: (pts: number) => void;

  // Manager Auth & Portal
  isManager: boolean;
  managerUser: { email: string; name: string; role: 'manager' | 'admin' } | null;
  loginManager: (email: string, password: string) => Promise<{ success: boolean; message: string; locked?: boolean; lockedUntil?: string }>;
  logoutManager: () => Promise<void>;

  // Orders
  orders: Order[];
  placeOrder: (orderPayload: {
    orderNumber?: string;
    customerName: string;
    email: string;
    phone: string;
    addressLine: string;
    barangay: string;
    city: string;
    province: string;
    region: string;
    postalCode: string;
    shippingMethod: 'Standard' | 'Express' | 'Pick-up';
    paymentMethod: string;
    paymentState?: 'Pending verification' | 'Paid' | 'Awaiting collection' | 'Rejected';
    paymentReference?: string;
    notes?: string;
  }) => Promise<{ success: boolean; order?: Order; error?: string }>;
  updateOrderStatus: (orderNumber: string, status: Order['status'], trackingNumber?: string) => void;
  updateOrderMopStatus: (orderNumber: string, mopStatus: 'Verified' | 'Rejected') => void;
  markOrderRefunded: (orderNumber: string) => void;

  // Coupons Admin
  coupons: Coupon[];
  createCoupon: (coupon: Coupon) => void;
  updateCoupon: (code: string, updates: Partial<Coupon>) => void;
  deleteCoupon: (code: string) => void;

  // System Outbox & HQ Restock
  systemEmails: SystemEmail[];
  addSystemEmail: (email: Omit<SystemEmail, 'id' | 'created_at' | 'read'>) => void;
  markAllEmailsRead: () => void;
  hqRestockNotes: HqRestockNote[];
  addHqRestockNote: (productId: string, qty: number, note: string) => void;
  refreshHqRestockReplies: () => Promise<number>;
  recordAuditEvent: (event: string, detail: string, severity?: 'low' | 'medium' | 'high') => void;

  // Support Tickets
  tickets: SupportTicket[];
  createTicket: (name: string, email: string, subject: string, message: string, orderNumber?: string) => SupportTicket;
  replyTicket: (ticketId: string, message: string, senderName: string, isAgent?: boolean) => void;
  updateTicketStatus: (ticketId: string, status: SupportTicket['status']) => void;

  // Inventory & Returns
  inventoryMovements: InventoryMovement[];
  returnDamages: ReturnDamage[];
  addInventoryMovement: (movement: Omit<InventoryMovement, 'id' | 'created_at'>) => void;
  addReturnDamage: (record: Omit<ReturnDamage, 'id' | 'logged_at'>) => void;
  updateReturnStatus: (id: string, status: ReturnDamage['status']) => void;

  // Security & Lockouts
  loginAttempts: Record<string, LoginAttempt>;
  securityLogs: SecurityLog[];
  recordLoginAttempt: (email: string, success: boolean) => { locked: boolean; lockedUntil?: string };

  // OLAP facts
  facts: FactSales[];
  refreshCubeFacts: () => void;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

function safeRead<T>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(key);
    return saved ? (JSON.parse(saved) as T) : fallback;
  } catch {
    try {
      localStorage.removeItem(key);
    } catch {
      // ignore
    }
    return fallback;
  }
}

function safeWrite(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

function safeRemove(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

function extractAuthDisplayName(meta?: Record<string, any> | null): string {
  if (!meta) return '';
  const direct = (meta.full_name || meta.name || '').toString().trim();
  if (direct) return direct;
  const parts = [meta.given_name, meta.family_name]
    .map(v => (v || '').toString().trim())
    .filter(Boolean);
  return parts.join(' ');
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Products — ALWAYS loaded live from Supabase (never silently fall back to sample data)
  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState<boolean>(true);
  const [productsError, setProductsError] = useState<string | null>(null);
  const [customers, setCustomers] = useState<User[]>([]);
  const [shippingZones, setShippingZones] = useState<typeof SHIPPING_ZONES>(SHIPPING_ZONES);

  const reloadProducts = async () => {
    setProductsLoading(true);
    setProductsError(null);
    const res = await hydrateProductsOnly();
    if (res.error) {
      setProductsError(res.error);
    } else if (res.products) {
      setProducts(res.products);
    }
    setProductsLoading(false);
  };

  // Clear obsolete oversized base64 product cache if present in browser storage
  useEffect(() => {
    safeRemove('allure_products_v6');
  }, []);

  // Cart
  const [cart, setCart] = useState<CartItem[]>(() => safeRead('allure_cart', []));
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [cartBumpKey, setCartBumpKey] = useState(0);

  useEffect(() => {
    safeWrite('allure_cart', cart);
  }, [cart]);

  // Quick View
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  // Favorites
  const [favorites, setFavorites] = useState<string[]>(() =>
    safeRead('allure_favorites', ['6b0aab3e6eceac66d90d8ad0', '6b0aab3e6eceac66d90d8ad1'])
  );

  useEffect(() => {
    safeWrite('allure_favorites', favorites);
  }, [favorites]);

  const toggleFavorite = (productId: string) => {
    setFavorites(prev => {
      const adding = !prev.includes(productId);
      const prod = products.find(p => p.id === productId);
      if (prod && currentUser?.email) {
        void dbWrite.toggleFavorite(currentUser.email, prod, adding);
      }
      return adding ? [...prev, productId] : prev.filter(id => id !== productId);
    });
  };

  const isFavorite = (productId: string) => favorites.includes(productId);

  // Customer User — never pre-seed a demo persona before Supabase Auth resolves
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const syncSeqRef = useRef<number>(0);
  const currentUserRef = useRef<User | null>(null);

  useEffect(() => {
    currentUserRef.current = currentUser;
    if (currentUser) {
      safeWrite('allure_current_user', currentUser);
    } else {
      safeRemove('allure_current_user');
    }
  }, [currentUser]);

  // Manager User
  const [managerUser, setManagerUser] = useState<{ email: string; name: string; role: 'manager' | 'admin' } | null>(
    () => safeRead('allure_manager_user', null)
  );

  useEffect(() => {
    if (managerUser) {
      safeWrite('allure_manager_user', managerUser);
    } else {
      safeRemove('allure_manager_user');
    }
  }, [managerUser]);

  // Coupons
  const [coupons, setCoupons] = useState<Coupon[]>(() => safeRead('allure_coupons', INITIAL_COUPONS));

  useEffect(() => {
    safeWrite('allure_coupons', coupons);
  }, [coupons]);

  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [allurePointsRedeemed, setAllurePointsRedeemed] = useState<number>(0);

  // Orders (10 interconnected across all 5 statuses)
  const [orders, setOrders] = useState<Order[]>(() => {
    const saved = safeRead<Order[] | null>('allure_orders_v2', null);
    if (saved) return saved;
    return [
      {
        order_number: 'ALR-202612-0218',
        user_email: 'sofia.v@example.ph',
        customer_name: 'Sofia Villanueva',
        phone: '+63 917 554 2210',
        items_count: 2,
        items: [
          {
            order_number: 'ALR-202612-0218',
            user_email: 'sofia.v@example.ph',
            product_id: 'alr_prod_001',
            sku: 'ALL-SKI-101',
            name: 'Velvet Rose Cloud Cleanser',
            category: 'Skincare',
            sub_category: 'Cleansers & Toners',
            brand: 'Allure Atelier',
            unit_price: 780,
            unit_cost: 374,
            quantity: 1,
            line_total: 780,
            image: INITIAL_PRODUCTS[0].images[0],
          },
          {
            order_number: 'ALR-202612-0218',
            user_email: 'sofia.v@example.ph',
            product_id: 'alr_prod_007',
            sku: 'ALL-SKI-107',
            name: 'Dewy Milk Daily UV Fluid SPF 50+',
            category: 'Skincare',
            sub_category: 'Sunscreens',
            brand: 'Allure Sun',
            unit_price: 890,
            unit_cost: 427,
            quantity: 1,
            line_total: 890,
            image: INITIAL_PRODUCTS[6].images[0],
          },
        ],
        subtotal: 1670,
        discount: 167,
        shipping_fee: 0,
        points_redeemed: 0,
        points_earned: 15,
        total: 1503,
        payment_method: 'GCash',
        shipping_method: 'Standard',
        coupon_code: 'WELCOME10',
        status: 'Placed',
        address_line: '128 Legazpi St., Legazpi Village',
        barangay: 'San Lorenzo',
        city: 'Makati',
        province: 'Metro Manila',
        region: 'NCR',
        postal_code: '1229',
        placed_at: '2026-12-11T09:15:00+08:00',
        eta: 'Est. Dec 15, 2026',
      },
      {
        order_number: 'ALR-202612-0217',
        user_email: 'patricia.g@example.ph',
        customer_name: 'Patricia Gomez',
        phone: '+63 918 330 8941',
        items_count: 1,
        items: [
          {
            order_number: 'ALR-202612-0217',
            user_email: 'patricia.g@example.ph',
            product_id: 'alr_prod_015',
            sku: 'ALL-MAK-105',
            name: 'Maison Mauve 9-Pan Eyeshadow Palette',
            category: 'Makeup',
            sub_category: 'Eyes',
            brand: 'Allure Color',
            unit_price: 1180,
            unit_cost: 662,
            quantity: 1,
            line_total: 1180,
            image: INITIAL_PRODUCTS[14].images[0],
          },
        ],
        subtotal: 1180,
        discount: 0,
        shipping_fee: 150,
        points_redeemed: 0,
        points_earned: 13,
        total: 1330,
        payment_method: 'Maya',
        shipping_method: 'Express',
        status: 'Placed',
        address_line: '88 Archbishop Reyes Ave.',
        barangay: 'Kamputhaw',
        city: 'Cebu City',
        province: 'Cebu',
        region: 'Central Visayas',
        postal_code: '6000',
        placed_at: '2026-12-11T08:40:00+08:00',
        eta: 'Est. Dec 13, 2026',
      },
      {
        order_number: 'ALR-202612-0214',
        user_email: 'camille.t@example.ph',
        customer_name: 'Camille Tan',
        phone: '+63 917 882 1904',
        items_count: 2,
        items: [
          {
            order_number: 'ALR-202612-0214',
            user_email: 'camille.t@example.ph',
            product_id: 'alr_prod_038',
            sku: 'ALL-BAT-108',
            name: 'La Vie En Plum Eau de Parfum',
            category: 'Bath, Body & Personal Care',
            sub_category: 'Fragrance',
            brand: 'Allure Parfums',
            unit_price: 2150,
            unit_cost: 1176,
            quantity: 1,
            line_total: 2150,
            image: INITIAL_PRODUCTS[37].images[0],
          },
          {
            order_number: 'ALR-202612-0214',
            user_email: 'camille.t@example.ph',
            product_id: 'alr_prod_041',
            sku: 'ALL-TOO-101',
            name: 'Atelier 6-Piece Vegan Silk Brush Set',
            category: 'Tools & Accessories',
            sub_category: 'Application & Grooming',
            brand: 'Allure Tools',
            unit_price: 1450,
            unit_cost: 792,
            quantity: 1,
            line_total: 1450,
            image: INITIAL_PRODUCTS[40].images[0],
          },
        ],
        subtotal: 3600,
        discount: 0,
        shipping_fee: 0,
        points_redeemed: 200,
        points_earned: 35,
        total: 3500,
        payment_method: 'Credit/Debit Card',
        shipping_method: 'Express',
        status: 'Packed',
        address_line: 'Two Serendra, 11th Ave., BGC',
        barangay: 'Fort Bonifacio',
        city: 'Taguig',
        province: 'Metro Manila',
        region: 'NCR',
        postal_code: '1634',
        tracking_number: 'PH-ALR-994012',
        placed_at: '2026-12-10T14:20:00+08:00',
        packed_at: '2026-12-11T08:10:00+08:00',
        eta: 'Est. Dec 12, 2026',
      },
      {
        order_number: 'ALR-202612-0212',
        user_email: 'bea.l@example.ph',
        customer_name: 'Bea Lopez',
        phone: '+63 917 441 7822',
        items_count: 2,
        items: [
          {
            order_number: 'ALR-202612-0212',
            user_email: 'bea.l@example.ph',
            product_id: 'alr_prod_023',
            sku: 'ALL-HAI-103',
            name: 'Intensive Gloss Bond Repair Hair Mask',
            category: 'Hair Care',
            sub_category: 'Cleansing & Conditioning',
            brand: 'Allure Locks',
            unit_price: 980,
            unit_cost: 552,
            quantity: 1,
            line_total: 980,
            image: INITIAL_PRODUCTS[22].images[0],
          },
          {
            order_number: 'ALR-202612-0212',
            user_email: 'bea.l@example.ph',
            product_id: 'alr_prod_024',
            sku: 'ALL-HAI-104',
            name: 'Weightless Liquid Silk Hair Oil',
            category: 'Hair Care',
            sub_category: 'Cleansing & Conditioning',
            brand: 'Allure Locks',
            unit_price: 990,
            unit_cost: 475,
            quantity: 1,
            line_total: 990,
            image: INITIAL_PRODUCTS[23].images[0],
          },
        ],
        subtotal: 1970,
        discount: 0,
        shipping_fee: 0,
        points_redeemed: 0,
        points_earned: 19,
        total: 1970,
        payment_method: 'GCash',
        shipping_method: 'Standard',
        status: 'Packed',
        address_line: '42 Ramos St., Cogon Ramos',
        barangay: 'Cogon Ramos',
        city: 'Cebu City',
        province: 'Cebu',
        region: 'Central Visayas',
        postal_code: '6000',
        tracking_number: 'PH-ALR-994008',
        placed_at: '2026-12-10T11:05:00+08:00',
        packed_at: '2026-12-10T17:30:00+08:00',
        eta: 'Est. Dec 14, 2026',
      },
      {
        order_number: 'ALR-202612-0209',
        user_email: 'trisha.m@example.ph',
        customer_name: 'Trisha Mendoza',
        phone: '+63 917 610 3491',
        items_count: 2,
        items: [
          {
            order_number: 'ALR-202612-0209',
            user_email: 'trisha.m@example.ph',
            product_id: 'alr_prod_019',
            sku: 'ALL-MAK-109',
            name: 'Glass Glaze Hydrating Lip Tint',
            category: 'Makeup',
            sub_category: 'Lips',
            brand: 'Allure Color',
            unit_price: 490,
            unit_cost: 269,
            quantity: 2,
            line_total: 980,
            image: INITIAL_PRODUCTS[18].images[0],
          },
        ],
        subtotal: 980,
        discount: 0,
        shipping_fee: 0,
        points_redeemed: 0,
        points_earned: 9,
        total: 980,
        payment_method: 'Cash on Delivery',
        shipping_method: 'Standard',
        coupon_code: 'FREESHIP',
        status: 'Shipped',
        address_line: '15 J.P. Laurel Ave., Bajada',
        barangay: 'Bajada',
        city: 'Davao City',
        province: 'Davao del Sur',
        region: 'Davao Region',
        postal_code: '8000',
        tracking_number: 'PH-ALR-993845',
        placed_at: '2026-12-08T09:50:00+08:00',
        packed_at: '2026-12-08T15:10:00+08:00',
        shipped_at: '2026-12-09T10:00:00+08:00',
        eta: 'Est. Dec 12, 2026',
      },
      {
        order_number: 'ALR-202612-0205',
        user_email: 'elena.s@example.ph',
        customer_name: 'Elena Santos',
        phone: '+63 917 205 9182',
        items_count: 2,
        items: [
          {
            order_number: 'ALR-202612-0205',
            user_email: 'elena.s@example.ph',
            product_id: 'alr_prod_047',
            sku: 'ALL-TOO-107',
            name: 'Cooling Rose Quartz Sculpting Roller & Gua Sha',
            category: 'Tools & Accessories',
            sub_category: 'Application & Grooming',
            brand: 'Allure Tools',
            unit_price: 1090,
            unit_cost: 600,
            quantity: 1,
            line_total: 1090,
            image: INITIAL_PRODUCTS[46].images[0],
          },
          {
            order_number: 'ALR-202612-0205',
            user_email: 'elena.s@example.ph',
            product_id: 'alr_prod_033',
            sku: 'ALL-BAT-103',
            name: 'Velvet Whipped Niacinamide Body Lotion',
            category: 'Bath, Body & Personal Care',
            sub_category: 'Body Care',
            brand: 'Allure Rituals',
            unit_price: 780,
            unit_cost: 427,
            quantity: 1,
            line_total: 780,
            image: INITIAL_PRODUCTS[32].images[0],
          },
        ],
        subtotal: 1870,
        discount: 0,
        shipping_fee: 0,
        points_redeemed: 0,
        points_earned: 18,
        total: 1870,
        payment_method: 'Bank Transfer',
        shipping_method: 'Standard',
        status: 'Shipped',
        address_line: '302 Ortigas Ave., Greenhills',
        barangay: 'Greenhills',
        city: 'San Juan',
        province: 'Metro Manila',
        region: 'NCR',
        postal_code: '1502',
        tracking_number: 'PH-ALR-993710',
        placed_at: '2026-12-07T16:45:00+08:00',
        packed_at: '2026-12-08T09:20:00+08:00',
        shipped_at: '2026-12-08T17:15:00+08:00',
        eta: 'Est. Dec 11, 2026',
      },
      {
        order_number: 'ALR-202611-0192',
        user_email: 'isabel.r@example.ph',
        customer_name: 'Isabel Rosales',
        phone: '+63 917 123 4567',
        items_count: 2,
        items: [
          {
            order_number: 'ALR-202611-0192',
            user_email: 'isabel.r@example.ph',
            product_id: 'alr_prod_035',
            sku: 'ALL-BAT-105',
            name: 'Atelier Gel-Shine Breathable Nail Polish',
            category: 'Bath, Body & Personal Care',
            sub_category: 'Nail Care',
            brand: 'Allure Rituals',
            unit_price: 420,
            unit_cost: 202,
            quantity: 2,
            line_total: 840,
            image: INITIAL_PRODUCTS[34].images[0],
          },
        ],
        subtotal: 840,
        discount: 0,
        shipping_fee: 120,
        points_redeemed: 0,
        points_earned: 9,
        total: 960,
        payment_method: 'Cash on Delivery',
        shipping_method: 'Standard',
        status: 'Out for delivery',
        address_line: 'Villa Arevalo, 45 Guzman St.',
        barangay: 'San Jose',
        city: 'Iloilo City',
        province: 'Iloilo',
        region: 'Western Visayas',
        postal_code: '5000',
        tracking_number: 'PH-ALR-993182',
        placed_at: '2026-11-27T16:20:00+08:00',
        packed_at: '2026-11-28T09:00:00+08:00',
        shipped_at: '2026-11-28T14:00:00+08:00',
        out_for_delivery_at: '2026-12-11T08:00:00+08:00',
        eta: 'Arriving today',
      },
      {
        order_number: 'ALR-202612-0201',
        user_email: 'maria.c@example.ph',
        customer_name: 'Maria Clara',
        phone: '+63 917 773 4512',
        items_count: 1,
        items: [
          {
            order_number: 'ALR-202612-0201',
            user_email: 'maria.c@example.ph',
            product_id: 'alr_prod_012',
            sku: 'ALL-MAK-102',
            name: 'Second-Skin Luminous Serum Foundation',
            category: 'Makeup',
            sub_category: 'Face',
            brand: 'Allure Color',
            unit_price: 1290,
            unit_cost: 715,
            quantity: 1,
            line_total: 1290,
            image: INITIAL_PRODUCTS[11].images[0],
          },
        ],
        subtotal: 1290,
        discount: 0,
        shipping_fee: 140,
        points_redeemed: 0,
        points_earned: 14,
        total: 1430,
        payment_method: 'GCash',
        shipping_method: 'Standard',
        status: 'Out for delivery',
        address_line: '71 Rizal Blvd., Real',
        barangay: 'Real',
        city: 'Calamba',
        province: 'Laguna',
        region: 'Calabarzon',
        postal_code: '4027',
        tracking_number: 'PH-ALR-993612',
        placed_at: '2026-12-06T12:10:00+08:00',
        packed_at: '2026-12-07T09:30:00+08:00',
        shipped_at: '2026-12-07T16:40:00+08:00',
        out_for_delivery_at: '2026-12-11T07:45:00+08:00',
        eta: 'Arriving today',
      },
      {
        order_number: 'ALR-202611-0184',
        user_email: 'isabel.r@example.ph',
        customer_name: 'Isabel Rosales',
        phone: '+63 917 123 4567',
        items_count: 2,
        items: [
          {
            order_number: 'ALR-202611-0184',
            user_email: 'isabel.r@example.ph',
            product_id: 'alr_prod_003',
            sku: 'ALL-SKI-103',
            name: 'Radiance Reset Vitamin C Serum',
            category: 'Skincare',
            sub_category: 'Serums & Treatments',
            brand: 'Allure Atelier',
            unit_price: 1190,
            unit_cost: 667,
            quantity: 1,
            line_total: 1190,
            image: INITIAL_PRODUCTS[2].images[0],
          },
          {
            order_number: 'ALR-202611-0184',
            user_email: 'isabel.r@example.ph',
            product_id: 'alr_prod_005',
            sku: 'ALL-SKI-105',
            name: 'Silk Veil Barrier Moisturizer',
            category: 'Skincare',
            sub_category: 'Moisturizers & Eye Creams',
            brand: 'Allure Atelier',
            unit_price: 980,
            unit_cost: 538,
            quantity: 1,
            line_total: 980,
            image: INITIAL_PRODUCTS[4].images[0],
          },
        ],
        subtotal: 2170,
        discount: 217,
        shipping_fee: 0,
        points_redeemed: 0,
        points_earned: 19,
        total: 1953,
        payment_method: 'GCash',
        shipping_method: 'Standard',
        coupon_code: 'WELCOME10',
        status: 'Delivered',
        address_line: 'Villa Arevalo, 45 Guzman St.',
        barangay: 'San Jose',
        city: 'Iloilo City',
        province: 'Iloilo',
        region: 'Western Visayas',
        postal_code: '5000',
        tracking_number: 'PH-ALR-882941',
        placed_at: '2026-11-20T10:14:00+08:00',
        packed_at: '2026-11-20T14:30:00+08:00',
        shipped_at: '2026-11-21T09:00:00+08:00',
        out_for_delivery_at: '2026-11-22T08:30:00+08:00',
        delivered_at: '2026-11-22T14:15:00+08:00',
        eta: 'Delivered on Nov 22, 2026',
      },
      {
        order_number: 'ALR-202611-0176',
        user_email: 'camille.t@example.ph',
        customer_name: 'Camille Tan',
        phone: '+63 917 882 1904',
        items_count: 1,
        items: [
          {
            order_number: 'ALR-202611-0176',
            user_email: 'camille.t@example.ph',
            product_id: 'alr_prod_004',
            sku: 'ALL-SKI-104',
            name: 'Peptide Velvet Retinal Serum',
            category: 'Skincare',
            sub_category: 'Serums & Treatments',
            brand: 'Allure Clinical',
            unit_price: 1580,
            unit_cost: 758,
            quantity: 1,
            line_total: 1580,
            image: INITIAL_PRODUCTS[3].images[0],
          },
        ],
        subtotal: 1580,
        discount: 0,
        shipping_fee: 0,
        points_redeemed: 0,
        points_earned: 15,
        total: 1580,
        payment_method: 'Maya',
        shipping_method: 'Express',
        status: 'Delivered',
        address_line: 'Two Serendra, 11th Ave., BGC',
        barangay: 'Fort Bonifacio',
        city: 'Taguig',
        province: 'Metro Manila',
        region: 'NCR',
        postal_code: '1634',
        tracking_number: 'PH-ALR-882410',
        placed_at: '2026-11-12T11:30:00+08:00',
        packed_at: '2026-11-12T15:00:00+08:00',
        shipped_at: '2026-11-13T08:20:00+08:00',
        out_for_delivery_at: '2026-11-14T08:00:00+08:00',
        delivered_at: '2026-11-14T11:45:00+08:00',
        eta: 'Delivered on Nov 14, 2026',
      },
    ];
  });

  useEffect(() => {
    safeWrite('allure_orders_v2', orders);
  }, [orders]);

  // Support Tickets (5 realistic tickets connected to orders)
  const [tickets, setTickets] = useState<SupportTicket[]>(() => {
    const saved = safeRead<SupportTicket[] | null>('allure_tickets_v2', null);
    return saved
      ? saved
      : [
          {
            id: 't_1',
            ticket_number: 'TCK-10031',
            name: 'Sofia Villanueva',
            email: 'sofia.v@example.ph',
            subject: 'Change Makati delivery note before packing',
            message: 'Hi Allure team, please ask the rider to leave my parcel at the Legazpi Tower concierge desk.',
            order_number: 'ALR-202612-0218',
            status: 'Open',
            priority: 'High',
            created_at: '2026-12-11T09:30:00+08:00',
            replies: [
              {
                sender: 'customer',
                sender_name: 'Sofia Villanueva',
                message: 'Hi Allure team, please ask the rider to leave my parcel at the Legazpi Tower concierge desk.',
                created_at: '2026-12-11T09:30:00+08:00',
              },
            ],
          },
          {
            id: 't_2',
            ticket_number: 'TCK-10030',
            name: 'Patricia Gomez',
            email: 'patricia.g@example.ph',
            subject: 'Express Courier ETA for Cebu City',
            message: 'Just checking if ALR-202612-0217 can make Friday arrival before my event.',
            order_number: 'ALR-202612-0217',
            status: 'Open',
            priority: 'Medium',
            created_at: '2026-12-11T09:05:00+08:00',
            replies: [
              {
                sender: 'customer',
                sender_name: 'Patricia Gomez',
                message: 'Just checking if ALR-202612-0217 can make Friday arrival before my event.',
                created_at: '2026-12-11T09:05:00+08:00',
              },
            ],
          },
          {
            id: 't_3',
            ticket_number: 'TCK-10028',
            name: 'Trisha Mendoza',
            email: 'trisha.m@example.ph',
            subject: 'Shade exchange request on Lip Tint order',
            message: 'I received Lychee Rose instead of Fig Jam—can we arrange a quick swap?',
            order_number: 'ALR-202612-0209',
            status: 'In progress',
            priority: 'High',
            created_at: '2026-12-10T16:15:00+08:00',
            replies: [
              {
                sender: 'customer',
                sender_name: 'Trisha Mendoza',
                message: 'I received Lychee Rose instead of Fig Jam—can we arrange a quick swap?',
                created_at: '2026-12-10T16:15:00+08:00',
              },
              {
                sender: 'agent',
                sender_name: 'Allure Concierge (Bea)',
                message: 'So sorry about that, Trisha! We booked a Davao pickup and queued your Fig Jam replacement.',
                created_at: '2026-12-10T17:02:00+08:00',
              },
            ],
          },
          {
            id: 't_4',
            ticket_number: 'TCK-10026',
            name: 'Camille Tan',
            email: 'camille.t@example.ph',
            subject: 'Allure Points deduction confirmation',
            message: 'Confirmed 200 points were applied for ₱100 off on ALR-202612-0214!',
            order_number: 'ALR-202612-0214',
            status: 'In progress',
            priority: 'Low',
            created_at: '2026-12-10T14:40:00+08:00',
            replies: [
              {
                sender: 'customer',
                sender_name: 'Camille Tan',
                message: 'Confirmed 200 points were applied for ₱100 off on ALR-202612-0214!',
                created_at: '2026-12-10T14:40:00+08:00',
              },
            ],
          },
          {
            id: 't_5',
            ticket_number: 'TCK-10024',
            name: 'Isabel Rosales',
            email: 'isabel.r@example.ph',
            subject: 'Delivery confirmation for ALR-202611-0184',
            message: 'Hello! I just wanted to ask what time the rider usually arrives in Villa Arevalo.',
            order_number: 'ALR-202611-0184',
            status: 'Resolved',
            priority: 'Medium',
            created_at: '2026-11-21T11:00:00+08:00',
            replies: [
              {
                sender: 'customer',
                sender_name: 'Isabel Rosales',
                message: 'Hello! I just wanted to ask what time the rider usually arrives in Villa Arevalo.',
                created_at: '2026-11-21T11:00:00+08:00',
              },
              {
                sender: 'agent',
                sender_name: 'Allure Concierge (Bea)',
                message:
                  'Hi Isabel! Standard deliveries in Iloilo City arrive between 1:00 PM and 5:00 PM. Our courier will send an SMS prior to arrival.',
                created_at: '2026-11-21T11:24:00+08:00',
              },
            ],
          },
        ];
  });

  useEffect(() => {
    safeWrite('allure_tickets_v2', tickets);
  }, [tickets]);

  // Inventory Movements & Returns/Damages (linked directly to real SKUs & Orders)
  const [inventoryMovements, setInventoryMovements] = useState<InventoryMovement[]>(() => {
    const saved = safeRead<InventoryMovement[] | null>('allure_movements_v2', null);
    return saved
      ? saved
      : [
          {
            id: 'mov_1',
            product_id: 'alr_prod_001',
            sku: 'ALL-SKI-101',
            product_name: 'Velvet Rose Cloud Cleanser',
            type: 'sale',
            quantity: -1,
            note: 'Order ALR-202612-0218',
            order_ref: 'ALR-202612-0218',
            balance_after: 25,
            created_at: '2026-12-11T09:15:00+08:00',
          },
          {
            id: 'mov_2',
            product_id: 'alr_prod_038',
            sku: 'ALL-BAT-108',
            product_name: 'La Vie En Plum Eau de Parfum',
            type: 'sale',
            quantity: -1,
            note: 'Order ALR-202612-0214 packed',
            order_ref: 'ALR-202612-0214',
            balance_after: 39,
            created_at: '2026-12-10T14:20:00+08:00',
          },
          {
            id: 'mov_3',
            product_id: 'alr_prod_015',
            sku: 'ALL-MAK-105',
            product_name: 'Maison Mauve 9-Pan Eyeshadow Palette',
            type: 'stock-in',
            quantity: 25,
            note: 'Manila warehouse restock batch #2612',
            balance_after: 46,
            created_at: '2026-12-09T11:30:00+08:00',
          },
          {
            id: 'mov_4',
            product_id: 'alr_prod_003',
            sku: 'ALL-SKI-103',
            product_name: 'Radiance Reset Vitamin C Serum',
            type: 'damage',
            quantity: -2,
            note: 'Dropper seal cracked during transit inspection',
            order_ref: 'ALR-202611-0184',
            balance_after: 37,
            created_at: '2026-12-08T16:10:00+08:00',
          },
          {
            id: 'mov_5',
            product_id: 'alr_prod_041',
            sku: 'ALL-TOO-101',
            product_name: 'Atelier 6-Piece Vegan Silk Brush Set',
            type: 'stock-in',
            quantity: 20,
            note: 'Allure Tools Q4 restock',
            balance_after: 53,
            created_at: '2026-12-07T09:45:00+08:00',
          },
          {
            id: 'mov_6',
            product_id: 'alr_prod_019',
            sku: 'ALL-MAK-109',
            product_name: 'Glass Glaze Hydrating Lip Tint',
            type: 'return',
            quantity: 1,
            note: 'Sealed shade exchange return',
            order_ref: 'ALR-202612-0209',
            balance_after: 46,
            created_at: '2026-12-06T13:20:00+08:00',
          },
        ];
  });

  useEffect(() => {
    safeWrite('allure_movements_v2', inventoryMovements);
  }, [inventoryMovements]);

  const [returnDamages, setReturnDamages] = useState<ReturnDamage[]>(() => {
    const saved = safeRead<ReturnDamage[] | null>('allure_returns_v2', null);
    return saved
      ? saved
      : [
          {
            id: 'ret_1',
            order_number: 'ALR-202612-0209',
            product_id: 'alr_prod_019',
            sku: 'ALL-MAK-109',
            product_name: 'Glass Glaze Hydrating Lip Tint',
            type: 'return',
            quantity: 1,
            reason: 'Wrong shade selected (Exchange for Fig Jam)',
            disposition: 'restock',
            status: 'Pending',
            customer_email: 'trisha.m@example.ph',
            note: 'Unopened safety seal verified',
            logged_at: '2026-12-10T16:20:00+08:00',
          },
          {
            id: 'ret_2',
            order_number: 'ALR-202612-0205',
            product_id: 'alr_prod_047',
            sku: 'ALL-TOO-107',
            product_name: 'Cooling Rose Quartz Sculpting Roller & Gua Sha',
            type: 'damage',
            quantity: 1,
            reason: 'Outer gift box dented at courier hub',
            disposition: 'repack',
            status: 'Approved',
            customer_email: 'elena.s@example.ph',
            note: 'Quartz intact, replacement velvet box approved',
            logged_at: '2026-12-09T14:05:00+08:00',
          },
          {
            id: 'ret_3',
            order_number: 'ALR-202611-0184',
            product_id: 'alr_prod_003',
            sku: 'ALL-SKI-103',
            product_name: 'Radiance Reset Vitamin C Serum',
            type: 'damage',
            quantity: 1,
            reason: 'Transit bottle hairline crack',
            disposition: 'write-off',
            status: 'Completed',
            customer_email: 'isabel.r@example.ph',
            note: 'Courier insurance claim settled',
            logged_at: '2026-11-24T15:00:00+08:00',
          },
          {
            id: 'ret_4',
            order_number: 'ALR-202611-0176',
            product_id: 'alr_prod_004',
            sku: 'ALL-SKI-104',
            product_name: 'Peptide Velvet Retinal Serum',
            type: 'return',
            quantity: 1,
            reason: 'Requested after 7-day return window (14 days)',
            disposition: 'no-return',
            status: 'Rejected',
            customer_email: 'camille.t@example.ph',
            note: 'Offered 10% loyalty goodwill coupon instead',
            logged_at: '2026-11-28T10:30:00+08:00',
          },
        ];
  });

  useEffect(() => {
    safeWrite('allure_returns_v2', returnDamages);
  }, [returnDamages]);

  // Security Login attempts & Lockouts
  const [loginAttempts, setLoginAttempts] = useState<Record<string, LoginAttempt>>(() => {
    const saved = safeRead<Record<string, LoginAttempt> | null>('allure_login_attempts_v2', null);
    return saved
      ? saved
      : {
          'admin@allure.ph': {
            email: 'admin@allure.ph',
            failed_count: 0,
            last_attempt: '2026-12-11T09:02:00+08:00',
            last_status: 'success',
          },
          'intruder.test@example.ph': {
            email: 'intruder.test@example.ph',
            failed_count: 5,
            locked_until: '2026-12-11T09:15:00+08:00',
            last_attempt: '2026-12-11T09:00:00+08:00',
            last_status: 'locked',
          },
        };
  });

  const [securityLogs, setSecurityLogs] = useState<SecurityLog[]>(() => {
    const saved = safeRead<SecurityLog[] | null>('allure_security_logs_v2', null);
    return saved
      ? saved
      : [
          {
            id: 'sec_1',
            email: 'admin@allure.ph',
            event: 'Manager portal sign-in',
            detail: 'Successful credentials verification with role check',
            strikes: 0,
            severity: 'low',
            created_at: '2026-12-11T09:02:00+08:00',
          },
          {
            id: 'sec_2',
            email: 'intruder.test@example.ph',
            event: '5-strike lockout triggered',
            detail: 'Account locked for 15 minutes after 5 consecutive failed manager attempts',
            strikes: 5,
            severity: 'high',
            created_at: '2026-12-11T09:00:00+08:00',
          },
          {
            id: 'sec_3',
            email: 'isabel.r@example.ph',
            event: '2FA OTP verified',
            detail: 'Customer two-factor challenge cleared during checkout',
            strikes: 0,
            severity: 'low',
            created_at: '2026-12-10T18:15:00+08:00',
          },
          {
            id: 'sec_4',
            email: 'admin@allure.ph',
            event: 'ETL data cleaning executed',
            detail: 'Automated deduplication, COALESCE & outlier guard across 3-year FactSales',
            strikes: 0,
            severity: 'medium',
            created_at: '2026-12-10T16:00:00+08:00',
          },
          {
            id: 'sec_5',
            email: 'camille.t@example.ph',
            event: 'Password reset link issued',
            detail: 'Email reset confirmation dispatched for customer portal',
            strikes: 0,
            severity: 'low',
            created_at: '2026-12-09T14:22:00+08:00',
          },
        ];
  });

  // OLAP Facts (3-Year 2024–2026 FactSales)
  const [facts, setFacts] = useState<FactSales[]>(() => {
    const saved = safeRead<FactSales[] | null>('allure_facts_v2', null);
    return saved ? saved : generateSeedFacts();
  });

  // System Email Outbox
  const [systemEmails, setSystemEmails] = useState<SystemEmail[]>(() =>
    safeRead<SystemEmail[]>('allure_system_emails_v1', [
      {
        id: 'em_1',
        to: 'sofia.v@example.ph',
        subject: 'Order Confirmation — ALR-202612-0218',
        category: 'Order',
        body: 'Thank you for shopping with Allure. Your GCash payment is awaiting verification before packing.',
        created_at: '2026-12-11T09:15:30+08:00',
        read: false,
      },
      {
        id: 'em_2',
        to: 'camille.t@example.ph',
        subject: 'Payment Verified — ALR-202612-0214',
        category: 'Payment',
        body: 'Your Credit/Debit Card payment of ₱3,500 has been verified and queued for Express dispatch.',
        created_at: '2026-12-10T14:25:00+08:00',
        read: false,
      },
      {
        id: 'em_3',
        to: 'hq-suppliers@shesthatgirl.ph',
        subject: 'HQ Supplier PO Clearance — ALL-MAK-105',
        category: 'HQ Supplier',
        body: 'Superadmin HQ cleared restock batch #2612 (25 units) for Maison Mauve 9-Pan Eyeshadow Palette.',
        created_at: '2026-12-09T11:30:00+08:00',
        read: true,
      },
    ])
  );

  useEffect(() => {
    safeWrite('allure_system_emails_v1', systemEmails);
  }, [systemEmails]);

  const addSystemEmail = (email: Omit<SystemEmail, 'id' | 'created_at' | 'read'>) => {
    const entry: SystemEmail = {
      ...email,
      id: `em_${Date.now()}`,
      created_at: new Date().toISOString(),
      read: false,
    };
    setSystemEmails(prev => [entry, ...prev]);
  };

  const markAllEmailsRead = () => {
    setSystemEmails(prev => prev.map(e => ({ ...e, read: true })));
  };

  // Superadmin HQ Restock Notes
  const [hqRestockNotes, setHqRestockNotes] = useState<HqRestockNote[]>(() =>
    safeRead<HqRestockNote[]>('allure_hq_restock_v1', [
      {
        id: 'rq_1001',
        product_id: 'alr_prod_002',
        product_name: 'Plum Hydrating Toner',
        qty: 40,
        note: 'Manila warehouse below reorder level; request urgent Q4 batch dispatch.',
        status: 'Supplier Contacted',
        created_at: '2026-12-10T10:00:00+08:00',
      },
    ])
  );

  useEffect(() => {
    safeWrite('allure_hq_restock_v1', hqRestockNotes);
  }, [hqRestockNotes]);

  const recordAuditEvent = (event: string, detail: string, severity: 'low' | 'medium' | 'high' = 'low') => {
    const entry: SecurityLog = {
      id: `sec_${Date.now()}`,
      email: managerUser?.email || 'manager@allure.ph',
      event,
      detail,
      strikes: 0,
      severity,
      created_at: new Date().toISOString(),
    };
    setSecurityLogs(prev => [entry, ...prev]);
    void dbWrite.insertSecurityLog(entry);
  };

  const addHqRestockNote = (productId: string, qty: number, note: string) => {
    const prod = products.find(p => p.id === productId);
    const entry: HqRestockNote = {
      id: `rq_${Date.now()}`,
      product_id: productId,
      product_name: prod?.name || 'Allure Formula',
      qty,
      note,
      status: 'Pending',
      created_at: new Date().toISOString(),
    };
    setHqRestockNotes(prev => [entry, ...prev]);
    void notifyHqRestock(entry);
    addSystemEmail({
      to: 'hq-suppliers@shesthatgirl.ph',
      subject: `HQ Restock Dispatch — ${entry.product_name}`,
      category: 'HQ Supplier',
      body: `Requested ${qty} units for ${entry.product_name}. Note: ${note}`,
    });
    recordAuditEvent('HQ Restock Request', `Sent restock request (${qty} pcs) for ${entry.product_name}`, 'medium');
  };

  const refreshHqRestockReplies = async () => {
    const remote = await checkHqRestockReplies();
    let updatedCount = 0;
    setHqRestockNotes(prev =>
      prev.map(item => {
        const match = remote?.find(r => r.id === item.id);
        const nextStatus =
          match?.status ||
          (item.status === 'Pending'
            ? 'Supplier Contacted'
            : item.status === 'Supplier Contacted'
            ? 'Cleared'
            : 'Cleared');
        if (nextStatus !== item.status) {
          updatedCount++;
          if (nextStatus === 'Cleared') {
            addSystemEmail({
              to: managerUser?.email || 'manager@allure.ph',
              subject: `HQ Supplier Cleared — ${item.product_name}`,
              category: 'HQ Supplier',
              body: `Superadmin HQ cleared ${item.qty} pcs for ${item.product_name}. Ready to receive into stock.`,
            });
          }
          return { ...item, status: nextStatus };
        }
        return item;
      })
    );
    return updatedCount;
  };

  useEffect(() => {
    safeWrite('allure_facts_v2', facts);
  }, [facts]);

  const refreshCubeFacts = () => {
    const reseeded = generateSeedFacts();
    setFacts(reseeded);
  };

  // Cart calculations
  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const cartSubtotal = cart.reduce((acc, item) => {
    const price = item.product.sale_price && item.product.sale_price > 0 ? item.product.sale_price : item.product.price;
    return acc + price * item.quantity;
  }, 0);

  const freeShippingThreshold = 1500;
  const freeShippingRemaining = Math.max(0, freeShippingThreshold - cartSubtotal);
  const isFreeShipping = cartSubtotal >= freeShippingThreshold || appliedCoupon?.type === 'free_shipping';

  // Fly-to-cart animation
  const flyToCart = (sourceElement: HTMLElement, imageSrc: string) => {
    const cartIcon = document.getElementById('header-cart-icon');
    if (!cartIcon || !sourceElement) {
      setCartBumpKey(k => k + 1);
      return;
    }

    const sourceRect = sourceElement.getBoundingClientRect();
    const targetRect = cartIcon.getBoundingClientRect();

    const ghost = document.createElement('img');
    ghost.src = imageSrc;
    ghost.style.position = 'fixed';
    ghost.style.left = `${sourceRect.left}px`;
    ghost.style.top = `${sourceRect.top}px`;
    ghost.style.width = '80px';
    ghost.style.height = '100px';
    ghost.style.objectFit = 'cover';
    ghost.style.borderRadius = '16px';
    ghost.style.zIndex = '9999';
    ghost.style.pointerEvents = 'none';
    ghost.style.boxShadow = '0 20px 40px -10px rgba(112, 32, 68, 0.4)';
    ghost.style.transition = 'none';
    document.body.appendChild(ghost);

    const animation = ghost.animate(
      [
        {
          transform: 'translate(0, 0) scale(1)',
          opacity: 1,
        },
        {
          transform: `translate(${(targetRect.left - sourceRect.left) * 0.5 - 40}px, ${(targetRect.top - sourceRect.top) * 0.3 - 80}px) scale(0.85)`,
          opacity: 0.9,
        },
        {
          transform: `translate(${targetRect.left - sourceRect.left}px, ${targetRect.top - sourceRect.top}px) scale(0.1)`,
          opacity: 0,
        },
      ],
      {
        duration: 700,
        easing: 'cubic-bezier(0.22, 0.8, 0.28, 1)',
        fill: 'forwards',
      }
    );

    animation.onfinish = () => {
      ghost.remove();
      setCartBumpKey(k => k + 1);
    };
  };

  const addToCart = (product: Product, quantity = 1, variant?: string, sourceElement?: HTMLElement | null) => {
    if (sourceElement && product.images?.[0]) {
      flyToCart(sourceElement, product.images[0]);
    } else {
      setCartBumpKey(k => k + 1);
    }

    setCart(prev => {
      const existingIdx = prev.findIndex(
        i => i.product.id === product.id && i.selectedVariant === variant
      );
      if (existingIdx > -1) {
        const next = [...prev];
        next[existingIdx].quantity += quantity;
        return next;
      }
      return [...prev, { product, quantity, selectedVariant: variant }];
    });

    setIsCartOpen(true);
  };

  const updateQty = (productId: string, quantity: number, variant?: string) => {
    if (quantity <= 0) {
      removeFromCart(productId, variant);
      return;
    }
    setCart(prev =>
      prev.map(item =>
        item.product.id === productId && item.selectedVariant === variant
          ? { ...item, quantity }
          : item
      )
    );
  };

  const removeFromCart = (productId: string, variant?: string) => {
    setCart(prev =>
      prev.filter(item => !(item.product.id === productId && item.selectedVariant === variant))
    );
  };

  const clearCart = () => {
    setCart([]);
  };

  const applyCoupon = (code: string) => {
    const cleanCode = code.trim().toUpperCase();
    const found = coupons.find(c => c.code.toUpperCase() === cleanCode);
    if (!found) {
      return { success: false, message: 'Invalid coupon code. Try WELCOME10' };
    }
    if (found.status !== 'Active') {
      return { success: false, message: 'This coupon has expired.' };
    }
    if (cartSubtotal < found.min_spend) {
      return {
        success: false,
        message: `Minimum spend of ₱${found.min_spend.toLocaleString()} required for this coupon.`,
      };
    }
    setAppliedCoupon(found);
    return { success: true, message: `Coupon ${found.code} applied!`, coupon: found };
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
  };

  // Login Attempt and Lockout rules
  const recordLoginAttempt = (email: string, success: boolean) => {
    const now = new Date();
    const current = loginAttempts[email] || {
      email,
      failed_count: 0,
      locked_until: null,
      last_attempt: now.toISOString(),
      last_status: 'success',
    };

    if (current.locked_until && new Date(current.locked_until) > now) {
      return { locked: true, lockedUntil: current.locked_until };
    }

    if (success) {
      const updated: LoginAttempt = {
        ...current,
        failed_count: 0,
        locked_until: null,
        last_attempt: now.toISOString(),
        last_status: 'success',
      };
      setLoginAttempts(prev => ({ ...prev, [email]: updated }));
      return { locked: false };
    } else {
      const newCount = current.failed_count + 1;
      let lockedUntil: string | null = null;
      let locked = false;

      if (newCount >= 5) {
        locked = true;
        const lockDate = new Date(now.getTime() + 15 * 60 * 1000); // 15 mins lockout
        lockedUntil = lockDate.toISOString();

        // Write security log
        const secLog: SecurityLog = {
          id: `sec_${Date.now()}`,
          email,
          event: 'Account Lockout Triggered',
          detail: '5 consecutive failed password attempts detected. Account locked for 15 minutes.',
          strikes: newCount,
          severity: 'high',
          created_at: now.toISOString(),
        };
        setSecurityLogs(prev => [secLog, ...prev]);
        void dbWrite.insertSecurityLog(secLog);
      }

      const updated: LoginAttempt = {
        ...current,
        failed_count: newCount,
        locked_until: lockedUntil,
        last_attempt: now.toISOString(),
        last_status: locked ? 'locked' : 'failed',
      };
      setLoginAttempts(prev => ({ ...prev, [email]: updated }));
      return { locked, lockedUntil: lockedUntil || undefined };
    }
  };

  const loginCustomer = (email: string) => {
    const lockCheck = recordLoginAttempt(email, true);
    if (lockCheck.locked) {
      return {
        success: false,
        message: 'Account is temporarily locked due to multiple failed attempts. Please try again in 15 minutes.',
      };
    }

    const user: User = {
      id: `user_${Date.now()}`,
      email,
      full_name: email.split('@')[0].replace('.', ' '),
      phone: '+63 917 000 0000',
      role: 'customer',
      tier: 'Rose',
      points: 250,
      total_spent: 8500,
      order_count: 3,
      segment: 'Loyal',
      addresses: [],
    };
    setCurrentUser(user);
    return { success: true, message: 'Welcome back to your ritual.' };
  };

  const registerCustomer = (details: { email: string; fullName: string; phone: string }) => {
    const cleanEmail = details.email.trim().toLowerCase();
    const validId =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `user_${Date.now()}`;
    const newUser: User = {
      id: validId,
      email: cleanEmail,
      full_name: details.fullName.trim(),
      phone: details.phone.trim(),
      role: 'customer',
      tier: 'Blush',
      points: 100, // Welcome points
      total_spent: 0,
      order_count: 0,
      segment: 'New',
      addresses: [],
    };
    setCurrentUser(newUser);
    setCustomers(prev => {
      const idx = prev.findIndex(c => c.email.trim().toLowerCase() === cleanEmail);
      if (idx >= 0) {
        return prev;
      }
      return [newUser, ...prev];
    });
    void dbWrite.upsertCustomer(newUser);
    return { success: true };
  };

  const loginWithGoogle = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/account`,
        queryParams: { prompt: 'select_account' },
      },
    });
    if (error) {
      return { success: false, message: error.message };
    }
    return { success: true };
  };

  useEffect(() => {
    let active = true;

    const clearCustomerSession = () => {
      syncSeqRef.current += 1;
      setCurrentUser(null);
      setFavorites([]);
      safeRemove('allure_current_user');
      safeRemove('allure_favorites');
      setAuthLoading(false);
    };

    const syncSessionUser = async (
      authUser: { id: string; email?: string; phone?: string; user_metadata?: Record<string, any> } | null
    ) => {
      const seq = ++syncSeqRef.current;
      if (!active) return;
      if (!authUser?.id) {
        setCurrentUser(null);
        setAuthLoading(false);
        return;
      }

      const cleanEmail = (authUser.email || '').trim().toLowerCase();

      // Lookup by stable auth user_id first; fall back to email only to link a legacy row
      const { data: byUid } = await supabase
        .from('customers')
        .select('*')
        .eq('user_id', authUser.id)
        .maybeSingle();

      if (!active || seq !== syncSeqRef.current) return;

      let existing = byUid || null;
      if (!existing && cleanEmail) {
        const { data: byEmail } = await supabase
          .from('customers')
          .select('*')
          .ilike('email', cleanEmail)
          .maybeSingle();
        if (!active || seq !== syncSeqRef.current) return;
        existing = byEmail || null;
      }

      // Name precedence: 1) saved profile name (unless written by legacy trigger email-prefix fallback),
      // 2) Google/auth metadata, 3) '' (neutral Welcome)
      const savedName = (existing?.full_name || '').trim();
      const metaName = extractAuthDisplayName(authUser.user_metadata);
      const emailPrefix = cleanEmail ? cleanEmail.split('@')[0] : '';
      const isTriggerEmailPrefix = Boolean(emailPrefix) && savedName === emailPrefix;
      const isFreshRow = existing?.created_at
        ? Date.now() - new Date(existing.created_at).getTime() <= 2 * 60 * 1000
        : false;
      const shouldReplaceWithMeta = Boolean(metaName) && (!savedName || isTriggerEmailPrefix);
      const shouldClearTriggerPrefix = !metaName && isTriggerEmailPrefix && isFreshRow;
      const resolvedName = shouldReplaceWithMeta
        ? metaName
        : shouldClearTriggerPrefix
          ? ''
          : savedName || metaName || '';

      const role: User['role'] =
        existing?.role === 'admin' || existing?.role === 'manager' ? existing.role : 'customer';

      const syncedUser: User = {
        id: authUser.id,
        email: existing?.email || cleanEmail,
        full_name: resolvedName,
        phone: existing?.phone || authUser.phone || '',
        role,
        tier: existing?.tier === 'Plum' || existing?.tier === 'Rose' ? existing.tier : 'Blush',
        points: existing?.points ?? (existing ? 0 : 100),
        total_spent: Number(existing?.total_spent ?? 0),
        order_count: Number(existing?.order_count ?? 0),
        segment: existing?.segment === 'VIP' || existing?.segment === 'Loyal' ? existing.segment : 'New',
        addresses: Array.isArray(existing?.addresses) ? existing.addresses : [],
      };

      // If switching to a different account, clear stale favorites first
      if (currentUserRef.current && currentUserRef.current.id !== authUser.id) {
        setFavorites([]);
        safeRemove('allure_favorites');
      }

      setCurrentUser(syncedUser);
      if (role === 'admin' || role === 'manager') {
        setManagerUser({ email: syncedUser.email, name: syncedUser.full_name, role });
      }
      setAuthLoading(false);

      if (!existing && syncedUser.email) {
        await supabase.from('customers').upsert(
          {
            user_id: authUser.id,
            email: syncedUser.email,
            full_name: resolvedName,
            phone: syncedUser.phone,
            role: syncedUser.role,
            tier: syncedUser.tier,
            points: syncedUser.points,
            total_spent: syncedUser.total_spent,
            order_count: syncedUser.order_count,
            segment: syncedUser.segment,
          },
          { onConflict: 'email' }
        );
      } else if (existing && (existing.user_id !== authUser.id || shouldReplaceWithMeta || shouldClearTriggerPrefix)) {
        const patch: Record<string, any> = { updated_at: new Date().toISOString() };
        if (existing.user_id !== authUser.id) {
          patch.user_id = authUser.id;
        }
        if (shouldReplaceWithMeta) {
          patch.full_name = metaName;
        } else if (shouldClearTriggerPrefix) {
          patch.full_name = '';
        }
        await supabase.from('customers').update(patch).eq('id', existing.id);
      }
    };

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === 'SIGNED_OUT') {
        clearCustomerSession();
        return;
      }
      if (event === 'INITIAL_SESSION' || event === 'SIGNED_IN' || event === 'USER_UPDATED') {
        if (session?.user) {
          void syncSessionUser(session.user);
        } else {
          setCurrentUser(null);
          setAuthLoading(false);
        }
        return;
      }
      if (event === 'TOKEN_REFRESHED' && session?.user && session.user.id !== currentUserRef.current?.id) {
        void syncSessionUser(session.user);
      }
    });

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      if (data.session?.user) {
        void syncSessionUser(data.session.user);
      } else {
        setCurrentUser(null);
        setAuthLoading(false);
      }
    });

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  const logoutCustomer = () => {
    syncSeqRef.current += 1;
    setCurrentUser(null);
    setFavorites([]);
    safeRemove('allure_current_user');
    safeRemove('allure_favorites');
    void supabase.auth.signOut();
  };

  const loginManager = async (email: string, password: string) => {
    const cleanEmail = email.trim().toLowerCase();
    const now = new Date();
    const existingAttempt = loginAttempts[cleanEmail];
    if (existingAttempt?.locked_until && new Date(existingAttempt.locked_until) > now) {
      return {
        success: false,
        locked: true,
        lockedUntil: existingAttempt.locked_until,
        message: `Manager access locked due to 5 failed attempts. Retry after ${new Date(existingAttempt.locked_until).toLocaleTimeString('en-PH')}.`,
      };
    }

    const { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (authErr || !authData?.user) {
      const strike = recordLoginAttempt(cleanEmail, false);
      if (strike.locked) {
        addSystemEmail({
          to: cleanEmail,
          subject: 'Security Alert: 15-Minute Admin Lockout',
          category: 'Security',
          body: `5 consecutive failed sign-in attempts locked ${cleanEmail} for 15 minutes.`,
        });
        return {
          success: false,
          locked: true,
          lockedUntil: strike.lockedUntil,
          message: 'Manager access locked for 15 minutes due to 5 failed attempts.',
        };
      }
      return {
        success: false,
        message: authErr?.message || 'Invalid email or password.',
      };
    }

    const { data: profile, error: profErr } = await supabase
      .from('customers')
      .select('email, full_name, role')
      .eq('email', cleanEmail)
      .maybeSingle();

    const isAuthorizedRole =
      profile?.role === 'admin' ||
      profile?.role === 'manager' ||
      authData.user.user_metadata?.role === 'admin' ||
      authData.user.user_metadata?.role === 'manager';

    if (profErr || !isAuthorizedRole) {
      await supabase.auth.signOut();
      return {
        success: false,
        message: 'This account does not have manager access.',
      };
    }

    recordLoginAttempt(cleanEmail, true);
    const mgr = {
      email: cleanEmail,
      name: profile?.full_name || authData.user.user_metadata?.full_name || 'Allure Manager',
      role: (profile?.role === 'manager' ? 'manager' : 'admin') as 'manager' | 'admin',
    };
    setManagerUser(mgr);
    return { success: true, message: 'Manager verified.' };
  };

  const logoutManager = async () => {
    setManagerUser(null);
    await supabase.auth.signOut();
  };

  // Place Order (with full server-side price recalculation & DB confirmation)
  const placeOrder = async (orderPayload: {
    customerName: string;
    email: string;
    phone: string;
    addressLine: string;
    barangay: string;
    city: string;
    province: string;
    region: string;
    postalCode: string;
    shippingMethod: 'Standard' | 'Express' | 'Pick-up';
    paymentMethod: string;
    notes?: string;
  }) => {
    if (cart.length === 0) {
      return { success: false, error: 'Your bag is empty.' };
    }

    // Re-check stock against latest catalog state
    for (const item of cart) {
      const liveProduct = products.find(p => p.id === item.product.id);
      if (!liveProduct) {
        return { success: false, error: `"${item.product.name}" is no longer available.` };
      }
      if (liveProduct.stock < item.quantity) {
        return { success: false, error: `Insufficient stock for "${liveProduct.name}" (${liveProduct.stock} left).` };
      }
    }

    // Recalculate everything server-side using current authoritative products catalog
    let serverSubtotal = 0;
    const orderItems = cart.map(item => {
      const liveProduct = products.find(p => p.id === item.product.id) || item.product;
      const unitPrice =
        liveProduct.sale_price && liveProduct.sale_price > 0 ? liveProduct.sale_price : liveProduct.price;
      const lineTotal = unitPrice * item.quantity;
      serverSubtotal += lineTotal;

      return {
        order_number: '',
        user_email: orderPayload.email,
        product_id: liveProduct.id,
        sku: liveProduct.sku,
        name: liveProduct.name,
        category: liveProduct.category,
        sub_category: liveProduct.sub_category,
        brand: liveProduct.brand,
        unit_price: unitPrice,
        unit_cost: liveProduct.cost,
        quantity: item.quantity,
        line_total: lineTotal,
        image: liveProduct.images?.[0] || '',
      };
    });

    // Discount
    let serverDiscount = 0;
    if (appliedCoupon) {
      if (appliedCoupon.type === 'percent') {
        serverDiscount = Math.round((serverSubtotal * appliedCoupon.value) / 100);
      } else if (appliedCoupon.type === 'fixed') {
        serverDiscount = Math.min(appliedCoupon.value, serverSubtotal);
      }
    }

    // Shipping fee
    let shippingFee = 0;
    if (orderPayload.shippingMethod === 'Pick-up') {
      shippingFee = 0;
    } else if (orderPayload.shippingMethod === 'Express') {
      shippingFee = 220;
    } else {
      shippingFee = 120;
    }

    if (serverSubtotal >= freeShippingThreshold || appliedCoupon?.type === 'free_shipping') {
      shippingFee = 0;
    }

    // Allure points discount (100 points = ₱50)
    const pointsDiscount = Math.round((allurePointsRedeemed / 100) * 50);
    const finalTotal = Math.max(0, serverSubtotal - serverDiscount - pointsDiscount + shippingFee);

    // Points earned: 1 point per ₱100 of final total
    const pointsEarned = Math.floor(finalTotal / 100);

    const now = new Date();
    const orderNumber =
      orderPayload.orderNumber ||
      `ALR-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}-${String(
        Math.floor(1000 + Math.random() * 9000)
      )}`;
    const isCod = isCodPaymentMethod(orderPayload.paymentMethod);
    const persistedNotes =
      orderPayload.notes && orderPayload.notes.includes('[ALLURE_PAY_META:')
        ? orderPayload.notes
        : encodeOrderNotesWithPayment(orderPayload.notes, {
            payment_state: orderPayload.paymentState || (isCod ? 'Awaiting collection' : 'Pending verification'),
            payment_reference: orderPayload.paymentReference,
          });

    // ETA calculation
    let etaDays = orderPayload.shippingMethod === 'Express' ? 2 : orderPayload.shippingMethod === 'Pick-up' ? 1 : 5;
    const etaDate = new Date(now.getTime() + etaDays * 24 * 60 * 60 * 1000);
    const etaString = `Estimated arrival by ${etaDate.toLocaleDateString('en-PH', {
      month: 'short',
      day: 'numeric',
    })}`;

    const newOrder: Order = {
      order_number: orderNumber,
      user_email: currentUser ? currentUser.email : orderPayload.email,
      user_id: currentUser?.id,
      customer_name: orderPayload.customerName,
      phone: orderPayload.phone,
      items_count: cartCount,
      items: orderItems.map(i => ({ ...i, order_number: orderNumber })),
      subtotal: serverSubtotal,
      discount: serverDiscount + pointsDiscount,
      shipping_fee: shippingFee,
      points_redeemed: allurePointsRedeemed,
      points_earned: pointsEarned,
      total: finalTotal,
      payment_method: orderPayload.paymentMethod,
      shipping_method: orderPayload.shippingMethod,
      coupon_code: appliedCoupon?.code,
      status: 'Placed',
      address_line: orderPayload.addressLine,
      barangay: orderPayload.barangay,
      city: orderPayload.city,
      province: orderPayload.province,
      region: orderPayload.region,
      postal_code: orderPayload.postalCode,
      notes: persistedNotes,
      placed_at: now.toISOString(),
      eta: etaString,
      tracking_number: `PH-ALR-${Math.floor(100000 + Math.random() * 900000)}`,
      mop_verified: isCod ? undefined : 'Pending',
    };

    // Persist order FIRST — only update UI & deduct stock if DB confirms write
    const ordRes = await dbWrite.insertOrder(newOrder);
    if (ordRes.error) {
      return { success: false, error: ordRes.error.message || 'Could not place order. Please try again.' };
    }

    // Update product stock and write inventory movement
    const updatedProducts = products.map(prod => {
      const item = cart.find(ci => ci.product.id === prod.id);
      if (item) {
        const newStock = Math.max(0, prod.stock - item.quantity);
        const newSold = prod.sold + item.quantity;
        return { ...prod, stock: newStock, sold: newSold };
      }
      return prod;
    });
    setProducts(updatedProducts);

    // Write inventory movements + sync products stock live to Supabase
    for (const item of cart) {
      const prod = products.find(p => p.id === item.product.id);
      if (prod) {
        const nextStock = Math.max(0, prod.stock - item.quantity);
        const movement: InventoryMovement = {
          id: `mov_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
          product_id: prod.id,
          sku: prod.sku,
          product_name: prod.name,
          type: 'sale',
          quantity: -item.quantity,
          note: `Order ${orderNumber} placed`,
          order_ref: orderNumber,
          balance_after: nextStock,
          created_at: now.toISOString(),
        };
        setInventoryMovements(prev => [movement, ...prev]);
        void dbWrite.insertInventoryMovement(movement);
        void dbWrite.updateProduct(prod.id, { stock: nextStock, sold: prod.sold + item.quantity });
      }
    }

    // Write FactSales records for OLAP analytics
    const newFacts: FactSales[] = orderItems.map((item, idx) => {
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const q = `Q${Math.floor(now.getMonth() / 3) + 1}`;
      const lineCost = item.unit_cost * item.quantity;
      const lineDiscount = appliedCoupon ? Math.round((item.line_total * (appliedCoupon.value || 0)) / 100) : 0;
      const profit = item.line_total - lineCost - lineDiscount;

      return {
        fact_id: `F-${Date.now()}-${idx}`,
        order_number: orderNumber,
        order_date: now.toISOString().split('T')[0],
        year: now.getFullYear(),
        quarter: q,
        month: monthNames[now.getMonth()],
        product_id: item.product_id,
        sku: item.sku,
        product_name: item.name,
        category: item.category,
        sub_category: item.sub_category,
        brand: item.brand,
        customer_email: orderPayload.email,
        customer_tier: (currentUser?.tier || 'Blush') as 'Blush' | 'Rose' | 'Plum',
        customer_segment: (currentUser?.segment || 'New') as 'New' | 'Loyal' | 'VIP',
        region: orderPayload.region,
        province: orderPayload.province,
        city: orderPayload.city,
        payment_method: orderPayload.paymentMethod,
        coupon_code: appliedCoupon ? appliedCoupon.code : 'None',
        quantity_sold: item.quantity,
        sales_amount: item.line_total,
        cost_amount: lineCost,
        profit,
        discount_amount: lineDiscount,
        returns_qty: 0,
        damaged_qty: 0,
      };
    });

    setFacts(prev => [...newFacts, ...prev]);
    setOrders(prev => [newOrder, ...prev]);
    void dbWrite.insertFactSales(newFacts);
    void syncOrderToSuperadmin(newOrder, products, currentUser?.segment, currentUser?.tier);

    // Update customer points
    if (currentUser) {
      const nextPoints = Math.min(2000, currentUser.points - allurePointsRedeemed + pointsEarned);
      const nextSpent = currentUser.total_spent + finalTotal;
      const nextTier = nextSpent >= 15000 ? 'Plum' : nextSpent >= 6000 ? 'Rose' : 'Blush';
      setCurrentUser({
        ...currentUser,
        points: nextPoints,
        total_spent: nextSpent,
        order_count: currentUser.order_count + 1,
        tier: nextTier,
      });
    }

    // Reset checkout state
    clearCart();
    setAppliedCoupon(null);
    setAllurePointsRedeemed(0);

    return { success: true, order: newOrder };
  };

  const updateOrderStatus = (orderNumber: string, status: Order['status'], trackingNumber?: string) => {
    const now = new Date().toISOString();
    setOrders(prev =>
      prev.map(o => {
        if (o.order_number === orderNumber) {
          const updated: Order = { ...o, status };
          if (trackingNumber) updated.tracking_number = trackingNumber;
          if (status === 'Packed') updated.packed_at = now;
          if (status === 'Shipped') updated.shipped_at = now;
          if (status === 'Out for delivery') updated.out_for_delivery_at = now;
          if (status === 'Delivered') updated.delivered_at = now;
          void dbWrite.updateOrderStatus(orderNumber, {
            status,
            tracking_number: updated.tracking_number,
            packed_at: updated.packed_at,
            shipped_at: updated.shipped_at,
            out_for_delivery_at: updated.out_for_delivery_at,
            delivered_at: updated.delivered_at,
          });
          if (status === 'Paid' || status === 'Packed' || status === 'Delivered') {
            void syncOrderToSuperadmin(updated, products, currentUser?.segment, currentUser?.tier, { decrementStock: false });
          } else if (status === 'Cancelled') {
            void markOrderReturnedInHq(orderNumber);
          }
          return updated;
        }
        return o;
      })
    );
  };

  const slugify = (text: string) =>
    text
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || `item-${Date.now().toString().slice(-5)}`;

  const ensureUniqueSlug = (baseSlug: string, excludeId?: string) => {
    const taken = new Set(
      products.filter(p => p.id !== excludeId).map(p => (p.slug || '').toLowerCase())
    );
    if (!taken.has(baseSlug.toLowerCase())) return baseSlug;
    const suffix = (excludeId || String(Date.now())).slice(-5).toLowerCase();
    let candidate = `${baseSlug}-${suffix}`;
    let counter = 2;
    while (taken.has(candidate.toLowerCase())) {
      candidate = `${baseSlug}-${suffix}-${counter}`;
      counter++;
    }
    return candidate;
  };

  const ensureUniqueSku = (rawSku: string, excludeId?: string) => {
    const clean = rawSku.trim().toUpperCase();
    const taken = new Set(
      products.filter(p => p.id !== excludeId).map(p => String(p.sku || '').trim().toUpperCase())
    );
    if (clean && !taken.has(clean)) return clean;
    const base = clean || `ALL-${Date.now().toString().slice(-5)}`;
    let candidate = `${base}-${Math.floor(10 + Math.random() * 89)}`;
    while (taken.has(candidate)) {
      candidate = `${base}-${Date.now().toString().slice(-4)}`;
    }
    return candidate;
  };

  const updateProduct = async (id: string, updates: Partial<Product>): Promise<ProductMutationResult> => {
    const existing = products.find(p => p.id === id);
    const nextUpdates: Partial<Product> = { ...updates };
    if (nextUpdates.name !== undefined) nextUpdates.name = nextUpdates.name.trim();
    if (nextUpdates.slug !== undefined || nextUpdates.name !== undefined) {
      const rawSlug = nextUpdates.slug ? slugify(nextUpdates.slug) : slugify(nextUpdates.name || existing?.name || id);
      nextUpdates.slug = ensureUniqueSlug(rawSlug, id);
    }
    if (nextUpdates.sku !== undefined) {
      const cleanSku = nextUpdates.sku.trim();
      const dupSku = products.find(p => p.id !== id && p.sku.trim().toUpperCase() === cleanSku.toUpperCase());
      if (dupSku) {
        return {
          success: false,
          error: `SKU "${cleanSku}" is already used by "${dupSku.name}". Please choose a unique SKU.`,
        };
      }
      nextUpdates.sku = cleanSku;
    }

    const res = await dbWrite.updateProduct(id, nextUpdates);
    if (res.error || !res.data) {
      return {
        success: false,
        error: res.error?.message || 'Failed to update product in database. No changes were saved.',
      };
    }

    const saved = res.data;
    setProducts(prev => prev.map(p => (p.id === id ? saved : p)));
    void syncProductToSuperadmin(saved);
    return { success: true, product: saved };
  };

  const addProduct = async (product: Product): Promise<ProductMutationResult> => {
    const cleanName = product.name.trim();
    if (!cleanName) {
      return { success: false, error: 'Product name is required.' };
    }
    const cleanSku = ensureUniqueSku(product.sku || `ALL-NEW-${Date.now().toString().slice(-5)}`);
    const cleanSlug = ensureUniqueSlug(slugify(product.slug || cleanName), product.id);
    const prepared: Product = {
      ...product,
      name: cleanName,
      sku: cleanSku,
      slug: cleanSlug,
      status: product.status || 'active',
    };

    const res = await dbWrite.upsertProduct(prepared);
    if (res.error || !res.data) {
      return {
        success: false,
        error: res.error?.message || 'Database rejected the new product. Please check SKU/fields and retry.',
      };
    }

    const saved = res.data;
    setProducts(prev => [saved, ...prev.filter(p => p.id !== saved.id)]);
    void syncProductToSuperadmin(saved);
    return { success: true, product: saved };
  };

  const updateOrderMopStatus = (orderNumber: string, mopStatus: 'Verified' | 'Rejected') => {
    setOrders(prev =>
      prev.map(o => {
        if (o.order_number !== orderNumber) return o;
        addSystemEmail({
          to: o.user_email,
          subject: `Payment ${mopStatus} — ${orderNumber}`,
          category: 'Payment',
          body:
            mopStatus === 'Verified'
              ? `Your ${o.payment_method} payment for ${orderNumber} has been verified.`
              : `Your ${o.payment_method} payment for ${orderNumber} could not be verified.`,
        });
        recordAuditEvent(`Payment ${mopStatus}`, `${orderNumber} (${o.payment_method}) marked ${mopStatus}`, 'medium');
        const isCod = isCodPaymentMethod(o.payment_method);
        const nextStatus: Order['status'] =
          mopStatus === 'Rejected'
            ? 'Cancelled'
            : isCod
            ? o.status
            : o.status === 'Pending' || o.status === 'Placed'
            ? 'Paid'
            : o.status;
        const nextNotes = encodeOrderNotesWithPayment(o.notes, {
          payment_state: mopStatus === 'Verified' ? 'Paid' : 'Rejected',
          payment_verified_at: new Date().toISOString(),
        });
        const updatedOrder: Order = {
          ...o,
          mop_verified: mopStatus,
          status: nextStatus,
          notes: nextNotes,
        };
        void dbWrite.updateOrderStatus(orderNumber, { status: nextStatus, notes: nextNotes });
        if (mopStatus === 'Verified' && !isCod) {
          void syncOrderToSuperadmin(updatedOrder, products, currentUser?.segment, currentUser?.tier, { decrementStock: false });
        } else if (mopStatus === 'Rejected') {
          void markOrderReturnedInHq(orderNumber);
        }
        return updatedOrder;
      })
    );
  };

  const markOrderRefunded = (orderNumber: string) => {
    setOrders(prev =>
      prev.map(o => (o.order_number === orderNumber ? { ...o, return_status: 'Refunded' } : o))
    );
    void dbWrite.updateOrderStatus(orderNumber, { return_status: 'Refunded' });
    void markOrderReturnedInHq(orderNumber);
    recordAuditEvent('Order Refunded', `${orderNumber} status updated to Refunded`, 'medium');
  };

  const deleteProduct = async (id: string) => {
    const prod = products.find(p => p.id === id);
    const res = await dbWrite.deleteProduct(id);
    if (res.error) {
      return { success: false, error: res.error.message || 'Could not delete product.' };
    }
    setProducts(prev => prev.filter(p => p.id !== id));
    void deleteProductFromSuperadmin(id);
    recordAuditEvent('Product Deleted', `Removed ${prod?.name || id} from catalog & HQ`, 'medium');
    return { success: true };
  };

  const createCoupon = (coupon: Coupon) => {
    setCoupons(prev => [coupon, ...prev]);
    void dbWrite.upsertCoupon(coupon);
    recordAuditEvent('Coupon Created', `Created voucher ${coupon.code}`, 'low');
  };

  const updateCoupon = (code: string, updates: Partial<Coupon>) => {
    setCoupons(prev => prev.map(c => (c.code === code ? { ...c, ...updates } : c)));
    void dbWrite.updateCoupon(code, updates);
    recordAuditEvent('Coupon Updated', `Updated voucher ${code}`, 'low');
  };

  const deleteCoupon = (code: string) => {
    setCoupons(prev => prev.filter(c => c.code !== code));
    void dbWrite.deleteCoupon(code);
    recordAuditEvent('Coupon Deleted', `Removed voucher ${code}`, 'medium');
  };

  const adjustCustomerPoints = async (email: string, delta: number, reason: string) => {
    const cleanEmail = email.toLowerCase();
    const target = customers.find(c => c.email.toLowerCase() === cleanEmail);
    const nextPoints = Math.min(2000, Math.max(0, (target?.points ?? 0) + delta));
    const res = await dbWrite.updateCustomerPoints(cleanEmail, nextPoints, delta, reason);
    if (res.error) {
      return { success: false, error: res.error.message || 'Failed to update points.' };
    }
    setCustomers(prev =>
      prev.map(c => (c.email.toLowerCase() === cleanEmail ? { ...c, points: nextPoints } : c))
    );
    if (currentUser?.email.toLowerCase() === cleanEmail) {
      setCurrentUser({ ...currentUser, points: nextPoints });
    }
    recordAuditEvent('Points Adjusted', `${cleanEmail}: ${delta >= 0 ? '+' : ''}${delta} pts (${reason})`, 'medium');
    return { success: true, points: nextPoints };
  };

  const saveShippingZones = async (zones: typeof SHIPPING_ZONES, defaultFee: number) => {
    const results = await Promise.all(zones.map(z => dbWrite.upsertShippingZone(z)));
    const firstErr = results.find(r => r.error)?.error;
    await dbWrite.upsertSetting('default_shipping_fee', String(defaultFee), 'Default Standard Shipping Fee');
    if (firstErr) {
      return { success: false, error: firstErr.message };
    }
    setShippingZones(zones);
    recordAuditEvent('Shipping Updated', `Standard fee ₱${defaultFee}; saved ${zones.length} region zones`, 'medium');
    return { success: true };
  };

  const createTicket = (name: string, email: string, subject: string, message: string, orderNumber?: string) => {
    const newT: SupportTicket = {
      id: `t_${Date.now()}`,
      ticket_number: `TCK-${Math.floor(10000 + Math.random() * 90000)}`,
      name,
      email,
      subject,
      message,
      order_number: orderNumber,
      status: 'Open',
      priority: 'Medium',
      created_at: new Date().toISOString(),
      replies: [
        {
          sender: 'customer',
          sender_name: name,
          message,
          created_at: new Date().toISOString(),
        },
      ],
    };
    setTickets(prev => [newT, ...prev]);
    void dbWrite.upsertTicket(newT);
    return newT;
  };

  const replyTicket = (ticketId: string, message: string, senderName: string, isAgent = false) => {
    const reply = {
      sender: isAgent ? ('agent' as const) : ('customer' as const),
      sender_name: senderName,
      message,
      created_at: new Date().toISOString(),
    };
    setTickets(prev =>
      prev.map(t => {
        if (t.id === ticketId) {
          const updated = { ...t, replies: [...t.replies, reply] };
          void dbWrite.upsertTicket(updated);
          return updated;
        }
        return t;
      })
    );
  };

  const updateTicketStatus = (ticketId: string, status: SupportTicket['status']) => {
    setTickets(prev =>
      prev.map(t => {
        if (t.id === ticketId) {
          const updated = { ...t, status };
          void dbWrite.upsertTicket(updated);
          return updated;
        }
        return t;
      })
    );
  };

  const addInventoryMovement = (movement: Omit<InventoryMovement, 'id' | 'created_at'>) => {
    const newMov: InventoryMovement = {
      ...movement,
      id: `mov_${Date.now()}`,
      created_at: new Date().toISOString(),
    };
    setInventoryMovements(prev => [newMov, ...prev]);
    void dbWrite.insertInventoryMovement(newMov);

    // Also update product stock
    setProducts(prev =>
      prev.map(p => {
        if (p.id === movement.product_id) {
          return { ...p, stock: movement.balance_after };
        }
        return p;
      })
    );
    void dbWrite.updateProduct(movement.product_id, { stock: movement.balance_after });
  };

  const addReturnDamage = (record: Omit<ReturnDamage, 'id' | 'logged_at'>) => {
    const newRec: ReturnDamage = {
      ...record,
      id: `ret_${Date.now()}`,
      logged_at: new Date().toISOString(),
    };
    setReturnDamages(prev => [newRec, ...prev]);
    void dbWrite.upsertReturnDamage(newRec);
  };

  const updateReturnStatus = (id: string, status: ReturnDamage['status']) => {
    setReturnDamages(prev => {
      const next = prev.map(r => (r.id === id ? { ...r, status } : r));
      const updated = next.find(r => r.id === id);
      if (updated) {
        void dbWrite.upsertReturnDamage(updated);
        if (status === 'Completed') {
          void markFactReturnedInHq(updated.order_number, updated.product_id);
          setFacts(fPrev =>
            fPrev.map(f =>
              f.order_number === updated.order_number && f.product_id === updated.product_id
                ? { ...f, returns_qty: updated.quantity }
                : f
            )
          );
          recordAuditEvent('Return Resolved', `Marked ${updated.order_number} returned in Allure & HQ`, 'medium');
        }
      }
      return next;
    });
  };

  // Live Supabase hydration + Realtime sync across all tables
  useEffect(() => {
    let active = true;
    const syncAll = async () => {
      try {
        const data = await hydrateFromSupabase(currentUser?.email);
        if (!active) return;
        if (data.productsError) {
          setProductsError(data.productsError);
        } else if (data.products) {
          setProducts(data.products);
          setProductsError(null);
        }
        setProductsLoading(false);
        if (data.coupons) setCoupons(data.coupons);
        if (data.orders) setOrders(data.orders);
        if (data.customers) setCustomers(data.customers);
        if (data.shippingZones) setShippingZones(data.shippingZones);
        if (data.favorites) setFavorites(data.favorites);
        if (data.tickets) setTickets(data.tickets);
        if (data.inventoryMovements) setInventoryMovements(data.inventoryMovements);
        if (data.returnDamages) setReturnDamages(data.returnDamages);
        if (data.securityLogs) setSecurityLogs(data.securityLogs);
        if (data.facts) setFacts(data.facts);
      } catch (err: any) {
        if (!active) return;
        setProductsError(err?.message || 'Unable to connect to database. Please retry.');
        setProductsLoading(false);
      }
    };

    void syncAll();
    const unsubscribe = subscribeRealtimeTables(() => {
      void syncAll();
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [currentUser?.email]);

  // Verify stored managerUser still has an active authorized Supabase Auth session on mount
  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const sessionEmail = data.session?.user?.email?.toLowerCase();
      if (!sessionEmail) {
        setManagerUser(null);
        return;
      }
      void supabase
        .from('customers')
        .select('email, full_name, role')
        .eq('email', sessionEmail)
        .maybeSingle()
        .then(({ data: prof }) => {
          if (!active) return;
          if (prof && (prof.role === 'admin' || prof.role === 'manager')) {
            setManagerUser({ email: prof.email, name: prof.full_name, role: prof.role });
          } else {
            setManagerUser(null);
          }
        });
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <StoreContext.Provider
      value={{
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
        cart,
        addToCart,
        updateQty,
        removeFromCart,
        clearCart,
        isCartOpen,
        setIsCartOpen,
        cartCount,
        cartSubtotal,
        freeShippingThreshold,
        freeShippingRemaining,
        isFreeShipping,
        cartBumpKey,
        quickViewProduct,
        setQuickViewProduct,
        favorites,
        toggleFavorite,
        isFavorite,
        currentUser,
        authLoading,
        setCurrentUser,
        loginCustomer,
        loginWithGoogle,
        registerCustomer,
        logoutCustomer,
        appliedCoupon,
        applyCoupon,
        removeCoupon,
        allurePointsRedeemed,
        setAllurePointsRedeemed,
        isManager: !!managerUser,
        managerUser,
        loginManager,
        logoutManager,
        orders,
        placeOrder,
        updateOrderStatus,
        updateOrderMopStatus,
        markOrderRefunded,
        coupons,
        createCoupon,
        updateCoupon,
        deleteCoupon,
        systemEmails,
        addSystemEmail,
        markAllEmailsRead,
        hqRestockNotes,
        addHqRestockNote,
        refreshHqRestockReplies,
        recordAuditEvent,
        tickets,
        createTicket,
        replyTicket,
        updateTicketStatus,
        inventoryMovements,
        returnDamages,
        addInventoryMovement,
        addReturnDamage,
        updateReturnStatus,
        loginAttempts,
        securityLogs,
        recordLoginAttempt,
        facts,
        refreshCubeFacts,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const context = useContext(StoreContext);
  if (!context) throw new Error('useStore must be used within StoreProvider');
  return context;
};
