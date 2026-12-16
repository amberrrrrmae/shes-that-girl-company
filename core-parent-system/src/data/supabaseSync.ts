import { supabase, isSupabaseConfigured } from '../lib/supabase';
import {
  saveStore,
  type ActivityLog,
  type AdminStoreState,
  type AuthAttemptLog,
  type DamageRecord,
  type DirectInquiry,
  type OrgAccount,
  type ProductItem,
  type PurchaseOrder,
  type RestockRequest,
  type SalesFactRow,
  type StockMovement,
  type StoreSettings,
  type Supplier,
} from './adminStore';

export type SupabaseSyncStatus = 'connecting' | 'live' | 'schema_missing' | 'offline';

function isSchemaMissingError(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  const code = err.code || '';
  const msg = (err.message || '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('could not find the table') ||
    msg.includes('does not exist')
  );
}

const mapProductToDb = (p: ProductItem) => ({
  id: p.id,
  sku: p.sku,
  name: p.name,
  org: p.org,
  category: p.category,
  unit_price: p.unitPrice,
  unit_cost: p.unitCost,
  stock: p.stock,
  reorder_point: p.reorderPoint,
  source: p.source || 'Core',
  added_at: p.addedAt || null,
});

const mapProductFromDb = (r: Record<string, unknown>): ProductItem => ({
  id: String(r.id),
  sku: String(r.sku),
  name: String(r.name),
  org: r.org as ProductItem['org'],
  category: String(r.category),
  unitPrice: Number(r.unit_price),
  unitCost: Number(r.unit_cost),
  stock: Number(r.stock),
  reorderPoint: Number(r.reorder_point),
  source: r.source === 'Org Sync' ? 'Org Sync' : 'Core',
  addedAt: r.added_at ? String(r.added_at) : undefined,
});

const mapSaleToDb = (s: SalesFactRow) => ({
  id: s.id,
  order_number: s.orderNumber,
  date: s.date,
  timestamp: s.timestamp,
  year: s.year,
  quarter: s.quarter,
  month: s.month,
  month_label: s.monthLabel,
  org: s.org,
  product_id: s.productId,
  product: s.product,
  category: s.category,
  region: s.region,
  city: s.city,
  customer: s.customer,
  segment: s.segment,
  payment_method: s.paymentMethod,
  qty: s.qty,
  unit_price: s.unitPrice,
  discount: s.discount,
  cost: s.cost,
  gross_sales: s.grossSales,
  net_revenue: s.netRevenue,
  profit: s.profit,
  returned: s.returned,
});

const mapSaleFromDb = (r: Record<string, unknown>): SalesFactRow => ({
  id: String(r.id),
  orderNumber: String(r.order_number),
  date: String(r.date),
  timestamp: String(r.timestamp),
  year: Number(r.year) as SalesFactRow['year'],
  quarter: r.quarter as SalesFactRow['quarter'],
  month: Number(r.month),
  monthLabel: String(r.month_label),
  org: r.org as SalesFactRow['org'],
  productId: String(r.product_id),
  product: String(r.product),
  category: String(r.category),
  region: String(r.region),
  city: String(r.city),
  customer: String(r.customer),
  segment: r.segment as SalesFactRow['segment'],
  paymentMethod: r.payment_method as SalesFactRow['paymentMethod'],
  qty: Number(r.qty),
  unitPrice: Number(r.unit_price),
  discount: Number(r.discount),
  cost: Number(r.cost),
  grossSales: Number(r.gross_sales),
  netRevenue: Number(r.net_revenue),
  profit: Number(r.profit),
  returned: Boolean(r.returned),
});

const mapSupplierToDb = (s: Supplier) => ({
  id: s.id,
  name: s.name,
  org: s.org,
  specialty: s.specialty,
  location: s.location,
  phone: s.phone,
  email: s.email,
  website: s.website || null,
  lead_time_days: s.leadTimeDays,
  moq: s.moq,
});

