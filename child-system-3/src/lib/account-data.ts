import { supabase } from './supabase';
import { INITIAL_ORDERS } from './data';
import { getVerifiedMops, inferFulfilmentStage } from './admin-data';
import { resolvePaymentStatus } from './payment-methods';
import { LS_REWARDS_LEDGER_EXTRA, LS_REWARDS_MAP, parseOrderPointsMeta } from './points';
import {
  CustomerReward,
  Order,
  ReturnDamage,
  RewardsLedgerEntry,
  SupportTicket,
} from './types';
import { formatCurrency } from './format';

export interface SavedAddress {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  address: string;
  street?: string;
  region?: string;
  barangay?: string;
  city: string;
  province: string;
  postalCode: string;
  isDefault: boolean;
}

export function formatPhDate(input?: string | null): string {
  if (!input) return '—';
  const normalized = input.length === 10 ? `${input}T00:00:00+08:00` : input;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return input;
  return new Intl.DateTimeFormat('en-PH', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export function formatPhDateTime(input?: string | null): string {
  if (!input) return '—';
  const normalized = input.length === 10 ? `${input}T12:00:00+08:00` : input;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return input;
  return new Intl.DateTimeFormat('en-PH', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function getPaymentDisplay(order: Order): {
  label: string;
  statusText: string;
  tone: 'sage' | 'terracotta' | 'rose' | 'muted';
  isPaidOrVerified: boolean;
} {
  const mopMap = getVerifiedMops();
  const res = resolvePaymentStatus(order, mopMap[order.id]);
  return {
    label: res.label,
    statusText: res.statusText,
    tone: res.tone,
    isPaidOrVerified: res.isPaidOrVerified,
  };
}

export function isActiveOrder(order: Order): boolean {
  if (order.status === 'cancelled' || order.status === 'refunded') return false;
  const stage = inferFulfilmentStage(order);
  return order.status === 'pending' || (order.status === 'paid' && stage !== 'Delivered');
}

export async function getCustomerOrders(email: string): Promise<{ orders: Order[]; source: 'live' | 'local'; error: string | null }> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) return { orders: [], source: 'local', error: null };

  try {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .ilike('customer_email', cleanEmail)
      .order('order_date', { ascending: false });

    if (!error && data && data.length > 0) {
      return { orders: data as Order[], source: 'live', error: null };
    }
    if (error) {
      const localMatches = INITIAL_ORDERS.filter((o) => o.customer_email.toLowerCase() === cleanEmail);
      return { orders: localMatches, source: 'local', error: null };
    }
  } catch {
    // fallback below
  }

  // Only match the signed-in customer's own email; new accounts get []
  const localMatches = INITIAL_ORDERS.filter((o) => o.customer_email.toLowerCase() === cleanEmail)
    .sort((a, b) => b.order_date.localeCompare(a.order_date));
  return { orders: localMatches, source: 'local', error: null };
}

export async function getCustomerRewardsData(email: string): Promise<{
  reward: CustomerReward | null;
  ledger: RewardsLedgerEntry[];
}> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) return { reward: null, ledger: [] };

  let reward: CustomerReward | null = null;
  let ledger: RewardsLedgerEntry[] = [];

  try {
    const { data: rewData } = await supabase
      .from('customer_rewards')
      .select('email, name, tier, points, updated_at')
      .ilike('email', cleanEmail)
      .maybeSingle();
    if (rewData) reward = rewData as CustomerReward;

    const { data: ledData } = await supabase
      .from('rewards_ledger')
      .select('id, customer_email, delta, balance_after, reason, created_by, created_at')
      .ilike('customer_email', cleanEmail)
      .order('created_at', { ascending: false })
      .limit(20);
    if (ledData) ledger = ledData as RewardsLedgerEntry[];
  } catch {
    // best-effort read
  }

  // Merge client-side synced entries so balances & ledger reflect updates even under anon RLS
  if (typeof window !== 'undefined') {
    try {
      const localMap = JSON.parse(localStorage.getItem(LS_REWARDS_MAP) || '{}') as Record<string, CustomerReward>;
      if (localMap[cleanEmail]) reward = localMap[cleanEmail];
      const localLed = JSON.parse(localStorage.getItem(LS_REWARDS_LEDGER_EXTRA) || '[]') as RewardsLedgerEntry[];
      const mine = localLed.filter((l) => l.customer_email?.toLowerCase() === cleanEmail);
      const seen = new Set<string>();
      ledger = [...mine, ...ledger].filter((l) => {
        if (seen.has(l.id)) return false;
        seen.add(l.id);
        return true;
      }).sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
    } catch {
      // ignore corrupt storage
    }
  }

  return { reward, ledger };
}

