'use client';

import React, { useState } from 'react';
import { usePathname } from 'next/navigation';
import { BrandLogo } from './BrandLogo';

export function BrandCornerBadge() {
  const pathname = usePathname();
  const [hovered, setHovered] = useState(false);

  // If in studio, keep corner clean
  if (pathname.startsWith('/studio')) return null;

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <aside
      aria-label="fitte submark badge"
      className="fixed bottom-4 left-4 z-40 flex items-center select-none"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <button
        type="button"
        onClick={scrollToTop}
        className="group relative flex items-center bg-espresso text-alabaster border border-alabaster/25 rounded-full p-2.5 shadow-[0_8px_20px_rgba(44,34,30,0.35)] hover:border-terracotta/60 hover:shadow-[0_10px_24px_rgba(44,34,30,0.45)] transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-terracotta"
        aria-label="fitte boutique atelier - Back to top"
      >
        {/* Submark Dress Icon in terracotta */}
        <div className="w-5 h-5 flex items-center justify-center shrink-0">
          <BrandLogo
            variant="submark"
            theme="terracotta"
            className="h-4.5 w-auto object-contain transition-transform duration-300 group-hover:scale-110"
          />
        </div>

        {/* Expandable Label on Hover */}
        <div
          className={`overflow-hidden transition-all duration-300 ease-out flex items-center ${
            hovered ? 'max-w-[140px] ml-2 opacity-100' : 'max-w-0 ml-0 opacity-0'
          }`}
        >
          <span className="text-[10px] uppercase tracking-[0.2em] text-alabaster/90 whitespace-nowrap font-medium pr-1.5">
            fitte &middot; Manila
          </span>
        </div>
      </button>
    </aside>
  );
}
