import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  SlidersHorizontal,
  X,
  ChevronDown,
  LayoutGrid,
  List as ListIcon,
  Check,
  RotateCcw,
  PanelLeftClose,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { CATEGORIES, BRAND_ASSETS } from '../data/allureData';
import { ProductCard } from '../components/common/ProductCard';
import { formatPrice } from '../lib/formatters';

const DEFAULT_MAX_PRICE = 4000;
const ALL_SKIN_TYPES = ['Dry', 'Combination', 'Oily', 'Sensitive', 'Normal'];
const ALL_CONCERNS = ['Acne', 'Brightening', 'Anti-aging', 'Hydration', 'Sensitive Skin'];

type ExpandableGroup = 'category' | 'skin' | 'concern';

interface AccordionGroupProps {
  id: string;
  title: string;
  isOpen: boolean;
  selectedCount?: number;
  onToggle: () => void;
  reduceMotion: boolean;
  children: React.ReactNode;
}

const AccordionGroup: React.FC<AccordionGroupProps> = ({
  id,
  title,
  isOpen,
  selectedCount = 0,
  onToggle,
  reduceMotion,
  children,
}) => (
  <section className="border-b border-[#702044]/10 pb-1.5">
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={isOpen}
      aria-controls={id}
      className="flex w-full items-center justify-between gap-2 rounded-lg py-0.5 text-left font-heading text-[13px] font-semibold text-[#702044] transition-colors hover:text-[#4E122D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E86A9B] focus-visible:ring-offset-1"
    >
      <span className="flex min-w-0 items-center gap-1.5">
        <span>{title}</span>
        {selectedCount > 0 && (
          <span
            className="inline-flex h-[16px] min-w-[16px] shrink-0 items-center justify-center rounded-full bg-[#E86A9B]/20 px-1 font-body text-[9.5px] font-semibold tabular-nums text-[#702044]"
            aria-label={`${selectedCount} selected`}
          >
            {selectedCount}
          </span>
        )}
      </span>
      <ChevronDown
        className={`h-3.5 w-3.5 shrink-0 text-[#702044]/65 ${
          reduceMotion ? '' : 'transition-transform duration-200'
        } ${isOpen ? 'rotate-180' : 'rotate-0'}`}
      />
    </button>
    <div
      id={id}
      className={`grid ${
        reduceMotion ? '' : 'transition-[grid-template-rows,opacity] duration-200 ease-out'
      } ${isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
    >
      <div className="overflow-hidden">
        <div className="pt-1">{children}</div>
      </div>
    </div>
  </section>
);

export const ShopPage: React.FC = () => {
  const { products, productsLoading, productsError, reloadProducts } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const reduceMotion = Boolean(useReducedMotion());

  // URL query params
  const collectionParam = (searchParams.get('collection') || '').toLowerCase();
  const categoryParam = searchParams.get('category') || '';
  const subParam = searchParams.get('sub') || '';
  const concernParam = searchParams.get('concern') || '';
  const skinParam = searchParams.get('skin') || '';
  const maxPriceParam = searchParams.get('max') ? Number(searchParams.get('max')) : DEFAULT_MAX_PRICE;
  const ratingParam = searchParams.get('rating') ? Number(searchParams.get('rating')) : 0;
  const saleParam = searchParams.get('sale') === 'true' || collectionParam === 'sale';
  const sortParam = searchParams.get('sort') || 'featured';
  const queryParam = searchParams.get('q') || '';

  // Filter visibility state
  const [desktopFiltersOpen, setDesktopFiltersOpen] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Single-open accordion group (Product Type open by default; Max Price & Availability stay visible)
  const [openGroup, setOpenGroup] = useState<ExpandableGroup | null>('category');
  const toggleGroup = (key: ExpandableGroup) => {
    setOpenGroup(prev => (prev === key ? null : key));
  };

  // Dynamic sticky offsets & natural-height fit detection
  const [headerHeight, setHeaderHeight] = useState(112);
  const [toolbarHeight, setToolbarHeight] = useState(52);
  const [sidebarFits, setSidebarFits] = useState(true);

  const toolbarRef = useRef<HTMLDivElement>(null);
  const sidebarRef = useRef<HTMLElement>(null);
  const mobilePanelRef = useRef<HTMLDivElement>(null);
  const gridContainerRef = useRef<HTMLDivElement>(null);
  const showFiltersBtnRef = useRef<HTMLButtonElement>(null);
  const hideFiltersBtnRef = useRef<HTMLButtonElement>(null);
  const mobileFiltersBtnRef = useRef<HTMLButtonElement>(null);

  const sidebarStickyTop = headerHeight + toolbarHeight + 8;

  // Measure live sticky <header>, sticky toolbar, and actual sidebar height against viewport
  useEffect(() => {
    const headerEl = document.querySelector('header');
    const measure = () => {
      let nextHeader = headerHeight;
      let nextToolbar = toolbarHeight;

      if (headerEl) {
        const rect = headerEl.getBoundingClientRect();
        if (rect.height > 0) {
          nextHeader = Math.round(rect.height);
          setHeaderHeight(nextHeader);
        }
      }
      if (toolbarRef.current) {
        const rect = toolbarRef.current.getBoundingClientRect();
        if (rect.height > 0) {
          nextToolbar = Math.round(rect.height);
          setToolbarHeight(nextToolbar);
        }
      }
      if (sidebarRef.current) {
        const panelHeight = Math.round(sidebarRef.current.getBoundingClientRect().height);
        const availableHeight = window.innerHeight - (nextHeader + nextToolbar + 8) - 8;
        setSidebarFits(panelHeight <= availableHeight);
      }
    };

    measure();
    const ro = new ResizeObserver(measure);
    if (headerEl) ro.observe(headerEl);
    if (toolbarRef.current) ro.observe(toolbarRef.current);
    if (sidebarRef.current) ro.observe(sidebarRef.current);
    window.addEventListener('resize', measure, { passive: true });
    window.addEventListener('scroll', measure, { passive: true });

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure);
    };
  }, [desktopFiltersOpen, openGroup, categoryParam, subParam, headerHeight, toolbarHeight]);

  // Smooth jump to the expanded sidebar when it exceeds a short/zoomed viewport
  const scrollToSidebar = useCallback(() => {
    if (!sidebarRef.current) return;
    const rect = sidebarRef.current.getBoundingClientRect();
    const targetY = window.scrollY + rect.top - (headerHeight + toolbarHeight + 8);
    window.scrollTo({
      top: Math.max(0, targetY),
      behavior: reduceMotion ? 'auto' : 'smooth',
    });
    hideFiltersBtnRef.current?.focus({ preventScroll: true });
  }, [headerHeight, toolbarHeight, reduceMotion]);

  // URL param helpers
  const updateParams = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(updates)) {
      if (value === null || value === '' || value === '0') {
        next.delete(key);
      } else {
        next.set(key, value);
      }
    }
    setSearchParams(next, { preventScrollReset: true });
  };

  const updateParam = (key: string, value: string | null) => {
    updateParams({ [key]: value });
  };

  const clearAllFilters = () => {
    const next = new URLSearchParams();
    if (sortParam !== 'featured') next.set('sort', sortParam);
    setSearchParams(next, { preventScrollReset: true });
  };

  const categorySelectedCount = (categoryParam ? 1 : 0) + (subParam ? 1 : 0);
  const skinSelectedCount = skinParam ? 1 : 0;
  const concernSelectedCount = concernParam ? 1 : 0;

  const activeFilterCount =
    categorySelectedCount +
    skinSelectedCount +
    concernSelectedCount +
    (maxPriceParam < DEFAULT_MAX_PRICE ? 1 : 0) +
    (ratingParam > 0 ? 1 : 0) +
    (saleParam ? 1 : 0) +
    (queryParam ? 1 : 0);

  const hasActiveFilters = activeFilterCount > 0;

  // Toggle desktop sidebar while preserving visible product anchor & moving focus cleanly
  const toggleDesktopFilters = useCallback(
    (nextOpen: boolean) => {
      const prevY = window.scrollY;
      let anchorId: string | null = null;
      let anchorTop = 0;

      if (gridContainerRef.current && prevY > 180) {
        const cards = gridContainerRef.current.querySelectorAll<HTMLElement>('[data-product-id]');
        const viewportLine = headerHeight + toolbarHeight + 16;
        for (const card of cards) {
          const rect = card.getBoundingClientRect();
          if (rect.bottom > viewportLine) {
            anchorId = card.dataset.productId || null;
            anchorTop = rect.top;
            break;
          }
        }
      }

      setDesktopFiltersOpen(nextOpen);

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (anchorId && gridContainerRef.current) {
            const el = gridContainerRef.current.querySelector<HTMLElement>(
              `[data-product-id="${CSS.escape(anchorId)}"]`
            );
            if (el) {
              const delta = el.getBoundingClientRect().top - anchorTop;
              if (Math.abs(delta) > 4) {
                window.scrollBy({ top: delta, behavior: 'auto' });
              }
            }
          } else if (Math.abs(window.scrollY - prevY) > 4) {
            window.scrollTo({ top: prevY, behavior: 'auto' });
          }

          const focusTarget = nextOpen ? hideFiltersBtnRef.current : showFiltersBtnRef.current;
          focusTarget?.focus({ preventScroll: true });
        });
      });
    },
    [headerHeight, toolbarHeight]
  );

  // Mobile inline panel Escape dismissal & bring into view when opened while scrolled down
  useEffect(() => {
    if (!mobileFiltersOpen) return;

    const raf = requestAnimationFrame(() => {
      if (mobilePanelRef.current) {
        const rect = mobilePanelRef.current.getBoundingClientRect();
        const topThreshold = headerHeight + toolbarHeight;
        if (rect.top < topThreshold || rect.top > window.innerHeight - 80) {
          const targetY = window.scrollY + rect.top - topThreshold - 10;
          window.scrollTo({
            top: Math.max(0, targetY),
            behavior: reduceMotion ? 'auto' : 'smooth',
          });
        }
      }
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setMobileFiltersOpen(false);
        requestAnimationFrame(() => {
          mobileFiltersBtnRef.current?.focus({ preventScroll: true });
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileFiltersOpen, headerHeight, toolbarHeight, reduceMotion]);

  // Selected category object
  const currentCategoryObj = CATEGORIES.find(c => c.name === categoryParam);
  const availableSubcategories = currentCategoryObj ? currentCategoryObj.sub_categories : [];

  // Active storefront products (for accurate counts)
  const activeProducts = useMemo(
    () => products.filter(p => p.status === 'active'),
    [products]
  );

  // Filter & Sort Logic
  const filteredProducts = useMemo(() => {
    return activeProducts.filter(p => {
      if (queryParam) {
        const q = queryParam.toLowerCase();
        const matchesQuery =
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.sub_category.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q);
        if (!matchesQuery) return false;
      }

      if (collectionParam === 'new-arrivals' && !p.is_new) return false;
      if (collectionParam === 'best-sellers' && !p.is_best_seller && (p.sold || 0) <= 0) return false;
      if (categoryParam && p.category !== categoryParam) return false;
      if (subParam && p.sub_category !== subParam) return false;
      if (concernParam && !p.concerns.includes(concernParam)) return false;
      if (skinParam && !p.skin_types.includes(skinParam) && !p.skin_types.includes('All')) {
        return false;
      }

      const effectivePrice = p.sale_price && p.sale_price > 0 ? p.sale_price : p.price;
      if (effectivePrice > maxPriceParam) return false;
      if (ratingParam > 0 && p.rating < ratingParam) return false;
      if (saleParam && (!p.sale_price || p.sale_price <= 0 || p.sale_price >= p.price)) {
        return false;
      }

      return true;
    });
  }, [activeProducts, collectionParam, queryParam, categoryParam, subParam, concernParam, skinParam, maxPriceParam, ratingParam, saleParam]);

  const sortedProducts = useMemo(() => {
    const list = [...filteredProducts];
    const effectiveSort =
      sortParam !== 'featured'
        ? sortParam
        : collectionParam === 'best-sellers'
          ? 'best'
          : collectionParam === 'new-arrivals'
            ? 'newest'
            : 'featured';
    switch (effectiveSort) {
      case 'newest':
        return list.sort((a, b) => (b.is_new ? 1 : 0) - (a.is_new ? 1 : 0));
      case 'price_asc':
        return list.sort((a, b) => {
          const pA = a.sale_price && a.sale_price > 0 ? a.sale_price : a.price;
          const pB = b.sale_price && b.sale_price > 0 ? b.sale_price : b.price;
          return pA - pB;
        });
      case 'price_desc':
        return list.sort((a, b) => {
          const pA = a.sale_price && a.sale_price > 0 ? a.sale_price : a.price;
          const pB = b.sale_price && b.sale_price > 0 ? b.sale_price : b.price;
          return pB - pA;
        });
      case 'best':
        return list.sort((a, b) => (b.sold || 0) - (a.sold || 0));
      case 'top_rated':
        return list.sort((a, b) => b.rating - a.rating);
      default:
        return list.sort((a, b) => (b.is_best_seller ? 1 : 0) - (a.is_best_seller ? 1 : 0));
    }
  }, [filteredProducts, sortParam, collectionParam]);

  const onSaleCount = useMemo(
    () =>
      activeProducts.filter(p => p.sale_price && p.sale_price > 0 && p.sale_price < p.price).length,
    [activeProducts]
  );

  // Shared compact checkbox row (counts intentionally hidden per design)
  const renderCheckboxRow = (
    key: string,
    label: string,
    _count: number,
    isSelected: boolean,
    onSelect: () => void,
    accentLabel?: boolean
  ) => (
    <button
      key={key}
      type="button"
      role="checkbox"
      aria-checked={isSelected}
      onClick={onSelect}
      className="group flex w-full items-start gap-2 rounded-md px-1 py-0.5 text-left font-body text-[11.5px] leading-snug transition-colors hover:bg-[#FBE4EE]/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E86A9B] focus-visible:ring-offset-1"
    >
      <span
        className={`mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[4px] border transition-colors ${
          isSelected
            ? 'border-[#E86A9B] bg-[#E86A9B] text-white'
            : 'border-[#702044]/25 bg-white group-hover:border-[#702044]/50'
        }`}
      >
        {isSelected && <Check className="h-2.5 w-2.5 stroke-[3]" />}
      </span>
      <span
        className={`min-w-0 flex-1 break-words ${
          isSelected
            ? accentLabel
              ? 'font-semibold text-[#E86A9B]'
              : 'font-semibold text-[#702044]'
            : 'text-[#702044]/80 group-hover:text-[#702044]'
        }`}
      >
        {label}
      </span>
    </button>
  );

  // Shared filter content: 3 compact single-open accordions + always-visible Max Price & Availability
  const renderFilterGroups = (idPrefix: string) => (
    <div className="space-y-1.5">
      {/* 1. Product Type (single-open accordion, open by default) */}
      <AccordionGroup
        id={`${idPrefix}-category`}
        title="Product Type"
        isOpen={openGroup === 'category'}
        selectedCount={categorySelectedCount}
        onToggle={() => toggleGroup('category')}
        reduceMotion={reduceMotion}
      >
        <div className="space-y-0.5">
          {CATEGORIES.map(cat => {
            const isSelected = categoryParam === cat.name;
            const count = activeProducts.filter(p => p.category === cat.name).length;
            return (
              <div key={cat.name}>
                {renderCheckboxRow(cat.name, cat.name, count, isSelected, () =>
                  updateParams({
                    category: isSelected ? null : cat.name,
                    sub: null,
                  })
                )}
                {isSelected && availableSubcategories.length > 0 && (
                  <div className="ml-3.5 mt-0.5 mb-1 border-l border-[#E86A9B]/35 pl-2.5 space-y-0.5">
                    {availableSubcategories.map(sub => {
                      const isSubSelected = subParam === sub;
                      const subCount = activeProducts.filter(
                        p => p.category === categoryParam && p.sub_category === sub
                      ).length;
                      return renderCheckboxRow(sub, sub, subCount, isSubSelected, () =>
                        updateParam('sub', isSubSelected ? null : sub)
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </AccordionGroup>

      {/* 2. Skin Type (single-open accordion) */}
      <AccordionGroup
        id={`${idPrefix}-skin`}
        title="Skin Type"
        isOpen={openGroup === 'skin'}
        selectedCount={skinSelectedCount}
        onToggle={() => toggleGroup('skin')}
        reduceMotion={reduceMotion}
      >
        <div className="space-y-0.5">
          {ALL_SKIN_TYPES.map(skin => {
            const isSelected = skinParam === skin;
            const count = activeProducts.filter(
              p => p.skin_types.includes(skin) || p.skin_types.includes('All')
            ).length;
            return renderCheckboxRow(skin, skin, count, isSelected, () =>
              updateParam('skin', isSelected ? null : skin)
            );
          })}
        </div>
      </AccordionGroup>

      {/* 3. Concern (single-open accordion) */}
      <AccordionGroup
        id={`${idPrefix}-concern`}
        title="Concern"
        isOpen={openGroup === 'concern'}
        selectedCount={concernSelectedCount}
        onToggle={() => toggleGroup('concern')}
        reduceMotion={reduceMotion}
      >
        <div className="space-y-0.5">
          {ALL_CONCERNS.map(concern => {
            const isSelected = concernParam === concern;
            const count = activeProducts.filter(p => p.concerns.includes(concern)).length;
            return renderCheckboxRow(concern, concern, count, isSelected, () =>
              updateParam('concern', isSelected ? null : concern)
            );
          })}
        </div>
      </AccordionGroup>

      {/* 4. Max Price (always visible & comfortable thumb spacing) */}
      <section className="border-b border-[#702044]/10 pb-1.5 pt-0.5">
        <div className="flex items-center justify-between gap-2 font-body text-[11.5px]">
          <h3 className="font-heading text-[13px] font-semibold text-[#702044]">Max Price</h3>
          <span className="font-semibold tabular-nums text-[#E86A9B]">
            {formatPrice(maxPriceParam)}
          </span>
        </div>
        <div className="mt-1 px-0.5 py-1">
          <input
            type="range"
            aria-label="Maximum price"
            min="200"
            max={DEFAULT_MAX_PRICE}
            step="100"
            value={maxPriceParam}
            onChange={e => {
              const val = Number(e.target.value);
              updateParam('max', val >= DEFAULT_MAX_PRICE ? null : String(val));
            }}
            className="block h-2 w-full cursor-pointer accent-[#702044] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E86A9B] focus-visible:ring-offset-2 rounded-full"
          />
          <div className="mt-0.5 flex items-center justify-between font-body text-[10px] text-[#702044]/55">
            <span>₱200</span>
            {maxPriceParam < DEFAULT_MAX_PRICE ? (
              <button
                type="button"
                onClick={() => updateParam('max', null)}
                className="font-semibold text-[#702044]/70 underline underline-offset-2 hover:text-[#702044]"
              >
                Reset
              </button>
            ) : (
              <span>{formatPrice(DEFAULT_MAX_PRICE)}</span>
            )}
          </div>
        </div>
      </section>

      {/* 5. Availability (always visible) */}
      <section className="pt-0">
        <h3 className="mb-0.5 font-heading text-[13px] font-semibold text-[#702044]">
          Availability
        </h3>
        {renderCheckboxRow(
          'on-sale',
          'On Sale',
          onSaleCount,
          saleParam,
          () => updateParam('sale', saleParam ? null : 'true'),
          true
        )}
      </section>
    </div>
  );

  return (
    <div className="bg-[#FFF7FB] py-8 lg:py-12 max-lg:overflow-x-clip">
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12">
        {/* Page Header: Breadcrumb + Title + Count */}
        <div className="border-b border-[#702044]/10 pb-6">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 font-body text-xs text-[#702044]/60"
          >
            <Link to="/" className="hover:text-[#702044]">
              Home
            </Link>
            <span>/</span>
            <Link to="/shop" className={categoryParam || collectionParam ? 'hover:text-[#702044]' : 'font-medium text-[#702044]'}>
              Shop
            </Link>
            {collectionParam && !categoryParam && (
              <>
                <span>/</span>
                <span className="font-medium text-[#E86A9B]">
                  {collectionParam === 'new-arrivals'
                    ? 'New Arrivals'
                    : collectionParam === 'best-sellers'
                      ? 'Best Sellers'
                      : collectionParam === 'sale'
                        ? 'Sale'
                        : collectionParam}
                </span>
              </>
            )}
            {categoryParam && (
              <>
                <span>/</span>
                <span className={subParam ? 'text-[#702044]/75' : 'font-medium text-[#E86A9B]'}>
                  {categoryParam}
                </span>
              </>
            )}
            {subParam && (
              <>
                <span>/</span>
                <span className="font-medium text-[#E86A9B]">{subParam}</span>
              </>
            )}
          </nav>

          <div className="mt-3 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <span className="label-caps text-[#E86A9B]">
                {collectionParam === 'new-arrivals'
                  ? 'Fresh Drops'
                  : collectionParam === 'best-sellers'
                    ? 'Most Loved'
                    : collectionParam === 'sale'
                      ? 'Limited-Time Offers'
                      : 'The Complete Collection'}
              </span>
              <h1 className="mt-1.5 font-heading text-3xl sm:text-4xl lg:text-5xl font-medium text-[#702044]">
                {subParam
                  ? subParam
                  : categoryParam
                    ? categoryParam
                    : collectionParam === 'new-arrivals'
                      ? 'New Arrivals'
                      : collectionParam === 'best-sellers'
                        ? 'Best Sellers'
                        : collectionParam === 'sale'
                          ? 'Sale'
                          : 'Curated Beauty & Self-Care'}
              </h1>
              <p className="mt-1.5 max-w-2xl font-body text-sm text-[#702044]/75">
                {subParam && categoryParam
                  ? `${categoryParam} · Curated ${subParam.toLowerCase()} essentials.`
                  : currentCategoryObj
                    ? currentCategoryObj.blurb
                    : collectionParam === 'new-arrivals'
                      ? 'Our latest additions, sorted newest first.'
                      : collectionParam === 'best-sellers'
                        ? 'Top-performing favorites ranked by actual sales.'
                        : collectionParam === 'sale'
                          ? 'Active markdowns on selected formulas while stocks last.'
                          : 'Authentic formulas, restorative rituals and pigment that feels like silk.'}
              </p>
            </div>

            <p className="shrink-0 font-body text-sm text-[#702044]/60">
              {productsLoading && products.length === 0 ? (
                'Loading formulas…'
              ) : (
                <>
                  Showing{' '}
                  <strong className="font-semibold text-[#702044]">{sortedProducts.length}</strong>{' '}
                  {sortedProducts.length === 1 ? 'formula' : 'formulas'}
                </>
              )}
            </p>
          </div>

          {productsError && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E86A9B]/40 bg-[#FBE4EE]/60 px-5 py-3 text-xs font-body text-[#702044]">
              <span>Could not load live catalog: {productsError}</span>
              <button
                type="button"
                onClick={() => {
                  void reloadProducts();
                }}
                className="rounded-full bg-[#702044] px-4 py-1.5 text-[11px] font-semibold text-white hover:bg-[#4E122D]"
              >
                Retry
              </button>
            </div>
          )}
        </div>

        {/* Sticky Results Toolbar */}
        <div
          ref={toolbarRef}
          style={{ top: headerHeight }}
          className="sticky z-30 -mx-5 border-b border-[#702044]/10 bg-[#FFF7FB]/92 px-5 py-2 backdrop-blur-md sm:-mx-8 sm:px-8 lg:-mx-12 lg:px-12"
        >
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
              {/* Mobile & Tablet (< lg) inline toggle */}
              <button
                ref={mobileFiltersBtnRef}
                type="button"
                onClick={() => setMobileFiltersOpen(prev => !prev)}
                aria-expanded={mobileFiltersOpen}
                aria-controls="shop-mobile-filters"
                className={`inline-flex min-h-[38px] lg:hidden items-center gap-2 rounded-full border px-4 py-1.5 font-body text-xs font-semibold shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E86A9B] ${
                  mobileFiltersOpen
                    ? 'border-[#702044] bg-[#702044] text-[#FFF7FB]'
                    : 'border-[#702044]/20 bg-[#FFFDF9] text-[#702044] hover:border-[#702044]'
                }`}
              >
                <SlidersHorizontal
                  className={`h-3.5 w-3.5 ${
                    mobileFiltersOpen ? 'text-[#F6B4CE]' : 'text-[#E86A9B]'
                  }`}
                />
                <span>Filters</span>
                {activeFilterCount > 0 && (
                  <span
                    className={`inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[10px] font-semibold tabular-nums ${
                      mobileFiltersOpen
                        ? 'bg-white/20 text-[#FFF7FB]'
                        : 'bg-[#702044] text-[#FFF7FB]'
                    }`}
                  >
                    {activeFilterCount}
                  </span>
                )}
              </button>

              {/* Desktop Show filters trigger (when hidden) OR compact jump trigger (when too tall for short/zoomed screen) */}
              {!desktopFiltersOpen ? (
                <button
                  ref={showFiltersBtnRef}
                  type="button"
                  onClick={() => toggleDesktopFilters(true)}
                  aria-expanded={false}
                  aria-controls="shop-filter-panel"
                  className="hidden lg:inline-flex min-h-[34px] items-center gap-2 rounded-full border border-[#702044]/20 bg-[#FFFDF9] px-3.5 py-1 font-body text-xs font-semibold text-[#702044] shadow-xs transition-colors hover:border-[#702044] hover:bg-[#FBE4EE]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E86A9B]"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[#E86A9B]" />
                  <span>Show filters</span>
                  {activeFilterCount > 0 && (
                    <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#702044] px-1.5 text-[10px] font-semibold tabular-nums text-[#FFF7FB]">
                      {activeFilterCount}
                    </span>
                  )}
                </button>
              ) : (
                !sidebarFits && (
                  <button
                    type="button"
                    onClick={scrollToSidebar}
                    aria-controls="shop-filter-panel"
                    className="hidden lg:inline-flex min-h-[34px] items-center gap-2 rounded-full border border-[#702044]/20 bg-[#FFFDF9] px-3.5 py-1 font-body text-xs font-semibold text-[#702044] shadow-xs transition-colors hover:border-[#702044] hover:bg-[#FBE4EE]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E86A9B]"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5 text-[#E86A9B]" />
                    <span>Filters</span>
                    {activeFilterCount > 0 && (
                      <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#702044] px-1.5 text-[10px] font-semibold tabular-nums text-[#FFF7FB]">
                        {activeFilterCount}
                      </span>
                    )}
                  </button>
                )
              )}

              {/* Active filter pills (desktop) */}
              <div className="hidden lg:flex flex-wrap items-center gap-1.5">
                {categoryParam && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FBE4EE] px-2.5 py-1 font-body text-[11.5px] text-[#702044]">
                    {categoryParam}
                    <button
                      type="button"
                      aria-label={`Remove ${categoryParam} filter`}
                      onClick={() => updateParams({ category: null, sub: null })}
                      className="rounded-full p-0.5 hover:text-[#E86A9B]"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                )}
                {subParam && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FBE4EE] px-2.5 py-1 font-body text-[11.5px] text-[#702044]">
                    {subParam}
                    <button
                      type="button"
                      aria-label={`Remove ${subParam} filter`}
                      onClick={() => updateParam('sub', null)}
                      className="rounded-full p-0.5 hover:text-[#E86A9B]"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                )}
                {skinParam && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FBE4EE] px-2.5 py-1 font-body text-[11.5px] text-[#702044]">
                    Skin: {skinParam}
                    <button
                      type="button"
                      aria-label={`Remove ${skinParam} skin filter`}
                      onClick={() => updateParam('skin', null)}
                      className="rounded-full p-0.5 hover:text-[#E86A9B]"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                )}
                {concernParam && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FBE4EE] px-2.5 py-1 font-body text-[11.5px] text-[#702044]">
                    {concernParam}
                    <button
                      type="button"
                      aria-label={`Remove ${concernParam} concern filter`}
                      onClick={() => updateParam('concern', null)}
                      className="rounded-full p-0.5 hover:text-[#E86A9B]"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                )}
                {maxPriceParam < DEFAULT_MAX_PRICE && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FBE4EE] px-2.5 py-1 font-body text-[11.5px] text-[#702044]">
                    Under {formatPrice(maxPriceParam)}
                    <button
                      type="button"
                      aria-label="Remove max price filter"
                      onClick={() => updateParam('max', null)}
                      className="rounded-full p-0.5 hover:text-[#E86A9B]"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                )}
                {saleParam && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E86A9B]/15 px-2.5 py-1 font-body text-[11.5px] font-semibold text-[#E86A9B]">
                    On Sale
                    <button
                      type="button"
                      aria-label="Remove on sale filter"
                      onClick={() => updateParam('sale', null)}
                      className="rounded-full p-0.5 hover:text-[#702044]"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                )}
                {queryParam && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FBE4EE] px-2.5 py-1 font-body text-[11.5px] text-[#702044]">
                    "{queryParam}"
                    <button
                      type="button"
                      aria-label="Remove search filter"
                      onClick={() => updateParam('q', null)}
                      className="rounded-full p-0.5 hover:text-[#E86A9B]"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                )}
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="ml-1 inline-flex items-center gap-1 font-body text-xs font-semibold text-[#702044]/65 hover:text-[#702044]"
                  >
                    <RotateCcw className="h-3 w-3" /> Clear all
                  </button>
                )}
              </div>
            </div>

            {/* Right: Sort select + Grid/List toggle */}
            <div className="ml-auto flex shrink-0 items-center gap-2.5">
              <div className="flex items-center gap-1.5">
                <label
                  htmlFor="sort-select"
                  className="hidden sm:inline font-body text-xs font-semibold text-[#702044]/60"
                >
                  Sort:
                </label>
                <select
                  id="sort-select"
                  value={sortParam}
                  onChange={e => updateParam('sort', e.target.value)}
                  className="min-h-[36px] max-w-[175px] rounded-full border border-[#702044]/15 bg-[#FFFDF9] px-3 py-1.5 font-body text-xs font-medium text-[#702044] focus:border-[#702044] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E86A9B]"
                >
                  <option value="featured">Featured</option>
                  <option value="newest">Newest</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="best">Best Selling</option>
                  <option value="top_rated">Top Rated</option>
                </select>
              </div>

              <div className="hidden sm:flex items-center gap-1 rounded-full border border-[#702044]/15 bg-[#FFFDF9] p-1">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  aria-label="Grid view"
                  aria-pressed={viewMode === 'grid'}
                  className={`rounded-full p-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E86A9B] ${
                    viewMode === 'grid'
                      ? 'bg-[#702044] text-[#FFF7FB]'
                      : 'text-[#702044]/60 hover:text-[#702044]'
                  }`}
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  aria-label="List view"
                  aria-pressed={viewMode === 'list'}
                  className={`rounded-full p-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E86A9B] ${
                    viewMode === 'list'
                      ? 'bg-[#702044] text-[#FFF7FB]'
                      : 'text-[#702044]/60 hover:text-[#702044]'
                  }`}
                >
                  <ListIcon className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile & Tablet Inline Expandable Filters (< lg) — single page scroll, no drawer overlay */}
        <AnimatePresence initial={false}>
          {mobileFiltersOpen && (
            <motion.div
              ref={mobilePanelRef}
              id="shop-mobile-filters"
              aria-label="Filter products"
              initial={reduceMotion ? { opacity: 1 } : { opacity: 0, height: 0 }}
              animate={reduceMotion ? { opacity: 1 } : { opacity: 1, height: 'auto' }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.22, ease: [0.22, 0.8, 0.28, 1] }}
              className="lg:hidden mt-4 overflow-hidden"
            >
              <div className="rounded-[20px] border border-[#702044]/12 bg-[#FFFDF9] shadow-soft">
                <div className="flex items-center justify-between gap-2 border-b border-[#702044]/10 bg-[#FDF0F6]/85 px-4 py-2.5 rounded-t-[20px]">
                  <div className="flex items-center gap-2">
                    <h2 className="font-heading text-base font-semibold text-[#702044]">Filters</h2>
                    {activeFilterCount > 0 && (
                      <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#702044] px-1.5 font-body text-[10px] font-semibold tabular-nums text-[#FFF7FB]">
                        {activeFilterCount}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={clearAllFilters}
                        className="rounded-md px-1.5 py-1 font-body text-[11px] font-semibold text-[#E86A9B] hover:text-[#702044] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E86A9B]"
                      >
                        Clear all
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setMobileFiltersOpen(false);
                        requestAnimationFrame(() => {
                          mobileFiltersBtnRef.current?.focus({ preventScroll: true });
                        });
                      }}
                      className="rounded-full bg-[#702044] px-3 py-1 font-body text-[11px] font-semibold text-[#FFF7FB] hover:bg-[#4E122D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E86A9B]"
                    >
                      Done
                    </button>
                  </div>
                </div>
                <div className="px-4 py-3">{renderFilterGroups('mobile')}</div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Content Layout: Natural-Height Left Filter Rail + Product Grid */}
        <div
          className={`mt-4 grid grid-cols-1 items-start gap-7 ${
            desktopFiltersOpen ? 'lg:grid-cols-[248px_minmax(0,1fr)]' : 'lg:grid-cols-1'
          }`}
        >
          {/* Desktop Filter Sidebar — NO inner scroll; sticky only when full panel fits viewport */}
          {desktopFiltersOpen && (
            <aside
              ref={sidebarRef}
              id="shop-filter-panel"
              aria-label="Product filters"
              style={sidebarFits ? { top: `${sidebarStickyTop}px` } : undefined}
              className={`hidden lg:block self-start rounded-[20px] border border-[#702044]/12 bg-[#FFFDF9]/95 shadow-soft ${
                sidebarFits ? 'sticky' : 'relative'
              }`}
            >
              {/* Compact Panel Header */}
              <div className="flex items-center justify-between gap-2 rounded-t-[20px] border-b border-[#702044]/10 bg-[#FDF0F6]/85 px-3 py-2">
                <div className="flex min-w-0 items-center gap-1.5">
                  <h2 className="font-heading text-[15.5px] font-semibold leading-none text-[#702044]">
                    Filters
                  </h2>
                  {activeFilterCount > 0 && (
                    <span className="inline-flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-[#702044] px-1 font-body text-[9.5px] font-semibold tabular-nums text-[#FFF7FB]">
                      {activeFilterCount}
                    </span>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="rounded-md px-1 py-0.5 font-body text-[10.5px] font-semibold text-[#E86A9B] transition-colors hover:text-[#702044] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E86A9B]"
                    >
                      Clear
                    </button>
                  )}
                  <button
                    ref={hideFiltersBtnRef}
                    type="button"
                    onClick={() => toggleDesktopFilters(false)}
                    aria-expanded={true}
                    aria-controls="shop-filter-panel"
                    className="inline-flex items-center gap-1 rounded-full border border-[#702044]/15 bg-[#FFFDF9] px-2 py-0.5 font-body text-[10.5px] font-semibold text-[#702044] transition-colors hover:border-[#702044]/40 hover:bg-[#FBE4EE]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E86A9B]"
                  >
                    <PanelLeftClose className="h-3 w-3" />
                    <span>Hide filters</span>
                  </button>
                </div>
              </div>

              {/* Filter Groups — flows naturally with zero inner scrollbar */}
              <div className="px-3 py-2">{renderFilterGroups('desktop')}</div>
            </aside>
          )}

          {/* Right Product Grid or Empty State */}
          <div ref={gridContainerRef} className="min-w-0">
            {sortedProducts.length === 0 ? (
              <div className="flex min-h-[360px] flex-col items-center justify-center rounded-[28px] border border-[#702044]/10 bg-white/75 p-10 text-center">
                <img
                  src={BRAND_ASSETS.monogram}
                  alt="Allure"
                  className="h-14 w-14 object-contain opacity-35"
                />
                <h3 className="mt-4 font-heading text-2xl font-medium text-[#702044]">
                  Nothing matches those filters yet
                </h3>
                <p className="mt-2 max-w-sm font-body text-sm text-[#702044]/65">
                  Try widening your price range, clearing specific skin concerns, or browse our
                  complete collection.
                </p>
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="mt-6 rounded-full bg-[#702044] px-8 py-3 font-body text-sm font-semibold text-[#FFF7FB] shadow-md transition-all hover:bg-[#4E122D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E86A9B] focus-visible:ring-offset-2"
                >
                  Clear filters
                </button>
              </div>
            ) : viewMode === 'grid' ? (
              <div
                className={`grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 ${
                  desktopFiltersOpen
                    ? 'xl:grid-cols-4'
                    : 'lg:grid-cols-4 xl:grid-cols-5'
                }`}
              >
                {sortedProducts.map(prod => (
                  <div key={prod.id} data-product-id={prod.id} className="min-w-0">
                    <ProductCard product={prod} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {sortedProducts.map(prod => (
                  <div
                    key={prod.id}
                    data-product-id={prod.id}
                    className="flex flex-col items-center gap-6 rounded-[24px] border border-[#702044]/10 bg-white p-5 shadow-xs transition-all hover:shadow-soft sm:flex-row"
                  >
                    <Link
                      to={`/product/${prod.slug}`}
                      className="h-32 w-32 shrink-0 overflow-hidden rounded-[18px] bg-[#FBE4EE]/60"
                    >
                      <img
                        src={prod.images?.[0]}
                        alt={prod.name}
                        className="h-full w-full object-cover"
                      />
                    </Link>
                    <div className="flex-1 text-center sm:text-left">
                      <p className="font-body text-[10px] font-semibold uppercase tracking-wider text-[#702044]/50">
                        {prod.brand} · {prod.category}
                      </p>
                      <Link
                        to={`/product/${prod.slug}`}
                        className="font-heading text-xl font-medium text-[#702044] transition-colors hover:text-[#E86A9B]"
                      >
                        {prod.name}
                      </Link>
                      <p className="mt-1 line-clamp-2 font-body text-xs text-[#702044]/70">
                        {prod.description}
                      </p>
                    </div>
                    <div className="shrink-0 text-center sm:text-right">
                      <p className="font-heading text-xl font-semibold text-[#702044]">
                        {formatPrice(
                          prod.sale_price && prod.sale_price > 0 ? prod.sale_price : prod.price
                        )}
                      </p>
                      <Link
                        to={`/product/${prod.slug}`}
                        className="mt-3 inline-block rounded-full bg-[#702044] px-5 py-2 font-body text-xs font-semibold text-[#FFF7FB] hover:bg-[#4E122D]"
                      >
                        View details
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
