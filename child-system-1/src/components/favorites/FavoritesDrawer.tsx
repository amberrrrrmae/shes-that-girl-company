import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useStore } from "../../lib/store";
import { X, Trash2, ShoppingBag, Heart, ArrowRight, Sparkles, Check } from "lucide-react";

interface FavoritesDrawerProps {
  onNavigateShop?: () => void;
  onSelectProduct?: (product: any) => void;
  onFilterShop?: (medium: string) => void;
}

export const FavoritesDrawer: React.FC<FavoritesDrawerProps> = ({
  onNavigateShop,
  onSelectProduct,
}) => {
  const {
    wishlist,
    toggleWishlist,
    removeFromWishlist,
    removeMultipleFromWishlist,
    isFavoritesDrawerOpen,
    setIsFavoritesDrawerOpen,
    products,
    addToCart,
    setIsCartDrawerOpen,
    addToast,
  } = useStore();

  const favoriteProducts = products.filter((p) => wishlist.includes(p.product_id));
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Keep selection synchronized with current wishlist items
  useEffect(() => {
    setSelectedIds((prev) => {
      const validIds = new Set(favoriteProducts.map((p) => p.product_id));
      const kept = prev.filter((id) => validIds.has(id));
      // By default, select all available wishlist items
      if (kept.length === 0 && favoriteProducts.length > 0) {
        return favoriteProducts.map((p) => p.product_id);
      }
      return kept;
    });
  }, [wishlist]);

  const allSelected =
    favoriteProducts.length > 0 && selectedIds.length === favoriteProducts.length;

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(favoriteProducts.map((p) => p.product_id));
    }
  };

  // Move selected items to bag, removing them from wishlist
  const handleMoveSelectedToBag = () => {
    const toMove = favoriteProducts.filter((p) => selectedIds.includes(p.product_id));
    if (toMove.length === 0) return;

    toMove.forEach((p) => addToCart(p, 1));
    removeMultipleFromWishlist(toMove.map((p) => p.product_id));

    addToast({
      type: "success",
      title: "Moved to Bag",
      message: `${toMove.length} item${toMove.length > 1 ? "s" : ""} moved from wishlist to your bag!`,
    });
    setIsFavoritesDrawerOpen(false);
    setIsCartDrawerOpen(true);
  };

  // Move a single item to bag, removing it from wishlist
  const handleAddToCart = (product: any) => {
    addToCart(product, 1);
    removeFromWishlist(product.product_id);
    addToast({
      type: "success",
      title: "Moved to Bag",
      message: `${product.name} moved from wishlist to your bag!`,
    });
  };

  return (
    <AnimatePresence>
      {isFavoritesDrawerOpen && (
        <div
          className="fixed inset-0 z-50 overflow-hidden"
          role="dialog"
          aria-modal="true"
          aria-label="My Favorites"
        >
          {/* Atmospheric Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={() => setIsFavoritesDrawerOpen(false)}
            className="fixed inset-0 bg-[#450707]/45 backdrop-blur-[2px]"
          />

          {/* Minimalist Aesthetic Drawer Panel (Matching My Bag Drawer) */}
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 300 }}
            className="fixed right-0 top-0 bottom-0 h-full w-full max-w-[390px] flex flex-col justify-between bg-[#FEF5EE] border-l-2 border-[#5E0A0A] shadow-[-10px_0_30px_rgba(69,7,7,0.2)] overflow-hidden"
            style={{
              backgroundImage: "radial-gradient(#5E0A0A 0.65px, transparent 0.65px)",
              backgroundSize: "20px 20px",
            }}
          >
            {/* Top Washi Ribbon */}
            <div className="relative h-2 w-full bg-[#FFF9C7] border-b border-[#5E0A0A]/15 overflow-hidden shrink-0">
              <div className="absolute inset-0 opacity-40 bg-[repeating-linear-gradient(45deg,#5E0A0A_0,#5E0A0A_2px,transparent_2px,transparent_8px)]" />
            </div>

            {/* Header: Clean, minimalist, single line */}
            <div className="flex items-center justify-between border-b-2 border-[#5E0A0A]/15 bg-[#FFF9C7] px-4 py-2.5 shrink-0">
              <div className="flex items-center gap-2">
                <h2 className="font-heading text-base sm:text-lg font-bold text-[#5E0A0A] tracking-tight leading-none">
                  favorites
                </h2>
                {favoriteProducts.length > 0 && (
                  <span className="font-mono text-xs font-bold text-[#5E0A0A]/70">
                    ({favoriteProducts.length}/10)
                  </span>
                )}
              </div>

              <button
                onClick={() => setIsFavoritesDrawerOpen(false)}
                aria-label="Close favorites"
                className="grid h-7 w-7 place-items-center text-[#5E0A0A]/60 hover:text-[#5E0A0A] transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Select All Subheader Bar */}
            {favoriteProducts.length > 0 && (
              <div className="flex items-center justify-between border-b border-[#5E0A0A]/15 bg-[#FFF9C7]/50 px-4 py-2 shrink-0">
                <button
                  type="button"
                  onClick={toggleSelectAll}
                  className="flex items-center gap-2 font-mono text-[11px] font-bold text-[#5E0A0A] hover:text-[#375AA4] transition-colors cursor-pointer"
                >
                  <div
                    className={`grid h-4 w-4 place-items-center rounded border transition-colors ${
                      allSelected
                        ? "border-[#5E0A0A] bg-[#5E0A0A] text-[#FFF9C7]"
                        : selectedIds.length > 0
                        ? "border-[#5E0A0A] bg-[#5E0A0A]/20 text-[#5E0A0A]"
                        : "border-[#5E0A0A]/40 bg-[#FEF5EE]"
                    }`}
                  >
                    {allSelected && <Check className="h-3 w-3 stroke-[3]" />}
                    {!allSelected && selectedIds.length > 0 && (
                      <span className="h-1.5 w-1.5 rounded-full bg-[#5E0A0A]" />
                    )}
                  </div>
                  <span>
                    {allSelected ? "Deselect All" : "Select All"} ({selectedIds.length}/{favoriteProducts.length})
                  </span>
                </button>

                <span className="font-mono text-[10px] font-medium text-[#5E0A0A]/70">
                  {favoriteProducts.length >= 10
                    ? "Archive limit reached (10 max)"
                    : selectedIds.length > 0
                    ? `${selectedIds.length} marked to move`
                    : "Up to 10 items only"}
                </span>
              </div>
            )}

            {/* Body: Top-aligned smooth scrollable list with zero top-clipping */}
            <div className="flex-1 overflow-y-auto min-h-0 px-4 py-3 [scrollbar-width:thin] [scrollbar-color:#5E0A0A40_transparent]">
              {favoriteProducts.length === 0 ? (
                /* Whimsical Empty State with Sogumi */
                <div className="h-full min-h-[300px] flex flex-col items-center justify-center text-center py-6">
                  {/* Floating Mascot */}
                  <div className="relative mb-3">
                    <motion.div
                      animate={{ y: [-3, -18, -3], opacity: [0, 0.8, 0] }}
                      transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut" }}
                      className="absolute -top-3 right-2 text-[#375AA4]"
                    >
                      <Sparkles className="h-4 w-4" />
                    </motion.div>

                    <motion.div
                      animate={{ y: [0, -5, 0] }}
                      transition={{ duration: 3.8, repeat: Infinity, ease: "easeInOut" }}
                      className="grid h-20 w-20 place-items-center rounded-full bg-[#FFF9C7] border-2 border-[#5E0A0A] shadow-[3px_3px_0_#5E0A0A] p-1.5 overflow-hidden"
                    >
                      <img
                        src="/brand/sogumi/sogumi-01.png"
                        alt="Sogumi"
                        className="h-full w-full object-contain"
                      />
                    </motion.div>

                    <div className="absolute -bottom-1 -right-1 grid h-6 w-6 place-items-center rounded-full bg-[#FEF5EE] border border-[#5E0A0A] text-[#5E0A0A]">
                      <Heart className="w-3.5 h-3.5 fill-[#5E0A0A]" />
                    </div>
                  </div>

                  <p className="font-heading text-base font-bold text-[#5E0A0A] mb-1">
                    Your wishlist is waiting
                  </p>
                  <p className="font-body text-xs text-[#5E0A0A]/70 max-w-[24ch] leading-relaxed mb-4">
                    Heart any handcrafted journal or charm to save it here.
                  </p>

                  <motion.button
                    whileHover={{ scale: 1.03, y: -1 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => {
                      setIsFavoritesDrawerOpen(false);
                      onNavigateShop?.();
                    }}
                    className="bg-[#375AA4] hover:bg-[#2A4580] text-[#FFF9C7] py-2 px-5 rounded-xl font-heading text-xs font-bold flex items-center justify-center gap-1.5 border border-[#375AA4] shadow-[2px_2px_0_#5E0A0A] transition-all cursor-pointer"
                  >
                    <span>Explore Atelier Shop</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </motion.button>
                </div>
              ) : (
                /* Wishlist Items List with Checkboxes */
                <ul className="space-y-2.5 py-1">
                  <AnimatePresence mode="popLayout">
                    {favoriteProducts.map((product) => {
                      const img =
                        product.image_primary ||
                        product.image_secondary ||
                        "/brand/journal-rose.png";
                      const price = product.sale_price ?? product.price;
                      const isSelected = selectedIds.includes(product.product_id);

                      return (
                        <motion.li
                          key={product.product_id}
                          layout
                          initial={{ opacity: 0, y: 12, scale: 0.98 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.18 } }}
                          className={`flex items-center gap-2.5 rounded-xl border-2 p-2.5 shadow-xs transition-colors ${
                            isSelected
                              ? "border-[#5E0A0A]/40 bg-[#FFF9C7]/80"
                              : "border-[#5E0A0A]/20 bg-[#FEF5EE] hover:bg-[#FFF9C7]/50"
                          }`}
                        >
                          {/* Checkbox */}
                          <button
                            type="button"
                            onClick={() => toggleSelect(product.product_id)}
                            aria-label={isSelected ? `Deselect ${product.name}` : `Select ${product.name}`}
                            className={`grid h-5 w-5 shrink-0 place-items-center rounded-md border-2 transition-all cursor-pointer ${
                              isSelected
                                ? "border-[#5E0A0A] bg-[#5E0A0A] text-[#FFF9C7] shadow-xs"
                                : "border-[#5E0A0A]/40 bg-[#FEF5EE] hover:border-[#5E0A0A]"
                            }`}
                          >
                            {isSelected && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                          </button>

                          {/* Thumbnail */}
                          <div
                            onClick={() => {
                              setIsFavoritesDrawerOpen(false);
                              onSelectProduct?.(product);
                            }}
                            className="h-16 w-14 shrink-0 rounded-xl border border-[#5E0A0A]/20 bg-[#FEF5EE] p-1.5 flex items-center justify-center overflow-hidden shadow-xs cursor-pointer"
                          >
                            <img
                              src={img}
                              alt={product.name}
                              className="h-full w-full object-contain"
                            />
                          </div>

                          {/* Info */}
                          <div className="min-w-0 flex-1">
                            <p className="font-mono text-[9px] uppercase tracking-wider text-[#375AA4] font-bold leading-none mb-1 line-clamp-1">
                              {product.collection_name || product.product_type || "Atelier Edition"}
                            </p>
                            <h3
                              onClick={() => {
                                setIsFavoritesDrawerOpen(false);
                                onSelectProduct?.(product);
                              }}
                              className="font-heading text-xs sm:text-sm font-bold text-[#5E0A0A] line-clamp-2 leading-tight cursor-pointer hover:underline"
                            >
                              {product.name}
                            </h3>
                            <p className="font-heading text-xs font-bold text-[#5E0A0A] mt-1">
                              ₱{price.toLocaleString("en-PH")}
                            </p>
                          </div>

                          {/* Actions: Add to Bag (Moves item) & Delete */}
                          <div className="flex flex-col items-end gap-1.5 shrink-0">
                            <button
                              onClick={() => toggleWishlist(product.product_id)}
                              aria-label={`Remove ${product.name} from favorites`}
                              className="text-[#5E0A0A]/40 hover:text-[#5E0A0A] p-0.5 transition-colors cursor-pointer"
                              title="Remove from favorites"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>

                            <motion.button
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                              onClick={() => handleAddToCart(product)}
                              className="bg-[#375AA4] hover:bg-[#2A4580] text-[#FFF9C7] py-1 px-2.5 rounded-lg font-heading text-[11px] font-bold flex items-center gap-1 border border-[#375AA4] shadow-xs cursor-pointer"
                              title="Move this item to bag"
                            >
                              <ShoppingBag className="w-3 h-3" />
                              <span>Add</span>
                            </motion.button>
                          </div>
                        </motion.li>
                      );
                    })}
                  </AnimatePresence>
                </ul>
              )}
            </div>

            {/* Footer: Dynamic Move to Bag Button */}
            {favoriteProducts.length > 0 && (
              <div className="border-t-2 border-[#5E0A0A]/15 bg-[#FFF9C7]/50 px-4 py-3 shrink-0">
                <motion.button
                  whileHover={selectedIds.length > 0 ? { scale: 1.01, y: -1 } : {}}
                  whileTap={selectedIds.length > 0 ? { scale: 0.99 } : {}}
                  onClick={handleMoveSelectedToBag}
                  disabled={selectedIds.length === 0}
                  className={`w-full py-2.5 px-4 rounded-xl font-heading text-xs font-bold flex items-center justify-center gap-2 border-2 transition-all ${
                    selectedIds.length > 0
                      ? "bg-[#5E0A0A] hover:bg-[#450707] text-[#FFF9C7] border-[#5E0A0A] shadow-[2px_2px_0_#375AA4] cursor-pointer"
                      : "bg-[#5E0A0A]/20 text-[#5E0A0A]/40 border-[#5E0A0A]/20 cursor-not-allowed"
                  }`}
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>
                    {selectedIds.length === 0
                      ? "Select Items to Move"
                      : selectedIds.length === favoriteProducts.length
                      ? `Move All to Bag (${selectedIds.length})`
                      : `Move to Bag (${selectedIds.length})`}
                  </span>
                </motion.button>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
