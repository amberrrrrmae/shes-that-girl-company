import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  X,
  Download,
  Printer,
  Truck,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Package,
  MapPin,
  CreditCard,
  Star,
  Check,
} from 'lucide-react';
import { Order } from '../../types';
import { parseOrderPaymentMeta, stripOrderPaymentMeta } from '../../lib/paymentMeta';
import { supabase } from '../../lib/supabase';
import { formatPrice } from '../../lib/formatters';
import {
  formatPhtDateTime,
  formatFulfillmentLabel,
  getReceiptMeta,
  downloadOrderReceiptPdf,
  printOrderReceipt,
  verifyOrderOwnership,
} from './receiptPdf';

interface OrderDetailsDrawerProps {
  order: Order | null;
  userEmail: string;
  onClose: () => void;
}

interface SavedItemReview {
  id: string;
  product_id: string;
  order_number: string;
  reviewer_name: string;
  variant: string;
  rating: number;
  comment: string;
  status: string;
  updated_at?: string;
}

export const OrderDetailsDrawer: React.FC<OrderDetailsDrawerProps> = ({
  order,
  userEmail,
  onClose,
}) => {
  const reduceMotion = useReducedMotion();
  const [actionMsg, setActionMsg] = useState<{ text: string; isError?: boolean } | null>(null);
  const [itemReviews, setItemReviews] = useState<Record<string, SavedItemReview>>({});
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [draftRating, setDraftRating] = useState<number>(0);
  const [draftComment, setDraftComment] = useState<string>('');
  const [reviewSaving, setReviewSaving] = useState(false);
  const [reviewMsg, setReviewMsg] = useState<{ productId: string; text: string; isError?: boolean } | null>(null);

  useEffect(() => {
    setActionMsg(null);
    setEditingProductId(null);
    setReviewMsg(null);
    setItemReviews({});
    if (!order) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);

    if (order.status === 'Delivered') {
      void (async () => {
        try {
          const { data: sessionData } = await supabase.auth.getSession();
          const token = sessionData?.session?.access_token;
          if (!token) return;
          const res = await fetch(
            `/api/reviews?mine=true&orderNumber=${encodeURIComponent(order.order_number)}`,
            { headers: { Authorization: `Bearer ${token}` } }
          );
          if (!res.ok) return;
          const json = await res.json();
          const map: Record<string, SavedItemReview> = {};
          for (const r of json.reviews || []) {
            map[String(r.product_id)] = r;
          }
          setItemReviews(map);
        } catch {
          // ignore silent load errors; submit will surface actionable error
        }
      })();
    }

    return () => window.removeEventListener('keydown', onKey);
  }, [order, onClose]);

  const openReviewForm = (productId: string) => {
    const existing = itemReviews[productId];
    setEditingProductId(productId);
    setDraftRating(existing?.rating || 0);
    setDraftComment(existing?.comment || '');
    setReviewMsg(null);
  };

  const handleSubmitReview = async (e: React.FormEvent, productId: string, variant?: string) => {
    e.preventDefault();
    if (!order || reviewSaving) return;
    if (draftRating < 1 || draftRating > 5) {
      setReviewMsg({ productId, text: 'Please select 1 to 5 stars before submitting.', isError: true });
      return;
    }
    setReviewSaving(true);
    setReviewMsg(null);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;
      if (!token) {
        setReviewSaving(false);
        setReviewMsg({ productId, text: 'Session expired. Please sign in again to submit your review.', isError: true });
        return;
      }
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          orderNumber: order.order_number,
          productId,
          variant: variant || '',
          rating: draftRating,
          comment: draftComment.trim(),
        }),
      });
      const json = await res.json().catch(() => ({}));
      setReviewSaving(false);
      if (!res.ok || !json?.review) {
        // Keep draftRating & draftComment so customer can retry
        setReviewMsg({ productId, text: json?.error || 'Could not save review. Please retry.', isError: true });
        return;
      }
      setItemReviews(prev => ({ ...prev, [productId]: json.review }));
      setEditingProductId(null);
      setReviewMsg({
        productId,
        text: json.review.status === 'published' ? 'Review saved and published!' : 'Review saved — awaiting approval.',
      });
    } catch {
      setReviewSaving(false);
      setReviewMsg({ productId, text: 'Network error. Your rating and comment are still here — please retry.', isError: true });
    }
  };

  const authorized = order ? verifyOrderOwnership(order, userEmail) : false;
  const meta = order ? getReceiptMeta(order) : null;

  const timelineStages = order
    ? [
        { key: 'placed', label: 'Order placed', ts: order.placed_at },
        { key: 'packed', label: 'Packed', ts: order.packed_at },
        { key: 'shipped', label: 'Shipped', ts: order.shipped_at },
        { key: 'out', label: 'Out for delivery', ts: order.out_for_delivery_at },
        { key: 'delivered', label: 'Delivered', ts: order.delivered_at },
      ]
    : [];

  const visibleTimeline = order?.status === 'Cancelled'
    ? timelineStages.filter(s => Boolean(s.ts))
    : timelineStages.filter(s => Boolean(s.ts));

  const handleDownload = () => {
    if (!order) return;
    const res = downloadOrderReceiptPdf(order, userEmail);
    setActionMsg(
      res.success
        ? { text: `${meta?.label || 'Receipt'} PDF downloaded.` }
        : { text: res.error || 'Could not download PDF.', isError: true }
    );
  };

  const handlePrint = () => {
    if (!order) return;
    const res = printOrderReceipt(order, userEmail);
    if (!res.success) {
      setActionMsg({ text: res.error || 'Could not open print view.', isError: true });
    }
  };

  return (
    <AnimatePresence>
      {order && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={`Order details ${order.order_number}`}
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduceMotion ? undefined : { opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-[220] flex justify-end bg-[#4E122D]/45 backdrop-blur-sm"
        >
          <motion.div
            initial={reduceMotion ? false : { x: '100%' }}
            animate={{ x: 0 }}
            exit={reduceMotion ? undefined : { x: '100%' }}
            transition={{ duration: 0.22, ease: [0.22, 0.8, 0.28, 1] }}
            onClick={e => e.stopPropagation()}
            className="h-full w-full max-w-xl overflow-y-auto bg-[#FDF3F7] shadow-lift border-l border-[#702044]/12 flex flex-col"
          >
            {/* Header */}
            <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-[#702044]/10 bg-[#FDF3F7]/95 px-5 py-4 backdrop-blur-md">
              <div className="min-w-0">
                <p className="label-caps text-[#E86A9B] text-[10px]">
                  {meta?.label || 'Order details'}
                </p>
                <h2 className="mt-1 font-heading text-2xl font-medium text-[#702044] break-all">
                  {order.order_number}
                </h2>
                <p className="mt-0.5 font-body text-xs text-[#702044]/65">
                  {formatPhtDateTime(order.placed_at) || order.placed_at}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close order details"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#702044]/15 bg-white text-[#702044] hover:bg-[#FBE4EE] focus:outline-none focus:ring-2 focus:ring-[#E86A9B]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {!authorized ? (
              <div className="p-8 text-center text-sm text-[#702044]">
                You are not authorized to view this order.
              </div>
            ) : (
              <div className="flex-1 space-y-6 p-6">
                {/* Status Pills */}
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-3 py-1 font-body text-xs font-semibold ${
                      order.status === 'Cancelled'
                        ? 'bg-[#702044]/10 text-[#702044]'
                        : order.status === 'Delivered'
                        ? 'bg-[#A7B897]/30 text-[#3e5231]'
                        : 'bg-[#FBE4EE] text-[#702044]'
                    }`}
                  >
                    {formatFulfillmentLabel(order.status)}
                  </span>
                  {meta && (
                    <span className="rounded-full border border-[#702044]/15 bg-white px-3 py-1 font-body text-xs text-[#702044]/80">
                      Payment: {meta.paymentStatusLabel}
                    </span>
                  )}
                  {order.return_status && order.return_status !== 'None' && (
                    <span className="rounded-full bg-[#E86A9B]/15 px-3 py-1 font-body text-xs font-semibold text-[#9a2a59]">
                      {order.return_status === 'Refunded'
                        ? 'Refunded'
                        : `Return: ${order.return_status}`}
                    </span>
                  )}
                </div>

                {/* Primary Actions */}
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#702044] px-5 py-2.5 font-body text-xs font-semibold text-[#FFF7FB] hover:bg-[#4E122D] transition-colors focus:outline-none focus:ring-2 focus:ring-[#E86A9B]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download PDF
                  </button>
                  <button
                    type="button"
                    onClick={handlePrint}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-[#702044]/20 bg-white px-5 py-2.5 font-body text-xs font-semibold text-[#702044] hover:bg-[#FBE4EE] transition-colors focus:outline-none focus:ring-2 focus:ring-[#E86A9B]"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Print receipt
                  </button>
                  {order.status !== 'Cancelled' && (
                    <Link
                      to={`/track-order?ref=${encodeURIComponent(order.order_number)}&email=${encodeURIComponent(order.user_email)}`}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-[#702044]/20 bg-white px-5 py-2.5 font-body text-xs font-semibold text-[#702044] hover:bg-[#FBE4EE] transition-colors"
                    >
                      <Truck className="h-3.5 w-3.5 text-[#E86A9B]" />
                      Track order
                    </Link>
                  )}
                </div>

                {actionMsg && (
                  <p
                    role="status"
                    aria-live="polite"
                    className={`rounded-xl px-3.5 py-2 text-xs font-body ${
                      actionMsg.isError
                        ? 'bg-[#E86A9B]/15 text-[#7d1f44]'
                        : 'bg-[#A7B897]/25 text-[#3e5231]'
                    }`}
                  >
                    {actionMsg.text}
                  </p>
                )}

                {/* Recorded Timeline */}
                <section className="rounded-[22px] border border-[#702044]/10 bg-white p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-heading text-base font-semibold text-[#702044]">
                      Recorded Timeline
                    </h3>
                    {order.tracking_number && (
                      <span className="font-body text-[11px] text-[#702044]/65 break-all">
                        Tracking: <strong className="text-[#702044]">{order.tracking_number}</strong>
                      </span>
                    )}
                  </div>

                  {order.status === 'Cancelled' && (
                    <div className="flex items-center gap-2.5 rounded-xl bg-[#FBE4EE]/55 px-3.5 py-2.5 text-xs text-[#702044]">
                      <XCircle className="h-4 w-4 text-[#E86A9B] shrink-0" />
                      <span>This order was cancelled. Future delivery stages no longer apply.</span>
                    </div>
                  )}

                  {visibleTimeline.length > 0 ? (
                    <ol className="space-y-3 pt-1">
                      {visibleTimeline.map((stage, idx) => (
                        <motion.li
                          key={stage.key}
                          initial={reduceMotion ? false : { opacity: 0, x: -6 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ duration: 0.18, delay: reduceMotion ? 0 : idx * 0.04 }}
                          className="flex items-start gap-3"
                        >
                          <CheckCircle2
                            className={`mt-0.5 h-4 w-4 shrink-0 ${
                              idx === visibleTimeline.length - 1 ? 'text-[#E86A9B]' : 'text-[#702044]/55'
                            }`}
                          />
                          <div className="text-xs font-body">
                            <p className="font-semibold text-[#702044]">{stage.label}</p>
                            <p className="text-[#702044]/60">{formatPhtDateTime(stage.ts)}</p>
                          </div>
                        </motion.li>
                      ))}
                    </ol>
                  ) : (
                    <p className="text-xs text-[#702044]/60">No recorded timestamps yet.</p>
                  )}

                  {order.status !== 'Cancelled' && order.status !== 'Delivered' && order.eta && (
                    <p className="border-t border-[#702044]/10 pt-3 font-body text-xs text-[#4b6039]">
                      Estimated delivery: <strong>{order.eta}</strong>
                    </p>
                  )}
                </section>

                {/* Historical Items */}
                <section className="rounded-[22px] border border-[#702044]/10 bg-white p-5 space-y-3">
                  <h3 className="font-heading text-base font-semibold text-[#702044]">
                    Items purchased ({order.items?.length || 0})
                  </h3>
                  <div className="divide-y divide-[#702044]/10">
                    {(order.items || []).map((item, idx) => {
                      const prodId = String(item.product_id);
                      const variantLabel = (item as any).variant || '';
                      const savedReview = itemReviews[prodId];
                      const isEditingThis = editingProductId === prodId;
                      const itemMsg = reviewMsg?.productId === prodId ? reviewMsg : null;

                      return (
                        <div key={`${prodId}-${idx}`} className="py-3 space-y-2.5">
                          <div className="flex items-center gap-3.5">
                            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-[#FBE4EE]/60 flex items-center justify-center border border-[#702044]/10">
                              {item.image ? (
                                <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                              ) : (
                                <Package className="h-5 w-5 text-[#702044]/40" />
                              )}
                            </div>
                            <div className="min-w-0 flex-1 font-body text-xs">
                              <p className="font-semibold text-[#702044] break-words">{item.name}</p>
                              <p className="text-[#702044]/60">
                                {variantLabel ? `Shade: ${variantLabel} · ` : item.category ? `${item.category} · ` : ''}
                                {item.quantity} × {formatPrice(item.unit_price)}
                              </p>
                            </div>
                            <p className="shrink-0 font-heading text-sm font-semibold text-[#702044]">
                              {formatPrice(item.line_total)}
                            </p>
                          </div>

                          {/* Verified Purchase Review Flow (Delivered orders only) */}
                          {order.status === 'Delivered' && (
                            <div className="rounded-xl border border-[#702044]/10 bg-[#FFF7FB]/80 p-3 font-body text-xs">
                              {isEditingThis ? (
                                <form onSubmit={e => void handleSubmitReview(e, prodId, variantLabel)} className="space-y-2.5">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-semibold text-[#702044]">
                                      {savedReview ? 'Edit your review' : 'Rate this product'}
                                    </span>
                                    <div className="flex items-center gap-1" role="radiogroup" aria-label="Star rating">
                                      {[1, 2, 3, 4, 5].map(star => (
                                        <button
                                          key={star}
                                          type="button"
                                          role="radio"
                                          aria-checked={draftRating === star}
                                          aria-label={`${star} star${star === 1 ? '' : 's'}`}
                                          onClick={() => setDraftRating(star)}
                                          className="p-0.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E86A9B]"
                                        >
                                          <Star
                                            className={`h-5 w-5 transition-colors ${
                                              star <= draftRating
                                                ? 'fill-[#E86A9B] text-[#E86A9B]'
                                                : 'text-[#702044]/25 hover:text-[#E86A9B]/60'
                                            }`}
                                          />
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                  <div>
                                    <label className="sr-only" htmlFor={`rev-comment-${prodId}`}>
                                      Write a comment (optional)
                                    </label>
                                    <textarea
                                      id={`rev-comment-${prodId}`}
                                      rows={2}
                                      value={draftComment}
                                      onChange={e => setDraftComment(e.target.value)}
                                      placeholder="Write a comment (optional)"
                                      className="w-full rounded-xl border border-[#702044]/20 bg-white p-2.5 text-xs text-[#702044] placeholder:text-[#702044]/45 focus:outline-none focus:border-[#702044]"
                                    />
                                  </div>
                                  {itemMsg && (
                                    <p className={`text-[11px] font-semibold ${itemMsg.isError ? 'text-[#c52d5c]' : 'text-[#3e5231]'}`}>
                                      {itemMsg.text}
                                    </p>
                                  )}
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="submit"
                                      disabled={reviewSaving}
                                      className="rounded-full bg-[#702044] px-4 py-1.5 text-[11px] font-semibold text-[#FFF7FB] hover:bg-[#4E122D] disabled:opacity-50"
                                    >
                                      {reviewSaving ? 'Saving…' : savedReview ? 'Update review' : 'Submit review'}
                                    </button>
                                    <button
                                      type="button"
                                      disabled={reviewSaving}
                                      onClick={() => {
                                        setEditingProductId(null);
                                        setReviewMsg(null);
                                      }}
                                      className="rounded-full border border-[#702044]/20 bg-white px-3.5 py-1.5 text-[11px] font-semibold text-[#702044]"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </form>
                              ) : savedReview ? (
                                <div className="space-y-1.5">
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                      <span className="font-semibold text-[#702044]">Your review</span>
                                      <div className="flex text-[#E86A9B]" aria-label={`${savedReview.rating} out of 5 stars`}>
                                        {[1, 2, 3, 4, 5].map(s => (
                                          <Star
                                            key={s}
                                            className={`h-3.5 w-3.5 ${
                                              s <= savedReview.rating ? 'fill-[#E86A9B] text-[#E86A9B]' : 'text-[#E86A9B]/25'
                                            }`}
                                          />
                                        ))}
                                      </div>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => openReviewForm(prodId)}
                                      className="font-semibold text-[#E86A9B] hover:text-[#702044] text-[11px]"
                                    >
                                      Edit review
                                    </button>
                                  </div>
                                  {savedReview.comment && (
                                    <p className="text-[#702044]/80">{savedReview.comment}</p>
                                  )}
                                  {itemMsg && !itemMsg.isError && (
                                    <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#3e5231]">
                                      <Check className="h-3 w-3" /> {itemMsg.text}
                                    </p>
                                  )}
                                </div>
                              ) : (
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[#702044]/65">Delivered — share your thoughts?</span>
                                  <button
                                    type="button"
                                    onClick={() => openReviewForm(prodId)}
                                    className="inline-flex items-center gap-1 rounded-full bg-[#702044] px-3.5 py-1.5 text-[11px] font-semibold text-[#FFF7FB] hover:bg-[#4E122D]"
                                  >
                                    <Star className="h-3 w-3" />
                                    Rate this product
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Totals & Payment */}
                <section className="rounded-[22px] border border-[#702044]/10 bg-white p-5 space-y-2.5 font-body text-xs text-[#702044]/80">
                  <div className="flex items-center gap-2 font-heading text-base font-semibold text-[#702044] pb-1">
                    <CreditCard className="h-4 w-4 text-[#E86A9B]" />
                    Payment breakdown
                  </div>
                  <div className="flex justify-between">
                    <span>Payment method</span>
                    <span className="font-semibold text-[#702044]">{order.payment_method}</span>
                  </div>
                  {parseOrderPaymentMeta(order.notes).payment_reference && (
                    <div className="flex justify-between">
                      <span>Transaction reference</span>
                      <span className="font-mono font-semibold text-[#702044]">
                        {parseOrderPaymentMeta(order.notes).payment_reference}
                      </span>
                    </div>
                  )}
                  {stripOrderPaymentMeta(order.notes) && (
                    <div className="flex justify-between gap-4">
                      <span>Delivery note</span>
                      <span className="text-right text-[#702044]/75">
                        {stripOrderPaymentMeta(order.notes)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>{formatPrice(order.subtotal)}</span>
                  </div>
                  {order.discount > 0 && (
                    <div className="flex justify-between text-[#9a2a59]">
                      <span>Discount {order.coupon_code ? `(${order.coupon_code})` : ''}</span>
                      <span>-{formatPrice(order.discount)}</span>
                    </div>
                  )}
                  {order.points_redeemed > 0 && (
                    <div className="flex justify-between text-[#4b6039]">
                      <span>Allure Points redeemed</span>
                      <span>{order.points_redeemed} pts</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Shipping ({order.shipping_method})</span>
                    <span>{order.shipping_fee === 0 ? 'FREE' : formatPrice(order.shipping_fee)}</span>
                  </div>
                  <div className="flex justify-between border-t border-[#702044]/10 pt-2.5 font-heading text-lg font-semibold text-[#702044]">
                    <span>{meta?.isOfficialReceipt ? 'Total paid' : 'Order total'}</span>
                    <span>{formatPrice(order.total)}</span>
                  </div>
                  {order.return_status === 'Refunded' && (
                    <>
                      <div className="flex justify-between text-[#9a2a59]">
                        <span>Refunded</span>
                        <span>-{formatPrice(order.total)}</span>
                      </div>
                      <div className="flex justify-between font-semibold text-[#702044]">
                        <span>Net paid</span>
                        <span>{formatPrice(0)}</span>
                      </div>
                    </>
                  )}
                </section>

                {/* Saved Delivery Address */}
                <section className="rounded-[22px] border border-[#702044]/10 bg-white p-5 space-y-1.5 font-body text-xs text-[#702044]/80">
                  <div className="flex items-center gap-2 font-heading text-base font-semibold text-[#702044] pb-1">
                    <MapPin className="h-4 w-4 text-[#E86A9B]" />
                    Delivery address (saved with order)
                  </div>
                  <p className="font-semibold text-[#702044]">{order.customer_name}</p>
                  <p className="break-words">
                    {[order.address_line, order.barangay, order.city, order.province, order.region, order.postal_code]
                      .filter(Boolean)
                      .join(', ')}
                  </p>
                  <p>{order.phone}</p>
                  {order.notes && <p className="italic text-[#702044]/60 pt-1">Note: {order.notes}</p>}
                </section>

                <div className="pb-4">
                  <Link
                    to="/help"
                    className="inline-flex items-center gap-2 font-body text-xs font-semibold text-[#702044]/75 hover:text-[#E86A9B]"
                  >
                    <HelpCircle className="h-4 w-4" />
                    Need help with this order?
                  </Link>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
