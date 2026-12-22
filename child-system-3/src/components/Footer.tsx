'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Check, Loader2 } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { subscribeNewsletter } from '@/lib/data';

export function Footer() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const trimmed = email.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!trimmed || !emailRegex.test(trimmed)) {
      setErrorMsg('Please try a valid email address.');
      return;
    }
    setLoading(true);
    try {
      await subscribeNewsletter(trimmed, 'footer');
      setSubscribed(true);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to join right now. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const [currentYear, setCurrentYear] = useState(2026);

  useEffect(() => {
    setCurrentYear(new Date().getFullYear());
  }, []);

  return (
    <footer className="bg-espresso text-alabaster border-t border-espresso/15">
      {/* 4-Column Grid with gap-px hairlines */}
      <div className="grid grid-cols-1 md:grid-cols-[1.4fr_1fr_1fr_1fr] bg-alabaster/15 gap-px">
        {/* Col 1: Newsletter */}
        <div className="bg-espresso px-5 py-7 md:px-7 md:py-10 flex flex-col justify-between">
          <div>
            <span className="label-xs text-terracotta mb-1.5 block">The list</span>
            <h2 className="display text-2xl md:text-3xl leading-tight mb-4">
              First look at every drop, before it sells out.
            </h2>

            {subscribed ? (
              <div className="flex items-center gap-2 py-2.5 text-terracotta motion-safe:animate-fade-up">
                <Check className="w-5 h-5" strokeWidth={1.4} />
                <span className="text-[14px]">You&apos;re on the list</span>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="relative mb-4">
                <div className="flex items-center border-b border-alabaster/30 focus-within:border-terracotta transition-colors py-2">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    placeholder="Enter your email"
                    aria-label="Email address for The List newsletter"
                    aria-invalid={!!errorMsg}
                    disabled={loading}
                    className="w-full bg-transparent text-[13px] text-alabaster placeholder:text-alabaster/40 focus:outline-none disabled:opacity-60"
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="p-1 text-alabaster/70 hover:text-terracotta transition-colors disabled:opacity-50"
                    aria-label="Subscribe to The List"
                  >
                    {loading ? (
                      <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.4} />
                    ) : (
                      <ArrowRight className="w-4 h-4" strokeWidth={1.4} />
                    )}
                  </button>
                </div>
                {errorMsg && (
                  <p role="alert" className="text-[11px] text-[#E6B8BE] mt-2">
                    {errorMsg}
                  </p>
                )}
              </form>
            )}

            <p className="text-[11px] text-alabaster/50 leading-relaxed">
              Members get early access, restock alerts and complimentary shipping on every order over ₱2,500.
            </p>
          </div>
        </div>

        {/* Col 2: Shop */}
        <div className="bg-espresso px-5 py-7 md:px-7 md:py-10">
          <p className="label-xs text-alabaster/45 mb-4">Shop</p>
          <ul className="flex flex-col gap-2 text-[13px] text-alabaster/85">
            <li>
              <Link href="/shop?collection=new" className="hover:text-terracotta transition-colors">
                New in
              </Link>
            </li>
            <li>
              <Link href="/shop?category=clothing" className="hover:text-terracotta transition-colors">
                Clothing
              </Link>
            </li>
            <li>
              <Link href="/shop?category=bottoms" className="hover:text-terracotta transition-colors">
                Bottoms
              </Link>
            </li>
            <li>
              <Link href="/shop?category=bags" className="hover:text-terracotta transition-colors">
                Bags
              </Link>
            </li>
            <li>
              <Link href="/shop?category=footwear" className="hover:text-terracotta transition-colors">
                Footwear
              </Link>
            </li>
            <li>
              <Link href="/shop?category=jewelry" className="hover:text-terracotta transition-colors">
                Jewelry
              </Link>
            </li>
          </ul>
        </div>

        {/* Col 3: House */}
        <div className="bg-espresso px-5 py-7 md:px-7 md:py-10">
          <p className="label-xs text-alabaster/45 mb-4">House</p>
          <ul className="flex flex-col gap-2 text-[13px] text-alabaster/85">
            <li>
              <Link href="/about" className="hover:text-terracotta transition-colors">
                Our story
              </Link>
            </li>
            <li>
              <Link href="/account" className="hover:text-terracotta transition-colors">
                My account
              </Link>
            </li>
          </ul>
        </div>

        {/* Col 4: Client Care */}
        <div className="bg-espresso px-5 py-7 md:px-7 md:py-10">
          <p className="label-xs text-alabaster/45 mb-4">Client care</p>
          <ul className="flex flex-col gap-2 text-[13px] text-alabaster/85">
            <li>
              <Link href="/shipping-returns" className="hover:text-terracotta transition-colors">
                Shipping &amp; returns
              </Link>
            </li>
            <li>
              <Link href="/size-guide" className="hover:text-terracotta transition-colors">
                Size guide
              </Link>
            </li>
            <li>
              <Link href="/care-instructions" className="hover:text-terracotta transition-colors">
                Care instructions
              </Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-terracotta transition-colors">
                Contact the studio
              </Link>
            </li>
          </ul>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-alabaster/15 px-5 py-6 md:px-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-espresso">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-espresso border border-alabaster/20 flex items-center justify-center p-2 relative shrink-0">
            <BrandLogo variant="submark" theme="light" className="h-9 w-auto" />
          </div>
          <div>
            <BrandLogo variant="alternative" theme="light" className="h-6 w-auto mb-1.5" />
            <span className="text-[10px] tracking-[0.2em] uppercase text-alabaster/50 block">
              Curated boutique essentials
            </span>
          </div>
        </div>

        <p className="text-[10px] uppercase tracking-[0.18em] text-alabaster/45">
          &copy; {currentYear} fitte &middot; a She&apos;s That Girl Co. brand &middot; Manila, Philippines
        </p>
      </div>
    </footer>
  );
}
