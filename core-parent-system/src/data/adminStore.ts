import { supabase } from '../lib/supabase';
import { getOrgSupabase } from '../lib/orgSupabases';

export type OrgKey = "She's That Girl Co." | 'Poise on Paper' | 'Allure' | 'Fitte';
export type HouseFilter = 'All Houses' | 'Poise on Paper' | 'Allure' | 'Fitte';
export type AccountStatus = 'active' | 'on_hold' | 'banned' | 'locked';

export interface ProductItem {
  id: string;
  sku: string;
  name: string;
  org: 'Poise on Paper' | 'Allure' | 'Fitte';
  category: string;
  unitPrice: number;
  unitCost: number;
  stock: number;
  reorderPoint: number;
  source?: 'Core' | 'Org Sync';
  addedAt?: string;
}

export interface SalesFactRow {
  id: string;
  orderNumber: string;
  date: string; // YYYY-MM-DD
  timestamp: string; // HH:MM:SS
  year: 2024 | 2025 | 2026;
  quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4';
  month: number; // 1..12
  monthLabel: string;
  org: 'Poise on Paper' | 'Allure' | 'Fitte';
  productId: string;
  product: string;
  category: string;
  region: string;
  city: string;
  customer: string;
  segment: 'VIP Patron' | 'Returning' | 'First-Time';
  paymentMethod: 'GCash' | 'Bank Transfer' | 'Credit Card' | 'Cash on Delivery';
  qty: number;
  unitPrice: number;
  discount: number;
  cost: number;
  grossSales: number;
  netRevenue: number;
  profit: number;
  returned: boolean;
}

export interface StockMovement {
  id: string;
  date: string;
  timestamp: string;
  productId: string;
  product: string;
  org: 'Poise on Paper' | 'Allure' | 'Fitte';
  delta: number;
  reason: 'Sale' | 'Restock' | 'Return' | 'Adjustment' | 'Damage';
  ref: string;
}

export interface DamageRecord {
  id: string;
  date: string;
  timestamp: string;
  productId: string;
  product: string;
  org: 'Poise on Paper' | 'Allure' | 'Fitte';
  qty: number;
  lossAmount: number;
  reason: string;
  reportedBy: string;
}

export interface OrgAccount {
  id: string;
  name: string;
  email: string;
  org: OrgKey;
  role: 'Superadmin' | 'House Director' | 'Operations Manager' | 'Inventory Lead' | 'Atelier Staff';
  passwordHash: string;
  status: AccountStatus;
  failedAttempts: number;
  lockedUntil: string | null;
  lastLogin: string;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  date: string;
  timestamp: string;
  actor: string;
  org: OrgKey;
  action: string;
  detail: string;
  category: 'Auth' | 'Account' | 'Order' | 'Inventory' | 'OLAP' | 'ETL' | 'Inquiry' | 'Settings';
}

export interface AuthAttemptLog {
  id: string;
  date: string;
  timestamp: string;
  email: string;
  org: OrgKey;
  status: 'Success' | 'Failed' | 'Locked Out' | 'Logged Out';
  reason: string;
  ip: string;
}

export interface DirectInquiry {
  id: string;
  name: string;
  email: string;
  house: HouseFilter;
  piece?: string;
  note: string;
  date: string;
  timestamp: string;
  status: 'New' | 'Replied' | 'Archived';
}

export interface StoreSettings {
  maxLoginAttempts: number;
  lockoutHours: number;
  mfaRequired: boolean;
  autoNightlyEtl: boolean;
  defaultCurrency: string;
  taxRatePct: number;
  houseEmail: string;
}

export interface Supplier {
  id: string;
  name: string;
  org: 'Poise on Paper' | 'Allure' | 'Fitte';
  specialty: string;
  location: string;
  phone: string;
  email: string;
  website?: string;
  leadTimeDays: number;
  moq: number;
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  date: string;
  timestamp: string;
  org: 'Poise on Paper' | 'Allure' | 'Fitte';
  supplierId: string;
  supplierName: string;
  productId: string;
  product: string;
  qty: number;
  unitCost: number;
  totalCost: number;
  note?: string;
  status: 'Ordered' | 'Received';
}

export interface RestockRequest {
  id: string;
  date: string;
  timestamp: string;
  org: 'Poise on Paper' | 'Allure' | 'Fitte';
  requestedBy: string;
  productId: string;
  product: string;
  currentStock: number;
  requestedQty: number;
  note: string;
  status: 'Pending' | 'Supplier Contacted' | 'Cleared & Delivery Scheduled';
  supplierId?: string;
  supplierName?: string;
  poNumber?: string;
  adminReply?: string;
  notifiedBackAt?: string;
}

export const SAFETY_PIN = String(import.meta.env.VITE_ADMIN_SAFETY_PIN || '');
const STORAGE_KEY = 'stg_superadmin_bi_v1';
const SESSION_KEY = 'stg_admin_session';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function nowParts(): { date: string; timestamp: string; full: string } {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return {
    date: `${yyyy}-${mm}-${dd}`,
    timestamp: `${hh}:${mi}:${ss}`,
    full: `${yyyy}-${mm}-${dd} ${hh}:${mi}:${ss}`,
  };
}

const INITIAL_PRODUCTS: ProductItem[] = [
  { id: 'p1', sku: 'POP-001', name: 'The Morning Pages', org: 'Poise on Paper', category: 'Journal', unitPrice: 1450, unitCost: 520, stock: 34, reorderPoint: 15 },
  { id: 'p2', sku: 'POP-002', name: 'Marginalia No. 1', org: 'Poise on Paper', category: 'Pen', unitPrice: 2200, unitCost: 780, stock: 9, reorderPoint: 12 },
  { id: 'p3', sku: 'POP-003', name: 'The Keepsake Box', org: 'Poise on Paper', category: 'Archive', unitPrice: 1850, unitCost: 650, stock: 22, reorderPoint: 10 },
  { id: 'p4', sku: 'POP-004', name: 'Quiet Hours', org: 'Poise on Paper', category: 'Correspondence', unitPrice: 980, unitCost: 310, stock: 41, reorderPoint: 15 },
  { id: 'p5', sku: 'ALL-001', name: 'First Light', org: 'Allure', category: 'Face oil', unitPrice: 1950, unitCost: 610, stock: 27, reorderPoint: 14 },
  { id: 'p6', sku: 'ALL-002', name: 'Veil', org: 'Allure', category: 'Lipstick', unitPrice: 1350, unitCost: 420, stock: 7, reorderPoint: 15 },
  { id: 'p7', sku: 'ALL-003', name: 'Hourglass', org: 'Allure', category: 'Parfum', unitPrice: 3600, unitCost: 1120, stock: 19, reorderPoint: 10 },
  { id: 'p8', sku: 'ALL-004', name: 'Cold Cream No. 7', org: 'Allure', category: 'Cleansing balm', unitPrice: 1650, unitCost: 540, stock: 29, reorderPoint: 12 },
  { id: 'p9', sku: 'FIT-001', name: 'The Sculpt Blazer', org: 'Fitte', category: 'Tailoring', unitPrice: 6800, unitCost: 2650, stock: 8, reorderPoint: 10 },
  { id: 'p10', sku: 'FIT-002', name: 'Second Skin Slip', org: 'Fitte', category: 'Silk', unitPrice: 4900, unitCost: 1820, stock: 16, reorderPoint: 8 },
  { id: 'p11', sku: 'FIT-003', name: 'The Atelier Tote', org: 'Fitte', category: 'Leather', unitPrice: 7400, unitCost: 2890, stock: 11, reorderPoint: 8 },
  { id: 'p12', sku: 'FIT-004', name: 'The Column Heel', org: 'Fitte', category: 'Shoes', unitPrice: 5400, unitCost: 2100, stock: 6, reorderPoint: 10 },
];

