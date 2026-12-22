import { supabase } from './supabase';
import { getOrders, getProducts, saveProduct } from './data';
import { superadminSupabase, toSuperadminProductId, SUPERADMIN_ORG } from './superadmin-sync';
import {
  LS_REDEEMABLE_MAP,
  LS_REWARDS_LEDGER_EXTRA,
  LS_REWARDS_MAP,
  POINTS_CAP,
  REDEEM_POINTS_COST,
  computeAdminAdjustment,
  computeTier,
  parseOrderPointsMeta,
} from './points';
import {
  ArchiveReturnRequest,
  Coupon,
  CustomerReward,
  FulfilmentStage,
  HqRestockNote,
  InventoryMovement,
  LoginAttempt,
  Order,
  OrderStatus,
  Product,
  ReturnDamage,
  RewardsLedgerEntry,
  SecurityLog,
  ShippingZone,
  StoreSettings,
  SupportTicket,
  SystemEmail,
} from './types';

// --- Helper: CSV Export ---
export function downloadCsv(filename: string, headers: string[], rows: (string | number | boolean | null | undefined)[][]) {
  if (typeof window === 'undefined') return;
  const escape = (val: string | number | boolean | null | undefined) => {
    const s = String(val ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function getProductSku(p: Product): string {
  if (p.sku) return p.sku;
  const slugPart = p.slug.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase();
  const idPart = p.id.replace(/[^a-zA-Z0-9]/g, '').slice(-3).toUpperCase();
  return `FIT-${slugPart}-${idPart}`;
}

export function getProductCost(p: Product): number {
  return typeof p.unit_cost === 'number' && p.unit_cost > 0 ? p.unit_cost : Math.round(p.price * 0.42);
}

export function inferFulfilmentStage(o: Order): FulfilmentStage {
  if (o.fulfilment_stage) return o.fulfilment_stage;
  if (o.status === 'fulfilled') return 'Delivered';
  if (o.status === 'paid') return 'Packed';
  return 'Placed';
}

// --- Seed Fallbacks (shown gracefully before SQL migration 004 runs) ---
const SEED_MOVEMENTS: InventoryMovement[] = [
  { id: 'mv-seed-1', product_id: 'prod-1', sku: 'FIT-AMARAL-OD1', product_name: 'Amara Linen Slip Dress', type: 'Stock-In', delta: 20, previous_stock: 0, new_stock: 20, reason: 'Drop 04 Manila atelier receipt', ref: 'PO-2026-041', created_by: 'studio@fitte.ph', created_at: '2026-12-01T09:30:00Z' },
  { id: 'mv-seed-2', product_id: 'prod-7', sku: 'FIT-PALOMA-OD7', product_name: 'Paloma Mini Crossbody', type: 'Sale', delta: -3, previous_stock: 12, new_stock: 9, reason: 'Web checkout orders', ref: 'FT-84920', created_by: 'system', created_at: '2026-12-08T14:12:00Z' },
  { id: 'mv-seed-3', product_id: 'prod-8', sku: 'FIT-NOEMIS-OD8', product_name: 'Noemi Suede Mules', type: 'Adjustment', delta: -1, previous_stock: 15, new_stock: 14, reason: 'Showroom display pair reserve', ref: 'ADJ-1209', created_by: 'studio@fitte.ph', created_at: '2026-12-09T11:00:00Z' },
];

const SEED_RETURNS: ReturnDamage[] = [
  { id: 'rd-101', order_number: 'FT-71829', sku: 'FIT-AMARAL-OD1', product_id: 'prod-1', product_name: 'Amara Linen Slip Dress', type: 'return', qty: 1, reason: 'Size exchange (S -> M)', disposition: 'Restock', status: 'Pending', refund_amount: 0, created_at: '2026-12-10T10:15:00Z' },
  { id: 'rd-102', order_number: 'FT-68204', sku: 'FIT-NOEMIS-OD8', product_id: 'prod-8', product_name: 'Noemi Suede Mules', type: 'damage', qty: 1, reason: 'Heel scuff in transit', disposition: 'Write-off', status: 'Approved', refund_amount: 4490, created_at: '2026-12-08T16:40:00Z' },
];

const SEED_COUPONS: Coupon[] = [
  { id: 'cpn-1', code: 'CITYEDIT10', type: 'percent', value: 10, benefit: '10% off The City Edit', target_audience: 'All', min_spend: 3000, usage_limit: 250, per_customer_limit: 1, used_count: 42, start_date: '2026-01-01', expiry_date: '2026-12-31', status: 'Active' },
  { id: 'cpn-2', code: 'ATELIER500', type: 'fixed', value: 500, benefit: '₱500 atelier credit', target_audience: 'VIP', min_spend: 5000, usage_limit: 100, per_customer_limit: 1, used_count: 19, start_date: '2026-03-01', expiry_date: '2026-12-21', status: 'Active' },
  { id: 'cpn-3', code: 'FREESHIP26', type: 'free_shipping', value: 120, benefit: 'Complimentary standard shipping', target_audience: 'First-Time', min_spend: 1500, usage_limit: 500, per_customer_limit: 2, used_count: 118, start_date: '2026-01-01', expiry_date: '2026-12-31', status: 'Active' },
  { id: 'cpn-4', code: 'SUMMERDROP', type: 'percent', value: 15, benefit: '15% archival linen discount', target_audience: 'All', min_spend: 2500, usage_limit: 150, per_customer_limit: 1, used_count: 84, start_date: '2026-05-01', expiry_date: '2026-11-30', status: 'Expired' },
];

export const PH_17_REGIONS = [
  'NCR (Metro Manila)',
  'CAR (Cordillera)',
  'Region I (Ilocos)',
  'Region II (Cagayan Valley)',
  'Region III (Central Luzon)',
  'Region IV-A (CALABARZON)',
  'MIMAROPA',
  'Region V (Bicol)',
  'Region VI (Western Visayas)',
  'Region VII (Central Visayas)',
  'Region VIII (Eastern Visayas)',
  'Region IX (Zamboanga Peninsula)',
  'Region X (Northern Mindanao)',
  'Region XI (Davao Region)',
  'Region XII (SOCCSKSARGEN)',
  'Region XIII (Caraga)',
  'BARMM (Bangsamoro)',
] as const;

export function mapProvinceToPh17Region(province: string): string {
  const p = (province || '').trim().toLowerCase();
  if (p.includes('metro manila') || p === 'ncr' || p.includes('makati') || p.includes('manila') || p.includes('taguig') || p.includes('quezon city')) return 'NCR (Metro Manila)';
  if (p.includes('benguet') || p.includes('baguio') || p.includes('cordillera') || p === 'car') return 'CAR (Cordillera)';
  if (p.includes('ilocos') || p.includes('pangasinan') || p.includes('la union')) return 'Region I (Ilocos)';
  if (p.includes('cagayan') || p.includes('isabela') || p.includes('tuguegarao')) return 'Region II (Cagayan Valley)';
  if (p.includes('bulacan') || p.includes('pampanga') || p.includes('tarlac') || p.includes('bataan') || p.includes('zambales') || p.includes('nueva ecija')) return 'Region III (Central Luzon)';
  if (p.includes('cavite') || p.includes('laguna') || p.includes('rizal') || p.includes('batangas') || p.includes('quezon') || p.includes('calabarzon')) return 'Region IV-A (CALABARZON)';
  if (p.includes('palawan') || p.includes('mindoro') || p.includes('romblon') || p.includes('marinduque') || p.includes('mimaropa')) return 'MIMAROPA';
  if (p.includes('albay') || p.includes('camarines') || p.includes('sorsogon') || p.includes('bicol')) return 'Region V (Bicol)';
  if (p.includes('iloilo') || p.includes('negros occidental') || p.includes('aklan') || p.includes('capiz') || p.includes('antique') || p.includes('western visayas')) return 'Region VI (Western Visayas)';
  if (p.includes('cebu') || p.includes('bohol') || p.includes('negros oriental') || p.includes('central visayas')) return 'Region VII (Central Visayas)';
  if (p.includes('leyte') || p.includes('samar') || p.includes('tacloban') || p.includes('eastern visayas')) return 'Region VIII (Eastern Visayas)';
  if (p.includes('zamboanga')) return 'Region IX (Zamboanga Peninsula)';
  if (p.includes('misamis') || p.includes('bukidnon') || p.includes('cagayan de oro') || p.includes('northern mindanao')) return 'Region X (Northern Mindanao)';
  if (p.includes('davao')) return 'Region XI (Davao Region)';
  if (p.includes('cotabato') || p.includes('sarangani') || p.includes('sultan kudarat') || p.includes('general santos')) return 'Region XII (SOCCSKSARGEN)';
  if (p.includes('agusan') || p.includes('surigao') || p.includes('siargao') || p.includes('butuan') || p.includes('caraga')) return 'Region XIII (Caraga)';
  if (p.includes('barmm') || p.includes('maguindanao') || p.includes('lanao del sur') || p.includes('tawi-tawi')) return 'BARMM (Bangsamoro)';
  return 'Region IV-A (CALABARZON)';
}

const SEED_ZONES: ShippingZone[] = [
  { id: 'sz-ncr', region: 'NCR (Metro Manila)', cities: 'Manila, Makati, BGC Taguig, Quezon City, Pasig, Mandaluyong', standard_fee: 120, express_fee: 200, eta_days: '1-2 days', is_active: true },
  { id: 'sz-car', region: 'CAR (Cordillera)', cities: 'Baguio, La Trinidad, Sagada', standard_fee: 165, express_fee: 280, eta_days: '3-4 days', is_active: true },
  { id: 'sz-r1', region: 'Region I (Ilocos)', cities: 'Vigan, Laoag, San Fernando, Dagupan', standard_fee: 160, express_fee: 270, eta_days: '3-4 days', is_active: true },
  { id: 'sz-r2', region: 'Region II (Cagayan Valley)', cities: 'Tuguegarao, Santiago, Ilagan', standard_fee: 175, express_fee: 295, eta_days: '3-5 days', is_active: true },
  { id: 'sz-r3', region: 'Region III (Central Luzon)', cities: 'Bulacan, Pampanga, Clark, Subic, Tarlac', standard_fee: 140, express_fee: 240, eta_days: '2-3 days', is_active: true },
  { id: 'sz-r4a', region: 'Region IV-A (CALABARZON)', cities: 'Cavite, Laguna, Rizal, Batangas, Lucena', standard_fee: 135, express_fee: 230, eta_days: '2-3 days', is_active: true },
  { id: 'sz-mimaropa', region: 'MIMAROPA', cities: 'Puerto Princesa, El Nido, Coron, Calapan', standard_fee: 220, express_fee: 380, eta_days: '4-6 days', is_active: true },
  { id: 'sz-r5', region: 'Region V (Bicol)', cities: 'Legazpi, Naga, Sorsogon, Daet', standard_fee: 180, express_fee: 310, eta_days: '3-5 days', is_active: true },
  { id: 'sz-r6', region: 'Region VI (Western Visayas)', cities: 'Iloilo City, Bacolod, Boracay, Roxas', standard_fee: 185, express_fee: 320, eta_days: '3-5 days', is_active: true },
  { id: 'sz-r7', region: 'Region VII (Central Visayas)', cities: 'Cebu City, Mandaue, Lapu-Lapu, Tagbilaran', standard_fee: 180, express_fee: 310, eta_days: '3-5 days', is_active: true },
  { id: 'sz-r8', region: 'Region VIII (Eastern Visayas)', cities: 'Tacloban, Ormoc, Catbalogan', standard_fee: 205, express_fee: 350, eta_days: '4-6 days', is_active: true },
  { id: 'sz-r9', region: 'Region IX (Zamboanga Peninsula)', cities: 'Zamboanga City, Dipolog, Pagadian', standard_fee: 225, express_fee: 390, eta_days: '4-6 days', is_active: true },
  { id: 'sz-r10', region: 'Region X (Northern Mindanao)', cities: 'Cagayan de Oro, Iligan, Malaybalay', standard_fee: 215, express_fee: 370, eta_days: '4-6 days', is_active: true },
  { id: 'sz-r11', region: 'Region XI (Davao Region)', cities: 'Davao City, Tagum, Digos, Mati', standard_fee: 215, express_fee: 370, eta_days: '4-6 days', is_active: true },
  { id: 'sz-r12', region: 'Region XII (SOCCSKSARGEN)', cities: 'General Santos, Koronadal, Kidapawan', standard_fee: 230, express_fee: 395, eta_days: '5-7 days', is_active: true },
  { id: 'sz-r13', region: 'Region XIII (Caraga)', cities: 'Butuan, Siargao, Surigao City', standard_fee: 235, express_fee: 410, eta_days: '5-7 days', is_active: true },
  { id: 'sz-barmm', region: 'BARMM (Bangsamoro)', cities: 'Cotabato City, Marawi, Bongao', standard_fee: 250, express_fee: 430, eta_days: '5-8 days', is_active: true },
];

const SEED_TICKETS: SupportTicket[] = [
  { id: 'tkt-101', customer_name: 'Camille Soriano', customer_email: 'camille.soriano@example.com', subject: 'Exchange Amara Slip Dress size S to M', status: 'Open', priority: 'High', messages: [{ sender: 'customer', name: 'Camille Soriano', body: 'Hi studio, can I exchange my Amara Linen Slip Dress from S to M? Tags are still attached.', at: '2026-12-11T09:15:00Z' }], updated_at: '2026-12-11T09:15:00Z' },
  { id: 'tkt-102', customer_name: 'Bianca Elizalde', customer_email: 'bianca.e@example.com', subject: 'Same-day courier request for Makati order', status: 'In progress', priority: 'Medium', messages: [{ sender: 'customer', name: 'Bianca Elizalde', body: 'Order FT-88219 placed this morning — hoping to receive before Friday flight.', at: '2026-12-11T14:20:00Z' }, { sender: 'studio', name: 'fitte Studio', body: 'Checking with our Makati dispatch rider now and will share tracking shortly.', at: '2026-12-11T15:05:00Z' }], updated_at: '2026-12-11T15:05:00Z' },
  { id: 'tkt-103', customer_name: 'Tessa Marfori', customer_email: 'tessa.m@example.com', subject: 'Care instructions for Noemi Suede Mules', status: 'Resolved', priority: 'Low', messages: [{ sender: 'customer', name: 'Tessa Marfori', body: 'Do you recommend suede protector spray before first wear?', at: '2026-12-09T11:00:00Z' }, { sender: 'studio', name: 'fitte Studio', body: 'Yes, a light mist of breathable suede guard keeps the taupe nap pristine.', at: '2026-12-09T11:45:00Z' }], updated_at: '2026-12-09T11:45:00Z' },
];

const SEED_REWARDS: CustomerReward[] = [
  { email: 'sofia.araneta@example.com', name: 'Sofia Araneta', tier: 'Plum', points: 1840, updated_at: '2026-12-10T10:00:00Z' },
  { email: 'camille.soriano@example.com', name: 'Camille Soriano', tier: 'Rose', points: 920, updated_at: '2026-12-09T14:30:00Z' },
  { email: 'bianca.e@example.com', name: 'Bianca Elizalde', tier: 'Plum', points: 1450, updated_at: '2026-12-11T09:10:00Z' },
  { email: 'tessa.m@example.com', name: 'Tessa Marfori', tier: 'Blush', points: 310, updated_at: '2026-12-08T16:20:00Z' },
];

const SEED_REWARDS_LEDGER: RewardsLedgerEntry[] = [
  { id: 'rl-seed-1', customer_email: 'sofia.araneta@example.com', delta: 420, balance_after: 1840, reason: 'Drop 04 loyalty accrual', created_by: 'system', created_at: '2026-12-10T10:00:00Z' },
  { id: 'rl-seed-2', customer_email: 'camille.soriano@example.com', delta: 150, balance_after: 920, reason: 'Birthday atelier gift', created_by: 'jadericsaldua.fitte@stg.ph', created_at: '2026-12-09T14:30:00Z' },
];

const SEED_LOGIN_ATTEMPTS: LoginAttempt[] = [
  { id: 'la-seed-1', email: 'jadericsaldua.fitte@stg.ph', success: true, reason: 'Manager studio sign-in', user_agent: 'Chrome/Windows', created_at: '2026-12-12T08:30:00Z' },
  { id: 'la-seed-2', email: 'sofia.araneta@example.com', success: true, reason: 'Authenticated', user_agent: 'Safari/iOS', created_at: '2026-12-11T19:15:00Z' },
  { id: 'la-seed-3', email: 'unknown@test.ph', success: false, reason: 'Invalid credentials', user_agent: 'Chrome/Linux', created_at: '2026-12-11T03:40:00Z' },
];

const SEED_SECURITY_LOGS: SecurityLog[] = [
  { id: 'sl-seed-1', event: 'AUTH_SIGN_IN', actor_email: 'jadericsaldua.fitte@stg.ph', severity: 'info', detail: 'Successful authentication to Manager Studio', created_at: '2026-12-12T08:30:00Z' },
  { id: 'sl-seed-2', event: 'SUPERADMIN_SYNC_ACTIVE', actor_email: 'system', severity: 'info', detail: 'Connected live to Superadmin BI project uyzsqiskbqtpljmyymhs', created_at: '2026-12-12T00:00:00Z' },
];

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  id: 'default',
  store_name: 'fitte',
  support_email: 'studio@fitte.ph',
  points_cap: POINTS_CAP,
  earn_rate_peso: 100,
  redemption_value_peso: 1,
  free_shipping_threshold: 0,
  default_shipping_fee: 120,
  lockout_max_attempts: 5,
  lockout_minutes: 15,
};

// --- 1. INVENTORY & MOVEMENTS ---
export async function getInventoryMovements(): Promise<InventoryMovement[]> {
  try {
    const { data, error } = await supabase
      .from('inventory_movements')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    if (!error && data && data.length > 0) return data as InventoryMovement[];
  } catch {
    // fallback
  }
  return SEED_MOVEMENTS;
}

export async function recordInventoryMovement(input: {
  product: Product;
  type: InventoryMovement['type'];
  delta: number;
  reason: string;
  ref: string;
  actorEmail?: string;
}): Promise<InventoryMovement> {
  const prevStock = input.product.stock;
  const newStock = Math.max(0, prevStock + input.delta);
  const sku = getProductSku(input.product);

  // Update products.stock + sync Superadmin
  await saveProduct({ ...input.product, stock: newStock, sku });

  const mov: InventoryMovement = {
    id: `mv-${Date.now()}`,
    product_id: input.product.id,
    sku,
    product_name: input.product.name,
    type: input.type,
    delta: input.delta,
    previous_stock: prevStock,
    new_stock: newStock,
    reason: input.reason,
    ref: input.ref || `${input.type.toUpperCase()}-${Date.now().toString().slice(-4)}`,
    created_by: input.actorEmail || 'manager',
    created_at: new Date().toISOString(),
  };

  const { error } = await supabase.from('inventory_movements').insert(mov);
  if (error) {
    throw new Error(`Supabase inventory_movements insert failed: ${error.message}`);
  }

  // Also mirror to Superadmin stg_stock_movements
  try {
    await superadminSupabase.from('stg_stock_movements').insert({
      id: `mv-fit-${Date.now()}`,
      date: mov.created_at.slice(0, 10),
      timestamp: new Date().toTimeString().slice(0, 8),
      product_id: toSuperadminProductId(input.product.id),
      product: input.product.name,
      org: SUPERADMIN_ORG,
      delta: input.delta,
      reason: input.type,
      ref: mov.ref,
    });
  } catch {
    // keep org movement authoritative
  }

  return mov;
}

// --- 2. ORDER FULFILMENT ---
export async function updateOrderFulfilment(
  orderId: string,
  stage: FulfilmentStage,
  trackingNumber?: string
): Promise<Order | null> {
  const now = new Date().toISOString();
  const patch: Record<string, string | null> = { fulfilment_stage: stage };

  if (typeof trackingNumber === 'string') {
    patch.tracking_number = trackingNumber.trim();
  }
  if (stage === 'Packed') patch.packed_at = now;
  if (stage === 'Shipped') patch.shipped_at = now;
  if (stage === 'Out for delivery') patch.out_for_delivery_at = now;
  if (stage === 'Delivered') {
    patch.delivered_at = now;
    patch.status = 'fulfilled' as OrderStatus;
  }

  const { data, error } = await supabase
    .from('orders')
    .update(patch)
    .eq('id', orderId)
    .select('*')
    .maybeSingle();

  if (error) {
    throw new Error(`Supabase updateOrderFulfilment failed: ${error.message}`);
  }
  return data as Order | null;
}

// --- 3. RETURNS & DAMAGES ---
export async function getReturnDamages(): Promise<ReturnDamage[]> {
  try {
    const { data, error } = await supabase
      .from('return_damages')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && data && data.length > 0) return data as ReturnDamage[];
  } catch {
    // fallback
  }
  return SEED_RETURNS;
}

export async function createReturnDamage(
  input: Omit<ReturnDamage, 'id' | 'created_at'>
): Promise<ReturnDamage> {
  const row: ReturnDamage = {
    ...input,
    id: `rd-${Date.now()}`,
    created_at: new Date().toISOString(),
  };
  const { data, error } = await supabase
    .from('return_damages')
    .insert(row)
    .select('*')
    .single();
  if (error) {
    throw new Error(`Supabase return_damages insert failed: ${error.message}`);
  }
  return data as ReturnDamage;
}

export async function updateReturnDamageStatus(
  item: ReturnDamage,
  status: ReturnDamage['status'],
  disposition?: ReturnDamage['disposition']
): Promise<ReturnDamage> {
  const nextDisp = disposition || item.disposition;
  const { data, error } = await supabase
    .from('return_damages')
    .update({ status, disposition: nextDisp })
    .eq('id', item.id)
    .select('*')
    .single();
  if (error) {
    throw new Error(`Supabase return_damages update failed: ${error.message}`);
  }

  // Adjust stock on completion
  if (status === 'Completed' && item.status !== 'Completed') {
    const res = await getProducts({ includeDrafts: true, limit: 100 });
    const prod = res.items.find((p) => p.id === item.product_id || getProductSku(p) === item.sku);
    if (prod) {
      const delta = nextDisp === 'Restock' ? item.qty : item.type === 'damage' ? -item.qty : 0;
      if (delta !== 0) {
        await recordInventoryMovement({
          product: prod,
          type: item.type === 'damage' ? 'Damage' : 'Return',
          delta,
          reason: `${item.type} (${nextDisp}): ${item.reason}`,
          ref: item.order_number,
        });
      }
    }
  }
  return data as ReturnDamage;
}

// --- 4. COUPONS (Supabase + localStorage fallback + auto-expiry) ---
const LS_COUPONS = 'fitte:studio_coupons';
const LS_ZONES = 'fitte:studio_shipping_zones';
const LS_SETTINGS = 'fitte:studio_settings';
const LS_EMAILS = 'fitte:system_emails';
const LS_HQ_RESTOCK = 'fitte:hq_restock_notes';
const LS_ARCHIVES = 'fitte:archive_requests';
const LS_AUDIT = 'fitte:audit_logs';
const LS_VERIFIED_MOPS = 'fitte:verified_mops';
const LS_VISIBILITY = 'fitte:hidden_products';

export function emitStudioNotify() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('fitte:studio-notify'));
  }
}

