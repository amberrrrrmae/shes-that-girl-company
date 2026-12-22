import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useStore } from "../../lib/store";
import {
  X,
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  Tag,
  ArrowRight,
  PackageCheck,
  Sparkles,
  Check,
} from "lucide-react";
import { DoodleBotanicalLeaf } from "../brand/Doodles";

interface MiniCartDrawerProps {
  onProceedToCheckout: () => void;
  onNavigateShop?: () => void;
  onNavigateLogin?: () => void;
}

export const MiniCartDrawer: React.FC<MiniCartDrawerProps> = ({
  onProceedToCheckout,
  onNavigateShop,
  onNavigateLogin,
}) => {
  const {
    cart,
    isCartDrawerOpen,
    setIsCartDrawerOpen,
    updateCartQuantity,
    removeFromCart,
    vouchers,
    addToast,
    currentUser,
    triggerAuthRequired,
  } = useStore();

  const [voucherInput, setVoucherInput] = useState("");
  const [_appliedVoucher, setAppliedVoucher] = useState<{
    code: string;
    discount: number;
    type: string;
  } | null>(null);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cart.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );

  const freeShippingThreshold = 800;
  const progressPercent = Math.min(100, Math.round((subtotal / freeShippingThreshold) * 100));
  const amountNeeded = Math.max(0, freeShippingThreshold - subtotal);

  const handleApplyVoucher = (e: React.FormEvent) => {
    e.preventDefault();
    const code = voucherInput.trim().toUpperCase();
    const found = vouchers.find((v) => v.code === code);
    if (found) {
      setAppliedVoucher({
        code: found.code,
        discount: found.discount_value,
        type: found.type,
      });
      addToast({
        type: "success",
        title: "Voucher Applied",
        message: `Voucher ${found.code} applied!`,
      });
    } else if (code === "NEWBLOOM15") {
      setAppliedVoucher({ code, discount: 15, type: "percentage" });
      addToast({
        type: "success",
        title: "Voucher Applied",
        message: "Voucher NEWBLOOM15 applied (15% off)!",
      });
    } else if (code === "NEWFREESHIP") {
      setAppliedVoucher({ code, discount: 120, type: "free_shipping" });
      addToast({
        type: "success",
        title: "Voucher Applied",
        message: "Voucher NEWFREESHIP applied (Free Shipping)!",
      });
    } else if (code === "WRITE10") {
      setAppliedVoucher({ code, discount: 10, type: "percentage" });
      addToast({
        type: "success",
        title: "Voucher Applied",
        message: "Voucher WRITE10 applied (10% off)!",
      });
    } else {
      addToast({
        type: "danger",
        title: "Invalid Code",
        message: "Invalid or expired voucher code",
      });
    }
  };

  const handleCheckoutClick = () => {
    setIsCartDrawerOpen(false);
    if (currentUser) {
      onProceedToCheckout();
    } else {
      if (onNavigateLogin) {
        onNavigateLogin();
      } else {
        onProceedToCheckout();
      }
    }
  };

  return (
    <AnimatePresence>
      {isCartDrawerOpen && (
        <div
          className="fixed inset-0 z-50 overflow-hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Shopping Bag"
        >
          {/* Atmospheric Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={() => setIsCartDrawerOpen(false)}
            className="fixed inset-0 bg-[#450707]/45 backdrop-blur-[2px]"
          />

          {/* Minimalist Aesthetic Drawer Panel */}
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

            {/* Header: Clean, minimalist, un-cramped single line */}
            <div className="flex items-center justify-between border-b-2 border-[#5E0A0A]/15 bg-[#FFF9C7] px-4 py-2.5 shrink-0">
              <div className="flex items-center gap-2">
                <h2 className="font-heading text-base sm:text-lg font-bold text-[#5E0A0A] tracking-tight leading-none">
                  your bag
                </h2>
                {cartCount > 0 && (
                  <span className="font-mono text-xs font-bold text-[#5E0A0A]/70">
                    ({cartCount})
                  </span>
                )}
              </div>

              <button
                onClick={() => setIsCartDrawerOpen(false)}
                aria-label="Close bag"
                className="grid h-7 w-7 place-items-center text-[#5E0A0A]/60 hover:text-[#5E0A0A] transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body: Top-aligned smooth scrollable list with zero top-clipping */}
            <div className="flex-1 overflow-y-auto min-h-0 px-4 py-3 [scrollbar-width:thin] [scrollbar-color:#5E0A0A40_transparent]">
              {cart.length === 0 ? (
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

                    <div className="absolute -bottom-1 -right-1 grid h-6 w-6 place-items-center rounded-full bg-[#FEF5EE] border border-[#5E0A0A] text-[#375AA4]">
                      <DoodleBotanicalLeaf className="w-3.5 h-3.5" />
                    </div>
                  </div>

                  <p className="font-heading text-base font-bold text-[#5E0A0A] mb-1">
                    Your bag is waiting
                  </p>
                  <p className="font-body text-xs text-[#5E0A0A]/70 max-w-[24ch] leading-relaxed mb-4">
                    Pick a handcrafted journal or bespoke charm and it will tuck right in.
                  </p>

                  <motion.button
                    whileHover={{ scale: 1.03, y: -1 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => {
                      setIsCartDrawerOpen(false);
                      onNavigateShop?.();
                    }}
                    className="bg-[#375AA4] hover:bg-[#2A4580] text-[#FFF9C7] py-2 px-5 rounded-xl font-heading text-xs font-bold flex items-center justify-center gap-1.5 border border-[#375AA4] shadow-[2px_2px_0_#5E0A0A] transition-all cursor-pointer"
                  >
                    <span>Explore Atelier Shop</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </motion.button>
                </div>
              ) : (
                /* Cart Items List: Clean, accessible, smoothly scrollable up and down */
                <ul className="space-y-2.5 py-1">
                  <AnimatePresence mode="popLayout">
                    {cart.map((item) => {
                      const variantImg = item.product.variants?.find(
                        (v) => v.color_name === item.selected_color
                      )?.image_url;
                      const img =
                        variantImg ||
                        item.product.image_primary ||
                        item.product.image_secondary ||
                        "/brand/journal-rose.png";
                      const itemTotal = item.product.price * item.quantity;
                      const specParts = [
                        item.selected_color,
                        item.selected_charm && item.selected_charm !== item.selected_color ? item.selected_charm : null,
                      ].filter(Boolean);
                      const specLabel =
                        specParts.length > 0
                          ? specParts.join(" · ")
                          : item.product.collection_name || item.product.product_type || "Atelier Edition";

                      return (
                        <motion.li
                          key={item.cart_item_id}
                          layout
                          initial={{ opacity: 0, y: 12, scale: 0.98 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.18 } }}
                          className="flex items-center gap-3 rounded-xl border-2 border-[#5E0A0A]/20 bg-[#FFF9C7]/50 p-2.5 shadow-xs hover:bg-[#FFF9C7]/75 transition-colors"
                        >
                          {/* Thumbnail */}
                          <div className="h-16 w-14 shrink-0 rounded-xl border border-[#5E0A0A]/20 bg-[#FEF5EE] p-1.5 flex items-center justify-center overflow-hidden shadow-xs">
                            <img
                              src={img}
                              alt={item.product.name}
                              className="h-full w-full object-contain"
                            />
                          </div>

                          {/* Info */}
                          <div className="min-w-0 flex-1">
                            <p className="font-mono text-[9px] uppercase tracking-wider text-[#375AA4] font-bold leading-none mb-1 line-clamp-1">
                              {specLabel}
                            </p>
                            <h3 className="font-heading text-xs sm:text-sm font-bold text-[#5E0A0A] line-clamp-2 leading-tight">
                              {item.product.name}
                            </h3>
                            <p className="font-heading text-xs font-bold text-[#5E0A0A] mt-1">
                              ₱{itemTotal.toLocaleString("en-PH")}
                            </p>
                          </div>

                          {/* Quantity Stepper & Delete */}
                          <div className="flex flex-col items-end gap-1.5 shrink-0">
                            <button
                              onClick={() => removeFromCart(item.cart_item_id)}
                              aria-label={`Remove ${item.product.name}`}
                              className="text-[#5E0A0A]/40 hover:text-[#5E0A0A] p-0.5 transition-colors cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>

                            <div className="flex items-center rounded-lg border border-[#5E0A0A]/30 bg-[#FEF5EE]">
                              <button
                                onClick={() => updateCartQuantity(item.cart_item_id, item.quantity - 1)}
                                aria-label="Decrease"
                                className="grid h-6 w-6 place-items-center text-[#5E0A0A] hover:bg-[#FFF9C7] rounded-l-lg transition-colors cursor-pointer"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="w-5 text-center font-mono text-xs font-bold text-[#5E0A0A]">
                                {item.quantity}
                              </span>
                              <button
                                onClick={() => updateCartQuantity(item.cart_item_id, item.quantity + 1)}
                                aria-label="Increase"
                                className="grid h-6 w-6 place-items-center text-[#5E0A0A] hover:bg-[#FFF9C7] rounded-r-lg transition-colors cursor-pointer"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        </motion.li>
                      );
                    })}
                  </AnimatePresence>
                </ul>
              )}
            </div>

            {/* Footer */}
            {cart.length > 0 && (
              <div className="border-t-2 border-[#5E0A0A]/15 bg-[#FFF9C7]/50 px-4 py-3 space-y-2 shrink-0">
                {/* Subtotal Row */}
                <div className="flex items-center justify-between font-mono text-xs text-[#5E0A0A]">
                  <span className="font-bold uppercase tracking-wider">Subtotal</span>
                  <span className="font-heading text-lg font-bold text-[#5E0A0A]">
                    ₱{subtotal.toLocaleString("en-PH")}
                  </span>
                </div>

                {/* Primary Checkout Button */}
                <motion.button
                  whileHover={{ scale: 1.01, y: -1 }}
                  whileTap={{ scale: 0.99 }}
                  onClick={handleCheckoutClick}
                  className="w-full bg-[#5E0A0A] hover:bg-[#450707] text-[#FFF9C7] py-2.5 px-4 rounded-xl font-heading text-xs font-bold flex items-center justify-center gap-2 border-2 border-[#5E0A0A] shadow-[2px_2px_0_#375AA4] transition-all cursor-pointer"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>Proceed to Checkout</span>
                </motion.button>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