const REGIONS = [
  { region: 'Negros Occidental', city: 'Bacolod City' },
  { region: 'Metro Manila', city: 'Makati' },
  { region: 'Central Visayas', city: 'Cebu City' },
  { region: 'Western Visayas', city: 'Iloilo City' },
  { region: 'Davao Region', city: 'Davao City' },
];

const CUSTOMERS = [
  { name: 'Camille Villanueva', segment: 'VIP Patron' as const },
  { name: 'Beatriz Lacson', segment: 'VIP Patron' as const },
  { name: 'Sofia Montelibano', segment: 'Returning' as const },
  { name: 'Gabriela Araneta', segment: 'Returning' as const },
  { name: 'Isabel Gustilo', segment: 'VIP Patron' as const },
  { name: 'Clarisse Ledesma', segment: 'First-Time' as const },
  { name: 'Mariana Lizares', segment: 'Returning' as const },
  { name: 'Noemi Yulo', segment: 'First-Time' as const },
];

const PAYMENTS: SalesFactRow['paymentMethod'][] = [
  'GCash',
  'Credit Card',
  'Bank Transfer',
  'Cash on Delivery',
];

function buildThreeYearSales(): SalesFactRow[] {
  const rows: SalesFactRow[] = [];
  const years: (2024 | 2025 | 2026)[] = [2024, 2025, 2026];
  let seq = 1001;

  years.forEach((year, yIdx) => {
    for (let m = 1; m <= 12; m++) {
      // 6 orders per month across the 3 orgs (216 total 3-year transactions)
      for (let slot = 0; slot < 6; slot++) {
        const prod = INITIAL_PRODUCTS[(m * 3 + slot * 2 + yIdx) % INITIAL_PRODUCTS.length];
        const geo = REGIONS[(m + slot + yIdx) % REGIONS.length];
        const cust = CUSTOMERS[(m * 2 + slot + yIdx) % CUSTOMERS.length];
        const pay = PAYMENTS[(m + slot * 3) % PAYMENTS.length];
        const qty = 1 + ((m + slot + yIdx) % 3);
        const yearScale = yIdx === 0 ? 0.9 : yIdx === 1 ? 1.0 : 1.12;
        const unitPrice = Math.round(prod.unitPrice * yearScale);
        const grossSales = unitPrice * qty;
        const discount = (m + slot) % 4 === 0 ? Math.round(grossSales * 0.08) : 0;
        const netRevenue = grossSales - discount;
        const cost = prod.unitCost * qty;
        const returned = (seq % 23 === 0);
        const profit = returned ? -Math.round(cost * 0.25) : netRevenue - cost;
        const day = String(Math.min(28, 3 + slot * 4)).padStart(2, '0');
        const mm = String(m).padStart(2, '0');
        const quarter = (`Q${Math.ceil(m / 3)}` as SalesFactRow['quarter']);
        const hr = String(9 + ((slot * 2 + m) % 9)).padStart(2, '0');
        const mn = String((slot * 13 + m * 7) % 60).padStart(2, '0');
        const sc = String((seq * 11) % 60).padStart(2, '0');

        rows.push({
          id: `sf-${seq}`,
          orderNumber: `STG-${year}-${seq}`,
          date: `${year}-${mm}-${day}`,
          timestamp: `${hr}:${mn}:${sc}`,
          year,
          quarter,
          month: m,
          monthLabel: MONTH_NAMES[m - 1],
          org: prod.org,
          productId: prod.id,
          product: prod.name,
          category: prod.category,
          region: geo.region,
          city: geo.city,
          customer: cust.name,
          segment: cust.segment,
          paymentMethod: pay,
          qty,
          unitPrice,
          discount,
          cost,
          grossSales,
          netRevenue,
          profit,
          returned,
        });
        seq++;
      }
    }
  });
  return rows.reverse(); // newest first
}