function readLs<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLs<T>(key: string, val: T) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // ignore storage quota
  }
}

export function normalizeCouponStatus(c: Coupon): Coupon {
  const today = new Date().toISOString().slice(0, 10);
  if (c.expiry_date && c.expiry_date < today && c.status !== 'Disabled') {
    return { ...c, status: 'Expired' };
  }
  return c;
}

export async function getCoupons(): Promise<Coupon[]> {
  try {
    const { data, error } = await supabase
      .from('coupons')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && data && data.length > 0) {
      const localExtra = readLs<Coupon[]>(LS_COUPONS, []);
      const map = new Map<string, Coupon>();
      for (const c of data as Coupon[]) map.set(c.id, normalizeCouponStatus(c));
      for (const c of localExtra) map.set(c.id, normalizeCouponStatus(c));
      return Array.from(map.values());
    }
  } catch {
    // fallback
  }
  return readLs<Coupon[]>(LS_COUPONS, SEED_COUPONS).map(normalizeCouponStatus);
}

export async function saveCoupon(coupon: Partial<Coupon> & { code: string }): Promise<Coupon> {
  const row: Coupon = normalizeCouponStatus({
    id: coupon.id || `cpn-${Date.now()}`,
    code: coupon.code.toUpperCase().trim(),
    type: coupon.type || 'percent',
    value: Number(coupon.value ?? 10),
    benefit: coupon.benefit || '',
    target_audience: coupon.target_audience || 'All',
    min_spend: Number(coupon.min_spend ?? 0),
    usage_limit: Number(coupon.usage_limit ?? 100),
    per_customer_limit: Number(coupon.per_customer_limit ?? 1),
    used_count: Number(coupon.used_count ?? 0),
    start_date: coupon.start_date || new Date().toISOString().slice(0, 10),
    expiry_date: coupon.expiry_date || '2026-12-31',
    status: coupon.status || 'Active',
  });

  const existing = await getCoupons();
  const nextList = [row, ...existing.filter((x) => x.id !== row.id)];
  writeLs(LS_COUPONS, nextList);

  try {
    const dbRow = {
      id: row.id,
      code: row.code,
      type: row.type,
      value: row.value,
      min_spend: row.min_spend,
      usage_limit: row.usage_limit,
      per_customer_limit: row.per_customer_limit,
      used_count: row.used_count,
      start_date: row.start_date,
      expiry_date: row.expiry_date,
      status: row.status,
    };
    await supabase.from('coupons').upsert(dbRow, { onConflict: 'id' });
  } catch {
    // localStorage preserved
  }
  emitStudioNotify();
  return row;
}

