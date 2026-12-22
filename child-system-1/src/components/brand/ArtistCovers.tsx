import React from "react";

// Artist 1: Midnight Cat & Starry Pages (Indie Cartoonist Studio)
export const ArtistCoverCat: React.FC<{ className?: string }> = ({ className = "w-full h-full" }) => (
  <svg viewBox="0 0 300 400" className={className} xmlns="http://www.w3.org/2000/svg">
    <rect width="300" height="400" rx="16" fill="#1C2541" />
    {/* Golden Spine Band */}
    <rect x="0" y="0" width="22" height="400" fill="#E0A96D" />
    <line x1="22" y1="0" x2="22" y2="400" stroke="#5E0A0A" strokeWidth="2" strokeDasharray="4 4" />
    
    {/* Constellation lines */}
    <path d="M50 60L90 40L140 70L200 45L250 80" stroke="#FFF9C7" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.6" />
    <circle cx="50" cy="60" r="3" fill="#FFF9C7" />
    <circle cx="90" cy="40" r="4" fill="#FFF9C7" />
    <circle cx="140" cy="70" r="3" fill="#FFF9C7" />
    <circle cx="200" cy="45" r="5" fill="#FFD166" />
    <circle cx="250" cy="80" r="3.5" fill="#FFF9C7" />

    {/* Big Crescent Moon with sleepy smiling face */}
    <path d="M220 70C200 70 185 85 185 105C185 125 200 140 220 140C210 140 195 130 195 105C195 80 210 70 220 70Z" fill="#FFF9C7" stroke="#E0A96D" strokeWidth="2" />
    <circle cx="192" cy="100" r="1.5" fill="#5E0A0A" />

    {/* Cute Chunky Cartoon White Cat sitting on a giant notebook */}
    <g transform="translate(90, 160)">
      {/* Giant open journal */}
      <polygon points="10,130 110,130 130,150 -10,150" fill="#FFF9C7" stroke="#5E0A0A" strokeWidth="3" />
      <polygon points="10,135 110,135 130,155 -10,155" fill="#C0E6FF" stroke="#5E0A0A" strokeWidth="2" />

      {/* Cat Body */}
      <ellipse cx="60" cy="90" rx="38" ry="32" fill="#FEF5EE" stroke="#5E0A0A" strokeWidth="3" />
      {/* Cat Tail curled */}
      <path d="M24 100C10 105 5 85 18 80" stroke="#FEF5EE" strokeWidth="9" strokeLinecap="round" />
      <path d="M24 100C10 105 5 85 18 80" stroke="#5E0A0A" strokeWidth="3" strokeLinecap="round" fill="none" />
      {/* Cat Head */}
      <ellipse cx="60" cy="50" rx="28" ry="22" fill="#FEF5EE" stroke="#5E0A0A" strokeWidth="3" />
      {/* Cat Ears */}
      <polygon points="40,36 32,12 50,30" fill="#FEF5EE" stroke="#5E0A0A" strokeWidth="3" strokeLinejoin="round" />
      <polygon points="39,30 35,18 47,26" fill="#FFB4A2" />
      <polygon points="80,36 88,12 70,30" fill="#FEF5EE" stroke="#5E0A0A" strokeWidth="3" strokeLinejoin="round" />
      <polygon points="81,30 85,18 73,26" fill="#FFB4A2" />
      {/* Cute face */}
      <circle cx="48" cy="48" r="3.5" fill="#5E0A0A" />
      <circle cx="72" cy="48" r="3.5" fill="#5E0A0A" />
      <circle cx="50" cy="46" r="1.2" fill="#FFFFFF" />
      <circle cx="74" cy="46" r="1.2" fill="#FFFFFF" />
      {/* Rosy cheeks */}
      <circle cx="42" cy="54" r="4.5" fill="#FFB4A2" opacity="0.8" />
      <circle cx="78" cy="54" r="4.5" fill="#FFB4A2" opacity="0.8" />
      {/* Nose and mouth */}
      <polygon points="58,52 62,52 60,55" fill="#FFB4A2" />
      <path d="M56 56C58 58 60 58 60 56C60 58 62 58 64 56" stroke="#5E0A0A" strokeWidth="2" strokeLinecap="round" />
      {/* Little glasses */}
      <circle cx="48" cy="48" r="8" stroke="#E0A96D" strokeWidth="2" fill="none" />
      <circle cx="72" cy="48" r="8" stroke="#E0A96D" strokeWidth="2" fill="none" />
      <line x1="56" y1="48" x2="64" y2="48" stroke="#E0A96D" strokeWidth="2" />
    </g>

    {/* Sparkles around */}
    <g transform="translate(60, 110)">
      <path d="M0 10C5 10 10 5 10 0C10 5 15 10 20 10C15 10 10 15 10 20C10 15 5 10 0 10Z" fill="#FFF9C7" />
    </g>
    <g transform="translate(220, 240)">
      <path d="M0 8C4 8 8 4 8 0C8 4 12 8 16 8C12 8 8 12 8 16C8 12 4 8 0 8Z" fill="#FFF9C7" />
    </g>

    {/* Bottom Title Banner */}
    <rect x="40" y="335" width="220" height="38" rx="10" fill="#FFF9C7" stroke="#5E0A0A" strokeWidth="2.5" />
    <text x="150" y="358" textAnchor="middle" fill="#5E0A0A" fontFamily="sans-serif" fontWeight="bold" fontSize="13" letterSpacing="0.08em">
      MIDNIGHT WRITER CAT
    </text>
  </svg>
);