export async function getCustomerHelpData(
  email: string,
  orderNumbers: string[]
): Promise<{
  tickets: SupportTicket[];
  returns: ReturnDamage[];
}> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) return { tickets: [], returns: [] };

  let tickets: SupportTicket[] = [];
  let returns: ReturnDamage[] = [];

  try {
    const { data: tktData } = await supabase
      .from('support_tickets')
      .select('id, customer_name, customer_email, subject, status, priority, messages, updated_at')
      .ilike('customer_email', cleanEmail)
      .order('updated_at', { ascending: false });
    if (tktData) tickets = tktData as SupportTicket[];

    if (orderNumbers.length > 0) {
      const { data: rdData } = await supabase
        .from('return_damages')
        .select('id, order_number, sku, product_id, product_name, type, qty, reason, disposition, status, refund_amount, created_at')
        .in('order_number', orderNumbers)
        .eq('type', 'return')
        .order('created_at', { ascending: false });
      if (rdData) returns = rdData as ReturnDamage[];
    }
  } catch {
    // graceful empty
  }

  return { tickets, returns };
}

export function getSavedAddresses(email: string): SavedAddress[] {
  if (typeof window === 'undefined' || !email) return [];
  try {
    const raw = localStorage.getItem(`fitte:addresses:${email.toLowerCase()}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {
    // ignore corrupt storage
  }
  return [];
}

export function saveSavedAddresses(email: string, list: SavedAddress[]): void {
  if (typeof window === 'undefined' || !email) return;
  try {
    localStorage.setItem(`fitte:addresses:${email.toLowerCase()}`, JSON.stringify(list));
  } catch {
    // ignore quota error
  }
}

export async function updateCustomerProfileName(
  userId: string,
  email: string,
  newName: string
): Promise<{ ok: boolean; error?: string }> {
  const cleanName = newName.trim();
  if (cleanName.length < 2) {
    return { ok: false, error: 'Name must be at least 2 characters.' };
  }
  try {
    await supabase.auth.updateUser({ data: { name: cleanName, full_name: cleanName } });
    const { error } = await supabase
      .from('profiles')
      .upsert({ id: userId, email: email.toLowerCase(), name: cleanName }, { onConflict: 'id' });
    if (error) {
      return { ok: false, error: error.message };
    }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Unable to save profile.' };
  }
  return { ok: true };
}

export function openPrintableReceipt(order: Order, mode: 'print' | 'pdf'): boolean {
  if (typeof window === 'undefined') return false;
  const win = window.open('', '_blank', 'width=800,height=900');
  if (!win) return false;

  const payment = getPaymentDisplay(order);
  const ptsMeta = parseOrderPointsMeta(order.notes, order.total);
  const ptsRedeemed = order.points_redeemed || ptsMeta.pointsRedeemed;
  const ptsDiscount = order.points_discount || ptsMeta.discount;
  const isPointsPaidZero = ptsRedeemed >= 500 && order.total === 0;
  const docTitle = payment.isPaidOrVerified || isPointsPaidZero
    ? `Official Receipt · ${order.order_number}`
    : `Order Summary (Unpaid) · ${order.order_number}`;

  const itemRows = order.items
    .map(
      (it) => `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #e5ded6;">
          <strong>${it.name}</strong><br/>
          <span style="font-size:11px;color:#6e6662;">${it.size} · ${it.color}</span>
        </td>
        <td style="padding:10px 8px;border-bottom:1px solid #e5ded6;text-align:center;">${it.quantity}</td>
        <td style="padding:10px 8px;border-bottom:1px solid #e5ded6;text-align:right;">${formatCurrency(it.unit_price)}</td>
        <td style="padding:10px 0;border-bottom:1px solid #e5ded6;text-align:right;">${formatCurrency(it.line_total)}</td>
      </tr>`
    )
    .join('');

  win.document.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8"/>
  <title>${docTitle}</title>
  <style>
    body{font-family:Georgia,serif;background:#F8F5F0;color:#2C221E;margin:0;padding:36px;line-height:1.5;}
    .sheet{max-width:680px;margin:0 auto;background:#fff;border:1px solid #d9d0c7;padding:36px;}
    .brand{font-size:28px;letter-spacing:-0.02em;margin:0;}
    .label{font-family:system-ui,sans-serif;font-size:10px;text-transform:uppercase;letter-spacing:0.22em;color:#C87D65;}
    .meta{display:flex;justify-content:space-between;border-top:1px solid #e5ded6;border-bottom:1px solid #e5ded6;padding:14px 0;margin:20px 0;font-family:system-ui,sans-serif;font-size:12px;}
    table{width:100%;border-collapse:collapse;font-family:system-ui,sans-serif;font-size:12.5px;}
    th{text-align:left;font-size:10px;text-transform:uppercase;letter-spacing:0.18em;color:#6e6662;border-bottom:1px solid #2C221E;padding-bottom:8px;}
    .totals{margin-top:16px;font-family:system-ui,sans-serif;font-size:12.5px;max-width:260px;margin-left:auto;}
    .totals div{display:flex;justify-content:space-between;padding:4px 0;}
    .grand{border-top:1px solid #2C221E;margin-top:6px;padding-top:8px!important;font-weight:600;font-size:14px;}
    .note{margin-top:28px;font-family:system-ui,sans-serif;font-size:11px;color:#6e6662;text-align:center;}
    @media print{body{background:#fff;padding:0;}.sheet{border:none;}}
  </style>
</head>
<body>
  <div class="sheet">
    <div style="display:flex;justify-content:space-between;align-items:flex-end;">
      <div>
        <p class="label">${payment.isPaidOrVerified ? 'Official Receipt' : 'Order Summary · Unpaid'}</p>
        <h1 class="brand">fitte</h1>
      </div>
      <div style="text-align:right;font-family:system-ui,sans-serif;font-size:12px;">
        <strong>${order.order_number}</strong><br/>
        <span>${formatPhDateTime(order.order_date)} (PHT)</span>
      </div>
    </div>
    <div class="meta">
      <div>
        <div class="label" style="margin-bottom:4px;">Billed To</div>
        <strong>${order.customer_name}</strong><br/>
        ${order.customer_email}<br/>
        ${order.customer_phone}
      </div>
      <div style="text-align:right;">
        <div class="label" style="margin-bottom:4px;">Delivered To</div>
        ${order.address}<br/>
        ${order.city}, ${order.province} ${order.postal_code}<br/>
        <span>${isPointsPaidZero ? 'Paid with 500 Atelier Points' : `${payment.label} · ${payment.statusText}`}</span>
      </div>
    </div>
    <table>
      <thead>
        <tr>
          <th>Item</th>
          <th style="text-align:center;">Qty</th>
          <th style="text-align:right;">Unit</th>
          <th style="text-align:right;">Total</th>
        </tr>
      </thead>
      <tbody>${itemRows}</tbody>
    </table>
    <div class="totals">
      <div><span>Subtotal</span><span>${formatCurrency(order.subtotal)}</span></div>
      ${ptsRedeemed > 0 ? `<div style="color:#C87D65;"><span>Atelier Points (−${ptsRedeemed} pts)</span><span>−${formatCurrency(ptsDiscount)}</span></div>` : ''}
      <div><span>Shipping</span><span>${order.shipping === 0 ? 'Complimentary' : formatCurrency(order.shipping)}</span></div>
      <div class="grand"><span>Total (VAT incl.)</span><span>${formatCurrency(order.total)}</span></div>
    </div>
    <p class="note">fitte · a She's That Girl Co. brand · Manila, Philippines${mode === 'pdf' ? ' · Choose "Save as PDF" in the print dialog.' : ''}</p>
  </div>
  <script>window.onload=function(){window.print();};</script>
</body>
</html>`);
  win.document.close();
  return true;
}
