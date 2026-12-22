'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Clock,
  Download,
  Package,
  Printer,
  Star,
  Truck,
  XCircle,
} from 'lucide-react';
import { Order, OrderItem } from '@/lib/types';
import { formatCurrency } from '@/lib/format';
import {
  formatPhDateTime,
  getPaymentDisplay,
  openPrintableReceipt,
} from '@/lib/account-data';
import { inferFulfilmentStage } from '@/lib/admin-data';
import { parseOrderPointsMeta } from '@/lib/points';
import {
  getVerifiedReviewForItem,
  upsertVerifiedReview,
} from '@/lib/reviews';

const STAGES = ['Placed', 'Packed', 'Shipped', 'Out for delivery', 'Delivered'] as const;

interface OrderDetailsPanelProps {
  order: Order;
  onFeedback: (msg: string) => void;
}

export function OrderDetailsPanel({ order, onFeedback }: OrderDetailsPanelProps) {
  const payment = getPaymentDisplay(order);
  const ptsMeta = parseOrderPointsMeta(order.notes, order.total);
  const ptsRedeemed = order.points_redeemed || ptsMeta.pointsRedeemed;
  const ptsDiscount = order.points_discount || ptsMeta.discount;
  const isPointsPaidZero = ptsRedeemed >= 500 && order.total === 0;
  const currentStage = inferFulfilmentStage(order);
  const isCancelledOrRefunded = order.status === 'cancelled' || order.status === 'refunded';
  const isDelivered = !isCancelledOrRefunded && (order.status === 'fulfilled' || currentStage === 'Delivered');
  const stageIdx = isCancelledOrRefunded ? -1 : STAGES.indexOf(currentStage);

  // Per-item rating editor state
  const [ratingItemSlug, setRatingItemSlug] = useState<string | null>(null);
  const [draftRating, setDraftRating] = useState<number>(5);
  const [draftComment, setDraftComment] = useState<string>('');
  const [savingRating, setSavingRating] = useState(false);
  const [ratingTick, setRatingTick] = useState(0);

  const stageTimestamps: Record<(typeof STAGES)[number], string | null | undefined> = {
    Placed: order.order_date,
    Packed: order.packed_at,
    Shipped: order.shipped_at,
    'Out for delivery': order.out_for_delivery_at,
    Delivered: order.delivered_at,
  };

  const handleReceipt = (mode: 'print' | 'pdf') => {
    const ok = openPrintableReceipt(order, mode);
    if (ok) {
      onFeedback(
        mode === 'pdf'
          ? `Opened PDF preview for ${order.order_number}. Select "Save as PDF".`
          : `Opened print receipt for ${order.order_number}.`
      );
    } else {
      onFeedback('Pop-up blocked. Please allow pop-ups to open receipt.');
    }
  };

  const openRatingEditor = (item: OrderItem) => {
    const existing = getVerifiedReviewForItem(order.id, item.product_slug);
    setRatingItemSlug(item.product_slug);
    setDraftRating(existing?.rating ?? 5);
    setDraftComment(existing?.body ?? '');
  };

  const submitItemRating = async (item: OrderItem) => {
    setSavingRating(true);
    const res = await upsertVerifiedReview({
      orderId: order.id,
      productId: item.product_id,
      productSlug: item.product_slug,
      ownerEmail: order.customer_email,
      authorName: order.customer_name,
      sizeBought: `${item.size}${item.color ? ` · ${item.color}` : ''}`,
      rating: draftRating,
      comment: draftComment,
      isDelivered,
    });
    setSavingRating(false);
    if (res.ok) {
      setRatingTick((t) => t + 1);
      setRatingItemSlug(null);
      onFeedback(`Saved ${draftRating}-star rating for ${item.name}.`);
    } else {
      onFeedback(res.error || 'Could not save rating.');
    }
  };

  const toneClass = (tone: 'sage' | 'terracotta' | 'rose' | 'muted') => {
    if (tone === 'sage') return 'border-sage/45 bg-sage/10 text-[#4F5D4B]';
    if (tone === 'rose') return 'border-rose/80 bg-rose/25 text-[#7A3D45]';
    if (tone === 'terracotta') return 'border-terracotta/50 bg-terracotta/10 text-[#9B533C]';
    return 'border-espresso/20 bg-espresso/5 text-espresso/70';
  };

  return (
    <div
      data-rating-tick={ratingTick}
      className="border-t border-espresso/10 bg-[#F4EFE8] px-4 py-4 md:px-5 md:py-5 space-y-4 motion-safe:animate-fade-in"
    >
      {/* Separate Payment Status vs Fulfillment Summary */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-espresso/10">
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className={`px-2.5 py-1 border uppercase tracking-[0.14em] font-medium inline-flex items-center gap-1.5 ${toneClass(payment.tone)}`}>
            {payment.isPaidOrVerified ? (
              <CheckCircle2 className="w-3 h-3" strokeWidth={1.6} />
            ) : order.status === 'cancelled' || order.status === 'refunded' ? (
              <XCircle className="w-3 h-3" strokeWidth={1.6} />
            ) : (
              <Clock className="w-3 h-3" strokeWidth={1.6} />
            )}
            <span>
              {isPointsPaidZero ? 'Paid with 500 Atelier Points' : `${payment.label}: ${payment.statusText}`}
            </span>
          </span>

          <span className="px-2.5 py-1 border border-espresso/20 bg-alabaster text-espresso/80 uppercase tracking-[0.14em] font-medium inline-flex items-center gap-1.5">
            {currentStage === 'Delivered' ? (
              <Package className="w-3 h-3 text-sage" strokeWidth={1.5} />
            ) : (
              <Truck className="w-3 h-3 text-terracotta" strokeWidth={1.5} />
            )}
            <span>
              {order.status === 'refunded'
                ? 'Refunded'
                : order.status === 'cancelled'
                ? 'Cancelled'
                : currentStage}
            </span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleReceipt('pdf')}
            className="h-8 px-3 border border-espresso/25 bg-alabaster text-[10px] uppercase tracking-[0.18em] text-espresso hover:border-espresso hover:bg-espresso hover:text-alabaster transition-colors inline-flex items-center gap-1.5"
          >
            <Download className="w-3 h-3" strokeWidth={1.5} />
            <span>{payment.isPaidOrVerified ? 'Download PDF' : 'Order summary PDF'}</span>
          </button>
          <button
            type="button"
            onClick={() => handleReceipt('print')}
            className="h-8 px-3 border border-espresso/25 bg-alabaster text-[10px] uppercase tracking-[0.18em] text-espresso hover:border-espresso hover:bg-espresso hover:text-alabaster transition-colors inline-flex items-center gap-1.5"
          >
            <Printer className="w-3 h-3" strokeWidth={1.5} />
            <span>{payment.isPaidOrVerified ? 'Print receipt' : 'Print summary'}</span>
          </button>
        </div>
      </div>

      {/* Fulfillment Timeline */}
      {!isCancelledOrRefunded && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] uppercase tracking-[0.18em] text-espresso/55">
            <span>Delivery Progress</span>
            <span className="text-espresso/65">
              Ordered: {formatPhDateTime(order.order_date)} PHT
            </span>
            {order.tracking_number && (
              <span className="font-mono text-espresso/80">
                Tracking: {order.tracking_number}
              </span>
            )}
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {STAGES.map((st, idx) => {
              const reached = idx <= stageIdx;
              const ts = stageTimestamps[st];
              return (
                <div key={st} className="space-y-1">
                  <div
                    className={`h-1 transition-colors duration-300 ${
                      reached ? 'bg-terracotta' : 'bg-espresso/15'
                    }`}
                  />
                  <p
                    className={`text-[10px] leading-tight ${
                      reached ? 'text-espresso font-medium' : 'text-espresso/40'
                    }`}
                  >
                    {st}
                  </p>
                  {ts && (
                    <p className="text-[9.5px] text-espresso/50 hidden sm:block">
                      {formatPhDateTime(ts)}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Itemized Snapshot + Delivery Address */}
      <div className="grid grid-cols-1 md:grid-cols-[1.4fr_1fr] gap-5 pt-2">
        <div className="divide-y divide-espresso/10">
          {order.items.map((it, idx) => {
            const existingRev = isDelivered
              ? getVerifiedReviewForItem(order.id, it.product_slug)
              : null;
            const isEditing = ratingItemSlug === it.product_slug;

            return (
              <div key={`${order.id}-${idx}`} className="py-3 first:pt-0 last:pb-0 space-y-2.5">
                <div className="flex items-start gap-3">
                  <Link
                    href={`/product/${it.product_slug}`}
                    className="w-12 aspect-[3/4] bg-muted shrink-0 overflow-hidden border border-espresso/10"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={it.image || '/assets/3e16ff8dea6796e9d9ce5ba607a11905_generated_3baffef2.png'}
                      alt={it.name}
                      className="w-full h-full object-cover"
                    />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/product/${it.product_slug}`}
                      className="text-[13px] font-medium text-espresso hover:text-terracotta transition-colors block truncate"
                    >
                      {it.name}
                    </Link>
                    <p className="text-[11px] text-espresso/60">
                      {it.size} · {it.color} · Qty {it.quantity} × {formatCurrency(it.unit_price)}
                    </p>
                    {isDelivered && !isEditing && (
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        {existingRev ? (
                          <>
                            <span className="inline-flex items-center gap-0.5 text-[11px] text-terracotta font-medium">
                              {Array.from({ length: 5 }).map((_, i) => (
                                <Star
                                  key={i}
                                  className={`w-3 h-3 ${
                                    i < existingRev.rating ? 'fill-terracotta text-terracotta' : 'text-espresso/20'
                                  }`}
                                  strokeWidth={1.4}
                                />
                              ))}
                              <span className="ml-1 text-espresso/70">Rated {existingRev.rating}/5</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => openRatingEditor(it)}
                              className="text-[10px] uppercase tracking-[0.16em] text-terracotta hover:underline"
                            >
                              Edit rating
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openRatingEditor(it)}
                            className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.16em] text-espresso border border-espresso/25 px-2.5 py-1 hover:border-terracotta hover:text-terracotta transition-colors"
                          >
                            <Star className="w-3 h-3" strokeWidth={1.5} />
                            <span>Rate this product</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  <span className="text-[13px] font-medium text-espresso tabular-nums shrink-0">
                    {formatCurrency(it.line_total)}
                  </span>
                </div>

                {/* Inline Verified Purchase Rating Editor */}
                {isDelivered && isEditing && (
                  <div className="bg-alabaster border border-espresso/15 p-3 space-y-2.5 ml-0 sm:ml-15 motion-safe:animate-fade-in">
                    <div className="flex items-center justify-between">
                      <span className="label-xs text-espresso/60">Your rating (comment optional)</span>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((st) => (
                          <button
                            key={st}
                            type="button"
                            aria-label={`Rate ${st} star${st === 1 ? '' : 's'}`}
                            onClick={() => setDraftRating(st)}
                            className="p-0.5 transition-transform hover:scale-110"
                          >
                            <Star
                              className={`w-4 h-4 ${
                                st <= draftRating ? 'fill-terracotta text-terracotta' : 'text-espresso/25'
                              }`}
                              strokeWidth={1.4}
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                    <textarea
                      rows={2}
                      value={draftComment}
                      onChange={(e) => setDraftComment(e.target.value)}
                      placeholder="Optional note on fit, texture, or finish…"
                      className="w-full border border-espresso/20 bg-transparent px-2.5 py-2 text-[12px] text-espresso focus:outline-none focus:border-espresso"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setRatingItemSlug(null)}
                        className="h-7 px-3 border border-espresso/20 text-[10px] uppercase tracking-wider text-espresso/70"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={savingRating}
                        onClick={() => submitItemRating(it)}
                        className="h-7 px-3.5 bg-espresso text-alabaster text-[10px] uppercase tracking-wider hover:bg-terracotta transition-colors disabled:opacity-50"
                      >
                        {savingRating ? 'Saving…' : 'Save rating'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="bg-alabaster border border-espresso/12 p-3.5 text-[12px] space-y-2.5 h-fit">
          <div>
            <p className="label-xs text-espresso/50 mb-1">Delivery Address</p>
            <p className="font-medium text-espresso">{order.customer_name}</p>
            <p className="text-espresso/70">{order.customer_phone}</p>
            <p className="text-espresso/70 leading-relaxed">
              {order.address}, {order.city}, {order.province} {order.postal_code}
            </p>
          </div>
          <div className="border-t border-espresso/10 pt-2 space-y-1 text-[11.5px]">
            <div className="flex justify-between text-espresso/70">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatCurrency(order.subtotal)}</span>
            </div>
            {ptsRedeemed > 0 && (
              <div className="flex justify-between text-terracotta">
                <span>Atelier Points (−{ptsRedeemed} pts)</span>
                <span className="tabular-nums">−{formatCurrency(ptsDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between text-espresso/70">
              <span>Shipping</span>
              <span className="tabular-nums">
                {order.shipping === 0 ? 'Complimentary' : formatCurrency(order.shipping)}
              </span>
            </div>
            <div className="flex justify-between font-medium text-espresso text-[13px] pt-1 border-t border-espresso/10">
              <span>Total Paid</span>
              <span className="tabular-nums">{formatCurrency(order.total)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
