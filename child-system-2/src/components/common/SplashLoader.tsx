import React, { useEffect, useState } from 'react';
import { BRAND_ASSETS } from '../../data/allureData';

export const SplashLoader: React.FC = () => {
  const [visible, setVisible] = useState(true);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    // Check if user prefers reduced motion
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      setVisible(false);
      return;
    }

    // Exactly 1 second (1000ms) pop-up display time
    const fadeTimer = setTimeout(() => {
      setFading(true);
    }, 1000);

    // Unmount after smooth fade transition
    const unmountTimer = setTimeout(() => {
      setVisible(false);
    }, 1550);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(unmountTimer);
    };
  }, []);

  if (!visible) return null;

  // Optional: tap/click to dismiss immediately
  const handleImmediateDismiss = () => {
    setFading(true);
    setTimeout(() => {
      setVisible(false);
    }, 400);
  };

  return (
    <div
      onClick={handleImmediateDismiss}
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#FFF7FB] cursor-pointer transition-all duration-550 ease-[cubic-bezier(0.22,0.8,0.28,1)] ${
        fading
          ? 'opacity-0 scale-[1.03] pointer-events-none'
          : 'opacity-100 scale-100'
      }`}
      aria-label="Welcome to ALLURE - Click to enter"
      title="Click to enter directly"
    >
      <div className="flex flex-col items-center text-center animate-bloom select-none pointer-events-auto">
        <img
          src={BRAND_ASSETS.monogram}
          alt="Allure Monogram"
          className="w-28 h-28 object-contain transition-transform duration-700 hover:scale-105"
        />
        <img
          src={BRAND_ASSETS.wordmark}
          alt="ALLURE"
          className="mt-4 h-10 object-contain opacity-95"
        />
        <p className="mt-4 font-body text-[11px] font-semibold uppercase tracking-[0.28em] text-[#702044]/60">
          She's That Girl Co.
        </p>
      </div>
    </div>
  );
};
