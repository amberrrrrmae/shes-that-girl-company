import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Menu,
  X,
  Search,
  User as UserIcon,
  Heart,
  ShoppingBag,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { BRAND_ASSETS, NAV_ITEMS } from '../../data/allureData';
import { formatPrice } from '../../lib/formatters';

export const Header: React.FC = () => {
  const { cartCount, setIsCartOpen, favorites, products, cartBumpKey, currentUser } = useStore();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeMegaCategory, setActiveMegaCategory] = useState<string | null>(null);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();

  const isNavItemActive = (to: string): boolean => {
    const [targetPath, targetQuery] = to.split('?');
    if (location.pathname !== targetPath) return false;
    const currentParams = new URLSearchParams(location.search);
    if (!targetQuery) {
      return (
        !currentParams.get('category') &&
        !currentParams.get('collection') &&
        !currentParams.get('sub') &&
        currentParams.get('sale') !== 'true' &&
        !currentParams.get('q')
      );
    }
    const targetParams = new URLSearchParams(targetQuery);
    for (const [k, v] of targetParams.entries()) {
      if (currentParams.get(k) !== v) return false;
    }
    return true;
  };

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 12);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close search dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Search filter (active storefront products only)
  const searchResults = searchQuery.trim()
    ? products
        .filter(
          p =>
            p.status === 'active' &&
            (p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
              p.brand.toLowerCase().includes(searchQuery.toLowerCase()) ||
              p.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
              p.sub_category.toLowerCase().includes(searchQuery.toLowerCase()))
        )
        .slice(0, 5)
    : [];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/shop?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchOpen(false);
    }
  };

  const currentMegaItem = NAV_ITEMS.find(item => item.category && item.category === activeMegaCategory);

  return (
    <header
      className={`sticky top-0 z-[100] transition-all duration-300 ${
        isScrolled ? 'shadow-soft' : ''
      }`}
    >
      {/* Row 1: Glass Main Bar */}
      <div
        className={`relative z-40 glass-nav border-b border-[#702044]/10 transition-all duration-300 ${
          isScrolled ? 'py-2.5' : 'py-4'
        }`}
      >
        <div className="mx-auto flex max-w-[1400px] items-center justify-between px-5 sm:px-8 lg:px-12">
          {/* Mobile hamburger */}
          <div className="flex items-center lg:hidden">
            <button
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="p-1.5 text-[#702044] hover:text-[#E86A9B]"
            >
              <Menu className="h-6 w-6" />
            </button>
          </div>

          {/* Brand Lockup */}
          <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
            <img
              src={BRAND_ASSETS.monogram}
              alt="Allure Monogram"
              className={`object-contain transition-all duration-300 group-hover:scale-105 ${
                isScrolled ? 'h-8 w-8' : 'h-11 w-11'
              }`}
            />
            <img
              src={BRAND_ASSETS.wordmark}
              alt="ALLURE"
              className={`object-contain transition-all duration-300 ${
                isScrolled ? 'h-[25px]' : 'h-[34px]'
              }`}
            />
          </Link>

          {/* Centered Desktop Live Search Input */}
          <div
            ref={searchRef}
            className="relative hidden flex-1 max-w-[36rem] mx-8 lg:block"
          >
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#702044]/45" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(true);
                  setActiveMegaCategory(null);
                }}
                onFocus={() => {
                  setSearchOpen(true);
                  setActiveMegaCategory(null);
                }}
                placeholder="Search serums, lip tints, brushes…"
                className="h-10 w-full rounded-full border border-[#702044]/15 bg-white/90 pl-11 pr-10 font-body text-[13.5px] text-[#702044] placeholder:text-[#702044]/40 transition-all focus:border-[#702044] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#702044]/15 shadow-xs"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSearchOpen(false);
                  }}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#702044]/40 hover:text-[#702044] hover:bg-[#FBE4EE]/70 transition-colors"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </form>

            {/* Live Search Dropdown */}
            {searchOpen && (
              <div className="absolute top-[calc(100%+8px)] left-0 right-0 overflow-hidden rounded-2xl bg-white shadow-lift border border-[#702044]/15 z-50 animate-bloom">
                {searchQuery.trim() === '' ? (
                  <div className="p-5">
                    <p className="label-caps text-[#702044]/50 mb-3 text-[10px]">
                      Popular Searches
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {['Vitamin C Serum', 'Lip Tint', 'SPF 50', 'Rose Quartz Roller', 'Hydrating Moisturizer'].map(
                        tag => (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => {
                              setSearchQuery(tag);
                              navigate(`/shop?q=${encodeURIComponent(tag)}`);
                              setSearchOpen(false);
                            }}
                            className="rounded-full bg-[#FBE4EE]/60 px-3.5 py-1.5 font-body text-xs text-[#702044] hover:bg-[#702044] hover:text-[#FFF7FB] transition-all"
                          >
                            {tag}
                          </button>
                        )
                      )}
                    </div>
                  </div>
                ) : searchResults.length > 0 ? (
                  <div>
                    <div className="px-4 py-2.5 bg-[#FFF7FB] border-b border-[#702044]/8 flex items-center justify-between">
                      <span className="label-caps text-[#702044]/60 text-[9.5px]">
                        Matching Formulas ({searchResults.length})
                      </span>
                      <span className="font-body text-[11px] text-[#702044]/50">
                        Press Enter to see all
                      </span>
                    </div>

                    <div className="max-h-[380px] overflow-y-auto divide-y divide-[#702044]/6 p-1.5">
                      {searchResults.map(p => (
                        <Link
                          key={p.id}
                          to={`/product/${p.slug}`}
                          onClick={() => {
                            setSearchOpen(false);
                            setSearchQuery('');
                          }}
                          className="flex items-center gap-3.5 p-2.5 rounded-xl hover:bg-[#FBE4EE]/60 transition-colors group"
                        >
                          <img
                            src={p.images?.[0]}
                            alt={p.name}
                            className="h-12 w-12 rounded-xl object-cover bg-[#FBE4EE] shrink-0 border border-[#702044]/8"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="label-caps text-[#702044]/50 truncate text-[9px]">
                              {p.brand}
                            </p>
                            <p className="font-heading text-sm text-[#702044] font-medium truncate group-hover:text-[#E86A9B] transition-colors">
                              {p.name}
                            </p>
                            <p className="font-heading text-xs font-semibold text-[#702044]">
                              {formatPrice(p.sale_price && p.sale_price > 0 ? p.sale_price : p.price)}
                            </p>
                          </div>
                          <ArrowRight className="h-4 w-4 text-[#702044]/30 -translate-x-1 opacity-0 transition-all group-hover:opacity-100 group-hover:translate-x-0 group-hover:text-[#E86A9B] shrink-0" />
                        </Link>
                      ))}
                    </div>

                    <div className="border-t border-[#702044]/10 bg-[#FFF7FB] p-2.5 text-center">
                      <button
                        type="button"
                        onClick={() => {
                          navigate(`/shop?q=${encodeURIComponent(searchQuery)}`);
                          setSearchOpen(false);
                        }}
                        className="font-body text-xs font-semibold text-[#E86A9B] hover:text-[#702044] transition-colors"
                      >
                        See all results for "{searchQuery}" →
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-8 text-center">
                    <p className="font-heading text-base text-[#702044]">No rituals found</p>
                    <p className="mt-1 font-body text-xs text-[#702044]/60">
                      Try searching by ingredient, category or concern
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Action Icons */}
          <div className="flex items-center gap-4 sm:gap-6">
            {/* Account */}
            <Link
              to={currentUser ? '/account' : '/login'}
              aria-label="Account portal"
              className="flex items-center gap-1.5 text-[#702044]/80 transition-colors hover:text-[#702044]"
            >
              <UserIcon className="h-5 w-5" />
              {currentUser && (
                <span className="hidden xl:inline-block font-body text-xs font-medium text-[#702044]">
                  {currentUser.full_name.split(' ')[0]}
                </span>
              )}
            </Link>

            {/* Favorites (hidden on mobile) */}
            <Link
              to="/account/favorites"
              aria-label="Favorites"
              className="relative hidden sm:flex items-center text-[#702044]/80 transition-colors hover:text-[#E86A9B]"
            >
              <Heart className="h-5 w-5" />
              {favorites.length > 0 && (
                <span className="absolute -top-1.5 -right-2 flex h-4 w-4 items-center justify-center rounded-full bg-[#E86A9B] text-[9.5px] font-bold text-white">
                  {favorites.length}
                </span>
              )}
            </Link>

            {/* Cart Button */}
            <button
              id="header-cart-icon"
              onClick={() => setIsCartOpen(true)}
              aria-label={`Open shopping bag, ${cartCount} items`}
              className="relative flex items-center gap-2 rounded-full p-1 text-[#702044] transition-colors hover:text-[#E86A9B]"
            >
              <ShoppingBag className="h-5 w-5" />
              {cartCount > 0 && (
                <span
                  key={cartBumpKey}
                  className="animate-fade-up flex h-5 w-5 items-center justify-center rounded-full bg-[#E86A9B] text-[10.5px] font-bold text-white shadow-sm"
                >
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Row 2: Category Nav (Desktop lg) */}
      <nav
        onMouseLeave={() => setActiveMegaCategory(null)}
        className="relative z-20 hidden lg:block glass-nav border-b border-[#702044]/10 bg-[#FFF7FB]/95"
      >
        <div className="mx-auto flex max-w-[1400px] items-center justify-center gap-8 px-12 py-2.5">
          {NAV_ITEMS.map(item => (
            <div
              key={item.label}
              onMouseEnter={() => {
                setSearchOpen(false);
                if (item.category) setActiveMegaCategory(item.category);
                else setActiveMegaCategory(null);
              }}
              className="relative py-1"
            >
              <Link
                to={item.to}
                aria-current={isNavItemActive(item.to) ? 'page' : undefined}
                className={`group relative inline-flex items-center font-body text-[13.5px] tracking-wide transition-colors ${
                  item.isSale
                    ? 'font-semibold text-[#E86A9B]'
                    : isNavItemActive(item.to)
                      ? 'font-semibold text-[#702044]'
                      : 'text-[#702044]/80 hover:text-[#702044]'
                }`}
              >
                {item.label}
                <span
                  className={`absolute bottom-0 left-0 h-[1.5px] bg-[#E86A9B] transition-all duration-300 ${
                    isNavItemActive(item.to) ? 'w-full' : 'w-0 group-hover:w-full'
                  }`}
                />
              </Link>
            </div>
          ))}
        </div>

        {/* Mega Menu Dropdown */}
        {activeMegaCategory && currentMegaItem && currentMegaItem.subs && (
          <div
            onMouseEnter={() => setActiveMegaCategory(activeMegaCategory)}
            onMouseLeave={() => setActiveMegaCategory(null)}
            className="absolute left-0 right-0 top-full z-50 border-b border-[#702044]/15 bg-[#FFF7FB] shadow-lift animate-bloom"
          >
            <div className="mx-auto grid max-w-[1400px] grid-cols-[1.1fr_1.4fr] gap-12 p-10">
              {/* Left Column: Category Eyebrow, 2-col subcategory links, Shop All pill */}
              <div className="flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-3.5 w-3.5 text-[#E86A9B]" />
                    <span className="label-caps text-[#E86A9B]">
                      {currentMegaItem.category}
                    </span>
                  </div>
                  <h3 className="mt-2 font-heading text-3xl font-medium text-[#702044]">
                    {currentMegaItem.label}
                  </h3>

                  <div className="mt-6 grid grid-cols-2 gap-y-3 gap-x-6">
                    {currentMegaItem.subs.map(sub => (
                      <Link
                        key={sub}
                        to={`/shop?category=${encodeURIComponent(
                          currentMegaItem.category || ''
                        )}&sub=${encodeURIComponent(sub)}`}
                        onClick={() => setActiveMegaCategory(null)}
                        className="group flex items-center justify-between font-body text-[14.5px] text-[#702044]/80 transition-colors hover:text-[#702044]"
                      >
                        <span className="border-b border-transparent group-hover:border-[#E86A9B]">
                          {sub}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 opacity-0 transition-all -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 text-[#E86A9B]" />
                      </Link>
                    ))}
                  </div>
                </div>

                <div className="mt-8">
                  <Link
                    to={`/shop?category=${encodeURIComponent(currentMegaItem.category || '')}`}
                    onClick={() => setActiveMegaCategory(null)}
                    className="inline-flex items-center gap-2 rounded-full bg-[#702044] px-6 py-2.5 font-body text-xs font-semibold text-[#FFF7FB] transition-all hover:bg-[#4E122D]"
                  >
                    Shop all {currentMegaItem.label}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>

              {/* Right Column: Blush feature card split 50/50 */}
              {currentMegaItem.featured && (
                <div className="flex overflow-hidden rounded-[26px] bg-[#FBE4EE] border border-[#702044]/10">
                  <div className="flex flex-1 flex-col justify-center p-8">
                    <span className="label-caps text-[#E86A9B]">Curated Edit</span>
                    <h4 className="mt-2 font-heading text-2xl font-medium text-[#702044]">
                      {currentMegaItem.featured.title}
                    </h4>
                    <p className="mt-2 font-body text-sm text-[#702044]/75 leading-relaxed">
                      {currentMegaItem.featured.copy}
                    </p>
                    <Link
                      to={`/shop?category=${encodeURIComponent(currentMegaItem.category || '')}`}
                      onClick={() => setActiveMegaCategory(null)}
                      className="mt-6 inline-flex items-center gap-1.5 font-body text-xs font-semibold text-[#702044] hover:text-[#E86A9B]"
                    >
                      Explore formulas →
                    </Link>
                  </div>
                  <div className="w-1/2 aspect-[4/3] overflow-hidden">
                    <img
                      src={currentMegaItem.featured.image}
                      alt={currentMegaItem.featured.title}
                      className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </nav>

      {/* Mobile Drawer (86% width, max 24rem, slides in from left over plum 40% scrim) */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-[200] flex bg-[#4E122D]/40 backdrop-blur-sm lg:hidden transition-opacity duration-300"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="flex h-full w-[86%] max-w-[24rem] flex-col bg-[#FFF7FB] p-6 shadow-lift animate-slide-in-right"
            style={{ animationDirection: 'normal', transform: 'none' }}
            onClick={e => e.stopPropagation()}
          >
            {/* Header: compact lockup + close button */}
            <div className="flex items-center justify-between border-b border-[#702044]/10 pb-5">
              <div className="flex items-center gap-2.5">
                <img
                  src={BRAND_ASSETS.monogram}
                  alt="Allure"
                  className="h-8 w-8 object-contain"
                />
                <img
                  src={BRAND_ASSETS.wordmark}
                  alt="ALLURE"
                  className="h-[25px] object-contain"
                />
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-full p-2 text-[#702044] hover:bg-[#FBE4EE]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Mobile Search Bar */}
            <div className="pt-4 pb-1">
              <form
                onSubmit={e => {
                  e.preventDefault();
                  if (searchQuery.trim()) {
                    navigate(`/shop?q=${encodeURIComponent(searchQuery.trim())}`);
                    setMobileMenuOpen(false);
                  }
                }}
                className="relative"
              >
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#702044]/45" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search formulas, lip tints…"
                  className="h-10 w-full rounded-full border border-[#702044]/15 bg-white pl-10 pr-4 font-body text-xs text-[#702044] focus:outline-none focus:border-[#702044]"
                />
              </form>
            </div>

            {/* Category list (Playfair 18px, hairline separators) */}
            <div className="flex-1 overflow-y-auto py-6 divide-y divide-[#702044]/10">
              {NAV_ITEMS.map(item => (
                <div key={item.label} className="py-3">
                  <Link
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`font-heading text-lg block transition-colors ${
                      item.isSale ? 'text-[#E86A9B] font-semibold' : 'text-[#702044]'
                    }`}
                  >
                    {item.label}
                  </Link>
                </div>
              ))}
            </div>

            {/* Mobile Footer Links: My account, Favorites, Help Center */}
            <div className="border-t border-[#702044]/10 pt-5 space-y-3 font-body text-sm text-[#702044]/80">
              <Link
                to={currentUser ? '/account' : '/login'}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 hover:text-[#702044]"
              >
                <UserIcon className="h-4 w-4" />
                {currentUser ? 'My Account' : 'Sign in / Register'}
              </Link>
              <Link
                to="/account/favorites"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 hover:text-[#702044]"
              >
                <Heart className="h-4 w-4" />
                Favorites ({favorites.length})
              </Link>
              <Link
                to="/help"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 hover:text-[#702044]"
              >
                Help Center & Concierge
              </Link>
              <Link
                to="/manager/login"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 text-xs text-[#702044]/50 hover:text-[#702044] pt-2"
              >
                Manager Portal →
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
