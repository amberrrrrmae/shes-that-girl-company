'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { X, Search as SearchIcon } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useSearch } from '@/context/SearchContext';
import { getProducts } from '@/lib/data';
import { Product } from '@/lib/types';
import { formatCurrency } from '@/lib/format';

const SUGGESTIONS = ['Linen dress', 'Woven tote', 'Suede mule', 'Pearl hoops'];

export function SearchOverlay() {
  const { isOpen, closeSearch } = useSearch();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setResults([]);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        closeSearch();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, closeSearch]);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      const res = await getProducts({ query, limit: 4 });
      setResults(res.items);
      setLoading(false);
    }, 150);

    return () => clearTimeout(timer);
  }, [query]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    closeSearch();
    router.push(`/shop?q=${encodeURIComponent(query.trim())}`);
  };

  const handleChipClick = (term: string) => {
    setQuery(term);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-alabaster/98 backdrop-blur-md flex flex-col overflow-y-auto animate-fade-up">
      {/* Top Bar */}
      <div className="px-5 md:px-8 py-5 border-b border-espresso/15 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BrandLogo variant="submark" theme="terracotta" className="h-4 w-auto" />
          <span className="label-xs text-terracotta tracking-[0.24em]">Search</span>
          <BrandLogo variant="alternative" theme="dark" className="h-4 w-auto inline-block -ml-0.5" />
        </div>
        <button
          onClick={closeSearch}
          className="p-1.5 text-espresso/70 hover:text-espresso"
          aria-label="Close search"
        >
          <X className="w-5 h-5" strokeWidth={1.4} />
        </button>
      </div>

      {/* Main Search Content */}
      <div className="flex-1 max-w-3xl w-full mx-auto px-5 py-12 md:py-20 flex flex-col justify-start">
        {/* Search Field */}
        <form onSubmit={handleSubmit} className="relative mb-8">
          <div className="flex items-center border-b border-espresso/30 pb-3 gap-4 focus-within:border-espresso transition-colors">
            <SearchIcon className="w-6 h-6 text-terracotta shrink-0" strokeWidth={1.4} />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="What are you looking for?"
              className="display w-full bg-transparent text-2xl md:text-4xl text-espresso placeholder:text-espresso/30 focus:outline-none"
            />
            <button
              type="submit"
              className="label-xs text-espresso hover:text-terracotta transition-colors shrink-0"
            >
              SEARCH
            </button>
          </div>
        </form>

        {/* Suggestion Chips */}
        <div className="flex flex-wrap items-center gap-2 mb-12">
          <span className="text-[11px] uppercase tracking-wider text-espresso/50 mr-2">
            Suggested:
          </span>
          {SUGGESTIONS.map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => handleChipClick(term)}
              className="border border-espresso/20 px-3 py-1 text-[11px] uppercase tracking-wider text-espresso/80 hover:border-terracotta hover:text-terracotta transition-colors bg-alabaster"
            >
              {term}
            </button>
          ))}
        </div>

        {/* Live Results */}
        {query.trim().length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-4 border-b border-espresso/15 pb-2">
              <span className="label-xs text-espresso/60">
                {loading ? 'Searching...' : `Results (${results.length})`}
              </span>
              {results.length > 0 && (
                <button
                  type="button"
                  onClick={handleSubmit}
                  className="label-xs text-terracotta hover:underline"
                >
                  View all results &rarr;
                </button>
              )}
            </div>

            {results.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-4 bg-espresso/15 gap-px border border-espresso/15">
                {results.map((product) => (
                  <Link
                    key={product.id}
                    href={`/product/${product.slug}`}
                    onClick={closeSearch}
                    className="bg-alabaster p-3 flex flex-col group hover:bg-muted/30 transition-colors"
                  >
                    <div className="aspect-[3/4] bg-muted mb-2 overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={product.images[0] || '/assets/3e16ff8dea6796e9d9ce5ba607a11905_generated_3baffef2.png'}
                        alt={product.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                      />
                    </div>
                    <span className="text-[13px] text-espresso group-hover:text-terracotta transition-colors line-clamp-1 mb-1">
                      {product.name}
                    </span>
                    <span className="text-[12px] font-medium text-espresso/70">
                      {formatCurrency(product.price)}
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              !loading && (
                <div className="py-8 text-center">
                  <p className="text-[14px] text-espresso/70">
                    Nothing matched &ldquo;{query}&rdquo;. Try a category, or browse the full collection.
                  </p>
                  <Link
                    href="/shop"
                    onClick={closeSearch}
                    className="inline-block mt-4 border border-espresso/30 px-5 py-2 text-[10px] uppercase tracking-[0.2em] hover:bg-espresso hover:text-alabaster transition-colors"
                  >
                    Browse Collection
                  </Link>
                </div>
              )
            )}
          </div>
        )}
      </div>
    </div>
  );
}
