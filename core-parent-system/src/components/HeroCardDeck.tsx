import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { HERO_IMAGE } from '../data/siteData';
import { MonogramGLogo } from './BrandLogos';

interface DeckCard {
  id: string;
  image: string;
  alt: string;
  caption: string;
}

const DECK_CARDS: DeckCard[] = [
  {
    id: 'signature',
    image: HERO_IMAGE,
    alt: 'An ornate mirror, a linen journal and a crimson flacon',
    caption: 'Confidence in being yourself — worn, written, and kept.',
  },
  {
    id: 'morning-page',
    image: '/hero-card-2.jpg',
    alt: 'Open cream linen journal with brass wax seal, blush rose petals, and powder-blue silk ribbon',
    caption: 'A quiet morning page, sealed in brass and kept for the years ahead.',
  },
  {
    id: 'ritual-light',
    image: '/hero-card-3.jpg',
    alt: 'Crystal glass face oil dropper, pearl earrings, and draped blush silk scarf in warm sunlight',
    caption: 'Warm light on glass and silk — the small ritual before the world wakes.',
  },
  {
    id: 'tailored-poise',
    image: '/hero-card-4.jpg',
    alt: 'Ivory wool tailored blazer lapel with crimson leather gloves and vintage gold brooch',
    caption: 'Soft wool, crimson leather, and the poise that enters the room first.',
  },
];

// Wide fanned diagonal stack poses filling the right hero column (index 0 = front)
const STACK_POSES = [
  { x: 18, y: 18, rotate: 0, scale: 1, zIndex: 40, opacity: 1 },
  { x: -16, y: 2, rotate: -3, scale: 0.96, zIndex: 30, opacity: 0.96 },
  { x: -46, y: -14, rotate: -6.5, scale: 0.92, zIndex: 20, opacity: 0.92 },
  { x: -20, y: -30, rotate: 3.5, scale: 0.88, zIndex: 10, opacity: 0.88 },
];

export const HeroCardDeck: React.FC = () => {
  const [order, setOrder] = useState<number[]>([0, 1, 2, 3]);
  const [paused, setPaused] = useState(false);

  const shuffleNext = () => {
    setOrder((prev) => [...prev.slice(1), prev[0]]);
  };

  useEffect(() => {
    if (paused) return;
    const id = window.setInterval(shuffleNext, 3800);
    return () => window.clearInterval(id);
  }, [paused]);

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative mx-auto w-full max-w-[560px] pt-8 pb-6 pl-10 sm:pl-12 pr-4 select-none"
    >
      <div className="relative aspect-[4/3.6] w-full">
        {DECK_CARDS.map((card, cardIdx) => {
          const stackPos = order.indexOf(cardIdx);
          const pose = STACK_POSES[stackPos];
          const isFront = stackPos === 0;

          return (
            <motion.button
              key={card.id}
              type="button"
              onClick={shuffleNext}
              aria-label={`Cycle card: ${card.caption}`}
              initial={false}
              animate={{
                x: pose.x,
                y: pose.y,
                rotate: pose.rotate,
                scale: pose.scale,
                opacity: pose.opacity,
                zIndex: pose.zIndex,
              }}
              whileHover={isFront ? { y: pose.y - 6, scale: 1.015 } : undefined}
              transition={{
                type: 'spring',
                stiffness: 220,
                damping: 24,
              }}
              style={{ zIndex: pose.zIndex }}
              className="absolute inset-0 overflow-hidden rounded-2xl border-2 border-[#FFF6F2] bg-[#FFF6F2] shadow-2xl cursor-pointer text-left"
            >
              <img
                src={card.image}
                alt={card.alt}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#2A1216]/70 via-transparent to-transparent" />
              <div className="absolute bottom-3 left-3 right-3 rounded-xl bg-[#FFF6F2]/94 backdrop-blur-sm px-3.5 py-2.5 border border-[#AF1718]/20 flex items-center gap-2.5 shadow-sm">
                <MonogramGLogo className="w-6 h-6 shrink-0" />
                <p className="text-xs sm:text-sm font-medium text-[#2A1216] leading-snug">
                  {card.caption}
                </p>
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
};