const INITIAL_ACCOUNTS: OrgAccount[] = [
  {
    id: 'acc-cindy',
    name: 'Cindy Mae Tabusares',
    email: 'cindytabusares.admin@stg.ph',
    org: "She's That Girl Co.",
    role: 'Superadmin',
    passwordHash: 'env-managed',
    status: 'active',
    failedAttempts: 0,
    lockedUntil: null,
    lastLogin: '2026-12-13 10:48:00',
    createdAt: '2026-12-13',
  },
  {
    id: 'acc-super',
    name: 'Angelie (Executive)',
    email: 'admin@shesthatgirlco.com',
    org: "She's That Girl Co.",
    role: 'Superadmin',
    passwordHash: 'env-managed',
    status: 'active',
    failedAttempts: 0,
    lockedUntil: null,
    lastLogin: '2026-12-12 15:10:00',
    createdAt: '2024-01-15',
  },
  {
    id: 'acc-pop-1',
    name: 'Clara Reyes',
    email: 'clara@poiseonpaper.ph',
    org: 'Poise on Paper',
    role: 'House Director',
    passwordHash: 'env-managed',
    status: 'active',
    failedAttempts: 0,
    lockedUntil: null,
    lastLogin: '2026-12-12 09:42:11',
    createdAt: '2024-03-04',
  },
  {
    id: 'acc-pop-2',
    name: 'Marco Villanueva',
    email: 'bindery@poiseonpaper.ph',
    org: 'Poise on Paper',
    role: 'Inventory Lead',
    passwordHash: 'env-managed',
    status: 'locked',
    failedAttempts: 3,
    lockedUntil: '2026-12-12 18:15:00',
    lastLogin: '2026-12-11 16:05:30',
    createdAt: '2025-02-11',
  },
  {
    id: 'acc-all-1',
    name: 'Elena Lim',
    email: 'elena@allurebeauty.ph',
    org: 'Allure',
    role: 'House Director',
    passwordHash: 'env-managed',
    status: 'active',
    failedAttempts: 0,
    lockedUntil: null,
    lastLogin: '2026-12-12 11:18:45',
    createdAt: '2024-04-19',
  },
  {
    id: 'acc-all-2',
    name: 'Trisha Gomez',
    email: 'lab@allurebeauty.ph',
    org: 'Allure',
    role: 'Operations Manager',
    passwordHash: 'env-managed',
    status: 'on_hold',
    failedAttempts: 1,
    lockedUntil: null,
    lastLogin: '2026-12-08 14:22:09',
    createdAt: '2025-06-22',
  },
  {
    id: 'acc-fit-1',
    name: 'Bianca Soriano',
    email: 'bianca@fittestudio.ph',
    org: 'Fitte',
    role: 'House Director',
    passwordHash: 'env-managed',
    status: 'active',
    failedAttempts: 0,
    lockedUntil: null,
    lastLogin: '2026-12-12 13:04:51',
    createdAt: '2024-05-10',
  },
  {
    id: 'acc-fit-2',
    name: 'Carlo Mendoza',
    email: 'atelier-temp@fittestudio.ph',
    org: 'Fitte',
    role: 'Atelier Staff',
    passwordHash: 'env-managed',
    status: 'banned',
    failedAttempts: 3,
    lockedUntil: '2026-12-12 20:00:00',
    lastLogin: '2026-11-30 10:12:00',
    createdAt: '2025-09-01',
  },
];

const INITIAL_ACTIVITY_LOGS: ActivityLog[] = [
  { id: 'act-1', date: '2026-12-12', timestamp: '15:10:00', actor: 'admin@shesthatgirlco.com', org: "She's That Girl Co.", action: 'Session Started', detail: 'Superadmin logged into House Administration portal', category: 'Auth' },
  { id: 'act-2', date: '2026-12-12', timestamp: '13:05:14', actor: 'bianca@fittestudio.ph', org: 'Fitte', action: 'Updated Pattern Stock', detail: 'Adjusted The Sculpt Blazer stock threshold to 10 units', category: 'Inventory' },
  { id: 'act-3', date: '2026-12-12', timestamp: '11:20:40', actor: 'elena@allurebeauty.ph', org: 'Allure', action: 'Reviewed Batch Log', detail: 'Checked Cold Cream No. 7 batch yield & QC report', category: 'ETL' },
  { id: 'act-4', date: '2026-12-12', timestamp: '09:44:02', actor: 'clara@poiseonpaper.ph', org: 'Poise on Paper', action: 'Confirmed Pressing Proof', detail: 'Updated The Morning Pages 120gsm stock count (+20)', category: 'Inventory' },
  { id: 'act-5', date: '2026-12-11', timestamp: '17:55:21', actor: 'admin@shesthatgirlco.com', org: "She's That Girl Co.", action: 'Session Ended', detail: 'Superadmin logged out cleanly', category: 'Auth' },
  { id: 'act-6', date: '2026-12-11', timestamp: '16:12:08', actor: 'bindery@poiseonpaper.ph', org: 'Poise on Paper', action: 'Account Locked', detail: '3 consecutive failed password checks triggered 5-hour lock', category: 'Auth' },
];

const INITIAL_AUTH_LOGS: AuthAttemptLog[] = [
  { id: 'auth-1', date: '2026-12-12', timestamp: '15:10:00', email: 'admin@shesthatgirlco.com', org: "She's That Girl Co.", status: 'Success', reason: 'Valid executive credentials', ip: '192.168.1.14' },
  { id: 'auth-2', date: '2026-12-12', timestamp: '13:04:51', email: 'bianca@fittestudio.ph', org: 'Fitte', status: 'Success', reason: 'Verified House Director sign-in', ip: '192.168.1.41' },
  { id: 'auth-3', date: '2026-12-12', timestamp: '12:41:09', email: 'unknown@guest.net', org: "She's That Girl Co.", status: 'Locked Out', reason: '3 failed attempts — 5h lockout active', ip: '203.177.41.9' },
  { id: 'auth-4', date: '2026-12-11', timestamp: '16:12:08', email: 'bindery@poiseonpaper.ph', org: 'Poise on Paper', status: 'Locked Out', reason: '3 wrong passkeys — locked 5h', ip: '192.168.1.29' },
  { id: 'auth-5', date: '2026-12-11', timestamp: '14:02:18', email: 'lab@allurebeauty.ph', org: 'Allure', status: 'Failed', reason: 'Incorrect password (attempt 1 of 3)', ip: '192.168.1.33' },
  { id: 'auth-6', date: '2026-12-11', timestamp: '17:55:21', email: 'admin@shesthatgirlco.com', org: "She's That Girl Co.", status: 'Logged Out', reason: 'Manual sign-out', ip: '192.168.1.14' },
];

const INITIAL_INQUIRIES: DirectInquiry[] = [
  {
    id: 'inq-1',
    name: 'Camille Villanueva',
    email: 'camille.v@gmail.com',
    house: 'Fitte',
    piece: 'The Sculpt Blazer',
    note: 'Would like to book a Bacolod atelier fitting for The Sculpt Blazer in cream wool next Tuesday.',
    date: '2026-12-12',
    timestamp: '10:15:33',
    status: 'New',
  },
  {
    id: 'inq-2',
    name: 'Patricia Gonzaga',
    email: 'patricia@negros.ph',
    house: 'Poise on Paper',
    piece: 'The Morning Pages',
    note: 'Inquiring about custom monogrammed editions of The Morning Pages (25 copies) for our studio team.',
    date: '2026-12-12',
    timestamp: '08:49:12',
    status: 'New',
  },
  {
    id: 'inq-3',
    name: 'Andrea Chua',
    email: 'andrea.chua@yahoo.com',
    house: 'Allure',
    piece: 'Hourglass',
    note: 'Does Hourglass 50ml come with a travel refill vial or brass case? Love the green fig notes.',
    date: '2026-12-11',
    timestamp: '16:22:04',
    status: 'Replied',
  },
  {
    id: 'inq-4',
    name: 'Isabel Gustilo',
    email: 'isabel@gustilo.org',
    house: 'All Houses',
    note: 'Interested in private first-access preview in Bacolod City for all three houses before opening day.',
    date: '2026-12-10',
    timestamp: '14:07:50',
    status: 'Replied',
  },
];

