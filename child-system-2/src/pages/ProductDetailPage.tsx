import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Star,
  Heart,
  ShoppingBag,
  ShieldCheck,
  Lock,
  Truck,
  RotateCcw,
  Sparkles,
  Check,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPrice } from '../lib/formatters';
import { ProductCard } from '../components/common/ProductCard';
import { BRAND_ASSETS } from '../data/allureData';

export const ProductDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { products, productsLoading, productsError, reloadProducts, addToCart, isFavorite, toggleFavorite } = useStore();

  const product = products.find(p => p.slug === slug);
  const favorited = product ? isFavorite(product.id) : false;

  // Gallery state
  const galleryImages =
    product?.images && product.images.length > 0
      ? product.images
      : ['https://media.base44.com/images/public/6b0aaa448c92be28c8d1eca6/a65803fac522415515dcb52b6e60a344_generated_dfc2b658.png'];
  const [activeImage, setActiveImage] = useState<string>(galleryImages[0]);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [selectedVariant, setSelectedVariant] = useState<string>(
    product?.variants?.[0]
      ? typeof product.variants[0] === 'string'
        ? product.variants[0]
        : product.variants[0].name
      : ''
  );
  const [activeTab, setActiveTab] = useState<'desc' | 'ing' | 'use' | 'rev'>('desc');
  const [ratingSummary, setRatingSummary] = useState<{ average: number; count: number }>({
    average: Number(product?.rating || 0),
    count: Number(product?.review_count || 0),
  });
  const [publicReviews, setPublicReviews] = useState<
    { id: string; reviewer_name: string; variant: string; rating: number; comment: string; verified_purchase: boolean; created_at: string }[]
  >([]);
  const [reviewsHasMore, setReviewsHasMore] = useState(false);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewsLoaded, setReviewsLoaded] = useState(false);

  const loadPublicReviews = React.useCallback(async (prodId: string, offset = 0, append = false) => {
    setReviewsLoading(true);
    try {
      const res = await fetch(`/api/reviews?productId=${encodeURIComponent(prodId)}&limit=5&offset=${offset}`);
      if (!res.ok) {
        setReviewsLoading(false);
        return;
      }
      const json = await res.json();
      setRatingSummary({
        average: Number(json.average || 0),
        count: Number(json.count || 0),
      });
      setPublicReviews(prev => (append ? [...prev, ...(json.reviews || [])] : json.reviews || []));
      setReviewsHasMore(Boolean(json.hasMore));
      setReviewsLoaded(true);
    } catch {
      // keep product fallback count silently
    } finally {
      setReviewsLoading(false);
    }
  }, []);

  // Update active image, variant & real published reviews when product changes
  React.useEffect(() => {
    if (product?.images?.[0]) {
      setActiveImage(product.images[0]);
    }
    if (product?.variants?.[0]) {
      setSelectedVariant(
        typeof product.variants[0] === 'string' ? product.variants[0] : product.variants[0].name
      );
    }
    if (product?.id) {
      setPublicReviews([]);
      setReviewsLoaded(false);
      setRatingSummary({
        average: Number(product.rating || 0),
        count: Number(product.review_count || 0),
      });
      void loadPublicReviews(product.id, 0, false);
    }
  }, [product, loadPublicReviews]);

  if (productsLoading && products.length === 0) {
    return (
      <div className="bg-[#FFF7FB] py-20">
        <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12 grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] gap-12 animate-pulse">
          <div className="aspect-[4/5] rounded-[32px] bg-[#FBE4EE]/70" />
          <div className="space-y-4 pt-4">
            <div className="h-4 w-32 rounded-full bg-[#FBE4EE]" />
            <div className="h-10 w-3/4 rounded-xl bg-[#FBE4EE]" />
            <div className="h-6 w-24 rounded-full bg-[#FBE4EE]" />
            <div className="h-24 w-full rounded-2xl bg-[#FBE4EE]/60" />
          </div>
        </div>
      </div>
    );
  }

  if (productsError && !product) {
    return (
      <div className="bg-[#FFF7FB] py-24 px-6 text-center">
        <h1 className="font-heading text-3xl text-[#702044]">Unable to load formula</h1>
        <p className="mt-2 font-body text-sm text-[#702044]/70">{productsError}</p>
        <button
          type="button"
          onClick={() => { void reloadProducts(); }}
          className="mt-6 rounded-full bg-[#702044] px-7 py-3 text-xs font-semibold text-white hover:bg-[#4E122D]"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="bg-[#FFF7FB] py-24 px-6 text-center">
        <h1 className="font-heading text-3xl text-[#702044]">Formula not found</h1>
        <p className="mt-2 font-body text-sm text-[#702044]/70">
          This product may have been renamed, archived, or removed.
        </p>
        <Link
          to="/shop"
          className="mt-6 inline-block rounded-full bg-[#702044] px-7 py-3 text-xs font-semibold text-white hover:bg-[#4E122D]"
        >
          Back to Shop
        </Link>
      </div>
    );
  }

  const hasSale = Boolean(product.sale_price && product.sale_price > 0 && product.sale_price < product.price);
  const currentPrice = hasSale ? product.sale_price! : product.price;
  const isSoldOut = product.stock <= 0;
  const isLowStock = product.stock > 0 && product.stock <= (product.reorder_level || 10);

  const relatedProducts = products
    .filter(p => p.id !== product.id && p.status === 'active' && (p.category === product.category || p.brand === product.brand))
    .slice(0, 4);

  const handleAddToCart = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (isSoldOut) return;
    addToCart(product, quantity, selectedVariant || undefined, e.currentTarget);
  };

  return (
    <div className="bg-[#FFF7FB] py-10 lg:py-16">
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 font-body text-xs text-[#702044]/60 mb-8">
          <Link to="/" className="hover:text-[#702044]">
            Home
          </Link>
          <span>/</span>
          <Link to="/shop" className="hover:text-[#702044]">
            Shop
          </Link>
          <span>/</span>
          <Link to={`/shop?category=${encodeURIComponent(product.category)}`} className="hover:text-[#702044]">
            {product.category}
          </Link>
          <span>/</span>
          <span className="text-[#702044] font-medium truncate max-w-[200px]">
            {product.name}
          </span>
        </nav>

        {/* Main Product Layout: Two columns (1.1fr 1fr) */}
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1.1fr_1fr] items-start">
          {/* Left: Sticky Gallery */}
          <div className="lg:sticky lg:top-28">
            {/* Main large 4:5 image (32px radius) */}
            <div className="group relative isolate aspect-[4/5] w-full overflow-hidden rounded-[32px] bg-[#FBE4EE]/60 shadow-soft border border-[#702044]/10">
              <img
                src={activeImage || galleryImages[0]}
                alt={product.name}
                onClick={() => setLightboxOpen(true)}
                className="h-full w-full object-cover transition-all duration-500 cursor-zoom-in group-hover:scale-[1.03]"
              />
              {product.category === 'Tools & Accessories' && !(activeImage || '').startsWith('/products/') && (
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
              {!(activeImage || '').startsWith('/products/') && (
                <div className="pointer-events-none absolute bottom-5 left-5 flex items-center gap-2 rounded-full bg-[#4E122D]/85 border border-[#E86A9B]/45 px-4 py-2 shadow-md backdrop-blur-sm">
                  <img src={BRAND_ASSETS.monogramLight} alt="Allure" className="h-5 w-5 object-contain" />
                  <img src={BRAND_ASSETS.wordmarkLight} alt="ALLURE" className="h-3.5 object-contain" />
                </div>
              )}

              {hasSale && (
                <span className="absolute top-5 left-5 rounded-full bg-[#E86A9B] px-4 py-1.5 font-body text-xs font-semibold uppercase tracking-wider text-white shadow-sm">
                  Sale
                </span>
              )}

              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                aria-label="Zoom product photo"
                className="absolute top-5 right-5 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#702044] shadow-sm backdrop-blur-sm transition-all hover:bg-white hover:text-[#E86A9B]"
              >
                <ZoomIn className="h-4 w-4" />
              </button>

              {galleryImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const i = galleryImages.indexOf(activeImage);
                      const prevIdx = (i <= 0 ? galleryImages.length - 1 : i - 1);
                      setActiveImage(galleryImages[prevIdx]);
                    }}
                    aria-label="Previous photo"
                    className="absolute left-4 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#702044] shadow-md transition-all hover:bg-white"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const i = galleryImages.indexOf(activeImage);
                      const nextIdx = (i + 1) % galleryImages.length;
                      setActiveImage(galleryImages[nextIdx]);
                    }}
                    aria-label="Next photo"
                    className="absolute right-4 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#702044] shadow-md transition-all hover:bg-white"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
            </div>

            {/* Thumbnails row */}
            <div className="mt-4 flex flex-wrap gap-4">
              {galleryImages.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImage(img)}
                  className={`relative isolate h-24 w-24 overflow-hidden rounded-[20px] bg-[#FBE4EE]/60 border transition-all ${
                    activeImage === img
                      ? 'border-[#702044] ring-2 ring-[#702044]/20 shadow-sm'
                      : 'border-[#702044]/15 opacity-75 hover:opacity-100'
                  }`}
                >
                  <img src={img} alt={`${product.name} view ${idx + 1}`} className="h-full w-full object-cover" />
                  {product.category === 'Tools & Accessories' && !img.startsWith('/products/') && (
                    <div
                      className="pointer-events-none absolute inset-0"
                      style={{ backgroundColor: 'rgba(112, 32, 68, 0.72)', mixBlendMode: 'color' }}
                    />
                  )}
                  <span className="absolute inset-x-0 bottom-0 bg-[#4E122D]/65 py-0.5 text-center font-body text-[9px] font-semibold uppercase tracking-wider text-[#FFF7FB]">
                    {idx === 0 ? 'Solo' : idx === 1 ? 'Angle 2' : 'Plum Box'}
                  </span>
                </button>
              ))}
            </div>

            {/* Lightbox zoom modal */}
            {lightboxOpen && (
              <div
                onClick={() => setLightboxOpen(false)}
                className="fixed inset-0 z-[300] flex items-center justify-center bg-[#4E122D]/80 backdrop-blur-md p-6"
              >
                <button
                  type="button"
                  onClick={() => setLightboxOpen(false)}
                  aria-label="Close zoom modal"
                  className="absolute top-6 right-6 flex h-11 w-11 items-center justify-center rounded-full bg-[#FFF7FB] text-[#702044] shadow-lift hover:bg-[#FBE4EE]"
                >
                  <X className="h-5 w-5" />
                </button>
                <img
                  src={activeImage || galleryImages[0]}
                  alt={product.name}
                  onClick={e => e.stopPropagation()}
                  className="max-h-[88vh] max-w-[90vw] rounded-[28px] object-contain shadow-lift bg-[#FFF7FB]"
                />
              </div>
            )}
          </div>

          {/* Right: Product Details & Buying actions */}
          <div>
            <span className="label-caps text-[#E86A9B]">
              {product.brand} · {product.sub_category || product.category}
            </span>

            {/* Playfair 34-44px Name */}
            <h1 className="mt-2 font-heading text-3xl sm:text-4xl lg:text-[44px] font-medium leading-[1.1] text-[#702044]">
              {product.name}
            </h1>

            {/* Real Rating Stars + Review Count */}
            <div className="mt-3 flex items-center gap-2">
              {ratingSummary.count > 0 ? (
                <>
                  <div className="flex items-center text-[#E86A9B]" aria-label={`${ratingSummary.average.toFixed(1)} out of 5 stars`}>
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`h-4 w-4 ${
                          i < Math.round(ratingSummary.average)
                            ? 'fill-[#E86A9B] text-[#E86A9B]'
                            : 'text-[#E86A9B]/30'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="font-body text-xs text-[#702044]/75">
                    {ratingSummary.average.toFixed(1)} out of 5 · {ratingSummary.count}{' '}
                    {ratingSummary.count === 1 ? 'rating' : 'ratings'}
                  </span>
                </>
              ) : (
                <span className="font-body text-xs text-[#702044]/55">No ratings yet</span>
              )}
            </div>

            {/* Price Row */}
            <div className="mt-6 flex items-baseline gap-3">
              <span className="font-heading text-3xl font-semibold text-[#702044]">
                {formatPrice(currentPrice)}
              </span>
              {hasSale && (
                <>
                  <span className="font-heading text-xl text-[#702044]/40 line-through">
                    {formatPrice(product.price)}
                  </span>
                  <span className="rounded-full bg-[#E86A9B]/15 px-3 py-1 font-body text-xs font-semibold text-[#E86A9B]">
                    Save {formatPrice(product.price - product.sale_price!)}
                  </span>
                </>
              )}
            </div>

            {/* One-line Description */}
            <p className="mt-4 font-body text-base text-[#702044]/80 leading-relaxed">
              {product.description}
            </p>

            {/* Variants / Makeup Shades */}
            {product.variants && product.variants.length > 0 && (() => {
              const normalized = product.variants
                .map(v => (typeof v === 'string' ? { name: v, color: undefined } : { name: v.name, color: v.color }))
                .filter(v => Boolean(v.name && v.name.trim()));
              if (normalized.length === 0) return null;
              const isSingleNamed = normalized.length === 1 && normalized[0].name !== 'Standard';
              if (isSingleNamed) {
                const only = normalized[0];
                return (
                  <div className="mt-6 flex items-center gap-2 font-body text-xs">
                    <span className="font-semibold uppercase tracking-wider text-[#702044]">
                      Shade:
                    </span>
                    <span className="inline-flex items-center gap-2 rounded-full border border-[#702044]/15 bg-[#FDF0F6] px-3 py-1 font-medium text-[#702044]">
                      {only.color && (
                        <span
                          aria-hidden="true"
                          className="h-3.5 w-3.5 rounded-full border border-[#702044]/25 shrink-0"
                          style={{ backgroundColor: only.color }}
                        />
                      )}
                      <span>{only.name}</span>
                    </span>
                  </div>
                );
              }
              return (
                <div className="mt-6">
                  <label className="font-body text-xs font-semibold uppercase tracking-wider text-[#702044]">
                    Shade / Option:{' '}
                    <span className="text-[#E86A9B] font-normal">{selectedVariant}</span>
                  </label>
                  <div className="mt-2 flex flex-wrap gap-2.5">
                    {normalized.map((v, i) => {
                      const isSelected = selectedVariant === v.name || (!selectedVariant && i === 0);
                      return (
                        <button
                          key={`${v.name}-${i}`}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => setSelectedVariant(v.name)}
                          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 font-body text-xs transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E86A9B] ${
                            isSelected
                              ? 'bg-[#702044] text-[#FFF7FB] shadow-sm font-semibold'
                              : 'bg-white border border-[#702044]/20 text-[#702044] hover:border-[#702044]'
                          }`}
                        >
                          {v.color && (
                            <span
                              aria-hidden="true"
                              className={`h-3.5 w-3.5 rounded-full border shrink-0 ${
                                isSelected ? 'border-white/70' : 'border-[#702044]/25'
                              }`}
                              style={{ backgroundColor: v.color }}
                            />
                          )}
                          <span>{v.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* Stock status indicator */}
            <div className="mt-6 flex items-center gap-2 font-body text-xs">
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  isSoldOut ? 'bg-[#702044]/40' : isLowStock ? 'bg-[#E86A9B]' : 'bg-[#A7B897]'
                }`}
              />
              <span className="text-[#702044]/75">
                {isSoldOut
                  ? 'Currently out of stock'
                  : isLowStock
                  ? `Low stock: only ${product.stock} units remaining`
                  : 'In stock — ready for dispatch'}
              </span>
            </div>

            {/* Stepper + Add to cart + Heart button */}
            <div className="mt-6 flex items-center gap-3">
              <div className="flex items-center rounded-full border border-[#702044]/20 bg-white px-3 py-1.5">
                <button
                  onClick={() => setQuantity(q => Math.max(1, q - 1))}
                  className="h-8 w-8 rounded-full text-[#702044] hover:bg-[#FBE4EE] flex items-center justify-center font-bold text-base"
                >
                  -
                </button>
                <span className="w-10 text-center font-body text-sm font-semibold text-[#702044]">
                  {quantity}
                </span>
                <button
                  onClick={() => setQuantity(q => q + 1)}
                  className="h-8 w-8 rounded-full text-[#702044] hover:bg-[#FBE4EE] flex items-center justify-center font-bold text-base"
                >
                  +
                </button>
              </div>

              <button
                onClick={handleAddToCart}
                disabled={isSoldOut}
                className="flex flex-1 items-center justify-center gap-2.5 rounded-full bg-[#702044] py-4 px-8 font-body text-sm font-semibold text-[#FFF7FB] shadow-md transition-all hover:bg-[#4E122D] active:scale-[0.98] disabled:bg-[#702044]/30 disabled:cursor-not-allowed"
              >
                <ShoppingBag className="h-4 w-4" />
                {isSoldOut ? 'Sold out' : 'Add to bag'}
              </button>

              <button
                onClick={() => toggleFavorite(product.id)}
                className="flex h-13 w-13 items-center justify-center rounded-full border border-[#702044]/20 bg-white text-[#702044] transition-colors hover:text-[#E86A9B] hover:border-[#E86A9B]"
                aria-label="Add to favorites"
              >
                <Heart
                  className={`h-5 w-5 ${
                    favorited ? 'fill-[#E86A9B] text-[#E86A9B]' : 'text-[#702044]'
                  }`}
                />
              </button>
            </div>

            {/* Delivery note */}
            <div className="mt-5 rounded-2xl bg-[#FBE4EE]/50 p-4 border border-[#702044]/8 text-center sm:text-left">
              <p className="font-body text-xs text-[#702044]/80 flex items-center justify-center sm:justify-start gap-2">
                <Truck className="h-4 w-4 text-[#E86A9B] shrink-0" />
                Free shipping over ₱1,500 · Same-day dispatch from Manila, 1–5 days nationwide.
              </p>
            </div>

            {/* Tabs (Description, Ingredients, How to use, Reviews) */}
            <div className="mt-12">
              <div className="flex border-b border-[#702044]/15">
                {[
                  { id: 'desc', label: 'Description' },
                  { id: 'ing', label: 'Ingredients' },
                  { id: 'use', label: 'How to use' },
                  { id: 'rev', label: `Reviews (${ratingSummary.count})` },
                ].map(t => (
                  <button
                    key={t.id}
                    onClick={() => setActiveTab(t.id as any)}
                    className={`relative py-3.5 px-4 font-body text-xs sm:text-sm font-semibold transition-colors ${
                      activeTab === t.id ? 'text-[#702044]' : 'text-[#702044]/50 hover:text-[#702044]'
                    }`}
                  >
                    {t.label}
                    {activeTab === t.id && (
                      <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#E86A9B]" />
                    )}
                  </button>
                ))}
              </div>

              {/* Tab Content in 15px plum/70 with generous line-height */}
              <div className="py-6 font-body text-[15px] leading-[1.8] text-[#702044]/75">
                {activeTab === 'desc' && (
                  <div>
                    <p>{product.description}</p>
                    <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <span className="font-semibold text-[#702044]">Target Concerns:</span>{' '}
                        {product.concerns.length > 0 ? product.concerns.join(', ') : 'Daily radiance & glow'}
                      </div>
                      <div>
                        <span className="font-semibold text-[#702044]">Skin Types:</span>{' '}
                        {product.skin_types.join(', ')}
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'ing' && (
                  <div>
                    <p className="font-semibold text-[#702044] mb-2">Key Actives & Botanical Bases:</p>
                    <p>{product.ingredients}</p>
                    <p className="mt-3 text-xs text-[#702044]/60">
                      Formulated without synthetic parabens, sulfates, harsh phthalates, or artificial dyes.
                    </p>
                  </div>
                )}

                {activeTab === 'use' && (
                  <div>
                    <p className="font-semibold text-[#702044] mb-2">The Ritual Routine:</p>
                    <p>{product.how_to_use}</p>
                  </div>
                )}

                {activeTab === 'rev' && (
                  <div className="space-y-5">
                    {/* Verified Ratings Summary */}
                    <div className="rounded-[20px] bg-white p-5 border border-[#702044]/10 flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <p className="label-caps text-[#E86A9B]">Ratings &amp; Reviews</p>
                        {ratingSummary.count > 0 ? (
                          <p className="mt-1 font-heading text-xl font-semibold text-[#702044]">
                            {ratingSummary.average.toFixed(1)} out of 5 · {ratingSummary.count}{' '}
                            {ratingSummary.count === 1 ? 'rating' : 'ratings'}
                          </p>
                        ) : (
                          <p className="mt-1 font-heading text-lg font-medium text-[#702044]/75">
                            No ratings yet
                          </p>
                        )}
                      </div>
                      <Link
                        to="/account/orders"
                        className="rounded-full border border-[#702044]/20 bg-[#FFF7FB] px-4 py-2 font-body text-xs font-semibold text-[#702044] hover:border-[#702044]"
                      >
                        Rate a delivered order →
                      </Link>
                    </div>

                    {/* Published Verified Purchase Comments */}
                    {reviewsLoading && !reviewsLoaded ? (
                      <p className="text-xs text-[#702044]/55">Loading reviews…</p>
                    ) : publicReviews.length === 0 ? (
                      <p className="text-xs text-[#702044]/60">
                        {ratingSummary.count > 0
                          ? 'No written comments yet — ratings above are from verified purchases.'
                          : 'Be the first verified buyer to rate this product from My Orders after delivery.'}
                      </p>
                    ) : (
                      <div className="divide-y divide-[#702044]/10">
                        {publicReviews.map(r => (
                          <div key={r.id} className="py-4 space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="font-heading font-medium text-sm text-[#702044]">
                                  {r.reviewer_name}
                                </span>
                                {r.verified_purchase && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-[#A7B897]/25 px-2 py-0.5 font-body text-[10px] font-semibold text-[#3e5231]">
                                    <Check className="h-2.5 w-2.5" /> Verified purchase
                                  </span>
                                )}
                              </div>
                              <span className="text-xs text-[#702044]/50">
                                {new Date(r.created_at).toLocaleDateString('en-PH', {
                                  month: 'short',
                                  day: 'numeric',
                                  year: 'numeric',
                                })}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <div className="flex text-[#E86A9B]" aria-label={`${r.rating} out of 5 stars`}>
                                {[1, 2, 3, 4, 5].map(s => (
                                  <Star
                                    key={s}
                                    className={`h-3.5 w-3.5 ${
                                      s <= r.rating ? 'fill-[#E86A9B] text-[#E86A9B]' : 'text-[#E86A9B]/25'
                                    }`}
                                  />
                                ))}
                              </div>
                              {r.variant && (
                                <span className="font-body text-[11px] text-[#702044]/55">
                                  Shade: {r.variant}
                                </span>
                              )}
                            </div>
                            {r.comment && <p className="text-xs text-[#702044]/80 leading-relaxed">{r.comment}</p>}
                          </div>
                        ))}
                      </div>
                    )}

                    {reviewsHasMore && (
                      <button
                        type="button"
                        disabled={reviewsLoading}
                        onClick={() => void loadPublicReviews(product.id, publicReviews.length, true)}
                        className="rounded-full border border-[#702044]/20 bg-white px-5 py-2 font-body text-xs font-semibold text-[#702044] hover:border-[#702044] disabled:opacity-50"
                      >
                        {reviewsLoading ? 'Loading…' : 'Load more'}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Trust strip (100% Authentic, Secure Payment, Fast Shipping) */}
            <div className="mt-8 grid grid-cols-3 gap-4 border-t border-[#702044]/10 pt-6 text-center">
              <div className="flex flex-col items-center">
                <ShieldCheck className="h-5 w-5 text-[#E86A9B] mb-1" />
                <span className="font-heading text-xs font-semibold text-[#702044]">100% Authentic</span>
                <span className="font-body text-[10px] text-[#702044]/60">Authorized formulas</span>
              </div>
              <div className="flex flex-col items-center">
                <Lock className="h-5 w-5 text-[#E86A9B] mb-1" />
                <span className="font-heading text-xs font-semibold text-[#702044]">Secure Payment</span>
                <span className="font-body text-[10px] text-[#702044]/60">Protected checkout</span>
              </div>
              <div className="flex flex-col items-center">
                <Truck className="h-5 w-5 text-[#E86A9B] mb-1" />
                <span className="font-heading text-xs font-semibold text-[#702044]">Fast Shipping</span>
                <span className="font-body text-[10px] text-[#702044]/60">1–5 days nationwide</span>
              </div>
            </div>
          </div>
        </div>

        {/* You May Also Like (4 product cards) */}
        {relatedProducts.length > 0 && (
          <div className="mt-24 border-t border-[#702044]/10 pt-16">
            <span className="label-caps text-[#E86A9B]">Pair Your Routine</span>
            <h2 className="mt-2 font-heading text-3xl font-medium text-[#702044]">
              You may also like
            </h2>

            <div className="mt-8 grid grid-cols-2 gap-5 sm:grid-cols-4">
              {relatedProducts.map(p => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Sticky Mobile Buy Bar below md */}
      <div className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-between border-t border-[#702044]/15 bg-white/95 px-5 py-3 shadow-lift backdrop-blur-md md:hidden">
        <div>
          <p className="font-body text-[10px] font-semibold uppercase text-[#702044]/50">
            Total
          </p>
          <p className="font-heading text-xl font-bold text-[#702044]">
            {formatPrice(currentPrice * quantity)}
          </p>
        </div>

        <button
          onClick={handleAddToCart}
          disabled={isSoldOut}
          className="rounded-full bg-[#702044] px-8 py-3 font-body text-xs font-semibold text-[#FFF7FB] shadow-md transition-all active:scale-95 disabled:bg-[#702044]/30"
        >
          {isSoldOut ? 'Sold out' : 'Add to bag'}
        </button>
      </div>
    </div>
  );
};
