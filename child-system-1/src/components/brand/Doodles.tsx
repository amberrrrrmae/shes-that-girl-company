import React from "react";

// Hand-drawn wavy washi tape strip
export const WashiTape: React.FC<{
  className?: string;
  tone?: "butter" | "sky" | "royal" | "coral" | "mint";
  rotate?: string;
}> = ({ className = "w-28 h-6", tone = "butter", rotate = "-2deg" }) => {
  const colors = {
    butter: "rgba(255, 249, 199, 0.88)",
    sky: "rgba(192, 230, 255, 0.88)",
    royal: "rgba(55, 90, 164, 0.25)",
    coral: "rgba(255, 180, 162, 0.88)",
    mint: "rgba(200, 240, 215, 0.88)",
  };

  return (
    <div
      style={{
        transform: `rotate(${rotate})`,
        backgroundColor: colors[tone],
        clipPath:
          "polygon(0% 15%, 4% 0%, 96% 0%, 100% 20%, 98% 85%, 94% 100%, 5% 100%, 0% 80%)",
      }}
      className={`relative inline-block border-y border-dashed border-[#5E0A0A]/30 backdrop-blur-xs shadow-xs pointer-events-none ${className}`}
    />
  );
};

// Hand-drawn sparkly stars
export const DoodleSparkle: React.FC<{ className?: string; color?: string }> = ({
  className = "w-6 h-6",
  color = "currentColor",
}) => (
  <svg
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M20 2C20 12 28 20 38 20C28 20 20 28 20 38C20 28 12 20 2 20C12 20 20 12 20 2Z"
      fill={color}
      stroke="#5E0A0A"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <circle cx="20" cy="20" r="2.5" fill="#FFF9C7" />
  </svg>
);

// Cute cartoon fountain pen with ink drop
export const DoodleFountainPen: React.FC<{ className?: string }> = ({
  className = "w-10 h-10",
}) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <g transform="rotate(-35 32 32)">
      {/* Pen Body */}
      <rect x="26" y="8" width="12" height="32" rx="3" fill="#C0E6FF" stroke="#5E0A0A" strokeWidth="2.5" />
      <rect x="29" y="12" width="6" height="24" rx="1.5" fill="#FFF9C7" />
      {/* Brass Nib Collar */}
      <polygon points="26,40 38,40 35,48 29,48" fill="#FFF9C7" stroke="#5E0A0A" strokeWidth="2.5" />
      {/* Pen Nib */}
      <path
        d="M29 48L32 58L35 48Z"
        fill="#5E0A0A"
        stroke="#5E0A0A"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Nib slit */}
      <line x1="32" y1="48" x2="32" y2="54" stroke="#FFF9C7" strokeWidth="1.5" />
      <circle cx="32" cy="51" r="1" fill="#FFF9C7" />
      {/* Little Ink Drop */}
      <path
        d="M32 60C30.5 60 29.5 61.2 29.5 62.5C29.5 63.8 30.6 65 32 65C33.4 65 34.5 63.8 34.5 62.5C34.5 61.2 33.5 60 32 60Z"
        fill="#375AA4"
      />
    </g>
  </svg>
);

// Cute steaming coffee/tea cup doodle (Atelier desk vibe)
export const DoodleCoffeeMug: React.FC<{ className?: string }> = ({
  className = "w-10 h-10",
}) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Steam curls */}
    <path d="M24 16C26 12 22 8 24 4" stroke="#5E0A0A" strokeWidth="2" strokeLinecap="round" />
    <path d="M32 14C34 10 30 6 32 2" stroke="#5E0A0A" strokeWidth="2" strokeLinecap="round" />
    <path d="M40 16C42 12 38 8 40 4" stroke="#5E0A0A" strokeWidth="2" strokeLinecap="round" />
    {/* Mug Cup */}
    <rect x="18" y="20" width="28" height="26" rx="6" fill="#FFF9C7" stroke="#5E0A0A" strokeWidth="2.5" />
    {/* Mug Handle */}
    <path
      d="M46 25C51 25 54 28 54 33C54 38 51 41 46 41"
      stroke="#5E0A0A"
      strokeWidth="2.5"
      strokeLinecap="round"
      fill="none"
    />
    {/* Cute smiling face */}
    <circle cx="27" cy="32" r="1.5" fill="#5E0A0A" />
    <circle cx="37" cy="32" r="1.5" fill="#5E0A0A" />
    <path d="M29 36C31 38 33 38 35 36" stroke="#5E0A0A" strokeWidth="2" strokeLinecap="round" />
    {/* Saucer */}
    <ellipse cx="32" cy="50" rx="20" ry="4" fill="#C0E6FF" stroke="#5E0A0A" strokeWidth="2.5" />
  </svg>
);

