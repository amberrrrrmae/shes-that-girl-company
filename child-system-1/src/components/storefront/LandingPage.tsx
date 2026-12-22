import React, { useState, useRef, useEffect } from "react";
import { Marquee } from "../brand/Marquee";
import { StampButton } from "../brand/StampButton";
import { ASSETS, LEATHERS, CHARMS } from "../brand/assets";
import { ProductCard } from "../brand/ProductCard";
import { WashiTape } from "../brand/Doodles";
import { useStore } from "../../lib/store";
import { Product, ProductType } from "../../types/database";
import { getCollectionByName } from "../../lib/collections";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  ShoppingBag,
  X,
  Check,
  BookOpen,
} from "lucide-react";

interface LandingPageProps {
  onNavigateShop: (type?: ProductType | string) => void;
  onNavigateCollection?: (slug: string) => void;
  onSelectProduct: (product: Product) => void;
  onNavigateRewards: () => void;
  onNavigateHelp: () => void;
  onNavigateCustomise?: () => void;
  onNavigateManage?: () => void;
}

const Tag: React.FC<{
  children: React.ReactNode;
  tone?: "oxblood" | "cream" | "butter" | "sky";
  className?: string;
}> = ({ children, tone = "oxblood", className = "" }) => {
  const tones = {
    oxblood: "border-oxblood/30 bg-oxblood/5 text-oxblood",
    cream: "border-cream/40 bg-cream/10 text-cream",
    butter: "border-oxblood bg-butter text-oxblood",
    sky: "border-oxblood bg-sky text-oxblood",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-medium border ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
};

export const LandingPage: React.FC<LandingPageProps> = ({
  onNavigateShop,
  onNavigateCollection,
  onSelectProduct,
  onNavigateRewards,
  onNavigateHelp,
  onNavigateCustomise,
  onNavigateManage,
}) => {
  const { products, addToCart, wishlist, toggleWishlist, setIsCartDrawerOpen, addToast } = useStore();

  // Active collection filter tab
  const [activeTab, setActiveTab] = useState<string>("All");

  // Selected collection in the 7 Collections Showcase
  const [selectedCollection, setSelectedCollection] = useState<string>("The Four Pillar Collection");

  // Bespoke Customizer states
  const [selectedLeather, setSelectedLeather] = useState(LEATHERS[0]);
  const [selectedCharm, setSelectedCharm] = useState(CHARMS[0]);
  const [selectedPaper, setSelectedPaper] = useState({
    id: "fp-bamboo",
    label: "160gsm Bamboo (Fountain Pen)",
    tag: "Bleed-Proof",
  });

  const PAPER_TYPES = [
    { id: "fp-bamboo", label: "160gsm Bamboo (Fountain Pen)", tag: "Bleed-Proof" },
    { id: "dot-grid", label: "5mm Dot Grid", tag: "Bullet Planning" },
    { id: "college-ruled", label: "7mm Ruled Lines", tag: "Reflective Diary" },
    { id: "blank-sketch", label: "Blank Archival Cream", tag: "Mind-Mapping" },
  ];

  // Carousel scroll ref for horizontal showcases
  const collectionsCarouselRef = useRef<HTMLDivElement>(null);
  const categoryTabsRef = useRef<HTMLDivElement>(null);

  const scrollContainer = (ref: React.RefObject<HTMLDivElement | null>, direction: number) => {
    if (ref.current) {
      const scrollAmount = direction * 340;
      ref.current.scrollBy({ left: scrollAmount, behavior: "smooth" });
    }
  };

  const scrollCategoryTabs = (direction: number) => {
    if (categoryTabsRef.current) {
      categoryTabsRef.current.scrollBy({ left: direction * 260, behavior: "smooth" });
    }
  };

  // State for Curators' Picks Modal (triggered by clicking the 2s cycling hero card)
  const [isCuratorsPicksOpen, setIsCuratorsPicksOpen] = useState(false);

  // Newsletter state
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [newsletterSubscribed, setNewsletterSubscribed] = useState(false);

  // The 7 Official Collections metadata from Google Drive catalogue
  const OFFICIAL_COLLECTIONS = [
    {
      name: "The Four Pillar Collection",
      tagline: "The Cult Classics",
      desc: "Glossy crocodile leather and hand-tied charms. The refillable heirloom your desk has been dreaming of.",
      tone: "butter" as const,
      colorHex: "#5E0A0A",
    },
    {
      name: "The Orchid Collection",
      tagline: "Pastel Petal Folios",
      desc: "Soft, shimmering floral croc shades with natural stone drops. Pure romantic stationery energy.",
      tone: "coral" as const,
      colorHex: "#E59E9E",
    },
    {
      name: "The Intentional Planner — Core Collection",
      tagline: "Undated Linen Agendas",
      desc: "Clothbound, cloud-soft, and completely undated. Plan when you want, pause when life happens.",
      tone: "sky" as const,
      colorHex: "#375AA4",
    },
    {
      name: "The Anima Collection",
      tagline: "Wild & Tactile",
      desc: "Real hair-on calfskin with cozy spotted patterns. Irresistibly touchable and endlessly unique.",
      tone: "butter" as const,
      colorHex: "#A05A32",
    },
    {
      name: "The Ruffle Lace Collection",
      tagline: "Victorian Keepsakes",
      desc: "Delicate organza ruffle lace borders framing rich leather. For poetry, dried petals, and vintage letters.",
      tone: "coral" as const,
      colorHex: "#C0E6FF",
    },
    {
      name: "The Scribe",
      tagline: "Solid Brass Pens",
      desc: "Satisfyingly heavy brass that glides like melted butter. The pen you never let anyone borrow.",
      tone: "butter" as const,
      colorHex: "#375AA4",
    },
    {
      name: "Notebook Charm Selection",
      tagline: "Almanac, Talisman & Signature Charms",
      desc: "Hand-cast brass, freshwater pearls, and genuine birthstones. Little treasures to clip onto your journal spine.",
      tone: "coral" as const,
      colorHex: "#D4AF37",
    },
    {
      name: "The Aftercare",
      tagline: "Atelier Leather Balm",
      desc: "Organic beeswax and French lavender to keep your favorite binder soft, glossy, and glowing.",
      tone: "sky" as const,
      colorHex: "#5E0A0A",
    },
  ];

  // Collection tabs for the catalog browser
  const COLLECTION_TABS = [
    { id: "All", label: "All Essentials" },
    { id: "The Four Pillar Collection", label: "The Four Pillars" },
    { id: "The Orchid Collection", label: "Orchid Folios" },
    { id: "The Intentional Planner — Core Collection", label: "Intentional Planners" },
    { id: "The Anima Collection", label: "The Anima Folios" },
    { id: "The Ruffle Lace Collection", label: "Ruffle Lace Folios" },
    { id: "The Scribe", label: "The Scribe Pens" },
    { id: "Notebook Charm Selection", label: "Notebook Charms" },
    { id: "The Aftercare", label: "Leather Care" },
  ];

  // Filter products for the active catalog tab
  const filteredProducts = products.filter((p) => {
    if (activeTab === "All") return true;
    if (p.collection_name === activeTab) return true;
    if (p.product_type === activeTab) return true;
    if (activeTab === "The Four Pillar Collection") {
      return p.collection_name === "The Four Pillar Collection" || p.name.includes("Pillar") || p.sku.startsWith("POP-FPC");
    }
    if (activeTab === "The Orchid Collection") {
      return p.collection_name === "The Orchid Collection" || p.sku.startsWith("POP-OC");
    }
    if (activeTab === "The Intentional Planner — Core Collection") {
      return p.collection_name === "The Intentional Planner — Core Collection" || p.product_type === "Planners";
    }
    if (activeTab === "The Anima Collection") {
      return p.collection_name === "The Anima Collection" || p.sku.startsWith("POP-AC");
    }
    if (activeTab === "The Ruffle Lace Collection") {
      return p.collection_name === "The Ruffle Lace Collection" || p.sku.startsWith("POP-RL");
    }
    if (activeTab === "The Scribe") {
      return p.collection_name === "The Scribe" || p.product_type === "Fountain Pen";
    }
    if (activeTab === "Notebook Charm Selection") {
      return p.product_type === "Notebook Charm Selection" || p.collection_name?.includes("Charm");
    }
    if (activeTab === "The Aftercare") {
      return p.collection_name === "The Aftercare" || p.name.includes("Balm");
    }
    return p.product_type === activeTab;
  });

  // Handle Bespoke Customizer Add to Bag
  const handleBespokeAdd = () => {
    const leatherProduct = products.find((p) => p.product_type === "Leather Journal") || products[0];
    if (leatherProduct) {
      addToCart(
        leatherProduct,
        1,
        selectedLeather.label,
        `${selectedCharm.label} · ${selectedPaper.label}`
      );
    }
    setIsCartDrawerOpen(true);
    addToast({
      type: "success",
      title: "Bespoke Journal Added",
      message: `Custom ${selectedLeather.label} Croc Journal with ${selectedCharm.label} charm & ${selectedPaper.label} added to bag!`,
    });
  };

  // The 4 iconic Four Pillar books from Google Drive
  const fourPillarsBooks = [
    {
      id: "prod_gdrive_pillar_sovereign",
      pillar: "Pillar I",
      name: "The Sovereign",
      edition: "Noir Croc Edition",
      color: "The Sovereign · Noir",
      colorSlug: "noir",
      charm: "Botanical Leaf Talisman",
      img: "/products/the-sovereign-noir.png",
      cutoutImg: "/brand/four-pillars/sovereign-cutout.png",
      cardBg: "/brand/four-pillars/card-1-noir.jpg",
      tag: "Archival Noir #1",
      desc: "Midnight obsidian crocodile with a hand-cast silver leaf. Dark academia perfection.",
      price: 1280,
      washiTone: "butter" as const,
      tiltClass: "-rotate-1 sm:-rotate-1.5",
      accentBg: "#FFF9C7",
      themeColor: "#1c1d21",
      borderColor: "#2b2d33",
      shadowColor: "#09090b",
      scrimColor: "rgba(24, 25, 29, 0.96)",
      scrimMid: "rgba(24, 25, 29, 0.42)",
      tagBorder: "#2b2d33",
      tagText: "#1c1d21",
      specs: [
        "160gsm Archival Bamboo Paper",
        "Zero-Bleed Fountain Pen Safe",
        "Solid Brass 6-Ring Binder",
        "Hand-Cast Botanical Leaf Charm",
      ],
    },
    {
      id: "prod_gdrive_pillar_muse",
      pillar: "Pillar II",
      name: "The Muse",
      edition: "Bordeaux Croc Edition",
      color: "The Muse · Bordeaux",
      colorSlug: "bordeaux",
      charm: "Rose Quartz Agate",
      img: "/products/the-muse-bordeaux.png",
      cutoutImg: "/brand/four-pillars/muse-cutout.png",
      cardBg: "/brand/four-pillars/card-2-bordeaux.jpg",
      tag: "Signature Wine #2",
      desc: "Moody vintage wine croc with natural rose quartz. Romantic, rich, and unforgettable.",
      price: 1280,
      washiTone: "coral" as const,
      tiltClass: "rotate-1 sm:rotate-1.5",
      accentBg: "#FFD6D6",
      themeColor: "#5E0A0A",
      borderColor: "#751212",
      shadowColor: "#3d0505",
      scrimColor: "rgba(94, 10, 10, 0.96)",
      scrimMid: "rgba(94, 10, 10, 0.42)",
      tagBorder: "#5E0A0A",
      tagText: "#5E0A0A",
      specs: [
        "160gsm Archival Bamboo Paper",
        "Zero-Bleed Fountain Pen Safe",
        "Antique Brass 6-Ring Binder",
        "Genuine Rose Quartz Agate Charm",
      ],
    },
    {
      id: "prod_gdrive_pillar_blueprint",
      pillar: "Pillar III",
      name: "The Blueprint",
      edition: "Cobalt Croc Edition",
      color: "The Blueprint · Cobalt",
      colorSlug: "cobalt",
      charm: "Brass Anchor Talisman",
      img: "/products/the-blueprint-cobalt.png",
      cutoutImg: "/brand/four-pillars/blueprint-cutout.png",
      cardBg: "/brand/four-pillars/card-3-cobalt.jpg",
      tag: "Architectural Cobalt #3",
      desc: "Deep oceanic cobalt with a burnished brass anchor. Bold ideas start right here.",
      price: 1280,
      washiTone: "sky" as const,
      tiltClass: "-rotate-1 sm:-rotate-2",
      accentBg: "#C0E6FF",
      themeColor: "#14355a",
      borderColor: "#1d4a7a",
      shadowColor: "#0a1c30",
      scrimColor: "rgba(18, 48, 82, 0.96)",
      scrimMid: "rgba(18, 48, 82, 0.42)",
      tagBorder: "#1d4a7a",
      tagText: "#14355a",
      specs: [
        "160gsm Archival Bamboo Paper",
        "Zero-Bleed Fountain Pen Safe",
        "Burnished Brass 6-Ring Binder",
        "Maritime Brass Anchor Talisman",
      ],
    },
    {
      id: "prod_gdrive_pillar_sanctuary",
      pillar: "Pillar IV",
      name: "The Sanctuary",
      edition: "Moss Croc Edition",
      color: "The Sanctuary · Moss",
      colorSlug: "moss",
      charm: "Acorn Charm",
      img: "/products/the-sanctuary-moss.png",
      cutoutImg: "/brand/four-pillars/sanctuary-cutout.png",
      cardBg: "/brand/four-pillars/card-4-moss.jpg",
      tag: "Botanical Moss #4",
      desc: "Earthy botanical moss with a tiny cast acorn. Grounded, calming, and cozy.",
      price: 1280,
      washiTone: "mint" as const,
      tiltClass: "rotate-1 sm:rotate-2",
      accentBg: "#D4F4DD",
      themeColor: "#1b3a28",
      borderColor: "#28543a",
      shadowColor: "#0e1f15",
      scrimColor: "rgba(24, 52, 36, 0.96)",
      scrimMid: "rgba(24, 52, 36, 0.42)",
      tagBorder: "#28543a",
      tagText: "#1b3a28",
      specs: [
        "160gsm Archival Bamboo Paper",
        "Zero-Bleed Fountain Pen Safe",
        "Antique Bronze 6-Ring Binder",
        "Cast Bronze Acorn Charm",
      ],
    },
  ];

  // 2-second automatic animation cycling through the 4 best leather journals (user request)
  const [heroBookIdx, setHeroBookIdx] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setHeroBookIdx((prev) => (prev + 1) % fourPillarsBooks.length);
    }, 2000);
    return () => clearInterval(timer);
  }, [fourPillarsBooks.length]);

  const currentHeroBook = fourPillarsBooks[heroBookIdx];

  // Hero CSS — Original full-stage hero with text on the left and cycling Four Pillars card on bottom-right
  const heroStyles = `
    .pp-hero {
      position: relative;
      width: 100%;
      background: var(--color-cream, #FEF5EE);
      border-bottom: 2px solid var(--color-oxblood, #5E0A0A);
      overflow: hidden;
      isolation: isolate;
      color: var(--color-oxblood, #5E0A0A);
    }
    .pp-hero__inner {
      display: grid;
      grid-template-areas: "stage";
      width: 100%;
      min-height: clamp(540px, 86vh, 760px);
      position: relative;
    }
    .pp-hero__media {
      grid-area: stage;
      position: relative;
      overflow: hidden;
      width: 100%;
      height: 100%;
      background: #FEF5EE;
    }
    .pp-hero__strips {
      position: absolute;
      inset: 0;
      z-index: 0;
      overflow: hidden;
    }
    .pp-hero__track {
      width: 100%;
      height: 100%;
    }
    .pp-hero__scrim {
      position: absolute;
      inset: 0;
      z-index: 1;
      background: linear-gradient(
        to right,
        #FEF5EE 0%,
        #FEF5EE 26%,
        rgba(254, 245, 238, 0.95) 36%,
        rgba(254, 245, 238, 0.8) 46%,
        rgba(254, 245, 238, 0.55) 58%,
        rgba(254, 245, 238, 0.25) 70%,
        rgba(254, 245, 238, 0.06) 82%,
        transparent 94%
      );
      pointer-events: none;
    }
    @media (max-width: 860px) {
      .pp-hero__scrim {
        background: linear-gradient(
          to bottom,
          #FEF5EE 0%,
          #FEF5EE 40%,
          rgba(254, 245, 238, 0.94) 52%,
          rgba(254, 245, 238, 0.65) 68%,
          rgba(254, 245, 238, 0.2) 82%,
          transparent 96%
        );
      }
    }
    .pp-hero__text {
      grid-area: stage;
      position: relative;
      z-index: 3;
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 20px;
      padding: clamp(28px, 5vw, 64px);
      max-width: min(580px, 56%);
      pointer-events: none;
    }
    @media (max-width: 860px) {
      .pp-hero__text {
        max-width: 100%;
        padding: 36px 20px 20px 20px;
        justify-content: flex-start;
      }
    }
    .pp-hero__text > * {
      pointer-events: auto;
    }
    .pp-hero__title {
      font-family: var(--font-heading, serif);
      color: var(--color-oxblood, #5E0A0A);
      margin: 0;
      font-size: clamp(34px, 4.8vw, 64px);
      line-height: 1.06;
      letter-spacing: 0.01em;
    }
    .pp-hero__title em {
      font-style: italic;
      color: var(--color-royal, #375AA4);
    }
    .pp-hero__body {
      margin: 0;
      font-size: 16px;
      line-height: 1.55;
      font-weight: 500;
      color: #4A0808;
      max-width: 44ch;
    }
    .pp-hero__actions {
      display: flex;
      flex-wrap: wrap;
      gap: 14px;
      align-items: center;
      padding-top: 6px;
    }
    .pp-hero__card {
      position: absolute;
      z-index: 2;
      right: clamp(16px, 4vw, 48px);
      bottom: clamp(16px, 4vw, 44px);
      width: clamp(170px, 22vw, 260px);
      aspect-ratio: 4 / 5;
      border-radius: 22px;
      overflow: hidden;
      cursor: pointer;
      transition: transform 0.25s ease, box-shadow 0.6s ease, border-color 0.6s ease, background-color 0.6s ease;
    }
    .pp-hero__card:hover {
      transform: translate(-3px, -3px);
    }
  `;

  return (
    <div className="flex flex-col min-h-dvh bg-cream font-lilex text-oxblood">
      {/* =========================================================================
          1. HERO SECTION (ORIGINAL FULL-STAGE BACKDROP + AUTO-CYCLING BEST BOOKS)
         ========================================================================= */}
      <section className="pp-hero relative" aria-label="Poise on Paper">
        <style>{heroStyles}</style>

        <div className="pp-hero__inner">
          {/* Background Photography & 2-Second Cycling Four Pillars Card */}
          <div className="pp-hero__media">
            <div className="pp-hero__strips" aria-hidden="true">
              <div className="pp-hero__track">
                {/* Still warm studio photography as requested */}
                <img
                  src={ASSETS.hero}
                  alt="Poise on Paper Studio Manila"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
            <div className="pp-hero__scrim" />

            {/* 2-Second Animated Croc Journal Card — Cycles through 4 best leather books with matching color themes */}
            <div
              className="pp-hero__card group"
              onClick={() => setIsCuratorsPicksOpen(true)}
              role="button"
              tabIndex={0}
              title="Tap to view The Four Pillars details"
              aria-label="The Four Pillars Best Leather Books"
              style={{
                backgroundColor: currentHeroBook.themeColor,
                borderColor: currentHeroBook.borderColor,
                borderWidth: "2px",
                borderStyle: "solid",
                boxShadow: `6px 6px 0px ${currentHeroBook.shadowColor}`,
              }}
            >
              {/* Washi tape pinned to the rotating card with matching tone */}
              <div className="absolute -top-3 left-4 z-20">
                <WashiTape tone={currentHeroBook.washiTone} rotate="-3deg" className="w-24 h-5 transition-all duration-500" />
              </div>

              {/* Stacked Crossfading Photos of the 4 Best Leather Journals from Google Drive */}
              <div className="relative w-full h-full overflow-hidden bg-cream">
                {fourPillarsBooks.map((book, idx) => (
                  <img
                    key={book.id}
                    src={book.img}
                    alt={book.color}
                    className={`absolute inset-0 h-full w-full object-cover transition-all duration-700 ease-in-out ${
                      idx === heroBookIdx
                        ? "opacity-100 scale-100"
                        : "opacity-0 scale-95 pointer-events-none"
                    }`}
                  />
                ))}
              </div>

              {/* Bottom Scrim with Live Journal Information — Dynamically matches current journal color */}
              <div
                className="absolute inset-0 flex flex-col justify-end p-3.5 text-[#FEF5EE] transition-all duration-700 ease-in-out"
                style={{
                  background: `linear-gradient(to top, ${currentHeroBook.scrimColor} 0%, ${currentHeroBook.scrimMid} 45%, transparent 100%)`,
                }}
              >
                <div className="flex items-center justify-between mb-1">
                  <div
                    className="inline-flex items-center gap-1 bg-[#FFF9C7] text-[9px] font-bold px-2 py-0.5 rounded-full transition-all duration-500"
                    style={{
                      color: currentHeroBook.tagText,
                      borderColor: currentHeroBook.tagBorder,
                      borderWidth: "1px",
                      borderStyle: "solid",
                    }}
                  >
                    Best Books · #{heroBookIdx + 1}/4
                  </div>
                </div>

                <div className="font-heading text-sm text-[#FEF5EE] leading-tight transition-all">
                  {currentHeroBook.color} Croc
                </div>
                <div className="text-[10px] text-[#FEF5EE]/80 font-mono truncate">
                  Charm: {currentHeroBook.charm}
                </div>

                <div className="flex items-center justify-between mt-1.5 pt-1.5 border-t border-[#FEF5EE]/25">
                  <span className="font-heading text-xs font-bold text-[#FFF9C7]">
                    ₱{currentHeroBook.price.toLocaleString()}
                  </span>

                  {/* 4 dots indicator showing active book */}
                  <div className="flex items-center gap-1" title={`Showing book ${heroBookIdx + 1} of 4`}>
                    {fourPillarsBooks.map((_, i) => (
                      <span
                        key={i}
                        className={`h-1.5 rounded-full transition-all duration-300 ${
                          i === heroBookIdx ? "w-3.5 bg-[#FFF9C7]" : "w-1.5 bg-[#FEF5EE]/40"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Foreground Text Overlay on Left Side */}
          <div className="pp-hero__text">
            <div className="flex items-center gap-2.5">
              <img
                src="/brand/submark-transparent.png"
                alt="Poise on Paper"
                className="h-6 w-auto object-contain"
              />
              <Tag>Journaling essentials · Manila</Tag>
            </div>

            <h1 className="pp-hero__title">
              Journals for the life you’re <em>writing.</em>
            </h1>

            <p className="pp-hero__body">
              Glossy croc folios, hand-tied charms, and thick inkproof pages made to romanticize your daily plans, cafe sketches, and quiet daydreaming.
            </p>

            <div className="pp-hero__actions">
              <button
                onClick={() => onNavigateShop()}
                className="inline-flex items-center gap-2 bg-[#375AA4] text-[#FEF5EE] px-7 py-3.5 rounded-xl font-bold text-sm sm:text-base shadow-[3px_3px_0_#5E0A0A] hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer"
              >
                <span>Shop essentials</span>
                <ArrowRight className="h-5 w-5" />
              </button>

              <button
                onClick={onNavigateRewards}
                className="inline-flex items-center gap-2 border-2 border-[#5E0A0A] bg-cream/75 hover:bg-[#FFF9C7] px-7 py-3.5 rounded-xl font-bold text-sm sm:text-base text-[#5E0A0A] transition-colors cursor-pointer"
              >
                <span>Earn Petal Points</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          2. MARQUEE STRIP (SMOOTH HORIZONTAL ANIMATION)
         ========================================================================= */}
      <Marquee tone="royal" />

      {/* =========================================================================
          3. THE 7 OFFICIAL ATELIER COLLECTIONS (FROM GOOGLE DRIVE)
         ========================================================================= */}
      <section className="relative py-14 sm:py-20 overflow-hidden min-h-[820px] flex flex-col justify-between">
        {/* Full-bleed Illustration Background — Forest Atelier Painting */}
        <div className="absolute inset-0 z-0 pointer-events-none" aria-hidden="true">
          <img
            src="/backgrounds/fairy-grove-collections-bg.jpg"
            alt="Find Your Aesthetic Forest Atelier Art"
            className="w-full h-full object-cover object-[center_35%]"
          />
          {/* Gentle edge gradients so it transitions naturally without washing out the art */}
          <div className="absolute inset-0 bg-gradient-to-b from-[#FEF5EE]/40 via-transparent to-[#FEF5EE]/60" />
        </div>

        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10 relative z-10 w-full flex flex-col justify-between h-full">
          {/* Header on Top-Left */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-20 sm:mb-28">
            <div className="relative overflow-hidden p-5 sm:p-6 rounded-3xl border-2 border-oxblood shadow-[4px_4px_0_#5E0A0A] max-w-xl">
              {/* Card Background Illustration — Fairy Grove */}
              <img
                src="/backgrounds/find-your-aesthetic-card-bg.jpg"
                alt="Fairy Grove Illustration"
                className="absolute inset-0 w-full h-full object-cover object-[center_35%]"
              />
              {/* Warm parchment gradient overlay: text stays readable on left, art shines on right */}
              <div className="absolute inset-0 bg-gradient-to-r from-[#FEF5EE]/92 via-[#FEF5EE]/80 to-[#FEF5EE]/45 backdrop-blur-[1px]" />

              {/* Official Mascot Sogumi (with magnifying glass) placed directly in the user-circled area */}
              <div className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 pointer-events-none z-10 w-32 sm:w-40">
                <img
                  src="/brand/sogumi/sogumi-snow-white.png?v=2"
                  alt="Official Mascot Sogumi with solid snow-white fur and magnifying glass"
                  className="w-full h-auto drop-shadow-[0_4px_12px_rgba(94,10,10,0.22)] filter"
                />
              </div>

              <div className="relative z-10 pr-32 sm:pr-40">
                <h2 className="font-heading text-2xl sm:text-3xl lg:text-4xl text-oxblood leading-tight">
                  Find Your Aesthetic
                </h2>
                <p className="text-xs sm:text-sm text-oxblood/90 font-sans mt-2 leading-relaxed font-medium">
                  From moody croc binders to cloud-soft planners, discover the pieces that make your desk feel like your favorite sanctuary.
                </p>
              </div>
            </div>
          </div>

          {/* Horizontal Scrollable Collection Showcase Cards along Bottom (No Scrollbar) */}
          <div
            ref={collectionsCarouselRef}
            className="flex gap-5 overflow-x-auto pb-4 no-scrollbar scroll-smooth [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          >
            {OFFICIAL_COLLECTIONS.map((col, idx) => {
              const isSelected = selectedCollection === col.name;
              const colMeta = getCollectionByName(col.name);
              const colSlug = colMeta?.slug || col.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
              const colHref = `/shop/collections/${encodeURIComponent(colSlug)}`;
              const matchingProds = products.filter(
                (p) => p.is_visible && (p.collection_name === col.name || (col.name === "Notebook Charm Selection" && p.product_type === "Notebook Charm Selection"))
              );
              const previewImg = matchingProds[0]?.image_primary || ASSETS.cream;

              return (
                <div
                  key={col.name}
                  onClick={() => {
                    setSelectedCollection(col.name);
                    setActiveTab(col.name);
                    onNavigateCollection?.(colSlug);
                  }}
                  className={`min-w-[260px] sm:min-w-[300px] max-w-[300px] shrink-0 bg-cream/95 backdrop-blur-sm border-2 border-oxblood rounded-3xl p-3.5 transition-all duration-300 cursor-pointer flex flex-col justify-between relative ${
                    isSelected
                      ? "shadow-[6px_6px_0_#375AA4] -translate-y-1.5 ring-2 ring-royal/30"
                      : "shadow-[3px_3px_0_#5E0A0A] hover:shadow-[5px_5px_0_#5E0A0A] hover:-translate-y-1"
                  }`}
                >
                  {/* Washi tape pin accent */}
                  <div className="absolute -top-3 right-6 z-20">
                    <WashiTape
                      tone={col.tone}
                      rotate={idx % 2 === 0 ? "-3deg" : "3deg"}
                      className="w-20 h-4"
                    />
                  </div>

                  <div>
                    {/* Collection Preview Photo Canvas */}
                    <div className="relative aspect-[4/3] rounded-2xl overflow-hidden border-2 border-oxblood mb-2.5 shadow-inner bg-[#FEF5EE]">
                      <img
                        src={previewImg}
                        alt={col.name}
                        className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                      />
                      <span className="absolute top-2 left-2 bg-butter text-oxblood border border-oxblood rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider shadow-sm">
                        {matchingProds.length} Products
                      </span>
                    </div>

                    {/* Collection Title & Tagline */}
                    <div className="space-y-0.5 mb-1.5">
                      <div className="text-[10px] font-mono text-royal font-bold uppercase tracking-wider">
                        {col.tagline}
                      </div>
                      <h3 className="font-heading text-lg text-oxblood leading-snug">
                        {col.name}
                      </h3>
                      <p className="text-[11px] text-oxblood/80 font-sans leading-relaxed line-clamp-2">
                        {col.desc}
                      </p>
                    </div>
                  </div>

                  {/* Action Button */}
                  <div className="pt-2 border-t border-oxblood/15 mt-1 flex items-center justify-between">
                    <a
                      href={colHref}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setSelectedCollection(col.name);
                        setActiveTab(col.name);
                        onNavigateCollection?.(colSlug);
                      }}
                      className="ink-underline min-h-[36px] inline-flex items-center py-1 text-xs font-bold text-royal hover:text-oxblood transition-colors"
                    >
                      View Collection →
                    </a>
                    <span className="text-[10px] font-mono text-oxblood/60 font-medium">
                      Manila Atelier
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Centered Navigation Buttons replacing scrollbar (User Request) */}
          <div className="flex items-center justify-center gap-3.5 mt-4">
            <button
              onClick={() => scrollContainer(collectionsCarouselRef, -1)}
              className="w-10 h-10 rounded-full border-2 border-oxblood bg-[#FEF5EE] hover:bg-[#FFF9C7] flex items-center justify-center transition-all shadow-[2px_2px_0_#5E0A0A] hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
              aria-label="Scroll left"
              title="Previous collection"
            >
              <ChevronLeft className="w-5 h-5 text-oxblood" />
            </button>
            <button
              onClick={() => scrollContainer(collectionsCarouselRef, 1)}
              className="w-10 h-10 rounded-full border-2 border-oxblood bg-[#FEF5EE] hover:bg-[#FFF9C7] flex items-center justify-center transition-all shadow-[2px_2px_0_#5E0A0A] hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
              aria-label="Scroll right"
              title="Next collection"
            >
              <ChevronRight className="w-5 h-5 text-oxblood" />
            </button>
          </div>
        </div>
      </section>

      {/* =========================================================================
          4. TABBED CATALOGUE BROWSER (NO ICONS ON TABS)
         ========================================================================= */}
      <section className="relative py-14 sm:py-20 overflow-hidden">
        {/* Full-bleed Sakura Picnic Artwork Background with Sogumi (User Request) */}
        <div className="absolute inset-0 z-0 pointer-events-none" aria-hidden="true">
          <img
            src="/backgrounds/journaling-essentials-picnic-art.jpg"
            alt="All Journaling Essentials Sakura Book Picnic Art with Sogumi"
            className="w-full h-full object-cover object-[center_25%]"
          />
          {/* Subtle warm atmospheric wash so text and products stay crisp & legible */}
          <div className="absolute inset-0 bg-gradient-to-b from-[#FEF5EE]/60 via-[#FEF5EE]/35 to-[#FEF5EE]/65" />
        </div>

        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10 relative z-10">
          {/* Section Header */}
          <div className="bg-[#FEF5EE]/95 backdrop-blur-sm p-6 sm:p-8 rounded-3xl border-2 border-oxblood shadow-[4px_4px_0_#5E0A0A] mb-8">
            <h2 className="font-heading text-3xl sm:text-4xl lg:text-5xl text-oxblood">
              The Daily Stationery Haul
            </h2>
            <p className="text-sm sm:text-base text-oxblood/85 font-sans mt-2 max-w-3xl leading-relaxed">
              Refillable croc folios, butter-smooth pens, and charms that clink with every page turn. Everything you need to romanticize your everyday writing.
            </p>
          </div>

          {/* Category Filter Tab Strip with Next & Prev Scroll Buttons & Zero Scrollbar */}
          <div className="relative flex items-center gap-2 mb-8">
            {/* Prev Scroll Button */}
            <button
              onClick={() => scrollCategoryTabs(-1)}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full border-2 border-oxblood bg-cream hover:bg-butter text-oxblood flex items-center justify-center shrink-0 transition-all shadow-[2px_2px_0_#5E0A0A] hover:-translate-y-0.5 active:translate-y-0 cursor-pointer z-10"
              aria-label="Previous categories"
              title="Previous categories"
            >
              <ChevronLeft className="w-5 h-5 text-oxblood" />
            </button>

            {/* Clean Category Filter Tab Pills (Pure Typography & Counts, No Scrollbar) */}
            <div
              ref={categoryTabsRef}
              style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
              className="flex items-center gap-2.5 overflow-x-auto py-1 scroll-smooth flex-1 no-scrollbar [&::-webkit-scrollbar]:hidden [&::-webkit-scrollbar]:w-0 [&::-webkit-scrollbar]:h-0"
            >
              {COLLECTION_TABS.map((tab) => {
                const count =
                  tab.id === "All"
                    ? products.length
                    : products.filter(
                        (p) =>
                          p.collection_name === tab.id ||
                          p.product_type === tab.id ||
                          (tab.id === "The Four Pillar Collection" &&
                            p.sku.startsWith("POP-FPC")) ||
                          (tab.id === "The Orchid Collection" &&
                            p.sku.startsWith("POP-OC")) ||
                          (tab.id === "The Intentional Planner — Core Collection" &&
                            p.product_type === "Planners") ||
                          (tab.id === "The Anima Collection" &&
                            p.sku.startsWith("POP-AC")) ||
                          (tab.id === "The Ruffle Lace Collection" &&
                            p.sku.startsWith("POP-RL")) ||
                          (tab.id === "The Scribe" &&
                            p.product_type === "Fountain Pen")
                      ).length;

                const isActive = activeTab === tab.id;

                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all shrink-0 border-2 flex items-center gap-2 ${
                      isActive
                        ? "bg-oxblood text-cream border-oxblood shadow-[3px_3px_0_#375AA4] -translate-y-0.5"
                        : "bg-[#FFF9C7]/50 text-oxblood border-oxblood/30 hover:border-oxblood hover:bg-butter"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                        isActive ? "bg-cream/20 text-cream" : "bg-oxblood/10 text-oxblood"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Next Scroll Button (User requested next arrow button) */}
            <button
              onClick={() => scrollCategoryTabs(1)}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full border-2 border-oxblood bg-[#FFF9C7] hover:bg-cream text-oxblood flex items-center justify-center shrink-0 transition-all shadow-[2px_2px_0_#5E0A0A] hover:-translate-y-0.5 active:translate-y-0 cursor-pointer z-10"
              aria-label="Next categories"
              title="Next categories"
            >
              <ChevronRight className="w-5 h-5 text-oxblood" />
            </button>
          </div>

          {/* Clean 4-Column Product Grid using Cartoon ProductCard */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredProducts.slice(0, 8).map((product) => (
              <ProductCard
                key={product.product_id}
                product={product}
                isFavorite={wishlist.includes(product.product_id)}
                onToggleFavorite={(id) => toggleWishlist(id)}
                onSelect={(prod) => onSelectProduct(prod)}
                onQuickAdd={(prod) => {
                  addToCart(prod, 1);
                  setIsCartDrawerOpen(true);
                  addToast({
                    type: "success",
                    title: "Added to Bag",
                    message: `Added ${prod.name} to your bag!`,
                  });
                }}
              />
            ))}
          </div>

          {/* Load More Button */}
          {filteredProducts.length > 8 && (
            <div className="mt-12 text-center">
              <button
                onClick={() => onNavigateShop(activeTab !== "All" ? activeTab : undefined)}
                className="btn-stamp btn-stamp-oxblood px-8 py-3.5 text-sm font-bold"
              >
                <span>View All {filteredProducts.length} Items</span>
                <ArrowRight className="w-4 h-4 ml-2 inline-block" />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* =========================================================================
          5. BESPOKE JOURNAL CUSTOMIZER SHOWCASE
         ========================================================================= */}
      <section className="relative py-16 sm:py-24 overflow-hidden">
        {/* Luminous Golden Clouds Art Background (2nd photo) */}
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: `url('/brand/customizer-bg.jpg')` }}
        />
        {/* Soft Warm Sunlight Parchment Scrim for Perfect Atmospheric Readability */}
        <div className="absolute inset-0 bg-[#FEF5EE]/40 sm:bg-[#FEF5EE]/35 backdrop-blur-[0.5px]" />

        <div className="relative z-10 mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Left Column: Visual Showcase */}
            <div className="lg:col-span-6 space-y-4">
              <div className="inline-flex items-center gap-2 bg-[#FFF9C7]/95 border-2 border-oxblood px-4 py-1.5 rounded-full shadow-[2px_2px_0_#5E0A0A]">
                <span className="w-2 h-2 rounded-full bg-oxblood animate-pulse" />
                <span className="text-xs font-mono font-bold text-oxblood uppercase tracking-wider">
                  Bespoke Atelier
                </span>
              </div>
              <h2 className="font-heading text-3xl sm:text-5xl text-oxblood leading-tight drop-shadow-[0_1px_2px_rgba(255,255,255,0.95)]">
                Build Your Dream Journal
              </h2>
              <p className="text-sm sm:text-base text-oxblood/90 font-sans leading-relaxed font-semibold drop-shadow-[0_1px_1px_rgba(255,255,255,0.9)]">
                Mix and match your favorite croc shade, pick your zero-bleed paper refill, and crown it with a lucky talisman charm. Customized just for you in 3 fun clicks.
              </p>

              {/* Atelier Studio Preview Card */}
              <div className="relative aspect-[4/3] rounded-3xl overflow-hidden border-3 border-oxblood shadow-[8px_8px_0_#5E0A0A] bg-cream mt-6">
                <img
                  src={ASSETS.hero}
                  alt="Custom Atelier Journal"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            {/* Right Column: 3-Step Interactive Configurator */}
            <div className="lg:col-span-6 rounded-3xl border-3 border-oxblood shadow-[8px_8px_0_#5E0A0A] p-6 sm:p-8 relative overflow-hidden">
              {/* Romantic Classical Cloud Art Background (Uploaded Photo) */}
              <div
                className="absolute inset-0 bg-cover bg-center bg-no-repeat"
                style={{ backgroundImage: `url('/brand/customizer-card-bg.jpg')` }}
              />
              {/* Subtle translucent paper wash so artwork is vivid while text and options remain crisp */}
              <div className="absolute inset-0 bg-[#FFFDF9]/40" />

              <div className="relative z-10 space-y-6">
                {/* Step 1: Crocodile Leather Shade */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold font-mono text-royal uppercase tracking-wider drop-shadow-[0_1px_1px_rgba(255,255,255,0.9)]">
                      Crocodile Leather Tone
                    </span>
                    <span className="text-xs font-heading text-oxblood font-bold drop-shadow-[0_1px_1px_rgba(255,255,255,0.9)]">
                      {selectedLeather.label}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {LEATHERS.map((leather) => (
                      <button
                        key={leather.id}
                        onClick={() => setSelectedLeather(leather)}
                        className={`p-2.5 rounded-2xl border-2 transition-all flex flex-col items-center gap-1.5 ${
                          selectedLeather.id === leather.id
                            ? "border-oxblood bg-butter shadow-[3px_3px_0_#5E0A0A] -translate-y-0.5"
                            : "border-oxblood/25 bg-[#FFFDF9]/90 hover:border-oxblood/60 hover:bg-[#FFFDF9]"
                        }`}
                      >
                        <span
                          className="w-7 h-7 rounded-full border border-oxblood shadow-xs"
                          style={{ backgroundColor: leather.swatch }}
                        />
                        <span className="text-[11px] font-bold text-oxblood text-center line-clamp-1">
                          {leather.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Step 2: Paper Refill Selection */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold font-mono text-royal uppercase tracking-wider drop-shadow-[0_1px_1px_rgba(255,255,255,0.9)]">
                      Archival Paper Refill
                    </span>
                    <span className="text-xs font-heading text-oxblood font-bold drop-shadow-[0_1px_1px_rgba(255,255,255,0.9)]">
                      {selectedPaper.tag}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    {PAPER_TYPES.map((paper) => (
                      <button
                        key={paper.id}
                        onClick={() => setSelectedPaper(paper)}
                        className={`p-3 rounded-2xl border-2 text-left transition-all flex flex-col justify-between ${
                          selectedPaper.id === paper.id
                            ? "border-oxblood bg-butter shadow-[3px_3px_0_#5E0A0A] -translate-y-0.5"
                            : "border-oxblood/25 bg-[#FFFDF9]/90 hover:border-oxblood/60 hover:bg-[#FFFDF9]"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-oxblood">
                            {paper.label}
                          </span>
                        </div>
                        <span className="text-[10px] text-oxblood/70 mt-1 font-mono">
                          {paper.tag}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Step 3: Talisman Clasp Charm */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold font-mono text-royal uppercase tracking-wider drop-shadow-[0_1px_1px_rgba(255,255,255,0.9)]">
                      Signature Talisman Charm
                    </span>
                    <span className="text-xs font-heading text-oxblood font-bold drop-shadow-[0_1px_1px_rgba(255,255,255,0.9)]">
                      {selectedCharm.label}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {CHARMS.map((charm) => (
                      <button
                        key={charm.id}
                        onClick={() => setSelectedCharm(charm)}
                        className={`p-2.5 rounded-2xl border-2 text-center transition-all ${
                          selectedCharm.id === charm.id
                            ? "border-oxblood bg-butter shadow-[3px_3px_0_#5E0A0A] -translate-y-0.5"
                            : "border-oxblood/25 bg-[#FFFDF9]/90 hover:border-oxblood/60 hover:bg-[#FFFDF9]"
                        }`}
                      >
                        <span className="text-xs font-bold text-oxblood block">
                          {charm.label}
                        </span>
                        <span className="text-[10px] text-oxblood/60 font-mono block">
                          Hand-Cast
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Final Pricing and Add to Bag */}
                <div className="pt-4 border-t-2 border-oxblood/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="text-[11px] font-mono text-oxblood/85 font-bold drop-shadow-[0_1px_1px_rgba(255,255,255,0.9)]">
                      Bespoke Atelier Price
                    </div>
                    <div className="font-heading text-2xl text-oxblood font-bold drop-shadow-[0_1px_2px_rgba(255,255,255,0.95)]">
                      ₱1,480
                    </div>
                  </div>

                  <button
                    onClick={handleBespokeAdd}
                    className="btn-stamp btn-stamp-oxblood px-6 py-3.5 text-sm font-bold flex items-center justify-center gap-2 shadow-[4px_4px_0_#5E0A0A]"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>Build & Add to Bag</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          6. THE SCRIBE WRITING TOOLS SECTION
         ========================================================================= */}
      <section className="relative py-16 sm:py-22 overflow-hidden">
        {/* Dreamy Pastel Marble Swirl Artwork Background (Uploaded Photo) */}
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: `url('/brand/the-scribe-bg.jpg')` }}
        />
        {/* Soft Parchment Glaze for Readability & Palette Harmony */}
        <div className="absolute inset-0 bg-[#FEF5EE]/30 sm:bg-[#FEF5EE]/25 backdrop-blur-[0.5px]" />

        <div className="relative z-10 mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <div className="inline-flex items-center gap-2 bg-[#FFF9C7]/95 border-2 border-oxblood px-4 py-1.5 rounded-full shadow-[2px_2px_0_#5E0A0A] mb-3">
                <span className="w-2 h-2 rounded-full bg-oxblood animate-pulse" />
                <span className="text-xs font-mono font-bold text-oxblood uppercase tracking-wider">
                  Heavy Brass • Atelier Writing Instruments
                </span>
              </div>
              <h2 className="font-heading text-3xl sm:text-4xl lg:text-5xl text-oxblood drop-shadow-[0_1px_2px_rgba(255,255,255,0.95)]">
                The Scribe · Heavy Brass Pens
              </h2>
              <p className="text-sm sm:text-base text-oxblood/90 font-sans mt-1 max-w-xl font-medium drop-shadow-[0_1px_1px_rgba(255,255,255,0.9)] leading-relaxed">
                Satisfyingly heavy, glossy lacquer finish, and a nib that glides like melted butter. The pen you will never want to lend out.
              </p>
            </div>

            <button
              onClick={() => onNavigateShop("Fountain Pen")}
              className="btn-stamp btn-stamp-oxblood px-5 py-2.5 text-xs font-bold shrink-0 shadow-[3px_3px_0_#5E0A0A]"
            >
              Shop All Writing Tools →
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {products
              .filter((p) => p.product_type === "Fountain Pen")
              .slice(0, 4)
              .map((product) => (
                <ProductCard
                  key={product.product_id}
                  product={product}
                  isFavorite={wishlist.includes(product.product_id)}
                  onToggleFavorite={(id) => toggleWishlist(id)}
                  onSelect={(prod) => onSelectProduct(prod)}
                  onQuickAdd={(prod) => {
                    addToCart(prod, 1);
                    setIsCartDrawerOpen(true);
                    addToast({
                      type: "success",
                      title: "Added to Bag",
                      message: `Added ${prod.name} to your bag!`,
                    });
                  }}
                />
              ))}
          </div>
        </div>
      </section>

      {/* =========================================================================
          7. ROMANTICIZE YOUR DESK (CREATIVE RITUAL)
         ========================================================================= */}
      <section className="relative py-16 sm:py-24 overflow-hidden">
        {/* Cozy Atelier Room Illustration Background (2nd photo) */}
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: `url('/brand/desk-ritual/desk-ritual-bg.jpg')` }}
        />
        {/* Soft Parchment Scrim for Perfect Atmospheric Readability */}
        <div className="absolute inset-0 bg-[#FEF5EE]/85 sm:bg-[#FEF5EE]/80 backdrop-blur-[1.5px]" />

        <div className="relative z-10 mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10">
          <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
            <div className="inline-flex items-center gap-2 bg-[#FFF9C7]/95 border-2 border-oxblood px-4 py-1.5 rounded-full shadow-[2px_2px_0_#5E0A0A]">
              <span className="w-2 h-2 rounded-full bg-oxblood animate-pulse" />
              <span className="text-xs font-mono font-bold text-oxblood uppercase tracking-wider">
                Sogumi&apos;s Workroom
              </span>
            </div>
            <h2 className="font-heading text-3xl sm:text-4xl lg:text-5xl text-oxblood drop-shadow-xs">
              Romanticize Your Desk
            </h2>
            <p className="text-sm sm:text-base text-oxblood/85 font-sans font-medium max-w-xl mx-auto leading-relaxed">
              Phone on silent, warm drink in hand, and pen on thick bamboo paper. Your four-step creative ritual.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Card 1: Morning Coffee (3rd photo: Sepia Coffee Watercolor Wash - Seamless Art Surface) */}
            <div className="relative rounded-3xl border-3 border-oxblood shadow-[6px_6px_0_#5E0A0A] overflow-hidden flex flex-col justify-between group transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[8px_8px_0_#375AA4] p-6 sm:p-7 min-h-[320px]">
              <img
                src="/brand/desk-ritual/card-1-coffee.jpg"
                alt="Morning Coffee Watercolor Texture"
                className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />

              {/* Seamless Typography Directly On Art (No Inner Card Box) */}
              <div className="relative z-10 flex flex-col justify-between h-full space-y-6">
                <div>
                  <div className="mb-4">
                    <span className="inline-block bg-[#FFF9C7] text-oxblood text-[10px] font-mono font-bold px-3 py-1 rounded-full border-2 border-oxblood shadow-[2px_2px_0_#5E0A0A]">
                      Step 01
                    </span>
                  </div>
                  <h3 className="font-heading text-2xl text-oxblood mb-2.5 leading-tight drop-shadow-[0_1px_2px_rgba(255,255,255,0.9)]">
                    1. Morning Coffee
                  </h3>
                  <p className="text-sm text-oxblood/95 font-sans leading-relaxed font-semibold drop-shadow-[0_1px_1px_rgba(255,255,255,0.85)]">
                    First sips, fresh ink, and a quiet moment before the world gets loud. 100% screen-free peace.
                  </p>
                </div>

                <div className="pt-3.5 border-t-2 border-oxblood/25">
                  <span className="text-[11px] font-mono text-royal font-bold uppercase tracking-wider drop-shadow-[0_1px_1px_rgba(255,255,255,0.8)]">
                    Screen-Free Habit
                  </span>
                </div>
              </div>
            </div>

            {/* Card 2: Butter Inking (4th photo: Golden Watercolor Clouds - Seamless Art Surface) */}
            <div className="relative rounded-3xl border-3 border-oxblood shadow-[6px_6px_0_#5E0A0A] overflow-hidden flex flex-col justify-between group transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[8px_8px_0_#375AA4] p-6 sm:p-7 min-h-[320px]">
              <img
                src="/brand/desk-ritual/card-2-butter.jpg"
                alt="Butter Inking Cloud Texture"
                className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />

              {/* Seamless Typography Directly On Art (No Inner Card Box) */}
              <div className="relative z-10 flex flex-col justify-between h-full space-y-6">
                <div>
                  <div className="mb-4">
                    <span className="inline-block bg-[#FFF9C7] text-oxblood text-[10px] font-mono font-bold px-3 py-1 rounded-full border-2 border-oxblood shadow-[2px_2px_0_#5E0A0A]">
                      Step 02
                    </span>
                  </div>
                  <h3 className="font-heading text-2xl text-oxblood mb-2.5 leading-tight drop-shadow-[0_1px_2px_rgba(255,255,255,0.9)]">
                    2. Butter Inking
                  </h3>
                  <p className="text-sm text-oxblood/95 font-sans leading-relaxed font-semibold drop-shadow-[0_1px_1px_rgba(255,255,255,0.85)]">
                    Heavy 160gsm bamboo sheets that drink fountain pen ink without bleeding through.
                  </p>
                </div>

                <div className="pt-3.5 border-t-2 border-oxblood/25">
                  <span className="text-[11px] font-mono text-royal font-bold uppercase tracking-wider drop-shadow-[0_1px_1px_rgba(255,255,255,0.8)]">
                    Zero Ghosting
                  </span>
                </div>
              </div>
            </div>

            {/* Card 3: Charms That Clink (5th photo: Whimsical Starry Swirls - Seamless Art Surface) */}
            <div className="relative rounded-3xl border-3 border-oxblood shadow-[6px_6px_0_#5E0A0A] overflow-hidden flex flex-col justify-between group transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[8px_8px_0_#375AA4] p-6 sm:p-7 min-h-[320px]">
              <img
                src="/brand/desk-ritual/card-3-charms.jpg"
                alt="Charms That Clink Celestial Texture"
                className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />

              {/* Seamless Typography Directly On Art (No Inner Card Box) */}
              <div className="relative z-10 flex flex-col justify-between h-full space-y-6">
                <div>
                  <div className="mb-4">
                    <span className="inline-block bg-[#FFF9C7] text-oxblood text-[10px] font-mono font-bold px-3 py-1 rounded-full border-2 border-oxblood shadow-[2px_2px_0_#5E0A0A]">
                      Step 03
                    </span>
                  </div>
                  <h3 className="font-heading text-2xl text-oxblood mb-2.5 leading-tight drop-shadow-[0_1px_2px_rgba(255,255,255,0.9)]">
                    3. Charms That Clink
                  </h3>
                  <p className="text-sm text-oxblood/95 font-sans leading-relaxed font-semibold drop-shadow-[0_1px_1px_rgba(255,255,255,0.85)]">
                    Botanical leaves and natural quartz talismans that peek out of your tote and clink softly as you write.
                  </p>
                </div>

                <div className="pt-3.5 border-t-2 border-oxblood/25">
                  <span className="text-[11px] font-mono text-royal font-bold uppercase tracking-wider drop-shadow-[0_1px_1px_rgba(255,255,255,0.8)]">
                    Hand-Tied Agate
                  </span>
                </div>
              </div>
            </div>

            {/* Card 4: Refill For Life (6th photo: Layered Canvas Paint Texture - Seamless Art Surface) */}
            <div className="relative rounded-3xl border-3 border-oxblood shadow-[6px_6px_0_#5E0A0A] overflow-hidden flex flex-col justify-between group transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[8px_8px_0_#375AA4] p-6 sm:p-7 min-h-[320px]">
              <img
                src="/brand/desk-ritual/card-4-refill.jpg"
                alt="Refill For Life Canvas Texture"
                className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />

              {/* Seamless Typography Directly On Art (No Inner Card Box) */}
              <div className="relative z-10 flex flex-col justify-between h-full space-y-6">
                <div>
                  <div className="mb-4">
                    <span className="inline-block bg-[#FFF9C7] text-oxblood text-[10px] font-mono font-bold px-3 py-1 rounded-full border-2 border-oxblood shadow-[2px_2px_0_#5E0A0A]">
                      Step 04
                    </span>
                  </div>
                  <h3 className="font-heading text-2xl text-oxblood mb-2.5 leading-tight drop-shadow-[0_1px_2px_rgba(255,255,255,0.9)]">
                    4. Refill For Life
                  </h3>
                  <p className="text-sm text-oxblood/95 font-sans leading-relaxed font-semibold drop-shadow-[0_1px_1px_rgba(255,255,255,0.85)]">
                    Pop the rings open, slip in fresh refills, and keep your beloved leather cover for a lifetime of memories.
                  </p>
                </div>

                <div className="pt-3.5 border-t-2 border-oxblood/25">
                  <span className="text-[11px] font-mono text-royal font-bold uppercase tracking-wider drop-shadow-[0_1px_1px_rgba(255,255,255,0.8)]">
                    Never Thrown Away
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          8. PETAL POINTS LOYALTY & NEWSLETTER DISPATCH
         ========================================================================= */}
      <section className="relative py-16 sm:py-24 overflow-hidden">
        {/* Sogumi Painting in Tranquil Rain Watercolor Background (Uploaded Photo) */}
        <div
          className="absolute inset-0 bg-cover bg-center sm:bg-top bg-no-repeat"
          style={{ backgroundImage: `url('/brand/doodler-dreamer-bg.jpg')` }}
        />
        {/* Soft Translucent Parchment Glaze for Harmony and Crisp Contrast */}
        <div className="absolute inset-0 bg-[#FEF5EE]/25 backdrop-blur-[0.5px]" />

        <div className="relative z-10 mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 bg-[#FFF9C7]/95 border-2 border-oxblood px-4 py-1.5 rounded-full shadow-[2px_2px_0_#5E0A0A]">
                <span className="w-2 h-2 rounded-full bg-oxblood animate-pulse" />
                <span className="text-xs font-mono font-bold text-oxblood uppercase tracking-wider">
                  Atelier Loyalty • The Doodler & Dreamer Club
                </span>
              </div>
              <h2 className="font-heading text-3xl sm:text-5xl text-oxblood leading-tight drop-shadow-[0_1px_2px_rgba(255,255,255,0.95)]">
                The Doodler & Dreamer Club
              </h2>
              <p className="text-sm sm:text-base text-oxblood/90 font-sans leading-relaxed font-semibold drop-shadow-[0_1px_1px_rgba(255,255,255,0.9)] max-w-xl">
                Made for stationery lovers, cafe daydreamers, and bullet planners. Earn Petal Points with every haul and unlock secret talisman charms, limited drops, and member-only gifts.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <div className="bg-[#FFFDF9]/95 border-2 border-oxblood rounded-2xl p-4 shadow-[3px_3px_0_#5E0A0A] backdrop-blur-xs">
                  <div className="font-heading text-lg text-oxblood font-bold">10 Points</div>
                  <div className="text-xs text-oxblood/75 mt-1 font-mono font-medium">Per ₱399 spent</div>
                </div>
                <div className="bg-[#FFFDF9]/95 border-2 border-oxblood rounded-2xl p-4 shadow-[3px_3px_0_#5E0A0A] backdrop-blur-xs">
                  <div className="font-heading text-lg text-oxblood font-bold">Standard Shipping</div>
                  <div className="text-xs text-oxblood/75 mt-1 font-mono font-medium">₱120 Nationwide</div>
                </div>
                <div className="bg-[#FFFDF9]/95 border-2 border-oxblood rounded-2xl p-4 shadow-[3px_3px_0_#5E0A0A] backdrop-blur-xs">
                  <div className="font-heading text-lg text-oxblood font-bold">Secret Charms</div>
                  <div className="text-xs text-oxblood/75 mt-1 font-mono font-medium">Exclusive drop access</div>
                </div>
              </div>

              <div className="pt-2">
                <button
                  onClick={onNavigateRewards}
                  className="btn-stamp btn-stamp-royal px-6 py-3.5 text-sm font-bold inline-flex items-center gap-2 shadow-[4px_4px_0_#375AA4]"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Explore Rewards & Petal Points</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 relative overflow-hidden border-3 border-oxblood rounded-3xl p-6 sm:p-7 shadow-[8px_8px_0_#5E0A0A] text-center">
              {/* Card Background Illustration — Autumn Stairs & Magic Sogumi */}
              <img
                src="/backgrounds/atelier-dispatch-card-bg.jpg"
                alt="Atelier Dispatch Illustration"
                className="absolute inset-0 w-full h-full object-cover object-[center_35%] pointer-events-none"
              />
              {/* Soft butter tint for readability while keeping the artwork visible */}
              <div className="absolute inset-0 bg-[#FFF9C7]/80 backdrop-blur-[0.5px] pointer-events-none" />

              <div className="relative z-10 space-y-4">
                <h3 className="font-heading text-2xl text-oxblood">
                  Join the Atelier Dispatch
                </h3>
                <p className="text-xs text-oxblood/90 font-sans max-w-sm mx-auto leading-relaxed font-medium">
                  Get notified of new collection releases, restocks of crocodile leathers, and receive 50 instant Petal Points.
                </p>

                {newsletterSubscribed ? (
                  <div className="bg-cream/95 p-3.5 rounded-2xl border-2 border-oxblood text-oxblood font-bold text-xs shadow-xs">
                    Welcome! 50 Petal Points have been awarded to your account.
                  </div>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (newsletterEmail) {
                        setNewsletterSubscribed(true);
                        addToast({
                          type: "success",
                          title: "Subscribed!",
                          message: "Welcome to Poise on Paper! 50 Petal Points awarded.",
                        });
                      }
                    }}
                    className="space-y-2.5"
                  >
                    <input
                      type="email"
                      required
                      value={newsletterEmail}
                      onChange={(e) => setNewsletterEmail(e.target.value)}
                      placeholder="Enter your email address..."
                      className="w-full bg-[#FFFDF9]/95 border-2 border-oxblood rounded-xl px-4 py-3 text-xs font-bold text-oxblood focus:outline-none shadow-xs"
                    />
                    <button
                      type="submit"
                      className="w-full btn-stamp btn-stamp-oxblood py-3 text-xs font-bold shadow-[3px_3px_0_#5E0A0A]"
                    >
                      Subscribe & Get 50 Points →
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          8.5 FROM THE HOUSE OF SHE'S THAT GIRL CO. — SISTER MAISONS
         ========================================================================= */}
      <section className="relative py-16 sm:py-24 overflow-hidden">
        {/* Watercolor Sunset Clouds & Birds Artwork Background (Uploaded Photo) */}
        <div
          className="absolute inset-0 bg-cover bg-center sm:bg-top bg-no-repeat"
          style={{ backgroundImage: `url('/brand/house-collective-bg.jpg')` }}
        />
        {/* Soft Translucent Parchment Glaze for Harmony and Crisp Contrast */}
        <div className="absolute inset-0 bg-[#FEF5EE]/30 sm:bg-[#FEF5EE]/25 backdrop-blur-[0.5px]" />

        <div className="relative z-10 mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10">
          {/* Section Header */}
          <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16 space-y-3">
            <div className="inline-flex items-center gap-2 bg-[#FFF9C7]/95 border-2 border-oxblood px-4 py-1.5 rounded-full shadow-[2px_2px_0_#5E0A0A]">
              <span className="w-2 h-2 rounded-full bg-oxblood animate-pulse" />
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-oxblood">
                She&apos;s That Girl Co. Collective
              </span>
            </div>
            <h2 className="font-heading text-oxblood leading-tight drop-shadow-[0_2px_6px_rgba(255,255,255,0.95)] text-center flex flex-col items-center justify-center gap-1 sm:gap-2 my-2">
              <span className="!text-3xl sm:!text-5xl lg:!text-6xl font-bold tracking-tight">
                From the House
              </span>
              <span className="!text-xl sm:!text-2xl lg:!text-3xl font-yuji italic text-oxblood/80 font-normal">
                of
              </span>
              <span className="!text-3xl sm:!text-5xl lg:!text-6xl font-bold tracking-tight">
                She&apos;s That Girl Co.
              </span>
            </h2>
            <p className="text-sm sm:text-base text-oxblood/90 font-sans leading-relaxed font-semibold drop-shadow-[0_1px_1px_rgba(255,255,255,0.9)] max-w-2xl mx-auto">
              A curated family of lifestyle maisons united by an unwavering devotion to intentional design, artisanal craft, and daily elegance. Discover the sister brands in our world.
            </p>
          </div>

          {/* 3 Sister Brand Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
            {/* 1. Poise on Paper */}
            <div className="relative rounded-3xl border-3 border-oxblood p-6 sm:p-8 flex flex-col justify-between shadow-[8px_8px_0_#5E0A0A] overflow-hidden transition-transform hover:-translate-y-1.5 hover:shadow-[10px_10px_0_#375AA4]">
              {/* Background Artwork (2nd Photo: Sky Blue Watercolor Wash) */}
              <div
                className="absolute inset-0 bg-cover bg-center bg-no-repeat z-0"
                style={{ backgroundImage: `url('/brand/sister-maisons/poise-card-bg.jpg')` }}
              />
              <div className="absolute inset-0 bg-white/10 backdrop-blur-[0.5px] z-0" />

              <div className="relative z-10 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-oxblood/15">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-royal bg-royal/10 px-2.5 py-0.5 rounded-full border border-royal/20">
                    Current Atelier
                  </span>
                  <span className="text-[11px] font-mono text-oxblood/60 font-medium">
                    Manila, PH
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <img
                    src="/brand/submark-transparent.png"
                    alt="Poise on Paper Monogram"
                    className="h-10 w-auto object-contain flex-shrink-0"
                  />
                  <div>
                    <h3 className="font-heading text-2xl text-oxblood">
                      Poise on Paper
                    </h3>
                    <p className="text-[11px] font-mono text-royal font-semibold uppercase tracking-wider">
                      Atelier Stationery & Archival Leather
                    </p>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-oxblood/85 font-sans leading-relaxed pt-1 font-medium">
                  Refillable crocodile-embossed leather binders, 160gsm archival bamboo paper, and hand-finished solid brass pens crafted for thoughtful daily reflection.
                </p>
              </div>

              <div className="relative z-10 pt-6 mt-4 border-t border-oxblood/10">
                <span className="inline-flex items-center gap-2 text-xs font-bold text-oxblood/70 font-mono">
                  <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
                  Currently Exploring
                </span>
              </div>
            </div>

            {/* 2. Fitte */}
            <div className="relative rounded-3xl border-3 border-oxblood/40 hover:border-oxblood p-6 sm:p-8 flex flex-col justify-between shadow-[6px_6px_0_#5E0A0A] hover:shadow-[8px_8px_0_#5E0A0A] overflow-hidden transition-all hover:-translate-y-1.5 group">
              {/* Background Artwork (3rd Photo: Champagne Ribbon Watercolor) */}
              <div
                className="absolute inset-0 bg-cover bg-center bg-no-repeat z-0"
                style={{ backgroundImage: `url('/brand/sister-maisons/fitte-card-bg.jpg')` }}
              />
              <div className="absolute inset-0 bg-white/10 backdrop-blur-[0.5px] z-0" />

              <div className="relative z-10 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-oxblood/15">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-oxblood/80 bg-butter px-2.5 py-0.5 rounded-full border border-oxblood/20">
                    Sister Maison
                  </span>
                  <span className="text-[11px] font-mono text-oxblood/60 font-medium">
                    Ready-to-Wear
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <img
                    src="/brand/sister-maisons/fitte-logo-transparent.png"
                    alt="Fitte Atelier Dress Logo"
                    className="h-10 w-auto object-contain flex-shrink-0"
                  />
                  <div>
                    <h3 className="font-heading text-2xl text-oxblood group-hover:text-royal transition-colors">
                      Fitte
                    </h3>
                    <p className="text-[11px] font-mono text-royal font-semibold uppercase tracking-wider">
                      Boutique Essentials & Tailored Wear
                    </p>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-oxblood/85 font-sans leading-relaxed pt-1 font-medium">
                  Slowly tailored ready-to-wear, sculpted active silhouettes, vegetable-tanned leathers, and freshwater pearls made in small, conscious Manila batches.
                </p>
              </div>

              <div className="relative z-10 pt-6 mt-4 border-t border-oxblood/10">
                <button
                  type="button"
                  onClick={() => {
                    addToast({
                      type: "info",
                      title: "Discover Fitte",
                      message: "Fitte is part of She’s That Girl Co. — boutique essentials & tailored ready-to-wear.",
                    });
                  }}
                  className="btn-stamp btn-stamp-oxblood w-full py-2.5 text-xs font-bold inline-flex items-center justify-center gap-2 group-hover:shadow-[3px_3px_0_#375AA4]"
                >
                  <span>Discover Fitte</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </button>
              </div>
            </div>

            {/* 3. Allure */}
            <div className="relative rounded-3xl border-3 border-oxblood/40 hover:border-oxblood p-6 sm:p-8 flex flex-col justify-between shadow-[6px_6px_0_#5E0A0A] hover:shadow-[8px_8px_0_#5E0A0A] overflow-hidden transition-all hover:-translate-y-1.5 group">
              {/* Background Artwork (4th Photo: Soft Lilac Cloud Watercolor) */}
              <div
                className="absolute inset-0 bg-cover bg-center bg-no-repeat z-0"
                style={{ backgroundImage: `url('/brand/sister-maisons/allure-card-bg.jpg')` }}
              />
              <div className="absolute inset-0 bg-white/10 backdrop-blur-[0.5px] z-0" />

              <div className="relative z-10 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-oxblood/15">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-oxblood/80 bg-butter px-2.5 py-0.5 rounded-full border border-oxblood/20">
                    Sister Maison
                  </span>
                  <span className="text-[11px] font-mono text-oxblood/60 font-medium">
                    Fine Beauty
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <img
                    src="/brand/sister-maisons/allure-logo-transparent.png"
                    alt="Allure Beauty Rituals Logo"
                    className="h-10 w-auto object-contain flex-shrink-0"
                  />
                  <div>
                    <h3 className="font-heading text-2xl text-oxblood group-hover:text-royal transition-colors">
                      Allure
                    </h3>
                    <p className="text-[11px] font-mono text-royal font-semibold uppercase tracking-wider">
                      Sensory Beauty & Self-Care Rituals
                    </p>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-oxblood/85 font-sans leading-relaxed pt-1 font-medium">
                  Intentionally formulated skincare, artisan fragrance notes, and restorative personal rituals designed to elevate everyday natural radiance and wellness.
                </p>
              </div>

              <div className="relative z-10 pt-6 mt-4 border-t border-oxblood/10">
                <button
                  type="button"
                  onClick={() => {
                    addToast({
                      type: "info",
                      title: "Discover Allure",
                      message: "Allure is part of She’s That Girl Co. — intentional beauty rituals & luminous self-care.",
                    });
                  }}
                  className="btn-stamp btn-stamp-oxblood w-full py-2.5 text-xs font-bold inline-flex items-center justify-center gap-2 group-hover:shadow-[3px_3px_0_#375AA4]"
                >
                  <span>Explore Allure</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          9. CURATOR'S CHOICE MODAL FOR SUGGESTED BEST LEATHER BOOKS
          Triggered by clicking the 2s cycling hero card
         ========================================================================= */}
      {isCuratorsPicksOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-[#5E0A0A]/75 backdrop-blur-sm animate-fade-in font-lilex text-[#5E0A0A] overflow-y-auto"
          onClick={() => setIsCuratorsPicksOpen(false)}
        >
          <div
            className="relative w-full max-w-5xl rounded-3xl border-3 border-oxblood shadow-[8px_8px_0_#5E0A0A] p-3.5 sm:p-4.5 overflow-hidden flex flex-col justify-between my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Canvas Painting Background (Photo 2: Pastel Multi-Hued Watercolor Sky) */}
            <div
              className="absolute inset-0 w-full h-full bg-cover bg-center bg-no-repeat pointer-events-none"
              style={{ backgroundImage: `url('/brand/four-pillars/modal-bg-watercolor.jpg')` }}
            />
            {/* Soft Translucent Glaze for Readability & Cohesion */}
            <div className="absolute inset-0 bg-[#FEF5EE]/35 backdrop-blur-[0.5px] pointer-events-none" />

            <div className="relative z-10 flex flex-col justify-between h-full space-y-2.5 sm:space-y-3">
              {/* Clean Editorial Header */}
              <div className="flex items-center justify-between pb-2 border-b-2 border-oxblood/15">
                <div className="flex items-center gap-2.5">
                  <img
                    src="/brand/submark-transparent.png"
                    alt="Poise on Paper Monogram"
                    className="h-7 w-auto object-contain shrink-0 drop-shadow-xs"
                  />
                  <div>
                    <span className="text-[8.5px] font-mono font-bold uppercase tracking-[0.2em] text-[#375AA4] bg-[#FEF5EE]/90 px-2 py-0.5 rounded-full border border-[#375AA4]/30 shadow-xs inline-block">
                      Atelier Curator’s Selection
                    </span>
                    <h2 className="font-heading text-lg sm:text-xl text-[#5E0A0A] leading-tight drop-shadow-[0_1px_2px_rgba(255,255,255,0.95)]">
                      The Four Pillars Collection
                    </h2>
                  </div>
                </div>

                <button
                  onClick={() => setIsCuratorsPicksOpen(false)}
                  className="w-7 h-7 rounded-full border-2 border-oxblood bg-cream hover:bg-butter flex items-center justify-center transition-all shadow-[2px_2px_0_#5E0A0A] cursor-pointer shrink-0 hover:-translate-y-0.5 active:translate-y-0"
                  aria-label="Close modal"
                >
                  <X className="w-3.5 h-3.5 text-oxblood" />
                </button>
              </div>

              {/* Clean & Organized 4-Card Grid with Individual Watercolor Backgrounds */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
                {fourPillarsBooks.map((book) => (
                  <div
                    key={book.id}
                    className="relative rounded-2xl border-2.5 border-[#5E0A0A] shadow-[3px_3px_0_#5E0A0A] hover:shadow-[5px_5px_0_#375AA4] p-2.5 sm:p-3 flex flex-col justify-between overflow-hidden transition-all duration-300 hover:-translate-y-0.5 group h-[335px] sm:h-[350px]"
                  >
                    {/* Card Watercolor Artwork Background (Photo 3/4/5/6) */}
                    <div
                      className="absolute inset-0 w-full h-full bg-cover bg-center bg-no-repeat pointer-events-none"
                      style={{ backgroundImage: `url('${book.cardBg}')` }}
                    />
                    {/* Delicate translucent wash so watercolor texture shows vividly while text stays crisp */}
                    <div className="absolute inset-0 bg-[#FEF5EE]/20 pointer-events-none" />
                    {/* Bottom soft gradient scrim for razor-sharp, pristine text legibility */}
                    <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#FEF5EE]/95 via-[#FEF5EE]/60 to-transparent pointer-events-none rounded-b-2xl" />

                    <div className="relative z-10 flex flex-col justify-between h-full">
                      {/* Top Pill Tag & Price */}
                      <div className="flex items-center justify-between">
                        <span className="bg-[#FEF5EE]/95 text-oxblood border border-oxblood rounded-md px-1.5 py-0.5 text-[8.5px] font-mono font-bold shadow-xs uppercase">
                          {book.pillar}
                        </span>
                        <span className="font-heading text-xs font-bold text-oxblood bg-[#FEF5EE]/90 px-1.5 py-0.5 rounded-md border border-oxblood/20 shadow-xs">
                          ₱{book.price.toLocaleString()}
                        </span>
                      </div>

                      {/* Product Journal Cutout — Sitting DIRECTLY on the Watercolor Background */}
                      <div className="py-0.5 flex items-center justify-center my-auto">
                        <img
                          src={book.cutoutImg}
                          alt={book.name}
                          className="h-20 sm:h-24 w-auto object-contain mx-auto drop-shadow-[0_6px_12px_rgba(0,0,0,0.3)] group-hover:scale-105 transition-transform duration-300 ease-out"
                        />
                      </div>

                      {/* Typography DIRECTLY on the Watercolor Background */}
                      <div className="space-y-0.5 pt-0.5">
                        <h3 className="font-heading text-xs sm:text-[13px] text-oxblood font-bold leading-tight drop-shadow-[0_1px_1px_rgba(255,255,255,0.9)] whitespace-nowrap overflow-hidden text-ellipsis">
                          {book.name}
                        </h3>
                        <p className="text-[9px] sm:text-[9.5px] font-mono text-royal font-bold truncate drop-shadow-[0_1px_1px_rgba(255,255,255,0.9)]">
                          {book.color.split("·")[1]?.trim() || book.name} · {book.charm}
                        </p>
                        <p className="text-[9px] sm:text-[9.5px] text-oxblood/90 font-sans leading-tight line-clamp-2 drop-shadow-[0_1px_1px_rgba(255,255,255,0.95)] font-medium">
                          {book.desc}
                        </p>

                        {/* Action Button */}
                        <div className="pt-1.5 pb-0.5">
                          <button
                            onClick={() => {
                              const match =
                                products.find((p) => p.product_id === book.id) ||
                                products[0];
                              if (match) {
                                addToCart(match, 1, book.color, book.charm);
                              }
                              setIsCuratorsPicksOpen(false);
                              setIsCartDrawerOpen(true);
                              addToast({
                                type: "success",
                                title: "Added to Bag",
                                message: `Added ${book.name} (${book.edition}) to your bag!`,
                              });
                            }}
                            className="w-full bg-[#375AA4] hover:bg-[#2A4580] text-white py-1 px-2 rounded-lg font-bold text-[11px] flex items-center justify-center gap-1.5 border border-[#375AA4] shadow-[2px_2px_0_#5E0A0A] hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer"
                          >
                            <ShoppingBag className="w-3 h-3" />
                            <span>Add to Bag</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Clean Bottom Bar (Circled Text Completely Removed, Centered Action, Zero Scrolling) */}
              <div className="flex items-center justify-center pt-1.5 border-t border-oxblood/15">
                <button
                  onClick={() => {
                    setIsCuratorsPicksOpen(false);
                    if (onNavigateCustomise) onNavigateCustomise();
                    else onNavigateShop("Leather Journal");
                  }}
                  className="btn-stamp btn-stamp-oxblood px-4 py-1.5 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs hover:-translate-y-0.5 active:translate-y-0 transition-all"
                >
                  <span>Open Atelier Customizer</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
