import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';

export const metadata: Metadata = {
  title: 'Our Story · fitte',
  description: 'The pieces you reach for without thinking — fitte is a curated boutique of softly structured essentials.',
};

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#2C211D] text-[#F5EDE3]">
      <Header />

      <main className="flex-1 bg-[#2C211D] text-[#F5EDE3]">
        {/* Unified Desktop Spread (Photo + Espresso Story Panel) & Editorial Mobile Flow */}
        <section className="grid grid-cols-1 lg:grid-cols-2 items-stretch">
          {/* Desktop Left Photo — fills frame cleanly, zero strip or gap */}
          <div className="hidden lg:block relative w-full min-h-[480px] overflow-hidden bg-[#2C211D] motion-safe:animate-fade-in">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/0c6e3b7423dce7dbd9e2e4168db6fca9_generated_5aa5cf7d.png"
              alt="Hands folding washed terracotta linen on a warm wooden atelier table"
              className="absolute inset-0 w-full h-full object-cover object-center motion-safe:transition-transform motion-safe:duration-[1200ms] motion-safe:ease-out hover:scale-[1.03]"
            />
          </div>

          {/* Story Panel (Espresso #2C211D, Soft Ivory #F5EDE3) */}
          <div className="bg-[#2C211D] px-5 py-8 sm:px-8 md:px-12 lg:px-14 lg:py-12 flex flex-col justify-center">
            <div className="max-w-lg w-full mx-auto lg:mx-0">
              <span className="label-xs text-terracotta block mb-2.5 motion-safe:animate-fade-up">
                OUR STORY
              </span>

              <h1 className="display text-4xl sm:text-5xl lg:text-[50px] text-[#F5EDE3] leading-[0.98] mb-5 motion-safe:animate-fade-up [animation-delay:60ms]">
                The pieces you reach for without thinking
              </h1>

              <p className="text-[14.5px] md:text-[15px] text-[#F5EDE3]/85 leading-[1.72] mb-5 motion-safe:animate-fade-up [animation-delay:110ms]">
                There&apos;s a moment just before you leave the house when an outfit becomes yours. You tuck in the shirt. You slip on the earrings. You reach for the bag that already knows the weight of your keys. When the pieces are right, you stop thinking about what you&apos;re wearing and get on with wherever you&apos;re going.
              </p>

              {/* Mobile Inline Editorial Photo — sits naturally between opening and rest of story */}
              <div className="lg:hidden relative w-full aspect-[4/3] overflow-hidden bg-[#2C211D] mb-5 motion-safe:animate-fade-in">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/assets/0c6e3b7423dce7dbd9e2e4168db6fca9_generated_5aa5cf7d.png"
                  alt="Hands folding washed terracotta linen on a warm wooden atelier table"
                  className="absolute inset-0 w-full h-full object-cover object-center"
                />
              </div>

              <div className="text-[14px] md:text-[14.5px] text-[#F5EDE3]/80 leading-[1.72] space-y-4 motion-safe:animate-fade-up [animation-delay:150ms]">
                <p>
                  Fitte is a collection of pieces for those moments. The trousers you wear to work and keep on for dinner. The shoes that earn a place by the door. The small things that make an outfit feel like something only you would have put together.
                </p>
                <p>
                  We&apos;re drawn to the pieces that find their way back into your week. You wear them with something new, then with something you&apos;ve had for years. Somewhere along the way, they become part of how you get dressed, and how you feel when you walk out the door.
                </p>
                <p className="display text-[23px] text-[#F5EDE3] pt-1 leading-snug">
                  Find something you&apos;ll reach for again.
                </p>
              </div>

              <div className="mt-5 motion-safe:animate-fade-up [animation-delay:200ms]">
                <Link
                  href="/shop?collection=new"
                  className="inline-flex items-center gap-2.5 h-11 px-6 bg-[#F5EDE3] text-[#2C211D] text-[10.5px] uppercase tracking-[0.22em] font-medium hover:bg-terracotta hover:text-[#F5EDE3] active:scale-[0.98] transition-all duration-200 group"
                >
                  <span>Explore New In</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" strokeWidth={1.5} />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Quiet Single-Line House Notes (No bordered boxes) */}
        <section className="bg-[#2C211D] border-t border-[#F5EDE3]/10 px-5 py-6 md:px-12">
          <div className="max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-8 text-[12.5px]">
            <div>
              <p className="label-xs text-terracotta mb-1">Small batches</p>
              <p className="text-[#F5EDE3]/70 leading-relaxed">
                Cut in limited runs of eleven to forty pieces. Retired when the cloth ends.
              </p>
            </div>
            <div>
              <p className="label-xs text-terracotta mb-1">Materials that age</p>
              <p className="text-[#F5EDE3]/70 leading-relaxed">
                Washed European linen, vegetable-tanned leather, and freshwater pearls.
              </p>
            </div>
            <div>
              <p className="label-xs text-terracotta mb-1">A quieter wardrobe</p>
              <p className="text-[#F5EDE3]/70 leading-relaxed">
                Made in Manila to move effortlessly from morning light into evening.
              </p>
            </div>
          </div>
        </section>

        {/* Compact Cocoa Client Care Row (#3C2D27) */}
        <section className="bg-[#3C2D27] border-t border-[#F5EDE3]/10 px-5 py-5 md:px-12">
          <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <span className="label-xs text-[#F5EDE3]/55">Client Care</span>
            <nav aria-label="Client care links" className="flex flex-wrap items-center gap-x-7 gap-y-2.5 text-[12px] uppercase tracking-[0.18em]">
              <Link
                id="sizes"
                href="/size-guide"
                className="scroll-mt-24 text-[#F5EDE3]/85 hover:text-terracotta transition-colors inline-flex items-center gap-1.5"
              >
                <span>Size Guide</span>
                <ArrowRight className="w-3 h-3 opacity-70" strokeWidth={1.4} />
              </Link>
              <Link
                id="shipping"
                href="/shipping-returns"
                className="scroll-mt-24 text-[#F5EDE3]/85 hover:text-terracotta transition-colors inline-flex items-center gap-1.5"
              >
                <span>Shipping &amp; Returns</span>
                <ArrowRight className="w-3 h-3 opacity-70" strokeWidth={1.4} />
              </Link>
              <Link
                id="contact"
                href="/contact"
                className="scroll-mt-24 text-[#F5EDE3]/85 hover:text-terracotta transition-colors inline-flex items-center gap-1.5"
              >
                <span>Contact the Studio</span>
                <ArrowRight className="w-3 h-3 opacity-70" strokeWidth={1.4} />
              </Link>
            </nav>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
