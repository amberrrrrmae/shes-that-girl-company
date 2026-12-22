import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { EDIT_OBJECTS, HOUSES, type EditObject } from '../data/siteData';
import { BrandAdReel } from '../components/BrandAdReel';
import { MonogramGLogo, OrnateCornerFrame } from '../components/BrandLogos';
import { InquiryBand } from '../components/InquiryBand';

interface HousePageProps {
  houseId: 'poise-on-paper' | 'allure' | 'fitte';
  onSelectObject: (obj: EditObject) => void;
}

export const HousePage: React.FC<HousePageProps> = ({ houseId, onSelectObject }) => {
  const house = HOUSES.find((h) => h.id === houseId) || HOUSES[0];
  const pieces = EDIT_OBJECTS.filter((o) => o.house === house.name);

  return (
    <div>
      {/* House Hero with Endless Looping Brand Ad Reel */}
      <section
        className="relative overflow-hidden border-b border-black/10"
        style={{ backgroundColor: house.heroBg, color: house.heroText }}
      >
        <OrnateCornerFrame color={houseId === 'fitte' ? '#FFDCE8' : '#AF1718'} />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="lg:col-span-6 space-y-4"
            >
              <div className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3.5 py-1 text-[10px] font-subheading tracking-[0.2em] text-[#AF1718]">
                <span>House {house.roman}</span>
                <span>·</span>
                <span>{house.category}</span>
              </div>
              <h1 className="font-heading text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight">
                {house.name}
              </h1>
              <p className="font-heading text-xl sm:text-2xl italic opacity-90">{house.tagline}</p>
              <p className="text-sm sm:text-base opacity-85 max-w-lg leading-relaxed">
                {house.cardDesc}
              </p>

              <div className="pt-2 flex flex-wrap gap-3">
                <a
                  href={house.liveStoreUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-[#AF1718] px-6 py-2.5 text-xs font-subheading tracking-widest text-white hover:bg-[#8E1213] transition"
                >
                  <span>Shop {house.name}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
                <a
                  href="#pieces"
                  className="inline-flex items-center gap-2 rounded-full bg-[#2A1216] px-6 py-2.5 text-xs font-subheading tracking-widest text-[#FFF6F2] hover:bg-[#AF1718] transition"
                >
                  <span>View the pieces</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
                <Link
                  to={`/contact?house=${encodeURIComponent(house.name)}`}
                  className="inline-flex items-center gap-2 rounded-full border border-current/30 bg-white/80 px-5 py-2.5 text-xs font-subheading tracking-widest text-[#2A1216] hover:bg-white transition"
                >
                  Ask about {house.name}
                </Link>
              </div>
            </motion.div>

            <div className="lg:col-span-6">
              <BrandAdReel
                houseName={house.name}
                houseRoman={house.roman}
                tagline={house.tagline}
                accentBg={house.heroBg}
                accentText={house.heroText}
                badgeColor={house.badgeBg}
                scenes={house.reelScenes}
                aspectClass="aspect-[16/11]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Story + Craft Standards */}
      <section className="bg-[#FFF6F2] grain-overlay py-10 sm:py-12 border-b border-[#AF1718]/15">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 rounded-3xl border border-[#AF1718]/15 bg-[#FFFBF8] p-6 sm:p-8 space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-subheading text-[11px] tracking-[0.2em] text-[#AF1718]">
                House story
              </span>
              <MonogramGLogo className="w-6 h-6" />
            </div>
            {house.story.map((p, idx) => (
              <p key={idx} className="text-sm sm:text-base text-[#2A1216]/85 leading-relaxed">
                {p}
              </p>
            ))}
          </div>

          <div className="lg:col-span-6 space-y-3">
            {house.standards.map((st) => (
              <div
                key={st.num}
                className="rounded-2xl border border-[#AF1718]/15 bg-[#FFDCE8]/45 p-5"
              >
                <span className="font-subheading text-[11px] tracking-[0.2em] text-[#AF1718]">
                  {st.num}
                </span>
                <h3 className="mt-1 font-heading text-xl font-semibold text-[#2A1216]">
                  {st.title}
                </h3>
                <p className="mt-1 text-sm text-[#2A1216]/80 leading-relaxed">{st.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4 Pieces Grid */}
      <section id="pieces" className="bg-[#FFFBF8] py-10 sm:py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6">
            <span className="font-subheading text-[11px] tracking-[0.22em] text-[#AF1718]">
              Collection
            </span>
            <h2 className="mt-1 font-heading text-3xl font-semibold text-[#2A1216]">
              Four objects from {house.name}.
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {pieces.map((obj) => (
              <motion.button
                key={obj.id}
                type="button"
                whileHover={{ y: -4 }}
                onClick={() => onSelectObject(obj)}
                className="group text-left overflow-hidden rounded-2xl border border-[#AF1718]/15 bg-[#FFF6F2] shadow-xs hover:shadow-xl transition cursor-pointer flex flex-col"
              >
                <div className="relative aspect-[4/4.3] overflow-hidden bg-[#FFDCE8]">
                  <img
                    src={obj.image}
                    alt={obj.title}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <span className="absolute top-2.5 left-2.5 rounded-full bg-[#FFF6F2]/90 px-2.5 py-0.5 text-[10px] font-subheading tracking-widest text-[#AF1718]">
                    {obj.kind}
                  </span>
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-heading text-lg font-semibold text-[#2A1216] group-hover:text-[#AF1718]">
                      {obj.title}
                    </h3>
                    <p className="mt-1 text-xs text-[#2A1216]/75 leading-relaxed">
                      {obj.shortDesc}
                    </p>
                  </div>
                  <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#AF1718]">
                    <span>Inspect piece</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              </motion.button>
            ))}
          </div>
        </div>
      </section>

      <InquiryBand />
    </div>
  );
};
