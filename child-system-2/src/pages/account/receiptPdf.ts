import { Order } from '../../types';
import { getEffectivePaymentState, isCodPaymentMethod } from '../../lib/paymentMeta';

export const PHT_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export function formatPhtDateTime(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const datePart = new Intl.DateTimeFormat('en-PH', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(d);
  const timePart = new Intl.DateTimeFormat('en-PH', {
    timeZone: 'Asia/Manila',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(d);
  return `${datePart} · ${timePart} PHT`;
}

export function getManilaYearMonth(
  iso?: string | null
): { year: number; monthIndex: number; monthName: string } | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(d);
  const year = Number(parts.find(p => p.type === 'year')?.value || '0');
  const monthNum = Number(parts.find(p => p.type === 'month')?.value || '0');
  if (!year || monthNum < 1 || monthNum > 12) return null;
  return {
    year,
    monthIndex: monthNum - 1,
    monthName: PHT_MONTHS[monthNum - 1],
  };
}

export function verifyOrderOwnership(order: Order | null | undefined, userEmail?: string | null): boolean {
  if (!order || !userEmail) return false;
  return String(order.user_email || '').trim().toLowerCase() === String(userEmail).trim().toLowerCase();
}

export function formatFulfillmentLabel(status: string): string {
  switch (status) {
    case 'Pending':
      return 'Awaiting payment review';
    case 'Placed':
      return 'Order placed';
    case 'Paid':
      return 'Payment confirmed';
    case 'Packed':
      return 'Packed';
    case 'Shipped':
      return 'Shipped';
    case 'Out for delivery':
      return 'Out for delivery';
    case 'Delivered':
      return 'Delivered';
    case 'Cancelled':
      return 'Cancelled';
    default:
      return status || 'Order placed';
  }
}

export function isActiveOrder(order: Order): boolean {
  return order.status !== 'Delivered' && order.status !== 'Cancelled';
}

export function isAwaitingPaymentReview(order: Order): boolean {
  if (isCodPaymentMethod(order.payment_method)) return false;
  return getEffectivePaymentState(order) === 'Pending verification';
}

export function getReceiptMeta(order: Order): {
  label: 'Digital Receipt' | 'Order Summary';
  isOfficialReceipt: boolean;
  paymentStatusLabel: string;
} {
  const payState = getEffectivePaymentState(order);

  if (order.status === 'Cancelled' || payState === 'Rejected') {
    return {
      label: 'Order Summary',
      isOfficialReceipt: false,
      paymentStatusLabel: payState === 'Rejected' ? 'Payment rejected' : 'Cancelled',
    };
  }

  if (order.return_status === 'Refunded') {
    return {
      label: 'Digital Receipt',
      isOfficialReceipt: true,
      paymentStatusLabel: 'Refunded',
    };
  }

  if (payState === 'Pending verification') {
    return {
      label: 'Order Summary',
      isOfficialReceipt: false,
      paymentStatusLabel: 'Pending verification',
    };
  }

  if (payState === 'Awaiting collection') {
    return {
      label: 'Order Summary',
      isOfficialReceipt: false,
      paymentStatusLabel: 'Awaiting collection',
    };
  }

  return {
    label: 'Digital Receipt',
    isOfficialReceipt: true,
    paymentStatusLabel: 'Paid',
  };
}

function pdfAscii(text: string): string {
  return String(text || '')
    .replace(/₱/g, 'PHP ')
    .replace(/[·•]/g, '-')
    .replace(/[—–]/g, '-')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function phpAscii(amount: number): string {
  const n = Number(amount || 0);
  const whole = n % 1 === 0;
  return `PHP ${n.toLocaleString('en-US', {
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

function wrapText(str: string, maxLen: number): string[] {
  const words = str.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length <= maxLen) {
      cur = (cur + ' ' + w).trim();
    } else {
      if (cur) lines.push(cur);
      cur = w.slice(0, maxLen);
    }
  }
  if (cur) lines.push(cur);
  return lines.length > 0 ? lines : [''];
}

function buildPdfBytes(lines: { text: string; size?: number; bold?: boolean; x?: number; y?: number; color?: string }[]): Blob {
  const streamParts: string[] = [];
  for (const item of lines) {
    const font = item.bold ? '/F2' : '/F1';
    const size = item.size || 10;
    const x = item.x ?? 48;
    const y = item.y ?? 750;
    const color = item.color || '0.439 0.125 0.267'; // plum #702044
    streamParts.push(`${color} rg`);
    streamParts.push(`BT ${font} ${size} Tf 1 0 0 1 ${x} ${y} Tm (${pdfAscii(item.text)}) Tj ET`);
  }
  const stream = streamParts.join('\n');

  const objects: string[] = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >> endobj',
    '4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >> endobj',
    `6 0 obj << /Length ${stream.length} >> stream\n${stream}\nendstream endobj`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj + '\n';
  }
  const xrefPos = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;

  return new Blob([pdf], { type: 'application/pdf' });
}

export function downloadOrderReceiptPdf(order: Order, userEmail: string): { success: boolean; error?: string } {
  if (!verifyOrderOwnership(order, userEmail)) {
    return { success: false, error: 'You are not authorized to download this receipt.' };
  }

  try {
    const meta = getReceiptMeta(order);
    const lines: { text: string; size?: number; bold?: boolean; x?: number; y?: number; color?: string }[] = [];
    let y = 742;

    lines.push({ text: "ALLURE BY SHE'S THAT GIRL CO.", size: 16, bold: true, y });
    y -= 18;
    lines.push({
      text: meta.isOfficialReceipt ? 'OFFICIAL DIGITAL RECEIPT' : 'ORDER SUMMARY (NOT AN OFFICIAL PAID RECEIPT)',
      size: 10,
      bold: true,
      y,
      color: '0.910 0.416 0.608', // rose #E86A9B
    });
    y -= 24;

    lines.push({ text: `Order Reference: ${order.order_number}`, size: 11, bold: true, y });
    y -= 15;
    lines.push({ text: `Date Placed: ${formatPhtDateTime(order.placed_at) || order.placed_at}`, size: 9.5, y });
    y -= 14;
    lines.push({ text: `Payment Method: ${order.payment_method} (${meta.paymentStatusLabel})`, size: 9.5, y });
    y -= 14;
    lines.push({ text: `Fulfillment Status: ${formatFulfillmentLabel(order.status)}`, size: 9.5, y });
    if (order.tracking_number) {
      y -= 14;
      lines.push({ text: `Tracking Number: ${order.tracking_number}`, size: 9.5, y });
    }
    if (order.return_status && order.return_status !== 'None') {
      y -= 14;
      lines.push({ text: `Return / Refund Status: ${order.return_status}`, size: 9.5, bold: true, y });
    }

    y -= 22;
    lines.push({ text: 'DELIVER TO', size: 8.5, bold: true, y, color: '0.910 0.416 0.608' });
    y -= 13;
    lines.push({ text: `${order.customer_name} (${order.phone})`, size: 9.5, y });
    const addr = [order.address_line, order.barangay, order.city, order.province, order.region, order.postal_code]
      .filter(Boolean)
      .join(', ');
    for (const aLine of wrapText(addr, 76)) {
      y -= 13;
      lines.push({ text: aLine, size: 9, y });
    }

    y -= 22;
    lines.push({ text: 'ITEMIZED PURCHASES', size: 8.5, bold: true, y, color: '0.910 0.416 0.608' });
    y -= 14;
    lines.push({ text: 'Item', size: 9, bold: true, x: 48, y });
    lines.push({ text: 'Qty', size: 9, bold: true, x: 350, y });
    lines.push({ text: 'Unit', size: 9, bold: true, x: 400, y });
    lines.push({ text: 'Total', size: 9, bold: true, x: 490, y });
    y -= 6;
    lines.push({ text: '______________________________________________________________________________', size: 8, y, color: '0.80 0.72 0.76' });
    y -= 14;

    const items = Array.isArray(order.items) ? order.items : [];
    for (const it of items) {
      if (y < 140) break;
      const itemLabel = it.name || 'Item';
      lines.push({ text: itemLabel.slice(0, 48), size: 9, x: 48, y });
      lines.push({ text: String(it.quantity || 1), size: 9, x: 350, y });
      lines.push({ text: phpAscii(it.unit_price), size: 9, x: 400, y });
      lines.push({ text: phpAscii(it.line_total), size: 9, x: 490, y });
      y -= 15;
    }

    y -= 6;
    lines.push({ text: '______________________________________________________________________________', size: 8, y, color: '0.80 0.72 0.76' });
    y -= 18;

    const addTotalRow = (label: string, val: string, bold = false) => {
      lines.push({ text: label, size: bold ? 11 : 9.5, bold, x: 330, y });
      lines.push({ text: val, size: bold ? 11 : 9.5, bold, x: 465, y });
      y -= bold ? 18 : 14;
    };

    addTotalRow('Subtotal:', phpAscii(order.subtotal));
    if (order.discount > 0) {
      addTotalRow(`Discount${order.coupon_code ? ` (${order.coupon_code})` : ''}:`, `-${phpAscii(order.discount)}`);
    }
    if (order.points_redeemed > 0) {
      addTotalRow('Points Redeemed:', `${order.points_redeemed} pts`);
    }
    addTotalRow('Shipping Fee:', order.shipping_fee === 0 ? 'FREE' : phpAscii(order.shipping_fee));
    addTotalRow(meta.isOfficialReceipt ? 'Total Paid:' : 'Order Total:', phpAscii(order.total), true);

    if (order.return_status === 'Refunded') {
      addTotalRow('Refunded:', `-${phpAscii(order.total)}`);
      addTotalRow('Net Paid:', phpAscii(0), true);
    }

    lines.push({
      text: 'Thank you for shopping with ALLURE by She\'s That Girl Co. - Iloilo City, Philippines - hello@allure.ph',
      size: 8,
      x: 48,
      y: 48,
      color: '0.55 0.40 0.47',
    });

    const blob = buildPdfBytes(lines);
    const filename = meta.isOfficialReceipt
      ? `ALLURE-Receipt-${order.order_number}.pdf`
      : `ALLURE-OrderSummary-${order.order_number}.pdf`;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Unable to generate receipt PDF.' };
  }
}

export function printOrderReceipt(order: Order, userEmail: string): { success: boolean; error?: string } {
  if (!verifyOrderOwnership(order, userEmail)) {
    return { success: false, error: 'You are not authorized to print this receipt.' };
  }
  const win = window.open('', '_blank', 'width=760,height=900');
  if (!win) {
    return { success: false, error: 'Pop-up blocked. Allow pop-ups to print your receipt.' };
  }
  const meta = getReceiptMeta(order);
  const esc = (s: unknown) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  const fmt = (n: number) =>
    `₱${Number(n || 0).toLocaleString('en-PH', {
      minimumFractionDigits: n % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    })}`;
  const itemsHtml = (order.items || [])
    .map(
      it => `
      <tr>
        <td style="padding:10px 8px;border-bottom:1px solid #f0dbe4;">${esc(it.name)}${it.category ? `<div style="font-size:11px;color:#8a5d71;">${esc(it.category)}</div>` : ''}</td>
        <td style="padding:10px 8px;border-bottom:1px solid #f0dbe4;text-align:center;">${esc(it.quantity)}</td>
        <td style="padding:10px 8px;border-bottom:1px solid #f0dbe4;text-align:right;">${fmt(it.unit_price)}</td>
        <td style="padding:10px 8px;border-bottom:1px solid #f0dbe4;text-align:right;font-weight:600;">${fmt(it.line_total)}</td>
      </tr>`
    )
    .join('');

  win.document.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${esc(meta.label)} — ${esc(order.order_number)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #702044; padding: 36px; max-width: 680px; margin: 0 auto; }
    .eyebrow { font-size: 10px; letter-spacing: 0.22em; text-transform: uppercase; color: #E86A9B; font-weight: 700; }
    h1 { margin: 4px 0 2px; font-size: 26px; font-family: Georgia, serif; }
    .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin: 22px 0; padding: 16px; background: #FFF7FB; border: 1px solid #ecd6df; border-radius: 14px; font-size: 12px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 12px; }
    th { text-align: left; padding: 8px; font-size: 10px; text-transform: uppercase; letter-spacing: 0.14em; color: #8a5d71; border-bottom: 1.5px solid #702044; }
    .totals { margin-top: 18px; margin-left: auto; width: 280px; font-size: 13px; }
    .totals div { display: flex; justify-content: space-between; padding: 4px 0; }
    .grand { border-top: 1.5px solid #702044; margin-top: 6px; padding-top: 8px; font-size: 16px; font-weight: 700; }
    .foot { margin-top: 36px; text-align: center; font-size: 11px; color: #8a5d71; border-top: 1px solid #f0dbe4; padding-top: 12px; }
    @media print { body { padding: 16px; } }
  </style>
</head>
<body>
  <div class="eyebrow">${esc(meta.isOfficialReceipt ? 'Official Digital Receipt' : 'Order Summary')}</div>
  <h1>ALLURE by She&apos;s That Girl Co.</h1>
  <div style="font-size:12px;color:#8a5d71;">Order Reference: <strong>${esc(order.order_number)}</strong> · ${esc(formatPhtDateTime(order.placed_at))}</div>
  <div class="meta">
    <div>
      <strong>Deliver to</strong><br/>
      ${esc(order.customer_name)}<br/>
      ${esc(order.address_line)}, ${esc(order.barangay)}<br/>
      ${esc(order.city)}, ${esc(order.province)}, ${esc(order.region)} ${esc(order.postal_code)}<br/>
      ${esc(order.phone)}
    </div>
    <div>
      <strong>Payment &amp; Status</strong><br/>
      Method: ${esc(order.payment_method)}<br/>
      Payment: ${esc(meta.paymentStatusLabel)}<br/>
      Fulfillment: ${esc(formatFulfillmentLabel(order.status))}<br/>
      ${order.tracking_number ? `Tracking: ${esc(order.tracking_number)}<br/>` : ''}
      ${order.return_status && order.return_status !== 'None' ? `Refund: ${esc(order.return_status)}` : ''}
    </div>
  </div>
  <table>
    <thead><tr><th>Item</th><th style="text-align:center;">Qty</th><th style="text-align:right;">Unit</th><th style="text-align:right;">Total</th></tr></thead>
    <tbody>${itemsHtml}</tbody>
  </table>
  <div class="totals">
    <div><span>Subtotal</span><span>${fmt(order.subtotal)}</span></div>
    ${order.discount > 0 ? `<div><span>Discount${order.coupon_code ? ` (${esc(order.coupon_code)})` : ''}</span><span>-${fmt(order.discount)}</span></div>` : ''}
    ${order.points_redeemed > 0 ? `<div><span>Points redeemed</span><span>${esc(order.points_redeemed)} pts</span></div>` : ''}
    <div><span>Shipping fee</span><span>${order.shipping_fee === 0 ? 'FREE' : fmt(order.shipping_fee)}</span></div>
    <div class="grand"><span>${esc(meta.isOfficialReceipt ? 'Total paid' : 'Order total')}</span><span>${fmt(order.total)}</span></div>
    ${order.return_status === 'Refunded' ? `<div><span>Refunded</span><span>-${fmt(order.total)}</span></div><div class="grand"><span>Net paid</span><span>${fmt(0)}</span></div>` : ''}
  </div>
  <div class="foot">Thank you for being part of the Allure circle · Iloilo City, Philippines · hello@allure.ph</div>
  <script>window.onload = function(){ window.print(); };</script>
</body>
</html>`);
  win.document.close();
  return { success: true };
}
