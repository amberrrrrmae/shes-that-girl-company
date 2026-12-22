import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Quote,
  Check,
  Mail,
  Droplets,
  Sparkles as SparklesIcon,
  Wind,
  Flower2,
  Brush,
  Heart,
  ShieldCheck,
  Lock,
  Truck,
  HeartHandshake,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  HERO_SLIDES,
  BRAND_ASSETS,
  HERO_MEDIA,
  CONCERN_TILES,
  WHY_ALLURE,
  TESTIMONIALS,
  INSTAGRAM_POSTS,
  BRAND_WORLDS,
} from '../data/allureData';
import { Sparkle } from '../components/common/Sparkle';
import { Petals } from '../components/common/Petals';
import { ProductCard } from '../components/common/ProductCard';
import { InstagramIcon } from '../components/common/SocialIcons';

export const HomePage: React.FC = () => {
  const { products, productsLoading, productsError, reloadProducts } = useStore();

  // 1. Hero Carousel state
  const [currentSlide, setCurrentSlide] = useState(0);
  const heroAutoplayRef = useRef<number | null>(null);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    heroAutoplayRef.current = window.setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % HERO_SLIDES.length);
    }, 6500);

    return () => {
      if (heroAutoplayRef.current) clearInterval(heroAutoplayRef.current);
    };
  }, []);

  const slide = HERO_SLIDES[currentSlide];

  // 2. New arrivals & Best sellers products (active live catalog only)
  const liveProducts = products.filter(p => p.status === 'active');
  const newArrivals = (liveProducts.filter(p => p.is_new).length > 0 ? liveProducts.filter(p => p.is_new) : liveProducts).slice(0, 6);
  const bestSellers = (liveProducts.filter(p => p.is_best_seller).length > 0 ? liveProducts.filter(p => p.is_best_seller) : liveProducts).slice(0, 4);

  // New arrivals horizontal rail ref for scroll buttons
  const railRef = useRef<HTMLDivElement>(null);
  const scrollRail = (direction: 'left' | 'right') => {
    if (railRef.current) {
      const scrollAmount = direction === 'left' ? -340 : 340;
      railRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  // 3. Testimonials rotating quote state
  const [activeTestimonialIdx, setActiveTestimonialIdx] = useState(0);
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveTestimonialIdx(prev => (prev + 1) % TESTIMONIALS.length);
    }, 7000);
    return () => clearInterval(interval);
  }, []);

  const activeTestimonial = TESTIMONIALS[activeTestimonialIdx];

  // 4. Newsletter submission state
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSubscribed, setNewsletterSubscribed] = useState(false);

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newsletterEmail) {
      setNewsletterSubscribed(true);
    }
  };

  // Category arch icon helper
  const getCategoryIcon = (name: string) => {
    switch (name) {
      case 'Skincare':
        return <Droplets className="h-5 w-5 text-[#702044]" />;
      case 'Makeup':
        return <SparklesIcon className="h-5 w-5 text-[#702044]" />;
      case 'Hair Care':
        return <Wind className="h-5 w-5 text-[#702044]" />;
      case 'Bath, Body & Personal Care':
        return <Flower2 className="h-5 w-5 text-[#702044]" />;
      case 'Tools & Accessories':
        return <Brush className="h-5 w-5 text-[#702044]" />;
      default:
        return <SparklesIcon className="h-5 w-5 text-[#702044]" />;
    }
  };

  return (
    <div className="relative overflow-hidden bg-[#FFF7FB]">
      {/* 1. HERO CAROUSEL */}
      <section
        className={`relative w-full overflow-hidden bg-gradient-to-b ${slide.gradient} py-12 lg:py-20 transition-all duration-1000`}
      >
        {/* Background Peony Petals in top-left and bottom-right corners */}
        <Petals className="-top-24 -left-24 rotate-12" opacity={0.6} />
        <Petals className="-bottom-28 -right-28 -rotate-45" opacity={0.55} />

        <div className="relative z-10 mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[1.05fr_1fr]">
            {/* Left Column: Copy & Actions */}
            <div className="flex flex-col justify-center">
              <div className="flex items-center gap-2">
                <Sparkle />
                <span className="label-caps text-[#E86A9B]">
                  {slide.eyebrow}
                </span>
              </div>

              {/* Two-line Playfair headline */}
              <h1 className="mt-4 font-heading text-[52px] sm:text-[68px] lg:text-[80px] font-medium leading-[0.98] tracking-tight text-[#702044]">
                <span>{slide.headlineLine1}</span>
                <br />
                <span className="italic font-normal">{slide.headlineLine2}</span>
              </h1>

              {/* Supporting Copy */}
              <p className="mt-6 max-w-[34rem] font-body text-base sm:text-lg text-[#702044]/80 leading-relaxed">
                {slide.copy}
              </p>

              {/* CTA + Link */}
              <div className="mt-8 flex flex-wrap items-center gap-6">
                <Link
                  to={slide.ctaLink}
                  className="group inline-flex items-center gap-2.5 rounded-full bg-[#702044] px-8 py-4 font-body text-[14.5px] font-semibold text-[#FFF7FB] shadow-md transition-all hover:bg-[#4E122D] active:scale-[0.98]"
                >
                  <span>{slide.ctaText}</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </Link>

                <Link
                  to="/shop?sort=best"
                  className="group relative font-body text-[14.5px] font-semibold text-[#702044] transition-colors hover:text-[#E86A9B]"
                >
                  Best sellers
                  <span className="absolute -bottom-1 left-0 h-[1.5px] w-full bg-[#E86A9B] transition-transform duration-300 origin-left" />
                </Link>
              </div>

              {/* Stat row (hidden below lg) */}
              <div className="mt-12 hidden lg:flex items-center gap-6 pt-6 border-t border-[#702044]/12">
                <img
                  src={BRAND_ASSETS.wordmark}
                  alt="Allure"
                  className="h-5 opacity-70 object-contain"
                />
                <div className="h-8 w-[1px] bg-[#702044]/15" />
                <div>
                  <p className="font-heading text-lg font-semibold text-[#702044]">40+</p>
                  <p className="font-body text-xs text-[#702044]/60">Curated formulas</p>
                </div>
                <div className="h-8 w-[1px] bg-[#702044]/15" />
                <div>
                  <p className="font-heading text-lg font-semibold text-[#702044]">4.9★</p>
                  <p className="font-body text-xs text-[#702044]/60">Loved by 12,000+</p>
                </div>
              </div>
            </div>

            {/* Right Column: Hero Image in 32px-radius frame with offset backdrop */}
            <div className="relative flex justify-center lg:justify-end">
              {/* Thin plum/10 offset frame border behind it */}
              <div className="absolute inset-0 translate-x-3 translate-y-3 rounded-[36px] border border-[#702044]/15 pointer-events-none" />

              <div className="relative w-full max-w-[500px] aspect-[4/5] overflow-hidden rounded-[32px] bg-[#FBE4EE] shadow-lift">
                <img
                  key={slide.image}
                  src={slide.image}
                  alt={slide.imageAlt}
                  className="h-full w-full object-cover transition-transform duration-1000 scale-100 hover:scale-105"
                />

                {/* Floating cream pill bottom-left */}
                <div className="absolute bottom-5 left-5 rounded-full bg-[#FFF7FB]/95 px-4 py-2 shadow-soft border border-[#702044]/10 backdrop-blur-sm">
                  <p className="font-body text-xs font-semibold text-[#702044] tracking-wide flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#A7B897] animate-pulse" />
                    Now shipping nationwide
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Hero Bottom Bar: Slide pills & circular arrow buttons */}
          <div className="mt-12 flex items-center justify-between border-t border-[#702044]/10 pt-6">
            {/* Left: Progress Pills */}
            <div className="flex items-center gap-2">
              {HERO_SLIDES.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrentSlide(idx)}
                  aria-label={`Go to slide ${idx + 1}`}
                  className={`h-2 rounded-full transition-all duration-500 ${
                    idx === currentSlide
                      ? 'w-10 bg-[#702044]'
                      : 'w-4 bg-[#702044]/25 hover:bg-[#702044]/45'
                  }`}
                />
              ))}
            </div>

            {/* Right: Circular Arrow buttons */}
            <div className="flex items-center gap-2.5">
              <button
                onClick={() =>
                  setCurrentSlide(prev => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)
                }
                aria-label="Previous slide"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#702044]/20 bg-white/70 text-[#702044] transition-all hover:bg-white active:scale-90"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={() => setCurrentSlide(prev => (prev + 1) % HERO_SLIDES.length)}
                aria-label="Next slide"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#702044]/20 bg-white/70 text-[#702044] transition-all hover:bg-white active:scale-90"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. CATEGORY ARCHES */}
      {productsError && (
        <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12 pt-8">
          <div className="rounded-2xl border border-[#E86A9B]/40 bg-[#FBE4EE]/60 px-5 py-3.5 text-xs font-body text-[#702044] flex flex-wrap items-center justify-between gap-3">
            <span>Unable to load live products: {productsError}</span>
            <button
              type="button"
              onClick={() => { void reloadProducts(); }}
              className="rounded-full bg-[#702044] px-4 py-1.5 text-[11px] font-semibold text-white"
            >
              Retry
            </button>
          </div>
        </div>
      )}
      {productsLoading && liveProducts.length === 0 && !productsError && (
        <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12 pt-8">
          <p className="text-center font-body text-xs text-[#702044]/60">Loading live beauty catalog…</p>
        </div>
      )}
      <section className="py-20 lg:py-28">
        <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12">
          {/* Centered Heading */}
          <div className="mx-auto max-w-2xl text-center">
            <span className="label-caps text-[#E86A9B]">Shop by category</span>
            <h2 className="mt-3 font-heading text-3xl sm:text-4xl lg:text-[42px] font-medium text-[#702044]">
              Every ritual, in its place
            </h2>
            <p className="mt-3 font-body text-base text-[#702044]/75">
              Seven edits, one standard: formulas we would use ourselves.
            </p>
          </div>

          {/* Five Arch Tiles (grid 2 / 3 / 5) */}
          <div className="mt-14 grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-5">
            {[
              {
                name: 'Skincare',
                blurb: 'Cleansers, serums, SPF',
                image: HERO_MEDIA.skincare,
                to: '/shop?category=Skincare',
              },
              {
                name: 'Makeup',
                blurb: 'Face, eyes, lips',
                image: HERO_MEDIA.makeup,
                to: '/shop?category=Makeup',
              },
              {
                name: 'Hair Care',
                blurb: 'Cleanse & style',
                image: HERO_MEDIA.hair,
                to: '/shop?category=Hair+Care',
              },
              {
                name: 'Bath, Body & Personal Care',
                blurb: 'Body, nails, fragrance',
                image: HERO_MEDIA.body,
                to: '/shop?category=Bath%2C+Body+%26+Personal+Care',
              },
              {
                name: 'Tools & Accessories',
                blurb: 'Brushes & grooming',
                image: HERO_MEDIA.tools,
                to: '/shop?category=Tools+%26+Accessories',
              },
            ].map(cat => (
              <Link
                key={cat.name}
                to={cat.to}
                className="group flex flex-col items-center text-center transition-all duration-300 hover:-translate-y-1.5"
              >
                {/* Arch tile container: rounded-t-[999px] rounded-b-[26px], 3:4 aspect */}
                <div className="relative aspect-[3/4] w-full overflow-hidden rounded-t-[999px] rounded-b-[26px] bg-[#FBE4EE] shadow-sm border border-[#702044]/10">
                  <img
                    src={cat.image}
                    alt={cat.name}
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                  />
                  {/* Bottom plum gradient overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#4E122D]/60 via-transparent to-transparent" />

                  {/* 40px cream circular icon button at bottom-left */}
                  <div className="absolute bottom-4 left-4 flex h-10 w-10 items-center justify-center rounded-full bg-[#FFF7FB] text-[#702044] shadow-md transition-transform duration-300 group-hover:scale-110">
                    {getCategoryIcon(cat.name)}
                  </div>
                </div>

                {/* Category Name & Blurb */}
                <h3 className="mt-4 font-heading text-lg font-medium text-[#702044] group-hover:text-[#E86A9B] transition-colors line-clamp-1">
                  {cat.name}
                </h3>
                <p className="mt-1 font-body text-xs text-[#702044]/60">
                  {cat.blurb}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 3. NEW ARRIVALS RAIL */}
      <section className="py-12 lg:py-16 bg-[#FDF0F6]/50 border-y border-[#702044]/8">
        <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12">
          {/* Header Row: Left-aligned heading & Right action link */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="label-caps text-[#E86A9B]">Just landed</span>
              <h2 className="mt-2 font-heading text-3xl sm:text-4xl font-medium text-[#702044]">
                New arrivals
              </h2>
              <p className="mt-2 font-body text-sm sm:text-base text-[#702044]/75">
                The freshest additions to the house — small batches, chosen slowly.
              </p>
            </div>

            <div className="flex items-center gap-4">
              <Link
                to="/shop?sort=newest"
                className="font-body text-sm font-semibold text-[#702044] hover:text-[#E86A9B] transition-colors inline-flex items-center gap-1"
              >
                View all →
              </Link>

              {/* Scroll controls */}
              <div className="hidden sm:flex items-center gap-2">
                <button
                  onClick={() => scrollRail('left')}
                  aria-label="Scroll left"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[#702044]/20 bg-white text-[#702044] hover:bg-[#FBE4EE] active:scale-90 transition-all"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  onClick={() => scrollRail('right')}
                  aria-label="Scroll right"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[#702044]/20 bg-white text-[#702044] hover:bg-[#FBE4EE] active:scale-90 transition-all"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Horizontal Rail of Product Cards */}
          <div
            ref={railRef}
            className="mt-10 flex gap-6 overflow-x-auto pb-4 no-scrollbar scroll-smooth"
          >
            {newArrivals.map(prod => (
              <div key={prod.id} className="w-[280px] sm:w-[310px] shrink-0">
                <ProductCard product={prod} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. TWO PROMO BANNERS */}
      <section className="py-16 lg:py-24">
        <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            {/* Banner 1: Light Banner */}
            <div className="group relative min-h-[300px] overflow-hidden rounded-[28px] bg-[#FBE4EE] p-8 sm:p-12 border border-[#702044]/10 shadow-sm flex flex-col justify-center">
              <div className="absolute inset-0 z-0 overflow-hidden">
                <img
                  src={HERO_MEDIA.promoGlow}
                  alt="Glow promotional banner"
                  className="h-full w-full object-cover transition-transform duration-1200 ease-out group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#FFF7FB]/95 via-[#FFF7FB]/80 to-transparent" />
              </div>

              <div className="relative z-10 max-w-[62%]">
                <span className="label-caps text-[#E86A9B]">Limited offer</span>
                <h3 className="mt-2 font-heading text-2xl sm:text-3xl font-medium text-[#702044] leading-tight">
                  10% off your first ritual
                </h3>
                <p className="mt-3 font-body text-sm sm:text-base text-[#702044]/80 leading-relaxed">
                  Use code <strong className="font-semibold text-[#702044]">WELCOME10</strong> at checkout — on any order, no minimum.
                </p>
                <Link
                  to="/shop"
                  className="group/btn mt-6 inline-flex items-center gap-2 rounded-full bg-[#702044] px-6 py-3 font-body text-xs font-semibold text-[#FFF7FB] shadow-md transition-all hover:bg-[#4E122D]"
                >
                  <span>Shop the welcome edit</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover/btn:translate-x-1" />
                </Link>
              </div>
            </div>

            {/* Banner 2: Dark Banner (Plum overlay) */}
            <div className="group relative min-h-[300px] overflow-hidden rounded-[28px] bg-[#4E122D] p-8 sm:p-12 border border-[#702044]/20 shadow-lift flex flex-col justify-center text-white">
              <div className="absolute inset-0 z-0 overflow-hidden">
                <img
                  src={HERO_MEDIA.promoGifting}
                  alt="Plum ribbon gifting edit"
                  className="h-full w-full object-cover transition-transform duration-1200 ease-out group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#4E122D]/95 via-[#4E122D]/80 to-[#4E122D]/40" />
              </div>

              <div className="relative z-10 max-w-[62%]">
                <span className="label-caps text-[#E86A9B]">Gifting, wrapped</span>
                <h3 className="mt-2 font-heading text-2xl sm:text-3xl font-medium text-[#FFF7FB] leading-tight">
                  The plum ribbon edit
                </h3>
                <p className="mt-3 font-body text-sm sm:text-base text-[#FFF7FB]/85 leading-relaxed">
                  Gift sets from ₱1,200, wrapped in plum and ready to give.
                </p>
                <Link
                  to="/shop"
                  className="group/btn mt-6 inline-flex items-center gap-2 rounded-full bg-[#FFF7FB] px-6 py-3 font-body text-xs font-semibold text-[#702044] shadow-md transition-all hover:bg-[#FBE4EE]"
                >
                  <span>Explore gift sets</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover/btn:translate-x-1 text-[#702044]" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. BEST SELLERS */}
      <section className="py-12 lg:py-16">
        <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12">
          {/* Heading */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="label-caps text-[#E86A9B]">Most loved</span>
              <h2 className="mt-2 font-heading text-3xl sm:text-4xl font-medium text-[#702044]">
                Best sellers
              </h2>
              <p className="mt-2 font-body text-sm sm:text-base text-[#702044]/75">
                The formulas our circle keeps coming back for.
              </p>
            </div>
            <Link
              to="/shop?sort=best"
              className="font-body text-sm font-semibold text-[#702044] hover:text-[#E86A9B] transition-colors inline-flex items-center gap-1"
            >
              Shop best sellers →
            </Link>
          </div>

          {/* 4 Product Cards Grid (2 -> 4) */}
          <div className="mt-10 grid grid-cols-2 gap-6 lg:grid-cols-4">
            {bestSellers.map(prod => (
              <ProductCard key={prod.id} product={prod} />
            ))}
          </div>
        </div>
      </section>

      {/* 6. SHOP BY CONCERN */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#FDF0F6] to-[#FFF7FB] py-20 lg:py-28">
        <Petals className="-top-24 -right-24 rotate-45" opacity={0.65} />

        <div className="relative z-10 mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12">
          {/* Centered Heading */}
          <div className="mx-auto max-w-2xl text-center">
            <span className="label-caps text-[#E86A9B]">Shop by concern</span>
            <h2 className="mt-3 font-heading text-3xl sm:text-4xl lg:text-[42px] font-medium text-[#702044]">
              Start with what your skin is asking for
            </h2>
            <p className="mt-3 font-body text-base text-[#702044]/75">
              Tell us the concern — we will point you to the formulas that answer it.
            </p>
          </div>

          {/* Five tiles (2 -> 3 -> 5) */}
          <div className="mt-14 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
            {CONCERN_TILES.map(tile => (
              <Link
                key={tile.name}
                to={`/shop?concern=${encodeURIComponent(tile.name)}`}
                className={`group flex flex-col justify-between rounded-[24px] bg-gradient-to-br ${tile.tint} p-6 border border-[#702044]/10 transition-all duration-300 hover:-translate-y-1 hover:shadow-soft min-h-[170px]`}
              >
                <div className="flex items-start justify-between">
                  <h3 className="font-heading text-xl font-medium text-[#702044]">
                    {tile.name}
                  </h3>
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/70 text-[#702044] transition-transform duration-300 group-hover:scale-110 group-hover:bg-white">
                    <ArrowUpRight className="h-4 w-4 text-[#702044]" />
                  </div>
                </div>

                <p className="mt-6 font-body text-xs text-[#702044]/75 leading-relaxed">
                  {tile.copy}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 7. WHY ALLURE */}
      <section className="py-16 lg:py-24">
        <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12">
          <div className="rounded-[32px] bg-white/75 p-8 sm:p-12 lg:p-16 border border-[#702044]/12 shadow-soft">
            <div className="text-center max-w-2xl mx-auto">
              <div className="flex items-center justify-center gap-2">
                <Sparkle />
                <span className="label-caps text-[#E86A9B]">Why Allure</span>
              </div>
              <h2 className="mt-3 font-heading text-3xl sm:text-4xl font-medium text-[#702044]">
                The quiet luxury of being looked after
              </h2>
            </div>

            {/* 4 Pillars */}
            <div className="mt-14 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {WHY_ALLURE.map((pillar, idx) => {
                const getPillarIcon = () => {
                  switch (idx) {
                    case 0:
                      return <ShieldCheck className="h-7 w-7 text-[#702044]" />;
                    case 1:
                      return <Lock className="h-7 w-7 text-[#702044]" />;
                    case 2:
                      return <Truck className="h-7 w-7 text-[#702044]" />;
                    case 3:
                      return <HeartHandshake className="h-7 w-7 text-[#702044]" />;
                    default:
                      return <ShieldCheck className="h-7 w-7 text-[#702044]" />;
                  }
                };

                return (
                  <div key={pillar.title} className="flex flex-col items-center text-center">
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#FBE4EE] shadow-sm mb-5 transition-transform hover:scale-105">
                      {getPillarIcon()}
                    </div>
                    <h3 className="font-heading text-[19px] font-semibold text-[#702044]">
                      {pillar.title}
                    </h3>
                    <p className="mt-2 font-body text-[14px] text-[#702044]/70 leading-relaxed max-w-[240px]">
                      {pillar.copy}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 8. TESTIMONIALS */}
      <section className="bg-[#FDF0F6] py-20 lg:py-28 border-y border-[#702044]/8">
        <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12">
          <div className="max-w-2xl">
            <span className="label-caps text-[#E86A9B]">Loved by our girls</span>
            <h2 className="mt-2 font-heading text-3xl sm:text-4xl lg:text-[42px] font-medium text-[#702044]">
              Words from the Allure circle
            </h2>
            <p className="mt-2 font-body text-base text-[#702044]/75">
              12,000+ orders wrapped, tracked and reviewed.
            </p>
          </div>

          {/* Two columns (1.5fr 1fr) */}
          <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-[1.5fr_1fr] items-stretch">
            {/* Left: Plum Quote Panel (auto-rotates every 7000ms) */}
            <div className="relative flex flex-col justify-between rounded-[28px] bg-[#702044] p-8 sm:p-12 text-[#FFF7FB] shadow-lift">
              <Quote className="h-10 w-10 text-[#E86A9B]/70 mb-4" />

              <blockquote className="animate-fade-up font-heading text-2xl sm:text-3xl font-normal leading-relaxed text-[#FFF7FB]/95">
                “{activeTestimonial.quote}”
              </blockquote>

              <div className="mt-8 pt-6 border-t border-[#FFF7FB]/15 flex items-center justify-between">
                <div>
                  <p className="font-heading text-lg font-semibold text-[#FFF7FB]">
                    {activeTestimonial.name}
                  </p>
                  <p className="font-body text-xs text-[#FFF7FB]/70">
                    {activeTestimonial.city}
                  </p>
                </div>

                <div className="flex items-center text-[#E86A9B]">
                  {[...Array(activeTestimonial.rating)].map((_, i) => (
                    <span key={i} className="text-lg">★</span>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Selectable 4 testimonial cards */}
            <div className="flex flex-col gap-3.5">
              {TESTIMONIALS.map((t, idx) => {
                const isActive = idx === activeTestimonialIdx;
                return (
                  <button
                    key={t.name}
                    onClick={() => setActiveTestimonialIdx(idx)}
                    className={`flex flex-col text-left p-5 rounded-[22px] transition-all border ${
                      isActive
                        ? 'bg-white shadow-soft border-[#702044]/30 -translate-x-1'
                        : 'bg-white/50 border-[#702044]/10 hover:bg-white/80'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-heading font-semibold text-sm text-[#702044]">
                        {t.name} · {t.city}
                      </span>
                      <span className="text-[#E86A9B] text-xs font-semibold">
                        {'★'.repeat(t.rating)}
                      </span>
                    </div>
                    <p className="mt-1 font-body text-xs text-[#702044]/75 line-clamp-1">
                      “{t.quote}”
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 9. INSTAGRAM STRIP */}
      <section className="py-20 lg:py-24">
        <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12">
          <div className="text-center max-w-xl mx-auto">
            <div className="flex items-center justify-center gap-1.5 text-[#E86A9B]">
              <InstagramIcon className="h-4 w-4" />
              <span className="label-caps">@allure.ph</span>
            </div>
            <h2 className="mt-2 font-heading text-3xl sm:text-4xl font-medium text-[#702044]">
              In the wild
            </h2>
            <p className="mt-2 font-body text-sm text-[#702044]/70">
              Tag #AllureGirl for a chance to be featured.
            </p>
          </div>

          {/* 6 Square Tiles (2 / 3 / 6) */}
          <div className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {INSTAGRAM_POSTS.map(post => (
              <a
                key={post.id}
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                className="group relative aspect-square overflow-hidden rounded-[20px] bg-[#FBE4EE] shadow-xs"
              >
                <img
                  src={post.image}
                  alt="Customer ritual photo"
                  className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                />
                <div className="absolute inset-0 flex items-center justify-center bg-[#4E122D]/45 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                  <span className="font-body text-sm font-semibold text-white flex items-center gap-1">
                    <Heart className="h-4 w-4 fill-white" /> {post.likes}
                  </span>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* 10. NEWSLETTER */}
      <section className="py-12 lg:py-16">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
          <div className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-[#FDEAF2] to-[#EFD3E4] p-8 sm:p-14 lg:p-16 text-center border border-[#702044]/12 shadow-soft">
            <Petals className="-bottom-20 -left-20 rotate-12" opacity={0.6} />
            <Petals className="-top-24 -right-20 -rotate-45" opacity={0.55} />

            <div className="relative z-10 max-w-xl mx-auto">
              <Sparkle twinkle={true} size={24} />
              <h2 className="mt-3 font-heading text-3xl sm:text-4xl font-medium text-[#702044]">
                Join the Allure list
              </h2>
              <p className="mt-3 font-body text-sm sm:text-base text-[#702044]/80 leading-relaxed">
                Early access to launches, restocks and rituals — plus{' '}
                <strong className="font-semibold text-[#702044]">10% off</strong> your first
                order with code <span className="font-semibold text-[#702044]">WELCOME10</span>.
              </p>

              {newsletterSubscribed ? (
                <div className="mt-8 inline-flex items-center gap-3 rounded-full bg-[#A7B897]/30 border border-[#A7B897] px-6 py-3 font-body text-sm font-semibold text-[#3b4c2d]">
                  <Check className="h-4 w-4 text-[#3b4c2d]" />
                  You're on the list. Check your inbox for WELCOME10.
                </div>
              ) : (
                <form
                  onSubmit={handleNewsletterSubmit}
                  className="mt-8 flex flex-col sm:flex-row items-center gap-3 max-w-md mx-auto"
                >
                  <div className="relative w-full">
                    <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#702044]/45" />
                    <input
                      type="email"
                      required
                      value={newsletterEmail}
                      onChange={e => setNewsletterEmail(e.target.value)}
                      placeholder="your.email@example.com"
                      className="h-12 w-full rounded-full border border-[#702044]/20 bg-white/90 pl-11 pr-4 font-body text-sm text-[#702044] placeholder:text-[#702044]/40 focus:border-[#702044] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full sm:w-auto shrink-0 rounded-full bg-[#702044] px-8 py-3.5 font-body text-sm font-semibold text-[#FFF7FB] shadow-md transition-all hover:bg-[#4E122D] active:scale-[0.98]"
                  >
                    Subscribe
                  </button>
                </form>
              )}

              <p className="mt-4 font-body text-xs text-[#702044]/55">
                No noise, only lovely things. Unsubscribe anytime.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 11. BRAND WORLDS */}
      <section className="py-20 lg:py-28 bg-[#FDF0F6]/40 border-t border-[#702044]/8">
        <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12">
          <div className="max-w-2xl">
            <span className="label-caps text-[#E86A9B]">Explore our worlds</span>
            <h2 className="mt-2 font-heading text-3xl sm:text-4xl lg:text-[42px] font-medium text-[#702044]">
              Three houses, one hand
            </h2>
            <p className="mt-2 font-body text-base text-[#702044]/75">
              A small family of brands made for the girls who notice the details.
            </p>
          </div>

          {/* Three 380px-tall cards */}
          <div className="mt-14 grid grid-cols-1 gap-8 md:grid-cols-3">
            {BRAND_WORLDS.map(world => (
              <Link
                key={world.name}
                to={world.isCurrent ? '/shop' : '/help'}
                className={`group relative h-[380px] overflow-hidden rounded-[28px] border shadow-sm transition-all duration-500 hover:-translate-y-2 hover:shadow-lift flex flex-col justify-end p-8 ${
                  world.isCurrent
                    ? 'border-[#702044]/30 shadow-soft ring-1 ring-[#702044]/20'
                    : 'border-[#702044]/15'
                }`}
              >
                {/* Image */}
                <div className="absolute inset-0 z-0">
                  <img
                    src={world.image}
                    alt={world.name}
                    className="h-full w-full object-cover transition-transform duration-1000 ease-out group-hover:scale-105"
                  />
                  {/* Bottom gradient */}
                  <div
                    className={`absolute inset-0 bg-gradient-to-t ${world.tone} via-transparent to-transparent`}
                  />
                </div>

                {/* Content */}
                <div className="relative z-10">
                  {/* Status chip */}
                  <span
                    className={`inline-block rounded-full px-3 py-1 font-body text-[10px] font-semibold uppercase tracking-wider mb-3 ${
                      world.isCurrent
                        ? 'bg-[#FFF7FB] text-[#702044]'
                        : 'bg-[#702044]/60 text-white backdrop-blur-sm'
                    }`}
                  >
                    {world.status}
                  </span>

                  <h3
                    className={`font-heading text-3xl font-medium ${
                      world.isCurrent ? 'text-white' : 'text-[#702044]'
                    }`}
                  >
                    {world.name}
                  </h3>
                  <p
                    className={`mt-1 font-body text-sm ${
                      world.isCurrent ? 'text-white/85' : 'text-[#702044]/75'
                    }`}
                  >
                    {world.copy}
                  </p>

                  <div className="mt-4 flex items-center gap-1.5 font-body text-xs font-semibold">
                    <span
                      className={`group-hover:underline ${
                        world.isCurrent ? 'text-white' : 'text-[#702044]'
                      }`}
                    >
                      {world.isCurrent ? 'You are here' : 'Discover →'}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