const mapSupplierFromDb = (r: Record<string, unknown>): Supplier => ({
  id: String(r.id),
  name: String(r.name),
  org: r.org as Supplier['org'],
  specialty: String(r.specialty),
  location: String(r.location),
  phone: String(r.phone),
  email: String(r.email),
  website: r.website ? String(r.website) : undefined,
  leadTimeDays: Number(r.lead_time_days),
  moq: Number(r.moq),
});

const mapPoToDb = (p: PurchaseOrder) => ({
  id: p.id,
  po_number: p.poNumber,
  date: p.date,
  timestamp: p.timestamp,
  org: p.org,
  supplier_id: p.supplierId,
  supplier_name: p.supplierName,
  product_id: p.productId,
  product: p.product,
  qty: p.qty,
  unit_cost: p.unitCost,
  total_cost: p.totalCost,
  note: p.note || null,
  status: p.status,
});

const mapPoFromDb = (r: Record<string, unknown>): PurchaseOrder => ({
  id: String(r.id),
  poNumber: String(r.po_number),
  date: String(r.date),
  timestamp: String(r.timestamp),
  org: r.org as PurchaseOrder['org'],
  supplierId: String(r.supplier_id),
  supplierName: String(r.supplier_name),
  productId: String(r.product_id),
  product: String(r.product),
  qty: Number(r.qty),
  unitCost: Number(r.unit_cost),
  totalCost: Number(r.total_cost),
  note: r.note ? String(r.note) : undefined,
  status: r.status as PurchaseOrder['status'],
});

const mapRestockToDb = (x: RestockRequest) => ({
  id: x.id,
  date: x.date,
  timestamp: x.timestamp,
  org: x.org,
  requested_by: x.requestedBy,
  product_id: x.productId,
  product: x.product,
  current_stock: x.currentStock,
  requested_qty: x.requestedQty,
  note: x.note,
  status: x.status,
  supplier_id: x.supplierId || null,
  supplier_name: x.supplierName || null,
  po_number: x.poNumber || null,
  admin_reply: x.adminReply || null,
  notified_back_at: x.notifiedBackAt || null,
});

const mapRestockFromDb = (r: Record<string, unknown>): RestockRequest => ({
  id: String(r.id),
  date: String(r.date),
  timestamp: String(r.timestamp),
  org: r.org as RestockRequest['org'],
  requestedBy: String(r.requested_by),
  productId: String(r.product_id),
  product: String(r.product),
  currentStock: Number(r.current_stock),
  requestedQty: Number(r.requested_qty),
  note: String(r.note),
  status: r.status as RestockRequest['status'],
  supplierId: r.supplier_id ? String(r.supplier_id) : undefined,
  supplierName: r.supplier_name ? String(r.supplier_name) : undefined,
  poNumber: r.po_number ? String(r.po_number) : undefined,
  adminReply: r.admin_reply ? String(r.admin_reply) : undefined,
  notifiedBackAt: r.notified_back_at ? String(r.notified_back_at) : undefined,
});

const isCleanFactId = (id: unknown) => {
  const s = String(id || '');
  return !s.startsWith('sf-') && !s.startsWith('all-') && !s.startsWith('pop-item_') && !s.startsWith('pop-ORD-');
};

const isCleanProd = (p: { id?: unknown; org?: unknown }) => {
  const sid = String(p.id || '');
  const org = String(p.org || '');
  if (org === 'Fitte' && /^prod-\d+$/.test(sid)) return false;
  if (org === 'Allure' && sid.startsWith('prod_')) return false;
  return true;
};