// Artist 2: Botanical Bloom & Sunny Daisies
export const ArtistCoverDaisy: React.FC<{ className?: string }> = ({ className = "w-full h-full" }) => (
  <svg viewBox="0 0 300 400" className={className} xmlns="http://www.w3.org/2000/svg">
    <rect width="300" height="400" rx="16" fill="#FFF9C7" />
    {/* Rose Pink Spine */}
    <rect x="0" y="0" width="22" height="400" fill="#FFB4A2" />
    <line x1="22" y1="0" x2="22" y2="400" stroke="#5E0A0A" strokeWidth="2" strokeDasharray="4 4" />

    {/* Wavy checkered background grid */}
    <g opacity="0.25" stroke="#5E0A0A" strokeWidth="1">
      {[40, 80, 120, 160, 200, 240, 280].map((x) => (
        <line key={x} x1={x} y1="0" x2={x} y2="400" />
      ))}
      {[50, 100, 150, 200, 250, 300, 350].map((y) => (
        <line key={y} x1="0" y1={y} x2="300" y2={y} />
      ))}
    </g>

    {/* Large Central Happy Daisy Flower */}
    <g transform="translate(150, 170)">
      {/* Petals */}
      {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
        <ellipse
          key={angle}
          cx="0"
          cy="-55"
          rx="18"
          ry="32"
          fill="#FFFFFF"
          stroke="#5E0A0A"
          strokeWidth="3"
          transform={`rotate(${angle})`}
        />
      ))}
      {/* Center smiley flower face */}
      <circle cx="0" cy="0" r="34" fill="#FFB4A2" stroke="#5E0A0A" strokeWidth="3" />
      {/* Big cartoon eyes */}
      <ellipse cx="-11" cy="-4" rx="4.5" ry="6.5" fill="#5E0A0A" />
      <ellipse cx="11" cy="-4" rx="4.5" ry="6.5" fill="#5E0A0A" />
      <circle cx="-9" cy="-6" r="1.8" fill="#FFFFFF" />
      <circle cx="13" cy="-6" r="1.8" fill="#FFFFFF" />
      {/* Rosy cheeks */}
      <circle cx="-19" cy="8" r="6" fill="#FF8474" opacity="0.7" />
      <circle cx="19" cy="8" r="6" fill="#FF8474" opacity="0.7" />
      {/* Cute open smile */}
      <path d="M-8 8C-4 16 4 16 8 8Z" fill="#5E0A0A" />
    </g>

    {/* Cute cartoon bumblebee */}
    <g transform="translate(70, 80) rotate(-15)">
      {/* Wings */}
      <ellipse cx="10" cy="-8" rx="8" ry="12" fill="#C0E6FF" stroke="#5E0A0A" strokeWidth="2" opacity="0.9" />
      <ellipse cx="20" cy="-8" rx="7" ry="10" fill="#C0E6FF" stroke="#5E0A0A" strokeWidth="2" opacity="0.9" />
      {/* Bee Body */}
      <ellipse cx="15" cy="8" rx="14" ry="10" fill="#FFD166" stroke="#5E0A0A" strokeWidth="2.5" />
      <line x1="12" y1="-2" x2="12" y2="18" stroke="#5E0A0A" strokeWidth="3" />
      <line x1="18" y1="-2" x2="18" y2="18" stroke="#5E0A0A" strokeWidth="3" />
      <circle cx="6" cy="7" r="1.5" fill="#5E0A0A" />
      {/* Dotted flight loop */}
      <path d="M-25 15C-15 5 -10 25 0 10" stroke="#5E0A0A" strokeWidth="1.8" strokeDasharray="3 3" fill="none" />
    </g>

    {/* Bottom Title Banner */}
    <rect x="40" y="335" width="220" height="38" rx="10" fill="#5E0A0A" stroke="#FFF9C7" strokeWidth="2" />
    <text x="150" y="358" textAnchor="middle" fill="#FFF9C7" fontFamily="sans-serif" fontWeight="bold" fontSize="13" letterSpacing="0.08em">
      SUNSHINE & DAISIES
    </text>
  </svg>
);

