'use client';

import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { Product, CartItem } from '@/lib/types';
import { supabase, subscribeToTable } from '@/lib/supabase';
import { getProducts } from '@/lib/data';

interface CartContextType {
  items: CartItem[];
  isOpen: boolean;
  quickAddProduct: Product | null;
  subtotal: number;
  itemCount: number;
  shipping: number;
  total: number;
  amountToFreeShipping: number;
  freeShippingProgress: number;
  addToCart: (product: Product, size: string, color: string, quantity?: number) => void;
  removeFromCart: (itemId: string) => void;
  updateQuantity: (itemId: string, quantity: number) => void;
  clearCart: () => void;
  openDrawer: () => void;
  closeDrawer: () => void;
  openQuickAdd: (product: Product) => void;
  closeQuickAdd: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const STORAGE_KEY = 'fitte:cart';

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [quickAddProduct, setQuickAddProduct] = useState<Product | null>(null);
  const [supaUserId, setSupaUserId] = useState<string | null>(null);
  const isHydratedRef = useRef(false);

  const loadRemoteCart = async (uid: string) => {
    try {
      const { data, error } = await supabase
        .from('cart_items')
        .select('item_key, product_slug, size, color, quantity')
        .eq('user_id', uid);
      if (!error && data && data.length > 0) {
        const prods = await getProducts({ includeDrafts: true, limit: 100 });
        const hydrated: CartItem[] = [];
        for (const row of data) {
          const prod = prods.items.find((p) => p.slug === row.product_slug);
          if (prod) {
            hydrated.push({
              id: row.item_key,
              product: prod,
              size: row.size,
              color: row.color,
              quantity: row.quantity,
            });
          }
        }
        if (hydrated.length > 0) {
          setItems(hydrated);
        }
      }
    } catch {
      // keep local state if table not yet migrated
    }
  };

  // Hydrate in useEffect only
  useEffect(() => {
    let active = true;

    async function init() {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && active) {
            setItems(parsed);
          }
        }
        const { data } = await supabase.auth.getSession();
        const uid = data.session?.user?.id || null;
        if (active && uid) {
          setSupaUserId(uid);
          await loadRemoteCart(uid);
        }
      } catch (e) {
        console.error('Failed to hydrate cart', e);
        localStorage.removeItem(STORAGE_KEY);
      } finally {
        if (active) {
          isHydratedRef.current = true;
        }
      }
    }

    init();

    const { data: authSub } = supabase.auth.onAuthStateChange((_event, session) => {
      const uid = session?.user?.id || null;
      setSupaUserId(uid);
      if (uid) {
        loadRemoteCart(uid);
      }
    });

    const unsubRealtime = subscribeToTable('cart_items', () => {
      if (supaUserId) {
        loadRemoteCart(supaUserId);
      }
    });

    return () => {
      active = false;
      authSub.subscription.unsubscribe();
      unsubRealtime();
    };
  }, [supaUserId]);

  // Never write before hydration completes
  useEffect(() => {
    if (!isHydratedRef.current) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (e) {
      console.error('Failed to save cart', e);
    }
  }, [items]);

  const addToCart = (product: Product, size: string, color: string, quantity: number = 1) => {
    const id = `${product.slug}-${size}-${color}`;
    let finalQty = Math.min(9, Math.max(1, quantity));
    setItems((prev) => {
      const existingIdx = prev.findIndex((i) => i.id === id);
      if (existingIdx >= 0) {
        const next = [...prev];
        finalQty = Math.min(9, next[existingIdx].quantity + quantity);
        next[existingIdx] = { ...next[existingIdx], quantity: finalQty };
        return next;
      }
      return [...prev, { id, product, size, color, quantity: finalQty }];
    });

    if (supaUserId) {
      supabase
        .from('cart_items')
        .upsert(
          {
            user_id: supaUserId,
            item_key: id,
            product_slug: product.slug,
            size,
            color,
            quantity: finalQty,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id,item_key' }
        )
        .then(() => {});
    }

    // Adding opens the drawer automatically
    setIsOpen(true);
  };

  const removeFromCart = (itemId: string) => {
    setItems((prev) => prev.filter((i) => i.id !== itemId));
    if (supaUserId) {
      supabase
        .from('cart_items')
        .delete()
        .eq('user_id', supaUserId)
        .eq('item_key', itemId)
        .then(() => {});
    }
  };

  const updateQuantity = (itemId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(itemId);
      return;
    }
    const clamped = Math.min(9, Math.max(1, quantity));
    setItems((prev) =>
      prev.map((i) => (i.id === itemId ? { ...i, quantity: clamped } : i))
    );
    if (supaUserId) {
      supabase
        .from('cart_items')
        .update({ quantity: clamped, updated_at: new Date().toISOString() })
        .eq('user_id', supaUserId)
        .eq('item_key', itemId)
        .then(() => {});
    }
  };

  const clearCart = () => {
    setItems([]);
    if (supaUserId) {
      supabase
        .from('cart_items')
        .delete()
        .eq('user_id', supaUserId)
        .then(() => {});
    }
  };

  const openDrawer = () => setIsOpen(true);
  const closeDrawer = () => setIsOpen(false);

  const openQuickAdd = (product: Product) => setQuickAddProduct(product);
  const closeQuickAdd = () => setQuickAddProduct(null);

  const subtotal = items.reduce((acc, item) => acc + item.product.price * item.quantity, 0);
  const itemCount = items.reduce((acc, item) => acc + item.quantity, 0);
  const shipping = subtotal >= 2500 || subtotal === 0 ? 0 : 150;
  const total = subtotal + shipping;
  const amountToFreeShipping = Math.max(0, 2500 - subtotal);
  const freeShippingProgress = Math.min(100, (subtotal / 2500) * 100);

  return (
    <CartContext.Provider
      value={{
        items,
        isOpen,
        quickAddProduct,
        subtotal,
        itemCount,
        shipping,
        total,
        amountToFreeShipping,
        freeShippingProgress,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        openDrawer,
        closeDrawer,
        openQuickAdd,
        closeQuickAdd
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