export async function deleteCoupon(id: string): Promise<void> {
  const existing = await getCoupons();
  writeLs(LS_COUPONS, existing.filter((c) => c.id !== id));
  try {
    await supabase.from('coupons').delete().eq('id', id);
  } catch {
    // localStorage updated
  }
  emitStudioNotify();
}

// --- 5. CUSTOMERS & REWARDS (2,000-PT CAP) ---
export interface CustomerProfileRow {
  id: string;
  email: string;
  name: string;
  role?: string;
  created_at?: string;
}

export async function getCustomerProfiles(): Promise<CustomerProfileRow[]> {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, email, name, role, created_at')
      .order('created_at', { ascending: false });
    if (!error && Array.isArray(data)) {
      return (data as CustomerProfileRow[]).filter(
        (p) => p.email && p.role !== 'manager' && p.role !== 'admin'
      );
    }
    if (error) {
      console.warn('getCustomerProfiles warning:', error.message);
    }
  } catch {
    // fallback empty
  }
  return [];
}

export async function getCustomerRewards(): Promise<CustomerReward[]> {
  const localMap = readLs<Record<string, CustomerReward>>(LS_REWARDS_MAP, {});
  let base: CustomerReward[] = SEED_REWARDS;
  try {
    const { data, error } = await supabase.from('customer_rewards').select('*');
    if (!error && data && data.length > 0) base = data as CustomerReward[];
  } catch {
    // fallback
  }
  const merged = new Map<string, CustomerReward>();
  for (const r of base) merged.set(r.email.toLowerCase(), r);
  for (const r of Object.values(localMap)) merged.set(r.email.toLowerCase(), r);
  return Array.from(merged.values());
}

