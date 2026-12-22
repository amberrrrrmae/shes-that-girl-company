import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MonogramGLogo } from './BrandLogos';

export interface ReelScene {
  image: string;
  eyebrow: string;
  headline: string;
  caption: string;
}

interface BrandAdReelProps {
  houseName: string;
  houseRoman: string;
  tagline: string;
  accentBg: string;
  accentText: string;
  badgeColor: string;
  scenes: ReelScene[];
  aspectClass?: string;
}

const SCENE_DURATION_MS = 3400;

/**
 * Endless looping editorial ad reel for each of the 3 organizations.
 * Uses smooth Ken Burns motion, crossfading scenes, kinetic typography,
 * live loop progress indicator, and the MonogramGLogo watermark.
 */
export const BrandAdReel: React.FC<BrandAdReelProps> = ({
  houseName,
  houseRoman,
  tagline,
  accentBg,
  accentText,
  badgeColor,
  scenes,
  aspectClass = 'aspect-[16/10]',
}) => {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % scenes.length);
    }, SCENE_DURATION_MS);
    return () => window.clearInterval(timer);
  }, [scenes.length]);

  const current = scenes[index];

  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl border border-[#2A1216]/15 shadow-xl ${aspectClass}`}
      style={{ backgroundColor: accentBg }}
    >
      {/* Looping Visual Layers with Ken Burns Zoom/Pan */}
      <AnimatePresence mode="sync">
        <motion.div
          key={`${houseName}-${index}`}
          initial={{ opacity: 0, scale: 1.08 }}
          animate={{
            opacity: 1,
            scale: 1,
            x: index % 2 === 0 ? ['0%', '-2.5%'] : ['-2.5%', '0%'],
          }}
          exit={{ opacity: 0 }}
          transition={{
            opacity: { duration: 0.9, ease: 'easeInOut' },
            scale: { duration: 3.6, ease: 'easeOut' },
            x: { duration: 3.6, ease: 'linear' },
          }}
          className="absolute inset-0"
        >
          <img
            src={current.image}
            alt={`${houseName} — ${current.headline}`}
            className="h-full w-full object-cover object-center"
            loading="eager"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(24,10,13,0.22) 0%, rgba(24,10,13,0.12) 42%, rgba(24,10,13,0.84) 100%)',
            }}
          />
        </motion.div>
      </AnimatePresence>

      {/* Top HUD: Monogram Sub-Logo Watermark */}
      <div className="relative z-10 flex items-start justify-end p-3.5 sm:p-4">
        <div className="rounded-full bg-[#FFF6F2]/90 p-1.5 shadow-md backdrop-blur-sm border border-[#AF1718]/20">
          <MonogramGLogo className="w-6 h-6" color="#AF1718" accentColor="#AF1718" />
        </div>
      </div>

      {/* Bottom Kinetic Ad Typography & Scene Progress */}
      <div className="absolute inset-x-0 bottom-0 z-10 p-4 sm:p-5 text-[#FFF6F2]">
        <AnimatePresence mode="wait">
          <motion.div
            key={`copy-${houseName}-${index}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
          >
            <div className="text-[10px] font-subheading tracking-[0.22em] text-[#FFDCE8]">
              <span>{current.eyebrow}</span>
            </div>
            <h4 className="mt-1 font-heading text-xl sm:text-2xl font-semibold leading-tight text-white">
              {current.headline}
            </h4>
            <p className="mt-1 text-xs sm:text-sm text-[#FFF1EC]/85 line-clamp-2 max-w-md">
              {current.caption}
            </p>
          </motion.div>
        </AnimatePresence>

        {/* Continuous Multi-Segment Progress Bar */}
        <div className="mt-3.5 flex items-center gap-2">
          {scenes.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Jump to scene ${i + 1}`}
              className="relative h-1 flex-1 overflow-hidden rounded-full bg-white/25 cursor-pointer"
            >
              {i < index && <span className="absolute inset-0 bg-[#FFDCE8]" />}
              {i === index && (
                <motion.span
                  key={`bar-${houseName}-${index}`}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: SCENE_DURATION_MS / 1000, ease: 'linear' }}
                  style={{ transformOrigin: 'left' }}
                  className="absolute inset-0 bg-[#FFDCE8]"
                />
              )}
            </button>
          ))}
          <span className="ml-1 text-[10px] font-subheading tracking-widest text-white/75">
            {tagline}
          </span>
        </div>
      </div>
    </div>
  );
};
