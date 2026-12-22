'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { ProductCard } from '@/components/ProductCard';
import { SmartImage } from '@/components/SmartImage';
import { BrandLogo } from '@/components/BrandLogo';
import { getProducts } from '@/lib/data';
import { subscribeToTable } from '@/lib/supabase';
import { Product } from '@/lib/types';

const CATEGORY_TILES = [
  {
    slug: 'clothing',
    name: 'CLOTHING',
    blurb: 'DRESSES, BLOUSES & KNITS',
    image: '/assets/3e16ff8dea6796e9d9ce5ba607a11905_generated_3baffef2.png'
  },
  {
    slug: 'bottoms',
    name: 'BOTTOMS',
    blurb: 'TROUSERS & SKIRTS',
    image: '/assets/40a8f37430e0728447665ecb6b0ad68c_generated_2c85c5f8.png'
  },
  {
    slug: 'bags',
    name: 'BAGS',
    blurb: 'WOVEN & LEATHER',
    image: '/assets/3e6cee687d9043dff2be2d7086732280_generated_f8ebef04.png'
  },
  {
    slug: 'footwear',
    name: 'FOOTWEAR',
    blurb: 'MULES & FLATS',
    image: '/assets/cfc07a832d1b86435151b9bab8732521_generated_a888c13c.png'
  },
  {
    slug: 'jewelry',
    name: 'JEWELRY',
    blurb: 'PEARLS & FINE CHAINS',
    image: '/assets/1dbf0e06b277843b453b9baf97ccf406_generated_46f21508.png'
  }
];

