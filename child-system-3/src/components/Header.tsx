'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { Search, User as UserIcon, Heart, ShoppingBag, Menu, X } from 'lucide-react';
import * as Dialog from '@radix-ui/react-dialog';
import { AnnouncementBar } from './AnnouncementBar';
import { BrandLogo } from './BrandLogo';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import { useAuth } from '@/context/AuthContext';
import { useSearch } from '@/context/SearchContext';

const CATEGORIES = [
  { slug: 'clothing', label: 'Clothing', blurb: 'Dresses, blouses & knits' },
  { slug: 'bottoms', label: 'Bottoms', blurb: 'Trousers & skirts' },
  { slug: 'bags', label: 'Bags', blurb: 'Woven & leather' },
  { slug: 'footwear', label: 'Footwear', blurb: 'Mules & flats' },
  { slug: 'jewelry', label: 'Jewelry', blurb: 'Pearls & fine chains' }
];

function DesktopNavLinks({
  hoveredCategory,
  setHoveredCategory,
}: {
  hoveredCategory: string | null;
  setHoveredCategory: (slug: string | null) => void;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeCategory = pathname === '/shop' ? (searchParams.get('category') || '').toLowerCase() : '';
  const activeCollection = pathname === '/shop' ? (searchParams.get('collection') || '').toLowerCase() : '';
  const isNewActive = activeCollection === 'new' && !activeCategory;
  const isStoryActive = pathname === '/about';

  return (
    <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6">
      <Link
        href="/shop?collection=new"
        aria-current={isNewActive ? 'page' : undefined}
        className={`nav-underline label-xs py-2 transition-colors active:opacity-75 ${isNewActive ? 'text-terracotta font-semibold' : 'text-espresso/80 hover:text-terracotta'}`}
      >
        New in
      </Link>

      {CATEGORIES.map((cat) => {
        const isCatActive = activeCategory === cat.slug;
        return (
          <div
            key={cat.slug}
            className="relative"
            onMouseEnter={() => setHoveredCategory(cat.slug)}
            onMouseLeave={() => setHoveredCategory(null)}
          >
            <Link
              href={`/shop?category=${cat.slug}`}
              aria-current={isCatActive ? 'page' : undefined}
              className={`nav-underline label-xs transition-colors inline-block py-2 active:opacity-75 ${isCatActive ? 'text-terracotta font-semibold' : 'text-espresso/80 hover:text-terracotta'}`}
            >
              {cat.label}
            </Link>

            <div
              className={`absolute top-full left-0 w-64 border border-espresso/15 bg-alabaster p-5 shadow-[0_24px_48px_-32px_rgba(44,34,30,0.5)] transition-all duration-200 z-50 pointer-events-auto ${
                hoveredCategory === cat.slug
                  ? 'opacity-100 translate-y-0 visible pointer-events-auto'
                  : 'opacity-0 translate-y-1 invisible pointer-events-none'
              }`}
            >
              <p className="label-xs text-terracotta mb-3">{cat.blurb}</p>
              <div className="flex flex-col gap-2.5">
                <Link
                  href={`/shop?category=${cat.slug}`}
                  className="text-[13px] text-espresso/80 hover:text-terracotta transition-colors"
                  onClick={() => setHoveredCategory(null)}
                >
                  Shop all {cat.label.toLowerCase()}
                </Link>
                <Link
                  href={`/shop?category=${cat.slug}&sort=new`}
                  className="text-[13px] text-espresso/80 hover:text-terracotta transition-colors"
                  onClick={() => setHoveredCategory(null)}
                >
                  Just arrived
                </Link>
                <Link
                  href={`/shop?category=${cat.slug}&sort=price-asc`}
                  className="text-[13px] text-espresso/80 hover:text-terracotta transition-colors"
                  onClick={() => setHoveredCategory(null)}
                >
                  Under ₱3,000
                </Link>
              </div>
            </div>
          </div>
        );
      })}

      <Link
        href="/about"
        aria-current={isStoryActive ? 'page' : undefined}
        className={`nav-underline label-xs py-2 transition-colors active:opacity-75 ${isStoryActive ? 'text-terracotta font-semibold' : 'text-espresso/80 hover:text-terracotta'}`}
      >
        Our story
      </Link>
    </nav>
  );
}

export function Header() {
  const { itemCount, openDrawer, closeDrawer: closeCartDrawer } = useCart();
  const {
    count: wishlistCount,
    openDrawer: openWishlistDrawer,
    closeDrawer: closeWishlistDrawer,
  } = useWishlist();
  const { user, openSignIn } = useAuth();
  const { openSearch } = useSearch();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);

  return (
    <header className="sticky top-0 z-40 bg-alabaster/95 backdrop-blur-md border-b border-espresso/15">
      <AnnouncementBar />

      <div className="h-[68px] px-4 md:px-6 grid grid-cols-[1fr_auto_1fr] items-center">
        {/* Left: Desktop Navigation & Mobile Hamburger */}
        <div className="flex items-center">
          {/* Mobile hamburger */}
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="md:hidden p-2 -ml-2 text-espresso/80 hover:text-espresso"
            aria-label="Open mobile navigation"
          >
            <Menu className="w-5 h-5" strokeWidth={1.4} />
          </button>

          {/* Desktop Left Nav */}
          <Suspense fallback={<div className="hidden md:flex w-64" />}>
            <DesktopNavLinks
              hoveredCategory={hoveredCategory}
              setHoveredCategory={setHoveredCategory}
            />
          </Suspense>
        </div>

        {/* Center: Brand Alternative Logo */}
        <div className="flex items-center justify-center">
          <BrandLogo
            variant="alternative"
            theme="dark"
            href="/"
            className="h-8 md:h-[34px] w-auto max-w-[140px] md:max-w-[170px]"
          />
        </div>

        {/* Right: Actions */}
        <div className="flex items-center justify-end gap-3 md:gap-4">
          {/* Search Trigger */}
          <button
            onClick={openSearch}
            className="p-1.5 text-espresso/80 hover:text-terracotta transition-all duration-150 active:scale-95"
            aria-label="Search collection"
          >
            <Search className="w-5 h-5" strokeWidth={1.4} />
          </button>

          {/* Account Icon (Hidden < sm) */}
          <div className="hidden sm:block">
            {user ? (
              <Link
                href="/account"
                className="p-1.5 text-espresso/80 hover:text-terracotta transition-colors flex items-center"
                aria-label="My Account"
              >
                <UserIcon className="w-5 h-5" strokeWidth={1.4} />
              </Link>
            ) : (
              <button
                onClick={() => openSignIn('customer')}
                className="p-1.5 text-espresso/80 hover:text-terracotta transition-colors flex items-center"
                aria-label="Sign in"
              >
                <UserIcon className="w-5 h-5" strokeWidth={1.4} />
              </button>
            )}
          </div>

          {/* Wishlist Heart — opens Saved Items right-side drawer */}
          <button
            id="header-wishlist-trigger"
            type="button"
            onClick={() => {
              closeCartDrawer();
              openWishlistDrawer();
            }}
            className="relative p-1.5 text-espresso/80 hover:text-terracotta active:scale-95 transition-all duration-150"
            aria-label="Open saved items"
          >
            <Heart className="w-5 h-5" strokeWidth={1.4} />
            {wishlistCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-terracotta text-alabaster rounded-full text-[9px] font-medium flex items-center justify-center leading-none">
                {wishlistCount}
              </span>
            )}
          </button>

          {/* Cart Bag */}
          <button
            type="button"
            onClick={() => {
              closeWishlistDrawer();
              openDrawer();
            }}
            className="relative p-1.5 text-espresso/80 hover:text-terracotta active:scale-95 transition-all duration-150"
            aria-label="Open bag"
          >
            <ShoppingBag className="w-5 h-5" strokeWidth={1.4} />
            {itemCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-terracotta text-alabaster rounded-full text-[9px] font-medium flex items-center justify-center leading-none">
                {itemCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer (Left Sheet 86vw max-w-sm) */}
      <Dialog.Root open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-espresso/50 backdrop-blur-sm transition-opacity" />
          <Dialog.Content className="fixed inset-y-0 left-0 z-50 w-[86vw] max-w-sm bg-alabaster shadow-2xl flex flex-col focus:outline-none overflow-y-auto motion-safe:animate-slide-in-left">
            <Dialog.Title className="sr-only">Mobile navigation menu</Dialog.Title>
            <div className="p-5 border-b border-espresso/15 flex items-center justify-between">
              <BrandLogo
                variant="horizontal"
                theme="dark"
                href="/"
                className="h-7 w-auto"
                submarkClassName="h-5 w-auto"
              />
              <Dialog.Close asChild>
                <button className="p-1.5 text-espresso/70 hover:text-espresso" aria-label="Close menu">
                  <X className="w-5 h-5" strokeWidth={1.4} />
                </button>
              </Dialog.Close>
            </div>

            <div className="flex-1 flex flex-col divide-y divide-espresso/15">
              <Link
                href="/shop?collection=new"
                className="px-5 py-4 label-xs text-espresso hover:text-terracotta transition-colors flex items-center justify-between"
                onClick={() => setMobileMenuOpen(false)}
              >
                <span>New in</span>
                <span className="text-[11px] text-muted-foreground font-normal normal-case">Just arrived</span>
              </Link>

              {CATEGORIES.map((cat) => (
                <Link
                  key={cat.slug}
                  href={`/shop?category=${cat.slug}`}
                  className="px-5 py-4 label-xs text-espresso hover:text-terracotta transition-colors flex items-center justify-between"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <span>{cat.label}</span>
                  <span className="text-[11px] text-muted-foreground font-normal normal-case">{cat.blurb}</span>
                </Link>
              ))}

              <Link
                href="/about"
                className="px-5 py-4 label-xs text-espresso hover:text-terracotta transition-colors"
                onClick={() => setMobileMenuOpen(false)}
              >
                Our story
              </Link>

              {user ? (
                <Link
                  href="/account"
                  className="px-5 py-4 label-xs text-espresso hover:text-terracotta transition-colors"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  My account ({user.name})
                </Link>
              ) : (
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openSignIn('customer');
                  }}
                  className="px-5 py-4 label-xs text-left text-espresso hover:text-terracotta transition-colors"
                >
                  Sign in
                </button>
              )}

              <Link
                href="/studio"
                className="px-5 py-4 label-xs text-terracotta hover:underline font-semibold"
                onClick={() => setMobileMenuOpen(false)}
              >
                Manager studio
              </Link>
            </div>

            <div className="p-5 border-t border-espresso/15 text-[11px] text-espresso/50">
              fitte is a She&apos;s That Girl Co. brand
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </header>
  );
}
