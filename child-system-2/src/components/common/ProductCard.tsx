import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Star, Eye, ShoppingBag, ChevronLeft, ChevronRight } from 'lucide-react';
import { Product } from '../../types';
import { formatPrice } from '../../lib/formatters';
import { useStore } from '../../context/StoreContext';
import { BRAND_ASSETS } from '../../data/allureData';

interface ProductCardProps {
  product: Product;
  className?: string;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, className = '' }) => {
  const { addToCart, isFavorite, toggleFavorite, setQuickViewProduct } = useStore();
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imgIdx, setImgIdx] = useState(0);
  const favorited = isFavorite(product.id);

  const images =
    product.images && product.images.length > 0
      ? product.images
      : ['https://media.base44.com/images/public/6b0aaa448c92be28c8d1eca6/a65803fac522415515dcb52b6e60a344_generated_dfc2b658.png'];
  const currentImg = images[imgIdx % images.length];

  const handleCycleImg = (e: React.MouseEvent<HTMLButtonElement>, dir: number) => {
    e.preventDefault();
    e.stopPropagation();
    setImgIdx(prev => (prev + dir + images.length) % images.length);
  };

  const hasSale = Boolean(product.sale_price && product.sale_price > 0 && product.sale_price < product.price);
  const currentPrice = hasSale ? product.sale_price! : product.price;

  const isLowStock = product.stock > 0 && product.stock <= (product.reorder_level || 10);
  const isSoldOut = product.stock <= 0;

  const handleAddToCart = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (isSoldOut) return;
    addToCart(product, 1, undefined, e.currentTarget);
  };

  const handleQuickView = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setQuickViewProduct(product);
  };

  const handleToggleFavorite = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    toggleFavorite(product.id);
  };

  return (
    <article
      className={`group relative flex flex-col rounded-[26px] bg-white border border-[#702044]/10 transition-all duration-500 hover:-translate-y-2 hover:shadow-lift hover:border-[#702044]/20 ${className}`}
    >
      {/* 4:5 image container on blush */}
      <div className="relative isolate aspect-[4/5] w-full overflow-hidden rounded-t-[25px] bg-[#FBE4EE]/60">
        <Link to={`/product/${product.slug}`} className="relative isolate block h-full w-full">
          <img
            src={currentImg}
            alt={product.name}
            loading="lazy"
            onLoad={() => setImageLoaded(true)}
            className={`h-full w-full object-cover transition-transform duration-900 ease-out group-hover:scale-[1.07] ${
              imageLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
          {/* Deep plum studio color-grade for Tools & Accessories solo photos */}
          {product.category === 'Tools & Accessories' && !currentImg.startsWith('/products/') && (
            <>
              <div
                className="pointer-events-none absolute inset-0"
                style={{ backgroundColor: 'rgba(112, 32, 68, 0.72)', mixBlendMode: 'color' }}
              />
              <div
                className="pointer-events-none absolute inset-0"
                style={{ backgroundColor: 'rgba(78, 18, 45, 0.24)', mixBlendMode: 'multiply' }}
              />
            </>
          )}
          {/* Subtle plum warmth for non-tools solo photos */}
          {product.category !== 'Tools & Accessories' && !currentImg.startsWith('/products/') && (
            <div
              className="pointer-events-none absolute inset-0"
              style={{ backgroundColor: 'rgba(112, 32, 68, 0.14)', mixBlendMode: 'color' }}
            />
          )}
          {/* Crisp visible ALLURE logo pill on every solo product photo */}
          {!currentImg.startsWith('/products/') && (
            <div className="pointer-events-none absolute bottom-3 left-3 z-10 flex items-center gap-2 rounded-full bg-[#4E122D]/85 border border-[#E86A9B]/45 px-3 py-1.5 shadow-md backdrop-blur-sm transition-transform duration-300 group-hover:-translate-y-14">
              <img
                src={BRAND_ASSETS.monogramLight}
                alt="Allure"
                className="h-4 w-4 object-contain"
              />
              <img
                src={BRAND_ASSETS.wordmarkLight}
                alt="ALLURE"
                className="h-3 object-contain"
              />
            </div>
          )}
        </Link>

        {/* Interactive photo prev/next + dots */}
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={e => handleCycleImg(e, -1)}
              aria-label="Previous product photo"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/85 text-[#702044] shadow-sm opacity-0 group-hover:opacity-100 transition-all hover:bg-white active:scale-90"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={e => handleCycleImg(e, 1)}
              aria-label="Next product photo"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/85 text-[#702044] shadow-sm opacity-0 group-hover:opacity-100 transition-all hover:bg-white active:scale-90"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <div className="absolute top-3.5 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 rounded-full bg-[#4E122D]/55 px-2.5 py-1 backdrop-blur-xs opacity-90 group-hover:opacity-100 transition-opacity">
              {images.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={e => {
                    e.preventDefault();
                    e.stopPropagation();
                    setImgIdx(i);
                  }}
                  aria-label={`View photo ${i + 1}`}
                  className={`h-1.5 rounded-full transition-all ${
                    i === imgIdx % images.length ? 'w-4 bg-[#FFF7FB]' : 'w-1.5 bg-[#FFF7FB]/50'
                  }`}
                />
              ))}
              <span className="ml-0.5 font-body text-[8px] font-semibold uppercase tracking-wider text-[#FFF7FB]/90">
                {imgIdx === 0 ? 'Solo' : imgIdx === 1 ? 'Angle' : 'Box'}
              </span>
            </div>
          </>
        )}

        {/* Badge stack top-left */}
        <div className="absolute top-3 left-3 z-10 flex flex-col gap-1.5">
          {hasSale && (
            <span className="rounded-full bg-[#E86A9B] px-3 py-1 font-body text-[10.5px] font-semibold tracking-wider text-white shadow-sm uppercase">
              Sale
            </span>
          )}
          {product.is_new && !hasSale && (
            <span className="rounded-full bg-[#702044] px-3 py-1 font-body text-[10.5px] font-semibold tracking-wider text-[#FFF7FB] shadow-sm uppercase">
              New
            </span>
          )}
        </div>

        {/* Heart button top-right */}
        <button
          onClick={handleToggleFavorite}
          aria-label={favorited ? 'Remove from favorites' : 'Add to favorites'}
          className="absolute top-3 right-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#702044] shadow-sm backdrop-blur-sm transition-all duration-200 active:scale-90 hover:bg-white hover:text-[#E86A9B]"
        >
          <Heart
            className={`h-4 w-4 transition-colors ${
              favorited ? 'fill-[#E86A9B] text-[#E86A9B]' : 'text-[#702044]/75'
            }`}
          />
        </button>

        {/* Hover action bar at bottom of image (400ms slide-up) */}
        <div className="absolute bottom-3 inset-x-3 z-10 flex items-center gap-2 transition-all duration-400 ease-[cubic-bezier(0.22,0.8,0.28,1)] translate-y-4 opacity-0 group-hover:translate-y-0 group-hover:opacity-100">
          <button
            onClick={handleAddToCart}
            disabled={isSoldOut}
            className={`flex flex-1 items-center justify-center gap-2 rounded-full py-2.5 px-4 font-body text-[12.5px] font-semibold transition-colors shadow-md ${
              isSoldOut
                ? 'bg-[#702044]/20 text-[#702044]/50 cursor-not-allowed'
                : 'bg-[#702044] text-[#FFF7FB] hover:bg-[#4E122D] active:scale-[0.98]'
            }`}
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            {isSoldOut ? 'Sold out' : 'Add to bag'}
          </button>
          <button
            onClick={handleQuickView}
            aria-label="Quick view"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#702044] shadow-md transition-colors hover:bg-[#FBE4EE] active:scale-90"
          >
            <Eye className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col p-5">
        {/* Brand & Category in 9.5px caps at 45% opacity */}
        <p className="font-body text-[9.5px] font-semibold uppercase tracking-[0.22em] text-[#702044]/45 truncate">
          {product.brand} · {product.sub_category || product.category}
        </p>

        {/* Playfair 18px Name */}
        <Link
          to={`/product/${product.slug}`}
          className="mt-1 font-heading text-[18px] font-medium leading-snug text-[#702044] transition-colors hover:text-[#E86A9B] line-clamp-1"
        >
          {product.name}
        </Link>

        {/* Real rating stars + count (or honest empty state) */}
        <div className="mt-1.5 flex items-center gap-1.5">
          {Number(product.review_count || 0) > 0 ? (
            <>
              <div className="flex items-center text-[#E86A9B]" aria-label={`${Number(product.rating || 0).toFixed(1)} out of 5 stars`}>
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`h-3 w-3 ${
                      i < Math.round(Number(product.rating || 0))
                        ? 'fill-[#E86A9B] text-[#E86A9B]'
                        : 'text-[#E86A9B]/30'
                    }`}
                  />
                ))}
              </div>
              <span className="font-body text-[11px] text-[#702044]/65">
                {Number(product.rating || 0).toFixed(1)} ({product.review_count})
              </span>
            </>
          ) : (
            <span className="font-body text-[10.5px] text-[#702044]/45">No ratings yet</span>
          )}
        </div>

        {/* Price + Stock chip */}
        <div className="mt-3.5 flex items-center justify-between border-t border-[#702044]/8 pt-3">
          <div className="flex items-baseline gap-2">
            <span className="font-heading text-[21px] font-semibold text-[#702044]">
              {formatPrice(currentPrice)}
            </span>
            {hasSale && (
              <span className="font-heading text-[15px] text-[#702044]/40 line-through">
                {formatPrice(product.price)}
              </span>
            )}
          </div>

          {/* Stock chip */}
          <div>
            {isSoldOut ? (
              <span className="inline-flex items-center rounded-full bg-[#702044]/10 px-2.5 py-0.5 font-body text-[10px] font-medium text-[#702044]/70">
                Sold Out
              </span>
            ) : isLowStock ? (
              <span className="inline-flex items-center rounded-full bg-[#E86A9B]/15 px-2.5 py-0.5 font-body text-[10px] font-medium text-[#E86A9B]">
                Low Stock
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full bg-[#A7B897]/25 px-2.5 py-0.5 font-body text-[10px] font-medium text-[#586c47]">
                In Stock
              </span>
            )}
          </div>
        </div>
      </div>
    </article>
  );
};