export default function HomePage() {
  const [newInProducts, setNewInProducts] = useState<Product[]>([]);
  const [bestSellers, setBestSellers] = useState<Product[]>([]);

  useEffect(() => {
    async function loadData() {
      // 4 cards for "New in"
      const resNew = await getProducts({ sort: 'new', limit: 4 });
      setNewInProducts(resNew.items);

      // 4 cards for "Best sellers"
      const resBest = await getProducts({ sort: 'best', limit: 4 });
      setBestSellers(resBest.items);
    }
    loadData();
    const unsub = subscribeToTable('products', loadData);
    return () => unsub();
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-alabaster">
      <Header />

      <main className="flex-1 flex flex-col">
        {/* 1) HERO SECTION */}
        <section className="relative w-full h-[78vh] min-h-[440px] md:h-[86vh] overflow-hidden bg-espresso">
          <SmartImage
            src="/assets/542545e388a61caaa21b0a6d883ad441_generated_831ae0f2.png"
            alt="Woman in terracotta linen dress in a sunlit courtyard"
            priority={true}
            sizes="100vw"
            quality={80}
            className="object-cover"
          />

          {/* Overlay gradient from espresso/75 at bottom via espresso/10 to espresso/25 at top */}
          <div className="absolute inset-0 bg-gradient-to-t from-espresso/75 via-espresso/10 to-espresso/25 pointer-events-none" />

          {/* Content anchored bottom */}
          <div className="absolute inset-0 px-5 pb-8 md:px-8 md:pb-12 flex flex-col md:flex-row justify-end md:justify-between items-start md:items-end gap-6 z-10">
            {/* Left H1 & Subline */}
            <div className="max-w-2xl animate-fade-up">
              <h1 className="display text-[15vw] md:text-[6.5vw] text-alabaster leading-[0.9] mb-4">
                Softly structured,<br />worn everywhere.
              </h1>
              <p className="text-[13px] text-alabaster/75 leading-relaxed max-w-xl">
                Washed linen, vegetable-tanned leather and baroque pearls — pieces made in small batches for the long, unhurried day.
              </p>
            </div>

            {/* Right CTAs */}
            <div className="flex items-center gap-3 shrink-0">
              <Link
                href="/shop"
                className="h-12 bg-alabaster text-espresso px-6 text-[10px] md:text-[11px] uppercase tracking-[0.24em] font-medium flex items-center gap-2 hover:bg-terracotta hover:text-alabaster transition-colors"
              >
                <span>SHOP THE COLLECTION</span>
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.4} />
              </Link>

              <Link
                href="/about"
                className="h-12 border border-alabaster/50 text-alabaster px-6 text-[10px] md:text-[11px] uppercase tracking-[0.24em] font-medium flex items-center hover:border-alabaster hover:bg-alabaster/10 transition-colors"
              >
                OUR STORY
              </Link>
            </div>
          </div>
        </section>

        {/* 2) DROP TICKER STRIP (Directly under hero, no gap) */}
        <div className="bg-[#E6B8BE]/40 border-y border-espresso/15 py-3 overflow-hidden select-none hover-pause">
          <div className="flex w-[200%] animate-marquee">
            {/* Run 1 */}
            <div className="w-1/2 flex items-center justify-around text-[11px] uppercase tracking-[0.2em] text-espresso whitespace-nowrap">
              <span>The City Edit — drop 04, live now</span>
              <span className="text-terracotta mx-2">&middot;</span>
              <span>Complimentary shipping over ₱2,500</span>
              <span className="text-terracotta mx-2">&middot;</span>
              <span>14-day returns</span>
              <span className="text-terracotta mx-2">&middot;</span>
              <span>Made in small batches, Manila</span>
              <span className="text-terracotta mx-2">&middot;</span>
              <Link href="/shop" className="text-terracotta font-medium hover:underline inline-flex items-center gap-1">
                Shop the drop &rarr;
              </Link>
            </div>
            {/* Run 2 */}
            <div className="w-1/2 flex items-center justify-around text-[11px] uppercase tracking-[0.2em] text-espresso whitespace-nowrap">
              <span>The City Edit — drop 04, live now</span>
              <span className="text-terracotta mx-2">&middot;</span>
              <span>Complimentary shipping over ₱2,500</span>
              <span className="text-terracotta mx-2">&middot;</span>
              <span>14-day returns</span>
              <span className="text-terracotta mx-2">&middot;</span>
              <span>Made in small batches, Manila</span>
              <span className="text-terracotta mx-2">&middot;</span>
              <Link href="/shop" className="text-terracotta font-medium hover:underline inline-flex items-center gap-1">
                Shop the drop &rarr;
              </Link>
            </div>
          </div>
        </div>

        {/* 3) SHOP BY CATEGORY */}
        <section className="border-b border-espresso/15">
          {/* Header Bar */}
          <div className="px-5 md:px-8 py-4 border-b border-espresso/15 flex items-center justify-between">
            <span className="label-sm text-espresso font-medium">Shop by category</span>
            <Link
              href="/shop"
              className="label-xs text-espresso/60 hover:text-terracotta transition-colors"
            >
              View all
            </Link>
          </div>

          {/* Grid 2 cols mobile (first tile spans 2 cols) / 5 desktop */}
          <div className="grid grid-cols-2 md:grid-cols-5 bg-espresso/15 gap-px">
            {CATEGORY_TILES.map((tile, idx) => (
              <Link
                key={tile.slug}
                href={`/shop?category=${tile.slug}`}
                className={`group relative overflow-hidden bg-muted ${
                  idx === 0 ? 'col-span-2 md:col-span-1' : ''
                } aspect-[4/5] md:aspect-[3/4.6]`}
              >
                <SmartImage
                  src={tile.image}
                  alt={tile.name}
                  sizes="(max-width: 768px) 50vw, 20vw"
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                />

                {/* Bottom Gradient Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-espresso/70 via-transparent to-transparent pointer-events-none" />

                {/* Bottom Left Category Info */}
                <div className="absolute bottom-4 left-4 right-16 z-10">
                  <h3 className="text-[15px] font-medium uppercase tracking-[0.14em] text-alabaster leading-tight">
                    {tile.name}
                  </h3>
                  <p className="text-[10px] uppercase tracking-[0.2em] text-alabaster/60 mt-0.5">
                    {tile.blurb}
                  </p>
                </div>

                {/* Bottom Right SHOP label */}
                <span className="absolute bottom-4 right-4 text-[10px] uppercase tracking-[0.2em] text-transparent group-hover:text-alabaster transition-colors duration-200 z-10 font-medium">
                  SHOP
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* 4) PRODUCT RAIL: NEW IN */}
        <section className="border-b border-espresso/15">
          {/* Header bar */}
          <div className="px-5 md:px-8 py-8 md:py-10 border-b border-espresso/15 flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
            <div>
              <span className="label-xs text-terracotta block mb-1">Just arrived</span>
              <h2 className="display text-3xl md:text-4xl text-espresso mb-2">New in</h2>
              <p className="text-[12px] text-espresso/60 max-w-lg leading-relaxed">
                The freshest cuts from the atelier — released in a single run, never restocked in the same colour.
              </p>
            </div>

            <Link
              href="/shop?sort=new"
              className="inline-flex items-center gap-1 border-b border-espresso/30 pb-0.5 text-[11px] uppercase tracking-[0.2em] text-espresso hover:border-terracotta hover:text-terracotta transition-colors"
            >
              Shop new in &rarr;
            </Link>
          </div>

          {/* 4 Product Cards Grid (reserved skeleton cards while loading) */}
          <div className="grid grid-cols-2 md:grid-cols-4 bg-espresso/15 gap-px">
            {newInProducts.length === 0
              ? Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="bg-alabaster flex flex-col">
                    <div className="aspect-[3/4] w-full bg-espresso/[0.06] animate-pulse" />
                    <div className="px-3 pt-3 pb-4 space-y-2">
                      <div className="h-3.5 bg-espresso/[0.07] w-3/4" />
                      <div className="h-3 bg-espresso/[0.07] w-1/3" />
                    </div>
                  </div>
                ))
              : newInProducts.map((product, idx) => (
                  <ProductCard key={product.id} product={product} priority={idx < 2} />
                ))}
          </div>
        </section>

        {/* 5) EDITORIAL SPLIT: THE ATELIER */}
        <section className="grid grid-cols-1 md:grid-cols-2 border-b border-espresso/15 bg-espresso">
          {/* Left: Story Image */}
          <div className="relative min-h-[320px] md:min-h-[520px] bg-espresso/40 overflow-hidden">
            <SmartImage
              src="/assets/0c6e3b7423dce7dbd9e2e4168db6fca9_generated_5aa5cf7d.png"
              alt="Hands folding terracotta linen garment on a warm wooden table"
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover"
            />
          </div>

          {/* Right: Espresso Panel */}
          <div className="px-5 py-12 md:px-12 md:py-16 text-alabaster flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2.5 mb-3">
                <BrandLogo variant="submark" theme="terracotta" className="h-6 w-auto" />
                <span className="label-xs text-terracotta">The atelier</span>
              </div>
              <h2 className="display text-4xl md:text-5xl leading-[1.02] mb-6">
                Cut in small batches.<br />Worn for years.
              </h2>
              <p className="text-[13px] text-alabaster/70 leading-relaxed mb-10 max-w-lg">
                Every fitte piece begins as a sketch in the Manila studio, then moves through a handful of family-run workshops we visit ourselves. No season runs, no overproduction — only what we can make well.
              </p>
            </div>

            <div>
              {/* 3-Column Stat Row with Hairline Top */}
              <div className="grid grid-cols-3 border-t border-alabaster/15 pt-6 pb-8 gap-4">
                <div>
                  <span className="text-[10px] tracking-[0.2em] uppercase text-alabaster/45 block mb-1">
                    PIECES PER DROP
                  </span>
                  <span className="display text-2xl md:text-3xl text-alabaster">11</span>
                </div>
                <div>
                  <span className="text-[10px] tracking-[0.2em] uppercase text-alabaster/45 block mb-1">
                    PARTNER ATELIERS
                  </span>
                  <span className="display text-2xl md:text-3xl text-alabaster">4</span>
                </div>
                <div>
                  <span className="text-[10px] tracking-[0.2em] uppercase text-alabaster/45 block mb-1">
                    WEEKS TO MAKE
                  </span>
                  <span className="display text-2xl md:text-3xl text-alabaster">6</span>
                </div>
              </div>

              <Link
                href="/about"
                className="inline-flex items-center gap-1 border-b border-alabaster/30 pb-0.5 text-[11px] uppercase tracking-[0.2em] text-alabaster hover:border-terracotta hover:text-terracotta transition-colors"
              >
                Read our story &rarr;
              </Link>
            </div>
          </div>
        </section>

        {/* 6) PRODUCT RAIL: BEST SELLERS */}
        <section className="border-b border-espresso/15">
          {/* Header bar */}
          <div className="px-5 md:px-8 py-8 md:py-10 border-b border-espresso/15 flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
            <div>
              <span className="label-xs text-terracotta block mb-1">Most loved</span>
              <h2 className="display text-3xl md:text-4xl text-espresso mb-2">Best sellers</h2>
              <p className="text-[12px] text-espresso/60 max-w-lg leading-relaxed">
                The pieces our community keeps coming back to, in every colourway.
              </p>
            </div>

            <Link
              href="/shop?sort=best"
              className="inline-flex items-center gap-1 border-b border-espresso/30 pb-0.5 text-[11px] uppercase tracking-[0.2em] text-espresso hover:border-terracotta hover:text-terracotta transition-colors"
            >
              Shop best sellers &rarr;
            </Link>
          </div>

          {/* 4 Product Cards Grid (reserved skeleton cards while loading) */}
          <div className="grid grid-cols-2 md:grid-cols-4 bg-espresso/15 gap-px">
            {bestSellers.length === 0
              ? Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="bg-alabaster flex flex-col">
                    <div className="aspect-[3/4] w-full bg-espresso/[0.06] animate-pulse" />
                    <div className="px-3 pt-3 pb-4 space-y-2">
                      <div className="h-3.5 bg-espresso/[0.07] w-3/4" />
                      <div className="h-3 bg-espresso/[0.07] w-1/3" />
                    </div>
                  </div>
                ))
              : bestSellers.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
          </div>
        </section>

        {/* 7) SISTER BRANDS */}
        <section className="bg-[#E6B8BE]/35 border-b border-espresso/15">
          {/* Header Row */}
          <div className="px-5 md:px-8 py-10 md:py-14 border-b border-espresso/15 flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
            <div>
              <span className="label-xs text-espresso/50 block mb-1">The house of</span>
              <h2 className="display text-4xl md:text-5xl text-espresso">She&apos;s That Girl Co.</h2>
            </div>
            <p className="text-[12px] text-espresso/60 max-w-md leading-relaxed">
              Three houses, one point of view — made for the woman who journals in the morning, layers her skincare, and dresses for the city by afternoon.
            </p>
          </div>

          {/* Three Columns gap-px */}
          <div className="grid grid-cols-1 md:grid-cols-3 bg-espresso/15 gap-px">
            {/* Brand 1 */}
            <div className="bg-alabaster/70 hover:bg-alabaster transition-colors p-6 md:p-8 flex flex-col justify-between min-h-[220px]">
              <div>
                <span className="label-xs text-espresso/40 block mb-3">01</span>
                <h3 className="display text-3xl md:text-4xl text-espresso mb-1">Poise on Paper</h3>
                <span className="text-[11px] uppercase tracking-[0.2em] text-terracotta block mb-3 font-medium">
                  Journaling essentials
                </span>
              </div>
              <p className="text-[12px] text-espresso/60 leading-relaxed">
                Paper goods for a slower, more deliberate day.
              </p>
            </div>

            {/* Brand 2 */}
            <div className="bg-alabaster/70 hover:bg-alabaster transition-colors p-6 md:p-8 flex flex-col justify-between min-h-[220px]">
              <div>
                <span className="label-xs text-espresso/40 block mb-3">02</span>
                <h3 className="display text-3xl md:text-4xl text-espresso mb-1">Allure</h3>
                <span className="text-[11px] uppercase tracking-[0.2em] text-terracotta block mb-3 font-medium">
                  Skincare &amp; beauty
                </span>
              </div>
              <p className="text-[12px] text-espresso/60 leading-relaxed">
                Quiet formulas for skin that speaks for itself.
              </p>
            </div>

            {/* Brand 3 */}
            <div className="bg-alabaster/70 hover:bg-alabaster transition-colors p-6 md:p-8 flex flex-col justify-between min-h-[220px]">
              <div>
                <span className="label-xs text-espresso/40 block mb-3">03</span>
                <div className="flex items-center gap-2 mb-2">
                  <BrandLogo variant="submark" theme="terracotta" className="h-6 w-auto" />
                  <BrandLogo variant="alternative" theme="dark" className="h-6 w-auto" />
                </div>
                <span className="text-[11px] uppercase tracking-[0.2em] text-terracotta block mb-3 font-medium">
                  Boutique essentials
                </span>
              </div>
              <p className="text-[12px] text-espresso/60 leading-relaxed">
                Softly structured pieces, made in small batches.
              </p>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
