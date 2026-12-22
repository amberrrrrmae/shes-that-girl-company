import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { ShopClient } from '@/components/ShopClient';

export const metadata: Metadata = {
  title: 'Shop All Collections · fitte',
  description: 'Explore our small-batch wardrobe — dresses, bottoms, woven bags, and jewelry designed in Manila.',
};

export default function ShopPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-alabaster" />}>
      <ShopClient />
    </Suspense>
  );
}