async function seedAllTables(state: AdminStoreState): Promise<void> {
  if (!supabase) return;
  const cleanProducts = state.products.filter(isCleanProd);
  const cleanSales = state.sales.filter((s) => isCleanFactId(s.id));
  await Promise.all([
    cleanProducts.length
      ? supabase.from('stg_products').upsert(cleanProducts.map(mapProductToDb))
      : Promise.resolve(),
    cleanSales.length
      ? supabase.from('stg_sales_facts').upsert(cleanSales.map(mapSaleToDb))
      : Promise.resolve(),
    supabase.from('stg_stock_movements').upsert(
      state.stockMovements.map((m) => ({
        id: m.id,
        date: m.date,
        timestamp: m.timestamp,
        product_id: m.productId,
        product: m.product,
        org: m.org,
        delta: m.delta,
        reason: m.reason,
        ref: m.ref,
      }))
    ),
    supabase.from('stg_damages').upsert(
      state.damages.map((d) => ({
        id: d.id,
        date: d.date,
        timestamp: d.timestamp,
        product_id: d.productId,
        product: d.product,
        org: d.org,
        qty: d.qty,
        loss_amount: d.lossAmount,
        reason: d.reason,
        reported_by: d.reportedBy,
      }))
    ),
    supabase.from('stg_org_accounts').upsert(
      state.accounts.map((a) => ({
        id: a.id,
        name: a.name,
        email: a.email,
        org: a.org,
        role: a.role,
        password_hash: a.passwordHash,
        status: a.status,
        failed_attempts: a.failedAttempts,
        locked_until: a.lockedUntil,
        last_login: a.lastLogin,
        created_at: a.createdAt,
      }))
    ),
    supabase.from('stg_activity_logs').upsert(
      state.activityLogs.slice(0, 120).map((l) => ({
        id: l.id,
        date: l.date,
        timestamp: l.timestamp,
        actor: l.actor,
        org: l.org,
        action: l.action,
        detail: l.detail,
        category: l.category,
      }))
    ),
    supabase.from('stg_auth_logs').upsert(
      state.authLogs.slice(0, 120).map((l) => ({
        id: l.id,
        date: l.date,
        timestamp: l.timestamp,
        email: l.email,
        org: l.org,
        status: l.status,
        reason: l.reason,
        ip: l.ip,
      }))
    ),
    supabase.from('stg_inquiries').upsert(
      state.inquiries.map((i) => ({
        id: i.id,
        name: i.name,
        email: i.email,
        house: i.house,
        piece: i.piece || null,
        note: i.note,
        date: i.date,
        timestamp: i.timestamp,
        status: i.status,
      }))
    ),
    supabase.from('stg_suppliers').upsert(state.suppliers.map(mapSupplierToDb)),
    supabase.from('stg_purchase_orders').upsert(state.purchaseOrders.map(mapPoToDb)),
    supabase.from('stg_restock_requests').upsert(state.restockRequests.map(mapRestockToDb)),
    supabase.from('stg_store_settings').upsert({
      id: 'default',
      max_login_attempts: state.settings.maxLoginAttempts,
      lockout_hours: state.settings.lockoutHours,
      mfa_required: state.settings.mfaRequired,
      auto_nightly_etl: state.settings.autoNightlyEtl,
      default_currency: state.settings.defaultCurrency,
      tax_rate_pct: state.settings.taxRatePct,
      house_email: state.settings.houseEmail,
    }),
  ]);
}

