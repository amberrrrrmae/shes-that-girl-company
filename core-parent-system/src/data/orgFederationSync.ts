import { getOrgSupabase, ORG_CLIENTS, type OrgName } from '../lib/orgSupabases';
import {
  saveStore,
  type ActivityLog,
  type AdminStoreState,
  type AuthAttemptLog,
  type DamageRecord,
  type DirectInquiry,
  type OrgAccount,
  type ProductItem,
  type RestockRequest,
  type SalesFactRow,
  type StockMovement,
} from './adminStore';
import { pushStoreToSupabase } from './supabaseSync';

export type OrgSyncHealth = 'live' | 'schema_missing' | 'offline';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function isMissingSchema(err: { code?: string; message?: string } | null): boolean {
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

function normPayment(raw = ''): SalesFactRow['paymentMethod'] {
  const s = raw.toLowerCase();
  if (s.includes('card')) return 'Credit Card';
  if (s.includes('bank')) return 'Bank Transfer';
  if (s.includes('cod') || s.includes('cash')) return 'Cash on Delivery';
  return 'GCash';
}

function normSegment(raw = ''): SalesFactRow['segment'] {
  const s = raw.toLowerCase();
  if (s.includes('vip') || s.includes('plum')) return 'VIP Patron';
  if (s.includes('loyal') || s.includes('rose') || s.includes('ret')) return 'Returning';
  return 'First-Time';
}

function normMoveReason(raw = ''): StockMovement['reason'] {
  const s = raw.toLowerCase();
  if (s.includes('stock-in') || s.includes('restock')) return 'Restock';
  if (s.includes('return')) return 'Return';
  if (s.includes('damage')) return 'Damage';
  if (s.includes('adj')) return 'Adjustment';
  return 'Sale';
}

function mergeById<T extends { id: string }>(
  existing: T[],
  incoming: T[],
  equals?: (a: T, b: T) => boolean
): { list: T[]; changed: boolean } {
  if (!incoming.length) return { list: existing, changed: false };
  const next = [...existing];
  let changed = false;

  for (const item of incoming) {
    const idx = next.findIndex((x) => x.id === item.id);
    if (idx >= 0) {
      if (equals && !equals(next[idx], item)) {
        next[idx] = item;
        changed = true;
      }
    } else {
      next.unshift(item);
      changed = true;
    }
  }
  return { list: next, changed };
}

export async function pullAllOrgsIntoSuperadmin(state: AdminStoreState): Promise<{
  next: AdminStoreState;
  changed: boolean;
  orgStatuses: Record<OrgName, OrgSyncHealth>;
}> {
  const orgStatuses: Record<OrgName, OrgSyncHealth> = {
    'Poise on Paper': 'offline',
    Allure: 'offline',
    Fitte: 'offline',
  };

  let current = state;
  let anyChanged = false;

  await Promise.all(
    ORG_CLIENTS.map(async ({ org, client }) => {
      if (!client) return;
      try {
        const [
          pRes,
          nativeProdRes,
          sRes,
          nativeFactRes,
          nativeOrdRes,
          mvRes,
          nativeMvRes,
          dmgRes,
          nativeDmgRes,
          inqRes,
          nativeTktRes,
          rrRes,
          accRes,
          nativeCustRes,
          actRes,
          nativeSecRes,
          authRes,
          nativeLoginRes,
        ] = await Promise.all([
          client.from('stg_products').select('*'),
          client.from('products').select('*'),
          client.from('stg_sales_facts').select('*').order('date', { ascending: false }).limit(1000),
          client.from('fact_sales').select('*').limit(500),
          client.from('orders').select('*').limit(200),
          client.from('stg_stock_movements').select('*').order('date', { ascending: false }).limit(100),
          client.from('inventory_movements').select('*').order('created_at', { ascending: false }).limit(100),
          client.from('stg_damages').select('*').order('date', { ascending: false }).limit(100),
          client.from('return_damages').select('*').limit(100),
          client.from('stg_inquiries').select('*').order('date', { ascending: false }).limit(100),
          client.from('tickets').select('*').order('created_at', { ascending: false }).limit(100),
          client.from('stg_restock_requests').select('*').order('date', { ascending: false }).limit(100),
          client.from('stg_org_accounts').select('*'),
          client.from('customers').select('*').limit(100),
          client.from('stg_activity_logs').select('*').order('date', { ascending: false }).limit(100),
          client.from('security_logs').select('*').order('created_at', { ascending: false }).limit(100),
          client.from('stg_auth_logs').select('*').order('date', { ascending: false }).limit(100),
          client.from('login_attempts').select('*').limit(100),
        ]);

        if (isMissingSchema(pRes.error) && isMissingSchema(nativeProdRes.error)) {
          orgStatuses[org] = 'schema_missing';
          return;
        }
        if (pRes.error && nativeProdRes.error) {
          orgStatuses[org] = 'offline';
          return;
        }

        orgStatuses[org] = 'live';

        // 1. Products (stg_products; filter out duplicate Allure prod_* uploads)
        const orgProducts: ProductItem[] = ((pRes.data || []) as Record<string, unknown>[])
          .filter((r) => !(org === 'Allure' && String(r.id || '').startsWith('prod_')))
          .map((r) => ({
          id: String(r.id),
          sku: String(r.sku),
          name: String(r.name),
          org,
          category: String(r.category || 'Collection'),
          unitPrice: Number(r.unit_price) || 0,
          unitCost: Number(r.unit_cost) || 0,
          stock: Number(r.stock) || 0,
          reorderPoint: Number(r.reorder_point) || 10,
          source: 'Org Sync',
          addedAt: r.added_at ? String(r.added_at) : undefined,
        }));

        // Only fall back to native products table when stg_products has no authoritative catalog for this org
        if (orgProducts.length === 0 && !nativeProdRes.error && Array.isArray(nativeProdRes.data)) {
          for (const r of nativeProdRes.data as Record<string, unknown>[]) {
            const sku = String(r.sku || r.product_id || r.id || '');
            const id = String(r.product_id || r.id || sku);
            const price = Number(r.sale_price ?? r.price ?? 0) || 0;
            const cost = Number(r.cost ?? r.unit_cost ?? Math.round(price * 0.42)) || 0;
            const item: ProductItem = {
              id,
              sku,
              name: String(r.name || ''),
              org,
              category: String(r.product_type || r.category || 'Collection'),
              unitPrice: price,
              unitCost: cost,
              stock: Number(r.units_on_hand ?? r.stock ?? 0) || 0,
              reorderPoint: Number(r.reorder_level ?? r.reorder_point ?? 10) || 10,
              source: 'Org Sync',
              addedAt: r.created_at ? String(r.created_at) : undefined,
            };
            if (!item.name) continue;
            const normName = item.name.trim().toLowerCase();
            const existingIdx = orgProducts.findIndex(
              (p) => p.sku === item.sku || p.id === item.id || p.name.trim().toLowerCase() === normName
            );
            if (existingIdx >= 0) {
              orgProducts[existingIdx] = { ...orgProducts[existingIdx], ...item, id: orgProducts[existingIdx].id };
            } else {
              orgProducts.push(item);
            }
          }
        }

        // 2. Sales Facts (stg_sales_facts + native orders; skip legacy sf-*, all-fs-*, pop-item_*, and partial Poise pop-ORD-*)
        const isAllowedFactId = (rawId: unknown) => {
          const sid = String(rawId || '');
          if (sid.startsWith('sf-') || sid.startsWith('all-fs-') || sid.startsWith('pop-item_')) return false;
          if (org === 'Poise on Paper' && sid.startsWith('pop-ORD-')) return false;
          return true;
        };
        const orgSales: SalesFactRow[] = ((sRes.data || []) as Record<string, unknown>[])
          .filter((r) => isAllowedFactId(r.id))
          .map((r) => ({
          id: String(r.id),
          orderNumber: String(r.order_number),
          date: String(r.date),
          timestamp: String(r.timestamp),
          year: Number(r.year) as SalesFactRow['year'],
          quarter: r.quarter as SalesFactRow['quarter'],
          month: Number(r.month),
          monthLabel: String(r.month_label),
          org,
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
        }));

        // Avoid double-counting: Allure pushes real alr-* facts directly to HQ stg_sales_facts
        if (org !== 'Allure' && orgSales.length === 0 && !nativeFactRes.error && Array.isArray(nativeFactRes.data)) {
          nativeFactRes.data.forEach((r: Record<string, unknown>, idx) => {
            const mName = String(r.month || 'Jan');
            const mIdx = MONTH_NAMES.indexOf(mName);
            const month = mIdx >= 0 ? mIdx + 1 : 1;
            const year = (Number(r.year) || 2026) as SalesFactRow['year'];
            const gross = Number(r.sales_amount || 0);
            const disc = Number(r.discount_amount || 0);
            const net = Math.max(0, gross - disc);
            const profit = Number(r.profit ?? Math.round(net * 0.55));
            const cost = Math.max(0, net - profit);
            const qty = Math.max(1, Number(r.quantity_sold || 1));
            orgSales.push({
              id: `${org.slice(0, 3).toLowerCase()}-fs-${String(r.id)}`,
              orderNumber: String(r.order_number || `ORD-${idx}`),
              date: `${year}-${String(month).padStart(2, '0')}-${String(1 + (idx % 28)).padStart(2, '0')}`,
              timestamp: `${String(9 + (idx % 9)).padStart(2, '0')}:${String((idx * 7) % 60).padStart(2, '0')}:00`,
              year,
              quarter: (String(r.quarter || 'Q1') as SalesFactRow['quarter']),
              month,
              monthLabel: MONTH_NAMES[month - 1] || 'Jan',
              org,
              productId: String(r.product_id || ''),
              product: String(r.product_name || 'Item'),
              category: String(r.category || 'Collection'),
              region: String(r.region) === 'NCR' ? 'Metro Manila' : String(r.region || 'Metro Manila'),
              city: String(r.city || 'Makati'),
              customer: String(r.customer_name || 'Patron'),
              segment: normSegment(String(r.customer_segment || r.customer_tier || '')),
              paymentMethod: normPayment(String(r.payment_method || '')),
              qty,
              unitPrice: Math.round(gross / qty),
              discount: disc,
              cost,
              grossSales: gross,
              netRevenue: net,
              profit,
              returned: Number(r.returns_qty || 0) > 0,
            });
          });
        }

        if (!nativeOrdRes.error && Array.isArray(nativeOrdRes.data)) {
          const existingOrderNums = new Set(orgSales.map((s) => s.orderNumber));
          nativeOrdRes.data.forEach((o: Record<string, unknown>, oIdx) => {
            const ordNo = String(o.order_number || `ORD-${oIdx}`);
            if (existingOrderNums.has(ordNo)) return;
            const placed = String(o.placed_at || o.created_at || '2026-12-11T09:00:00Z');
            const date = placed.slice(0, 10);
            const timestamp = placed.slice(11, 19) || '09:00:00';
            const [yStr, mStr] = date.split('-');
            const year = (Number(yStr) || 2026) as SalesFactRow['year'];
            const month = Number(mStr) || 12;
            const items = Array.isArray(o.items) ? (o.items as Record<string, unknown>[]) : [];
            if (!items.length && Number(o.total_amount ?? o.total ?? 0) > 0) {
              const tot = Number(o.total_amount ?? o.total ?? 0);
              const disc = Number(o.discount_amount ?? o.discount ?? 0);
              const cost = Math.round(tot * 0.42);
              const addr = (o.shipping_address || {}) as Record<string, unknown>;
              orgSales.push({
                id: `${org === 'Poise on Paper' ? 'pop' : org.slice(0, 3).toLowerCase()}-ord-${ordNo}`,
                orderNumber: ordNo,
                date,
                timestamp,
                year,
                quarter: `Q${Math.ceil(month / 3)}` as SalesFactRow['quarter'],
                month,
                monthLabel: MONTH_NAMES[month - 1] || 'Dec',
                org,
                productId: `${org.slice(0, 3).toLowerCase()}-order`,
                product: `${org} Order (${String(o.voucher_code || o.coupon_code || 'Standard')})`,
                category: org === 'Poise on Paper' ? 'Journals & Stationery' : 'Collection',
                region: String(o.region || addr.province || 'Metro Manila'),
                city: String(o.city || addr.city || 'Makati'),
                customer: String(o.customer_name || o.user_email || o.customer_email || 'Patron'),
                segment: 'Returning',
                paymentMethod: normPayment(String(o.payment_method || '')),
                qty: 1,
                unitPrice: tot,
                discount: disc,
                cost,
                grossSales: tot + disc,
                netRevenue: tot,
                profit: Math.max(0, tot - cost),
                returned: String(o.status || '').toLowerCase().includes('return'),
              });
              return;
            }
            items.forEach((it, iIdx) => {
              const qty = Math.max(1, Number(it.quantity || 1));
              const unitPrice = Number(it.unit_price || 0);
              const lineTotal = Number(it.line_total || unitPrice * qty);
              const disc = iIdx === 0 ? Number(o.discount || 0) : 0;
              const net = Math.max(0, lineTotal - disc);
              const cost = Math.round(net * 0.42);
              orgSales.push({
                id: `${org.slice(0, 3).toLowerCase()}-ord-${String(o.order_number || oIdx)}-${iIdx}`,
                orderNumber: String(o.order_number || `ORD-${oIdx}`),
                date,
                timestamp,
                year,
                quarter: `Q${Math.ceil(month / 3)}` as SalesFactRow['quarter'],
                month,
                monthLabel: MONTH_NAMES[month - 1] || 'Dec',
                org,
                productId: String(it.product_id || ''),
                product: String(it.name || it.product_name || 'Item'),
                category: String(it.category || 'Collection'),
                region: String(o.region) === 'NCR' ? 'Metro Manila' : String(o.region || 'Metro Manila'),
                city: String(o.city || 'Makati'),
                customer: String(o.customer_name || o.user_email || 'Patron'),
                segment: 'Returning',
                paymentMethod: normPayment(String(o.payment_method || '')),
                qty,
                unitPrice,
                discount: disc,
                cost,
                grossSales: lineTotal,
                netRevenue: net,
                profit: Math.max(0, net - cost),
                returned: String(o.status || '').toLowerCase().includes('return'),
              });
            });
          });
        }

        // 3. Stock Movements
        const orgMovements: StockMovement[] = ((mvRes.data || []) as Record<string, unknown>[]).map((r) => ({
          id: String(r.id),
          date: String(r.date),
          timestamp: String(r.timestamp),
          productId: String(r.product_id),
          product: String(r.product),
          org,
          delta: Number(r.delta),
          reason: r.reason as StockMovement['reason'],
          ref: String(r.ref),
        }));

        if (!nativeMvRes.error && Array.isArray(nativeMvRes.data)) {
          (nativeMvRes.data as Record<string, unknown>[]).forEach((r) => {
            const iso = String(r.created_at || '2026-12-11T09:00:00Z');
            orgMovements.push({
              id: `${org.slice(0, 3).toLowerCase()}-nmv-${String(r.id)}`,
              date: iso.slice(0, 10),
              timestamp: iso.slice(11, 19) || '09:00:00',
              productId: String(r.product_id || ''),
              product: String(r.product_name || 'SKU'),
              org,
              delta: Number(r.quantity ?? r.delta ?? 0),
              reason: normMoveReason(String(r.type || '')),
              ref: String(r.order_ref || r.ref || r.note || 'LOG'),
            });
          });
        }

        // 4. Damages
        const orgDamages: DamageRecord[] = ((dmgRes.data || []) as Record<string, unknown>[]).map((r) => ({
          id: String(r.id),
          date: String(r.date),
          timestamp: String(r.timestamp),
          productId: String(r.product_id),
          product: String(r.product),
          org,
          qty: Number(r.qty),
          lossAmount: Number(r.loss_amount),
          reason: String(r.reason),
          reportedBy: String(r.reported_by),
        }));

        if (!nativeDmgRes.error && Array.isArray(nativeDmgRes.data)) {
          (nativeDmgRes.data as Record<string, unknown>[])
            .filter((r) => String(r.type || '').toLowerCase() === 'damage')
            .forEach((r) => {
              const iso = String(r.logged_at || r.created_at || '2026-12-10T09:00:00Z');
              orgDamages.push({
                id: `${org.slice(0, 3).toLowerCase()}-ndmg-${String(r.id)}`,
                date: iso.slice(0, 10),
                timestamp: iso.slice(11, 19) || '09:00:00',
                productId: String(r.product_id || ''),
                product: String(r.product_name || 'SKU'),
                org,
                qty: Number(r.quantity ?? r.qty ?? 1),
                lossAmount: Number(r.refund_amount || 650),
                reason: String(r.reason || 'Damaged stock'),
                reportedBy: String(r.customer_email || `admin@${org.toLowerCase().replace(/\s+/g, '')}.ph`),
              });
            });
        }

        // 5. Inquiries (stg_inquiries + native tickets)
        const orgInquiries: DirectInquiry[] = ((inqRes.data || []) as Record<string, unknown>[]).map((r) => ({
          id: String(r.id),
          name: String(r.name),
          email: String(r.email),
          house: org,
          piece: r.piece ? String(r.piece) : undefined,
          note: String(r.note),
          date: String(r.date),
          timestamp: String(r.timestamp),
          status: r.status as DirectInquiry['status'],
        }));

        if (!nativeTktRes.error && Array.isArray(nativeTktRes.data)) {
          (nativeTktRes.data as Record<string, unknown>[]).forEach((r) => {
            const iso = String(r.created_at || r.updated_at || '2026-12-11T09:00:00Z');
            const st = String(r.status || 'Open').toLowerCase();
            orgInquiries.push({
              id: `${org.slice(0, 3).toLowerCase()}-tkt-${String(r.id)}`,
              name: String(r.name || r.customer_name || 'Patron'),
              email: String(r.email || r.customer_email || ''),
              house: org,
              piece: r.order_number ? String(r.order_number) : r.subject ? String(r.subject) : undefined,
              note: String(r.message || r.subject || ''),
              date: iso.slice(0, 10),
              timestamp: iso.slice(11, 19) || '09:00:00',
              status: st.includes('resolv') ? 'Archived' : st.includes('prog') ? 'Replied' : 'New',
            });
          });
        }

        // 6. Restock Requests
        const orgRequests: RestockRequest[] = ((rrRes.data || []) as Record<string, unknown>[]).map((r) => ({
          id: String(r.id),
          date: String(r.date),
          timestamp: String(r.timestamp),
          org,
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
        }));

        // 7. Accounts (stg_org_accounts + native customers/admin)
        const orgAccounts: OrgAccount[] = ((accRes.data || []) as Record<string, unknown>[]).map((r) => ({
          id: String(r.id),
          name: String(r.name),
          email: String(r.email),
          org,
          role: r.role as OrgAccount['role'],
          passwordHash: String(r.password_hash),
          status: r.status as OrgAccount['status'],
          failedAttempts: Number(r.failed_attempts),
          lockedUntil: r.locked_until ? String(r.locked_until) : null,
          lastLogin: String(r.last_login),
          createdAt: String(r.created_at),
        }));

        if (!nativeCustRes.error && Array.isArray(nativeCustRes.data)) {
          (nativeCustRes.data as Record<string, unknown>[]).forEach((r) => {
            const email = String(r.email || '');
            if (!email) return;
            const roleRaw = String(r.role || '').toLowerCase();
            orgAccounts.push({
              id: `${org.slice(0, 3).toLowerCase()}-cust-${String(r.id || email)}`,
              name: String(r.full_name || email),
              email,
              org,
              role: roleRaw === 'admin' ? 'House Director' : 'Atelier Staff',
              passwordHash: 'SyncedViaOrg',
              status: 'active',
              failedAttempts: 0,
              lockedUntil: null,
              lastLogin: String(r.updated_at || r.created_at || '2026-12-11').slice(0, 19).replace('T', ' '),
              createdAt: String(r.created_at || '2026-12-09').slice(0, 10),
            });
          });
        }

        // Keep External System security_logs & login_attempts strictly in External Logs tab (Category B)
        const orgActs: ActivityLog[] = ((actRes.data || []) as Record<string, unknown>[]).map((r) => ({
          id: String(r.id),
          date: String(r.date),
          timestamp: String(r.timestamp),
          actor: String(r.actor),
          org,
          action: String(r.action),
          detail: String(r.detail),
          category: r.category as ActivityLog['category'],
        }));

        const orgAuths: AuthAttemptLog[] = ((authRes.data || []) as Record<string, unknown>[]).map((r) => ({
          id: String(r.id),
          date: String(r.date),
          timestamp: String(r.timestamp),
          email: String(r.email),
          org,
          status: r.status as AuthAttemptLog['status'],
          reason: String(r.reason),
          ip: String(r.ip),
        }));

        // Merge products deduplicated by SKU or ID
        const pMerge = (() => {
          const next = [...current.products];
          let changed = false;
          for (const item of orgProducts) {
            const idx = next.findIndex((x) => x.id === item.id || (x.org === item.org && x.sku === item.sku));
            if (idx >= 0) {
              const prev = next[idx];
              if (prev.stock !== item.stock || prev.unitPrice !== item.unitPrice || prev.name !== item.name) {
                next[idx] = { ...prev, ...item, id: prev.id };
                changed = true;
              }
            } else {
              next.unshift(item);
              changed = true;
            }
          }
          return { list: next, changed };
        })();

        const sMerge = mergeById(current.sales, orgSales, (a, b) => a.returned === b.returned);
        const mvMerge = mergeById(current.stockMovements, orgMovements);
        const dmgMerge = mergeById(current.damages, orgDamages);
        const inqMerge = mergeById(current.inquiries, orgInquiries, (a, b) => a.status === b.status);
        const rrRank: Record<string, number> = {
          Pending: 0,
          'Supplier Contacted': 1,
          'Cleared & Delivery Scheduled': 2,
        };
        const rrMerge = (() => {
          if (!orgRequests.length) return { list: current.restockRequests, changed: false };
          const next = [...current.restockRequests];
          let changed = false;
          for (const incoming of orgRequests) {
            const idx = next.findIndex((x) => x.id === incoming.id);
            if (idx >= 0) {
              const ex = next[idx];
              const exRank = rrRank[ex.status] ?? 0;
              const inRank = rrRank[incoming.status] ?? 0;
              const status = inRank > exRank ? incoming.status : ex.status;
              const merged: RestockRequest = {
                ...ex,
                product: incoming.product || ex.product,
                productId: incoming.productId || ex.productId,
                currentStock: incoming.currentStock,
                requestedQty: incoming.requestedQty || ex.requestedQty,
                note: incoming.note || ex.note,
                status,
                adminReply: ex.adminReply || incoming.adminReply,
                notifiedBackAt: ex.notifiedBackAt || incoming.notifiedBackAt,
                poNumber: ex.poNumber || incoming.poNumber,
                supplierId: ex.supplierId || incoming.supplierId,
                supplierName: ex.supplierName || incoming.supplierName,
              };
              if (
                merged.product !== ex.product ||
                merged.currentStock !== ex.currentStock ||
                merged.note !== ex.note ||
                merged.status !== ex.status ||
                merged.adminReply !== ex.adminReply ||
                merged.poNumber !== ex.poNumber
              ) {
                next[idx] = merged;
                changed = true;
              }
            } else {
              next.unshift(incoming);
              changed = true;
            }
          }
          return { list: next, changed };
        })();
        const accMerge = mergeById(
          current.accounts,
          orgAccounts,
          (a, b) => a.status === b.status && a.passwordHash === b.passwordHash
        );
        const actMerge = mergeById(current.activityLogs, orgActs);
        const authMerge = mergeById(current.authLogs, orgAuths);

        if (
          pMerge.changed ||
          sMerge.changed ||
          mvMerge.changed ||
          dmgMerge.changed ||
          inqMerge.changed ||
          rrMerge.changed ||
          accMerge.changed ||
          actMerge.changed ||
          authMerge.changed
        ) {
          anyChanged = true;
          current = {
            ...current,
            products: pMerge.list,
            sales: sMerge.list,
            stockMovements: mvMerge.list,
            damages: dmgMerge.list,
            inquiries: inqMerge.list,
            restockRequests: rrMerge.list,
            accounts: accMerge.list,
            activityLogs: actMerge.list,
            authLogs: authMerge.list,
          };
        }
      } catch {
        orgStatuses[org] = 'offline';
      }
    })
  );

  if (anyChanged) {
    saveStore(current);
    pushStoreToSupabase(current);
  }

  return { next: current, changed: anyChanged, orgStatuses };
}

export function pushRestockClearanceToOrg(req: RestockRequest): void {
  const client = getOrgSupabase(req.org);
  if (!client) return;
  void client.from('stg_restock_requests').upsert({
    id: req.id,
    date: req.date,
    timestamp: req.timestamp,
    org: req.org,
    requested_by: req.requestedBy,
    product_id: req.productId,
    product: req.product,
    current_stock: req.currentStock,
    requested_qty: req.requestedQty,
    note: req.note,
    status: req.status,
    supplier_id: req.supplierId || null,
    supplier_name: req.supplierName || null,
    po_number: req.poNumber || null,
    admin_reply: req.adminReply || null,
    notified_back_at: req.notifiedBackAt || null,
  });
}

export function subscribeAllOrgRealtime(onAnyOrgChange: () => void): () => void {
  const cleanups: (() => void)[] = [];

  for (const { org, client } of ORG_CLIENTS) {
    if (!client) continue;
    const slug = org.toLowerCase().replace(/[^a-z0-9]/g, '-');
    const channel = client
      .channel(`stg-fed-${slug}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'stg_products' }, onAnyOrgChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, onAnyOrgChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'stg_sales_facts' }, onAnyOrgChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'fact_sales' }, onAnyOrgChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, onAnyOrgChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'stg_inquiries' }, onAnyOrgChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tickets' }, onAnyOrgChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'stg_restock_requests' }, onAnyOrgChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'stg_damages' }, onAnyOrgChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'return_damages' }, onAnyOrgChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'inventory_movements' }, onAnyOrgChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'customers' }, onAnyOrgChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'login_attempts' }, onAnyOrgChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'security_logs' }, onAnyOrgChange)
      .subscribe();

    cleanups.push(() => {
      void client.removeChannel(channel);
    });
  }

  return () => {
    cleanups.forEach((fn) => fn());
  };
}
