export type PaymentState =
  | 'Pending verification'
  | 'Paid'
  | 'Awaiting collection'
  | 'Rejected';

export interface OrderPaymentMeta {
  payment_state?: PaymentState;
  payment_reference?: string;
  payment_proof_name?: string;
  payment_verified_at?: string;
}

const META_MARKER_PREFIX = '[ALLURE_PAY_META:';
const META_MARKER_SUFFIX = ']';

export const CHECKOUT_PAYMENT_METHODS = [
  'MariBank QR',
  'LANDBANK QR',
  'GCash',
  'Cash on Delivery',
] as const;

export type CheckoutPaymentMethod = (typeof CHECKOUT_PAYMENT_METHODS)[number];

export interface PaymentAccountInfo {
  id: CheckoutPaymentMethod;
  title: string;
  shortNote: string;
  recipient?: string;
  accountLabel?: string;
  accountValue?: string;
  copyLabel?: string;
  qrPath?: string;
  qrDownloadName?: string;
  requiresReference: boolean;
}

export const PAYMENT_ACCOUNTS: Record<CheckoutPaymentMethod, PaymentAccountInfo> = {
  'MariBank QR': {
    id: 'MariBank QR',
    title: 'MariBank QR',
    shortNote: 'Scan to pay via InstaPay · Cindy Mae Tabusares (****6571)',
    recipient: 'Cindy Mae Tabusares',
    accountLabel: 'Account',
    accountValue: 'MariBank (****6571)',
    qrPath: '/qr/maribank-qr.jpg',
    qrDownloadName: 'ALLURE-MariBank-QR.jpg',
    requiresReference: true,
  },
  'LANDBANK QR': {
    id: 'LANDBANK QR',
    title: 'LANDBANK QR',
    shortNote: 'Scan to pay via InstaPay · Cindy Mae Tabusares',
    recipient: 'Cindy Mae Tabusares',
    accountLabel: 'Account Number',
    accountValue: '3496132296',
    copyLabel: 'Copy Account Number',
    qrPath: '/qr/landbank-qr.jpg',
    qrDownloadName: 'ALLURE-LANDBANK-QR.jpg',
    requiresReference: true,
  },
  GCash: {
    id: 'GCash',
    title: 'GCash',
    shortNote: 'Send to GCash · CT (09291269736)',
    recipient: 'CT',
    accountLabel: 'Mobile Number',
    accountValue: '09291269736',
    copyLabel: 'Copy Number',
    requiresReference: true,
  },
  'Cash on Delivery': {
    id: 'Cash on Delivery',
    title: 'Cash on Delivery',
    shortNote: 'Pay when your order arrives.',
    requiresReference: false,
  },
};

export function isCodPaymentMethod(method?: string): boolean {
  const m = (method || '').toLowerCase();
  return m.includes('cash') || m.includes('cod');
}

export function requiresTransferVerification(method?: string): boolean {
  return !isCodPaymentMethod(method);
}

/**
 * Encodes payment metadata cleanly into the persisted `notes` column so it survives reloads
 * without altering database schema or exposing proof files publicly.
 */
export function encodeOrderNotesWithPayment(
  userNotes: string | undefined,
  meta: OrderPaymentMeta
): string {
  const cleanNotes = stripOrderPaymentMeta(userNotes || '').trim();
  const payload: OrderPaymentMeta = {};
  if (meta.payment_state) payload.payment_state = meta.payment_state;
  if (meta.payment_reference?.trim()) payload.payment_reference = meta.payment_reference.trim();
  if (meta.payment_proof_name?.trim()) payload.payment_proof_name = meta.payment_proof_name.trim();
  if (meta.payment_verified_at) payload.payment_verified_at = meta.payment_verified_at;
  if (Object.keys(payload).length === 0) return cleanNotes;
  const marker = `${META_MARKER_PREFIX}${JSON.stringify(payload)}${META_MARKER_SUFFIX}`;
  return cleanNotes ? `${cleanNotes}\n${marker}` : marker;
}

export function stripOrderPaymentMeta(rawNotes?: string): string {
  if (!rawNotes) return '';
  const start = rawNotes.indexOf(META_MARKER_PREFIX);
  if (start === -1) return rawNotes;
  const end = rawNotes.indexOf(META_MARKER_SUFFIX, start + META_MARKER_PREFIX.length);
  if (end === -1) return rawNotes;
  return (rawNotes.slice(0, start) + rawNotes.slice(end + 1)).trim();
}

export function parseOrderPaymentMeta(rawNotes?: string): OrderPaymentMeta {
  if (!rawNotes) return {};
  const start = rawNotes.indexOf(META_MARKER_PREFIX);
  if (start === -1) return {};
  const end = rawNotes.indexOf(META_MARKER_SUFFIX, start + META_MARKER_PREFIX.length);
  if (end === -1) return {};
  const jsonStr = rawNotes.slice(start + META_MARKER_PREFIX.length, end);
  try {
    const parsed = JSON.parse(jsonStr);
    if (parsed && typeof parsed === 'object') {
      return parsed as OrderPaymentMeta;
    }
  } catch {
    // ignore malformed marker
  }
  return {};
}

export function getEffectivePaymentState(order: {
  payment_method?: string;
  mop_verified?: string;
  status?: string;
  notes?: string;
  return_status?: string;
}): PaymentState {
  const meta = parseOrderPaymentMeta(order.notes);
  if (order.mop_verified === 'Rejected' || meta.payment_state === 'Rejected') {
    return 'Rejected';
  }
  if (order.mop_verified === 'Verified' || meta.payment_state === 'Paid') {
    return 'Paid';
  }
  if (isCodPaymentMethod(order.payment_method)) {
    if (order.status === 'Delivered') return 'Paid';
    return 'Awaiting collection';
  }
  if (meta.payment_state === 'Pending verification') {
    return 'Pending verification';
  }
  if (order.status === 'Cancelled') return 'Rejected';
  if (
    order.status === 'Paid' ||
    order.status === 'Packed' ||
    order.status === 'Shipped' ||
    order.status === 'Out for delivery' ||
    order.status === 'Delivered'
  ) {
    return 'Paid';
  }
  return 'Pending verification';
}
