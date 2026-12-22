'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useToast } from '@/components/Toaster';
import { formatCurrency } from '@/lib/format';

export function QuickAddDialog() {
  const { quickAddProduct, closeQuickAdd, addToCart, openDrawer } = useCart();
  const { toast } = useToast();
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>('');

  useEffect(() => {
    if (quickAddProduct) {
      setSelectedSize(quickAddProduct.sizes[0] || 'One size');
      setSelectedColor(quickAddProduct.colors[0]?.name || 'Standard');
    }
  }, [quickAddProduct]);

  if (!quickAddProduct) return null;

  const handleAddToCart = () => {
    addToCart(quickAddProduct, selectedSize, selectedColor, 1);
    toast({
      title: 'Added to bag',
      description: `${quickAddProduct.name} (${selectedSize} · ${selectedColor}) has been added.`
    });
    closeQuickAdd();
    // Open drawer after 180ms so the two motions don't overlap
    setTimeout(() => {
      openDrawer();
    }, 180);
  };

  const imageSrc = quickAddProduct.images[0] || '/assets/3e16ff8dea6796e9d9ce5ba607a11905_generated_3baffef2.png';

  return (
    <Dialog.Root open={!!quickAddProduct} onOpenChange={(open) => !open && closeQuickAdd()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-espresso/50 backdrop-blur-sm transition-opacity" />
        <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-[92vw] max-w-md bg-alabaster border border-espresso/15 shadow-2xl p-0 overflow-hidden focus:outline-none">
          <div className="flex flex-row min-h-[300px]">
            {/* Left 110px Image */}
            <div className="w-[110px] shrink-0 bg-muted relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageSrc}
                alt={quickAddProduct.name}
                className="w-full h-full object-cover"
              />
            </div>

            {/* Right Panel */}
            <div className="p-5 flex-1 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2 mb-1">
                  <h3 className="text-[15px] font-medium leading-snug text-espresso">
                    {quickAddProduct.name}
                  </h3>
                  <Dialog.Close asChild>
                    <button className="text-espresso/40 hover:text-espresso p-0.5" aria-label="Close">
                      <X className="w-4 h-4" strokeWidth={1.4} />
                    </button>
                  </Dialog.Close>
                </div>

                <div className="flex items-center gap-2 mb-4 text-[13px]">
                  <span className="font-medium text-espresso">
                    {formatCurrency(quickAddProduct.price)}
                  </span>
                  {quickAddProduct.compare_at_price && (
                    <span className="line-through text-espresso/40 text-[11px]">
                      {formatCurrency(quickAddProduct.compare_at_price)}
                    </span>
                  )}
                </div>

                {/* Size Selector */}
                <div className="mb-4">
                  <span className="label-xs text-espresso/60 block mb-2">SIZE</span>
                  <div className="flex flex-wrap gap-1.5">
                    {quickAddProduct.sizes.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSelectedSize(s)}
                        className={`min-w-8 h-8 px-2 text-[11px] uppercase tracking-wider font-medium border transition-colors ${
                          selectedSize === s
                            ? 'bg-espresso text-alabaster border-espresso'
                            : 'bg-transparent text-espresso border-espresso/20 hover:border-espresso'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Optional Colour Selector (only when > 1) */}
                {quickAddProduct.colors && quickAddProduct.colors.length > 1 && (
                  <div className="mb-4">
                    <span className="label-xs text-espresso/60 block mb-2">
                      COLOUR &mdash; {selectedColor}
                    </span>
                    <div className="flex items-center gap-2">
                      {quickAddProduct.colors.map((c) => (
                        <button
                          key={c.name}
                          type="button"
                          onClick={() => setSelectedColor(c.name)}
                          className={`w-6 h-6 rounded-full border border-espresso/20 transition-all ${
                            selectedColor === c.name ? 'ring-2 ring-espresso ring-offset-2' : ''
                          }`}
                          style={{ backgroundColor: c.hex }}
                          title={c.name}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div>
                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="w-full h-11 bg-espresso text-alabaster text-[10px] uppercase tracking-[0.24em] font-medium hover:bg-terracotta transition-colors flex items-center justify-center mb-2"
                >
                  ADD TO BAG
                </button>

                <div className="text-center">
                  <Link
                    href={`/product/${quickAddProduct.slug}`}
                    onClick={() => closeQuickAdd()}
                    className="text-[11px] uppercase tracking-[0.18em] text-espresso/60 hover:text-terracotta underline"
                  >
                    View details
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
