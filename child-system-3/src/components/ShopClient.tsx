'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { ChevronDown, PanelLeftClose, PanelLeftOpen, SlidersHorizontal, X } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { ProductCard } from '@/components/ProductCard';
import { getProductImagesBatch, getProducts } from '@/lib/data';
import { subscribeToTable } from '@/lib/supabase';
import { Product, ProductCategory } from '@/lib/types';

const CATEGORY_TABS = [
  { id: 'all', label: 'All', blurb: 'Every piece in the house, from the softest linen slip to the last pair of pearl hoops.' },
  { id: 'new', label: 'New In', blurb: 'The freshest cuts from the atelier — released in a single run, never restocked in the same colour.' },
  { id: 'clothing', label: 'Clothing', blurb: 'Dresses, blouses & knits cut from natural fibres in limited runs.' },
  { id: 'bottoms', label: 'Bottoms', blurb: 'Fluid wide-leg trousers and tailored knife-pleated mini skirts.' },
  { id: 'bags', label: 'Bags', blurb: 'Hand-woven raffia and vegetable-tanned leather essentials.' },
  { id: 'footwear', label: 'Footwear', blurb: 'Pointed kid-suede mules and glove-leather ballet flats.' },
  { id: 'jewelry', label: 'Jewelry', blurb: '14k gold-filled hoops with baroque pearls and fine layered chains.' },
  { id: 'makeup', label: 'Makeup', blurb: 'Quiet-luxury tint & complexion essentials in curated shades.' },
];

const MAX_PRICE_OPTIONS = [
  { label: 'Any price', value: 0 },
  { label: 'Under ₱2,500', value: 2500 },
  { label: 'Under ₱4,000', value: 4000 },
  { label: 'Under ₱5,500', value: 5500 },
];

