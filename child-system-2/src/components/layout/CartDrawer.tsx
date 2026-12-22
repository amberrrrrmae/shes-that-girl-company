import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { X, ShoppingBag, Trash2, ArrowRight } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { BRAND_ASSETS } from '../../data/allureData';
import { formatPrice } from '../../lib/formatters';

export const CartDrawer: React.FC = () => {
  const {
    cart,
    isCartOpen,
    setIsCartOpen,
    updateQty,
    removeFromCart,
    cartCount,
    cartSubtotal,
    freeShippingThreshold,
    freeShippingRemaining,
    isFreeShipping,
  } = useStore();

  const navigate = useNavigate();

  if (!isCartOpen) return null;

  const progressPercent = Math.min(100, Math.round((cartSubtotal / freeShippingThreshold) * 100));

  return (
    <div
      className="fixed inset-0 z-[250] flex justify-end bg-[#4E122D]/40 backdrop-blur-sm transition-opacity duration-300"
      onClick={() => setIsCartOpen(false)}
    >
      <aside
        className="flex h-full w-full max-w-[440px] flex-col bg-[#FFF7FB] shadow-lift transition-transform duration-400 ease-[cubic-bezier(0.22,0.8,0.28,1)]"
        onClick={e => e.stopPropagation()}
      >
        {/* Header: Title + count + close button */}
        <div className="flex items-center justify-between border-b border-[#702044]/10 px-7 py-6">
          <div className="flex items-center gap-3">
            <ShoppingBag className="h-5 w-5 text-[#702044]" />
            <h2 className="font-heading text-2xl text-[#702044]">Your bag</h2>
            <span className="rounded-full bg-[#702044]/10 px-2.5 py-0.5 font-body text-xs font-semibold text-[#702044]">
              {cartCount}
            </span>
          </div>
          <button
            onClick={() => setIsCartOpen(false)}
            aria-label="Close bag"
            className="rounded-full p-2 text-[#702044]/70 transition hover:bg-[#702044]/10 hover:text-[#702044]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Free Shipping Progress bar */}
        <div className="border-b border-[#702044]/10 px-7 py-4">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#702044]/10">
            <div
              className="h-full rounded-full bg-[#E86A9B] transition-all duration-700 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <p className="mt-2 font-body text-[13px] text-[#702044]/70">
            {isFreeShipping ? (
              <span className="font-semibold text-[#586c47]">
                Free shipping unlocked!
              </span>
            ) : (
              `${formatPrice(freeShippingRemaining)} away from free shipping.`
            )}
          </p>
        </div>

        {/* Content: Items or Empty state */}
        <div className="flex-1 overflow-y-auto px-7 py-5">
          {cart.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
              <img
                src={BRAND_ASSETS.monogram}
                alt="Allure"
                className="h-16 w-16 opacity-35 object-contain"
              />
              <p className="font-heading text-2xl text-[#702044]">Your bag is waiting</p>
              <p className="font-body text-sm text-[#702044]/60 max-w-[220px]">
                Add a little luxury to begin your daily skincare ritual.
              </p>
              <button
                onClick={() => {
                  setIsCartOpen(false);
                  navigate('/shop');
                }}
                className="mt-2 rounded-full bg-[#702044] px-7 py-3 font-body text-sm font-semibold text-[#FFF7FB] shadow-md transition-all hover:bg-[#4E122D]"
              >
                Shop the edit
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#702044]/10">
              {cart.map((item, idx) => {
                const itemPrice =
                  item.product.sale_price && item.product.sale_price > 0
                    ? item.product.sale_price
                    : item.product.price;

                return (
                  <div key={`${item.product.id}_${item.selectedVariant || ''}_${idx}`} className="flex gap-4 py-4">
                    {/* 80px rounded thumbnail */}
                    <Link
                      to={`/product/${item.product.slug}`}
                      onClick={() => setIsCartOpen(false)}
                      className="h-20 w-20 shrink-0 overflow-hidden rounded-[16px] bg-[#FBE4EE]/60 border border-[#702044]/10"
                    >
                      <img
                        src={item.product.images?.[0]}
                        alt={item.product.name}
                        className="h-full w-full object-cover"
                      />
                    </Link>

                    <div className="flex flex-1 flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-body text-[9.5px] font-semibold uppercase tracking-wider text-[#702044]/50">
                              {item.product.brand}
                            </p>
                            <Link
                              to={`/product/${item.product.slug}`}
                              onClick={() => setIsCartOpen(false)}
                              className="font-heading text-[15px] font-medium text-[#702044] hover:text-[#E86A9B] line-clamp-1"
                            >
                              {item.product.name}
                            </Link>
                            {item.selectedVariant && (
                              <p className="font-body text-xs text-[#702044]/60">
                                Shade: {item.selectedVariant}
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
                      </div>

                      {/* Stepper + Price */}
                      <div className="mt-3 flex items-center justify-between">
                        <div className="flex items-center rounded-full border border-[#702044]/20 bg-white px-2 py-0.5">
                          <button
                            onClick={() => updateQty(item.product.id, item.quantity - 1, item.selectedVariant)}
                            className="h-6 w-6 rounded-full text-[#702044] hover:bg-[#FBE4EE] flex items-center justify-center font-bold text-sm"
                          >
                            -
                          </button>
                          <span className="w-6 text-center font-body text-xs font-semibold text-[#702044]">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => updateQty(item.product.id, item.quantity + 1, item.selectedVariant)}
                            className="h-6 w-6 rounded-full text-[#702044] hover:bg-[#FBE4EE] flex items-center justify-center font-bold text-sm"
                          >
                            +
                          </button>
                        </div>

                        <span className="font-heading text-[17px] font-semibold text-[#702044]">
                          {formatPrice(itemPrice * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        {cart.length > 0 && (
          <div className="border-t border-[#702044]/10 bg-white/70 p-7 backdrop-blur-sm">
            <div className="flex items-center justify-between">
              <span className="font-body text-sm font-medium text-[#702044]/75">Subtotal</span>
              <span className="font-heading text-2xl font-semibold text-[#702044]">
                {formatPrice(cartSubtotal)}
              </span>
            </div>
            <p className="mt-1 font-body text-xs text-[#702044]/55">
              Taxes & shipping calculated at checkout
            </p>

            <button
              onClick={() => {
                setIsCartOpen(false);
                navigate('/checkout');
              }}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#702044] py-3.5 font-body text-sm font-semibold text-[#FFF7FB] shadow-md transition-all hover:bg-[#4E122D] active:scale-[0.98]"
            >
              Checkout
              <ArrowRight className="h-4 w-4" />
            </button>

            <div className="mt-3 text-center">
              <Link
                to="/cart"
                onClick={() => setIsCartOpen(false)}
                className="font-body text-xs font-semibold text-[#702044]/70 hover:text-[#702044] underline"
              >
                View bag ({cartCount} items)
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
};
