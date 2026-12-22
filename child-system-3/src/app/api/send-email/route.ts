import { NextRequest, NextResponse } from 'next/server';

interface OrderEmailItem {
  name: string;
  size?: string;
  color?: string;
  quantity: number;
  line_total: number;
}

interface SendEmailBody {
  type?: 'order_confirmation' | 'newsletter_welcome';
  to: string;
  customerName?: string;
  orderNumber?: string;
  items?: OrderEmailItem[];
  subtotal?: number;
  discount?: number;
  shipping?: number;
  total?: number;
  address?: string;
}

function escapeHtml(input: string): string {
  return String(input || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function peso(amount: number): string {
  return `₱${Math.round(Number(amount || 0)).toLocaleString('en-PH')}`;
}

export async function POST(req: NextRequest) {
  let body: SendEmailBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON payload' }, { status: 400 });
  }

  const to = (body.to || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    return NextResponse.json({ ok: false, error: 'Valid recipient email required' }, { status: 400 });
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return NextResponse.json({
      ok: false,
      configured: false,
      message: 'RESEND_API_KEY not configured yet. Add it in Vercel Environment Variables to enable live email delivery.',
    });
  }

  const from = process.env.RESEND_FROM_EMAIL || 'fitte Studio <onboarding@resend.dev>';
  const isNewsletter = body.type === 'newsletter_welcome';

  const subject = isNewsletter
    ? 'Welcome to The List — fitte'
    : `Order Confirmed · ${escapeHtml(body.orderNumber || 'fitte')}`;

  const itemRows = (body.items || [])
    .map(
      (it) => `
      <tr>
        <td style="padding:8px 0;border-bottom:1px solid #e6dfd5;font-size:13px;color:#2C221E;">
          <strong>${escapeHtml(it.name)}</strong><br/>
          <span style="color:#6d5e57;font-size:11px;">${escapeHtml(it.size || '')}${it.color ? ` · ${escapeHtml(it.color)}` : ''} × ${Number(it.quantity || 1)}</span>
        </td>
        <td style="padding:8px 0;border-bottom:1px solid #e6dfd5;text-align:right;font-size:13px;color:#2C221E;">
          ${peso(it.line_total)}
        </td>
      </tr>`
    )
    .join('');

  const html = isNewsletter
    ? `<div style="font-family:Georgia,serif;background:#F8F5F0;color:#2C221E;padding:32px;max-width:520px;margin:0 auto;border:1px solid #e0d8ce;">
        <p style="font-size:11px;letter-spacing:0.22em;text-transform:uppercase;color:#C87D65;margin:0 0 8px;">fitte · The List</p>
        <h1 style="font-weight:300;font-size:28px;margin:0 0 12px;">You’re on the list.</h1>
        <p style="font-family:sans-serif;font-size:13px;line-height:1.6;color:#5a4d47;margin:0;">
          Members receive first access to small-batch drops, restock alerts, and complimentary shipping on orders over ₱2,500.
        </p>
      </div>`
    : `<div style="font-family:sans-serif;background:#F8F5F0;color:#2C221E;padding:28px;max-width:560px;margin:0 auto;border:1px solid #e0d8ce;">
        <p style="font-size:10px;letter-spacing:0.24em;text-transform:uppercase;color:#C87D65;margin:0 0 6px;">fitte Studio · Manila</p>
        <h1 style="font-family:Georgia,serif;font-weight:300;font-size:28px;margin:0 0 8px;">Thank you, ${escapeHtml(body.customerName || 'Client')}.</h1>
        <p style="font-size:13px;color:#5a4d47;line-height:1.5;margin:0 0 20px;">
          Order <strong>${escapeHtml(body.orderNumber || '')}</strong> has been received. We’ll notify you once packed and dispatched.
        </p>
        <table style="width:100%;border-collapse:collapse;margin-bottom:16px;">${itemRows}</table>
        <table style="width:100%;font-size:13px;color:#2C221E;">
          <tr><td style="padding:3px 0;color:#6d5e57;">Subtotal</td><td style="text-align:right;">${peso(body.subtotal || 0)}</td></tr>
          ${body.discount ? `<tr><td style="padding:3px 0;color:#C87D65;">Discount</td><td style="text-align:right;color:#C87D65;">-${peso(body.discount)}</td></tr>` : ''}
          <tr><td style="padding:3px 0;color:#6d5e57;">Shipping</td><td style="text-align:right;">${body.shipping === 0 ? 'Complimentary' : peso(body.shipping || 0)}</td></tr>
          <tr><td style="padding:8px 0 0;border-top:1px solid #2C221E;font-weight:600;">Total</td><td style="padding:8px 0 0;border-top:1px solid #2C221E;text-align:right;font-weight:600;">${peso(body.total || 0)}</td></tr>
        </table>
        ${body.address ? `<p style="font-size:12px;color:#6d5e57;margin:18px 0 0;border-top:1px solid #e0d8ce;padding-top:12px;"><strong>Delivery address:</strong> ${escapeHtml(body.address)}</p>` : ''}
      </div>`;

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject,
        html,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      return NextResponse.json({ ok: false, configured: true, error: `Resend HTTP ${res.status}: ${errText.slice(0, 160)}` });
    }
    const data = await res.json();
    return NextResponse.json({ ok: true, configured: true, id: data.id });
  } catch (err: unknown) {
    return NextResponse.json({
      ok: false,
      configured: true,
      error: err instanceof Error ? err.message : 'Email send failed',
    });
  }
}