// Cartoon studio cat peeking over card
export const DoodlePeekingCat: React.FC<{ className?: string }> = ({
  className = "w-16 h-12",
}) => (
  <svg
    viewBox="0 0 80 50"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Cat Ears */}
    <polygon points="20,24 12,2 30,14" fill="#FFF9C7" stroke="#5E0A0A" strokeWidth="2.5" strokeLinejoin="round" />
    <polygon points="18,18 15,7 24,13" fill="#FFB4A2" />
    <polygon points="60,24 68,2 50,14" fill="#FFF9C7" stroke="#5E0A0A" strokeWidth="2.5" strokeLinejoin="round" />
    <polygon points="62,18 65,7 56,13" fill="#FFB4A2" />
    {/* Cat Head */}
    <ellipse cx="40" cy="30" rx="26" ry="18" fill="#FFF9C7" stroke="#5E0A0A" strokeWidth="2.5" />
    {/* Eyes (Happy winking arcs) */}
    <path d="M28 28C30 25 34 25 36 28" stroke="#5E0A0A" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M44 28C46 25 50 25 52 28" stroke="#5E0A0A" strokeWidth="2.5" strokeLinecap="round" />
    {/* Nose & Mouth */}
    <polygon points="38,32 42,32 40,34" fill="#FFB4A2" />
    <path d="M37 35C39 37 40 37 40 35C40 37 41 37 43 35" stroke="#5E0A0A" strokeWidth="2" strokeLinecap="round" />
    {/* Whiskers */}
    <line x1="16" y1="30" x2="25" y2="32" stroke="#5E0A0A" strokeWidth="1.8" strokeLinecap="round" />
    <line x1="15" y1="36" x2="25" y2="35" stroke="#5E0A0A" strokeWidth="1.8" strokeLinecap="round" />
    <line x1="64" y1="30" x2="55" y2="32" stroke="#5E0A0A" strokeWidth="1.8" strokeLinecap="round" />
    <line x1="65" y1="36" x2="55" y2="35" stroke="#5E0A0A" strokeWidth="1.8" strokeLinecap="round" />
    {/* Little Paws holding the ledge */}
    <ellipse cx="26" cy="48" rx="6" ry="4" fill="#FFF9C7" stroke="#5E0A0A" strokeWidth="2" />
    <ellipse cx="54" cy="48" rx="6" ry="4" fill="#FFF9C7" stroke="#5E0A0A" strokeWidth="2" />
  </svg>
);