// Artist 3: Coffee, Croissants & Quiet Desks
export const ArtistCoverCoffee: React.FC<{ className?: string }> = ({ className = "w-full h-full" }) => (
  <svg viewBox="0 0 300 400" className={className} xmlns="http://www.w3.org/2000/svg">
    <rect width="300" height="400" rx="16" fill="#C0E6FF" />
    {/* Blue Spine Band */}
    <rect x="0" y="0" width="22" height="400" fill="#375AA4" />
    <line x1="22" y1="0" x2="22" y2="400" stroke="#5E0A0A" strokeWidth="2" strokeDasharray="4 4" />

    {/* Steaming Giant Cartoon Mug */}
    <g transform="translate(85, 110)">
      {/* Floating hearts steam */}
      <path d="M30 -15C20 -30 45 -40 55 -25C65 -40 90 -30 80 -15C70 0 55 10 55 10C55 10 40 0 30 -15Z" fill="#FFB4A2" stroke="#5E0A0A" strokeWidth="2" />
      <path d="M85 -45C80 -55 95 -60 100 -50C105 -60 120 -55 115 -45C110 -35 100 -30 100 -30C100 -30 90 -35 85 -45Z" fill="#FFF9C7" stroke="#5E0A0A" strokeWidth="1.5" />

      {/* Mug Body */}
      <rect x="20" y="20" width="90" height="80" rx="18" fill="#FEF5EE" stroke="#5E0A0A" strokeWidth="3.5" />
      {/* Big Mug Handle */}
      <path
        d="M110 35C130 35 142 45 142 60C142 75 130 85 110 85"
        stroke="#5E0A0A"
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
      />
      {/* Coffee inside */}
      <ellipse cx="65" cy="24" rx="42" ry="10" fill="#5A3A2A" stroke="#5E0A0A" strokeWidth="2" />

      {/* Cute sleeping cartoon eyes on mug */}
      <path d="M45 55C50 62 60 62 65 55" stroke="#5E0A0A" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M75 55C80 62 90 62 95 55" stroke="#5E0A0A" strokeWidth="3" strokeLinecap="round" fill="none" />
      <circle cx="42" cy="65" r="5" fill="#FFB4A2" opacity="0.8" />
      <circle cx="98" cy="65" r="5" fill="#FFB4A2" opacity="0.8" />
    </g>

    {/* Golden Buttery Croissant doodle */}
    <g transform="translate(100, 240)">
      <path
        d="M10 25C25 5 75 5 90 25C80 40 65 42 50 35C35 42 20 40 10 25Z"
        fill="#FFD166"
        stroke="#5E0A0A"
        strokeWidth="3"
      />
      {/* Croissant segments */}
      <path d="M30 15C38 30 42 32 42 32" stroke="#5E0A0A" strokeWidth="2" strokeLinecap="round" />
      <path d="M70 15C62 30 58 32 58 32" stroke="#5E0A0A" strokeWidth="2" strokeLinecap="round" />
      <circle cx="50" cy="20" r="1.5" fill="#5E0A0A" />
    </g>

    {/* Bottom Title Banner */}
    <rect x="40" y="335" width="220" height="38" rx="10" fill="#FFF9C7" stroke="#5E0A0A" strokeWidth="2.5" />
    <text x="150" y="358" textAnchor="middle" fill="#5E0A0A" fontFamily="sans-serif" fontWeight="bold" fontSize="13" letterSpacing="0.08em">
      COFFEE & FRESH PAGES
    </text>
  </svg>
);

