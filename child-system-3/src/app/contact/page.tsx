'use client';

import React, { useState } from 'react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';

export default function ContactPage() {
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-alabaster">
      <Header />
      <main className="flex-1 w-full max-w-4xl mx-auto px-5 py-7 md:py-10 motion-safe:animate-fade-up">
        <div className="border-b border-espresso/15 pb-4 mb-5">
          <span className="label-xs text-terracotta block mb-1">Concierge</span>
          <h1 className="display text-3xl md:text-4xl text-espresso">
            Contact the Studio
          </h1>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
          <div>
            <p className="text-[13px] text-espresso/70 leading-relaxed mb-6">
              Our studio concierge is available Monday to Friday from 9am to 6pm Philippine Time. We reply to all inquiries within one business day.
            </p>

            <div className="space-y-4 text-[13px] border-t border-espresso/15 pt-6">
              <div>
                <span className="label-xs text-espresso/50 block mb-0.5">Email</span>
                <span className="text-espresso font-medium">care@shesthatgirl.co</span>
              </div>
              <div>
                <span className="label-xs text-espresso/50 block mb-0.5">Studio Location</span>
                <span className="text-espresso font-medium block">Atelier fitte</span>
                <span className="text-espresso/70">Legaspi Village, Makati City, Metro Manila</span>
              </div>
            </div>
          </div>

          <div>
            {submitted ? (
              <div className="p-6 bg-terracotta/10 border border-terracotta/30 text-terracotta text-[13px]">
                Thank you for your message. An atelier representative will be in touch shortly.
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div>
                  <label className="label-xs text-espresso/60 block mb-1">Your Name</label>
                  <input
                    type="text"
                    required
                    placeholder="Camille Reyes"
                    className="w-full h-11 border border-espresso/25 bg-transparent px-3 text-[13px] text-espresso focus:outline-none focus:border-espresso"
                  />
                </div>
                <div>
                  <label className="label-xs text-espresso/60 block mb-1">Email</label>
                  <input
                    type="email"
                    required
                    placeholder="camille@example.com"
                    className="w-full h-11 border border-espresso/25 bg-transparent px-3 text-[13px] text-espresso focus:outline-none focus:border-espresso"
                  />
                </div>
                <div>
                  <label className="label-xs text-espresso/60 block mb-1">Message</label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Inquiry regarding fit, order status, or styling..."
                    className="w-full border border-espresso/25 bg-transparent p-3 text-[13px] text-espresso focus:outline-none focus:border-espresso"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full h-11 bg-espresso text-alabaster text-[10px] uppercase tracking-[0.24em] font-medium hover:bg-terracotta active:scale-[0.98] transition-all duration-150"
                >
                  Send message
                </button>
              </form>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