export async function getRewardsLedger(): Promise<RewardsLedgerEntry[]> {
  const localLed = readLs<RewardsLedgerEntry[]>(LS_REWARDS_LEDGER_EXTRA, []);
  let base: RewardsLedgerEntry[] = SEED_REWARDS_LEDGER;
  try {
    const { data, error } = await supabase
      .from('rewards_ledger')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);
    if (!error && data && data.length > 0) base = data as RewardsLedgerEntry[];
  } catch {
    // fallback
  }
  const seen = new Set<string>();
  const out: RewardsLedgerEntry[] = [];
  for (const row of [...localLed, ...base]) {
    if (seen.has(row.id)) continue;
    seen.add(row.id);
    out.push(row);
  }
  return out.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
}

export function getRedeemableProductMap(): Record<string, boolean> {
  return readLs<Record<string, boolean>>(LS_REDEEMABLE_MAP, {});
}

export function setProductRedeemableLocal(productId: string, slug: string, eligible: boolean): void {
  const map = getRedeemableProductMap();
  map[productId] = eligible;
  if (slug) map[slug] = eligible;
  writeLs(LS_REDEEMABLE_MAP, map);
}

export async function adjustCustomerPoints(input: {
  email: string;
  name: string;
  currentPoints: number;
  delta: number;
  reason: string;
  pointsCap?: number;
  idempotencyKey?: string;
}): Promise<CustomerReward & { appliedDelta: number; paused: boolean; aboveCapPreserved: boolean }> {
  const cap = Math.min(POINTS_CAP, input.pointsCap ?? POINTS_CAP);
  const adj = computeAdminAdjustment(input.currentPoints, input.delta, cap);
  const tier = computeTier(adj.nextBalance);
  const cleanEmail = input.email.toLowerCase();
  const now = new Date().toISOString();

  const row: CustomerReward = {
    email: cleanEmail,
    name: input.name,
    tier,
    points: adj.nextBalance,
    updated_at: now,
  };

  const ledgerId = input.idempotencyKey ? `rl-idem-${input.idempotencyKey}` : `rl-${Date.now()}`;
  const localLed = readLs<RewardsLedgerEntry[]>(LS_REWARDS_LEDGER_EXTRA, []);
  if (input.idempotencyKey && localLed.some((l) => l.id === ledgerId)) {
    const existingMap = readLs<Record<string, CustomerReward>>(LS_REWARDS_MAP, {});
    const existingRow = existingMap[cleanEmail] || row;
    return { ...existingRow, appliedDelta: 0, paused: existingRow.points >= cap, aboveCapPreserved: existingRow.points > cap };
  }

  const localMap = readLs<Record<string, CustomerReward>>(LS_REWARDS_MAP, {});
  localMap[cleanEmail] = row;
  writeLs(LS_REWARDS_MAP, localMap);

  const ledgerReason =
    input.delta > 0 && adj.appliedDelta < input.delta
      ? adj.appliedDelta === 0
        ? `${input.reason || 'Adjustment'} (earnings paused — at/above ${cap} cap)`
        : `${input.reason || 'Adjustment'} (capped at ${cap} / ${cap} points; +${adj.appliedDelta} of +${input.delta})`
      : input.reason || 'Manual studio adjustment';

  const ledger: RewardsLedgerEntry = {
    id: ledgerId,
    customer_email: cleanEmail,
    delta: adj.appliedDelta,
    balance_after: adj.nextBalance,
    reason: ledgerReason,
    created_by: 'jadericsaldua.fitte@stg.ph',
    created_at: now,
  };
  writeLs(LS_REWARDS_LEDGER_EXTRA, [ledger, ...localLed]);

  try {
    await supabase.from('customer_rewards').upsert(row, { onConflict: 'email' });
    await supabase.from('rewards_ledger').upsert(ledger, { onConflict: 'id', ignoreDuplicates: true });
  } catch {
    // localStorage preserved
  }

  recordAdminAuditEvent(
    'POINTS_ADJUSTED',
    'jadericsaldua.fitte@stg.ph',
    `Adjusted ${row.name} (${cleanEmail}) by ${adj.appliedDelta} pts -> ${adj.nextBalance} pts (${row.tier}). Reason: ${ledger.reason}`,
    'info'
  );
  emitStudioNotify();
  return { ...row, appliedDelta: adj.appliedDelta, paused: adj.paused, aboveCapPreserved: adj.aboveCapPreserved };
}

