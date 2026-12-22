import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { CheckoutClient } from '@/components/CheckoutClient';

export const metadata: Metadata = {
  title: 'Checkout · fitte',
  description: 'Complete your boutique order with complimentary shipping over ₱2,500.',
};

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-alabaster" />}>
      <CheckoutClient />
    </Suspense>
  );
}
