import { supabase } from './supabase';
import {
  Product,
  Coupon,
  Order,
  User,
  SupportTicket,
  InventoryMovement,
  ReturnDamage,
  LoginAttempt,
  SecurityLog,
  FactSales,
  ShippingZone,
} from '../types';

export interface HydratedStoreData {
  products?: Product[];
  productsError?: string | null;
  coupons?: Coupon[];
  orders?: Order[];
  customers?: User[];
  favorites?: string[];
  tickets?: SupportTicket[];
  inventoryMovements?: InventoryMovement[];
  returnDamages?: ReturnDamage[];
  loginAttempts?: Record<string, LoginAttempt>;
  securityLogs?: SecurityLog[];
  facts?: FactSales[];
  shippingZones?: ShippingZone[];
}

function capStatus(s?: string): 'Active' | 'Expired' | 'Disabled' | 'Paused' {
  const low = (s || 'active').toLowerCase();
  if (low === 'expired') return 'Expired';
  if (low === 'paused') return 'Paused';
  if (low === 'inactive' || low === 'disabled') return 'Disabled';
  return 'Active';
}

function dbCouponStatus(s?: string): 'active' | 'inactive' | 'expired' {
  const low = (s || 'active').toLowerCase();
  if (low === 'expired') return 'expired';
  if (low === 'disabled' || low === 'inactive' || low === 'paused') return 'inactive';
  return 'active';
}

export function mapDbToProduct(p: any): Product {
  return {
    ...p,
    price: Number(p.price || 0),
    sale_price: p.sale_price ? Number(p.sale_price) : 0,
    cost: Number(p.cost || 0),
    stock: Number(p.stock ?? 0),
    reserved: Number(p.reserved ?? 0),
    sold: Number(p.sold ?? 0),
    damaged: Number(p.damaged ?? 0),
    returned: Number(p.returned ?? 0),
    reorder_level: Number(p.reorder_level ?? 10),
    rating: Number(p.rating ?? 0),
    review_count: Number(p.review_count ?? 0),
    images: Array.isArray(p.images) ? p.images.filter((x: unknown) => typeof x === 'string' && x.length > 0) : [],
    variants: Array.isArray(p.variants) ? p.variants : [],
    skin_types: Array.isArray(p.skin_types) ? p.skin_types : [],
    concerns: Array.isArray(p.concerns) ? p.concerns : [],
    status: p.status === 'archived' || p.status === 'draft' ? p.status : 'active',
  } as Product;
}

const PRODUCT_UPDATABLE_COLUMNS = new Set([
  'name',
  'slug',
  'brand',
  'category',
  'sub_category',
  'sku',
  'description',
  'ingredients',
  'how_to_use',
  'price',
  'sale_price',
  'cost',
  'stock',
  'reserved',
  'sold',
  'damaged',
  'returned',
  'reorder_level',
  'skin_types',
  'concerns',
  'variants',
  'rating',
  'review_count',
  'images',
  'is_new',
  'is_best_seller',
  'status',
]);

function mapProductToDb(p: Product) {
  return {
    id: String(p.id),
    name: String(p.name || '').trim(),
    slug: String(p.slug || '').trim(),
    brand: p.brand || 'Allure',
    category: p.category,
    sub_category: p.sub_category || '',
    sku: String(p.sku || '').trim(),
    description: p.description || '',
    ingredients: p.ingredients || '',
    how_to_use: p.how_to_use || '',
    price: Number(p.price || 0),
    sale_price: p.sale_price && Number(p.sale_price) > 0 ? Number(p.sale_price) : null,
    cost: Number(p.cost || 0),
    stock: Number(p.stock ?? 0),
    reserved: Number(p.reserved ?? 0),
    sold: Number(p.sold ?? 0),
    damaged: Number(p.damaged ?? 0),
    returned: Number(p.returned ?? 0),
    reorder_level: Number(p.reorder_level ?? 10),
    skin_types: Array.isArray(p.skin_types) ? p.skin_types : [],
    concerns: Array.isArray(p.concerns) ? p.concerns : [],
    variants: Array.isArray(p.variants) ? p.variants : [],
    rating: Number(p.rating ?? 0),
    review_count: Number(p.review_count ?? 0),
    images: Array.isArray(p.images) ? p.images.filter(x => typeof x === 'string' && x.length > 0) : [],
    is_new: Boolean(p.is_new),
    is_best_seller: Boolean(p.is_best_seller),
    status: p.status || 'active',
    updated_at: new Date().toISOString(),
  };
}

