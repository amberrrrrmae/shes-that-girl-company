import React from 'react';
import { MARQUEE_ITEMS } from '../../data/allureData';

export const AnnouncementBar: React.FC = () => {
  // Duplicated once for infinite continuous 34s translate -50% marquee
  const items = [...MARQUEE_ITEMS, ...MARQUEE_ITEMS];

  return (
    <aside aria-label="Announcement" className="relative w-full overflow-hidden bg-[#702044] py-2.5 text-[#FFF7FB] z-50">
      <div className="flex w-max animate-marquee items-center whitespace-nowrap will-change-transform">
        {items.map((item, idx) => (
          <div key={idx} className="flex items-center">
            <span className="font-body text-[11.5px] font-semibold tracking-[0.24em] uppercase text-[#FFF7FB]/95 px-4 sm:px-6">
              {item}
            </span>
            <span className="h-1.5 w-1.5 rounded-full bg-[#E86A9B] inline-block shrink-0" />
          </div>
        ))}
      </div>
    </aside>
  );
};