export async function hydrateStoreFromSupabase(
  fallback: AdminStoreState
): Promise<{ status: SupabaseSyncStatus; state: AdminStoreState }> {
  if (!isSupabaseConfigured || !supabase) {
    return { status: 'offline', state: fallback };
  }

  try {
    const [
      pRes,
      sRes,
      mvRes,
      dmgRes,
      accRes,
      actRes,
      authRes,
      inqRes,
      supRes,
      poRes,
      rrRes,
      setRes,
    ] = await Promise.all([
      supabase.from('stg_products').select('*'),
      supabase.from('stg_sales_facts').select('*').order('date', { ascending: false }).limit(2000),
      supabase.from('stg_stock_movements').select('*').order('date', { ascending: false }).limit(500),
      supabase.from('stg_damages').select('*').order('date', { ascending: false }),
      supabase.from('stg_org_accounts').select('*'),
      supabase.from('stg_activity_logs').select('*').order('date', { ascending: false }).limit(150),
      supabase.from('stg_auth_logs').select('*').order('date', { ascending: false }).limit(150),
      supabase.from('stg_inquiries').select('*').order('date', { ascending: false }),
      supabase.from('stg_suppliers').select('*'),
      supabase.from('stg_purchase_orders').select('*').order('date', { ascending: false }),
      supabase.from('stg_restock_requests').select('*').order('date', { ascending: false }),
      supabase.from('stg_store_settings').select('*').eq('id', 'default').maybeSingle(),
    ]);

    if (isSchemaMissingError(pRes.error) || isSchemaMissingError(sRes.error)) {
      return { status: 'schema_missing', state: fallback };
    }
    if (pRes.error || sRes.error) {
      return { status: 'offline', state: fallback };
    }

    const dbProducts = (pRes.data || []) as Record<string, unknown>[];
    const dbSales = (sRes.data || []) as Record<string, unknown>[];

    // Auto-seed Supabase on first connection when tables are empty
    if (dbProducts.length === 0 && dbSales.length === 0) {
      await seedAllTables(fallback);
      return { status: 'live', state: fallback };
    }

    const hydrated: AdminStoreState = {
      products: dbProducts
        .filter((r) => r.source === 'Org Sync' && isCleanProd(r))
        .map(mapProductFromDb),
      sales: dbSales.filter((r) => isCleanFactId(r.id)).map(mapSaleFromDb),
      stockMovements: (mvRes.data || []).map(
        (r: Record<string, unknown>): StockMovement => ({
          id: String(r.id),
          date: String(r.date),
          timestamp: String(r.timestamp),
          productId: String(r.product_id),
          product: String(r.product),
          org: r.org as StockMovement['org'],
          delta: Number(r.delta),
          reason: r.reason as StockMovement['reason'],
          ref: String(r.ref),
        })
      ),
      damages: (dmgRes.data || []).map(
        (r: Record<string, unknown>): DamageRecord => ({
          id: String(r.id),
          date: String(r.date),
          timestamp: String(r.timestamp),
          productId: String(r.product_id),
          product: String(r.product),
          org: r.org as DamageRecord['org'],
          qty: Number(r.qty),
          lossAmount: Number(r.loss_amount),
          reason: String(r.reason),
          reportedBy: String(r.reported_by),
        })
      ),
      accounts: accRes.data?.length
        ? (accRes.data as Record<string, unknown>[]).map(
            (r): OrgAccount => ({
              id: String(r.id),
              name: String(r.name),
              email: String(r.email),
              org: r.org as OrgAccount['org'],
              role: r.role as OrgAccount['role'],
              passwordHash: String(r.password_hash),
              status: r.status as OrgAccount['status'],
              failedAttempts: Number(r.failed_attempts),
              lockedUntil: r.locked_until ? String(r.locked_until) : null,
              lastLogin: String(r.last_login),
              createdAt: String(r.created_at),
            })
          )
        : fallback.accounts,
      activityLogs: (actRes.data || []).map(
        (r: Record<string, unknown>): ActivityLog => ({
          id: String(r.id),
          date: String(r.date),
          timestamp: String(r.timestamp),
          actor: String(r.actor),
          org: r.org as ActivityLog['org'],
          action: String(r.action),
          detail: String(r.detail),
          category: r.category as ActivityLog['category'],
        })
      ),
      authLogs: (authRes.data || []).map(
        (r: Record<string, unknown>): AuthAttemptLog => ({
          id: String(r.id),
          date: String(r.date),
          timestamp: String(r.timestamp),
          email: String(r.email),
          org: r.org as AuthAttemptLog['org'],
          status: r.status as AuthAttemptLog['status'],
          reason: String(r.reason),
          ip: String(r.ip),
        })
      ),
      inquiries: (inqRes.data || []).map(
        (r: Record<string, unknown>): DirectInquiry => ({
          id: String(r.id),
          name: String(r.name),
          email: String(r.email),
          house: r.house as DirectInquiry['house'],
          piece: r.piece ? String(r.piece) : undefined,
          note: String(r.note),
          date: String(r.date),
          timestamp: String(r.timestamp),
          status: r.status as DirectInquiry['status'],
        })
      ),
      suppliers: supRes.data?.length
        ? (supRes.data as Record<string, unknown>[]).map(mapSupplierFromDb)
        : fallback.suppliers,
      purchaseOrders: (poRes.data || []).map((r) => mapPoFromDb(r as Record<string, unknown>)),
      restockRequests: (rrRes.data || []).map((r) => mapRestockFromDb(r as Record<string, unknown>)),
      settings: setRes.data
        ? ({
            maxLoginAttempts: Number(setRes.data.max_login_attempts),
            lockoutHours: Number(setRes.data.lockout_hours),
            mfaRequired: Boolean(setRes.data.mfa_required),
            autoNightlyEtl: Boolean(setRes.data.auto_nightly_etl),
            defaultCurrency: String(setRes.data.default_currency),
            taxRatePct: Number(setRes.data.tax_rate_pct),
            houseEmail: String(setRes.data.house_email),
          } as StoreSettings)
        : fallback.settings,
    };

    saveStore(hydrated);
    return { status: 'live', state: hydrated };
  } catch {
    return { status: 'offline', state: fallback };
  }
}

