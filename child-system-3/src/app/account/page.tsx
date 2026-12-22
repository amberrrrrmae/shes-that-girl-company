import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { AccountClient } from '@/components/AccountClient';

export const metadata: Metadata = {
  title: 'Your Account · fitte',
  description: 'Manage your fitte orders, saved wishlist pieces, and delivery addresses.',
};

export default function AccountPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-alabaster" />}>
      <AccountClient />
    </Suspense>
  );
}