// Hand-drawn curved arrow with cartoon arrowhead
export const DoodleArrow: React.FC<{
  className?: string;
  direction?: "right-down" | "left-down" | "curve-up";
  color?: string;
}> = ({ className = "w-16 h-12", direction = "right-down", color = "#5E0A0A" }) => {
  return (
    <svg
      viewBox="0 0 80 60"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {direction === "right-down" && (
        <>
          <path
            d="M8 12C32 4 58 16 66 42"
            stroke={color}
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray="1 1"
          />
          <path
            d="M54 38L67 44L69 30"
            stroke={color}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
      {direction === "left-down" && (
        <>
          <path
            d="M72 12C48 4 22 16 14 42"
            stroke={color}
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray="1 1"
          />
          <path
            d="M26 38L13 44L11 30"
            stroke={color}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
      {direction === "curve-up" && (
        <>
          <path
            d="M10 48C28 44 54 36 62 16"
            stroke={color}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M50 18L64 14L62 28"
            stroke={color}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
    </svg>
  );
};

// Cheerful cartoon daisy flower doodle
export const DoodleDaisy: React.FC<{ className?: string }> = ({
  className = "w-8 h-8",
}) => (
  <svg
    viewBox="0 0 50 50"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Petals */}
    {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
      <ellipse
        key={angle}
        cx="25"
        cy="12"
        rx="5"
        ry="8"
        fill="#C0E6FF"
        stroke="#5E0A0A"
        strokeWidth="2"
        transform={`rotate(${angle} 25 25)`}
      />
    ))}
    {/* Center */}
    <circle cx="25" cy="25" r="7.5" fill="#FFF9C7" stroke="#5E0A0A" strokeWidth="2.5" />
    <circle cx="23" cy="23" r="1.5" fill="#5E0A0A" />
    <circle cx="27" cy="23" r="1.5" fill="#5E0A0A" />
    <path d="M23 27C24.5 28.5 25.5 28.5 27 27" stroke="#5E0A0A" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

// Retro cartoon wavy stamp badge
export const CartoonBadge: React.FC<{
  children: React.ReactNode;
  tone?: "butter" | "sky" | "oxblood" | "coral";
  className?: string;
  rotate?: string;
}> = ({ children, tone = "butter", className = "", rotate = "-2deg" }) => {
  const tones = {
    butter: "bg-[#FFF9C7] text-[#5E0A0A] border-[#5E0A0A]",
    sky: "bg-[#C0E6FF] text-[#5E0A0A] border-[#5E0A0A]",
    oxblood: "bg-[#5E0A0A] text-[#FFF9C7] border-[#FFF9C7]",
    coral: "bg-[#FFB4A2] text-[#5E0A0A] border-[#5E0A0A]",
  };

  return (
    <span
      style={{ transform: `rotate(${rotate})` }}
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border-2 shadow-[2px_2px_0_#5E0A0A] select-none uppercase tracking-wider ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
};

// Comic speech bubble
export const SpeechBubble: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = "" }) => (
  <div
    className={`relative bg-[#FFF9C7] text-[#5E0A0A] border-2 border-[#5E0A0A] rounded-2xl px-3.5 py-1.5 text-xs font-bold shadow-[3px_3px_0_#5E0A0A] inline-flex items-center gap-1.5 ${className}`}
  >
    {children}
    {/* Tail */}
    <div
      className="absolute -bottom-2 left-4 w-0 h-0 border-x-4 border-x-transparent border-t-8 border-t-[#5E0A0A]"
      aria-hidden="true"
    />
    <div
      className="absolute -bottom-1.5 left-4 w-0 h-0 border-x-3 border-x-transparent border-t-6 border-t-[#FFF9C7]"
      aria-hidden="true"
    />
  </div>
);

// Cartoon ink bottle doodle with cork and label
export const DoodleInkBottle: React.FC<{ className?: string }> = ({
  className = "w-10 h-10",
}) => (
  <svg
    viewBox="0 0 60 60"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Cork */}
    <rect x="24" y="6" width="12" height="6" rx="2" fill="#D4A373" stroke="#5E0A0A" strokeWidth="2" />
    {/* Bottle Neck */}
    <rect x="22" y="12" width="16" height="5" fill="#C0E6FF" stroke="#5E0A0A" strokeWidth="2" />
    {/* Bottle Body */}
    <rect x="12" y="17" width="36" height="36" rx="8" fill="#C0E6FF" stroke="#5E0A0A" strokeWidth="2.5" />
    {/* Ink Level */}
    <path
      d="M13 32C18 30 24 33 30 32C36 31 42 33 47 32V45C47 49 43 52 39 52H21C17 52 13 49 13 45V32Z"
      fill="#375AA4"
    />
    {/* Label */}
    <rect x="18" y="24" width="24" height="16" rx="3" fill="#FFF9C7" stroke="#5E0A0A" strokeWidth="1.8" />
    <text x="30" y="35" textAnchor="middle" fill="#5E0A0A" fontSize="9" fontWeight="bold" fontFamily="sans-serif">
      INK
    </text>
  </svg>
);

// Cartoon paperclip doodle
export const DoodlePaperClip: React.FC<{ className?: string }> = ({
  className = "w-8 h-8",
}) => (
  <svg
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M14 18V28C14 32.4 17.6 36 22 36C26.4 36 30 32.4 30 28V12C30 6.5 25.5 2 20 2C14.5 2 10 6.5 10 12V28C10 30.2 11.8 32 14 32C16.2 32 18 30.2 18 28V14"
      stroke="#5E0A0A"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

// Cartoon botanical leaf charm doodle
export const DoodleBotanicalLeaf: React.FC<{ className?: string }> = ({
  className = "w-8 h-8",
}) => (
  <svg
    viewBox="0 0 50 50"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Ring loop */}
    <circle cx="25" cy="8" r="4" stroke="#5E0A0A" strokeWidth="2.5" fill="#FFF9C7" />
    {/* Leaf Body */}
    <path
      d="M25 12C36 18 38 32 25 44C12 32 14 18 25 12Z"
      fill="#C0E6FF"
      stroke="#5E0A0A"
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
    {/* Veins */}
    <line x1="25" y1="14" x2="25" y2="42" stroke="#5E0A0A" strokeWidth="2" />
    <path d="M25 22L32 20M25 28L33 26M25 34L30 33" stroke="#5E0A0A" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M25 22L18 20M25 28L17 26M25 34L20 33" stroke="#5E0A0A" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

// Cartoon wax seal with monogram P
export const DoodleWaxSeal: React.FC<{ className?: string }> = ({
  className = "w-10 h-10",
}) => (
  <svg
    viewBox="0 0 60 60"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Wobbly wax perimeter */}
    <path
      d="M30 4C36 4 41 8 47 7C53 6 56 12 58 18C60 24 57 29 57 35C57 41 59 47 55 52C51 57 45 56 39 58C33 60 27 59 22 57C17 55 11 58 7 53C3 48 5 42 4 36C3 30 1 25 3 19C5 13 10 9 16 8C22 7 24 4 30 4Z"
      fill="#5E0A0A"
      stroke="#5E0A0A"
      strokeWidth="2"
    />
    {/* Inner ring */}
    <circle cx="30" cy="31" r="17" fill="#801010" stroke="#FFF9C7" strokeWidth="1.5" strokeDasharray="2 2" />
    {/* Stamp P */}
    <text x="30" y="38" textAnchor="middle" fill="#FFF9C7" fontSize="20" fontWeight="bold" fontFamily="serif">
      P
    </text>
  </svg>
);

