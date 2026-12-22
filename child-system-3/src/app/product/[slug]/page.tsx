import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { ProductDetailClient } from '@/components/ProductDetailClient';
import { getProductBySlug, INITIAL_PRODUCTS } from '@/lib/data';

export const dynamic = 'force-dynamic';
export const dynamicParams = true;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product =
    (await getProductBySlug(slug)) ||
    INITIAL_PRODUCTS.find((p) => p.slug === slug);

  if (!product) {
    return {
      title: 'Piece Not Found · fitte',
      description: 'The requested piece could not be found in our collection.',
    };
  }

  const fallbackDesc = `${product.name} in ${product.colors?.[0]?.name || 'natural linen'}. Small-batch boutique fashion crafted in Manila.`;
  return {
    title: `${product.name} · fitte`,
    description: product.description || fallbackDesc,
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return (
    <Suspense fallback={<div className="min-h-screen bg-alabaster" />}>
      <ProductDetailClient slug={slug} />
    </Suspense>
  );
}
