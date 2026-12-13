import React from 'react';

interface LogoProps {
  className?: string;
  color?: string;
  accentColor?: string;
}

/**
 * Primary Ornate Crest Logo — matches the brand board top banner:
 * Filigree cartouche surrounding "SHE'S THAT GIRL", curved "COMPANY", "EST. 2026".
 */
export const PrimaryCrestLogo: React.FC<LogoProps> = ({
  className = 'w-72 h-auto',
  color = '#AF1718',
  accentColor = '#AF1718',
}) => (
  <svg
    viewBox="0 0 420 210"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-label="She's That Girl Company Est. 2026 Primary Crest"
  >
    {/* Top & Bottom Symmetrical Ribbon Loops */}
    <path
      d="M210 14 C196 14 190 28 198 42 C206 56 218 52 214 36 C210 22 224 14 238 22 C250 29 246 46 228 52 C192 64 134 52 104 82 C88 98 88 112 104 128 C134 158 192 146 228 158 C246 164 250 181 238 188 C224 196 210 188 214 174 C218 158 206 154 198 168 C190 182 196 196 210 196"
      stroke={accentColor}
      strokeWidth="1.2"
      strokeLinecap="round"
    />
    <path
      d="M210 14 C224 14 230 28 222 42 C214 56 202 52 206 36 C210 22 196 14 182 22 C170 29 174 46 192 52 C228 64 286 52 316 82 C332 98 332 112 316 128 C286 158 228 146 192 158 C174 164 170 181 182 188 C196 196 210 188 206 174 C202 158 214 154 222 168 C230 182 224 196 210 196"
      stroke={accentColor}
      strokeWidth="1.2"
      strokeLinecap="round"
    />
    {/* Outer Cartouche Frame */}
    <path
      d="M112 72 C152 44 268 44 308 72 C354 104 354 106 308 138 C268 166 152 166 112 138 C66 106 66 104 112 72 Z"
      stroke={accentColor}
      strokeWidth="1.35"
    />
    {/* Left & Right Filigree Curls */}
    <path
      d="M84 105 C62 96 54 78 70 72 C82 68 88 82 78 90 C68 98 54 112 70 128 C82 139 92 126 80 116"
      stroke={accentColor}
      strokeWidth="1.15"
      strokeLinecap="round"
    />
    <path
      d="M336 105 C358 96 366 78 350 72 C338 68 332 82 342 90 C352 98 366 112 350 128 C338 139 328 126 340 116"
      stroke={accentColor}
      strokeWidth="1.15"
      strokeLinecap="round"
    />
    {/* Inner Side Flourishes beside COMPANY */}
    <path
      d="M114 121 C128 121 136 113 145 117 C151 120 148 127 141 125 C136 124 139 116 154 122"
      stroke={accentColor}
      strokeWidth="1.2"
      strokeLinecap="round"
    />
    <path
      d="M306 121 C292 121 284 113 275 117 C269 120 272 127 279 125 C284 124 281 116 266 122"
      stroke={accentColor}
      strokeWidth="1.2"
      strokeLinecap="round"
    />
    {/* Main Wordmark */}
    <text
      x="210"
      y="99"
      textAnchor="middle"
      fill={color}
      style={{
        fontFamily: "'Playfair Display', Georgia, serif",
        fontWeight: 700,
        fontSize: '21px',
        letterSpacing: '0.07em',
      }}
    >
      SHE&apos;S THAT GIRL
    </text>
    {/* Arched COMPANY */}
    <defs>
      <path id="company-arch-primary" d="M 155,119 Q 210,130 265,119" />
    </defs>
    <text
      fill={color}
      style={{
        fontFamily: "'Cinzel', Georgia, serif",
        fontWeight: 600,
        fontSize: '11.5px',
        letterSpacing: '0.18em',
      }}
    >
      <textPath href="#company-arch-primary" startOffset="50%" textAnchor="middle">
        COMPANY
      </textPath>
    </text>
    {/* EST. 2026 */}
    <text
      x="210"
      y="141"
      textAnchor="middle"
      fill={color}
      style={{
        fontFamily: "'Cinzel', Georgia, serif",
        fontWeight: 600,
        fontSize: '6.5px',
        letterSpacing: '0.24em',
      }}
    >
      EST. 2026
    </text>
  </svg>
);

/**
 * Alternate Wordmark Logo — matches brand board Alternate Logo (right):
 * Top symmetrical scrollwork with 3-petal motif, "SHE'S THAT GIRL", curved "COMPANY", bottom scrollwork, "EST. 2026".
 */
