import React from 'react';

interface PetalsProps {
  className?: string;
  opacity?: number;
}

export const Petals: React.FC<PetalsProps> = ({ className = '', opacity = 0.5 }) => {
  return (
    <div
      className={`pointer-events-none absolute select-none z-0 ${className}`}
      style={{ opacity }}
      aria-hidden="true"
    >
      <svg
        className="w-[26rem] h-[26rem] max-w-none transform"
        viewBox="0 0 400 400"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <g filter="url(#petalsBlur)">
          {/* Petal 1 */}
          <ellipse
            cx="180"
            cy="160"
            rx="110"
            ry="65"
            transform="rotate(-25 180 160)"
            fill="#F6C9DC"
            fillOpacity="0.65"
          />
          {/* Petal 2 */}
          <ellipse
            cx="220"
            cy="190"
            rx="100"
            ry="70"
            transform="rotate(35 220 190)"
            fill="#FBE4EE"
            fillOpacity="0.75"
          />
          {/* Petal 3 */}
          <ellipse
            cx="170"
            cy="230"
            rx="95"
            ry="60"
            transform="rotate(75 170 230)"
            fill="#F3BBD3"
            fillOpacity="0.55"
          />
          {/* Petal 4 */}
          <ellipse
            cx="230"
            cy="140"
            rx="90"
            ry="55"
            transform="rotate(-50 230 140)"
            fill="#FBE4EE"
            fillOpacity="0.6"
          />
          {/* Petal 5 center heart */}
          <circle cx="200" cy="180" r="45" fill="#F8D4E5" fillOpacity="0.7" />
        </g>
        {/* Delicate botanical rose stems */}
        <path
          d="M200 220 C 190 280, 160 330, 120 370"
          stroke="#E86A9B"
          strokeWidth="1.2"
          strokeOpacity="0.4"
          strokeLinecap="round"
        />
        <path
          d="M175 275 C 150 270, 130 280, 120 290"
          stroke="#E86A9B"
          strokeWidth="1"
          strokeOpacity="0.35"
          strokeLinecap="round"
        />
        <path
          d="M210 210 C 240 260, 270 310, 310 340"
          stroke="#E86A9B"
          strokeWidth="1"
          strokeOpacity="0.3"
          strokeLinecap="round"
        />
        <defs>
          <filter id="petalsBlur" x="20" y="20" width="360" height="360" filterUnits="userSpaceOnUse">
            <feGaussianBlur stdDeviation="10" />
          </filter>
        </defs>
      </svg>
    </div>
  );
};
