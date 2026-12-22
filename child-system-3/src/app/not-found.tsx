import React from 'react';
import Link from 'next/link';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { BrandLogo } from '@/components/BrandLogo';

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col bg-alabaster">
      <Header />

      <main className="flex-1 flex items-center justify-center px-4 py-20">
        <div className="max-w-md w-full bg-alabaster border border-espresso/15 p-8 md:p-12 text-center">
          <BrandLogo variant="stacked" theme="dark" className="mb-6 mx-auto" submarkClassName="h-7 w-auto" />
          <span className="label-xs text-terracotta block mb-3">404 &middot; Not Found</span>
          <h1 className="display text-4xl md:text-5xl text-espresso mb-4">
            Nothing here yet
          </h1>
          <p className="text-[13px] text-espresso/65 leading-relaxed mb-8">
            The page you are looking for has been archived, moved, or never existed in our collection.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href="/shop"
              className="border border-espresso bg-espresso text-alabaster px-6 py-3 text-[10px] uppercase tracking-[0.22em] font-medium hover:bg-espresso/90 transition-colors"
            >
              Back to the collection
            </Link>
            <Link
              href="/"
              className="border border-espresso/25 bg-transparent text-espresso px-6 py-3 text-[10px] uppercase tracking-[0.22em] font-medium hover:border-espresso transition-colors"
            >
              Home
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
