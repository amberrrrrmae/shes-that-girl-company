import React from "react";

const MARQUEE_ITEMS = [
  "Free shipping voucher on your first order",
  "10 Petal Points for every ₱399 spent",
  "New bloom arrivals · 8 journaling styles",
  "Hand-tied charms on every leather journal",
  "Ships nationwide from Manila",
];

export const Marquee: React.FC<{ tone?: "royal" | "oxblood" }> = ({
  tone = "royal",
}) => {
  return (
    <div
      className={`${
        tone === "royal" ? "bg-royal text-butter" : "bg-oxblood text-butter"
      } overflow-hidden border-y-2 border-oxblood/20 py-3 relative`}
      aria-hidden="true"
    >
      <style>{`
        @keyframes pp-marquee {
          0% { transform: translateX(0%); }
          100% { transform: translateX(-50%); }
        }
        .pp-marquee-track {
          display: flex;
          width: max-content;
          animation: pp-marquee 28s linear infinite;
        }
        .pp-marquee-track:hover {
          animation-play-state: paused;
        }
      `}</style>
      <div className="pp-marquee-track items-center gap-10 whitespace-nowrap">
        {[0, 1, 2, 3].map((copyIndex) => (
          <div key={copyIndex} className="flex items-center gap-10">
            {MARQUEE_ITEMS.map((item) => (
              <span
                key={`${copyIndex}-${item}`}
                className="flex items-center gap-10 font-body text-sm sm:text-base uppercase tracking-[0.18em]"
              >
                <span>{item}</span>
                <span className="text-lg leading-none">✶</span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};