function sanitizeProductUpdates(updates: Partial<Product>) {
  const clean: Record<string, any> = {};
  for (const [key, value] of Object.entries(updates)) {
    if (!PRODUCT_UPDATABLE_COLUMNS.has(key) || value === undefined) continue;
    if (key === 'sale_price') {
      clean[key] = value && Number(value) > 0 ? Number(value) : null;
    } else if (key === 'price' || key === 'cost' || key === 'stock' || key === 'reserved' || key === 'sold' || key === 'damaged' || key === 'returned' || key === 'reorder_level' || key === 'rating' || key === 'review_count') {
      clean[key] = Number(value ?? 0);
    } else if (key === 'name' || key === 'slug' || key === 'sku') {
      clean[key] = String(value).trim();
    } else if (key === 'images') {
      clean[key] = Array.isArray(value) ? value.filter(x => typeof x === 'string' && x.length > 0) : [];
    } else {
      clean[key] = value;
    }
  }
  clean.updated_at = new Date().toISOString();
  return clean;
}

const DB_ALLOWED_ORDER_STATUSES = new Set([
  'Placed',
  'Packed',
  'Shipped',
  'Out for delivery',
  'Delivered',
  'Cancelled',
]);

function normalizeDbOrderStatus(status?: string): string {
  if (!status) return 'Placed';
  if (DB_ALLOWED_ORDER_STATUSES.has(status)) return status;
  if (status === 'Pending' || status === 'Paid') return 'Placed';
  return 'Placed';
}

function mapOrderToDb(o: Order) {
  return {
    order_number: o.order_number,
    user_id: o.user_id && /^[0-9a-f-]{36}$/i.test(o.user_id) ? o.user_id : null,
    user_email: o.user_email,
    customer_name: o.customer_name,
    phone: o.phone,
    items_count: Number(o.items_count || o.items?.length || 0),
    items: o.items || [],
    subtotal: Number(o.subtotal || 0),
    discount: Number(o.discount || 0),
    shipping_fee: Number(o.shipping_fee || 0),
    points_redeemed: Number(o.points_redeemed || 0),
    points_earned: Number(o.points_earned || 0),
    total: Number(o.total || 0),
    payment_method: o.payment_method,
    shipping_method: o.shipping_method,
    coupon_code: o.coupon_code || null,
    status: normalizeDbOrderStatus(o.status),
    address_line: o.address_line,
    barangay: o.barangay || '',
    city: o.city,
    province: o.province,
    region: o.region,
    postal_code: o.postal_code || '',
    notes: o.notes || '',
    tracking_number: o.tracking_number || null,
    placed_at: o.placed_at || new Date().toISOString(),
    packed_at: o.packed_at || null,
    shipped_at: o.shipped_at || null,
    out_for_delivery_at: o.out_for_delivery_at || null,
    delivered_at: o.delivered_at || null,
    eta: o.eta || '',
    return_status: o.return_status || null,
  };
}

function mapCouponToDb(c: Coupon) {
  return {
    code: c.code.toUpperCase(),
    type: c.type,
    value: Number(c.value || 0),
    min_spend: Number(c.min_spend || 0),
    usage_limit: Number(c.usage_limit || 100),
    per_customer_limit: Number(c.per_customer_limit || 1),
    start_date: c.start_date || '2026-01-01',
    expiry_date: c.expiry_date || '2027-12-31',
    categories: c.categories || [],
    status: dbCouponStatus(c.status),
    used_count: Number(c.used_count || 0),
    description: c.description || '',
  };
}

