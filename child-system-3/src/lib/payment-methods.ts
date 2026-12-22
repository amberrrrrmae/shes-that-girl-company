import { Order, PaymentMethod } from './types';

export function formatPaymentMethodLabel(method: PaymentMethod | string): string {
  switch (method) {
    case 'card':
      return 'Card';
    case 'bank_transfer':
      return 'Bank Transfer';
    case 'cash_on_delivery':
      return 'Cash on Delivery';
    case 'e_wallet':
      return 'GCash';
    default:
      return String(method || 'Unknown').replace(/_/g, ' ');
  }
}

export function getOrderPaymentLabel(
  order: Pick<Order, 'payment_method' | 'notes'>
): string {
  const n = order.notes || '';
  if (/Method:\s*MariBank QR/i.test(n) || /PaymentRef\(MariBank/i.test(n)) {
    return 'MariBank QR';
  }
  if (/Method:\s*LANDBANK QR/i.test(n) || /PaymentRef\(LANDBANK/i.test(n)) {
    return 'LANDBANK QR';
  }
  return formatPaymentMethodLabel(order.payment_method);
}

export function formatPaymentGroupLabel(method: PaymentMethod | string): string {
  if (method === 'card' || method === 'bank_transfer') return 'Card / Bank';
  if (method === 'cash_on_delivery') return 'Cash on Delivery';
  if (method === 'e_wallet') return 'GCash';
  return formatPaymentMethodLabel(method);
}

export function resolvePaymentStatus(
  order: Pick<Order, 'status' | 'payment_method' | 'notes'>,
  mopState?: 'verified' | 'rejected'
): {
  label: string;
  groupLabel: string;
  statusText: string;
  tone: 'sage' | 'terracotta' | 'rose' | 'muted';
  isPaidOrVerified: boolean;
} {
  const label = getOrderPaymentLabel(order);
  const groupLabel = formatPaymentGroupLabel(order.payment_method);

  if (order.status === 'refunded') {
    return { label, groupLabel, statusText: 'Refunded', tone: 'rose', isPaidOrVerified: false };
  }
  if (order.status === 'cancelled' || mopState === 'rejected') {
    return {
      label,
      groupLabel,
      statusText: mopState === 'rejected' ? 'Payment rejected' : 'Cancelled',
      tone: 'rose',
      isPaidOrVerified: false,
    };
  }
  if (order.payment_method === 'cash_on_delivery') {
    if (order.status === 'fulfilled' || order.status === 'paid' || mopState === 'verified') {
      return { label, groupLabel, statusText: 'Collected', tone: 'sage', isPaidOrVerified: true };
    }
    return { label, groupLabel, statusText: 'Awaiting collection', tone: 'terracotta', isPaidOrVerified: false };
  }
  if (order.status === 'fulfilled' || order.status === 'paid' || mopState === 'verified') {
    return { label, groupLabel, statusText: 'Paid & verified', tone: 'sage', isPaidOrVerified: true };
  }
  return { label, groupLabel, statusText: 'Pending verification', tone: 'terracotta', isPaidOrVerified: false };
}
