import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, ArrowRight, ShieldCheck, Tag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPrice } from '../lib/formatters';
import { BRAND_ASSETS } from '../data/allureData';

export const CartPage: React.FC = () => {
  const {
    cart,
    updateQty,
    removeFromCart,
    cartSubtotal,
    freeShippingThreshold,
    freeShippingRemaining,
    isFreeShipping,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
    currentUser,
    allurePointsRedeemed,
    setAllurePointsRedeemed,
  } = useStore();

  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState('');
  const navigate = useNavigate();

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError('');
    const res = applyCoupon(couponInput);
    if (!res.success) {
      setCouponError(res.message);
    } else {
      setCouponInput('');
    }
  };

  // Discount calculation
  let discountAmount = 0;
  if (appliedCoupon) {
    if (appliedCoupon.type === 'percent') {
      discountAmount = Math.round((cartSubtotal * appliedCoupon.value) / 100);
    } else if (appliedCoupon.type === 'fixed') {
      discountAmount = Math.min(appliedCoupon.value, cartSubtotal);
    }
  }

  // Points redemption: 100 points = ₱50
  const pointsDiscount = Math.round((allurePointsRedeemed / 100) * 50);
  const estimatedShipping = isFreeShipping ? 0 : 120;
  const finalTotal = Math.max(0, cartSubtotal - discountAmount - pointsDiscount + estimatedShipping);
  const progressPercent = Math.min(100, Math.round((cartSubtotal / freeShippingThreshold) * 100));

  if (cart.length === 0) {
    return (
      <div className="bg-[#FFF7FB] py-20">
        <div className="mx-auto max-w-lg px-5 text-center">
          <img
            src={BRAND_ASSETS.monogram}
            alt="Allure"
            className="mx-auto h-20 w-20 opacity-30 object-contain"
          />
          <h1 className="mt-4 font-heading text-3xl font-medium text-[#702044]">
            Your bag is waiting
          </h1>
          <p className="mt-2 font-body text-sm text-[#702044]/70">
            No formulas added yet. Begin exploring our curated rituals.
          </p>
          <Link
            to="/shop"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#702044] px-8 py-3.5 font-body text-sm font-semibold text-[#FFF7FB] shadow-md hover:bg-[#4E122D]"
          >
            Shop the edit
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#FFF7FB] py-12 lg:py-20">
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12">
        <h1 className="font-heading text-3xl sm:text-4xl font-medium text-[#702044]">
          Shopping Bag
        </h1>

        {/* Free shipping progress bar banner */}
        <div className="mt-6 rounded-2xl bg-white p-4 border border-[#702044]/10 shadow-xs max-w-2xl">
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#702044]/10">
            <div
              className="h-full rounded-full bg-[#E86A9B] transition-all duration-700"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <p className="mt-2 font-body text-xs text-[#702044]/75">
            {isFreeShipping ? (
              <span className="font-semibold text-[#586c47]">
                Free nationwide shipping unlocked!
              </span>
            ) : (
              `Add ${formatPrice(freeShippingRemaining)} more to enjoy free nationwide delivery.`
            )}
          </p>
        </div>

        {/* Two Columns (1.4fr 1fr) */}
        <div className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-[1.4fr_1fr] items-start">
          {/* Left Column: Line items card */}
          <div className="rounded-[28px] bg-white p-6 sm:p-8 border border-[#702044]/10 shadow-sm">
            <div className="divide-y divide-[#702044]/10">
              {cart.map((item, idx) => {
                const itemPrice =
                  item.product.sale_price && item.product.sale_price > 0
                    ? item.product.sale_price
                    : item.product.price;
                const lineTotal = itemPrice * item.quantity;

                return (
                  <div key={`${item.product.id}_${item.selectedVariant || ''}_${idx}`} className="flex flex-col sm:flex-row gap-5 py-6">
                    <Link
                      to={`/product/${item.product.slug}`}
                      className="h-24 w-24 shrink-0 overflow-hidden rounded-[18px] bg-[#FBE4EE]/60 border border-[#702044]/10"
                    >
                      <img
                        src={item.product.images?.[0]}
                        alt={item.product.name}
                        className="h-full w-full object-cover"
                      />
                    </Link>

                    <div className="flex flex-1 flex-col justify-between">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="font-body text-[10px] font-semibold uppercase tracking-wider text-[#702044]/50">
                            {item.product.brand} · {item.product.category}
                          </p>
                          <Link
                            to={`/product/${item.product.slug}`}
                            className="font-heading text-lg font-medium text-[#702044] hover:text-[#E86A9B] transition-colors"
                          >
                            {item.product.name}
                          </Link>
                          {item.selectedVariant && (
                            <p className="font-body text-xs text-[#702044]/65">
                              Variant: {item.selectedVariant}
                            </p>
                          )}
                        </div>

                        <button
                          onClick={() => removeFromCart(item.product.id, item.selectedVariant)}
                          className="text-[#702044]/40 hover:text-[#E86A9B] transition-colors p-1"
                          aria-label="Remove item"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-4 flex items-center justify-between">
                        {/* Stepper */}
                        <div className="flex items-center rounded-full border border-[#702044]/20 bg-white px-2.5 py-1">
                          <button
                            onClick={() => updateQty(item.product.id, item.quantity - 1, item.selectedVariant)}
                            className="h-6 w-6 rounded-full text-[#702044] hover:bg-[#FBE4EE] flex items-center justify-center font-bold text-sm"
                          >
                            -
                          </button>
                          <span className="w-8 text-center font-body text-xs font-semibold text-[#702044]">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => updateQty(item.product.id, item.quantity + 1, item.selectedVariant)}
                            className="h-6 w-6 rounded-full text-[#702044] hover:bg-[#FBE4EE] flex items-center justify-center font-bold text-sm"
                          >
                            +
                          </button>
                        </div>

                        {/* Price & line total */}
                        <div className="text-right">
                          <p className="font-heading text-lg font-semibold text-[#702044]">
                            {formatPrice(lineTotal)}
                          </p>
                          {item.quantity > 1 && (
                            <p className="font-body text-[11px] text-[#702044]/50">
                              {formatPrice(itemPrice)} each
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Sticky Summary Card */}
          <div className="lg:sticky lg:top-28 space-y-6">
            <div className="rounded-[28px] bg-white p-6 sm:p-8 border border-[#702044]/10 shadow-sm">
              <h2 className="font-heading text-2xl font-semibold text-[#702044] mb-6">
                Order Summary
              </h2>

              <div className="space-y-3 font-body text-sm text-[#702044]/75 pb-6 border-b border-[#702044]/10">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-semibold text-[#702044]">{formatPrice(cartSubtotal)}</span>
                </div>

                <div className="flex justify-between">
                  <span>Shipping Estimate</span>
                  <span>{isFreeShipping ? 'FREE' : formatPrice(120)}</span>
                </div>

                {appliedCoupon && (
                  <div className="flex justify-between text-[#E86A9B] font-medium">
                    <span className="flex items-center gap-1">
                      <Tag className="h-3.5 w-3.5" /> Coupon ({appliedCoupon.code})
                    </span>
                    <span>-{formatPrice(discountAmount)}</span>
                  </div>
                )}

                {allurePointsRedeemed > 0 && (
                  <div className="flex justify-between text-[#586c47] font-medium">
                    <span>Allure Points ({allurePointsRedeemed} pts)</span>
                    <span>-{formatPrice(pointsDiscount)}</span>
                  </div>
                )}
              </div>

              {/* Total in Playfair 24px */}
              <div className="pt-6 flex items-baseline justify-between">
                <span className="font-heading text-lg font-medium text-[#702044]">Total</span>
                <span className="font-heading text-2xl sm:text-3xl font-bold text-[#702044]">
                  {formatPrice(finalTotal)}
                </span>
              </div>

              {/* Coupon code input field */}
              <div className="mt-6 pt-6 border-t border-[#702044]/10">
                {appliedCoupon ? (
                  <div className="flex items-center justify-between rounded-xl bg-[#FBE4EE]/60 p-3 text-xs text-[#702044]">
                    <span>
                      Coupon <strong>{appliedCoupon.code}</strong> applied
                    </span>
                    <button
                      onClick={removeCoupon}
                      className="font-semibold text-[#E86A9B] hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyCoupon} className="flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={e => setCouponInput(e.target.value)}
                      placeholder="Promo or coupon code"
                      className="h-10 flex-1 rounded-full border border-[#702044]/20 bg-white px-4 font-body text-xs text-[#702044] focus:outline-none focus:border-[#702044]"
                    />
                    <button
                      type="submit"
                      className="rounded-full bg-[#702044]/10 px-5 py-2 font-body text-xs font-semibold text-[#702044] hover:bg-[#702044] hover:text-[#FFF7FB] transition-colors"
                    >
                      Apply
                    </button>
                  </form>
                )}
                {couponError && (
                  <p className="mt-1.5 font-body text-xs text-[#E86A9B]">{couponError}</p>
                )}
              </div>

              {/* Allure points redemption block */}
              {currentUser && currentUser.points > 0 && (
                <div className="mt-6 pt-6 border-t border-[#702044]/10">
                  <div className="flex items-center justify-between text-xs font-body text-[#702044]">
                    <span className="font-semibold">Redeem Allure Points</span>
                    <span className="text-[#E86A9B]">{currentUser.points} pts available</span>
                  </div>
                  <p className="mt-1 font-body text-[11px] text-[#702044]/60">
                    Redeem in blocks of 100 points = ₱50 off
                  </p>
                  <input
                    type="range"
                    min="0"
                    max={Math.min(currentUser.points, 2000)}
                    step="100"
                    value={allurePointsRedeemed}
                    onChange={e => setAllurePointsRedeemed(Number(e.target.value))}
                    className="mt-3 w-full accent-[#702044]"
                  />
                  <div className="mt-1 flex justify-between font-body text-[11px] text-[#702044]/70">
                    <span>0 pts</span>
                    <span className="font-semibold text-[#702044]">
                      {allurePointsRedeemed} pts (-{formatPrice((allurePointsRedeemed / 100) * 50)})
                    </span>
                    <span>{Math.min(currentUser.points, 2000)} pts</span>
                  </div>
                </div>
              )}

              {/* Proceed to checkout button */}
              <button
                onClick={() => navigate('/checkout')}
                className="mt-8 flex w-full items-center justify-center gap-2 rounded-full bg-[#702044] py-4 font-body text-sm font-semibold text-[#FFF7FB] shadow-md transition-all hover:bg-[#4E122D] active:scale-[0.98]"
              >
                Proceed to checkout
                <ArrowRight className="h-4 w-4" />
              </button>

              <div className="mt-6 flex flex-wrap justify-center gap-2 text-[10px] font-body text-[#702044]/60">
                {['Visa', 'Mastercard', 'GCash', 'Maya', 'COD'].map(chip => (
                  <span
                    key={chip}
                    className="rounded-full bg-[#FDF0F6] px-2.5 py-1 font-medium border border-[#702044]/10"
                  >
                    {chip}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
