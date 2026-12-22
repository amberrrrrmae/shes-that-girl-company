import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import {
  ABOUT_HISTORY,
  ABOUT_PRINCIPLES,
  ABOUT_STRATEGY,
  HOUSES,
} from '../data/siteData';
import {
  PrimaryCrestLogo,
  MonogramGLogo,
  OrnateCornerFrame,
} from '../components/BrandLogos';
import { InquiryBand } from '../components/InquiryBand';

export const AboutPage: React.FC = () => {
  const asideLinks = [
    { label: 'All about us', href: '#all-about-us' },
    { label: 'History', href: '#history' },
    { label: 'Strategy', href: '#strategy' },
    { label: 'Business principles', href: '#principles' },
  ];

  return (
    <div>
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-[#FFDCE8] text-[#2A1216] grain-overlay border-b border-[#AF1718]/15">
        <OrnateCornerFrame />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="max-w-2xl space-y-2.5"
          >
            <span className="font-subheading text-[11px] tracking-[0.22em] text-[#AF1718]">
              The company
            </span>
            <h1 className="font-heading text-4xl sm:text-5xl font-bold text-[#2A1216]">
              All about us
            </h1>
            <p className="text-base sm:text-lg text-[#2A1216]/85">
              One company, three houses, and a standard we are not willing to trade for a faster launch.
            </p>
          </motion.div>
          <PrimaryCrestLogo className="w-56 sm:w-64 h-auto shrink-0" />
        </div>
      </section>

      {/* Two-Column Dense Editorial Layout */}
      <section className="bg-[#FFF6F2] grain-overlay py-10 sm:py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Sticky Navigation */}
          <aside className="lg:col-span-3">
            <div className="sticky top-24 rounded-2xl border border-[#AF1718]/20 bg-[#FFFBF8] p-5 space-y-3 shadow-xs">
              <div className="flex items-center gap-2">
                <MonogramGLogo className="w-6 h-6" />
                <span className="font-subheading text-[11px] tracking-[0.2em] text-[#AF1718]">
                  In this note
                </span>
              </div>
              <nav className="flex flex-col space-y-1.5 text-sm">
                {asideLinks.map((l) => (
                  <a
                    key={l.href}
                    href={l.href}
                    className="rounded-lg px-3 py-2 text-[#2A1216]/80 hover:bg-[#FFDCE8]/60 hover:text-[#AF1718] font-medium transition"
                  >
                    {l.label}
                  </a>
                ))}
              </nav>
            </div>
          </aside>

          {/* Right Content Sections */}
          <div className="lg:col-span-9 space-y-8">
            {/* #all-about-us */}
            <div
              id="all-about-us"
              className="scroll-mt-24 rounded-3xl border border-[#AF1718]/15 bg-[#FFFBF8] p-6 sm:p-8 shadow-xs space-y-3"
            >
              <h2 className="font-heading text-3xl font-semibold text-[#2A1216]">All about us</h2>
              <p className="text-sm sm:text-base text-[#2A1216]/85 leading-relaxed">
                She's That Girl Co. is a house, not a shop. It exists to hold three disciplines that usually get separated — the way a woman thinks, the way she cares for herself, and the way she carries herself — under one roof and one standard.
              </p>
              <p className="text-sm sm:text-base text-[#2A1216]/85 leading-relaxed">
                We are based in Bacolod City and we build for women of every age: the ones starting out, the ones in the middle of everything, and the ones who have already made up their minds. What connects them is not a demographic. It is a refusal to shrink.
              </p>
              <p className="text-sm sm:text-base text-[#2A1216]/85 leading-relaxed">
                Our work is deliberately small. Three houses. Twelve objects in the first collection. One address. We would rather be the company a woman returns to than the company she scrolls past.
              </p>
            </div>

            {/* #history */}
            <div
              id="history"
              className="scroll-mt-24 rounded-3xl border border-[#0F2735]/15 bg-[#B6DFF8]/55 p-6 sm:p-8 shadow-xs"
            >
              <h2 className="font-heading text-3xl font-semibold text-[#0F2735] mb-5">History</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {ABOUT_HISTORY.map((item) => (
                  <div
                    key={item.year}
                    className="rounded-2xl border border-[#0F2735]/15 bg-[#FFF6F2] p-5"
                  >
                    <span className="inline-block rounded-full bg-[#AF1718] px-3 py-0.5 text-[11px] font-subheading tracking-widest text-[#FFF1EC]">
                      {item.year}
                    </span>
                    <h3 className="mt-2.5 font-heading text-xl font-semibold text-[#2A1216]">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-sm text-[#2A1216]/80 leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* #strategy */}
            <div
              id="strategy"
              className="scroll-mt-24 rounded-3xl border border-[#AF1718]/20 bg-[#FFDCE8]/55 p-6 sm:p-8 shadow-xs space-y-4"
            >
              <h2 className="font-heading text-3xl font-semibold text-[#2A1216]">Strategy</h2>
              <p className="text-base font-medium text-[#2A1216]">
                Our strategy is unfashionably simple: fewer objects, made closer to home, introduced with a conversation instead of a cart.
              </p>
              <ul className="space-y-2.5">
                {ABOUT_STRATEGY.map((point, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 rounded-xl bg-[#FFF6F2]/90 p-3.5 text-sm text-[#2A1216]/90 border border-[#AF1718]/10"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#AF1718] shrink-0 mt-0.5" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* #principles */}
            <div
              id="principles"
              className="scroll-mt-24 rounded-3xl border border-[#AF1718]/20 bg-[#2A1216] text-[#FFF6F2] p-6 sm:p-8 shadow-sm"
            >
              <h2 className="font-heading text-3xl font-semibold text-white mb-5">
                Business principles
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {ABOUT_PRINCIPLES.map((p) => (
                  <div
                    key={p.num}
                    className="rounded-2xl border border-white/15 bg-[#38181D] p-4 space-y-1.5"
                  >
                    <span className="font-subheading text-[10px] tracking-[0.2em] text-[#FFDCE8]">
                      {p.num}
                    </span>
                    <h3 className="font-heading text-lg font-semibold text-white">{p.title}</h3>
                    <p className="text-xs sm:text-sm text-[#FFF1EC]/80 leading-relaxed">{p.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Bottom Cross-links */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {HOUSES.map((h) => (
                <Link
                  key={h.id}
                  to={h.slug}
                  className="group rounded-2xl border border-[#AF1718]/20 p-5 flex items-center justify-between transition shadow-xs hover:shadow-md"
                  style={{ backgroundColor: h.heroBg, color: h.heroText }}
                >
                  <div>
                    <div className="font-subheading text-[10px] tracking-[0.2em] opacity-80">
                      House {h.roman} · {h.category}
                    </div>
                    <div className="font-heading text-xl font-semibold mt-0.5">{h.name}</div>
                  </div>
                  <ArrowRight className="w-4 h-4 transition group-hover:translate-x-1" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      <InquiryBand />
    </div>
  );
};
