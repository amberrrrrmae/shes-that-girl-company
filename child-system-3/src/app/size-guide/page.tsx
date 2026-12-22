'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';

export default function SizeGuidePage() {
  const [openSection, setOpenSection] = useState<'apparel' | 'footwear' | 'fit'>('apparel');

  return (
    <div className="min-h-screen flex flex-col bg-alabaster text-espresso">
      <Header />
      <main className="flex-1 w-full max-w-4xl mx-auto px-5 py-7 md:py-10 motion-safe:animate-fade-up">
        <div className="border-b border-espresso/15 pb-4 mb-5">
          <span className="label-xs text-terracotta block mb-1">Measurements</span>
          <h1 className="display text-3xl md:text-4xl text-espresso mb-1.5">
            Size Guide
          </h1>
          <p className="text-[13px] text-espresso/65 leading-relaxed">
            Measurements in centimetres (cm). Take your usual size for a tailored line, or size up for a relaxed drape.
          </p>
        </div>

        <div className="border border-espresso/15 divide-y divide-espresso/15">
          {/* Apparel Accordion */}
          <div>
            <button
              type="button"
              onClick={() => setOpenSection(openSection === 'apparel' ? 'footwear' : 'apparel')}
              aria-expanded={openSection === 'apparel'}
              className="w-full px-5 py-3.5 flex items-center justify-between text-left bg-alabaster hover:bg-espresso/[0.03] transition-colors"
            >
              <span className="label-sm text-espresso">Clothing &amp; Bottoms (XS–XL, cm)</span>
              <ChevronDown className={`w-4 h-4 text-espresso/60 transition-transform duration-200 ${openSection === 'apparel' ? 'rotate-180' : ''}`} strokeWidth={1.4} />
            </button>
            {openSection === 'apparel' && (
              <div className="px-5 pb-5 motion-safe:animate-fade-in overflow-x-auto">
                <table className="w-full text-left text-[13px] border border-espresso/15 border-collapse">
                  <thead>
                    <tr className="border-b border-espresso/15 bg-espresso/5 text-espresso label-xs">
                      <th className="p-2.5 border-r border-espresso/15">Size</th>
                      <th className="p-2.5 border-r border-espresso/15">Bust</th>
                      <th className="p-2.5 border-r border-espresso/15">Waist</th>
                      <th className="p-2.5">Hip</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-espresso/15 text-espresso/80">
                    <tr><td className="p-2.5 font-medium border-r border-espresso/15">XS</td><td className="p-2.5 border-r border-espresso/15">80</td><td className="p-2.5 border-r border-espresso/15">62</td><td className="p-2.5">88</td></tr>
                    <tr><td className="p-2.5 font-medium border-r border-espresso/15">S</td><td className="p-2.5 border-r border-espresso/15">84</td><td className="p-2.5 border-r border-espresso/15">66</td><td className="p-2.5">92</td></tr>
                    <tr><td className="p-2.5 font-medium border-r border-espresso/15">M</td><td className="p-2.5 border-r border-espresso/15">88</td><td className="p-2.5 border-r border-espresso/15">70</td><td className="p-2.5">96</td></tr>
                    <tr><td className="p-2.5 font-medium border-r border-espresso/15">L</td><td className="p-2.5 border-r border-espresso/15">94</td><td className="p-2.5 border-r border-espresso/15">76</td><td className="p-2.5">102</td></tr>
                    <tr><td className="p-2.5 font-medium border-r border-espresso/15">XL</td><td className="p-2.5 border-r border-espresso/15">100</td><td className="p-2.5 border-r border-espresso/15">82</td><td className="p-2.5">108</td></tr>
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Footwear Accordion */}
          <div>
            <button
              type="button"
              onClick={() => setOpenSection('footwear')}
              aria-expanded={openSection === 'footwear'}
              className="w-full px-5 py-3.5 flex items-center justify-between text-left bg-alabaster hover:bg-espresso/[0.03] transition-colors"
            >
              <span className="label-sm text-espresso">Footwear Conversions (EU 36–41)</span>
              <ChevronDown className={`w-4 h-4 text-espresso/60 transition-transform duration-200 ${openSection === 'footwear' ? 'rotate-180' : ''}`} strokeWidth={1.4} />
            </button>
            {openSection === 'footwear' && (
              <div className="px-5 pb-5 text-[13px] text-espresso/75 leading-relaxed motion-safe:animate-fade-in">
                Mules and ballet flats are crafted in European sizing (36–41) and fit true to size. If you are between sizes or have wider feet, size up to the next full EU size.
              </div>
            )}
          </div>

          {/* Fit Notes */}
          <div>
            <button
              type="button"
              onClick={() => setOpenSection('fit')}
              aria-expanded={openSection === 'fit'}
              className="w-full px-5 py-3.5 flex items-center justify-between text-left bg-alabaster hover:bg-espresso/[0.03] transition-colors"
            >
              <span className="label-sm text-espresso">Bags &amp; Jewelry Sizing</span>
              <ChevronDown className={`w-4 h-4 text-espresso/60 transition-transform duration-200 ${openSection === 'fit' ? 'rotate-180' : ''}`} strokeWidth={1.4} />
            </button>
            {openSection === 'fit' && (
              <div className="px-5 pb-5 text-[13px] text-espresso/75 leading-relaxed motion-safe:animate-fade-in">
                All bags and jewelry pieces are offered in One Size. Necklace chains include an adjustable extender clasp; pearl hoops feature a 15mm diameter.
              </div>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
