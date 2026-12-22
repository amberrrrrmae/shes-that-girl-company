'use client';

import React from 'react';
import Image from 'next/image';

interface SmartImageProps {
  src: string;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
  quality?: number;
}

/**
 * Serves optimized AVIF/WebP responsive thumbnails via next/image for /assets/* & local paths,
 * while falling back cleanly to native <img> for Studio-uploaded base64 data URLs or unknown hosts.
 */
export function SmartImage({
  src,
  alt,
  className = 'object-cover',
  sizes = '(max-width: 768px) 50vw, 25vw',
  priority = false,
  quality = 75,
}: SmartImageProps) {
  const safeSrc = src || '/assets/3e16ff8dea6796e9d9ce5ba607a11905_generated_3baffef2.png';
  const isLocalStatic = safeSrc.startsWith('/assets/') || safeSrc.startsWith('/');
  const isDataUrl = safeSrc.startsWith('data:');

  if (isLocalStatic && !isDataUrl) {
    return (
      <Image
        src={safeSrc}
        alt={alt}
        fill
        sizes={sizes}
        quality={quality}
        priority={priority}
        loading={priority ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        className={className}
      />
    );
  }

  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={safeSrc}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      decoding={priority ? 'sync' : 'async'}
      fetchPriority={priority ? 'high' : 'auto'}
      className={`absolute inset-0 w-full h-full ${className}`}
    />
  );
}