function mapFactToDb(f: FactSales) {
  return {
    id: f.fact_id,
    order_number: f.order_number,
    year: Number(f.year),
    quarter: f.quarter,
    month: f.month,
    category: f.category,
    sub_category: f.sub_category || '',
    product_name: f.product_name,
    brand: f.brand,
    region: f.region,
    province: f.province,
    city: f.city,
    customer_tier: f.customer_tier,
    customer_segment: f.customer_segment,
    customer_name: f.customer_email,
    payment_method: f.payment_method,
    coupon_used: f.coupon_code || 'None',
    quantity_sold: Number(f.quantity_sold || 1),
    sales_amount: Number(f.sales_amount || 0),
    discount_amount: Number(f.discount_amount || 0),
    profit: Number(f.profit || 0),
    returns_qty: Number(f.returns_qty || 0),
    damaged_qty: Number(f.damaged_qty || 0),
  };
}

export async function hydrateProductsOnly(): Promise<{ products?: Product[]; error?: string | null }> {
  const prodRes = await supabase
    .from('products')
    .select('*')
    .order('created_at', { ascending: false });

  if (prodRes.error) {
    return { error: prodRes.error.message || 'Failed to load products from database.' };
  }
  return {
    products: (prodRes.data || []).map(mapDbToProduct),
    error: null,
  };
}

