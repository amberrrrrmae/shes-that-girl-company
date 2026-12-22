'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Star, Heart, Minus, Plus } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { ProductCard } from '@/components/ProductCard';
import { SmartImage } from '@/components/SmartImage';
import { BrandLogo } from '@/components/BrandLogo';
import { getProductBySlug, getProducts, addReview } from '@/lib/data';
import { computeRatingSummary, getPublishedReviews, PublicReview } from '@/lib/reviews';
import { subscribeToTable } from '@/lib/supabase';
import { Product, Review } from '@/lib/types';
import { formatCurrency } from '@/lib/format';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import { useToast } from '@/components/Toaster';

export function ProductDetailClient({ slug }: { slug: string }) {
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<PublicReview[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeImage, setActiveImage] = useState<string>('');
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [buyNowBusy, setBuyNowBusy] = useState(false);
  const [buyNowError, setBuyNowError] = useState<string | null>(null);
  const router = useRouter();

  // Review form state
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewName, setReviewName] = useState('');
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewBody, setReviewBody] = useState('');
  const [reviewSize, setReviewSize] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState(false);

  const { addToCart, openDrawer } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { toast } = useToast();

  useEffect(() => {
    async function loadProduct() {
      setLoading(true);
      const prod = await getProductBySlug(slug);
      if (prod) {
        setProduct(prod);
        setActiveImage(prod.images[0] || '');
        setSelectedSize(prod.sizes[0] || 'One size');
        setSelectedColor(
          (prod.shades && prod.shades.length > 0
            ? prod.shades[0].name
            : prod.colors[0]?.name) || 'Standard'
        );
        setReviewSize(prod.sizes[0] || 'One size');

        // Fetch related products (same category)
        const relRes = await getProducts({ category: prod.category, limit: 5 });
        setRelated(relRes.items.filter((p) => p.slug !== prod.slug).slice(0, 4));

        // Fetch published reviews (including star-only ratings)
        const revRes = await getPublishedReviews(prod.slug);
        setReviews(revRes);
      }
      setLoading(false);
    }
    loadProduct();
    const unsubReviews = subscribeToTable('reviews', () => {
      getPublishedReviews(slug).then(setReviews);
      getProductBySlug(slug).then((p) => {
        if (p) setProduct(p);
      });
    });
    const unsubProducts = subscribeToTable('products', () => {
      getProductBySlug(slug).then((p) => {
        if (p) setProduct(p);
      });
    });
    return () => {
      unsubReviews();
      unsubProducts();
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-alabaster">
        <Header />
        <main className="flex-1">
          <div className="px-5 md:px-8 py-3.5 border-b border-espresso/15">
            <div className="h-3 w-48 bg-espresso/[0.08] animate-pulse" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] border-b border-espresso/15">
            <div className="p-5 md:p-8 lg:border-r border-espresso/15">
              <div className="aspect-[3/4] w-full bg-espresso/[0.06] animate-pulse" />
            </div>
            <div className="px-5 py-8 md:px-10 md:py-12 space-y-5">
              <div className="h-3 w-20 bg-espresso/[0.08] animate-pulse" />
              <div className="h-10 w-3/4 bg-espresso/[0.08] animate-pulse" />
              <div className="h-6 w-28 bg-espresso/[0.08] animate-pulse" />
              <div className="h-20 w-full bg-espresso/[0.06] animate-pulse" />
              <div className="h-12 w-full bg-espresso/[0.1] animate-pulse" />
              <div className="h-12 w-full bg-espresso/[0.08] animate-pulse" />
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex flex-col bg-alabaster">
        <Header />
        <main className="flex-1 px-5 py-24 text-center max-w-xl mx-auto flex flex-col items-center justify-center">
          <BrandLogo variant="submark" theme="terracotta" className="h-10 w-auto mb-4" />
          <h1 className="display text-4xl text-espresso mb-3">
            This piece has sold through
          </h1>
          <p className="text-[13px] text-espresso/60 mb-8 leading-relaxed">
            The edition has closed, or the piece was archived from the atelier. Discover current drops in the collection.
          </p>
          <Link
            href="/shop"
            className="border border-espresso/40 px-8 py-3 text-[10px] uppercase tracking-[0.24em] text-espresso hover:bg-espresso hover:text-alabaster transition-colors"
          >
            Shop all
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  const saved = isWishlisted(product.slug);

  const handleAddToCart = () => {
    addToCart(product, selectedSize, selectedColor, quantity);
    toast({
      title: 'Added to bag',
      description: `${product.name} (${selectedSize} · ${selectedColor}) has been added.`
    });
    openDrawer();
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError('');
    if (!reviewName.trim() || !reviewBody.trim()) {
      setReviewError('Please complete your name and review details.');
      return;
    }

    const newRev = await addReview({
      product_slug: product.slug,
      author_name: reviewName.trim(),
      rating: reviewRating,
      title: reviewTitle.trim() || undefined,
      body: reviewBody.trim(),
      size_bought: reviewSize || selectedSize || 'One size'
    });

    setReviews([newRev, ...reviews]);
    setReviewSuccess(true);
    setShowReviewForm(false);
    toast({
      title: 'Review submitted',
      description: 'Thank you for sharing your experience with this piece.'
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-alabaster">
      <Header />

      <main className="flex-1">
        {/* Breadcrumb Bar (Hairline bottom) */}
        <div className="px-5 md:px-8 py-3.5 border-b border-espresso/15 text-[10px] uppercase tracking-[0.18em] text-espresso/50 flex items-center gap-2">
          <Link href="/" className="hover:text-terracotta transition-colors">
            Home
          </Link>
          <span>/</span>
          <Link
            href={`/shop?category=${product.category}`}
            className="hover:text-terracotta transition-colors"
          >
            {product.category}
          </Link>
          <span>/</span>
          <span className="text-espresso/80 line-clamp-1">{product.name}</span>
        </div>

        {/* 2-Column Product Detail (1.15fr / 1fr desktop) */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] border-b border-espresso/15">
          {/* Left: Gallery Column */}
          <div className="p-5 md:p-8 lg:border-r border-espresso/15 flex flex-col gap-3">
            {/* Main Image Aspect 3/4 with Badge chip (prioritized, zero reveal delay) */}
            <div className="relative aspect-[3/4] w-full bg-espresso/[0.06] overflow-hidden">
              <SmartImage
                src={activeImage || product.images[0]}
                alt={product.name}
                priority={true}
                sizes="(max-width: 1024px) 100vw, 55vw"
                className="object-cover"
              />

              {product.badge && (
                <div className="absolute top-3 left-3 bg-espresso text-alabaster text-[9px] uppercase tracking-[0.2em] px-2.5 py-1 font-medium z-10">
                  {product.badge}
                </div>
              )}
            </div>

            {/* Thumbnail Strip with 1px gaps */}
            {product.images.length > 1 && (
              <div className="flex gap-1 overflow-x-auto">
                {product.images.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveImage(img)}
                    className={`relative w-20 h-20 shrink-0 bg-espresso/[0.06] overflow-hidden transition-opacity ${
                      activeImage === img ? 'opacity-100 ring-1 ring-espresso' : 'opacity-70 hover:opacity-100'
                    }`}
                  >
                    <SmartImage src={img} alt={`${product.name} view ${i + 1}`} sizes="80px" className="object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Product Buy Column */}
          <div className="px-5 py-8 md:px-10 md:py-12 flex flex-col justify-between gap-6">
            <div className="flex flex-col gap-5">
              {/* Category descriptor */}
              <span className="label-xs text-terracotta">{product.category}</span>

              {/* H1 */}
              <h1 className="display text-4xl md:text-5xl text-espresso leading-[1.02]">
                {product.name}
              </h1>

              {/* Price row + rating */}
              <div className="flex items-center gap-4 text-espresso">
                <span className="text-[18px] font-medium">
                  {formatCurrency(product.price)}
                </span>
                {product.compare_at_price && (
                  <span className="line-through text-[13px] text-espresso/40">
                    {formatCurrency(product.compare_at_price)}
                  </span>
                )}

                <div className="flex items-center gap-1.5 text-[12px] text-espresso/70 pl-2 border-l border-espresso/15">
                  <Star className="w-3.5 h-3.5 text-terracotta fill-terracotta" strokeWidth={1.4} />
                  <span>
                    {(() => {
                      const s = computeRatingSummary(reviews);
                      return s.count === 0 ? 'No ratings yet' : `${s.average?.toFixed(1)} (${s.count})`;
                    })()}
                  </span>
                </div>
              </div>

              {/* Description */}
              <p className="text-[13px] text-espresso/70 leading-relaxed max-w-md">
                {product.description}
              </p>

              {/* Shades Selector (for Makeup category — separate from apparel colors) */}
              {product.shades && product.shades.length > 0 ? (
                <div>
                  <span className="label-xs text-espresso/70 block mb-2">
                    SHADE &mdash; {selectedColor}
                  </span>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {product.shades.map((sh) => (
                      <button
                        key={sh.name}
                        type="button"
                        onClick={() => setSelectedColor(sh.name)}
                        className={`inline-flex items-center gap-2 px-3 py-1.5 border text-[11px] transition-colors ${
                          selectedColor === sh.name
                            ? 'border-espresso bg-espresso text-alabaster'
                            : 'border-espresso/25 text-espresso hover:border-terracotta'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-full border border-espresso/20"
                          style={{ backgroundColor: sh.hex || '#C87D65' }}
                        />
                        <span>{sh.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : product.colors && product.colors.length > 0 ? (
                <div>
                  <span className="label-xs text-espresso/70 block mb-2">
                    COLOUR &mdash; {selectedColor}
                  </span>
                  <div className="flex items-center gap-2.5">
                    {product.colors.map((c) => (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() => setSelectedColor(c.name)}
                        aria-pressed={selectedColor === c.name}
                        className={`w-7 h-7 rounded-full border border-espresso/20 transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta ${
                          selectedColor === c.name ? 'ring-2 ring-espresso ring-offset-2' : ''
                        }`}
                        style={{ backgroundColor: c.hex }}
                        title={c.name}
                        aria-label={`Select color ${c.name}`}
                      />
                    ))}
                  </div>
                </div>
              ) : null}

              {/* Size Selector */}
              {product.sizes && product.sizes.length > 0 && (
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="label-xs text-espresso/70">SIZE</span>
                    <Link href="/size-guide" className="text-[10px] uppercase tracking-wider text-espresso/50 hover:text-terracotta underline">
                      Size guide
                    </Link>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {product.sizes.map((s) => (
                      <button
                        key={s}
                        onClick={() => setSelectedSize(s)}
                        className={`min-w-11 h-11 px-3 text-[11px] uppercase tracking-wider font-medium border transition-colors ${
                          selectedSize === s
                            ? 'bg-espresso text-alabaster border-espresso'
                            : 'bg-transparent text-espresso border-espresso/25 hover:border-espresso'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Quantity Stepper + Add To Bag + Heart */}
              <div className="flex items-center gap-3 pt-2">
                {/* Stepper */}
                <div className="flex items-center h-12 border border-espresso/25 bg-transparent shrink-0">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-10 h-full flex items-center justify-center text-espresso/70 hover:text-espresso"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-3.5 h-3.5" strokeWidth={1.4} />
                  </button>
                  <span className="w-8 text-center text-[13px] font-medium text-espresso">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    className="w-10 h-full flex items-center justify-center text-espresso/70 hover:text-espresso"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-3.5 h-3.5" strokeWidth={1.4} />
                  </button>
                </div>

                {/* Add to Bag Button */}
                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="flex-1 h-12 bg-espresso text-alabaster text-[11px] uppercase tracking-[0.24em] font-medium hover:bg-terracotta transition-colors flex items-center justify-center"
                >
                  ADD TO BAG
                </button>

                {/* Heart Toggle */}
                <button
                  type="button"
                  onClick={() => {
                    toggleWishlist(product.slug);
                    toast({
                      title: saved ? 'Removed from saved' : 'Saved to wishlist',
                      description: saved ? `${product.name} removed from your saved pieces.` : `${product.name} added to your saved pieces.`
                    });
                  }}
                  className={`w-12 h-12 border border-espresso/25 flex items-center justify-center shrink-0 transition-colors ${
                    saved ? 'text-terracotta border-terracotta' : 'text-espresso/70 hover:text-terracotta hover:border-terracotta'
                  }`}
                  aria-label={saved ? 'Remove from wishlist' : 'Save piece'}
                >
                  <Heart
                    className={`w-5 h-5 ${saved ? 'fill-terracotta' : ''}`}
                    strokeWidth={1.4}
                  />
                </button>
              </div>

              {/* Full-width Buy Now Button (direct checkout without touching bag) */}
              <div className="space-y-2">
                <button
                  type="button"
                  disabled={buyNowBusy}
                  onClick={() => {
                    if (buyNowBusy || !product) return;
                    setBuyNowError(null);
                    const hasColorChoices = Boolean(
                      (product.shades && product.shades.length > 0) ||
                        (product.colors && product.colors.length > 0)
                    );
                    if (hasColorChoices && !selectedColor) {
                      setBuyNowError('Please select a color before continuing.');
                      return;
                    }
                    if (product.sizes && product.sizes.length > 0 && !selectedSize) {
                      setBuyNowError('Please select a size before continuing.');
                      return;
                    }
                    if (product.stock <= 0) {
                      setBuyNowError('This piece is currently sold out.');
                      return;
                    }
                    if (quantity > product.stock) {
                      setBuyNowError(`Only ${product.stock} left in stock.`);
                      return;
                    }
                    if (quantity < 1 || quantity > 10) {
                      setBuyNowError('Quantity must be between 1 and 10.');
                      return;
                    }
                    try {
                      setBuyNowBusy(true);
                      const finalSize = selectedSize || 'One size';
                      const finalColor = selectedColor || 'Standard';
                      sessionStorage.setItem(
                        'fitte:buy_now',
                        JSON.stringify({
                          id: `${product.slug}-${finalSize}-${finalColor}`,
                          product,
                          size: finalSize,
                          color: finalColor,
                          quantity,
                        })
                      );
                      router.push('/checkout?mode=buy_now');
                    } catch {
                      setBuyNowBusy(false);
                      setBuyNowError('Unable to open checkout right now. Please retry.');
                    }
                  }}
                  className="w-full h-12 border border-espresso bg-transparent text-espresso hover:bg-espresso hover:text-alabaster text-[11px] uppercase tracking-[0.24em] font-medium transition-colors flex items-center justify-center disabled:opacity-50"
                >
                  {buyNowBusy ? 'OPENING CHECKOUT...' : 'BUY NOW'}
                </button>
                {buyNowError && (
                  <p role="alert" className="text-[12px] text-red-700">
                    {buyNowError}
                  </p>
                )}
              </div>

              {/* Details Block with Hairline Top */}
              <div className="border-t border-espresso/15 pt-6 mt-2">
                <span className="label-xs text-espresso/60 block mb-3">DETAILS</span>
                <ul className="flex flex-col gap-2 text-[12px] text-espresso/75">
                  {product.details.map((d, i) => (
                    <li key={i} className="flex items-center gap-2">
                      <span className="text-terracotta font-medium">&mdash;</span>
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Fine Print */}
              <p className="text-[11px] text-espresso/50 leading-relaxed border-t border-espresso/15 pt-4">
                Complimentary shipping over ₱2,500 &middot; 14-day returns &middot; Ships from Manila in 1–2 business days.
              </p>
            </div>
          </div>
        </div>

        {/* Reviews Section (Hairline top) */}
        <section className="px-5 py-12 md:px-8 md:py-16 border-b border-espresso/15">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 mb-8">
            <div>
              <h2 className="display text-2xl md:text-3xl text-espresso">
                {(() => {
                  const summary = computeRatingSummary(reviews);
                  if (summary.count === 0) {
                    return (
                      <>
                        Ratings &amp; Reviews{' '}
                        <span className="text-espresso/50 text-lg font-normal">&middot; No ratings yet</span>
                      </>
                    );
                  }
                  return (
                    <>
                      Ratings &amp; Reviews{' '}
                      <span className="text-terracotta text-xl font-medium">
                        &middot; {summary.average?.toFixed(1)}
                      </span>{' '}
                      <span className="text-espresso/50 text-lg font-normal">
                        ({summary.count} {summary.count === 1 ? 'rating' : 'ratings'})
                      </span>
                    </>
                  );
                })()}
              </h2>
            </div>

            {!showReviewForm && (
              <button
                onClick={() => setShowReviewForm(true)}
                className="border border-espresso/30 px-5 py-2.5 text-[10px] uppercase tracking-[0.2em] text-espresso hover:bg-espresso hover:text-alabaster transition-colors"
              >
                Write a review
              </button>
            )}
          </div>

          {/* Inline Review Form */}
          {showReviewForm && (
            <div className="mb-10 p-6 bg-alabaster border border-espresso/20 max-w-xl">
              <h3 className="label-sm text-espresso mb-4">Write your review</h3>

              {reviewError && (
                <div className="mb-4 text-[12px] text-red-600 bg-red-50 p-2.5 border border-red-200">
                  {reviewError}
                </div>
              )}

              <form onSubmit={handleReviewSubmit} className="flex flex-col gap-4">
                {/* 5-star picker */}
                <div>
                  <span className="label-xs text-espresso/60 block mb-1.5">Rating</span>
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        className="p-1 text-terracotta hover:scale-110 transition-transform"
                      >
                        <Star
                          className={`w-5 h-5 ${
                            star <= reviewRating ? 'fill-terracotta' : 'text-espresso/25'
                          }`}
                          strokeWidth={1.4}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="label-xs text-espresso/60 block mb-1">Your Name</label>
                    <input
                      type="text"
                      value={reviewName}
                      onChange={(e) => setReviewName(e.target.value)}
                      placeholder="e.g. Camille C."
                      required
                      className="w-full h-10 border border-espresso/25 bg-transparent px-3 text-[13px] text-espresso focus:outline-none focus:border-espresso"
                    />
                  </div>

                  <div>
                    <label className="label-xs text-espresso/60 block mb-1">Size Bought</label>
                    <input
                      type="text"
                      value={reviewSize}
                      onChange={(e) => setReviewSize(e.target.value)}
                      placeholder="e.g. S, M, or One size"
                      className="w-full h-10 border border-espresso/25 bg-transparent px-3 text-[13px] text-espresso focus:outline-none focus:border-espresso"
                    />
                  </div>
                </div>

                <div>
                  <label className="label-xs text-espresso/60 block mb-1">Headline (Optional)</label>
                  <input
                    type="text"
                    value={reviewTitle}
                    onChange={(e) => setReviewTitle(e.target.value)}
                    placeholder="e.g. Perfect for Manila heat"
                    className="w-full h-10 border border-espresso/25 bg-transparent px-3 text-[13px] text-espresso focus:outline-none focus:border-espresso"
                  />
                </div>

                <div>
                  <label className="label-xs text-espresso/60 block mb-1">Your Review</label>
                  <textarea
                    rows={4}
                    value={reviewBody}
                    onChange={(e) => setReviewBody(e.target.value)}
                    placeholder="Describe the fit, drape, texture and quality..."
                    required
                    className="w-full border border-espresso/25 bg-transparent p-3 text-[13px] text-espresso focus:outline-none focus:border-espresso"
                  />
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="submit"
                    className="h-10 bg-espresso text-alabaster px-6 text-[10px] uppercase tracking-[0.2em] font-medium hover:bg-terracotta transition-colors"
                  >
                    Publish
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowReviewForm(false)}
                    className="h-10 border border-espresso/25 text-espresso px-4 text-[10px] uppercase tracking-[0.2em] hover:bg-espresso/5 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          {reviewSuccess && (
            <div className="mb-6 p-4 bg-terracotta/10 border border-terracotta/30 text-terracotta text-[13px]">
              Thank you — your review is published.
            </div>
          )}

          {reviews.length === 0 ? (
            <p className="text-[13px] text-espresso/60 italic">
              No ratings yet — rate this piece from My Orders after delivery.
            </p>
          ) : (
            /* 3-Column gap-px grid of published ratings & comments */
            <div className="grid grid-cols-1 md:grid-cols-3 bg-espresso/15 gap-px">
              {reviews.map((rev) => (
                <div key={rev.id} className="bg-alabaster p-6 flex flex-col justify-between">
                  <div>
                    {/* 5 star row */}
                    <div className="flex items-center gap-1 mb-3">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`w-3.5 h-3.5 ${
                            i < rev.rating
                              ? 'text-terracotta fill-terracotta'
                              : 'text-espresso/20'
                          }`}
                          strokeWidth={1.4}
                        />
                      ))}
                      {rev.verified_purchase && (
                        <span className="ml-2 text-[9px] uppercase tracking-[0.16em] text-sage border border-sage/40 px-1.5 py-0.5">
                          Verified
                        </span>
                      )}
                    </div>

                    {rev.title && (
                      <h4 className="text-[14px] font-medium text-espresso mb-1.5 leading-snug">
                        {rev.title}
                      </h4>
                    )}

                    {rev.body ? (
                      <p className="text-[12px] text-espresso/70 leading-relaxed mb-4">
                        &ldquo;{rev.body}&rdquo;
                      </p>
                    ) : (
                      <p className="text-[11px] text-espresso/45 italic mb-4">
                        Star rating only.
                      </p>
                    )}
                  </div>

                  <div className="text-[10px] uppercase tracking-wider text-espresso/50 border-t border-espresso/10 pt-3">
                    {rev.author_name} &middot; {rev.size_bought}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Related "Wear it with" Rail */}
        {related.length > 0 && (
          <section className="border-b border-espresso/15">
            <div className="px-5 md:px-8 py-6 border-b border-espresso/15">
              <span className="label-sm text-espresso font-medium">Wear it with</span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 bg-espresso/15 gap-px">
              {related.map((prod) => (
                <ProductCard key={prod.id} product={prod} />
              ))}
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
