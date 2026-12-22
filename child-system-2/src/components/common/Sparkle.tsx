import React from 'react';

interface SparkleProps {
  className?: string;
  twinkle?: boolean;
  size?: number;
}

export const Sparkle: React.FC<SparkleProps> = ({ className = '', twinkle = true, size = 18 }) => {
  return (
    <span
      className={`inline-flex items-center justify-center align-middle ${twinkle ? 'animate-twinkle' : ''} ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full text-[#E86A9B]"
      >
        {/* Primary 4-point star */}
        <path
          d="M12 2C12 7.52285 16.4772 12 22 12C16.4772 12 12 16.4772 12 22C12 16.4772 7.52285 12 2 12C7.52285 12 12 7.52285 12 2Z"
          fill="currentColor"
        />
        {/* Secondary miniature companion star */}
        <path
          d="M19.5 4.5C19.5 5.88 20.62 7 22 7C20.62 7 19.5 8.12 19.5 9.5C19.5 8.12 18.38 7 17 7C18.38 7 19.5 5.88 19.5 4.5Z"
          fill="currentColor"
          fillOpacity="0.6"
        />
      </svg>
    </span>
  );
};
