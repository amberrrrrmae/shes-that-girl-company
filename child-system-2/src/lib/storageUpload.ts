import { supabase } from './supabase';

export const PRODUCT_IMAGES_BUCKET = 'product-images';
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
]);

export function validateImageFile(file: File): string | null {
  if (!file) return 'No image file selected.';
  const mime = (file.type || '').toLowerCase();
  const nameLower = (file.name || '').toLowerCase();
  if (mime === 'image/heic' || mime === 'image/heif' || /\.hei[cf]$/.test(nameLower)) {
    return 'HEIC/HEIF photos cannot be processed directly in this browser. Please export as JPEG, PNG, WebP, or AVIF (max 5 MB).';
  }
  const effectiveMime = mime || (
    /\.jpe?g$/.test(nameLower) ? 'image/jpeg'
      : /\.png$/.test(nameLower) ? 'image/png'
      : /\.webp$/.test(nameLower) ? 'image/webp'
      : /\.gif$/.test(nameLower) ? 'image/gif'
      : /\.avif$/.test(nameLower) ? 'image/avif'
      : ''
  );
  if (!ALLOWED_IMAGE_TYPES.has(effectiveMime)) {
    return `Unsupported format (${mime || 'unknown'}). Use JPEG, PNG, WebP, GIF, or AVIF (max 5 MB).`;
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    const mb = (file.size / (1024 * 1024)).toFixed(1);
    return `Image is too large (${mb} MB). Maximum allowed size is 5 MB.`;
  }
  return null;
}

function extensionForMime(mime: string): string {
  switch (mime.toLowerCase()) {
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
    case 'image/gif':
      return 'gif';
    default:
      return 'jpg';
  }
}

async function optimizeImageBlob(file: File): Promise<{ blob: Blob; contentType: string; ext: string }> {
  const mime = (file.type || 'image/jpeg').toLowerCase();
  const mustConvertAvif = mime === 'image/avif' || /\.avif$/i.test(file.name || '');
  if (!mustConvertAvif && (mime === 'image/gif' || file.size <= 350 * 1024)) {
    return { blob: file, contentType: mime, ext: extensionForMime(mime) };
  }

  return new Promise(resolve => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const maxSide = 1200;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        if (!mustConvertAvif && scale >= 1 && file.size <= 900 * 1024) {
          URL.revokeObjectURL(objectUrl);
          resolve({ blob: file, contentType: mime, ext: extensionForMime(mime) });
          return;
        }
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          resolve({ blob: file, contentType: mime, ext: extensionForMime(mime) });
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const outMime = mime === 'image/png' ? 'image/png' : 'image/webp';
        canvas.toBlob(
          blob => {
            URL.revokeObjectURL(objectUrl);
            if (blob && blob.size > 0 && (mustConvertAvif || blob.size < file.size)) {
              resolve({ blob, contentType: outMime, ext: extensionForMime(outMime) });
            } else {
              resolve({ blob: file, contentType: mime, ext: extensionForMime(mime) });
            }
          },
          outMime,
          0.86
        );
      } catch {
        URL.revokeObjectURL(objectUrl);
        resolve({ blob: file, contentType: mime, ext: extensionForMime(mime) });
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({ blob: file, contentType: mime, ext: extensionForMime(mime) });
    };
    img.src = objectUrl;
  });
}

/**
 * Validates, optimizes, obtains a manager-verified signed upload URL from
 * `/api/sign-upload`, and uploads to Supabase Storage.
 * Uses a unique filename so caches never serve stale images and existing
 * photos are never overwritten or deleted on failure.
 */
export async function uploadProductImage(
  file: File,
  productId: string
): Promise<{ url?: string; path?: string; error?: string }> {
  const validationError = validateImageFile(file);
  if (validationError) {
    return { error: validationError };
  }

  try {
    const { blob, contentType } = await optimizeImageBlob(file);
    if (contentType === 'image/avif') {
      return {
        error: 'Could not convert this AVIF image in your browser. Please save it as JPEG, PNG, or WebP.',
      };
    }
    if (blob.size > MAX_IMAGE_SIZE_BYTES) {
      const mb = (blob.size / (1024 * 1024)).toFixed(1);
      return { error: `Converted image is too large (${mb} MB). Max allowed size is 5 MB.` };
    }

    const { data: sessionData } = await supabase.auth.getSession();
    const accessToken = sessionData?.session?.access_token;
    if (!accessToken) {
      return {
        error: 'Manager sign-in session expired. Please sign in again to upload photos.',
      };
    }

    const signRes = await fetch('/api/sign-upload', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        productId: productId || 'new',
        contentType,
        size: blob.size,
      }),
    });

    const signJson = await signRes.json().catch(() => ({}));
    if (!signRes.ok || !signJson?.path || !signJson?.token || !signJson?.publicUrl) {
      return {
        error: signJson?.error || `Could not authorize image upload (HTTP ${signRes.status}).`,
      };
    }

    const { error: uploadErr } = await supabase.storage
      .from(PRODUCT_IMAGES_BUCKET)
      .uploadToSignedUrl(signJson.path, signJson.token, blob, {
        contentType,
        cacheControl: '3600',
      });

    if (uploadErr) {
      return { error: uploadErr.message || 'Image upload failed. Please retry.' };
    }

    return { url: signJson.publicUrl, path: signJson.path };
  } catch (err: any) {
    return { error: err?.message || 'Unexpected upload error. Please retry.' };
  }
}
