import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Quote } from 'lucide-react';
import {
  EDIT_OBJECTS,
  HOUSES,
  NEWS_ARTICLES,
  PILLARS,
  type EditObject,
} from '../data/siteData';
import {
  PrimaryCrestLogo,
  AlternateWordmarkLogo,
  MonogramGLogo,
  OrnateCornerFrame,
} from '../components/BrandLogos';
import { BrandAdReel } from '../components/BrandAdReel';
import { HeroCardDeck } from '../components/HeroCardDeck';
import { InquiryBand } from '../components/InquiryBand';

interface HomePageProps {
  onSelectObject: (obj: EditObject) => void;
}

const FILTER_TABS = ['Everything', 'Poise on Paper', 'Allure', 'Fitte'] as const;

export const HomePage: React.FC<HomePageProps> = ({ onSelectObject }) => {
  const [activeFilter, setActiveFilter] = useState<(typeof FILTER_TABS)[number]>('Everything');

  const filteredObjects =
    activeFilter === 'Everything'
      ? EDIT_OBJECTS
      : EDIT_OBJECTS.filter((o) => o.house === activeFilter);

  return (
    <div>
      {/* 1. COMPACT EDITORIAL HERO — Blush #FFDCE8 with Ornate Frame & Exact Primary Crest */}
      <section className="relative overflow-hidden bg-[#FFDCE8] text-[#2A1216] grain-overlay border-b border-[#AF1718]/15">
        <OrnateCornerFrame />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
            {/* Left Copy & Crest */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: 'easeOut' }}
              className="lg:col-span-6 space-y-4"
            >
              <div className="flex w-full justify-center pt-1">
                <PrimaryCrestLogo className="w-full max-w-[520px] h-auto" />
              </div>

              <h1 className="font-heading text-4xl sm:text-5xl lg:text-[3.4rem] font-bold leading-[1.06] text-[#2A1216]">
                Three houses,{' '}
                <span className="italic text-[#AF1718]">one signature.</span>
              </h1>

              <p className="text-sm sm:text-base leading-relaxed text-[#2A1216]/85 max-w-xl">
                She's That Girl Co. is a Bacolod-born house of three — Poise on Paper, Allure and Fitte — made for women of every age who would rather be themselves, loudly, than someone else, perfectly. Small luxuries, made properly.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href="#houses"
                  className="inline-flex items-center gap-2 rounded-full bg-[#AF1718] px-6 py-2.5 text-xs font-subheading tracking-widest text-[#FFF1EC] hover:bg-[#8E1213] transition shadow-md"
                >
                  <span>Meet the three houses</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
                <Link
                  to="/about"
                  className="inline-flex items-center gap-2 rounded-full border border-[#AF1718]/35 bg-[#FFF6F2]/85 px-5 py-2.5 text-xs font-subheading tracking-widest text-[#2A1216] hover:bg-white transition"
                >
                  Read the house story
                </Link>
              </div>
            </motion.div>

            {/* Right Shuffled Photo Card Deck */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.7, delay: 0.12 }}
              className="lg:col-span-6 relative"
            >
              <HeroCardDeck />
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. CRIMSON MARQUEE TICKER */}
      <div className="overflow-hidden bg-[#AF1718] text-[#FFF1EC] border-b border-[#8E1213] py-2.5">
        <div className="animate-marquee text-xs font-subheading tracking-[0.22em]">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex items-center gap-6 px-3">
              <span>Poise on Paper</span>
              <span className="text-[#FFDCE8]">✦</span>
              <span>Allure</span>
              <span className="text-[#FFDCE8]">✦</span>
              <span>Fitte</span>
              <span className="text-[#FFDCE8]">✦</span>
              <span>Bacolod City</span>
              <span className="text-[#FFDCE8]">✦</span>
              <span>Est. 2026</span>
              <span className="text-[#FFDCE8]">✦</span>
              <span>Little luxuries, made properly</span>
              <span className="text-[#FFDCE8]">✦</span>
            </div>
          ))}
        </div>
      </div>

      {/* 3. MANIFESTO BENTO BAND — Tight, Zero Dead Whitespace */}
      <section className="bg-[#FFF6F2] grain-overlay border-b border-[#AF1718]/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.5 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch"
          >
            {/* Main Manifesto Card */}
            <div className="lg:col-span-7 rounded-3xl border border-[#AF1718]/20 bg-[#FFFBF8] p-6 sm:p-8 shadow-sm flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-subheading text-[11px] tracking-[0.22em] text-[#AF1718]">
                    The company
                  </span>
                  <MonogramGLogo className="w-6 h-6 opacity-80" />
                </div>
                <h2 className="font-heading text-3xl sm:text-4xl font-semibold text-[#2A1216] leading-tight">
                  A house built on being yourself, loudly.
                </h2>
                <p className="text-sm sm:text-base text-[#2A1216]/85 leading-relaxed">
                  We started with a refusal: that a woman has to pick one version of herself and stay in it. The ones we grew up around — mothers, sisters, teachers, the woman running the shop down the street — moved between a journal, a lipstick and a good blazer without ever changing who they were.
                </p>
                <p className="text-sm sm:text-base text-[#2A1216]/85 leading-relaxed">
                  So the company holds three houses instead of one. Poise on Paper keeps the thought. Allure keeps the ritual. Fitte keeps the posture. Different disciplines, one standard: make few things, make them properly, and never sell a woman a version of herself she does not recognise.
                </p>
              </div>
              <div className="pt-5">
                <Link
                  to="/about"
                  className="inline-flex items-center gap-2 rounded-full bg-[#2A1216] px-5 py-2.5 text-xs font-subheading tracking-widest text-[#FFF6F2] hover:bg-[#AF1718] transition"
                >
                  <span>All about us</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* Right Quote + Brand Palette Card */}
            <div className="lg:col-span-5 grid grid-rows-2 gap-5">
              <div className="rounded-3xl bg-[#B6DFF8] text-[#0F2735] p-6 sm:p-7 flex flex-col justify-between shadow-sm border border-[#0F2735]/10">
                <Quote className="w-7 h-7 text-[#AF1718]" />
                <blockquote className="font-heading text-xl sm:text-2xl italic font-medium leading-snug">
                  “Confidence is not a product. It is what is left after you stop borrowing someone else's.”
                </blockquote>
                <div className="text-[11px] font-subheading tracking-[0.2em] text-[#0F2735]/75">
                  She's That Girl Co. · Bacolod City
                </div>
              </div>

              <div className="rounded-3xl bg-[#FFDCE8] text-[#2A1216] p-5 sm:p-6 border border-[#AF1718]/20 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
                <div className="space-y-2 flex-1">
                  <span className="font-subheading text-xs tracking-[0.2em] text-[#AF1718]">
                    House Identity
                  </span>
                  <h3 className="font-heading text-2xl sm:text-3xl font-semibold leading-tight">
                    Three houses, one door.
                  </h3>
                  <p className="text-sm sm:text-base text-[#2A1216]/85 leading-snug">
                    Journal, beauty &amp; tailoring united under one Bacolod crest — made in small runs, kept for years.
                  </p>
                </div>
                <AlternateWordmarkLogo className="w-48 sm:w-56 shrink-0 h-auto" />
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 4. THE THREE HOUSES + CONTINUOUS LOOPING AD REELS */}
      <section id="houses" className="bg-[#2A1216] text-[#FFF6F2] py-10 sm:py-14 border-b border-[#AF1718]/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">
            <div>
              <span className="font-subheading text-[11px] tracking-[0.22em] text-[#FFDCE8]">
                The three houses
              </span>
              <h2 className="mt-1 font-heading text-3xl sm:text-4xl font-semibold text-white">
                Meet the company you will keep coming back to.
              </h2>
            </div>
            <p className="text-sm text-[#FFF1EC]/75 max-w-md">
              Watch each house's continuous reel — each discipline answers to the same standard of making.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {HOUSES.map((house, idx) => (
              <motion.div
                key={house.id}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.5, delay: idx * 0.1 }}
                whileHover={{ y: -4 }}
                className="flex flex-col justify-between rounded-3xl border border-white/15 bg-[#38181D] p-4 shadow-xl"
              >
                <div className="space-y-4">
                  {/* Endless Looping Ad Reel */}
                  <BrandAdReel
                    houseName={house.name}
                    houseRoman={house.roman}
                    tagline={house.tagline}
                    accentBg={house.heroBg}
                    accentText={house.heroText}
                    badgeColor={house.badgeBg}
                    scenes={house.reelScenes}
                    aspectClass="aspect-[4/4.3]"
                  />

                  <div className="px-1 space-y-1.5">
                    <div className="flex items-center justify-end">
                      <span className="text-[11px] italic text-[#FFDCE8]">{house.tagline}</span>
                    </div>
                    <h3 className="font-heading text-2xl font-semibold text-white">{house.name}</h3>
                    <p className="text-sm text-[#FFF1EC]/80 leading-relaxed">{house.cardDesc}</p>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-white/10 px-1">
                  <Link
                    to={house.slug}
                    className="inline-flex w-full items-center justify-between rounded-full px-4 py-2.5 text-xs font-subheading tracking-widest transition"
                    style={{ backgroundColor: house.heroBg, color: house.heroText }}
                  >
                    <span>Enter the house</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. THE EDIT (12 OBJECTS, COMPACT FILTERABLE GRID) */}
      <section className="bg-[#FFF6F2] grain-overlay py-10 sm:py-12 border-b border-[#AF1718]/15">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="font-heading text-3xl sm:text-4xl font-semibold text-[#2A1216]">
                Twelve objects. Nothing filler.
              </h2>
            </div>

            {/* Spring Pill Filter Bar */}
            <div className="inline-flex flex-wrap gap-1.5 rounded-full border border-[#AF1718]/20 bg-[#FFDCE8]/45 p-1">
              {FILTER_TABS.map((tab) => {
                const active = activeFilter === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveFilter(tab)}
                    className={`relative rounded-full px-4 py-1.5 text-xs font-medium transition cursor-pointer ${
                      active ? 'text-[#FFF1EC]' : 'text-[#2A1216] hover:text-[#AF1718]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="edit-filter-pill"
                        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                        className="absolute inset-0 rounded-full bg-[#AF1718]"
                      />
                    )}
                    <span className="relative z-10">{tab}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {filteredObjects.map((obj) => (
              <motion.button
                layout
                key={obj.id}
                type="button"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                whileHover={{ y: -4 }}
                transition={{ duration: 0.28 }}
                onClick={() => onSelectObject(obj)}
                className="group text-left overflow-hidden rounded-2xl border border-[#AF1718]/15 bg-[#FFFBF8] shadow-xs hover:shadow-xl hover:border-[#AF1718]/40 transition cursor-pointer flex flex-col"
              >
                <div className="relative aspect-[4/4.2] w-full overflow-hidden bg-[#FFDCE8]">
                  <img
                    src={obj.image}
                    alt={obj.title}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <span className="absolute top-2.5 left-2.5 rounded-full bg-[#FFF6F2]/90 px-2.5 py-0.5 text-[10px] font-subheading tracking-widest text-[#AF1718] backdrop-blur-xs">
                    {obj.kind}
                  </span>
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="text-[10px] font-subheading tracking-[0.18em] text-[#2A1216]/55">
                      {obj.house}
                    </div>
                    <h3 className="mt-0.5 font-heading text-lg font-semibold text-[#2A1216] group-hover:text-[#AF1718] transition">
                      {obj.title}
                    </h3>
                    <p className="mt-1 text-xs text-[#2A1216]/75 leading-relaxed line-clamp-2">
                      {obj.shortDesc}
                    </p>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-[11px] font-medium text-[#AF1718]">
                    <span>Inspect piece</span>
                    <ArrowRight className="w-3.5 h-3.5 transition group-hover:translate-x-1" />
                  </div>
                </div>
              </motion.button>
            ))}
          </motion.div>

          <p className="mt-5 text-center text-xs text-[#2A1216]/65">
            Tap any piece for a closer look · No prices here, only conversations
          </p>
        </div>
      </section>

      {/* 6. HOW THE HOUSE WORKS — Powder Blue #B6DFF8 Band */}
      <section className="bg-[#B6DFF8] text-[#0F2735] py-10 sm:py-12 border-b border-[#0F2735]/15">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
            <div>
              <span className="font-subheading text-[11px] tracking-[0.22em] text-[#AF1718]">
                How the house works
              </span>
              <h2 className="mt-1 font-heading text-3xl sm:text-4xl font-semibold">
                Three habits, repeated honestly.
              </h2>
            </div>
            <p className="text-sm text-[#0F2735]/80 max-w-md">
              The same three rules apply whether we are binding a journal, pouring a batch, or cutting a blazer.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {PILLARS.map((p, idx) => (
              <motion.div
                key={p.num}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: idx * 0.08 }}
                className="rounded-2xl border border-[#0F2735]/15 bg-[#FFF6F2]/90 p-5 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-subheading text-xs font-bold tracking-widest text-[#AF1718]">
                    {p.num}
                  </span>
                  <MonogramGLogo className="w-5 h-5 opacity-70" />
                </div>
                <h3 className="mt-2 font-heading text-2xl font-semibold text-[#0F2735]">
                  {p.title}
                </h3>
                <p className="mt-1.5 text-sm text-[#0F2735]/80 leading-relaxed">{p.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. LATEST NEWS — Compact 3-Column Editorial Cards */}
      <section className="bg-[#FFDCE8]/45 py-10 sm:py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <span className="font-subheading text-[11px] tracking-[0.22em] text-[#AF1718]">
                Latest news
              </span>
              <h2 className="mt-1 font-heading text-3xl font-semibold text-[#2A1216]">
                From inside the house.
              </h2>
            </div>
            <Link
              to="/news"
              className="inline-flex items-center gap-1.5 text-xs font-subheading tracking-widest text-[#AF1718] hover:underline"
            >
              <span>All announcements</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {NEWS_ARTICLES.map((art) => (
              <Link
                key={art.id}
                to="/news"
                className="group rounded-2xl border border-[#AF1718]/20 bg-[#FFFBF8] p-5 hover:border-[#AF1718] hover:shadow-md transition flex flex-col justify-between"
              >
                <div>
                  <div className="text-[11px] font-subheading tracking-[0.16em] text-[#AF1718]">
                    {art.house} · {art.date}
                  </div>
                  <h3 className="mt-2 font-heading text-xl font-semibold text-[#2A1216] group-hover:text-[#AF1718] transition">
                    {art.title}
                  </h3>
                  <p className="mt-2 text-xs sm:text-sm text-[#2A1216]/75 leading-relaxed">
                    {art.excerpt}
                  </p>
                </div>
                <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#AF1718]">
                  <span>Read the note</span>
                  <ArrowRight className="w-3.5 h-3.5 transition group-hover:translate-x-1" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 8. DIRECT INQUIRY */}
      <InquiryBand />
    </div>
  );
};