const INITIAL_SETTINGS: StoreSettings = {
  maxLoginAttempts: 3,
  lockoutHours: 5,
  mfaRequired: true,
  autoNightlyEtl: true,
  defaultCurrency: 'PHP',
  taxRatePct: 12,
  houseEmail: "she'sthatgirlco.@gmail.com",
};

const INITIAL_DAMAGES: DamageRecord[] = [
  {
    id: 'dmg-1',
    date: '2026-12-11',
    timestamp: '15:20:14',
    productId: 'p7',
    product: 'Hourglass',
    org: 'Allure',
    qty: 1,
    lossAmount: 1120,
    reason: 'Transit flacon hairline crack',
    reportedBy: 'elena@allurebeauty.ph',
  },
  {
    id: 'dmg-2',
    date: '2026-12-09',
    timestamp: '11:05:42',
    productId: 'p1',
    product: 'The Morning Pages',
    org: 'Poise on Paper',
    qty: 2,
    lossAmount: 1040,
    reason: 'Linen cover ink smudge during pressing',
    reportedBy: 'clara@poiseonpaper.ph',
  },
  {
    id: 'dmg-3',
    date: '2026-12-06',
    timestamp: '17:38:09',
    productId: 'p12',
    product: 'The Column Heel',
    org: 'Fitte',
    qty: 1,
    lossAmount: 2100,
    reason: 'Display sample scuffing',
    reportedBy: 'bianca@fittestudio.ph',
  },
];

export interface AdminStoreState {
  products: ProductItem[];
  sales: SalesFactRow[];
  stockMovements: StockMovement[];
  damages: DamageRecord[];
  accounts: OrgAccount[];
  activityLogs: ActivityLog[];
  authLogs: AuthAttemptLog[];
  inquiries: DirectInquiry[];
  settings: StoreSettings;
  suppliers: Supplier[];
  purchaseOrders: PurchaseOrder[];
  restockRequests: RestockRequest[];
}

const INITIAL_SUPPLIERS: Supplier[] = [
  // Poise on Paper (PH Paper, Bookbinding & Stationery)
  {
    id: 'sup-pop-1',
    name: 'C & J Specialty Papers (Phils.) Inc.',
    org: 'Poise on Paper',
    specialty: 'Specialty papers, buckram & cloth-texture bookbinding covers',
    location: 'Metro Manila',
    phone: '+63 2 8364-8821',
    email: 'sales@cnjpaperph.com',
    website: 'cnjpaperph.com',
    leadTimeDays: 5,
    moq: 50,
  },
  {
    id: 'sup-pop-2',
    name: 'Hans Paper Corporation',
    org: 'Poise on Paper',
    specialty: 'Book papers & rigid bookbinding boards',
    location: 'Metro Manila',
    phone: '+63 2 8241-4890',
    email: 'sales@hanspaper.com.ph',
    website: 'hanspaper.com.ph',
    leadTimeDays: 4,
    moq: 100,
  },
  {
    id: 'sup-pop-3',
    name: 'Standard Wholesale Philippines',
    org: 'Poise on Paper',
    specialty: 'Bulk fine stationery, fountain pens & art papers',
    location: 'Quezon City, Metro Manila',
    phone: '(02) 8374-1646',
    email: 'standardoverseasph@gmail.com',
    leadTimeDays: 3,
    moq: 40,
  },
  {
    id: 'sup-pop-4',
    name: 'Citibind Corp.',
    org: 'Poise on Paper',
    specialty: 'Trade bookbinding, Smyth-sewn journals & foil stamping',
    location: 'Makati City, Metro Manila',
    phone: '(02) 890-3013',
    email: 'inquiries@citibind.com.ph',
    leadTimeDays: 6,
    moq: 50,
  },
  // Allure (FDA-Licensed PH Cosmetics OEM & Fragrance)
  {
    id: 'sup-all-1',
    name: 'Orsolab Inc.',
    org: 'Allure',
    specialty: 'FDA-licensed cosmetics & skincare toll manufacturer (lipsticks, serums, balms)',
    location: 'Tanza, Cavite',
    phone: '+63 (46) 436-2398',
    email: 'sales@orsolab.com.ph',
    leadTimeDays: 10,
    moq: 100,
  },
  {
    id: 'sup-all-2',
    name: 'O.L.C. Cosmetics Manufacturing',
    org: 'Allure',
    specialty: 'FDA-licensed custom beauty formulation & color cosmetics',
    location: 'San Fernando, Pampanga',
    phone: '+63 939-292-4888',
    email: 'info.olcmfg@gmail.com',
    leadTimeDays: 12,
    moq: 100,
  },
  {
    id: 'sup-all-3',
    name: 'GreenPlus Corporation',
    org: 'Allure',
    specialty: 'FDA-licensed GMP personal care, botanical oils & R&D',
    location: 'Calamba City, Laguna',
    phone: '+63 918-912-2734',
    email: 'businessdev.greenplus@gmail.com',
    leadTimeDays: 10,
    moq: 150,
  },
  {
    id: 'sup-all-4',
    name: 'Fragrance Factory by Chemworld',
    org: 'Allure',
    specialty: 'Fine fragrance oils, essential oils & glass perfume flacons',
    location: 'Quezon City, Metro Manila',
    phone: '+63 2 8927-4688',
    email: 'sales@fragrancefactory.ph',
    website: 'fragrancefactory.ph',
    leadTimeDays: 4,
    moq: 50,
  },
  // Fitte (Marikina Footwear & Philippine Leather/Textile Craft)
  {
    id: 'sup-fit-1',
    name: 'Tony Tony Leather Crafting',
    org: 'Fitte',
    specialty: 'Genuine leather hides, brass hardware & bag/tailoring trim',
    location: 'Brgy. San Roque, Marikina City',
    phone: '(+632) 8532-7189',
    email: 'orders@tonytonyleather.ph',
    leadTimeDays: 7,
    moq: 30,
  },
  {
    id: 'sup-fit-2',
    name: 'Ping Ping Shoe and Bag Supply',
    org: 'Fitte',
    specialty: 'Suiting fabrics, silk blends, leather & atelier components',
    location: 'Sto. Niño, Marikina City',
    phone: '(+632) 8948-4393',
    email: 'sales@pingpingsupply.ph',
    leadTimeDays: 5,
    moq: 40,
  },
  {
    id: 'sup-fit-3',
    name: 'Florich Footwear Philippines, Inc.',
    org: 'Fitte',
    specialty: 'Contract footwear manufacturing (sculpted heels & slingbacks)',
    location: 'Sto. Niño, Marikina City',
    phone: '(+632) 8942-0976',
    email: 'florichfootwear@gmail.com',
    leadTimeDays: 14,
    moq: 60,
  },
  {
    id: 'sup-fit-4',
    name: 'Nation Shoe Supply',
    org: 'Fitte',
    specialty: 'Genuine leather soles, heels & cobbler hardware',
    location: 'Marikina City, Metro Manila',
    phone: '(+632) 8646-2145',
    email: 'sales@nationshoesupply.ph',
    leadTimeDays: 5,
    moq: 40,
  },
];

