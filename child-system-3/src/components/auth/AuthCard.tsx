'use client';

import React from 'react';
import Link from 'next/link';
import { BrandLogo } from '@/components/BrandLogo';

interface AuthCardProps {
  title: string;
  subtitle: string;
  icon?: React.ReactNode;
  error?: string | null;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export function AuthCard({
  title,
  subtitle,
  icon,
  error,
  children,
  footer
}: AuthCardProps) {
  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden bg-alabaster flex flex-col justify-center items-center px-4 py-4 select-none">
      {/* Brand Wordmark linking home */}
      <div className="mb-4 flex flex-col items-center">
        <BrandLogo
          variant="horizontal"
          theme="dark"
          href="/"
          className="gap-2.5"
          submarkClassName="h-6 w-auto"
        />
      </div>

      <div className="w-full max-w-md bg-alabaster border border-espresso/15 p-5 md:p-6 shadow-sm flex flex-col animate-fade-up">
        {/* Compact Icon Tile + Title */}
        <div className="flex items-center gap-3 mb-2">
          <div className="w-8 h-8 bg-espresso border border-espresso/20 flex items-center justify-center text-alabaster shrink-0">
            {icon || <BrandLogo variant="submark" theme="light" className="h-4 w-auto" />}
          </div>
          <h1 className="display text-2xl md:text-[28px] font-semibold text-espresso leading-tight">
            {title}
          </h1>
        </div>
        <p className="text-[12.5px] text-espresso/60 mb-4 leading-relaxed">
          {subtitle}
        </p>

        {/* Error Banner */}
        {error && (
          <div
            role="alert"
            className="mb-3.5 p-2.5 bg-red-50/80 border border-red-300 text-[12px] text-red-900 leading-normal"
          >
            {error}
          </div>
        )}

        {children}

        {footer && (
          <div className="border-t border-espresso/15 mt-4 pt-3.5 text-center text-[12px] text-espresso/60">
            {footer}
          </div>
        )}
      </div>

      <p className="text-[10px] uppercase tracking-[0.2em] text-espresso/45 mt-4">
        a She&apos;s That Girl Co. brand &middot; Manila
      </p>
    </div>
  );
}