export async function hydrateFromSupabase(userEmail?: string): Promise<HydratedStoreData> {
  const result: HydratedStoreData = { productsError: null };

  const [
    prodRes,
    coupRes,
    ordRes,
    custRes,
    tktRes,
    invRes,
    retRes,
    secRes,
    factRes,
    zoneRes,
    favRes,
  ] = await Promise.all([
    supabase.from('products').select('*').order('created_at', { ascending: false }),
    supabase.from('coupons').select('*'),
    supabase.from('orders').select('*').order('placed_at', { ascending: false }),
    supabase.from('customers').select('*').order('created_at', { ascending: false }),
    supabase.from('tickets').select('*').order('created_at', { ascending: false }),
    supabase.from('inventory_movements').select('*').order('created_at', { ascending: false }),
    supabase.from('return_damages').select('*').order('logged_at', { ascending: false }),
    supabase.from('security_logs').select('*').order('created_at', { ascending: false }),
    supabase.from('fact_sales').select('*').limit(1500),
    supabase.from('shipping_zones').select('*'),
    userEmail
      ? supabase.from('favorites').select('product_id').eq('user_email', userEmail)
      : Promise.resolve({ data: null, error: null }),
  ]);

  if (prodRes.error) {
    console.error('[Supabase hydrate products]', prodRes.error.message);
    result.productsError = prodRes.error.message || 'Unable to load catalog from database.';
  } else {
    result.products = (prodRes.data || []).map(mapDbToProduct);
    result.productsError = null;
  }

  if (!coupRes.error && Array.isArray(coupRes.data)) {
    result.coupons = coupRes.data.map((c: any) => ({
      ...c,
      value: Number(c.value),
      min_spend: Number(c.min_spend),
      status: capStatus(c.status),
    })) as Coupon[];
  }
  if (!ordRes.error && Array.isArray(ordRes.data)) {
    result.orders = ordRes.data.map((o: any) => ({
      ...o,
      items: Array.isArray(o.items) ? o.items : [],
    })) as Order[];
  }
  if (!custRes.error && Array.isArray(custRes.data)) {
    result.customers = custRes.data.map((c: any) => ({
      id: c.user_id || c.id,
      email: c.email,
      full_name: c.full_name || c.email,
      phone: c.phone || '',
      role: c.role === 'admin' || c.role === 'manager' ? c.role : 'customer',
      tier: c.tier === 'Plum' || c.tier === 'Rose' ? c.tier : 'Blush',
      points: Number(c.points ?? 0),
      total_spent: Number(c.total_spent ?? 0),
      order_count: Number(c.order_count ?? 0),
      segment: c.segment === 'VIP' || c.segment === 'Loyal' ? c.segment : 'New',
      addresses: Array.isArray(c.addresses) ? c.addresses : [],
    })) as User[];
  }
  if (!tktRes.error && Array.isArray(tktRes.data)) {
    result.tickets = tktRes.data.map((t: any, idx: number) => ({
      ...t,
      ticket_number: t.ticket_number || `TCK-${10030 - idx}`,
      replies: Array.isArray(t.replies) ? t.replies : [],
    })) as SupportTicket[];
  }
  if (!invRes.error && Array.isArray(invRes.data)) {
    result.inventoryMovements = invRes.data as InventoryMovement[];
  }
  if (!retRes.error && Array.isArray(retRes.data)) {
    result.returnDamages = retRes.data as ReturnDamage[];
  }
  if (!secRes.error && Array.isArray(secRes.data)) {
    result.securityLogs = secRes.data as SecurityLog[];
  }
  if (!factRes.error && Array.isArray(factRes.data) && factRes.data.length > 0) {
    result.facts = factRes.data.map((f: any) => ({
      fact_id: f.id,
      order_number: f.order_number,
      order_date: f.created_at ? String(f.created_at).slice(0, 10) : `${f.year}-01-15`,
      year: f.year,
      quarter: f.quarter,
      month: f.month,
      product_id: f.product_name,
      sku: '',
      product_name: f.product_name,
      category: f.category,
      sub_category: f.sub_category,
      brand: f.brand,
      customer_email: f.customer_name,
      customer_tier: f.customer_tier,
      customer_segment: f.customer_segment,
      region: f.region,
      province: f.province,
      city: f.city,
      payment_method: f.payment_method,
      coupon_code: f.coupon_used,
      quantity_sold: f.quantity_sold,
      sales_amount: Number(f.sales_amount),
      cost_amount: Math.max(0, Number(f.sales_amount) - Number(f.profit) - Number(f.discount_amount)),
      profit: Number(f.profit),
      discount_amount: Number(f.discount_amount),
      returns_qty: f.returns_qty,
      damaged_qty: f.damaged_qty,
    })) as FactSales[];
  }
  if (!zoneRes.error && Array.isArray(zoneRes.data) && zoneRes.data.length > 0) {
    result.shippingZones = zoneRes.data.map((z: any) => ({
      id: z.id,
      name: z.zone,
      region: z.zone,
      cities: [],
      standard_fee: Number(z.standard_fee),
      express_fee: Number(z.express_fee),
      days: z.eta_standard || '3-5 days',
      is_active: true,
    }));
  }
  if (!favRes.error && Array.isArray(favRes.data)) {
    result.favorites = favRes.data.map((r: { product_id: string }) => r.product_id);
  }

  return result;
}

export function subscribeRealtimeTables(onAnyChange: () => void) {
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  let hasSubscribedOnce = false;

  const triggerSync = () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      debounceTimer = null;
      onAnyChange();
    }, 250);
  };

  const channel = supabase
    .channel('allure-live-sync')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, triggerSync)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, triggerSync)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'coupons' }, triggerSync)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'customers' }, triggerSync)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'tickets' }, triggerSync)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'inventory_movements' }, triggerSync)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'return_damages' }, triggerSync)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'favorites' }, triggerSync)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'security_logs' }, triggerSync)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'shipping_zones' }, triggerSync)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'fact_sales' }, triggerSync)
    .subscribe(status => {
      if (status === 'SUBSCRIBED') {
        if (hasSubscribedOnce) {
          // Catch up any events missed while disconnected
          triggerSync();
        }
        hasSubscribedOnce = true;
      }
    });

  const handleOnline = () => triggerSync();
  const handleVisibility = () => {
    if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
      triggerSync();
    }
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('online', handleOnline);
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibility);
  }

  return () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    if (typeof window !== 'undefined') {
      window.removeEventListener('online', handleOnline);
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', handleVisibility);
    }
    supabase.removeChannel(channel);
  };
}