// Artist 4: Retro Dreamer & Doodled Clouds
export const ArtistCoverClouds: React.FC<{ className?: string }> = ({ className = "w-full h-full" }) => (
  <svg viewBox="0 0 300 400" className={className} xmlns="http://www.w3.org/2000/svg">
    <rect width="300" height="400" rx="16" fill="#FFB4A2" />
    {/* Butter Yellow Spine */}
    <rect x="0" y="0" width="22" height="400" fill="#FFF9C7" />
    <line x1="22" y1="0" x2="22" y2="400" stroke="#5E0A0A" strokeWidth="2" strokeDasharray="4 4" />

    {/* Big Fluffy Cartoon Cloud with Face */}
    <g transform="translate(60, 110)">
      <path
        d="M25 65C10 65 0 52 0 38C0 24 10 14 25 14C28 6 36 0 48 0C62 0 74 10 76 22C84 14 96 14 104 22C112 14 128 14 136 24C148 24 158 34 158 46C158 58 148 65 135 65Z"
        fill="#FFFFFF"
        stroke="#5E0A0A"
        strokeWidth="3.5"
      />
      {/* Cute sleeping face on cloud */}
      <path d="M60 38C65 44 72 44 76 38" stroke="#5E0A0A" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      <path d="M96 38C101 44 108 44 112 38" stroke="#5E0A0A" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      <circle cx="52" cy="42" r="4.5" fill="#FFB4A2" />
      <circle cx="120" cy="42" r="4.5" fill="#FFB4A2" />
    </g>

    {/* Little flying doodle stars with trails */}
    <g transform="translate(180, 210)">
      <path d="M0 12C8 12 12 8 12 0C12 8 16 12 24 12C16 12 12 16 12 24C12 16 8 12 0 12Z" fill="#FFF9C7" stroke="#5E0A0A" strokeWidth="2" />
    </g>
    <g transform="translate(70, 230)">
      <path d="M0 10C6 10 10 6 10 0C10 6 14 10 20 10C14 10 10 14 10 20C10 14 6 10 0 10Z" fill="#C0E6FF" stroke="#5E0A0A" strokeWidth="2" />
    </g>

    {/* Rainbow arch */}
    <path
      d="M70 290C70 240 230 240 230 290"
      stroke="#FFD166"
      strokeWidth="10"
      fill="none"
      strokeLinecap="round"
    />
    <path
      d="M70 290C70 240 230 240 230 290"
      stroke="#C0E6FF"
      strokeWidth="6"
      fill="none"
      strokeLinecap="round"
    />

    {/* Bottom Title Banner */}
    <rect x="40" y="335" width="220" height="38" rx="10" fill="#5E0A0A" stroke="#FFF9C7" strokeWidth="2" />
    <text x="150" y="358" textAnchor="middle" fill="#FFF9C7" fontFamily="sans-serif" fontWeight="bold" fontSize="13" letterSpacing="0.08em">
      RETRO DREAMER CLOUDS
    </text>
  </svg>
);

export const ARTIST_EDITIONS = [
  {
    id: "artist-cat",
    title: "Midnight Writer Cat",
    artist: "Hey Mady Studio (Manila)",
    coverComponent: ArtistCoverCat,
    badge: "Indie Doodler #1",
    tagline: "For late-night coffee, quiet lo-fi beats & constellation scribbles.",
    color: "#1C2541",
    accent: "#FFD166",
    price: 1350,
  },
  {
    id: "artist-daisy",
    title: "Sunshine & Daisies",
    artist: "Choleil Art Co. (Makati)",
    coverComponent: ArtistCoverDaisy,
    badge: "Staff Favorite",
    tagline: "Cheerful smiling botanicals & happy bumblebees for daily gratitude.",
    color: "#FFF9C7",
    accent: "#FF8474",
    price: 1350,
  },
  {
    id: "artist-coffee",
    title: "Coffee & Fresh Pages",
    artist: "Babsilog Doodles (BGC)",
    coverComponent: ArtistCoverCoffee,
    badge: "Cafe Essential",
    tagline: "Steaming ceramic mug & golden flaky croissant desk memories.",
    color: "#C0E6FF",
    accent: "#375AA4",
    price: 1350,
  },
  {
    id: "artist-clouds",
    title: "Retro Dreamer Clouds",
    artist: "Kitty Jardenil (Quezon City)",
    coverComponent: ArtistCoverClouds,
    badge: "Whimsical Series",
    tagline: "Pastel nostalgic skies, floating clouds & dreamy afternoon reflections.",
    color: "#FFB4A2",
    accent: "#5E0A0A",
    price: 1350,
  },
];
