'use client';

import React from 'react';
import Link from 'next/link';
import { Heart } from 'lucide-react';
import { Product } from '@/lib/types';
import { formatCurrency } from '@/lib/format';
import { useWishlist } from '@/context/WishlistContext';
import { useCart } from '@/context/CartContext';
import { useToast } from '@/components/Toaster';
import { SmartImage } from '@/components/SmartImage';

interface ProductCardProps {
  product: Product;
  priority?: boolean;
}

export function ProductCard({ product, priority = false }: ProductCardProps) {
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { openQuickAdd } = useCart();
  const { toast } = useToast();
  const saved = isWishlisted(product.slug);

  const primaryImage = product.images[0] || '/assets/3e16ff8dea6796e9d9ce5ba607a11905_generated_3baffef2.png';

  return (
    <article className="group bg-alabaster flex flex-col h-full relative overflow-hidden select-none">
      {/* Image Container (reserved 3/4 ratio for zero CLS) */}
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-espresso/[0.06]">
        <Link href={`/product/${product.slug}`} className="block relative w-full h-full">
          <SmartImage
            src={primaryImage}
            alt={product.name}
            priority={priority}
            sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
        </Link>

        {/* Top-left Badge */}
        {product.badge && (
          <div className="absolute top-2.5 left-2.5 bg-espresso text-alabaster text-[9px] uppercase tracking-[0.2em] px-2 py-1 pointer-events-none z-10 font-medium">
            {product.badge}
          </div>
        )}

        {/* Top-right Heart Button */}
        <button
          onClick={(e) => {
            e.preventDefault();
            toggleWishlist(product.slug);
            toast({
              title: saved ? 'Removed from saved' : 'Saved to wishlist',
              description: saved ? `${product.name} removed from your saved pieces.` : `${product.name} added to your saved pieces.`
            });
          }}
          className="absolute top-2.5 right-2.5 p-2 bg-alabaster/80 backdrop-blur-sm rounded-full text-espresso/70 hover:text-terracotta transition-colors z-10"
          aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
        >
          <Heart
            className={`w-4 h-4 transition-colors ${
              saved ? 'fill-terracotta text-terracotta' : 'text-espresso/70'
            }`}
            strokeWidth={1.4}
          />
        </button>

        {/* Quick Add Bottom Bar */}
        <div className="absolute bottom-0 inset-x-0 z-20 md:translate-y-full md:group-hover:translate-y-0 transition-transform duration-300 ease-out">
          <button
            onClick={() => openQuickAdd(product)}
            className="w-full h-10 bg-espresso/92 text-alabaster text-[10px] uppercase tracking-[0.22em] font-medium flex items-center justify-center hover:bg-terracotta transition-colors backdrop-blur-sm"
          >
            Quick Add
          </button>
        </div>
      </div>

      {/* Info Container */}
      <div className="px-3 pt-3 pb-4 flex flex-col flex-1 justify-between gap-2">
        <div>
          <Link
            href={`/product/${product.slug}`}
            className="text-[13px] leading-snug font-normal text-espresso hover:text-terracotta transition-colors line-clamp-1 block mb-1"
          >
            {product.name}
          </Link>

          {/* Price row */}
          <div className="flex items-center gap-2 text-[13px] text-espresso">
            <span>{formatCurrency(product.price)}</span>
            {product.compare_at_price && (
              <span className="line-through text-[11px] text-espresso/40">
                {formatCurrency(product.compare_at_price)}
              </span>
            )}
          </div>
        </div>

        {/* Color Dots */}
        {product.colors && product.colors.length > 0 && (
          <div className="flex items-center gap-1.5 pt-1">
            {product.colors.slice(0, 4).map((c, i) => (
              <span
                key={i}
                className="w-2.5 h-2.5 rounded-full border border-espresso/20 inline-block"
                style={{ backgroundColor: c.hex }}
                title={c.name}
              />
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