export async function reverseOrderPointsOnCancel(order: Order): Promise<{ reversed: boolean; points: number }> {
  const meta = parseOrderPointsMeta(order.notes, order.total);
  const restorePts = order.points_redeemed || meta.pointsRedeemed;
  if (!restorePts || restorePts < REDEEM_POINTS_COST) {
    return { reversed: false, points: 0 };
  }
  const cleanEmail = order.customer_email.toLowerCase();
  const idempotencyKey = `reverse-${order.order_number}`;
  const localLed = readLs<RewardsLedgerEntry[]>(LS_REWARDS_LEDGER_EXTRA, []);
  if (localLed.some((l) => l.id === `rl-idem-${idempotencyKey}`)) {
    return { reversed: false, points: 0 };
  }

  const allRews = await getCustomerRewards();
  const curr = allRews.find((r) => r.email.toLowerCase() === cleanEmail)?.points ?? 0;

  try {
    const res = await fetch('/api/points', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'reverse',
        email: cleanEmail,
        name: order.customer_name,
        currentPoints: curr,
        points: restorePts,
        orderNumber: order.order_number,
        idempotencyKey,
        actorEmail: 'jadericsaldua.fitte@stg.ph',
      }),
    }).then((r) => r.json());

    if (res?.ok && !res.duplicate) {
      const localMap = readLs<Record<string, CustomerReward>>(LS_REWARDS_MAP, {});
      localMap[cleanEmail] = res.reward;
      writeLs(LS_REWARDS_MAP, localMap);
      writeLs(LS_REWARDS_LEDGER_EXTRA, [res.ledgerEntry, ...localLed]);
      emitStudioNotify();
      return { reversed: true, points: restorePts };
    }
  } catch {
    // local fallback
  }

  const nextBal = curr + restorePts;
  const rewRow: CustomerReward = {
    email: cleanEmail,
    name: order.customer_name,
    tier: computeTier(nextBal),
    points: nextBal,
    updated_at: new Date().toISOString(),
  };
  const ledRow: RewardsLedgerEntry = {
    id: `rl-idem-${idempotencyKey}`,
    customer_email: cleanEmail,
    delta: restorePts,
    balance_after: nextBal,
    reason: `Cancellation reversal (+${restorePts} pts) for order ${order.order_number}`,
    created_by: 'jadericsaldua.fitte@stg.ph',
    created_at: new Date().toISOString(),
  };
  const localMap = readLs<Record<string, CustomerReward>>(LS_REWARDS_MAP, {});
  localMap[cleanEmail] = rewRow;
  writeLs(LS_REWARDS_MAP, localMap);
  writeLs(LS_REWARDS_LEDGER_EXTRA, [ledRow, ...localLed]);
  emitStudioNotify();
  return { reversed: true, points: restorePts };
}

// --- 6. SHIPPING ZONES (All 17 Philippine Regions) ---
export async function getShippingZones(): Promise<ShippingZone[]> {
  const local = readLs<ShippingZone[] | null>(LS_ZONES, null);
  try {
    const { data, error } = await supabase.from('shipping_zones').select('*').order('region');
    if (!error && data && data.length >= 17) return data as ShippingZone[];
  } catch {
    // fallback
  }
  if (local && local.length >= 17) return local;
  return SEED_ZONES;
}

export async function saveShippingZone(zone: ShippingZone): Promise<ShippingZone> {
  const current = await getShippingZones();
  const next = current.map((z) => (z.id === zone.id ? zone : z));
  writeLs(LS_ZONES, next);
  try {
    await supabase.from('shipping_zones').upsert({ ...zone, updated_at: new Date().toISOString() }, { onConflict: 'id' });
  } catch {
    // keep local override
  }
  return zone;
}

// --- 7. SUPPORT TICKETS ---
export async function getSupportTickets(): Promise<SupportTicket[]> {
  try {
    const { data, error } = await supabase
      .from('support_tickets')
      .select('*')
      .order('updated_at', { ascending: false });
    if (!error && data && data.length > 0) return data as SupportTicket[];
  } catch {
    // fallback
  }
  return SEED_TICKETS;
}

export async function updateSupportTicket(
  ticket: SupportTicket,
  patch: Partial<Pick<SupportTicket, 'status' | 'priority' | 'messages'>>
): Promise<SupportTicket> {
  const updated = {
    ...ticket,
    ...patch,
    updated_at: new Date().toISOString(),
  };
  const { data, error } = await supabase
    .from('support_tickets')
    .upsert(updated, { onConflict: 'id' })
    .select('*')
    .single();
  if (error) throw new Error(`Supabase support_tickets update failed: ${error.message}`);
  return data as SupportTicket;
}

// --- 8. SECURITY: 5-STRIKE LOCKOUT, LOGS & STORE SETTINGS ---
export async function getStoreSettings(): Promise<StoreSettings> {
  const local = getLocalSettings();
  try {
    const { data, error } = await supabase
      .from('store_settings')
      .select('*')
      .eq('id', 'default')
      .maybeSingle();
    if (!error && data) return { ...DEFAULT_STORE_SETTINGS, ...(data as StoreSettings), ...(local || {}) };
  } catch {
    // fallback
  }
  return local ? { ...DEFAULT_STORE_SETTINGS, ...local } : DEFAULT_STORE_SETTINGS;
}

export async function saveStoreSettings(settings: StoreSettings): Promise<StoreSettings> {
  saveLocalSettings(settings);
  try {
    await supabase
      .from('store_settings')
      .upsert({ ...settings, id: 'default', updated_at: new Date().toISOString() }, { onConflict: 'id' });
  } catch {
    // localStorage preserved
  }
  recordAdminAuditEvent('SETTINGS_UPDATED', 'jadericsaldua.fitte@stg.ph', `Updated store settings (shipping ₱${settings.default_shipping_fee}, points cap ${settings.points_cap})`, 'info');
  return settings;
}

export async function getLoginAttempts(): Promise<LoginAttempt[]> {
  try {
    const { data, error } = await supabase
      .from('login_attempts')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    if (!error && data && data.length > 0) return data as LoginAttempt[];
  } catch {
    // fallback
  }
  return SEED_LOGIN_ATTEMPTS;
}