const INITIAL_PURCHASE_ORDERS: PurchaseOrder[] = [
  {
    id: 'po-1',
    poNumber: 'PO-2026-101',
    date: '2026-12-08',
    timestamp: '10:30:00',
    org: 'Poise on Paper',
    supplierId: 'sup-pop-1',
    supplierName: 'C & J Specialty Papers (Phils.) Inc.',
    productId: 'p1',
    product: 'The Morning Pages',
    qty: 50,
    unitCost: 520,
    totalCost: 26000,
    status: 'Received',
  },
  {
    id: 'po-2',
    poNumber: 'PO-2026-102',
    date: '2026-12-10',
    timestamp: '14:18:00',
    org: 'Allure',
    supplierId: 'sup-all-4',
    supplierName: 'Fragrance Factory by Chemworld',
    productId: 'p7',
    product: 'Hourglass',
    qty: 50,
    unitCost: 1120,
    totalCost: 56000,
    status: 'Received',
  },
  {
    id: 'po-3',
    poNumber: 'PO-2026-103',
    date: '2026-12-12',
    timestamp: '09:15:00',
    org: 'Fitte',
    supplierId: 'sup-fit-3',
    supplierName: 'Florich Footwear Philippines, Inc.',
    productId: 'p12',
    product: 'The Column Heel',
    qty: 60,
    unitCost: 2100,
    totalCost: 126000,
    status: 'Ordered',
  },
];

const INITIAL_RESTOCK_REQUESTS: RestockRequest[] = [
  {
    id: 'rr-pop-1',
    date: '2026-12-12',
    timestamp: '11:42:10',
    org: 'Poise on Paper',
    requestedBy: 'clara@poiseonpaper.ph',
    productId: 'p2',
    product: 'Marginalia No. 1',
    currentStock: 9,
    requestedQty: 50,
    note: 'Only 9 units left before weekend Bacolod pop-up. Please coordinate 50 nib/barrel restock with supplier.',
    status: 'Pending',
  },
  {
    id: 'rr-all-1',
    date: '2026-12-12',
    timestamp: '13:18:45',
    org: 'Allure',
    requestedBy: 'elena@allurebeauty.ph',
    productId: 'p6',
    product: 'Veil',
    currentStock: 7,
    requestedQty: 100,
    note: 'Veil satin lipstick shade running critically low (7 left). Requesting 100-unit toll batch via Orsolab Inc.',
    status: 'Pending',
  },
  {
    id: 'rr-fit-1',
    date: '2026-12-12',
    timestamp: '14:05:22',
    org: 'Fitte',
    requestedBy: 'bianca@fittestudio.ph',
    productId: 'p9',
    product: 'The Sculpt Blazer',
    currentStock: 8,
    requestedQty: 40,
    note: 'Atelier sizing requests depleted stock to 8 pcs. Need 40 yards wool suiting + trim reorder.',
    status: 'Pending',
  },
];

export function loadStore(): AdminStoreState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AdminStoreState>;
      const patchedSales = (parsed.sales || [])
        .filter((s) => {
          const sid = String(s.id || '');
          return (
            !sid.startsWith('sf-') &&
            !sid.startsWith('all-') &&
            !sid.startsWith('pop-item_') &&
            !sid.startsWith('pop-ORD-')
          );
        })
        .map((s, idx) => ({
          ...s,
          timestamp: s.timestamp || `${String(9 + (idx % 9)).padStart(2, '0')}:15:00`,
        }));
      return {
        products: (parsed.products || INITIAL_PRODUCTS).filter((p) => {
          const sid = String(p.id || '');
          return !(p.org === 'Fitte' && /^prod-\d+$/.test(sid)) && !(p.org === 'Allure' && sid.startsWith('prod_'));
        }),
        sales: patchedSales,
        stockMovements: parsed.stockMovements || [],
        damages: parsed.damages || INITIAL_DAMAGES,
        accounts: parsed.accounts || INITIAL_ACCOUNTS,
        activityLogs: parsed.activityLogs || INITIAL_ACTIVITY_LOGS,
        authLogs: parsed.authLogs || INITIAL_AUTH_LOGS,
        inquiries: parsed.inquiries || INITIAL_INQUIRIES,
        settings: parsed.settings || INITIAL_SETTINGS,
        suppliers: parsed.suppliers?.length ? parsed.suppliers : INITIAL_SUPPLIERS,
        purchaseOrders: parsed.purchaseOrders?.length ? parsed.purchaseOrders : INITIAL_PURCHASE_ORDERS,
        restockRequests: parsed.restockRequests?.length ? parsed.restockRequests : INITIAL_RESTOCK_REQUESTS,
      };
    }
  } catch {
    // ignore storage parse failure and re-seed
  }
  const sales: SalesFactRow[] = [];
  const movements: StockMovement[] = [];

  const seeded: AdminStoreState = {
    products: INITIAL_PRODUCTS,
    sales,
    stockMovements: movements,
    damages: INITIAL_DAMAGES,
    accounts: INITIAL_ACCOUNTS,
    activityLogs: INITIAL_ACTIVITY_LOGS,
    authLogs: INITIAL_AUTH_LOGS,
    inquiries: INITIAL_INQUIRIES,
    settings: INITIAL_SETTINGS,
    suppliers: INITIAL_SUPPLIERS,
    purchaseOrders: INITIAL_PURCHASE_ORDERS,
    restockRequests: INITIAL_RESTOCK_REQUESTS,
  };
  saveStore(seeded);
  return seeded;
}

