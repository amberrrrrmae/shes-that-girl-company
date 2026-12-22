import React, { useState } from "react";
import { useStore } from "../../lib/store";
import { Product } from "../../types/database";
import { BrandSubmark, FlourishSwirl, SquiggleIcon } from "../brand/BrandLogo";
import {
  Sparkles,
  ShoppingBag,
  ArrowRight,
  Check,
  RotateCcw,
  Layers,
  Palette,
  FileText,
  Bookmark,
  Type,
  MapPin,
  Clock,
  Heart,
  Share2,
} from "lucide-react";

interface CustomizerPageProps {
  onBackToShop: () => void;
  onProceedToCheckout: () => void;
}

export const CustomizerPage: React.FC<CustomizerPageProps> = ({
  onBackToShop,
  onProceedToCheckout,
}) => {
  const { addToCart, triggerAuthRequired, addToast } = useStore();

  // Active step in customizer (1 to 5, inspired by ana-tomy.ph)
  const [activeStep, setActiveStep] = useState<1 | 2 | 3 | 4 | 5>(1);

  // Step 1: Base Architecture & Format
  const [selectedFormat, setSelectedFormat] = useState<{
    id: string;
    name: string;
    sub: string;
    price: number;
    size: string;
  }>({
    id: "binder-a5",
    name: "Refillable Atelier Croc Binder",
    sub: "6-Ring archival brass mechanism with hand-stitched borders",
    price: 1280,
    size: "A5 (148 × 210 mm)",
  });

  // Step 2: Cover Color
  const [selectedCover, setSelectedCover] = useState<{
    name: string;
    hex: string;
    img: string;
    bgClass: string;
  }>({
    name: "Dusty Rose",
    hex: "#C97A7E",
    img: "/brand/journal-rose.png",
    bgClass: "bg-[#e2a8ab]",
  });

  // Step 3: Modular Inserts (Select 2 refill packs)
  const [insert1, setInsert1] = useState<string>("5mm Archival Bamboo Dot Grid (160gsm)");
  const [insert2, setInsert2] = useState<string>("Weekly Intentional Planner & Milestones");

  // Step 4: Hardware & Clasp Charm
  const [selectedCharm, setSelectedCharm] = useState<{
    name: string;
    metal: string;
    price: number;
  }>({
    name: "Botanical Leaf Charm",
    metal: "Antiqued Brass",
    price: 120,
  });

  // Step 5: Foil Monogram Personalisation
  const [monogramText, setMonogramText] = useState<string>("POISE");
  const [foilStyle, setFoilStyle] = useState<"Gold" | "Rose Gold" | "Blind Deboss">("Gold");

  // Preview flip state (Cover vs Interior)
  const [previewSide, setPreviewSide] = useState<"cover" | "interior">("cover");

  // Total price calculation
  const totalPrice = selectedFormat.price + selectedCharm.price;

  // Options catalogs
  const formatOptions = [
    {
      id: "binder-a5",
      name: "Refillable Atelier Croc Binder",
      sub: "6-Ring refillable brass mechanism with charm clasp loop",
      price: 1280,
      size: "A5 (148 × 210 mm)",
    },
    {
      id: "wirebound-a5",
      name: "Wirebound 2.0 Hardcover",
      sub: "Twin-wire bronze loop with 360° lay-flat spine",
      price: 1150,
      size: "A5 (148 × 210 mm)",
    },
    {
      id: "pocket-a6",
      name: "Field Companion Pocket Binder",
      sub: "Compact traveler edition for daily on-the-go reflections",
      price: 980,
      size: "A6 (105 × 148 mm)",
    },
  ];

  const coverOptions = [
    { name: "Dusty Rose", hex: "#C97A7E", img: "/brand/journal-rose.png", bgClass: "bg-[#e2a8ab]" },
    { name: "Alabaster Cream", hex: "#FEF5EE", img: "/brand/journal-cream.png", bgClass: "bg-[#FEF5EE]" },
    { name: "Noir Onyx", hex: "#1C1C1C", img: "/brand/journal-black.png", bgClass: "bg-[#2A2A2A]" },
    { name: "Chestnut Espresso", hex: "#54301A", img: "/brand/journal-brown.png", bgClass: "bg-[#6d3e22]" },
  ];

  const insertOptions = [
    { name: "5mm Archival Bamboo Dot Grid (160gsm)", desc: "Bullet journaling, habit trackers, and high-ink fountain pen sketches." },
    { name: "College Ruled 7mm Lined (160gsm)", desc: "Slow evening reflections, memoirs, and long-form narrative journaling." },
    { name: "Weekly Intentional Planner & Milestones", desc: "90-day execution framework, priority blocks, and weekly reviews." },
    { name: "Daily Gratitude & Abundance Prompts", desc: "Structured morning prompts for 3-minute mindfulness and clarity." },
    { name: "Blank Heavyweight Deckle-Edge (300gsm)", desc: "Mixed media, watercolor washes, calligraphy, and botanical pressing." },
  ];

  const charmOptions = [
    { name: "Botanical Leaf Charm", metal: "Antiqued Brass", price: 120 },
    { name: "Rose Quartz Bead", metal: "Natural Gemstone & Brass", price: 150 },
    { name: "White Blossom Charm", metal: "Hand-poured Enamel", price: 140 },
    { name: "Leather Teardrop Loop", metal: "Embossed Calfskin", price: 90 },
  ];

  const handleAddToCart = () => {
    const bespokeProduct: Product = {
      product_id: `bespoke_${Date.now()}`,
      organization_id: 2,
      name: `Bespoke ${selectedFormat.name} • "${monogramText || 'Atelier Edition'}"`,
      product_type: "Bullet",
      price: totalPrice,
      sale_price: null,
      points_exclusive: false,
      points_cost: null,
      units_on_hand: 50,
      reorder_level: 12,
      is_active: true,
      is_visible: true,
      sku: `BESPOKE-${selectedCover.name.slice(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`,
      description: `Bespoke custom-built journal made via Poise on Paper Atelier. Inserts: (1) ${insert1}, (2) ${insert2}. Hardware: ${selectedCharm.name}. Personalisation: ${monogramText} (${foilStyle} foil).`,
      cover_type: "Croc-embossed Leather",
      size: "A5 Compact",
      page_spec: "160gsm archival bamboo paper, 200 custom pages",
      rating: 5.0,
      review_count: 1,
      image_primary: selectedCover.img,
      image_secondary: selectedCover.img,
      variants: [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    addToCart(bespokeProduct, 1, selectedCover.name, selectedCharm.name);
    addToast({
      type: "success",
      title: "Bespoke Journal Added",
      message: `Your customized ${selectedFormat.name} with "${monogramText}" monogram is now in your bag.`,
    });
  };

  const handleBuyNow = () => {
    handleAddToCart();
    triggerAuthRequired(() => {
      onProceedToCheckout();
    });
  };

  return (
    <div className="min-h-screen bg-[#FEF5EE] text-[#5E0A0A] font-lilex flex flex-col">
      {/* 1. Header Banner & Ana Tomy Inspired Atelier Bar Bar */}
      <section className="bg-[#FFF9C7] border-b-2 border-[#5E0A0A] py-3 px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="bg-[#375AA4] text-[#FFF9C7] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider text-[11px]">
              ATELIER CUSTOMISER BAR
            </span>
            <span className="font-bold text-[#5E0A0A]">
              Build your one-of-a-kind bespoke journal • Assembled by hand in Manila
            </span>
          </div>
          <div className="flex items-center gap-4 text-[#375AA4] font-bold">
            <span className="flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" />
              SM Aura & SM Megamall Pick-Up Available
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              Ready in 15 mins in-store
            </span>
          </div>
        </div>
      </section>

      {/* 2. Main Builder Workspace: Interactive Split Canvas */}
      <div className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* LEFT COLUMN (lg: 7 cols): Live Interactive Visualizer Preview */}
        <div className="lg:col-span-7 flex flex-col space-y-4">
          <div className="bg-[#FEF5EE] border-3 border-[#5E0A0A] rounded-3xl p-6 shadow-[8px_8px_0_#5E0A0A] relative flex-1 flex flex-col items-center justify-center min-h-[480px]">
            
            {/* View Switcher: Cover vs Interior Refill Pages */}
            <div className="absolute top-4 left-4 z-20 flex bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-xl p-1 shadow-[2px_2px_0_#5E0A0A]">
              <button
                onClick={() => setPreviewSide("cover")}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                  previewSide === "cover" ? "bg-[#5E0A0A] text-[#FEF5EE]" : "text-[#5E0A0A] hover:bg-[#FEF5EE]"
                }`}
              >
                Cover View
              </button>
              <button
                onClick={() => setPreviewSide("interior")}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                  previewSide === "interior" ? "bg-[#5E0A0A] text-[#FEF5EE]" : "text-[#5E0A0A] hover:bg-[#FEF5EE]"
                }`}
              >
                Interior Inserts
              </button>
            </div>

            {/* Spec Pill */}
            <div className="absolute top-4 right-4 z-20 bg-[#C0E6FF] text-[#5E0A0A] text-xs font-bold px-3 py-1 rounded-full border border-[#5E0A0A]">
              {selectedFormat.size}
            </div>

            {/* INTERACTIVE JOURNAL PREVIEW RENDERING */}
            {previewSide === "cover" ? (
              <div className="relative group flex items-center justify-center p-4">
                {/* Book Shadow & Cover Canvas */}
                <div className="relative w-64 sm:w-72 h-88 sm:h-96 rounded-2xl border-3 border-[#5E0A0A] shadow-[12px_12px_0_#5E0A0A] overflow-hidden flex flex-col justify-between p-6 transition-all duration-300">
                  
                  {/* Photo Base of Croc Embossed Leather */}
                  <img
                    src={selectedCover.img}
                    alt={selectedCover.name}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                  
                  {/* Soft Lighting Sheen Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-tr from-[#5E0A0A]/30 via-transparent to-white/20 pointer-events-none" />

                  {/* Spine Edge Indicator */}
                  <div className="absolute left-0 top-0 bottom-0 w-4 bg-black/20 border-r border-black/30 pointer-events-none" />

                  {/* Elastic Band / Charm Placement */}
                  <div className="absolute right-8 top-1/2 -translate-y-1/2 z-10 flex flex-col items-center">
                    <div className="w-1.5 h-48 bg-[#5E0A0A] shadow-[1px_1px_2px_rgba(0,0,0,0.5)] rounded-full" />
                    <div className="w-8 h-8 rounded-full bg-[#FFF9C7] border-2 border-[#5E0A0A] flex items-center justify-center text-xs shadow-[2px_2px_0_#5E0A0A] -mt-24 cursor-pointer" title={selectedCharm.name}>
                      ✨
                    </div>
                  </div>

                  {/* Top Brand Deboss Stamp */}
                  <div className="relative z-10 flex justify-between items-start">
                    <div className="bg-[#FEF5EE]/90 backdrop-blur-sm px-2.5 py-1 rounded-md border border-[#5E0A0A] text-[10px] font-bold text-[#5E0A0A] shadow-[1px_1px_0_#5E0A0A]">
                      POISE ON PAPER • ATELIER
                    </div>
                  </div>

                  {/* Bottom: LIVE CUSTOM FOIL MONOGRAM STAMPING */}
                  <div className="relative z-10 self-end text-right">
                    <div
                      className={`font-yuji tracking-widest text-lg sm:text-xl font-bold uppercase transition-all drop-shadow ${
                        foilStyle === "Gold"
                          ? "text-[#FFF9C7] drop-shadow-[1px_1px_1px_#5E0A0A]"
                          : foilStyle === "Rose Gold"
                          ? "text-[#FAD2E1] drop-shadow-[1px_1px_1px_#5E0A0A]"
                          : "text-[#5E0A0A]/70 drop-shadow-[0px_1px_0px_rgba(255,255,255,0.4)]"
                      }`}
                      style={{ letterSpacing: "0.2em" }}
                    >
                      {monogramText || "YOUR NAME"}
                    </div>
                    <div className="text-[10px] uppercase font-mono tracking-wider text-[#FEF5EE]/90 drop-shadow">
                      {foilStyle} Foil Stamping
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* INTERIOR INSERTS FLIP PREVIEW */
              <div className="w-full max-w-md bg-[#FEF5EE] border-3 border-[#5E0A0A] rounded-2xl p-6 shadow-[8px_8px_0_#5E0A0A] space-y-4">
                <div className="text-center border-b-2 border-[#5E0A0A] pb-3">
                  <span className="font-yuji text-xl font-bold text-[#5E0A0A] block">
                    Modular Paper Refills Included
                  </span>
                  <span className="text-xs text-[#375AA4] font-bold">
                    160gsm Fountain-Pen-Friendly Bamboo Sheets
                  </span>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="bg-[#FFF9C7] p-3.5 rounded-xl border-2 border-[#5E0A0A] flex items-center justify-between">
                    <div>
                      <strong className="block text-sm text-[#5E0A0A]">Insert 1 (Front 100 Pages)</strong>
                      <span className="text-[#5E0A0A]/80">{insert1}</span>
                    </div>
                    <span className="text-base">✒️</span>
                  </div>

                  <div className="bg-[#C0E6FF] p-3.5 rounded-xl border-2 border-[#5E0A0A] flex items-center justify-between">
                    <div>
                      <strong className="block text-sm text-[#5E0A0A]">Insert 2 (Back 100 Pages)</strong>
                      <span className="text-[#5E0A0A]/80">{insert2}</span>
                    </div>
                    <span className="text-base">📅</span>
                  </div>
                </div>

                <div className="bg-dot-grid p-4 rounded-xl border border-[#5E0A0A]/30 text-center text-[11px] text-[#5E0A0A]/70">
                  Pages lay completely flat 180° with zero ghosting or feathering under fountain pens, markers, and watercolor washes.
                </div>
              </div>
            )}

            {/* Visualizer Bottom Meta */}
            <div className="w-full mt-4 pt-4 border-t-2 border-[#5E0A0A]/20 flex flex-wrap items-center justify-between text-xs text-[#5E0A0A]/80 gap-2">
              <div>
                Selected: <strong>{selectedCover.name}</strong> • <strong>{selectedFormat.name}</strong>
              </div>
              <div className="flex items-center gap-2">
                <span className="bg-[#FFF9C7] px-2 py-0.5 rounded border border-[#5E0A0A] font-bold">
                  Charm: {selectedCharm.name}
                </span>
                <span className="bg-[#C0E6FF] px-2 py-0.5 rounded border border-[#5E0A0A] font-bold">
                  Monogram: {monogramText || "None"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (lg: 5 cols): 5-Step Customisation Steps Panel */}
        <div className="lg:col-span-5 flex flex-col space-y-5">
          
          {/* Step Stepper Header (1 to 5) */}
          <div className="bg-[#FFF9C7] border-3 border-[#5E0A0A] rounded-2xl p-2.5 shadow-[4px_4px_0_#5E0A0A] flex justify-between">
            {([1, 2, 3, 4, 5] as const).map((stepNum) => {
              const labels = ["Base", "Cover", "Inserts", "Charm", "Foil"];
              return (
                <button
                  key={stepNum}
                  onClick={() => setActiveStep(stepNum)}
                  className={`flex-1 py-1.5 px-1 rounded-xl text-xs font-bold flex flex-col items-center gap-0.5 transition-all ${
                    activeStep === stepNum
                      ? "bg-[#5E0A0A] text-[#FEF5EE] shadow-[2px_2px_0_#375AA4]"
                      : "text-[#5E0A0A] hover:bg-[#FEF5EE]"
                  }`}
                >
                  <span className="text-[10px] opacity-70">STEP {stepNum}</span>
                  <span className="truncate text-xs">{labels[stepNum - 1]}</span>
                </button>
              );
            })}
          </div>

          {/* ACTIVE STEP CONTENT */}
          <div className="bg-[#FEF5EE] border-3 border-[#5E0A0A] rounded-3xl p-6 shadow-[6px_6px_0_#5E0A0A] flex-1 space-y-4 flex flex-col justify-between">
            
            {/* STEP 1: Format & Base Architecture */}
            {activeStep === 1 && (
              <div className="space-y-4">
                <div className="border-b-2 border-[#5E0A0A] pb-2">
                  <span className="text-xs font-bold text-[#375AA4] uppercase block">Step 1 of 5</span>
                  <h3 className="font-yuji text-xl font-bold text-[#5E0A0A]">
                    Select Binding Architecture & Size
                  </h3>
                </div>

                <div className="space-y-3">
                  {formatOptions.map((fmt) => (
                    <div
                      key={fmt.id}
                      onClick={() => setSelectedFormat(fmt)}
                      className={`p-4 rounded-2xl border-2 border-[#5E0A0A] cursor-pointer transition-all flex items-center justify-between ${
                        selectedFormat.id === fmt.id
                          ? "bg-[#FFF9C7] shadow-[4px_4px_0_#5E0A0A]"
                          : "bg-[#FEF5EE] hover:bg-[#FFF9C7]/50"
                      }`}
                    >
                      <div className="space-y-1">
                        <strong className="block text-sm font-bold text-[#5E0A0A]">{fmt.name}</strong>
                        <p className="text-xs text-[#5E0A0A]/80">{fmt.sub}</p>
                        <span className="inline-block text-[11px] font-mono bg-[#C0E6FF] px-2 py-0.5 rounded border border-[#5E0A0A]">
                          {fmt.size}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="font-yuji font-bold text-lg text-[#5E0A0A]">₱{fmt.price.toLocaleString()}</span>
                        {selectedFormat.id === fmt.id && (
                          <div className="text-[#375AA4] font-bold text-xs flex items-center gap-1 justify-end">
                            <Check className="w-3.5 h-3.5" /> Selected
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* STEP 2: Cover Hue */}
            {activeStep === 2 && (
              <div className="space-y-4">
                <div className="border-b-2 border-[#5E0A0A] pb-2">
                  <span className="text-xs font-bold text-[#375AA4] uppercase block">Step 2 of 5</span>
                  <h3 className="font-yuji text-xl font-bold text-[#5E0A0A]">
                    Choose Croc-Embossed Leather Shade
                  </h3>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {coverOptions.map((cov) => (
                    <div
                      key={cov.name}
                      onClick={() => setSelectedCover(cov)}
                      className={`p-4 rounded-2xl border-2 border-[#5E0A0A] cursor-pointer transition-all flex flex-col items-center gap-2 text-center ${
                        selectedCover.name === cov.name
                          ? "bg-[#FFF9C7] shadow-[4px_4px_0_#5E0A0A]"
                          : "bg-[#FEF5EE] hover:bg-[#FFF9C7]/50"
                      }`}
                    >
                      <img src={cov.img} alt={cov.name} className="w-16 h-20 object-contain drop-shadow" />
                      <div>
                        <strong className="block text-xs font-bold text-[#5E0A0A]">{cov.name}</strong>
                        <span className="text-[10px] text-[#5E0A0A]/70 font-mono">Calfskin Finish</span>
                      </div>
                      {selectedCover.name === cov.name && (
                        <span className="bg-[#375AA4] text-[#FFF9C7] text-[10px] font-bold px-2 py-0.5 rounded-full">
                          ✓ Active Shade
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* STEP 3: Modular Inserts */}
            {activeStep === 3 && (
              <div className="space-y-4">
                <div className="border-b-2 border-[#5E0A0A] pb-2">
                  <span className="text-xs font-bold text-[#375AA4] uppercase block">Step 3 of 5</span>
                  <h3 className="font-yuji text-xl font-bold text-[#5E0A0A]">
                    Select Two Modular Paper Refills
                  </h3>
                  <p className="text-xs text-[#5E0A0A]/70">
                    Each custom build includes two 100-page packs of 160gsm archival bamboo paper.
                  </p>
                </div>

                {/* Insert 1 selector */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase text-[#375AA4] block">
                    Insert Pack 1 (Front Section)
                  </label>
                  <select
                    value={insert1}
                    onChange={(e) => setInsert1(e.target.value)}
                    className="w-full bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-xl p-3 text-xs font-bold text-[#5E0A0A]"
                  >
                    {insertOptions.map((opt) => (
                      <option key={opt.name} value={opt.name}>
                        {opt.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Insert 2 selector */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase text-[#375AA4] block">
                    Insert Pack 2 (Back Section)
                  </label>
                  <select
                    value={insert2}
                    onChange={(e) => setInsert2(e.target.value)}
                    className="w-full bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-xl p-3 text-xs font-bold text-[#5E0A0A]"
                  >
                    {insertOptions.map((opt) => (
                      <option key={opt.name} value={opt.name}>
                        {opt.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="bg-[#C0E6FF] p-3 rounded-xl border border-[#5E0A0A] text-xs font-mono">
                  ✓ Refillable design allows swapping inserts anytime when completed.
                </div>
              </div>
            )}

            {/* STEP 4: Hardware Charm */}
            {activeStep === 4 && (
              <div className="space-y-4">
                <div className="border-b-2 border-[#5E0A0A] pb-2">
                  <span className="text-xs font-bold text-[#375AA4] uppercase block">Step 4 of 5</span>
                  <h3 className="font-yuji text-xl font-bold text-[#5E0A0A]">
                    Pick Clasp Hardware & Charm
                  </h3>
                </div>

                <div className="space-y-2.5">
                  {charmOptions.map((ch) => (
                    <div
                      key={ch.name}
                      onClick={() => setSelectedCharm(ch)}
                      className={`p-3.5 rounded-2xl border-2 border-[#5E0A0A] cursor-pointer transition-all flex items-center justify-between ${
                        selectedCharm.name === ch.name
                          ? "bg-[#FFF9C7] shadow-[3px_3px_0_#5E0A0A]"
                          : "bg-[#FEF5EE] hover:bg-[#FFF9C7]/50"
                      }`}
                    >
                      <div>
                        <strong className="block text-xs font-bold text-[#5E0A0A]">{ch.name}</strong>
                        <span className="text-[11px] text-[#5E0A0A]/70">{ch.metal}</span>
                      </div>
                      <div className="text-right font-mono font-bold text-xs">
                        +₱{ch.price}
                        {selectedCharm.name === ch.name && (
                          <span className="text-[#375AA4] block font-sans">✓ Selected</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* STEP 5: Monogram Foil Personalisation */}
            {activeStep === 5 && (
              <div className="space-y-4">
                <div className="border-b-2 border-[#5E0A0A] pb-2">
                  <span className="text-xs font-bold text-[#375AA4] uppercase block">Step 5 of 5</span>
                  <h3 className="font-yuji text-xl font-bold text-[#5E0A0A]">
                    Complimentary Foil Personalisation
                  </h3>
                  <p className="text-xs text-[#5E0A0A]/70">
                    Hand-stamped in gold, rose gold, or blind deboss at our Manila Atelier.
                  </p>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase text-[#5E0A0A] block">
                    Name, Initials, or Word (Max 15 Characters)
                  </label>
                  <input
                    type="text"
                    maxLength={15}
                    value={monogramText}
                    onChange={(e) => setMonogramText(e.target.value.toUpperCase())}
                    placeholder="e.g. CINDY MAE, BEA C."
                    className="w-full bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-xl p-3 text-sm font-bold uppercase font-mono tracking-widest text-[#5E0A0A]"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase text-[#5E0A0A] block">
                    Foil Finish
                  </label>
                  <div className="grid grid-cols-3 gap-2 text-center text-xs font-bold">
                    {(["Gold", "Rose Gold", "Blind Deboss"] as const).map((foil) => (
                      <button
                        key={foil}
                        type="button"
                        onClick={() => setFoilStyle(foil)}
                        className={`p-2.5 rounded-xl border-2 border-[#5E0A0A] transition-all ${
                          foilStyle === foil
                            ? "bg-[#5E0A0A] text-[#FEF5EE] shadow-[2px_2px_0_#375AA4]"
                            : "bg-[#FEF5EE] text-[#5E0A0A] hover:bg-[#FFF9C7]"
                        }`}
                      >
                        {foil}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="bg-[#FFF9C7] p-3 rounded-xl border border-[#5E0A0A] text-xs">
                  ✨ <strong>Atelier Assurance:</strong> Monogramming is pressed at 120°C using German metallic leaf foils that will never peel or tarnish.
                </div>
              </div>
            )}

            {/* Stepper Navigation Buttons */}
            <div className="pt-4 border-t-2 border-[#5E0A0A]/20 flex justify-between items-center gap-3">
              <button
                type="button"
                onClick={() => setActiveStep((s) => Math.max(1, s - 1) as any)}
                disabled={activeStep === 1}
                className="px-4 py-2 rounded-xl border border-[#5E0A0A] text-xs font-bold disabled:opacity-30"
              >
                ← Back
              </button>

              <div className="text-xs font-bold">
                Step {activeStep} / 5
              </div>

              {activeStep < 5 ? (
                <button
                  type="button"
                  onClick={() => setActiveStep((s) => Math.min(5, s + 1) as any)}
                  className="btn-stamp bg-[#FFF9C7] text-[#5E0A0A] text-xs py-2 px-4 border border-[#5E0A0A]"
                >
                  Next Step →
                </button>
              ) : (
                <span className="text-xs text-[#375AA4] font-bold">Ready to Assemble!</span>
              )}
            </div>
          </div>

          {/* Checkout & Summary Card (Bottom Action Box) */}
          <div className="bg-[#FFF9C7] border-3 border-[#5E0A0A] rounded-3xl p-5 shadow-[6px_6px_0_#5E0A0A] space-y-3">
            <div className="flex justify-between items-center text-sm">
              <div>
                <span className="text-xs text-[#5E0A0A]/70 uppercase block font-bold">Total Bespoke Build</span>
                <span className="font-yuji text-2xl font-bold text-[#5E0A0A]">₱{totalPrice.toLocaleString()}</span>
              </div>
              <div className="text-right text-xs text-[#375AA4] font-bold">
                <div>Free Monogramming</div>
                <div>Free Shipping over ₱800</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                onClick={handleAddToCart}
                className="btn-stamp btn-stamp-secondary text-xs py-3.5 flex items-center justify-center gap-1.5"
              >
                <ShoppingBag className="w-4 h-4 text-[#375AA4]" />
                <span>Add to Bag</span>
              </button>
              <button
                onClick={handleBuyNow}
                className="btn-stamp btn-stamp-royal text-xs py-3.5 flex items-center justify-center gap-1.5"
              >
                <Sparkles className="w-4 h-4 text-[#FFF9C7]" />
                <span>Customise & Buy Now</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