export const AlternateWordmarkLogo: React.FC<LogoProps> = ({
  className = 'w-56 h-auto',
  color = '#AF1718',
  accentColor = '#AF1718',
}) => (
  <svg
    viewBox="0 0 340 128"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-label="She's That Girl Company Alternate Wordmark"
  >
    {/* Top Center Flourish + 3 Petals */}
    <path
      d="M170 18 C170 11 166 8 170 6 C174 8 170 11 170 18 Z"
      fill={accentColor}
    />
    <path
      d="M164 20 C158 14 155 17 159 22 Z"
      fill={accentColor}
    />
    <path
      d="M176 20 C182 14 185 17 181 22 Z"
      fill={accentColor}
    />
    <path
      d="M156 26 C132 24 98 16 86 24 C78 29 84 36 92 32 C98 29 94 21 86 24"
      stroke={accentColor}
      strokeWidth="1.2"
      strokeLinecap="round"
    />
    <path
      d="M184 26 C208 24 242 16 254 24 C262 29 256 36 248 32 C242 29 246 21 254 24"
      stroke={accentColor}
      strokeWidth="1.2"
      strokeLinecap="round"
    />

    {/* SHE'S THAT GIRL */}
    <text
      x="170"
      y="58"
      textAnchor="middle"
      fill={color}
      style={{
        fontFamily: "'Playfair Display', Georgia, serif",
        fontWeight: 700,
        fontSize: '23px',
        letterSpacing: '0.07em',
      }}
    >
      SHE&apos;S THAT GIRL
    </text>

    {/* Arched COMPANY */}
    <defs>
      <path id="company-arch-alt" d="M 110,80 Q 170,92 230,80" />
    </defs>
    <text
      fill={color}
      style={{
        fontFamily: "'Cinzel', Georgia, serif",
        fontWeight: 600,
        fontSize: '12.5px',
        letterSpacing: '0.18em',
      }}
    >
      <textPath href="#company-arch-alt" startOffset="50%" textAnchor="middle">
        COMPANY
      </textPath>
    </text>

    {/* Bottom Symmetrical Scrollwork */}
    <path
      d="M78 90 C96 90 108 79 118 84 C126 88 122 97 114 94 C108 92 112 83 128 89"
      stroke={accentColor}
      strokeWidth="1.2"
      strokeLinecap="round"
    />
    <path
      d="M262 90 C244 90 232 79 222 84 C214 88 218 97 226 94 C232 92 228 83 212 89"
      stroke={accentColor}
      strokeWidth="1.2"
      strokeLinecap="round"
    />

    {/* EST. 2026 */}
    <text
      x="170"
      y="108"
      textAnchor="middle"
      fill={color}
      style={{
        fontFamily: "'Cinzel', Georgia, serif",
        fontWeight: 700,
        fontSize: '7.5px',
        letterSpacing: '0.25em',
      }}
    >
      EST. 2026
    </text>
  </svg>
);

/**
 * Sub-Logo / Monogram 'G' — matches brand board Alternate Logo (left):
 * Serif crimson "G" surrounded by asymmetrical swirling filigree scrollwork.
 */
export const MonogramGLogo: React.FC<LogoProps> = ({
  className = 'w-12 h-12',
  color = '#AF1718',
  accentColor = '#AF1718',
}) => (
  <svg
    viewBox="0 0 110 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-label="She's That Girl Monogram G Sub-Logo"
  >
    {/* Top & Left Swirling Filigree */}
    <path
      d="M52 14 C34 10 22 22 25 38 C28 52 16 62 24 76 C30 85 40 82 34 72 C29 64 20 74 28 88"
      stroke={accentColor}
      strokeWidth="1.35"
      strokeLinecap="round"
    />
    <path
      d="M52 14 C68 18 76 10 82 18 C87 24 79 31 73 27 C69 24 76 18 85 24"
      stroke={accentColor}
      strokeWidth="1.3"
      strokeLinecap="round"
    />
    {/* Right Swirling Filigree */}
    <path
      d="M84 34 C94 48 80 62 88 76 C93 85 83 94 76 88 C71 84 78 77 84 82"
      stroke={accentColor}
      strokeWidth="1.3"
      strokeLinecap="round"
    />
    {/* Bottom Flourish */}
    <path
      d="M32 98 C46 94 58 106 72 99 C79 95 75 88 68 92 C63 95 69 102 80 100"
      stroke={accentColor}
      strokeWidth="1.35"
      strokeLinecap="round"
    />
    {/* Serif G */}
    <text
      x="54"
      y="76"
      textAnchor="middle"
      fill={color}
      style={{
        fontFamily: "'Playfair Display', Georgia, serif",
        fontWeight: 700,
        fontSize: '52px',
      }}
    >
      G
    </text>
  </svg>
);

/**
 * Ornate Double-Line Corner Frame matching the brand board's pink header border.
 */
export const OrnateCornerFrame: React.FC<{
  className?: string;
  color?: string;
}> = ({ className = '', color = '#AF1718' }) => (
  <div className={`pointer-events-none absolute inset-2 sm:inset-3 ${className}`}>
    <div
      className="absolute inset-0 border rounded-sm"
      style={{ borderColor: color, opacity: 0.45 }}
    />
    <div
      className="absolute inset-1.5 border rounded-sm"
      style={{ borderColor: color, opacity: 0.28 }}
    />
    {/* 4 Corner SVG Flourishes */}
    {[
      'top-0 left-0',
      'top-0 right-0 -scale-x-100',
      'bottom-0 left-0 -scale-y-100',
      'bottom-0 right-0 -scale-x-100 -scale-y-100',
    ].map((pos, idx) => (
      <svg
        key={idx}
        viewBox="0 0 64 64"
        fill="none"
        className={`absolute w-10 h-10 sm:w-12 sm:h-12 ${pos}`}
      >
        <path
          d="M6 48 C6 28 18 22 24 14 C28 9 20 5 16 11 C13 16 21 20 34 12 C42 7 50 7 56 10"
          stroke={color}
          strokeWidth="1.35"
          strokeLinecap="round"
          opacity="0.7"
        />
        <path
          d="M12 36 C16 26 26 24 30 18"
          stroke={color}
          strokeWidth="1"
          strokeLinecap="round"
          opacity="0.45"
        />
      </svg>
    ))}
  </div>
);
