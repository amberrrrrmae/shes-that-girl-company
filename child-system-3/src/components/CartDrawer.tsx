'use client';

import React from 'react';
import Link from 'next/link';
import * as Dialog from '@radix-ui/react-dialog';
import { X, ShoppingBag, Plus, Minus } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useCart } from '@/context/CartContext';
import { formatCurrency } from '@/lib/format';

export function CartDrawer() {
  const {
    items,
    isOpen,
    closeDrawer,
    subtotal,
    itemCount,
    shipping,
    total,
    amountToFreeShipping,
    freeShippingProgress,
    updateQuantity,
    removeFromCart
  } = useCart();

  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => !open && closeDrawer()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-espresso/50 backdrop-blur-sm transition-opacity" />
        <Dialog.Content className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-alabaster shadow-2xl flex flex-col focus:outline-none">
          {/* Header */}
          <div className="p-5 border-b border-espresso/15 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BrandLogo variant="submark" theme="terracotta" className="h-4 w-auto" />
              <span className="label-sm text-espresso font-medium">
                YOUR BAG ({itemCount})
              </span>
            </div>
            <Dialog.Close asChild>
              <button className="p-1 text-espresso/60 hover:text-espresso" aria-label="Close bag">
                <X className="w-5 h-5" strokeWidth={1.4} />
              </button>
            </Dialog.Close>
          </div>

          {/* Free Shipping Meter */}
          <div className="px-5 py-3.5 bg-alabaster border-b border-espresso/15">
            <div className="flex justify-between items-center text-[11px] text-muted-foreground mb-2">
              <span>
                {amountToFreeShipping > 0
                  ? `${formatCurrency(amountToFreeShipping)} away from complimentary shipping`
                  : 'Complimentary shipping unlocked'}
              </span>
              <span>{Math.round(freeShippingProgress)}%</span>
            </div>
            <div className="w-full h-0.5 bg-espresso/10 overflow-hidden">
              <div
                className="h-full bg-terracotta transition-all duration-500 ease-out"
                style={{ width: `${freeShippingProgress}%` }}
              />
            </div>
          </div>

          {/* Line Items / Empty State */}
          <div className="flex-1 overflow-y-auto p-5 divide-y divide-espresso/10">
            {items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-8">
                <BrandLogo variant="submark" theme="terracotta" className="h-12 w-auto mb-4" />
                <h3 className="display text-2xl text-espresso mb-2">Your bag is empty</h3>
                <p className="text-[13px] text-espresso/60 mb-6">
                  Pieces from The City Edit are waiting.
                </p>
                <Link
                  href="/shop?sort=new"
                  onClick={closeDrawer}
                  className="inline-flex items-center justify-center border border-espresso/40 px-6 py-2.5 text-[10px] uppercase tracking-[0.22em] text-espresso hover:border-espresso hover:bg-espresso/5 transition-colors"
                >
                  Shop new in
                </Link>
              </div>
            ) : (
              items.map((item) => (
                <div key={item.id} className="py-4 first:pt-0 last:pb-0 flex gap-4">
                  {/* 80px 3/4 image */}
                  <div className="w-20 aspect-[3/4] bg-muted shrink-0 overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.product.images[0] || '/assets/3e16ff8dea6796e9d9ce5ba607a11905_generated_3baffef2.png'}
                      alt={item.product.name}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  {/* Info */}
                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/product/${item.product.slug}`}
                          onClick={closeDrawer}
                          className="text-[14px] font-normal text-espresso hover:text-terracotta transition-colors line-clamp-1"
                        >
                          {item.product.name}
                        </Link>
                        <button
                          onClick={() => removeFromCart(item.id)}
                          className="text-espresso/40 hover:text-espresso p-0.5"
                          aria-label="Remove item"
                        >
                          <X className="w-3.5 h-3.5" strokeWidth={1.4} />
                        </button>
                      </div>

                      <p className="text-[11px] uppercase tracking-wider text-muted-foreground mt-0.5">
                        {item.size} &middot; {item.color}
                      </p>
                    </div>

                    <div className="flex items-center justify-between mt-3">
                      {/* Bordered Quantity Stepper */}
                      <div className="flex items-center border border-espresso/20">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          className="w-7 h-7 flex items-center justify-center text-espresso/70 hover:text-espresso hover:bg-espresso/5"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3 h-3" strokeWidth={1.4} />
                        </button>
                        <span className="w-8 text-center text-[12px] font-medium text-espresso">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          className="w-7 h-7 flex items-center justify-center text-espresso/70 hover:text-espresso hover:bg-espresso/5"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3 h-3" strokeWidth={1.4} />
                        </button>
                      </div>

                      {/* Line price */}
                      <span className="text-[13px] font-medium text-espresso">
                        {formatCurrency(item.product.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          {items.length > 0 && (
            <div className="p-5 border-t border-espresso/15 bg-alabaster flex flex-col gap-3">
              <div className="flex justify-between text-[13px] text-espresso/70">
                <span>Subtotal</span>
                <span className="text-espresso font-medium">{formatCurrency(subtotal)}</span>
              </div>

              <div className="flex justify-between text-[13px] text-espresso/70">
                <span>Shipping</span>
                <span>{shipping === 0 ? 'Complimentary' : formatCurrency(shipping)}</span>
              </div>

              <div className="pt-2 border-t border-espresso/10">
                <Link
                  href="/checkout"
                  onClick={closeDrawer}
                  className="w-full h-12 bg-espresso text-alabaster text-[11px] uppercase tracking-[0.24em] font-medium hover:bg-terracotta transition-colors flex items-center justify-center"
                >
                  CHECKOUT &middot; {formatCurrency(total)}
                </Link>
              </div>

              <p className="text-[10px] uppercase tracking-[0.18em] text-center text-espresso/50 mt-1">
                Secure checkout &middot; Taxes included
              </p>
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