export function saveStore(state: AdminStoreState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function appendActivity(
  state: AdminStoreState,
  entry: Omit<ActivityLog, 'id' | 'date' | 'timestamp'>
): AdminStoreState {
  const t = nowParts();
  const next: AdminStoreState = {
    ...state,
    activityLogs: [
      { id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, date: t.date, timestamp: t.timestamp, ...entry },
      ...state.activityLogs,
    ],
  };
  saveStore(next);
  return next;
}

export function recordAuthEvent(
  entry: Omit<AuthAttemptLog, 'id' | 'date' | 'timestamp' | 'ip'>,
  activityAction?: string,
  activityDetail?: string
): void {
  const t = nowParts();
  const authRow = {
    id: `auth-${Date.now()}`,
    date: t.date,
    timestamp: t.timestamp,
    ip: '127.0.0.1',
    ...entry,
  };
  let state = loadStore();
  state = {
    ...state,
    authLogs: [authRow, ...state.authLogs],
  };
  if (supabase) {
    void supabase.from('stg_auth_logs').upsert({
      id: authRow.id,
      date: authRow.date,
      timestamp: authRow.timestamp,
      email: authRow.email,
      org: authRow.org,
      status: authRow.status,
      reason: authRow.reason,
      ip: authRow.ip,
    });
  }
  if (activityAction && activityDetail) {
    state = appendActivity(state, {
      actor: entry.email,
      org: entry.org,
      action: activityAction,
      detail: activityDetail,
      category: 'Auth',
    });
  } else {
    saveStore(state);
  }
}

export function recordPublicInquiry(payload: {
  name: string;
  email: string;
  house: string;
  note: string;
}): void {
  const t = nowParts();
  const state = loadStore();
  const houseNorm: HouseFilter =
    payload.house === 'Poise on Paper' || payload.house === 'Allure' || payload.house === 'Fitte'
      ? payload.house
      : 'All Houses';

  const newInq: DirectInquiry = {
    id: `inq-${Date.now()}`,
    name: payload.name,
    email: payload.email,
    house: houseNorm,
    note: payload.note,
    date: t.date,
    timestamp: t.timestamp,
    status: 'New',
  };

  if (supabase) {
    void supabase.from('stg_inquiries').upsert({
      id: newInq.id,
      name: newInq.name,
      email: newInq.email,
      house: newInq.house,
      piece: null,
      note: newInq.note,
      date: newInq.date,
      timestamp: newInq.timestamp,
      status: newInq.status,
    });
  }

  const next = appendActivity(
    { ...state, inquiries: [newInq, ...state.inquiries] },
    {
      actor: payload.email,
      org: houseNorm === 'All Houses' ? "She's That Girl Co." : houseNorm,
      action: 'Direct Inquiry Received',
      detail: `${payload.name} sent a note to ${houseNorm}`,
      category: 'Inquiry',
    }
  );
  saveStore(next);
}

/**
 * Server-style authoritative order recalculation + stock movement + fact row writer.
 */
export function createServerRecalculatedOrder(
  state: AdminStoreState,
  input: {
    productId: string;
    qty: number;
    discountPct: number;
    customer: string;
    segment: SalesFactRow['segment'];
    region: string;
    city: string;
    paymentMethod: SalesFactRow['paymentMethod'];
    actor: string;
  }
): AdminStoreState {
  const prod = state.products.find((p) => p.id === input.productId);
  if (!prod) return state;

  const t = nowParts();
  const d = new Date();
  const qty = Math.max(1, Math.min(prod.stock, input.qty));
  const unitPrice = prod.unitPrice;
  const grossSales = unitPrice * qty;
  const clampedPct = Math.max(0, Math.min(40, input.discountPct));
  const discount = Math.round((grossSales * clampedPct) / 100);
  const netRevenue = grossSales - discount;
  const cost = prod.unitCost * qty;
  const profit = netRevenue - cost;
  const seq = 2000 + state.sales.length + 1;
  const orderNumber = `STG-2026-${seq}`;
  const m = d.getMonth() + 1;

  const newFact: SalesFactRow = {
    id: `sf-${Date.now()}`,
    orderNumber,
    date: t.date,
    timestamp: t.timestamp,
    year: 2026,
    quarter: `Q${Math.ceil(m / 3)}` as SalesFactRow['quarter'],
    month: m,
    monthLabel: MONTH_NAMES[m - 1],
    org: prod.org,
    productId: prod.id,
    product: prod.name,
    category: prod.category,
    region: input.region.trim().toUpperCase(),
    city: input.city,
    customer: input.customer,
    segment: input.segment,
    paymentMethod: input.paymentMethod,
    qty,
    unitPrice,
    discount,
    cost,
    grossSales,
    netRevenue,
    profit,
    returned: false,
  };

  const newMovement: StockMovement = {
    id: `mv-${Date.now()}`,
    date: t.date,
    timestamp: t.timestamp,
    productId: prod.id,
    product: prod.name,
    org: prod.org,
    delta: -qty,
    reason: 'Sale',
    ref: orderNumber,
  };

  const nextProducts = state.products.map((p) =>
    p.id === prod.id ? { ...p, stock: Math.max(0, p.stock - qty) } : p
  );

  const next: AdminStoreState = {
    ...state,
    products: nextProducts,
    sales: [newFact, ...state.sales],
    stockMovements: [newMovement, ...state.stockMovements],
  };

  return appendActivity(next, {
    actor: input.actor,
    org: prod.org,
    action: 'Created Order & Fact Row',
    detail: `${orderNumber} · ${qty}x ${prod.name} · Net ₱${netRevenue.toLocaleString()}`,
    category: 'Order',
  });
}

export function recordDamage(
  state: AdminStoreState,
  input: { productId: string; qty: number; reason: string; actor: string }
): AdminStoreState {
  const prod = state.products.find((p) => p.id === input.productId);
  if (!prod) return state;
  const t = nowParts();
  const qty = Math.max(1, Math.min(prod.stock || 1, input.qty));
  const lossAmount = prod.unitCost * qty;

  const dmg: DamageRecord = {
    id: `dmg-${Date.now()}`,
    date: t.date,
    timestamp: t.timestamp,
    productId: prod.id,
    product: prod.name,
    org: prod.org,
    qty,
    lossAmount,
    reason: input.reason.trim() || 'Damaged stock',
    reportedBy: input.actor,
  };

  const mv: StockMovement = {
    id: `mv-${Date.now()}`,
    date: t.date,
    timestamp: t.timestamp,
    productId: prod.id,
    product: prod.name,
    org: prod.org,
    delta: -qty,
    reason: 'Damage',
    ref: dmg.id.toUpperCase(),
  };

  const next: AdminStoreState = {
    ...state,
    products: state.products.map((p) =>
      p.id === prod.id ? { ...p, stock: Math.max(0, p.stock - qty) } : p
    ),
    stockMovements: [mv, ...state.stockMovements],
    damages: [dmg, ...state.damages],
  };

  return appendActivity(next, {
    actor: input.actor,
    org: prod.org,
    action: 'Logged Damage',
    detail: `${qty}x ${prod.name} (₱${lossAmount.toLocaleString()} loss) · ${dmg.reason}`,
    category: 'Inventory',
  });
}

export function setAdminSession(email: string): void {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify({ email, loginAt: nowParts().full }));
}

