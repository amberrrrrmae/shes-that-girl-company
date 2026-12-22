'use client';

import React from 'react';
import Link from 'next/link';

export interface BrandLogoProps {
  /**
   * - 'alternative': Just the cursive "fitte" text (without logo on top)
   * - 'submark': The dress icon symbol alone
   * - 'stacked': Submark dress on top, cursive alternative logo below
   * - 'horizontal': Submark dress beside cursive alternative logo
   */
  variant?: 'alternative' | 'submark' | 'stacked' | 'horizontal';
  /**
   * - 'dark': For light backgrounds (Alabaster #F8F5F0) -> Espresso text / Terracotta mark
   * - 'light': For dark backgrounds (Espresso #2C221E) -> Alabaster light text / Alabaster light mark
   * - 'terracotta': Terracotta accent text / Terracotta mark
   */
  theme?: 'dark' | 'light' | 'terracotta';
  className?: string;
  submarkClassName?: string;
  href?: string;
  priority?: boolean;
}

export function BrandLogo({
  variant = 'alternative',
  theme = 'dark',
  className = '',
  submarkClassName = '',
  href,
}: BrandLogoProps) {
  const isLight = theme === 'light';
  const isTerracotta = theme === 'terracotta';

  // Submark asset selection
  const submarkSrc = isLight
    ? '/assets/fitte-submark-light.png'
    : isTerracotta
    ? '/assets/fitte-submark-terracotta.png'
    : '/assets/fitte-submark-terracotta.png';

  // Alternative logo (cursive text) asset selection
  const alternativeSrc = isLight
    ? '/assets/fitte-logo-alternative-light.png'
    : isTerracotta
    ? '/assets/fitte-logo-alternative-terracotta.png'
    : '/assets/fitte-logo-alternative-espresso.png';

  let content: React.ReactNode = null;

  if (variant === 'submark') {
    content = (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={submarkSrc}
        alt="fitte dress submark"
        className={`object-contain transition-opacity ${className || 'h-7 w-auto'}`}
        draggable={false}
      />
    );
  } else if (variant === 'alternative') {
    content = (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={alternativeSrc}
        alt="fitte"
        className={`object-contain transition-opacity ${className || 'h-8 w-auto'}`}
        draggable={false}
      />
    );
  } else if (variant === 'stacked') {
    content = (
      <div className={`flex flex-col items-center justify-center gap-1.5 ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={submarkSrc}
          alt="fitte dress submark"
          className={`object-contain ${submarkClassName || 'h-5 w-auto'}`}
          draggable={false}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={alternativeSrc}
          alt="fitte"
          className="h-7 w-auto object-contain"
          draggable={false}
        />
      </div>
    );
  } else if (variant === 'horizontal') {
    content = (
      <div className={`flex items-center gap-2.5 ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={submarkSrc}
          alt="fitte dress submark"
          className={`object-contain ${submarkClassName || 'h-6 w-auto'}`}
          draggable={false}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={alternativeSrc}
          alt="fitte"
          className="h-7 w-auto object-contain"
          draggable={false}
        />
      </div>
    );
  }

  if (href) {
    return (
      <Link
        href={href}
        className="inline-flex items-center justify-center hover:opacity-85 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
        aria-label="fitte home"
      >
        {content}
      </Link>
    );
  }

  return content;
}
