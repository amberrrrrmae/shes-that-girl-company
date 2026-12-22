import React from "react";

// Signature Squiggle from poise-paper-journal.base44.app
export const Squiggle: React.FC<{
  className?: string;
  stroke?: string;
  animate?: boolean;
}> = ({ className = "h-6 w-16", stroke = "currentColor", animate = false }) => {
  return (
    <svg viewBox="0 0 68 26" fill="none" aria-hidden="true" className={className}>
      <path
        d="M3 18C7 5 13 5 16 14c3 9 9 9 12 0 3-9 9-9 12 0 3 9 9 9 12 0"
        stroke={stroke}
        strokeWidth="3.4"
        strokeLinecap="round"
        style={
          animate
            ? {
                strokeDasharray: 200,
                strokeDashoffset: 200,
                animation: "pp-draw 1.6s cubic-bezier(.22,1,.36,1) .3s forwards",
              }
            : undefined
        }
      />
      <style>{`@keyframes pp-draw { to { stroke-dashoffset: 0; } }`}</style>
    </svg>
  );
};

// Aliased for legacy compatibility
export const SquiggleIcon = Squiggle;

// Flourish swirl underline
export const FlourishSwirl: React.FC<{ className?: string; color?: string }> = ({
  className = "w-28 h-5",
  color = "currentColor",
}) => (
  <svg
    viewBox="0 0 120 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M4 14C24 4 48 20 68 12C88 4 106 18 116 10"
      stroke={color}
      strokeWidth="3.5"
      strokeLinecap="round"
    />
  </svg>
);

// Primary Wordmark "Poise on Paper" with squiggle
export const WordmarkLogo: React.FC<{
  tone?: "light" | "dark";
  className?: string;
  squiggle?: boolean;
}> = ({ tone = "dark", className = "", squiggle = true }) => {
  return (
    <span
      className={`inline-flex items-center gap-2 font-heading leading-none ${
        tone === "light" ? "text-butter" : "text-oxblood"
      } ${className}`}
    >
      {squiggle && <Squiggle className="h-5 w-12 shrink-0 text-sky" stroke="currentColor" />}
      <span className="tracking-tight">Poise on Paper</span>
    </span>
  );
};

// Alternative Logo: Sky-blue stamp card with wobbly edge & offset oxblood shadow (Authentic Brand Asset)
export const AltLogo: React.FC<{
  className?: string;
  compact?: boolean;
  onClick?: () => void;
}> = ({ className = "", compact = false, onClick }) => {
  return (
    <span
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      className={`relative inline-flex items-center justify-center cursor-pointer transition-transform hover:scale-105 active:scale-95 ${className}`}
    >
      <img
        src="/brand/alt-logo-card.png"
        alt="Poise on Paper"
        className={`${compact ? "h-8 sm:h-9" : "h-10 sm:h-12"} w-auto object-contain drop-shadow-sm`}
      />
    </span>
  );
};

// Submark: Handcrafted monogram squiggle + 'P' (Authentic Brand Asset)
export const SubmarkLogo: React.FC<{
  className?: string;
  tone?: "light" | "dark";
  size?: "sm" | "md" | "lg";
}> = ({ className = "", tone = "dark", size = "md" }) => {
  const heightClass = size === "sm" ? "h-5" : size === "lg" ? "h-9" : "h-7";
  return (
    <span
      className={`inline-flex items-center justify-center select-none ${className}`}
      aria-label="Poise on Paper Submark"
    >
      <img
        src={tone === "light" ? "/brand/submark-light.png" : "/brand/submark-transparent.png"}
        alt="Poise on Paper Submark"
        className={`${heightClass} w-auto object-contain`}
      />
    </span>
  );
};

// Backward-compatible wrappers
export const BrandAltLogo: React.FC<{
  size?: "sm" | "md" | "lg";
  onClick?: () => void;
  className?: string;
}> = ({ size = "md", onClick, className = "" }) => {
  return <AltLogo compact={size === "sm"} onClick={onClick} className={className} />;
};

export const BrandWordmark: React.FC<{
  theme?: "light" | "dark";
  className?: string;
  animate?: boolean;
}> = ({ theme = "light", className = "" }) => {
  return <WordmarkLogo tone={theme === "light" ? "dark" : "light"} className={className} />;
};

export const Submark: React.FC<{
  className?: string;
  theme?: "oxblood" | "cream";
  size?: number;
}> = ({ className = "", theme = "oxblood", size }) => {
  const sizeStyle = size ? { width: `${size}px`, height: `${size}px` } : undefined;
  return (
    <span style={sizeStyle} className="inline-flex items-center justify-center">
      <SubmarkLogo tone={theme === "cream" ? "light" : "dark"} className={className} />
    </span>
  );
};

export const BrandSubmark = Submark;