export function getAdminSession(): { email: string; loginAt: string } | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as { email: string; loginAt: string }) : null;
  } catch {
    return null;
  }
}

export function clearAdminSession(): void {
  sessionStorage.removeItem(SESSION_KEY);
}

export function createPurchaseOrder(
  state: AdminStoreState,
  input: {
    supplierId: string;
    productId?: string;
    productName: string;
    qty: number;
    note?: string;
    actor: string;
    restockRequestId?: string;
  }
): AdminStoreState {
  const sup = state.suppliers.find((s) => s.id === input.supplierId);
  const typedName = input.productName.trim();
  if (!sup || !typedName) return state;

  const matchedProd =
    state.products.find((p) => p.id === input.productId) ||
    state.products.find(
      (p) => p.org === sup.org && p.name.toLowerCase() === typedName.toLowerCase()
    );

  const t = nowParts();
  const qty = Math.max(1, Math.round(input.qty));
  const seq = 101 + state.purchaseOrders.length;
  const poNumber = `PO-2026-${seq}`;
  const unitCost = matchedProd?.unitCost ?? 500;
  const totalCost = qty * unitCost;
  const note = input.note?.trim() || undefined;

  const newPo: PurchaseOrder = {
    id: `po-${Date.now()}`,
    poNumber,
    date: t.date,
    timestamp: t.timestamp,
    org: matchedProd?.org || sup.org,
    supplierId: sup.id,
    supplierName: sup.name,
    productId: matchedProd?.id || '',
    product: typedName,
    qty,
    unitCost,
    totalCost,
    note,
    status: 'Ordered',
  };

  const nextRequests = input.restockRequestId
    ? state.restockRequests.map((r) =>
        r.id === input.restockRequestId
          ? {
              ...r,
              status: 'Supplier Contacted' as const,
              supplierId: sup.id,
              supplierName: sup.name,
              poNumber,
            }
          : r
      )
    : state.restockRequests;

  const next: AdminStoreState = {
    ...state,
    purchaseOrders: [newPo, ...state.purchaseOrders],
    restockRequests: nextRequests,
  };

  return appendActivity(next, {
    actor: input.actor,
    org: newPo.org,
    action: 'PO Issued',
    detail: `${poNumber} to ${sup.name} · ${qty}x ${typedName} (${formatPHP(totalCost)})${note ? ` · "${note}"` : ''}`,
    category: 'Inventory',
  });
}

export function createRestockRequest(
  state: AdminStoreState,
  input: { productId: string; requestedQty: number; note: string; requestedBy: string }
): AdminStoreState {
  const prod = state.products.find((p) => p.id === input.productId);
  if (!prod) return state;
  const t = nowParts();
  const req: RestockRequest = {
    id: `rr-${Date.now()}`,
    date: t.date,
    timestamp: t.timestamp,
    org: prod.org,
    requestedBy: input.requestedBy.trim() || `${prod.org} Staff`,
    productId: prod.id,
    product: prod.name,
    currentStock: prod.stock,
    requestedQty: Math.max(1, Math.round(input.requestedQty)),
    note: input.note.trim() || `Low stock alert for ${prod.name}. Requesting replenishment.`,
    status: 'Pending',
  };
  const next: AdminStoreState = {
    ...state,
    restockRequests: [req, ...state.restockRequests],
  };
  return appendActivity(next, {
    actor: req.requestedBy,
    org: prod.org,
    action: 'Org Restock Note',
    detail: `${prod.name} (${req.requestedQty} units) — ${req.note}`,
    category: 'Inventory',
  });
}

export function notifyOrgRestockCleared(
  state: AdminStoreState,
  reqId: string,
  adminReply: string,
  actor: string
): AdminStoreState {
  const target = state.restockRequests.find((r) => r.id === reqId);
  if (!target) return state;
  const t = nowParts();
  const replyText =
    adminReply.trim() ||
    'Supplier contacted & PO confirmed. Stocks will be delivered and transaction is now clear.';

  const updatedReq: RestockRequest = {
    ...target,
    status: 'Cleared & Delivery Scheduled',
    adminReply: replyText,
    notifiedBackAt: t.full,
  };

  const next: AdminStoreState = {
    ...state,
    restockRequests: state.restockRequests.map((r) => (r.id === reqId ? updatedReq : r)),
  };

  // Best-effort push to Vite org sync bridge + org's own Supabase so org receives clearance notice live
  try {
    void fetch('/api/org-sync/restock-requests', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedReq),
    });
    const orgClient = getOrgSupabase(target.org);
    if (orgClient) {
      void orgClient.from('stg_restock_requests').upsert({
        id: updatedReq.id,
        date: updatedReq.date,
        timestamp: updatedReq.timestamp,
        org: updatedReq.org,
        requested_by: updatedReq.requestedBy,
        product_id: updatedReq.productId,
        product: updatedReq.product,
        current_stock: updatedReq.currentStock,
        requested_qty: updatedReq.requestedQty,
        note: updatedReq.note,
        status: updatedReq.status,
        supplier_id: updatedReq.supplierId || null,
        supplier_name: updatedReq.supplierName || null,
        po_number: updatedReq.poNumber || null,
        admin_reply: updatedReq.adminReply || null,
        notified_back_at: updatedReq.notifiedBackAt || null,
      });
    }
  } catch {
    // ignore offline
  }

  return appendActivity(next, {
    actor,
    org: target.org,
    action: 'Notified Org · Transaction Clear',
    detail: `${target.product} (${target.requestedQty}u) -> ${target.requestedBy}: "${replyText}"`,
    category: 'Inventory',
  });
}

export function markPoReceived(
  state: AdminStoreState,
  poId: string,
  actor: string
): AdminStoreState {
  const po = state.purchaseOrders.find((p) => p.id === poId);
  if (!po || po.status === 'Received') return state;

  const t = nowParts();
  const mv: StockMovement = {
    id: `mv-${Date.now()}`,
    date: t.date,
    timestamp: t.timestamp,
    productId: po.productId,
    product: po.product,
    org: po.org,
    delta: po.qty,
    reason: 'Restock',
    ref: po.poNumber,
  };

  const next: AdminStoreState = {
    ...state,
    products: po.productId
      ? state.products.map((p) =>
          p.id === po.productId ? { ...p, stock: p.stock + po.qty } : p
        )
      : state.products,
    purchaseOrders: state.purchaseOrders.map((p) =>
      p.id === poId ? { ...p, status: 'Received' } : p
    ),
    stockMovements: [mv, ...state.stockMovements],
  };

  return appendActivity(next, {
    actor,
    org: po.org,
    action: 'PO Received & Restocked',
    detail: `${po.poNumber} from ${po.supplierName} · +${po.qty} ${po.product}`,
    category: 'Inventory',
  });
}

