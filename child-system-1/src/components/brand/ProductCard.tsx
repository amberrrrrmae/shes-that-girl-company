import React, { useState } from "react";
import { Heart, Plus, Sparkles } from "lucide-react";
import { WashiTape } from "./Doodles";

export interface ProductCardProps {
  product: any;
  className?: string;
  onQuickAdd?: (product: any) => void;
  onSelect?: (product: any) => void;
  isFavorite?: boolean;
  onToggleFavorite?: (productId: string) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  className = "",
  onQuickAdd,
  onSelect,
  isFavorite = false,
  onToggleFavorite,
}) => {
  const [hovered, setHovered] = useState(false);
  const stock = Number(product.units_on_hand ?? product.stock ?? 25);
  const price = product.sale_price || product.price;
  const img1 = product.image_primary || product.image_url || product.image;
  const img2 = product.image_secondary || product.image_url_2 || product.image2 || img1;

  const stockBadge =
    stock <= 0
      ? { text: "Sold Out", cls: "bg-[#5E0A0A] text-[#FEF5EE]" }
      : stock < 12
      ? { text: `Only ${stock} Left`, cls: "bg-[#FFF9C7] text-[#5E0A0A]" }
      : { text: "In Stock", cls: "bg-[#C0E6FF] text-[#5E0A0A]" };

  return (
    <article
      className={`group relative flex h-full flex-col overflow-hidden bg-[#FEF5EE] border-2 border-[#5E0A0A] rounded-[22px_16px_24px_18px] shadow-[4px_4px_0_#5E0A0A] hover:shadow-[7px_7px_0_#375AA4] transition-all duration-300 hover:-translate-y-2 cursor-pointer ${className}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={() => onSelect?.(product)}
    >
      {/* Cartoon Washi Tape Pin Accent */}
      <div className="absolute -top-2 left-6 z-20 pointer-events-none transition-transform group-hover:scale-105">
        <WashiTape
          tone={product.price > 1400 ? "coral" : product.price > 1000 ? "sky" : "butter"}
          rotate="-2deg"
          className="w-16 h-4"
        />
      </div>

      <div className="relative aspect-[4/5] overflow-hidden bg-[#FFF9C7]/50 border-b-2 border-[#5E0A0A]">
        <img
          src={img1}
          alt={product.name}
          className={`absolute inset-0 h-full w-full object-cover transition-all duration-500 ease-out ${
            hovered ? "scale-105 opacity-90" : "scale-100 opacity-100"
          }`}
          loading="lazy"
        />

        {/* Stock Status Badge */}
        <span
          className={`absolute left-3 top-3 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider border border-[#5E0A0A] shadow-[2px_2px_0_#5E0A0A] ${stockBadge.cls}`}
        >
          {stockBadge.text}
        </span>

        {/* Favorite Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite?.(product.product_id || product.id);
          }}
          className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-[#FEF5EE] border border-[#5E0A0A] text-[#5E0A0A] transition-transform hover:scale-110 active:scale-95 shadow-[2px_2px_0_#5E0A0A]"
          aria-label="Toggle favorite"
        >
          <Heart
            className={`h-4 w-4 ${
              isFavorite ? "fill-[#5E0A0A] text-[#5E0A0A]" : "text-[#5E0A0A]"
            }`}
          />
        </button>

        {/* Quick Add Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onQuickAdd?.(product);
          }}
          className="absolute bottom-3 right-3 grid h-10 w-10 place-items-center rounded-2xl bg-[#375AA4] hover:bg-[#2C4883] text-[#FEF5EE] border-2 border-[#5E0A0A] transition-transform hover:scale-110 active:scale-95 shadow-[3px_3px_0_#5E0A0A]"
          aria-label={`Add ${product.name} to bag`}
          title="Add to Bag"
        >
          <Plus className="h-5 w-5" />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-4 bg-[#FEF5EE]">
        {/* Category & Collection Tag */}
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#5E0A0A]/70 font-bold truncate">
            {product.collection_name || product.product_type}
          </span>
          {product.points_exclusive && (
            <span className="bg-[#FFF9C7] text-[#5E0A0A] text-[9px] font-bold px-1.5 py-0.5 rounded border border-[#5E0A0A]">
              Points Club
            </span>
          )}
        </div>

        <h3
          className="font-heading text-lg leading-snug text-[#5E0A0A] mt-0.5 group-hover:text-[#375AA4] transition-colors line-clamp-2"
        >
          {product.name}
        </h3>

        {product.page_spec && (
          <p className="text-[11px] font-sans text-[#5E0A0A]/70 mt-1 line-clamp-1">
            {product.page_spec}
          </p>
        )}

        <div className="mt-auto flex items-baseline justify-between pt-3 border-t border-[#5E0A0A]/10">
          <div className="flex items-baseline gap-2">
            <span className="font-heading text-xl text-[#5E0A0A] font-bold">
              ₱{Number(price).toLocaleString("en-PH")}
            </span>
            {product.sale_price && (
              <span className="font-mono text-xs text-[#5E0A0A]/50 line-through">
                ₱{Number(product.price).toLocaleString("en-PH")}
              </span>
            )}
          </div>
          <span className="text-[10px] font-mono text-[#375AA4] font-bold uppercase tracking-wider opacity-0 group-hover:opacity-100 transition-opacity">
            View Folio →
          </span>
        </div>
      </div>
    </article>
  );
};
