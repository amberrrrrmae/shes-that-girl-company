'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { BrandLogo } from '@/components/BrandLogo';

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log error to console for debugging
    console.error('fitte app error:', error);
  }, [error]);

  return (
    <div className="min-h-screen flex flex-col bg-alabaster">
      <Header />

      <main className="flex-1 flex items-center justify-center px-4 py-20">
        <div className="max-w-md w-full bg-alabaster border border-espresso/15 p-8 md:p-12 text-center">
          <BrandLogo variant="submark" theme="terracotta" className="h-8 w-auto mb-4 mx-auto" />
          <span className="label-xs text-terracotta block mb-3">Notice</span>
          <h1 className="display text-4xl md:text-5xl text-espresso mb-4">
            An unhurried pause
          </h1>
          <p className="text-[13px] text-espresso/65 leading-relaxed mb-8">
            Something unexpected occurred while presenting this piece. Our atelier team has been notified.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={() => reset()}
              className="border border-espresso bg-espresso text-alabaster px-6 py-3 text-[10px] uppercase tracking-[0.22em] font-medium hover:bg-espresso/90 transition-colors"
            >
              Try again
            </button>
            <Link
              href="/"
              className="border border-espresso/25 bg-transparent text-espresso px-6 py-3 text-[10px] uppercase tracking-[0.22em] font-medium hover:border-espresso transition-colors"
            >
              Back to storefront
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