export function formatPHP(n: number): string {
  return `₱${Math.round(n).toLocaleString('en-PH')}`;
}

export const ORG_PRODUCTS_INBOX_KEY = 'stg_org_products_inbox';

function normalizeSyncedProduct(raw: Partial<ProductItem>): ProductItem | null {
  if (!raw.name || !raw.org) return null;
  const org: ProductItem['org'] =
    raw.org === 'Allure' || raw.org === 'Fitte' ? raw.org : 'Poise on Paper';
  const unitPrice = Math.max(0, Number(raw.unitPrice) || 0);
  return {
    id: String(raw.id || `org-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`),
    sku: String(raw.sku || `ORG-${Math.floor(100 + Math.random() * 899)}`),
    name: String(raw.name),
    org,
    category: String(raw.category || 'Collection'),
    unitPrice,
    unitCost: raw.unitCost !== undefined ? Math.max(0, Number(raw.unitCost) || 0) : Math.round(unitPrice * 0.4),
    stock: Math.max(0, Number(raw.stock) || 0),
    reorderPoint: Math.max(1, Number(raw.reorderPoint) || 10),
    source: 'Org Sync',
    addedAt: raw.addedAt || nowParts().full,
  };
}

export function mergeExternalOrgProducts(
  state: AdminStoreState,
  incoming: Partial<ProductItem>[]
): { next: AdminStoreState; changed: boolean } {
  if (!incoming.length) return { next: state, changed: false };
  let products = [...state.products];
  let activityLogs = [...state.activityLogs];
  let changed = false;
  const t = nowParts();

  for (const raw of incoming) {
    const item = normalizeSyncedProduct(raw);
    if (!item) continue;
    const existingIdx = products.findIndex((p) => p.id === item.id || p.sku === item.sku);
    if (existingIdx >= 0) {
      const prev = products[existingIdx];
      if (
        prev.name !== item.name ||
        prev.unitPrice !== item.unitPrice ||
        prev.stock !== item.stock ||
        prev.category !== item.category
      ) {
        products[existingIdx] = { ...prev, ...item, source: 'Org Sync' };
        changed = true;
      }
    } else {
      products = [item, ...products];
      activityLogs = [
        {
          id: `act-sync-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          date: t.date,
          timestamp: t.timestamp,
          actor: `${item.org} Sync`,
          org: item.org,
          action: 'Org Product Synced',
          detail: `${item.sku} · ${item.name} (${formatPHP(item.unitPrice)} · ${item.stock} stock)`,
          category: 'Inventory',
        },
        ...activityLogs,
      ];
      changed = true;
    }
  }

  if (!changed) return { next: state, changed: false };
  const next: AdminStoreState = { ...state, products, activityLogs };
  saveStore(next);
  return { next, changed: true };
}

export async function fetchSyncedOrgProducts(): Promise<ProductItem[]> {
  const combined: ProductItem[] = [];
  try {
    const localRaw = localStorage.getItem(ORG_PRODUCTS_INBOX_KEY);
    if (localRaw) {
      const parsed = JSON.parse(localRaw);
      if (Array.isArray(parsed)) {
        for (const row of parsed) {
          const norm = normalizeSyncedProduct(row);
          if (norm) combined.push(norm);
        }
      }
    }
  } catch {
    // ignore invalid localStorage inbox
  }
  try {
    const res = await fetch('/api/org-sync/products', { cache: 'no-store' });
    if (res.ok) {
      const remote = await res.json();
      if (Array.isArray(remote)) {
        for (const row of remote) {
          const norm = normalizeSyncedProduct(row);
          if (norm) combined.push(norm);
        }
      }
    }
  } catch {
    // offline or static preview build without dev middleware
  }
  return combined;
}

export async function fetchSyncedRestockRequests(): Promise<RestockRequest[]> {
  try {
    const res = await fetch('/api/org-sync/restock-requests', { cache: 'no-store' });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? (data as RestockRequest[]) : [];
  } catch {
    return [];
  }
}

export function mergeExternalRestockRequests(
  state: AdminStoreState,
  incoming: RestockRequest[]
): { next: AdminStoreState; changed: boolean } {
  if (!incoming.length) return { next: state, changed: false };
  let restockRequests = [...state.restockRequests];
  let activityLogs = [...state.activityLogs];
  let changed = false;
  const t = nowParts();

  for (const item of incoming) {
    if (!item.id || !item.org) continue;
    const idx = restockRequests.findIndex((r) => r.id === item.id);
    if (idx < 0) {
      restockRequests = [item, ...restockRequests];
      activityLogs = [
        {
          id: `act-rr-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          date: t.date,
          timestamp: t.timestamp,
          actor: item.requestedBy,
          org: item.org,
          action: 'Org Restock Note',
          detail: `${item.product} (${item.requestedQty}u) — ${item.note}`,
          category: 'Inventory',
        },
        ...activityLogs,
      ];
      changed = true;
    } else {
      const ex = restockRequests[idx];
      const rank: Record<string, number> = {
        Pending: 0,
        'Supplier Contacted': 1,
        'Cleared & Delivery Scheduled': 2,
      };
      const status = (rank[item.status] ?? 0) > (rank[ex.status] ?? 0) ? item.status : ex.status;
      const merged: RestockRequest = {
        ...ex,
        product: item.product || ex.product,
        productId: item.productId || ex.productId,
        currentStock: item.currentStock,
        requestedQty: item.requestedQty || ex.requestedQty,
        note: item.note || ex.note,
        status,
        adminReply: ex.adminReply || item.adminReply,
        notifiedBackAt: ex.notifiedBackAt || item.notifiedBackAt,
        poNumber: ex.poNumber || item.poNumber,
        supplierId: ex.supplierId || item.supplierId,
        supplierName: ex.supplierName || item.supplierName,
      };
      if (
        merged.product !== ex.product ||
        merged.currentStock !== ex.currentStock ||
        merged.note !== ex.note ||
        merged.status !== ex.status ||
        merged.adminReply !== ex.adminReply
      ) {
        restockRequests[idx] = merged;
        changed = true;
      }
    }
  }

  if (!changed) return { next: state, changed: false };
  const next: AdminStoreState = { ...state, restockRequests, activityLogs };
  saveStore(next);
  return { next, changed: true };
}
