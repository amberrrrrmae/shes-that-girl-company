'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import * as Dialog from '@radix-ui/react-dialog';
import { X, Loader2 } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useWishlist } from '@/context/WishlistContext';
import { getProducts } from '@/lib/data';
import { Product } from '@/lib/types';
import { formatCurrency } from '@/lib/format';

export function SavedItemsDrawer() {
  const {
    savedSlugs,
    count,
    isOpen,
    isLoading,
    error,
    closeDrawer,
    reloadWishlist,
    removeFromWishlist,
  } = useWishlist();

  const [catalog, setCatalog] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [removingSlug, setRemovingSlug] = useState<string | null>(null);
  const [removeErrors, setRemoveErrors] = useState<Record<string, string>>({});

  const loadCatalog = useCallback(async () => {
    setLoadingProducts(true);
    setFetchError(null);
    try {
      const res = await getProducts({ limit: 100 });
      setCatalog(res.items);
    } catch (e) {
      setFetchError(e instanceof Error ? e.message : 'Unable to load saved items.');
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      loadCatalog();
    }
  }, [isOpen, loadCatalog]);

  const savedProducts = savedSlugs
    .map((slug) => catalog.find((p) => p.slug === slug))
    .filter((p): p is Product => Boolean(p));

  const handleRemove = async (slug: string) => {
    setRemovingSlug(slug);
    setRemoveErrors((prev) => {
      const next = { ...prev };
      delete next[slug];
      return next;
    });

    const res = await removeFromWishlist(slug);
    setRemovingSlug(null);

    if (!res.ok) {
      setRemoveErrors((prev) => ({
        ...prev,
        [slug]: res.error || 'Could not remove item.',
      }));
    }
  };

  const handleRetryAll = async () => {
    await Promise.all([reloadWishlist(), loadCatalog()]);
  };

  const showLoading = (isLoading || loadingProducts) && savedProducts.length === 0;
  const showError = Boolean(error || fetchError) && savedProducts.length === 0;
  const showEmpty = !showLoading && !showError && savedProducts.length === 0;

  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => !open && closeDrawer()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-espresso/50 backdrop-blur-sm transition-opacity motion-safe:animate-fade-in" />
        <Dialog.Content
          onCloseAutoFocus={(e) => {
            // Return focus to the header heart button
            const trigger = document.getElementById('header-wishlist-trigger');
            if (trigger) {
              e.preventDefault();
              trigger.focus();
            }
          }}
          className="fixed inset-y-0 right-0 z-50 w-[92vw] sm:w-full max-w-md bg-alabaster text-espresso shadow-2xl flex flex-col focus:outline-none motion-safe:animate-slide-in-right"
        >
          {/* Sticky Header */}
          <div className="p-5 border-b border-espresso/15 flex items-center justify-between shrink-0 bg-alabaster">
            <div className="flex items-center gap-2">
              <BrandLogo variant="submark" theme="terracotta" className="h-4 w-auto" />
              <Dialog.Title className="label-sm text-espresso font-medium">
                Saved Items ({count})
              </Dialog.Title>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                className="p-1 text-espresso/60 hover:text-espresso transition-colors active:scale-95"
                aria-label="Close saved items"
              >
                <X className="w-5 h-5" strokeWidth={1.4} />
              </button>
            </Dialog.Close>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-5">
            {showLoading ? (
              <div className="h-full flex flex-col items-center justify-center gap-3 text-espresso/60 py-12">
                <Loader2 className="w-5 h-5 animate-spin text-terracotta" strokeWidth={1.4} />
                <span className="text-[12px] uppercase tracking-[0.2em]">Loading saved items…</span>
              </div>
            ) : showError ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6">
                <p role="alert" className="display text-2xl text-espresso mb-2">
                  Couldn&apos;t load saved items
                </p>
                <p className="text-[13px] text-espresso/60 mb-5">
                  {error || fetchError}
                </p>
                <button
                  type="button"
                  onClick={handleRetryAll}
                  className="border border-espresso/40 px-6 py-2.5 text-[10px] uppercase tracking-[0.22em] text-espresso hover:bg-espresso hover:text-alabaster transition-colors"
                >
                  Retry
                </button>
              </div>
            ) : showEmpty ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-8">
                <BrandLogo variant="submark" theme="terracotta" className="h-11 w-auto mb-4 opacity-90" />
                <h3 className="display text-2xl text-espresso mb-2">
                  No saved items yet
                </h3>
                <p className="text-[13px] text-espresso/60 mb-6">
                  Tap the heart on any piece to keep it close for later.
                </p>
                <button
                  type="button"
                  onClick={closeDrawer}
                  className="inline-flex items-center justify-center border border-espresso/40 px-6 py-2.5 text-[10px] uppercase tracking-[0.22em] text-espresso hover:bg-espresso hover:text-alabaster active:scale-[0.98] transition-all"
                >
                  Continue shopping
                </button>
              </div>
            ) : (
              <div className="divide-y divide-espresso/10">
                {savedProducts.map((product) => {
                  const rowError = removeErrors[product.slug];
                  const isRemoving = removingSlug === product.slug;
                  return (
                    <div key={product.slug} className="py-4 first:pt-0 last:pb-0">
                      <div className="flex gap-3.5 items-start">
                        <Link
                          href={`/product/${product.slug}`}
                          onClick={closeDrawer}
                          className="w-[72px] aspect-[3/4] bg-muted shrink-0 overflow-hidden group"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={
                              product.images[0] ||
                              '/assets/3e16ff8dea6796e9d9ce5ba607a11905_generated_3baffef2.png'
                            }
                            alt={product.name}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        </Link>

                        <div className="flex-1 min-w-0 flex flex-col justify-between min-h-[96px]">
                          <div>
                            <Link
                              href={`/product/${product.slug}`}
                              onClick={closeDrawer}
                              className="text-[13.5px] font-medium text-espresso hover:text-terracotta transition-colors leading-snug block truncate"
                            >
                              {product.name}
                            </Link>
                            <p className="text-[13px] text-espresso/80 tabular-nums mt-1">
                              {formatCurrency(product.price)}
                            </p>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-3">
                            <Link
                              href={`/product/${product.slug}`}
                              onClick={closeDrawer}
                              className="text-[10px] uppercase tracking-[0.2em] text-espresso/60 hover:text-terracotta underline underline-offset-4 transition-colors"
                            >
                              View piece
                            </Link>
                            <button
                              type="button"
                              disabled={isRemoving}
                              onClick={() => handleRemove(product.slug)}
                              className="text-[10px] uppercase tracking-[0.2em] text-espresso/65 hover:text-terracotta disabled:opacity-50 inline-flex items-center gap-1 transition-colors"
                            >
                              {isRemoving && <Loader2 className="w-3 h-3 animate-spin" />}
                              <span>Remove</span>
                            </button>
                          </div>
                        </div>
                      </div>

                      {rowError && (
                        <div
                          role="alert"
                          className="mt-2 flex items-center justify-between gap-2 text-[11px] text-red-800 bg-red-50/80 border border-red-200 px-2.5 py-1.5"
                        >
                          <span className="truncate">{rowError}</span>
                          <button
                            type="button"
                            onClick={() => handleRemove(product.slug)}
                            className="uppercase tracking-wider underline shrink-0"
                          >
                            Retry
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
