'use client';

import React from 'react';
import Link from 'next/link';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';

export default function ShippingReturnsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-alabaster text-espresso">
      <Header />
      <main className="flex-1 w-full max-w-4xl mx-auto px-5 py-7 md:py-10 motion-safe:animate-fade-up">
        <div className="border-b border-espresso/15 pb-4 mb-5">
          <span className="label-xs text-terracotta block mb-1">Client Care</span>
          <h1 className="display text-3xl md:text-4xl text-espresso">
            Shipping &amp; Returns
          </h1>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 bg-espresso/15 gap-px border border-espresso/15 text-[13px] text-espresso/75 leading-relaxed">
          <section className="bg-alabaster p-5 md:p-6">
            <h2 className="label-sm text-espresso mb-2.5">Domestic Shipping (Philippines)</h2>
            <p className="mb-2.5">
              Complimentary standard shipping on orders over ₱2,500; flat rate of ₱150 below ₱2,500 nationwide.
            </p>
            <p>
              Packed in linen dust bags and dispatched from Manila within 1–2 business days (2–3 days Metro Manila, 3–5 days provincial).
            </p>
          </section>

          <section className="bg-alabaster p-5 md:p-6">
            <h2 className="label-sm text-espresso mb-2.5">Returns &amp; Exchanges</h2>
            <p className="mb-2.5">
              Accepted on unworn, unwashed items with original tags and dust bags within 14 days of delivery.
            </p>
            <p>
              Refunds return to your original payment method after inspection. Sale and archive pieces are final sale.
            </p>
          </section>
        </div>

        <div className="mt-4 p-4 border border-espresso/15 bg-espresso/[0.03] flex flex-wrap items-center justify-between gap-3 text-[12.5px]">
          <span className="text-espresso/75">
            Need help with an order? Email <span className="text-terracotta font-medium">care@shesthatgirl.co</span>
          </span>
          <Link href="/contact" className="text-[10.5px] uppercase tracking-[0.2em] border-b border-espresso/40 hover:text-terracotta hover:border-terracotta pb-0.5 transition-colors">
            Contact the studio &rarr;
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
