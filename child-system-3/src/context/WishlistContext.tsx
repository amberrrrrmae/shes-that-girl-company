'use client';

import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { supabase, subscribeToTable } from '@/lib/supabase';

interface RemoveResult {
  ok: boolean;
  error?: string;
}

interface WishlistContextType {
  savedSlugs: string[];
  count: number;
  isOpen: boolean;
  isLoading: boolean;
  error: string | null;
  openDrawer: () => void;
  closeDrawer: () => void;
  reloadWishlist: () => Promise<void>;
  toggleWishlist: (slug: string) => void;
  removeFromWishlist: (slug: string) => Promise<RemoveResult>;
  isWishlisted: (slug: string) => boolean;
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

const STORAGE_KEY = 'fitte:wishlist';

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const [savedSlugs, setSavedSlugs] = useState<string[]>([]);
  const [supaUserId, setSupaUserId] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isHydratedRef = useRef(false);

  const loadRemoteWishlist = useCallback(async (uid: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const { data, error: fetchErr } = await supabase
        .from('wishlists')
        .select('product_slug')
        .eq('user_id', uid);
      if (fetchErr) {
        setError(fetchErr.message);
      } else if (data) {
        setSavedSlugs(data.map((r: { product_slug: string }) => r.product_slug));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load saved items.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const reloadWishlist = useCallback(async () => {
    if (supaUserId) {
      await loadRemoteWishlist(supaUserId);
      return;
    }
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setSavedSlugs(parsed);
        }
      }
      setError(null);
    } catch {
      setError('Unable to read saved items.');
    }
  }, [supaUserId, loadRemoteWishlist]);

  useEffect(() => {
    let active = true;

    async function init() {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && active) {
            setSavedSlugs(parsed);
          }
        }
        const { data } = await supabase.auth.getSession();
        const uid = data.session?.user?.id || null;
        if (active && uid) {
          setSupaUserId(uid);
          await loadRemoteWishlist(uid);
        }
      } catch (e) {
        console.error('Failed to hydrate wishlist', e);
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
        loadRemoteWishlist(uid);
      }
    });

    const unsubRealtime = subscribeToTable('wishlists', () => {
      if (supaUserId) {
        loadRemoteWishlist(supaUserId);
      }
    });

    return () => {
      active = false;
      authSub.subscription.unsubscribe();
      unsubRealtime();
    };
  }, [supaUserId, loadRemoteWishlist]);

  useEffect(() => {
    if (!isHydratedRef.current) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedSlugs));
    } catch (e) {
      console.error('Failed to save wishlist', e);
    }
  }, [savedSlugs]);

  const openDrawer = useCallback(() => setIsOpen(true), []);
  const closeDrawer = useCallback(() => setIsOpen(false), []);

  const toggleWishlist = (slug: string) => {
    const exists = savedSlugs.includes(slug);
    setSavedSlugs((prev) => (exists ? prev.filter((s) => s !== slug) : [...prev, slug]));

    if (supaUserId) {
      if (exists) {
        supabase
          .from('wishlists')
          .delete()
          .eq('user_id', supaUserId)
          .eq('product_slug', slug)
          .then(() => {});
      } else {
        supabase
          .from('wishlists')
          .upsert({ user_id: supaUserId, product_slug: slug }, { onConflict: 'user_id,product_slug' })
          .then(() => {});
      }
    }
  };

  const removeFromWishlist = async (slug: string): Promise<RemoveResult> => {
    if (supaUserId) {
      try {
        const { error: delErr } = await supabase
          .from('wishlists')
          .delete()
          .eq('user_id', supaUserId)
          .eq('product_slug', slug);
        if (delErr) {
          return { ok: false, error: delErr.message };
        }
      } catch (e) {
        return {
          ok: false,
          error: e instanceof Error ? e.message : 'Unable to remove item.',
        };
      }
    }
    setSavedSlugs((prev) => prev.filter((s) => s !== slug));
    return { ok: true };
  };

  const isWishlisted = (slug: string) => savedSlugs.includes(slug);

  return (
    <WishlistContext.Provider
      value={{
        savedSlugs,
        count: savedSlugs.length,
        isOpen,
        isLoading,
        error,
        openDrawer,
        closeDrawer,
        reloadWishlist,
        toggleWishlist,
        removeFromWishlist,
        isWishlisted,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error('useWishlist must be used within a WishlistProvider');
  }
  return context;
}
