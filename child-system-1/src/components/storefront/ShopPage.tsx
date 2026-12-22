import React, { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useStore } from "../../lib/store";
import { Product, ProductType } from "../../types/database";
import { getCollectionBySlug, matchesCollection } from "../../lib/collections";
import { ProductCard } from "../brand/ProductCard";
import { WashiTape, DoodleSparkle } from "../brand/Doodles";
import {
  Filter,
  ArrowUpDown,
  Heart,
  ShoppingBag,
  Star,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  Search,
  BookOpen,
  RotateCcw,
  Sparkles,
  Calendar,
  PenTool,
  Gem,
} from "lucide-react";

interface ShopPageProps {
  initialType?: ProductType | null;
  collectionMode?: "all" | "styles" | "points" | "sale" | "collection";
  collectionSlug?: string | null;
  onChangeCollection?: (path: string) => void;
  onSelectProduct: (product: Product) => void;
  onNavigateCustomise?: () => void;
  onOpenAccount?: () => void;
}

export const ShopPage: React.FC<ShopPageProps> = ({
  initialType,
  collectionMode = "all",
  collectionSlug = null,
  onChangeCollection,
  onSelectProduct,
  onNavigateCustomise,
  onOpenAccount,
}) => {
  const { products, addToCart, wishlist, toggleWishlist, currentUser } = useStore();
  const activeCollection = collectionMode === "collection" ? getCollectionBySlug(collectionSlug) : undefined;

  const [selectedType, setSelectedType] = useState<ProductType | "All">(initialType || "All");
  const [maxPrice, setMaxPrice] = useState<number>(1600);
  const [stockFilter, setStockFilter] = useState<"all" | "in_stock" | "low_stock">("all");
  const [onlySale, setOnlySale] = useState<boolean>(collectionMode === "sale");
  const [onlyPointsExclusive, setOnlyPointsExclusive] = useState<boolean>(collectionMode === "points");
  const [sortBy, setSortBy] = useState<"popular" | "newest" | "price_asc" | "price_desc">("popular");
  const [isFiltersVisible, setIsFiltersVisible] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState({ category: true, price: true, stock: true, special: true });

  useEffect(() => {
    setSelectedType(initialType || "All");
    setMaxPrice(1600);
    setStockFilter("all");
    setOnlySale(collectionMode === "sale");
    setOnlyPointsExclusive(collectionMode === "points");
  }, [collectionMode, collectionSlug, initialType]);

  const productTypes: (ProductType | "All")[] = [
    "All",
    "Leather Journal",
    "Planners",
    "Fountain Pen",
    "Notebook Charm Selection",
  ];

  // Dynamic count of available products per discipline
  const typeCounts = useMemo(() => {
    const counts: Record<string, number> = { All: products.filter((p) => p.is_visible).length };
    products.forEach((p) => {
      if (p.is_visible) {
        counts[p.product_type] = (counts[p.product_type] || 0) + 1;
      }
    });
    return counts;
  }, [products]);

  // Filtering Logic
  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        if (!p.is_visible) return false;
        if (collectionMode === "collection" && collectionSlug && !matchesCollection(p, collectionSlug)) return false;
        if (selectedType !== "All" && p.product_type !== selectedType) return false;
        if (p.price > maxPrice) return false;
        if (onlySale && !(p.sale_price && p.sale_price < p.price)) return false;
        if (onlyPointsExclusive && !(p.points_exclusive || (p.points_cost && p.points_cost > 0))) return false;
        if (stockFilter === "in_stock" && p.units_on_hand < 12) return false;
        if (stockFilter === "low_stock" && (p.units_on_hand >= 12 || p.units_on_hand === 0)) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "popular") return b.review_count - a.review_count;
        if (sortBy === "newest") return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        if (sortBy === "price_asc") return a.price - b.price;
        if (sortBy === "price_desc") return b.price - a.price;
        return 0;
      });
  }, [products, collectionMode, collectionSlug, selectedType, maxPrice, onlySale, onlyPointsExclusive, stockFilter, sortBy]);

  const activeFilterCount =
    (selectedType !== "All" ? 1 : 0) +
    (maxPrice < 1600 ? 1 : 0) +
    (onlySale ? 1 : 0) +
    (onlyPointsExclusive ? 1 : 0) +
    (stockFilter !== "all" ? 1 : 0);

  const clearAllFilters = () => {
    setSelectedType("All");
    setMaxPrice(1600);
    setStockFilter("all");
    setOnlySale(false);
    setOnlyPointsExclusive(false);
    setSortBy("popular");
  };

  return (
    <div className="bg-[#FEF5EE] min-h-screen text-[#5E0A0A] font-lilex py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Page Title & Collection Header */}
        <div className="border-b-2 border-[#5E0A0A] pb-5 space-y-3">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="text-xs font-bold text-[#375AA4] uppercase tracking-wider mb-1">
                {collectionMode === "collection"
                  ? `Poise on Paper · ${activeCollection?.tagline || "Curated Collection"}`
                  : collectionMode === "styles"
                  ? "Poise on Paper · Collections by Style"
                  : collectionMode === "points"
                  ? "Poise on Paper · Petal Points Redemptions"
                  : collectionMode === "sale"
                  ? "Poise on Paper · Active Markdowns"
                  : "Poise on Paper · Full Catalog"}
              </div>
              <h1 className="font-heading-1 text-4xl sm:text-5xl font-bold text-[#5E0A0A]">
                {collectionMode === "collection"
                  ? activeCollection?.name || "Collection"
                  : collectionMode === "styles"
                  ? "Journals by Style"
                  : collectionMode === "points"
                  ? "Points-Exclusive"
                  : collectionMode === "sale"
                  ? "On Sale"
                  : "All Journals"}
              </h1>
              <p className="text-sm sm:text-base text-[#5E0A0A]/80 mt-2 max-w-2xl">
                {collectionMode === "collection"
                  ? activeCollection?.desc || "Handcrafted atelier pieces grouped into this collection."
                  : collectionMode === "styles"
                  ? "Some days call for a list. Others need a whole page. Choose a style below to browse matching pieces."
                  : collectionMode === "points"
                  ? currentUser
                    ? "Use your Petal Points balance to redeem eligible pieces. Standard ₱120 shipping applies unless waived by a voucher."
                    : "Sign in to redeem points-exclusive pieces with your Petal Points balance. Standard ₱120 shipping applies unless waived by a voucher."
                  : collectionMode === "sale"
                  ? "Published pieces with an active discount. Original prices are shown crossed out beside the current sale price."
                  : "Published journals, planners, fountain pens, and charms crafted for Manila writers."}
              </p>
            </div>
            {collectionMode === "points" && onOpenAccount && (
              <button
                type="button"
                onClick={onOpenAccount}
                className="btn-stamp btn-stamp-royal text-sm py-2.5 px-5 whitespace-nowrap shrink-0"
              >
                {currentUser ? "View My Petal Points" : "Sign In for Rewards"}
              </button>
            )}
          </div>

          {/* Collection Quick Switcher Tabs */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {[
              { label: "All journals", path: "/shop", active: collectionMode === "all" && selectedType === "All" },
              { label: "Journals by style", path: "/shop/styles", active: collectionMode === "styles" },
              { label: "Points-exclusive", path: "/shop/points-exclusive", active: collectionMode === "points" },
              { label: "On sale", path: "/shop/sale", active: collectionMode === "sale" },
            ].map((tab) => (
              <button
                key={tab.path}
                type="button"
                onClick={() => onChangeCollection?.(tab.path)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold border-2 border-[#5E0A0A] cursor-pointer transition-colors ${
                  tab.active
                    ? "bg-[#5E0A0A] text-[#FEF5EE]"
                    : "bg-[#FFF9C7] text-[#5E0A0A] hover:bg-[#C0E6FF]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Style Chips for Journals by Style */}
          {collectionMode === "styles" && (
            <div className="flex flex-wrap items-center gap-2 pt-2">
              {productTypes.map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => {
                    setSelectedType(type);
                    const next =
                      type === "All"
                        ? "/shop/styles"
                        : `/shop/styles?style=${encodeURIComponent(type)}`;
                    onChangeCollection?.(next);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border border-[#5E0A0A] cursor-pointer transition-colors ${
                    selectedType === type
                      ? "bg-[#375AA4] text-[#FFF9C7]"
                      : "bg-[#FEF5EE] text-[#5E0A0A] hover:bg-[#FFF9C7]"
                  }`}
                >
                  {type} ({typeCounts[type] || 0})
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Sticky Toolbar: Hide/Show Filters + Active Filters + Sort */}
        <div className="sticky top-[74px] z-30 flex flex-wrap items-center justify-between gap-3 bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-2xl p-3 sm:p-3.5 shadow-[4px_4px_0_#5E0A0A]">
          <div className="flex flex-wrap items-center gap-2">
            {/* Desktop Hide / Show Filters */}
            <button
              type="button"
              onClick={() => setIsFiltersVisible((prev) => !prev)}
              className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FEF5EE] text-[#5E0A0A] text-xs font-bold border-2 border-[#5E0A0A] hover:bg-[#C0E6FF] cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{isFiltersVisible ? "Hide filters" : "Show filters"}</span>
              {activeFilterCount > 0 && (
                <span className="ml-0.5 px-1.5 rounded-full bg-[#5E0A0A] text-[#FFF9C7] text-[10px]">
                  {activeFilterCount}
                </span>
              )}
            </button>

            {/* Mobile Filter Toggle (normal page flow, no second scroll area) */}
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((prev) => !prev)}
              className="inline-flex lg:hidden items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FEF5EE] text-[#5E0A0A] text-xs font-bold border-2 border-[#5E0A0A] cursor-pointer"
            >
              <Filter className="w-3.5 h-3.5" />
              <span>{mobileFiltersOpen ? "Hide filters" : "Filters"}</span>
              {activeFilterCount > 0 && (
                <span className="px-1.5 rounded-full bg-[#5E0A0A] text-[#FFF9C7] text-[10px]">
                  {activeFilterCount}
                </span>
              )}
            </button>

            <span className="text-xs font-bold text-[#5E0A0A]/80 font-mono">
              {filteredProducts.length} items
            </span>
            {selectedType !== "All" && (
              <span className="bg-[#5E0A0A] text-[#FFF9C7] text-[10px] font-bold px-2 py-0.5 rounded-full">
                {selectedType}
              </span>
            )}
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-xs font-bold text-[#5E0A0A] underline hover:text-[#375AA4] flex items-center gap-1 cursor-pointer ml-1"
              >
                <RotateCcw className="w-3 h-3" />
                Clear
              </button>
            )}
          </div>

          {/* Sort Dropdown */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-[#5E0A0A]/70 uppercase font-mono">Sort:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-[#FEF5EE] text-[#5E0A0A] text-xs sm:text-sm font-bold border-2 border-[#5E0A0A] rounded-xl px-3 py-1.5 focus:outline-none shadow-[2px_2px_0_#5E0A0A] cursor-pointer font-mono"
            >
              <option value="popular">Most Popular</option>
              <option value="newest">Newest Arrivals</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Layout: Sticky Filter Sidebar (NO inner scrollbar) + Product Grid */}
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          {/* Desktop Sticky Sidebar / Mobile Collapsible Panel */}
          <aside
            aria-label="Shop filters"
            className={`${
              mobileFiltersOpen ? "block" : "hidden"
            } ${
              isFiltersVisible ? "lg:block" : "lg:hidden"
            } w-full lg:w-[260px] shrink-0 lg:sticky lg:top-[142px] lg:self-start bg-[#FEFBF6] border-2 border-[#5E0A0A] rounded-2xl p-4 shadow-[5px_5px_0_#5E0A0A] space-y-3`}
          >
            {/* Category Group */}
            <div className="border-b border-[#5E0A0A]/15 pb-2.5">
              <button
                type="button"
                onClick={() => setOpenGroups((g) => ({ ...g, category: !g.category }))}
                className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#5E0A0A] cursor-pointer"
              >
                <span>Category</span>
                <ChevronDown className={`w-4 h-4 transition-transform ${openGroups.category ? "rotate-180" : ""}`} />
              </button>
              {openGroups.category && (
                <div className="mt-2 space-y-1">
                  {productTypes.map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setSelectedType(type)}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-bold text-left cursor-pointer transition-colors ${
                        selectedType === type
                          ? "bg-[#5E0A0A] text-[#FFF9C7]"
                          : "bg-transparent text-[#5E0A0A] hover:bg-[#FFF9C7]"
                      }`}
                    >
                      <span className="truncate">{type}</span>
                      <span className="font-mono text-[10.5px] opacity-80">{typeCounts[type] || 0}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Max Price Group */}
            <div className="border-b border-[#5E0A0A]/15 pb-2.5">
              <button
                type="button"
                onClick={() => setOpenGroups((g) => ({ ...g, price: !g.price }))}
                className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#5E0A0A] cursor-pointer"
              >
                <span>Max Price</span>
                <span className="font-mono text-[#375AA4]">₱{maxPrice.toLocaleString()}</span>
              </button>
              {openGroups.price && (
                <div className="mt-2 space-y-2">
                  <input
                    type="range"
                    min="350"
                    max="1600"
                    step="25"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(Number(e.target.value))}
                    aria-label="Maximum price"
                    className="w-full accent-[#5E0A0A] cursor-pointer"
                  />
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { label: "All (₱1.6k)", val: 1600 },
                      { label: "≤ ₱1,200", val: 1200 },
                      { label: "≤ ₱900", val: 900 },
                      { label: "≤ ₱500", val: 500 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setMaxPrice(preset.val)}
                        className={`px-2 py-1 rounded-lg text-[11px] font-bold border border-[#5E0A0A]/30 cursor-pointer ${
                          maxPrice === preset.val
                            ? "bg-[#375AA4] text-[#FFF9C7] border-[#5E0A0A]"
                            : "bg-[#FEF5EE] text-[#5E0A0A] hover:bg-[#FFF9C7]"
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Availability Group */}
            <div className="border-b border-[#5E0A0A]/15 pb-2.5">
              <button
                type="button"
                onClick={() => setOpenGroups((g) => ({ ...g, stock: !g.stock }))}
                className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#5E0A0A] cursor-pointer"
              >
                <span>Availability</span>
                <ChevronDown className={`w-4 h-4 transition-transform ${openGroups.stock ? "rotate-180" : ""}`} />
              </button>
              {openGroups.stock && (
                <div className="mt-2 space-y-1">
                  {[
                    { id: "all", label: "All Works" },
                    { id: "in_stock", label: "In Stock (≥ 12)" },
                    { id: "low_stock", label: "Low Stock (1–11)" },
                  ].map((item) => (
                    <label
                      key={item.id}
                      className="flex items-center gap-2 px-2 py-1 rounded-lg text-xs font-semibold cursor-pointer hover:bg-[#FFF9C7]"
                    >
                      <input
                        type="radio"
                        name="availability-filter"
                        checked={stockFilter === item.id}
                        onChange={() => setStockFilter(item.id as any)}
                        className="accent-[#5E0A0A]"
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            {/* Special Filters */}
            <div className="space-y-1.5">
              <label className="flex items-center gap-2 px-2 py-1 rounded-lg text-xs font-bold cursor-pointer hover:bg-[#FFF9C7]">
                <input
                  type="checkbox"
                  checked={onlySale}
                  onChange={(e) => setOnlySale(e.target.checked)}
                  className="accent-[#5E0A0A]"
                />
                <span>On Sale Only</span>
              </label>
              <label className="flex items-center gap-2 px-2 py-1 rounded-lg text-xs font-bold cursor-pointer hover:bg-[#FFF9C7]">
                <input
                  type="checkbox"
                  checked={onlyPointsExclusive}
                  onChange={(e) => setOnlyPointsExclusive(e.target.checked)}
                  className="accent-[#5E0A0A]"
                />
                <span>Points-Exclusive</span>
              </label>
            </div>
          </aside>

          {/* Product Grid (reclaims full width when filters hidden) */}
          <div className="flex-1 min-w-0 w-full">
            {filteredProducts.length === 0 ? (
              <div className="bg-[#FFF9C7] border-3 border-[#5E0A0A] rounded-3xl p-10 text-center shadow-[6px_6px_0_#5E0A0A]">
                <Search className="w-9 h-9 text-[#375AA4] mx-auto mb-3" />
                <h3 className="font-yuji text-2xl font-bold text-[#5E0A0A] mb-2">
                  {collectionMode === "collection"
                    ? `No published items in ${activeCollection?.name || "this collection"} right now`
                    : collectionMode === "points"
                    ? "No points-exclusive items are published right now"
                    : collectionMode === "sale"
                    ? "No products are currently on sale"
                    : "No journals match your active filters"}
                </h3>
                <p className="text-sm text-[#5E0A0A]/80 mb-5">
                  {collectionMode === "collection"
                    ? "Check back soon for new atelier releases in this collection, or browse the full catalog."
                    : collectionMode === "points"
                    ? "Check back soon for Petal Points redemption editions, or browse the full catalog."
                    : collectionMode === "sale"
                    ? "All published pieces are at regular pricing right now."
                    : "Try adjusting the maximum price slider or clearing your filters."}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    clearAllFilters();
                    if (collectionMode !== "all") onChangeCollection?.("/shop");
                  }}
                  className="btn-stamp btn-stamp-royal text-sm cursor-pointer"
                >
                  {collectionMode !== "all" ? "Browse All Journals" : "Reset All Filters"}
                </button>
              </div>
            ) : (
              <div
                className={`grid grid-cols-1 sm:grid-cols-2 ${
                  isFiltersVisible ? "xl:grid-cols-3" : "md:grid-cols-3 xl:grid-cols-4"
                } gap-6`}
              >
                {filteredProducts.map((p) => (
                  <ProductCard
                    key={p.product_id}
                    product={{
                      id: p.product_id,
                      name: p.name,
                      type: p.product_type,
                      price: p.price,
                      sale_price: p.sale_price,
                      stock: p.units_on_hand,
                      image: p.image_primary,
                      image2: p.image_secondary || p.image_primary,
                    }}
                    onSelect={() => onSelectProduct(p)}
                    onQuickAdd={() => {
                      const firstVar = p.variants?.[0];
                      const color = firstVar?.color_name || (p.product_type === "Leather Journal" ? "Noir Obsidian" : "");
                      const charm = firstVar?.charm_name || "";
                      addToCart(p, 1, color, charm, p.points_exclusive);
                    }}
                    isFavorite={wishlist.includes(p.product_id)}
                    onToggleFavorite={() => toggleWishlist(p.product_id)}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