export function ShopClient() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const categoryParam = (searchParams.get('category') || '').toLowerCase();
  const collectionParam = (searchParams.get('collection') || '').toLowerCase();
  const sortParam = searchParams.get('sort') || 'new';
  const queryParam = searchParams.get('q') || '';
  const isNewInView =
    collectionParam === 'new' ||
    (!categoryParam && sortParam === 'new' && searchParams.has('sort'));
  const activeTabId = categoryParam || (collectionParam === 'new' ? 'new' : 'all');

  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter sidebar state (single page scrollbar — NO inner scroll area)
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState({
    category: true,
    price: true,
    availability: true,
  });
  const [maxPrice, setMaxPrice] = useState<number>(0);
  const [availability, setAvailability] = useState<'all' | 'in_stock' | 'new'>('all');

  useEffect(() => {
    let active = true;
    async function fetchCatalog() {
      setLoading(true);
      const res = await getProducts({
        category:
          categoryParam && categoryParam !== 'all'
            ? (categoryParam as ProductCategory)
            : undefined,
        sort: sortParam,
        query: queryParam || undefined,
        limit: 300,
        cursor: 0,
      });
      const items = isNewInView
        ? res.items.filter((p) => p.is_new)
        : res.items;
      if (!active) return;
      setAllProducts(items);
      setLoading(false);

      // Progressively hydrate images beyond the first 16 in background without delaying first paint
      const remainingIds = items.filter((p) => !p.images?.length && p.id).map((p) => p.id);
      for (let i = 0; i < remainingIds.length; i += 10) {
        if (!active) break;
        const batch = remainingIds.slice(i, i + 10);
        getProductImagesBatch(batch)
          .then((imgMap) => {
            if (!active || Object.keys(imgMap).length === 0) return;
            setAllProducts((prev) =>
              prev.map((p) => (imgMap[p.id] ? { ...p, images: imgMap[p.id] } : p))
            );
          })
          .catch(() => {});
      }
    }
    fetchCatalog();
    const unsub = subscribeToTable('products', fetchCatalog);
    return () => {
      active = false;
      unsub();
    };
  }, [categoryParam, collectionParam, sortParam, queryParam, isNewInView]);

  const products = useMemo(() => {
    return allProducts.filter((p) => {
      if (maxPrice > 0 && p.price > maxPrice) return false;
      if (availability === 'in_stock' && p.stock <= 0) return false;
      if (availability === 'new' && !p.is_new) return false;
      return true;
    });
  }, [allProducts, maxPrice, availability]);

  const handleCategoryChange = (catId: string) => {
    const params = new URLSearchParams();
    if (catId === 'new') {
      params.set('collection', 'new');
    } else if (catId !== 'all') {
      params.set('category', catId);
    }
    if (sortParam && sortParam !== 'new' && catId !== 'new') {
      params.set('sort', sortParam);
    }
    const qs = params.toString();
    router.push(qs ? `/shop?${qs}` : '/shop');
  };

  const handleSortChange = (newSort: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('sort', newSort);
    router.push(`/shop?${params.toString()}`);
  };

  const clearAllFilters = () => {
    setMaxPrice(0);
    setAvailability('all');
    router.push('/shop');
  };

  const toggleGroup = (key: 'category' | 'price' | 'availability') => {
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const activeFilterCount =
    (activeTabId !== 'all' ? 1 : 0) +
    (maxPrice > 0 ? 1 : 0) +
    (availability !== 'all' ? 1 : 0);

  const currentTab =
    CATEGORY_TABS.find((t) => t.id === (categoryParam || (isNewInView ? 'new' : 'all'))) ||
    CATEGORY_TABS[0];

  const headingTitle = queryParam
    ? `Results for "${queryParam}"`
    : currentTab.id === 'all'
    ? 'Shop all'
    : currentTab.label;

  const renderFilterGroups = () => (
    <div className="divide-y divide-espresso/12">
      {/* Category Group */}
      <div className="py-3.5 first:pt-0">
        <button
          type="button"
          onClick={() => toggleGroup('category')}
          aria-expanded={openGroups.category}
          className="w-full flex items-center justify-between text-[10px] uppercase tracking-[0.22em] text-espresso font-medium py-1"
        >
          <span>Category</span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-espresso/50 transition-transform duration-200 ${
              openGroups.category ? 'rotate-180' : ''
            }`}
          />
        </button>
        {openGroups.category && (
          <div className="mt-2.5 flex flex-col gap-1">
            {CATEGORY_TABS.map((tab) => {
              const active = tab.id === activeTabId;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleCategoryChange(tab.id)}
                  className={`text-left px-2.5 py-1.5 text-[12px] transition-colors flex items-center justify-between ${
                    active
                      ? 'bg-espresso text-alabaster font-medium'
                      : 'text-espresso/75 hover:text-terracotta hover:bg-espresso/[0.03]'
                  }`}
                >
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Max Price Group */}
      <div className="py-3.5">
        <button
          type="button"
          onClick={() => toggleGroup('price')}
          aria-expanded={openGroups.price}
          className="w-full flex items-center justify-between text-[10px] uppercase tracking-[0.22em] text-espresso font-medium py-1"
        >
          <span>Max Price</span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-espresso/50 transition-transform duration-200 ${
              openGroups.price ? 'rotate-180' : ''
            }`}
          />
        </button>
        {openGroups.price && (
          <div className="mt-2.5 space-y-2.5">
            <div className="flex flex-col gap-1">
              {MAX_PRICE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setMaxPrice(opt.value)}
                  className={`text-left px-2.5 py-1.5 text-[12px] transition-colors ${
                    maxPrice === opt.value
                      ? 'bg-terracotta/15 text-terracotta font-medium border-l-2 border-terracotta'
                      : 'text-espresso/75 hover:text-terracotta'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <div className="pt-1">
              <div className="flex justify-between text-[10.5px] text-espresso/60 mb-1">
                <span>Custom max</span>
                <span className="font-medium text-espresso tabular-nums">
                  {maxPrice === 0 ? 'Any' : `₱${maxPrice.toLocaleString('en-PH')}`}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={8000}
                step={500}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                aria-label="Max Price slider"
                className="w-full accent-terracotta cursor-pointer"
              />
            </div>
          </div>
        )}
      </div>

      {/* Availability Group */}
      <div className="py-3.5">
        <button
          type="button"
          onClick={() => toggleGroup('availability')}
          aria-expanded={openGroups.availability}
          className="w-full flex items-center justify-between text-[10px] uppercase tracking-[0.22em] text-espresso font-medium py-1"
        >
          <span>Availability</span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-espresso/50 transition-transform duration-200 ${
              openGroups.availability ? 'rotate-180' : ''
            }`}
          />
        </button>
        {openGroups.availability && (
          <div className="mt-2.5 flex flex-col gap-1.5 text-[12px]">
            {[
              { id: 'all', label: 'All pieces' },
              { id: 'in_stock', label: 'In stock only' },
              { id: 'new', label: 'New arrivals' },
            ].map((opt) => (
              <label key={opt.id} className="flex items-center gap-2 cursor-pointer text-espresso/80 hover:text-espresso">
                <input
                  type="radio"
                  name="availability"
                  checked={availability === opt.id}
                  onChange={() => setAvailability(opt.id as 'all' | 'in_stock' | 'new')}
                  className="accent-espresso"
                />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>
        )}
      </div>

      {activeFilterCount > 0 && (
        <div className="pt-3.5">
          <button
            type="button"
            onClick={clearAllFilters}
            className="w-full h-9 border border-espresso/25 text-[10px] uppercase tracking-[0.2em] text-espresso hover:bg-espresso hover:text-alabaster transition-colors"
          >
            Clear all filters ({activeFilterCount})
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-alabaster">
      <Header />

      {/* Note: NO overflow-hidden/overflow-x-hidden on main or wrappers so CSS sticky works */}
      <main className="flex-1">
        {/* Compact Page Header Bar */}
        <section className="border-b border-espresso/15 px-5 py-5 md:px-8 md:py-6 bg-alabaster motion-safe:animate-fade-up">
          <div className="max-w-4xl">
            <span className="label-xs text-terracotta block mb-1">
              {loading ? 'The collection' : `${products.length} pieces`}
            </span>
            <h1 className="display text-3xl md:text-5xl text-espresso mb-1.5">
              {headingTitle}
            </h1>
            <p className="text-[13px] text-espresso/60 leading-relaxed max-w-xl">
              {currentTab.blurb}
            </p>
          </div>
        </section>

        {/* Compact Top Controls Bar (sticky right below 68px header) */}
        <div className="sticky top-[68px] z-30 bg-alabaster/95 backdrop-blur border-b border-espresso/15 px-5 md:px-8 py-2.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {/* Desktop Hide / Show Filters toggle */}
            <button
              type="button"
              onClick={() => setSidebarOpen((s) => !s)}
              className="hidden md:inline-flex items-center gap-2 text-[10.5px] uppercase tracking-[0.2em] font-medium text-espresso border border-espresso/25 px-3 py-1.5 hover:border-terracotta hover:text-terracotta transition-colors"
            >
              {sidebarOpen ? (
                <>
                  <PanelLeftClose className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>Hide filters</span>
                </>
              ) : (
                <>
                  <PanelLeftOpen className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>Show filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
                </>
              )}
            </button>

            {/* Mobile Filters toggle */}
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((s) => !s)}
              aria-expanded={mobileFiltersOpen}
              className="md:hidden inline-flex items-center gap-2 text-[10.5px] uppercase tracking-[0.2em] font-medium text-espresso border border-espresso/25 px-3 py-1.5 hover:border-terracotta transition-colors"
            >
              {mobileFiltersOpen ? (
                <>
                  <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>Hide filters</span>
                </>
              ) : (
                <>
                  <SlidersHorizontal className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
                </>
              )}
            </button>

            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-[10px] uppercase tracking-[0.18em] text-terracotta hover:underline"
              >
                Reset
              </button>
            )}
          </div>

          {/* Sort Dropdown */}
          <div className="flex items-center gap-2 ml-auto">
            <SlidersHorizontal className="w-3.5 h-3.5 text-espresso/50 hidden sm:block" strokeWidth={1.4} />
            <select
              value={sortParam}
              onChange={(e) => handleSortChange(e.target.value)}
              aria-label="Sort products"
              className="bg-transparent text-[11px] uppercase tracking-[0.2em] font-medium text-espresso/80 border-none focus:outline-none cursor-pointer py-1"
            >
              <option value="new">Just arrived</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="best">Best Sellers</option>
            </select>
          </div>
        </div>

        {/* Mobile Expandable Filter Panel (ordinary page scroll — NO inner scrollbar) */}
        {mobileFiltersOpen && (
          <div className="md:hidden border-b border-espresso/15 px-5 py-4 bg-[#F5F1EA]">
            {renderFilterGroups()}
          </div>
        )}

        {/* Main Content Grid: Sticky Sidebar + Results (Single vertical scrollbar) */}
        <div
          className={`grid grid-cols-1 border-b border-espresso/15 ${
            sidebarOpen ? 'md:grid-cols-[240px_1fr]' : 'md:grid-cols-1'
          }`}
        >
          {/* Desktop Sticky Sidebar (no overflow / no fixed height -> single page scrollbar) */}
          {sidebarOpen && (
            <aside
              aria-label="Shop filters"
              className="hidden md:block border-r border-espresso/15 bg-alabaster px-6 py-5 sticky top-[116px] self-start"
            >
              {renderFilterGroups()}
            </aside>
          )}

          {/* Product Results Area */}
          <div className="min-w-0">
            {loading ? (
              <div
                className={`grid grid-cols-2 bg-espresso/15 gap-px ${
                  sidebarOpen ? 'md:grid-cols-3 lg:grid-cols-4' : 'md:grid-cols-4'
                }`}
              >
                {Array.from({ length: 8 }).map((_, i) => (
                  <div
                    key={i}
                    className="bg-alabaster aspect-[3/4] animate-pulse p-4 flex flex-col justify-end"
                  >
                    <div className="h-4 bg-espresso/10 w-2/3 mb-2" />
                    <div className="h-3 bg-espresso/10 w-1/3" />
                  </div>
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="py-16 px-4 text-center motion-safe:animate-fade-up">
                <h2 className="display text-3xl text-espresso mb-2">No pieces found</h2>
                <p className="text-[13px] text-espresso/60 mb-6">
                  We couldn&apos;t find any items matching your current filters.
                </p>
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="border border-espresso/30 px-6 py-2.5 text-[10px] uppercase tracking-[0.22em] text-espresso hover:bg-espresso hover:text-alabaster transition-colors"
                >
                  Reset filters
                </button>
              </div>
            ) : (
              <div
                key={`${activeTabId}-${sortParam}-${queryParam}-${maxPrice}-${availability}`}
                className={`grid grid-cols-2 bg-espresso/15 gap-px ${
                  sidebarOpen ? 'md:grid-cols-3 lg:grid-cols-4' : 'md:grid-cols-4'
                }`}
              >
                {products.map((product, idx) => (
                  <ProductCard key={product.id} product={product} priority={idx < 4} />
                ))}
              </div>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
