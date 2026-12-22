import React, { useState, useEffect } from "react";
import { useStore } from "../../lib/store";
import { Product } from "../../types/database";
import { loadProductReviews, computeReviewSummary, ProductReview } from "../../lib/reviews";
import {
  Heart,
  ShoppingBag,
  Star,
  Share2,
  Check,
  Shield,
  Truck,
  RotateCcw,
  Sparkles,
  ArrowLeft,
  Bell,
} from "lucide-react";

interface ProductDetailPageProps {
  product: Product;
  onBack: () => void;
  onSelectProduct: (p: Product) => void;
  onProceedToCheckout: () => void;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({
  product,
  onBack,
  onSelectProduct,
  onProceedToCheckout,
}) => {
  const { addToCart, wishlist, toggleWishlist, addToast, products, triggerAuthRequired, currentCustomer, pointsSettings } = useStore();
  const pointsCap = pointsSettings.balance_cap || 500;
  const userPoints = currentCustomer?.points_balance ?? 0;

  const firstVariant = product.variants?.[0];
  const [selectedColor, setSelectedColor] = useState<string>(
    firstVariant?.color_name || (product.product_type === "Leather Journal" ? "Noir Obsidian" : "")
  );
  const [selectedCharm, setSelectedCharm] = useState<string>(
    firstVariant?.charm_name || (product.product_type === "Leather Journal" ? "Botanical Leaf Talisman" : "")
  );
  const [selectedImage, setSelectedImage] = useState<string>(
    product.image_primary || product.image_secondary || "/products/the-sovereign-noir.png"
  );
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<"details" | "materials" | "shipping" | "reviews">("details");
  const [liveReviews, setLiveReviews] = useState<ProductReview[]>([]);

  useEffect(() => {
    let active = true;
    setSelectedImage(product.image_primary || product.image_secondary || "/products/the-sovereign-noir.png");
    loadProductReviews(product.product_id).then((list) => {
      if (active) setLiveReviews(list);
    });
    return () => {
      active = false;
    };
  }, [product.product_id, product.image_primary, product.image_secondary]);

  const reviewSummary = computeReviewSummary(liveReviews, product.product_id);
  const displayRating = reviewSummary.count > 0 ? reviewSummary.average : product.rating;
  const displayReviewCount = reviewSummary.count;

  const galleryImages = [
    product.image_primary,
    product.image_secondary,
    ...(product.variants?.map((v) => v.image_url) || []),
  ].filter(Boolean) as string[];
  const uniqueGallery = Array.from(new Set(galleryImages));

  const isLowStock = product.units_on_hand > 0 && product.units_on_hand < 12;
  const isSoldOut = product.units_on_hand === 0;

  // Pairs well with other journals
  const recommendations = products.filter((p) => p.product_id !== product.product_id).slice(0, 3);

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: product.name,
        text: `Look at this handcrafted journal: ${product.name} on Poise on Paper`,
        url: window.location.href,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      addToast({
        type: "info",
        title: "Link Copied",
        message: "Journal link copied to clipboard.",
      });
    }
  };

  return (
    <div className="bg-[#FEF5EE] min-h-screen text-[#5E0A0A] font-lilex py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Back navigation */}
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-bold text-[#375AA4] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Catalog</span>
        </button>

        {/* Main Product Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Left Gallery */}
          <div className="lg:col-span-6 space-y-4">
            <div className="bg-[#FFF9C7] border-3 border-[#5E0A0A] rounded-3xl p-8 shadow-[8px_8px_0_#5E0A0A] relative flex items-center justify-center min-h-[460px]">
              <div className="washi-tape top-3 left-6" />
              <img
                src={selectedImage}
                alt={product.name}
                className="max-h-96 object-contain filter drop-shadow-xl transition-all"
              />
              <button
                onClick={() => toggleWishlist(product.product_id)}
                className="absolute top-4 right-4 p-3 bg-[#FEF5EE] rounded-full border-2 border-[#5E0A0A] shadow-[2px_2px_0_#5E0A0A] hover:bg-[#FFF9C7]"
              >
                <Heart
                  className={`w-5 h-5 ${
                    wishlist.includes(product.product_id)
                      ? "fill-[#5E0A0A] text-[#5E0A0A]"
                      : "text-[#5E0A0A]"
                  }`}
                />
              </button>
            </div>

            {/* Thumbnail preview angle strip */}
            {uniqueGallery.length > 1 && (
              <div className="flex flex-wrap gap-3">
                {uniqueGallery.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedImage(img)}
                    className={`p-2 bg-[#FFF9C7] border-2 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                      selectedImage === img
                        ? "border-[#375AA4] shadow-[3px_3px_0_#375AA4]"
                        : "border-[#5E0A0A]/40 opacity-70 hover:opacity-100"
                    }`}
                  >
                    <img src={img} alt={`${product.name} view ${idx + 1}`} className="w-12 h-14 object-contain" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Product Buy Box */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="bg-[#C0E6FF] text-[#5E0A0A] text-xs font-bold px-3 py-1 rounded-full border border-[#5E0A0A]">
                  {product.product_type}
                </span>
                <span className="text-xs text-[#5E0A0A]/70 font-mono">SKU: {product.sku}</span>
              </div>
              <h1 className="font-heading-2 text-3xl sm:text-4xl font-bold text-[#5E0A0A] leading-tight">
                {product.name}
              </h1>

              {/* Rating & Stock */}
              <div className="flex items-center gap-4 mt-3">
                <div className="flex items-center gap-1 text-sm font-bold">
                  <Star className="w-4 h-4 fill-[#5E0A0A] text-[#5E0A0A]" />
                  <span>{displayReviewCount > 0 ? displayRating.toFixed(1) : "New"}</span>
                  <span className="text-[#5E0A0A]/70">
                    ({displayReviewCount} {displayReviewCount === 1 ? "rating" : "ratings"})
                  </span>
                </div>
                <div>
                  {isSoldOut ? (
                    <span className="bg-[#5E0A0A] text-[#FEF5EE] text-xs font-bold px-2.5 py-1 rounded">
                      Sold Out
                    </span>
                  ) : isLowStock ? (
                    <span className="bg-[#FFF9C7] text-[#5E0A0A] text-xs font-bold px-2.5 py-1 rounded border border-[#5E0A0A]">
                      Only {product.units_on_hand} left in stock
                    </span>
                  ) : (
                    <span className="bg-[#C0E6FF] text-[#5E0A0A] text-xs font-bold px-2.5 py-1 rounded border border-[#5E0A0A]">
                      In Stock (≥12 units)
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Price Box */}
            <div className="bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-2xl p-4 shadow-[4px_4px_0_#5E0A0A] flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-[#5E0A0A]/70 uppercase block">Price</span>
                {product.points_exclusive ? (
                  <div className="space-y-2">
                    <div className="font-yuji text-3xl font-bold text-[#375AA4] flex items-center gap-2">
                      <Sparkles className="w-6 h-6" />
                      <span>500 points</span>
                    </div>
                    <div className="text-xs font-bold text-[#5E0A0A]/80">
                      Your balance: {userPoints} / {pointsCap} points
                      {userPoints >= pointsCap ? " (Cap reached — ready to redeem!)" : ` (${Math.max(0, 500 - userPoints)} more needed)`}
                    </div>
                    <button
                      type="button"
                      disabled={isSoldOut}
                      onClick={() => {
                        if (!triggerAuthRequired()) return;
                        addToCart(product, 1, selectedColor, selectedCharm, true);
                      }}
                      className="btn-stamp btn-stamp-royal text-xs py-2 px-4 cursor-pointer disabled:opacity-50"
                    >
                      <span>{userPoints >= 500 ? "Redeem 500 points" : "Use 500 points"}</span>
                    </button>
                  </div>
                ) : (
                  <div className="flex items-baseline gap-3">
                    <span className="font-yuji text-3xl font-bold text-[#5E0A0A]">
                      ₱{(product.sale_price || product.price).toLocaleString()}
                    </span>
                    {product.sale_price && (
                      <span className="text-sm text-[#5E0A0A]/50 line-through">
                        ₱{product.price.toLocaleString()}
                      </span>
                    )}
                  </div>
                )}
              </div>
              <div className="text-right text-xs text-[#5E0A0A]/80">
                <span>Earns ~{Math.floor(product.price / 399) * 10} Petal Points</span>
              </div>
            </div>

            {/* Edition / Variant Picker */}
            {product.variants && product.variants.length > 1 ? (
              <div className="space-y-3">
                <label className="text-sm font-bold text-[#5E0A0A] uppercase block">
                  Edition: <span className="text-[#375AA4]">{selectedColor}</span>
                </label>
                <div className="flex flex-wrap gap-2.5">
                  {product.variants.map((v) => (
                    <button
                      key={v.variant_id}
                      type="button"
                      onClick={() => {
                        setSelectedColor(v.color_name);
                        if (v.charm_name) setSelectedCharm(v.charm_name);
                        if (v.image_url) setSelectedImage(v.image_url);
                      }}
                      className={`px-3.5 py-2 rounded-xl border-2 border-[#5E0A0A] font-bold text-xs transition-all cursor-pointer ${
                        selectedColor === v.color_name
                          ? "bg-[#375AA4] text-[#FFF9C7] shadow-[3px_3px_0_#5E0A0A]"
                          : "bg-[#FEF5EE] text-[#5E0A0A] hover:bg-[#FFF9C7]"
                      }`}
                    >
                      {v.color_name}
                    </button>
                  ))}
                </div>
              </div>
            ) : product.product_type === "Leather Journal" ? (
              <div className="space-y-3">
                <label className="text-sm font-bold text-[#5E0A0A] uppercase block">
                  Croc Leather Shade: <span className="text-[#375AA4]">{selectedColor || "Noir Obsidian"}</span>
                </label>
                <div className="flex flex-wrap gap-2.5">
                  {[
                    firstVariant?.color_name || "Noir Obsidian",
                    "Bordeaux Merlot",
                    "Royal Cobalt",
                    "Forest Moss",
                    "Blush Rose",
                  ]
                    .filter((c, i, a) => a.indexOf(c) === i)
                    .map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setSelectedColor(color)}
                        className={`px-3.5 py-1.5 rounded-xl border-2 border-[#5E0A0A] font-bold text-xs transition-all cursor-pointer ${
                          selectedColor === color
                            ? "bg-[#375AA4] text-[#FFF9C7] shadow-[2px_2px_0_#5E0A0A]"
                            : "bg-[#FEF5EE] text-[#5E0A0A] hover:bg-[#FFF9C7]"
                        }`}
                      >
                        {color}
                      </button>
                    ))}
                </div>
              </div>
            ) : null}

            {/* Clasp Charm or Specification Details */}
            {product.product_type === "Leather Journal" ? (
              <div className="space-y-3">
                <label className="text-sm font-bold text-[#5E0A0A] uppercase block">
                  Clasp Charm: <span className="text-[#375AA4]">{selectedCharm || "Botanical Leaf Talisman"}</span>
                </label>
                <div className="flex flex-wrap gap-2.5">
                  {[
                    firstVariant?.charm_name || "Botanical Leaf Talisman",
                    "Sweet Pea Drop Charm",
                    "Carved Blossom Pendant",
                    "Moon & Star Clasp",
                  ]
                    .filter((c, i, a) => a.indexOf(c) === i)
                    .map((charm) => (
                      <button
                        key={charm}
                        type="button"
                        onClick={() => setSelectedCharm(charm)}
                        className={`px-3.5 py-1.5 rounded-xl border-2 border-[#5E0A0A] font-bold text-xs transition-all cursor-pointer ${
                          selectedCharm === charm
                            ? "bg-[#5E0A0A] text-[#FEF5EE] shadow-[2px_2px_0_#5E0A0A]"
                            : "bg-[#FEF5EE] text-[#5E0A0A] hover:bg-[#FFF9C7]"
                        }`}
                      >
                        {charm}
                      </button>
                    ))}
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-[#5E0A0A]/20 bg-[#FFF9C7]/50 p-3 text-xs font-mono text-[#5E0A0A]">
                <span className="font-bold uppercase tracking-wider text-[#375AA4]">Atelier Craft Spec: </span>
                <span>{product.page_spec || product.cover_type || "Archival Studio Edition"}</span>
              </div>
            )}

            {/* Quantity & Buy Actions */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center gap-4">
                <div className="flex items-center border-2 border-[#5E0A0A] rounded-2xl bg-[#FEF5EE] shadow-[3px_3px_0_#5E0A0A] px-3 py-2">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="text-lg font-bold px-2 hover:bg-[#FFF9C7] rounded"
                  >
                    -
                  </button>
                  <span className="w-8 text-center font-bold text-lg">{quantity}</span>
                  <button
                    onClick={() => setQuantity(quantity + 1)}
                    className="text-lg font-bold px-2 hover:bg-[#FFF9C7] rounded"
                  >
                    +
                  </button>
                </div>

                {isSoldOut ? (
                  <button
                    onClick={() => {
                      addToast({
                        type: "info",
                        title: "Back-in-Stock Alert Set",
                        message: "We will email you when this edition is restocked.",
                      });
                    }}
                    className="flex-1 btn-stamp btn-stamp-oxblood py-4 flex items-center justify-center gap-2"
                  >
                    <Bell className="w-5 h-5" />
                    <span>Notify Me When Restocked</span>
                  </button>
                ) : (
                  <>
                    <button
                      onClick={() => addToCart(product, quantity, selectedColor, selectedCharm, product.points_exclusive)}
                      className="flex-1 btn-stamp btn-stamp-royal py-4 flex items-center justify-center gap-2"
                    >
                      <ShoppingBag className="w-5 h-5 text-[#FFF9C7]" />
                      <span>Add to Bag</span>
                    </button>
                    <button
                      onClick={() => {
                        addToCart(product, quantity, selectedColor, selectedCharm, product.points_exclusive);
                        onProceedToCheckout();
                      }}
                      className="btn-stamp bg-[#FFF9C7] text-[#5E0A0A] hover:bg-[#FEF5EE] py-4 px-6 border-2 border-[#5E0A0A]"
                    >
                      Buy Now
                    </button>
                  </>
                )}

                <button
                  onClick={handleShare}
                  className="p-4 rounded-2xl border-2 border-[#5E0A0A] bg-[#FEF5EE] hover:bg-[#FFF9C7] shadow-[3px_3px_0_#5E0A0A]"
                  title="Share Journal"
                >
                  <Share2 className="w-5 h-5 text-[#5E0A0A]" />
                </button>
              </div>
            </div>

            {/* Value Props */}
            <div className="grid grid-cols-3 gap-3 pt-4 border-t border-[#5E0A0A]/20 text-xs text-[#5E0A0A]/90">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#375AA4]" />
                <span>₱120 Courier Delivery</span>
              </div>
              <div className="flex items-center gap-2">
                <RotateCcw className="w-4 h-4 text-[#375AA4]" />
                <span>7-Day Return Guarantee</span>
              </div>
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#375AA4]" />
                <span>100% Archival Proof</span>
              </div>
            </div>
          </div>
        </div>

        {/* Informational Tabs: Details, Materials, Shipping, Reviews */}
        <div className="bg-[#FEF5EE] border-3 border-[#5E0A0A] rounded-3xl p-6 sm:p-8 shadow-[6px_6px_0_#5E0A0A]">
          <div className="flex border-b-2 border-[#5E0A0A] gap-4 sm:gap-8 pb-3 overflow-x-auto">
            {(["details", "materials", "shipping", "reviews"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`font-yuji text-xl font-bold pb-2 capitalize transition-colors ${
                  activeTab === tab
                    ? "text-[#375AA4] border-b-3 border-[#375AA4]"
                    : "text-[#5E0A0A]/60 hover:text-[#5E0A0A]"
                }`}
              >
                {tab === "shipping" ? "Shipping & Returns" : tab}
              </button>
            ))}
          </div>

          <div className="pt-6 text-sm leading-relaxed text-[#5E0A0A]">
            {activeTab === "details" && (
              <div className="space-y-3">
                <p>{product.description}</p>
                <ul className="list-disc list-inside space-y-1.5 pl-2">
                  <li>Discipline: <strong>{product.product_type}</strong></li>
                  <li>Size: <strong>{product.size} (148 × 210 mm)</strong></li>
                  <li>Page Format: <strong>{product.page_spec}</strong></li>
                  <li>Binding: <strong>180° Lay-Flat Smmyth Sewn Binding</strong></li>
                </ul>
              </div>
            )}

            {activeTab === "materials" && (
              <div className="space-y-3">
                <p>
                  We craft our journals from ethically sourced calfskin embossed with a durable deep crocodile texture.
                  The interior uses 160gsm virgin bamboo fiber sheets—free from acid and optical brighteners—ensuring no feathering or ghosting even with flex fountain pens and gouache.
                </p>
                <div className="grid grid-cols-2 gap-4 mt-4 text-xs">
                  <div className="bg-[#FFF9C7] p-3 rounded-xl border border-[#5E0A0A]">
                    <strong>Hardware:</strong> Solid cast brass clasp with hand-polished charm.
                  </div>
                  <div className="bg-[#C0E6FF] p-3 rounded-xl border border-[#5E0A0A]">
                    <strong>Endpapers:</strong> 250gsm cream woodfree archival cardstock.
                  </div>
                </div>
              </div>
            )}

            {activeTab === "shipping" && (
              <div className="space-y-3">
                <p>
                  Orders dispatch from our Manila atelier within 24–48 hours via J&T Express Philippines. Standard shipping is ₱120 nationwide. Free shipping is available exclusively with a valid Free Shipping voucher (such as NEWFREESHIP).
                </p>
                <p>
                  <strong>7-Day Damage & Return Policy:</strong> If your journal arrives damaged or defective, file a return claim in your account within 7 days for an immediate replacement, store credit, or refund.
                </p>
              </div>
            )}

            {activeTab === "reviews" && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#5E0A0A]/20">
                  <span className="font-bold">
                    {displayReviewCount > 0
                      ? `${displayRating.toFixed(1)} ★ · ${displayReviewCount} Verified ${displayReviewCount === 1 ? "Rating" : "Ratings"}`
                      : "Verified Customer Ratings (0)"}
                  </span>
                  <span className="text-xs bg-[#FFF9C7] px-2.5 py-0.5 rounded-full border border-[#5E0A0A]">
                    Published reviews from verified delivered orders
                  </span>
                </div>

                {reviewSummary.published.length === 0 ? (
                  <p className="text-xs text-[#5E0A0A]/75 italic py-4">
                    No verified ratings for this item yet. Buyers can rate delivered items directly inside My Orders.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {reviewSummary.published.map((rev) => (
                      <div key={rev.review_id} className="bg-[#FFF9C7]/50 p-4 rounded-xl border border-[#5E0A0A]/40">
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="font-bold">{rev.reviewer_name} · Verified Buyer</span>
                          <span className="text-[#5E0A0A]/60">
                            {new Date(rev.updated_at).toLocaleDateString("en-PH", {
                              timeZone: "Asia/Manila",
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })}
                          </span>
                        </div>
                        <div className="flex text-[#5E0A0A] mb-1">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <Star
                              key={n}
                              className={`w-3.5 h-3.5 ${
                                n <= rev.rating ? "fill-[#5E0A0A] text-[#5E0A0A]" : "text-[#5E0A0A]/25"
                              }`}
                            />
                          ))}
                        </div>
                        {rev.comment && (
                          <p className="text-xs text-[#5E0A0A]/90 mt-1">{rev.comment}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Pairs Well With Section */}
        <div className="space-y-4">
          <h3 className="font-yuji text-2xl font-bold text-[#5E0A0A]">Pairs Well With</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {recommendations.map((rec) => (
              <div
                key={rec.product_id}
                onClick={() => onSelectProduct(rec)}
                className="bg-[#FEF5EE] border-2 border-[#5E0A0A] rounded-2xl p-4 shadow-[4px_4px_0_#5E0A0A] cursor-pointer hover:translate-x-[-2px] transition-all flex items-center gap-4"
              >
                <img
                  src={rec.image_primary}
                  alt={rec.name}
                  className="w-16 h-20 object-contain bg-[#FFF9C7] border border-[#5E0A0A]/40 rounded-xl p-1"
                />
                <div>
                  <span className="text-xs font-bold text-[#375AA4] uppercase block">
                    {rec.product_type}
                  </span>
                  <h4 className="font-yuji text-base font-bold text-[#5E0A0A] truncate">
                    {rec.name}
                  </h4>
                  <span className="font-bold text-sm text-[#5E0A0A]">₱{rec.price.toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
