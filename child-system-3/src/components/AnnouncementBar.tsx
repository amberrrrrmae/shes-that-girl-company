'use client';

import React from 'react';

const MESSAGES = [
  "Complimentary shipping over ₱2,500",
  "New in — The City Edit",
  "Made in small batches",
  "Free returns within 14 days"
];

export function AnnouncementBar() {
  return (
    <div className="bg-espresso text-alabaster py-2 overflow-hidden border-b border-espresso/15 select-none hover-pause">
      <div className="flex w-[200%] animate-marquee">
        {/* Run 1 (50% width) */}
        <div className="w-1/2 flex items-center justify-around text-[10px] tracking-[0.24em] uppercase font-body font-medium">
          {MESSAGES.map((msg, i) => (
            <span key={`run1-${i}`} className="inline-flex items-center px-4">
              {msg}
            </span>
          ))}
        </div>
        {/* Run 2 (50% width) */}
        <div className="w-1/2 flex items-center justify-around text-[10px] tracking-[0.24em] uppercase font-body font-medium">
          {MESSAGES.map((msg, i) => (
            <span key={`run2-${i}`} className="inline-flex items-center px-4">
              {msg}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
