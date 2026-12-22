'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';

const CARE_SECTIONS = [
  {
    id: 'linen',
    title: 'Washed Linen',
    intro: 'A resilient natural fiber that softens with wear and washing.',
    bullets: [
      'Machine wash cold on a gentle cycle with a mild eco-detergent.',
      'Avoid bleach or optical brighteners which weaken fibers.',
      'Line dry in the shade to preserve texture, or tumble dry low for a relaxed finish.',
      'Steam gently while damp if a crisp surface is desired.',
    ],
  },
  {
    id: 'leather',
    title: 'Vegetable-Tanned Leather & Suede',
    intro: 'Develops an intentional personal patina over time.',
    bullets: [
      'Protect from prolonged rain and moisture; blot dry with an absorbent cloth immediately.',
      'Store in the provided breathable cotton dust bag when not in use.',
      'Treat calfskin periodically with a neutral leather balm.',
    ],
  },
  {
    id: 'jewelry',
    title: 'Baroque Pearls & 14k Gold-Fill',
    intro: 'Keep luminous between wears with simple daily care.',
    bullets: [
      'Keep away from direct perfume, hairsprays, and harsh chemicals.',
      'Gently wipe with a soft microfiber cloth after wear before storing.',
    ],
  },
];

export default function CareInstructionsPage() {
  const [openId, setOpenId] = useState<string>('linen');

  return (
    <div className="min-h-screen flex flex-col bg-alabaster text-espresso">
      <Header />
      <main className="flex-1 w-full max-w-4xl mx-auto px-5 py-7 md:py-10 motion-safe:animate-fade-up">
        <div className="border-b border-espresso/15 pb-4 mb-5">
          <span className="label-xs text-terracotta block mb-1">Garment Longevity</span>
          <h1 className="display text-3xl md:text-4xl text-espresso">
            Care Instructions
          </h1>
        </div>

        <div className="border border-espresso/15 divide-y divide-espresso/15">
          {CARE_SECTIONS.map((sec) => {
            const isOpen = openId === sec.id;
            return (
              <div key={sec.id}>
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? '' : sec.id)}
                  aria-expanded={isOpen}
                  className="w-full px-5 py-3.5 flex items-center justify-between text-left bg-alabaster hover:bg-espresso/[0.03] transition-colors"
                >
                  <span className="label-sm text-espresso">{sec.title}</span>
                  <ChevronDown className={`w-4 h-4 text-espresso/60 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} strokeWidth={1.4} />
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 text-[13px] text-espresso/75 leading-relaxed motion-safe:animate-fade-in">
                    <p className="mb-2">{sec.intro}</p>
                    <ul className="list-disc pl-5 space-y-1 text-espresso/70">
                      {sec.bullets.map((b) => (
                        <li key={b}>{b}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </main>
      <Footer />
    </div>
  );
}