let syncTimer: number | null = null;
let lastLocalPushAt = 0;

async function pruneDeletedRows(table: string, keepIds: string[]): Promise<void> {
  if (!supabase) return;
  const { data } = await supabase.from(table).select('id');
  if (!data?.length) return;
  const keepSet = new Set(keepIds);
  const toDelete = data.map((r) => String(r.id)).filter((id) => !keepSet.has(id));
  if (toDelete.length) {
    await supabase.from(table).delete().in('id', toDelete);
  }
}

export function pushStoreToSupabase(state: AdminStoreState): void {
  if (!isSupabaseConfigured || !supabase) return;
  if (syncTimer) window.clearTimeout(syncTimer);
  lastLocalPushAt = Date.now();
  syncTimer = window.setTimeout(async () => {
    try {
      lastLocalPushAt = Date.now();
      await seedAllTables(state);
      await Promise.all([
        pruneDeletedRows('stg_org_accounts', state.accounts.map((a) => a.id)),
        pruneDeletedRows('stg_inquiries', state.inquiries.map((i) => i.id)),
        pruneDeletedRows('stg_purchase_orders', state.purchaseOrders.map((p) => p.id)),
        pruneDeletedRows('stg_restock_requests', state.restockRequests.map((r) => r.id)),
        pruneDeletedRows('stg_products', state.products.map((p) => p.id)),
      ]);
      lastLocalPushAt = Date.now();
    } catch {
      // ignore transient network errors; localStorage retains state
    }
  }, 300);
}

export function subscribeSupabaseRealtime(onRemoteChange: () => void): () => void {
  if (!isSupabaseConfigured || !supabase) return () => {};

  const safeNotify = () => {
    if (Date.now() - lastLocalPushAt < 2000) return;
    onRemoteChange();
  };

  const channel = supabase
    .channel('stg-superadmin-realtime')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'stg_products' },
      safeNotify
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'stg_sales_facts' },
      safeNotify
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'stg_inquiries' },
      safeNotify
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'stg_restock_requests' },
      safeNotify
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'stg_purchase_orders' },
      safeNotify
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'stg_org_accounts' },
      safeNotify
    )
    .subscribe();

  return () => {
    void supabase?.removeChannel(channel);
  };
}