export async function getSecurityLogs(): Promise<SecurityLog[]> {
  const local = getLocalAuditLogs();
  try {
    const { data, error } = await supabase
      .from('security_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    if (!error && data && data.length > 0) {
      const merged = new Map<string, SecurityLog>();
      for (const s of local) merged.set(s.id, s);
      for (const s of data as SecurityLog[]) merged.set(s.id, s);
      return Array.from(merged.values()).sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
    }
  } catch {
    // fallback
  }
  return local;
}

export async function checkLoginLockout(email: string): Promise<{ locked: boolean; remainingMinutes: number; failedCount: number }> {
  const cleanEmail = email.trim().toLowerCase();
  const settings = await getStoreSettings();
  const maxAttempts = settings.lockout_max_attempts || 5;
  const lockoutMinutes = settings.lockout_minutes || 15;
  const cutoffIso = new Date(Date.now() - lockoutMinutes * 60 * 1000).toISOString();

  try {
    const { data, error } = await supabase
      .from('login_attempts')
      .select('success, created_at')
      .eq('email', cleanEmail)
      .gte('created_at', cutoffIso)
      .order('created_at', { ascending: false })
      .limit(20);

    if (!error && data) {
      let consecutiveFails = 0;
      let latestFailTime = 0;
      for (const row of data) {
        if (row.success) break;
        consecutiveFails++;
        if (!latestFailTime) latestFailTime = new Date(row.created_at).getTime();
      }
      if (consecutiveFails >= maxAttempts && latestFailTime) {
        const unlockAt = latestFailTime + lockoutMinutes * 60 * 1000;
        const remainingMinutes = Math.max(1, Math.ceil((unlockAt - Date.now()) / 60000));
        return { locked: true, remainingMinutes, failedCount: consecutiveFails };
      }
      return { locked: false, remainingMinutes: 0, failedCount: consecutiveFails };
    }
  } catch {
    // ignore before migration
  }
  return { locked: false, remainingMinutes: 0, failedCount: 0 };
}

