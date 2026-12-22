import React, { useState } from 'react';
import { X, Star, Heart, ShoppingBag, ShieldCheck, Truck } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatPrice } from '../../lib/formatters';

export const QuickViewModal: React.FC = () => {
  const { quickViewProduct, setQuickViewProduct, addToCart, isFavorite, toggleFavorite } = useStore();
  const [quantity, setQuantity] = useState(1);
  const [selectedVariant, setSelectedVariant] = useState<string>('');

  if (!quickViewProduct) return null;

  const product = quickViewProduct;
  const favorited = isFavorite(product.id);
  const hasSale = product.sale_price && product.sale_price > 0 && product.sale_price < product.price;
  const currentPrice = hasSale ? product.sale_price! : product.price;
  const isSoldOut = product.stock <= 0;

  const handleClose = () => {
    setQuickViewProduct(null);
    setQuantity(1);
    setSelectedVariant('');
  };

  const handleAdd = () => {
    if (isSoldOut) return;
    addToCart(product, quantity, selectedVariant || undefined);
    handleClose();
  };

  return (
    <div
      className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-[#4E122D]/40 backdrop-blur-sm animate-bloom"
      onClick={handleClose}
    >
      <div
        className="relative flex flex-col md:flex-row w-full max-w-3xl overflow-hidden rounded-[28px] bg-[#FFF7FB] shadow-lift border border-[#702044]/15"
        onClick={e => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-white/80 text-[#702044] transition-colors hover:bg-white hover:text-[#E86A9B]"
          aria-label="Close dialog"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Left: Product Image */}
        <div className="relative md:w-1/2 aspect-[4/5] bg-[#FBE4EE]/60 overflow-hidden">
          <img
            src={product.images?.[0] || ''}
            alt={product.name}
            className="h-full w-full object-cover"
          />
          {hasSale && (
            <span className="absolute top-4 left-4 rounded-full bg-[#E86A9B] px-3.5 py-1 font-body text-xs font-semibold text-white uppercase tracking-wider">
              Sale
            </span>
          )}
        </div>

        {/* Right: Details */}
        <div className="flex flex-col justify-between p-6 md:p-8 md:w-1/2">
          <div>
            <p className="font-body text-[10px] font-semibold uppercase tracking-[0.24em] text-[#E86A9B]">
              {product.brand} · {product.category}
            </p>
            <h2 className="mt-1 font-heading text-2xl md:text-3xl font-medium text-[#702044] leading-tight">
              {product.name}
            </h2>

            {/* Stars */}
            <div className="mt-2 flex items-center gap-2">
              {Number(product.review_count || 0) > 0 ? (
                <>
                  <div className="flex items-center text-[#E86A9B]" aria-label={`${Number(product.rating || 0).toFixed(1)} out of 5 stars`}>
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`h-3.5 w-3.5 ${
                          i < Math.round(Number(product.rating || 0))
                            ? 'fill-[#E86A9B] text-[#E86A9B]'
                            : 'text-[#E86A9B]/30'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="font-body text-xs text-[#702044]/65">
                    {Number(product.rating || 0).toFixed(1)} out of 5 · {product.review_count}{' '}
                    {Number(product.review_count) === 1 ? 'rating' : 'ratings'}
                  </span>
                </>
              ) : (
                <span className="font-body text-xs text-[#702044]/55">No ratings yet</span>
              )}
            </div>

            {/* Price */}
            <div className="mt-4 flex items-baseline gap-2.5">
              <span className="font-heading text-2xl font-semibold text-[#702044]">
                {formatPrice(currentPrice)}
              </span>
              {hasSale && (
                <span className="font-heading text-lg text-[#702044]/40 line-through">
                  {formatPrice(product.price)}
                </span>
              )}
              {hasSale && (
                <span className="rounded-full bg-[#E86A9B]/15 px-2.5 py-0.5 font-body text-[10.5px] font-semibold text-[#E86A9B]">
                  Save {formatPrice(product.price - product.sale_price!)}
                </span>
              )}
            </div>

            {/* Description */}
            <p className="mt-3 font-body text-sm text-[#702044]/75 line-clamp-3 leading-relaxed">
              {product.description}
            </p>

            {/* Variants if any */}
            {product.variants && product.variants.length > 0 && (
              <div className="mt-4">
                <label className="font-body text-xs font-semibold uppercase tracking-wider text-[#702044]/70">
                  Select Shade / Option
                </label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {product.variants.map((v, i) => {
                    const label = typeof v === 'string' ? v : v.name;
                    const isSelected = selectedVariant === label || (!selectedVariant && i === 0);
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setSelectedVariant(label)}
                        className={`rounded-full px-3.5 py-1.5 font-body text-xs transition-all ${
                          isSelected
                            ? 'bg-[#702044] text-[#FFF7FB] shadow-sm font-medium'
                            : 'bg-white border border-[#702044]/20 text-[#702044] hover:border-[#702044]'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Stock status */}
            <div className="mt-4 flex items-center gap-2">
              <span
                className={`h-2 w-2 rounded-full ${
                  isSoldOut ? 'bg-[#702044]/40' : product.stock <= 10 ? 'bg-[#E86A9B]' : 'bg-[#A7B897]'
                }`}
              />
              <span className="font-body text-xs text-[#702044]/70">
                {isSoldOut ? 'Currently sold out' : product.stock <= 10 ? `Only ${product.stock} units left` : 'In stock & ready to ship'}
              </span>
            </div>
          </div>

          {/* Stepper & Actions */}
          <div className="mt-6 border-t border-[#702044]/10 pt-4">
            <div className="flex items-center gap-3">
              <div className="flex items-center rounded-full border border-[#702044]/20 bg-white px-2 py-1">
                <button
                  onClick={() => setQuantity(q => Math.max(1, q - 1))}
                  className="h-7 w-7 rounded-full text-[#702044] hover:bg-[#FBE4EE] flex items-center justify-center font-bold"
                >
                  -
                </button>
                <span className="w-8 text-center font-body text-sm font-semibold text-[#702044]">
                  {quantity}
                </span>
                <button
                  onClick={() => setQuantity(q => q + 1)}
                  className="h-7 w-7 rounded-full text-[#702044] hover:bg-[#FBE4EE] flex items-center justify-center font-bold"
                >
                  +
                </button>
              </div>

              <button
                onClick={handleAdd}
                disabled={isSoldOut}
                className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#702044] py-3 px-6 font-body text-sm font-semibold text-[#FFF7FB] transition-all hover:bg-[#4E122D] active:scale-[0.98] disabled:bg-[#702044]/30 disabled:cursor-not-allowed shadow-md"
              >
                <ShoppingBag className="h-4 w-4" />
                {isSoldOut ? 'Sold out' : 'Add to bag'}
              </button>

              <button
                onClick={() => toggleFavorite(product.id)}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-[#702044]/20 bg-white text-[#702044] transition-colors hover:text-[#E86A9B] hover:border-[#E86A9B]"
                aria-label="Add to favorites"
              >
                <Heart
                  className={`h-4 w-4 ${
                    favorited ? 'fill-[#E86A9B] text-[#E86A9B]' : 'text-[#702044]'
                  }`}
                />
              </button>
            </div>

            {/* Quick trust micro notes */}
            <div className="mt-4 flex items-center justify-between font-body text-[11px] text-[#702044]/65">
              <span className="flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-[#E86A9B]" /> 100% Authentic formula
              </span>
              <span className="flex items-center gap-1">
                <Truck className="h-3.5 w-3.5 text-[#E86A9B]" /> Free shipping over ₱1,500
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
