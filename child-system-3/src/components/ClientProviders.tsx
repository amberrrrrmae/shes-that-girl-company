'use client';

import React from 'react';
import { AuthProvider } from '@/context/AuthContext';
import { CartProvider } from '@/context/CartContext';
import { WishlistProvider } from '@/context/WishlistContext';
import { SearchProvider } from '@/context/SearchContext';
import { ToastProvider } from '@/components/Toaster';
import { CartDrawer } from '@/components/CartDrawer';
import { SavedItemsDrawer } from '@/components/SavedItemsDrawer';
import { QuickAddDialog } from '@/components/QuickAddDialog';
import { SearchOverlay } from '@/components/SearchOverlay';
import { SignInDialog } from '@/components/SignInDialog';
import { BrandCornerBadge } from '@/components/BrandCornerBadge';

export function ClientProviders({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <CartProvider>
        <WishlistProvider>
          <SearchProvider>
            <ToastProvider>
              {children}
              <CartDrawer />
              <SavedItemsDrawer />
              <QuickAddDialog />
              <SearchOverlay />
              <SignInDialog />
              <BrandCornerBadge />
            </ToastProvider>
          </SearchProvider>
        </WishlistProvider>
      </CartProvider>
    </AuthProvider>
  );
}