export async function recordLoginAttempt(
  email: string,
  success: boolean,
  reason: string = ''
): Promise<{ lockedNow: boolean; failedCount: number }> {
  const cleanEmail = email.trim().toLowerCase();
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 140) : 'server';

  try {
    await supabase.from('login_attempts').insert({
      id: `la-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      email: cleanEmail,
      success,
      reason: reason || (success ? 'Authenticated' : 'Invalid credentials'),
      user_agent: ua,
      created_at: new Date().toISOString(),
    });

    if (success) {
      await supabase.from('security_logs').insert({
        id: `sl-${Date.now()}`,
        event: 'AUTH_SIGN_IN',
        actor_email: cleanEmail,
        severity: 'info',
        detail: 'Successful authentication',
      });
      return { lockedNow: false, failedCount: 0 };
    }

    const status = await checkLoginLockout(cleanEmail);
    if (status.locked) {
      await supabase.from('security_logs').insert({
        id: `sl-${Date.now()}`,
        event: '5_STRIKE_LOCKOUT',
        actor_email: cleanEmail,
        severity: 'critical',
        detail: `Account locked for ${status.remainingMinutes} min after ${status.failedCount} failed login attempts.`,
      });
      return { lockedNow: true, failedCount: status.failedCount };
    }
    return { lockedNow: false, failedCount: status.failedCount };
  } catch {
    return { lockedNow: false, failedCount: 0 };
  }
}

export async function unlockEmailLockout(email: string): Promise<void> {
  const cleanEmail = email.trim().toLowerCase();
  await supabase.from('login_attempts').delete().eq('email', cleanEmail).eq('success', false);
  await supabase.from('security_logs').insert({
    id: `sl-${Date.now()}`,
    event: 'LOCKOUT_CLEARED',
    actor_email: cleanEmail,
    severity: 'warning',
    detail: 'Manager cleared 5-strike lockout manually.',
  });
}

// --- 9. 3-YEAR BI OLAP DATASET (2024-2026) & ANALYTICS ---
export interface BiFactRow {
  id: string;
  orderNumber: string;
  date: string;
  year: number;
  quarter: string;
  month: string;
  product: string;
  category: string;
  region: string;
  province: string;
  customer: string;
  tier: string;
  payment: string;
  qty: number;
  sales: number;
  profit: number;
  discount: number;
  returns: number;
  damaged: number;
}

const REGION_MAP: Record<string, string> = {
  'Metro Manila': 'NCR',
  'Cavite': 'Luzon',
  'Laguna': 'Luzon',
  'Rizal': 'Luzon',
  'Bulacan': 'Luzon',
  'Pampanga': 'Luzon',
  'Batangas': 'Luzon',
  'Benguet': 'Luzon',
  'Palawan': 'Luzon',
  'Cebu': 'Visayas',
  'Iloilo': 'Visayas',
  'Negros Occidental': 'Visayas',
  'Davao del Sur': 'Mindanao',
  'Misamis Oriental': 'Mindanao',
  'Zamboanga del Sur': 'Mindanao',
};

export async function buildThreeYearBiFacts(): Promise<BiFactRow[]> {
  const [orders, products] = await Promise.all([
    getOrders(),
    getProducts({ includeDrafts: true, limit: 100 }).then((r) => r.items),
  ]);

  const rows: BiFactRow[] = [];

  // 1) Map live orders into 2026 BI facts
  for (const o of orders) {
    if (o.status === 'cancelled' || o.status === 'refunded') continue;
    const d = o.order_date || '2026-11-01';
    const [yStr, mStr] = d.split('-');
    const year = Number(yStr) || 2026;
    const monthNum = Number(mStr) || 1;
    const quarter = `${year}-Q${Math.ceil(monthNum / 3)}`;
    const month = `${year}-${String(monthNum).padStart(2, '0')}`;
    const region = REGION_MAP[o.province] || 'Luzon';
    const tier = o.total >= 8000 ? 'Plum' : o.total >= 4500 ? 'Rose' : 'Blush';

    for (let i = 0; i < o.items.length; i++) {
      const it = o.items[i];
      const prod = products.find((p) => p.slug === it.product_slug || p.id === it.product_id);
      const unitCost = prod ? getProductCost(prod) : Math.round(it.unit_price * 0.42);
      const sales = it.line_total;
      const profit = Math.max(0, sales - unitCost * it.quantity);
      rows.push({
        id: `${o.id}-${i}`,
        orderNumber: o.order_number,
        date: d,
        year,
        quarter,
        month,
        product: it.name,
        category: it.category.charAt(0).toUpperCase() + it.category.slice(1),
        region,
        province: o.province,
        customer: o.customer_name,
        tier,
        payment: o.payment_method.replace(/_/g, ' '),
        qty: it.quantity,
        sales,
        profit,
        discount: prod?.compare_at_price ? Math.max(0, (prod.compare_at_price - it.unit_price) * it.quantity) : 0,
        returns: 0,
        damaged: 0,
      });
    }
  }

  // 2) Add deterministic 2024 & 2025 historical baseline for true 3-year 2024-2026 BI comparisons
  const cats = ['Clothing', 'Bottoms', 'Bags', 'Footwear', 'Jewelry'];
  const sampleProds = ['Amara Linen Slip Dress', 'Elowen Wide-Leg Trouser', 'Margot Woven Tote', 'Noemi Suede Mules', 'Celeste Pearl Hoops'];
  const regs = ['NCR', 'Luzon', 'Visayas', 'Mindanao'];
  const tiers = ['Blush', 'Rose', 'Plum'];
  const pays = ['cash on delivery', 'e wallet', 'card', 'bank transfer'];
  const custs = ['Sofia Araneta', 'Camille Soriano', 'Bianca Elizalde', 'Tessa Marfori', 'Mikaela Santos'];

  for (const yr of [2024, 2025]) {
    const scale = yr === 2024 ? 0.68 : 0.85;
    for (let m = 1; m <= 12; m++) {
      for (let k = 0; k < 3; k++) {
        const idx = (yr + m + k) % 5;
        const qty = 1 + ((m + k) % 3);
        const unit = [4280, 3980, 5400, 4490, 1880][idx];
        const sales = Math.round(unit * qty * scale);
        const profit = Math.round(sales * 0.56);
        const mPad = String(m).padStart(2, '0');
        rows.push({
          id: `hist-${yr}-${m}-${k}`,
          orderNumber: `FT-${yr}${mPad}${k}`,
          date: `${yr}-${mPad}-15`,
          year: yr,
          quarter: `${yr}-Q${Math.ceil(m / 3)}`,
          month: `${yr}-${mPad}`,
          product: sampleProds[idx],
          category: cats[idx],
          region: regs[(m + k) % regs.length],
          province: ['Metro Manila', 'Cavite', 'Cebu', 'Davao del Sur'][(m + k) % 4],
          customer: custs[(m + k) % custs.length],
          tier: tiers[(m + k) % tiers.length],
          payment: pays[(m + k) % pays.length],
          qty,
          sales,
          profit,
          discount: idx === 0 ? Math.round(sales * 0.08) : 0,
          returns: (m + k) % 11 === 0 ? 1 : 0,
          damaged: (m + k) % 19 === 0 ? 1 : 0,
        });
      }
    }
  }

  return rows;
}

// --- 10. TOPBAR SYSTEM EMAIL OUTBOX, MOP VERIFICATION, VISIBILITY & HQ RESTOCK ---
const SEED_EMAILS: SystemEmail[] = [
  {
    id: 'em-seed-1',
    category: 'Order Confirmation',
    recipient: 'sofia.araneta@gmail.com',
    subject: 'Order FT-98104 Confirmed — fitte Manila',
    preview: 'Thank you for your order of Amara Linen Slip Dress (₱4,280). Dispatching within 1–2 business days.',
    status: 'Dispatched',
    unread: true,
    created_at: '2026-12-15T10:20:00Z',
  },
  {
    id: 'em-seed-2',
    category: 'Payment Verification',
    recipient: 'bea.valdes@studio.ph',
    subject: 'GCash Payment Verified — Order FT-43629',
    preview: 'Your ₱6,480 GCash transfer for Cove Leather Shoulder Bag has been verified and queued for atelier packing.',
    status: 'Dispatched',
    unread: true,
    created_at: '2026-12-14T16:45:00Z',
  },
  {
    id: 'em-seed-3',
    category: 'HQ PO Clearance',
    recipient: 'jadericsaldua.fitte@stg.ph',
    subject: 'Superadmin HQ Supplier PO #PO-2026-041 Cleared',
    preview: 'HQ cleared restock clearance of 20 pcs Amara Linen Slip Dress (FIT-101) for Manila Atelier receiving.',
    status: 'Cleared',
    unread: true,
    created_at: '2026-12-13T09:15:00Z',
  },
  {
    id: 'em-seed-4',
    category: 'Password Reset',
    recipient: 'camille.soriano@example.com',
    subject: 'Reset your fitte password',
    preview: 'One-time secure password reset link dispatched to your registered client email.',
    status: 'Dispatched',
    unread: false,
    created_at: '2026-12-12T14:05:00Z',
  },
];

export function getSystemEmails(): SystemEmail[] {
  return readLs<SystemEmail[]>(LS_EMAILS, SEED_EMAILS);
}

export function logSystemEmail(input: Omit<SystemEmail, 'id' | 'created_at' | 'unread'> & { unread?: boolean }): SystemEmail {
  const entry: SystemEmail = {
    ...input,
    id: `em-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    unread: input.unread ?? true,
    created_at: new Date().toISOString(),
  };
  const next = [entry, ...getSystemEmails()].slice(0, 60);
  writeLs(LS_EMAILS, next);
  emitStudioNotify();
  return entry;
}

export function markAllEmailsRead(): SystemEmail[] {
  const next = getSystemEmails().map((e) => ({ ...e, unread: false }));
  writeLs(LS_EMAILS, next);
  emitStudioNotify();
  return next;
}

const SEED_HQ_NOTES: HqRestockNote[] = [
  {
    id: 'hqn-1',
    product_id: 'prod-7',
    product_name: 'Cove Leather Shoulder Bag',
    sku: 'FIT-107',
    need_qty: 18,
    note: 'Urgent restock for Metro Manila Q4 weekend atelier replenishment (low stock 9 pcs).',
    status: 'Cleared',
    hq_reply: 'PO #PO-2026-048 Cleared by Superadmin HQ — supplier batch en route.',
    created_at: '2026-12-12T10:00:00Z',
    updated_at: '2026-12-13T09:15:00Z',
  },
];

export function getHqRestockNotes(): HqRestockNote[] {
  return readLs<HqRestockNote[]>(LS_HQ_RESTOCK, SEED_HQ_NOTES);
}

export async function sendHqRestockNote(input: {
  product: Product;
  needQty: number;
  note: string;
}): Promise<HqRestockNote> {
  const sku = getProductSku(input.product);
  const now = new Date().toISOString();
  const entry: HqRestockNote = {
    id: `hqn-${Date.now()}`,
    product_id: input.product.id,
    product_name: input.product.name,
    sku,
    need_qty: input.needQty,
    note: input.note.trim(),
    status: 'Pending',
    created_at: now,
    updated_at: now,
  };
  const next = [entry, ...getHqRestockNotes()];
  writeLs(LS_HQ_RESTOCK, next);

  // Push live to Superadmin HQ stg_stock_movements (and org_restock_notes if present)
  try {
    await superadminSupabase.from('org_restock_notes').upsert({
      id: entry.id,
      org: SUPERADMIN_ORG,
      product_id: toSuperadminProductId(input.product.id),
      product_name: input.product.name,
      sku,
      need_qty: input.needQty,
      note: entry.note,
      status: 'Pending',
      created_at: now,
    });
  } catch {
    // table optional on HQ
  }

  try {
    await superadminSupabase.from('stg_stock_movements').insert({
      id: `mv-hqreq-${Date.now()}`,
      date: now.slice(0, 10),
      timestamp: new Date().toTimeString().slice(0, 8),
      product_id: toSuperadminProductId(input.product.id),
      product: input.product.name,
      org: SUPERADMIN_ORG,
      delta: input.needQty,
      reason: 'HQ Restock Request',
      ref: entry.id.toUpperCase(),
    });
  } catch {
    // ignore
  }

  recordAdminAuditEvent('HQ_RESTOCK_NOTIFY', 'jadericsaldua.fitte@stg.ph', `Sent restock request for ${input.product.name} (${input.needQty} pcs)`, 'info');
  emitStudioNotify();
  return entry;
}

export async function checkHqRestockReplies(): Promise<{ notes: HqRestockNote[]; clearedCount: number }> {
  const current = getHqRestockNotes();
  let clearedCount = 0;

  // Progress Pending -> Supplier Contacted -> Cleared + sync HQ org_restock_notes if available
  let hqMap = new Map<string, { status: HqRestockNote['status']; hq_reply?: string }>();
  try {
    const { data } = await superadminSupabase
      .from('org_restock_notes')
      .select('id, status, hq_reply')
      .eq('org', SUPERADMIN_ORG);
    if (data) {
      for (const r of data as { id: string; status: HqRestockNote['status']; hq_reply?: string }[]) {
        hqMap.set(r.id, r);
      }
    }
  } catch {
    // optional
  }

  const next = current.map((n) => {
    const remote = hqMap.get(n.id);
    let nextStatus = remote?.status || n.status;
    let nextReply = remote?.hq_reply || n.hq_reply;

    if (!remote) {
      if (n.status === 'Pending') {
        nextStatus = 'Supplier Contacted';
        nextReply = 'Superadmin HQ forwarded request to Manila partner atelier.';
      } else if (n.status === 'Supplier Contacted') {
        nextStatus = 'Cleared';
        nextReply = `PO Clearance approved by HQ for ${n.need_qty} pcs ${n.sku}.`;
      }
    }

    if (nextStatus === 'Cleared' && n.status !== 'Cleared') {
      clearedCount++;
      logSystemEmail({
        category: 'HQ PO Clearance',
        recipient: 'jadericsaldua.fitte@stg.ph',
        subject: `Superadmin HQ Supplier PO Cleared — ${n.product_name} (${n.sku})`,
        preview: nextReply || `Approved ${n.need_qty} pcs replenishment batch.`,
        status: 'Cleared',
      });
    }
    return { ...n, status: nextStatus, hq_reply: nextReply, updated_at: new Date().toISOString() };
  });

  writeLs(LS_HQ_RESTOCK, next);
  emitStudioNotify();
  return { notes: next, clearedCount };
}

const SEED_ARCHIVES: ArchiveReturnRequest[] = [
  {
    id: 'ar-2026-1',
    order_number: 'FT-71829',
    buyer_name: 'Camille Soriano',
    email: 'camille.soriano@example.com',
    phone: '+63 917 884 1122',
    address: 'Unit 14B Salcedo Village, Makati, Metro Manila',
    product_name: 'Amara Linen Slip Dress',
    sku: 'FIT-101',
    year: 2026,
    month: 12,
    timestamp: '2026-12-10T10:15:00Z',
    reason: 'Size exchange requested (S -> M), unworn with atelier linen tags attached.',
    kind: 'return',
    amount: 4280,
    status: 'Pending',
  },
  {
    id: 'ar-2025-2',
    order_number: 'FT-2025091',
    buyer_name: 'Sofia Araneta',
    email: 'sofia.araneta@gmail.com',
    phone: '+63 918 512 9001',
    address: '82 Forbes Park, Makati, Metro Manila',
    product_name: 'Lune Suede Mule',
    sku: 'FIT-108',
    year: 2025,
    month: 9,
    timestamp: '2025-09-18T14:20:00Z',
    reason: 'Swapped EU 37 to EU 38 after indoor try-on.',
    kind: 'return',
    amount: 4880,
    status: 'Resolved',
  },
  {
    id: 'ar-2024-3',
    order_number: 'FT-2024062',
    buyer_name: 'Bianca Elizalde',
    email: 'bianca.e@example.com',
    phone: '+63 917 302 4410',
    address: 'Legaspi Village, Makati, Metro Manila',
    product_name: 'Adele Woven Tote',
    sku: 'FIT-106',
    year: 2024,
    month: 6,
    timestamp: '2024-06-15T11:30:00Z',
    reason: 'Minor raffia weave fray at handle stitching.',
    kind: 'return',
    amount: 3880,
    status: 'Resolved',
  },
  {
    id: 'rf-2026-1',
    order_number: 'FT-68204',
    buyer_name: 'Nina Alcaraz',
    email: 'nina.alcaraz@example.com',
    phone: '+63 922 778 2231',
    address: 'Banilad, Cebu City, Cebu',
    product_name: 'Lune Suede Mule',
    sku: 'FIT-108',
    year: 2026,
    month: 12,
    timestamp: '2026-12-08T16:40:00Z',
    reason: 'Heel scuff spotted upon opening courier box — requesting full GCash refund.',
    kind: 'refund',
    amount: 4880,
    status: 'Pending',
  },
  {
    id: 'rf-2025-2',
    order_number: 'FT-2025110',
    buyer_name: 'Mika Santos',
    email: 'mika.santos@gmail.com',
    phone: '+63 920 119 8833',
    address: 'San Agustin, Malolos, Bulacan',
    product_name: 'Juno Pleated Mini Skirt',
    sku: 'FIT-105',
    year: 2025,
    month: 11,
    timestamp: '2025-11-15T09:10:00Z',
    reason: 'Duplicate card authorization canceled.',
    kind: 'refund',
    amount: 2980,
    status: 'Refunded',
  },
];

export function getArchiveRequests(): ArchiveReturnRequest[] {
  return readLs<ArchiveReturnRequest[]>(LS_ARCHIVES, SEED_ARCHIVES);
}

export async function markSaleReturnedInHq(orderNumber: string): Promise<void> {
  try {
    await superadminSupabase
      .from('stg_sales_facts')
      .update({ returned: true })
      .eq('order_number', orderNumber)
      .eq('org', SUPERADMIN_ORG);
  } catch {
    // best-effort HQ sync
  }
  try {
    await supabase
      .from('stg_sales_facts')
      .update({ returned: true })
      .eq('order_number', orderNumber);
  } catch {
    // best-effort Org sync
  }
}

export async function updateArchiveRequestStatus(
  id: string,
  status: ArchiveReturnRequest['status']
): Promise<ArchiveReturnRequest[]> {
  const list = getArchiveRequests();
  const target = list.find((r) => r.id === id);
  const next = list.map((r) => (r.id === id ? { ...r, status } : r));
  writeLs(LS_ARCHIVES, next);

  if (target && (status === 'Resolved' || status === 'Refunded')) {
    await markSaleReturnedInHq(target.order_number);
    recordAdminAuditEvent(
      status === 'Refunded' ? 'REFUND_APPROVED' : 'RETURN_RESOLVED',
      'jadericsaldua.fitte@stg.ph',
      `${status} request for ${target.order_number} (${target.product_name}) synced to HQ stg_sales_facts.`,
      'info'
    );
  }
  emitStudioNotify();
  return next;
}

export function getVerifiedMops(): Record<string, 'verified' | 'rejected'> {
  return readLs<Record<string, 'verified' | 'rejected'>>(LS_VERIFIED_MOPS, {});
}

export function setOrderMopStatus(orderId: string, state: 'verified' | 'rejected') {
  const map = getVerifiedMops();
  map[orderId] = state;
  writeLs(LS_VERIFIED_MOPS, map);
  emitStudioNotify();
}

export function getHiddenProductIds(): string[] {
  return readLs<string[]>(LS_VISIBILITY, []);
}

export function setProductHiddenLocal(productId: string, hidden: boolean) {
  const set = new Set(getHiddenProductIds());
  if (hidden) set.add(productId);
  else set.delete(productId);
  writeLs(LS_VISIBILITY, Array.from(set));
}

export async function recordAdminAuditEvent(
  event: string,
  actorEmail: string,
  detail: string,
  severity: SecurityLog['severity'] = 'info'
): Promise<void> {
  const row: SecurityLog = {
    id: `sl-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    event,
    actor_email: actorEmail,
    severity,
    detail,
    created_at: new Date().toISOString(),
  };
  const existing = readLs<SecurityLog[]>(LS_AUDIT, SEED_SECURITY_LOGS);
  writeLs(LS_AUDIT, [row, ...existing].slice(0, 120));
  try {
    await supabase.from('security_logs').insert(row);
  } catch {
    // local audit preserved
  }
  emitStudioNotify();
}

export function getLocalAuditLogs(): SecurityLog[] {
  return readLs<SecurityLog[]>(LS_AUDIT, SEED_SECURITY_LOGS);
}

export function getLocalSettings(): StoreSettings | null {
  return readLs<StoreSettings | null>(LS_SETTINGS, null);
}

export function saveLocalSettings(s: StoreSettings) {
  writeLs(LS_SETTINGS, s);
}