function logErr(op: string, res: { error: any }) {
  if (res?.error) {
    console.warn(`[Supabase ${op}]`, res.error.message || res.error);
  }
}

export const dbWrite = {
  upsertProduct: async (product: Product) => {
    const res = await supabase
      .from('products')
      .upsert(mapProductToDb(product), { onConflict: 'id' })
      .select()
      .single();
    logErr('upsertProduct', res);
    return {
      data: res.data ? mapDbToProduct(res.data) : null,
      error: res.error,
    };
  },
  updateProduct: async (id: string, updates: Partial<Product>) => {
    const clean = sanitizeProductUpdates(updates);
    const res = await supabase
      .from('products')
      .update(clean)
      .eq('id', id)
      .select()
      .single();
    logErr('updateProduct', res);
    return {
      data: res.data ? mapDbToProduct(res.data) : null,
      error: res.error,
    };
  },
  deleteProduct: async (id: string) => {
    const res = await supabase.from('products').delete().eq('id', id);
    logErr('deleteProduct', res);
    return res;
  },
  insertOrder: async (order: Order) => {
    const res = await supabase
      .from('orders')
      .upsert(mapOrderToDb(order), { onConflict: 'order_number' })
      .select()
      .single();
    logErr('insertOrder', res);
    return res;
  },
  updateOrderStatus: async (orderNumber: string, updates: Partial<Order>) => {
    const clean: Record<string, any> = {};
    const allowed = [
      'status',
      'tracking_number',
      'packed_at',
      'shipped_at',
      'out_for_delivery_at',
      'delivered_at',
      'return_status',
      'notes',
    ];
    for (const k of allowed) {
      if (k in updates && (updates as any)[k] !== undefined) {
        clean[k] = k === 'status' ? normalizeDbOrderStatus(String((updates as any)[k])) : (updates as any)[k];
      }
    }
    const res = await supabase.from('orders').update(clean).eq('order_number', orderNumber);
    logErr('updateOrderStatus', res);
    return res;
  },
  upsertCoupon: async (coupon: Coupon) => {
    const res = await supabase.from('coupons').upsert(mapCouponToDb(coupon), { onConflict: 'code' });
    logErr('upsertCoupon', res);
    return res;
  },
  updateCoupon: async (code: string, updates: Partial<Coupon>) => {
    const clean: any = { ...updates };
    if (clean.status) clean.status = dbCouponStatus(clean.status);
    delete clean.target_audience;
    delete clean.id;
    const res = await supabase.from('coupons').update(clean).eq('code', code.toUpperCase());
    logErr('updateCoupon', res);
    return res;
  },
  deleteCoupon: async (code: string) => {
    const res = await supabase.from('coupons').delete().eq('code', code.toUpperCase());
    logErr('deleteCoupon', res);
    return res;
  },
  updateCustomerPoints: async (email: string, nextPoints: number, delta: number, note: string) => {
    const cleanEmail = email.toLowerCase();
    const res = await supabase
      .from('customers')
      .update({ points: nextPoints, updated_at: new Date().toISOString() })
      .eq('email', cleanEmail);
    logErr('updateCustomerPoints', res);
    if (!res.error) {
      const ledgerRes = await supabase.from('rewards_ledger').insert({
        user_email: cleanEmail,
        type: 'adjust',
        points: delta,
        balance_after: nextPoints,
        note,
      });
      logErr('insertRewardsLedger', ledgerRes);
    }
    return res;
  },
  upsertTicket: async (ticket: SupportTicket) => {
    const dbStatus = ticket.status === 'In Progress' ? 'In progress' : ticket.status;
    const res = await supabase.from('tickets').upsert(
      {
        id: ticket.id,
        name: ticket.name,
        email: ticket.email,
        subject: ticket.subject,
        message: ticket.message,
        order_number: ticket.order_number || null,
        status: dbStatus,
        priority: ticket.priority,
        replies: ticket.replies || [],
        created_at: ticket.created_at,
      },
      { onConflict: 'id' }
    );
    logErr('upsertTicket', res);
    return res;
  },
  insertInventoryMovement: async (movement: InventoryMovement) => {
    const res = await supabase.from('inventory_movements').upsert(
      {
        id: movement.id,
        product_id: movement.product_id,
        sku: movement.sku,
        product_name: movement.product_name,
        type: movement.type,
        quantity: movement.quantity,
        note: movement.note || '',
        order_ref: movement.order_ref || null,
        balance_after: movement.balance_after,
        created_at: movement.created_at,
      },
      { onConflict: 'id' }
    );
    logErr('insertInventoryMovement', res);
    return res;
  },
  upsertReturnDamage: async (record: ReturnDamage) => {
    const res = await supabase.from('return_damages').upsert(record, { onConflict: 'id' });
    logErr('upsertReturnDamage', res);
    return res;
  },
  upsertShippingZone: async (zone: ShippingZone) => {
    const res = await supabase.from('shipping_zones').upsert(
      {
        id: zone.id,
        zone: zone.name,
        standard_fee: Number(zone.standard_fee),
        express_fee: Number(zone.express_fee),
        eta_standard: zone.days,
      },
      { onConflict: 'id' }
    );
    logErr('upsertShippingZone', res);
    return res;
  },
  upsertSetting: async (key: string, value: string, label: string) => {
    const res = await supabase.from('settings').upsert({ key, value, label }, { onConflict: 'key' });
    logErr('upsertSetting', res);
    return res;
  },
  toggleFavorite: async (userEmail: string, product: Product, adding: boolean) => {
    if (adding) {
      return supabase.from('favorites').upsert(
        {
          user_email: userEmail,
          product_id: product.id,
          product_slug: product.slug,
          name: product.name,
          price: product.sale_price || product.price,
          image: product.images?.[0] || '',
          category: product.category,
        },
        { onConflict: 'user_email,product_id' }
      );
    }
    return supabase
      .from('favorites')
      .delete()
      .eq('user_email', userEmail)
      .eq('product_id', product.id);
  },
  insertFactSales: async (facts: FactSales[]) => {
    if (!facts.length) return;
    const res = await supabase.from('fact_sales').upsert(facts.map(mapFactToDb), { onConflict: 'id' });
    logErr('insertFactSales', res);
    return res;
  },
  refreshCubeRpc: () => supabase.rpc('refresh_cube_summary'),
  insertSecurityLog: async (log: SecurityLog) => {
    const res = await supabase.from('security_logs').upsert(log, { onConflict: 'id' });
    logErr('insertSecurityLog', res);
    return res;
  },
  upsertCustomer: async (user: {
    id?: string;
    email: string;
    full_name: string;
    phone?: string;
    role?: string;
    tier?: string;
    points?: number;
    total_spent?: number;
    order_count?: number;
    segment?: string;
    addresses?: any[];
  }) => {
    const cleanEmail = user.email.trim().toLowerCase();
    const isUuid = Boolean(user.id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(user.id));
    const safeId = isUuid
      ? user.id!
      : typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : '00000000-0000-4000-8000-000000000000';
    const nowIso = new Date().toISOString();
    const res = await supabase
      .from('customers')
      .upsert(
        {
          id: safeId,
          email: cleanEmail,
          full_name: user.full_name || '',
          phone: user.phone || '',
          role: user.role || 'customer',
          tier: user.tier || 'Blush',
          points: Number(user.points ?? 0),
          total_spent: Number(user.total_spent ?? 0),
          order_count: Number(user.order_count ?? 0),
          segment: user.segment || 'New',
          addresses: Array.isArray(user.addresses) ? user.addresses : [],
          updated_at: nowIso,
        },
        { onConflict: 'email' }
      )
      .select()
      .maybeSingle();
    logErr('upsertCustomer', res);
    return res;
  },
};
