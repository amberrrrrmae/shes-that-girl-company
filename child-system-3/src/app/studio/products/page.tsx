'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import * as Switch from '@radix-ui/react-switch';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Edit2,
  Eye,
  EyeOff,
  Plus,
  Search,
  Sparkles,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { StudioShell } from '@/components/studio/StudioShell';
import {
  deleteProduct,
  getProductBySlug,
  getProductImagesBatch,
  getProductsStrict,
  saveProduct,
  updateProductStatus,
} from '@/lib/data';
import { computeRatingSummary, getPublishedReviews, PublicReview } from '@/lib/reviews';
import { subscribeToTable } from '@/lib/supabase';
import {
  getHiddenProductIds,
  getProductCost,
  getProductSku,
  getRedeemableProductMap,
  recordAdminAuditEvent,
  setProductHiddenLocal,
  setProductRedeemableLocal,
} from '@/lib/admin-data';
import { isProductEligibleForRedemption } from '@/lib/points';
import { Product, ProductCategory, ProductColor, ProductShade, ProductStatus } from '@/lib/types';
import { formatCurrency } from '@/lib/format';
import { useToast } from '@/components/Toaster';

const BASE_CATEGORIES = ['clothing', 'bottoms', 'bags', 'footwear', 'jewelry', 'makeup'];
const MAX_PRODUCT_IMAGES = 3;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

export default function StudioProductsPage() {
  const { toast } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState<boolean>(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [loadingEdit, setLoadingEdit] = useState<boolean>(false);
  const [hiddenMap, setHiddenMap] = useState<Set<string>>(new Set());
  const [redeemableMap, setRedeemableMap] = useState<Record<string, boolean>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [priceFilter, setPriceFilter] = useState<string>('All');
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Modal state
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [sku, setSku] = useState('');
  const [category, setCategory] = useState<string>('clothing');
  const [customCategories, setCustomCategories] = useState<string[]>([]);
  const [newCategoryInput, setNewCategoryInput] = useState('');
  const [showNewCat, setShowNewCat] = useState(false);
  const [price, setPrice] = useState<number>(3480);
  const [compareAtPrice, setCompareAtPrice] = useState<string>('');
  const [stock, setStock] = useState<number>(15);
  const [reorderPoint, setReorderPoint] = useState<number>(10);
  const [badge, setBadge] = useState('');
  const [description, setDescription] = useState('');
  const [sizesText, setSizesText] = useState('XS, S, M, L, XL');
  const [colorsList, setColorsList] = useState<ProductColor[]>([
    { name: 'Terracotta', hex: '#C87D65' },
    { name: 'Alabaster', hex: '#F8F5F0' },
  ]);
  const [colorError, setColorError] = useState<string | null>(null);
  const [imagesList, setImagesList] = useState<string[]>([
    '/assets/3e16ff8dea6796e9d9ce5ba607a11905_generated_3baffef2.png',
  ]);
  const [imageError, setImageError] = useState<string | null>(null);
  const [shades, setShades] = useState<ProductShade[]>([]);
  const [newShadeName, setNewShadeName] = useState('');
  const [newShadeHex, setNewShadeHex] = useState('#C87D65');
  const [isNew, setIsNew] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [status, setStatus] = useState<ProductStatus>('active');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Reviews viewer dialog
  const [reviewsTarget, setReviewsTarget] = useState<Product | null>(null);
  const [reviewsList, setReviewsList] = useState<PublicReview[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);

  const openReviewsDialog = async (prod: Product) => {
    setReviewsTarget(prod);
    setReviewsLoading(true);
    const list = await getPublishedReviews(prod.slug);
    setReviewsList(list);
    setReviewsLoading(false);
  };

  const loadCatalog = async () => {
    setLoadingCatalog(true);
    setCatalogError(null);
    try {
      const items = await getProductsStrict({ limit: 300, includeDrafts: true });
      setProducts(items);
      setHiddenMap(new Set(getHiddenProductIds()));
      setRedeemableMap(getRedeemableProductMap());
      setLoadingCatalog(false);

      // Hydrate thumbnails progressively in small chunks so table never times out on large base64 photos
      const CHUNK = 10;
      for (let i = 0; i < items.length; i += CHUNK) {
        const ids = items.slice(i, i + CHUNK).map((p) => p.id).filter(Boolean);
        getProductImagesBatch(ids)
          .then((imgMap) => {
            if (Object.keys(imgMap).length === 0) return;
            setProducts((prev) =>
              prev.map((p) => (imgMap[p.id] ? { ...p, images: imgMap[p.id] } : p))
            );
          })
          .catch(() => {});
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to load catalog from Supabase.';
      setCatalogError(msg);
      setProducts([]);
      setLoadingCatalog(false);
    }
  };

  const toggleRedeemable = (prod: Product) => {
    const currently = isProductEligibleForRedemption(prod, redeemableMap);
    const next = !currently;
    setProductRedeemableLocal(prod.id, prod.slug, next);
    setRedeemableMap(getRedeemableProductMap());
    recordAdminAuditEvent(
      'PRODUCT_REDEEMABLE_TOGGLED',
      'jadericsaldua.fitte@stg.ph',
      `${prod.name} set to ${next ? 'Eligible' : 'Not eligible'} for 500 Atelier Points`,
      'info'
    );
    toast({
      title: next ? '500-Pt Reward Enabled' : '500-Pt Reward Disabled',
      description: `${prod.name} ${next ? 'can now be redeemed for 500 Atelier Points.' : 'removed from 500-point redemption.'}`,
    });
  };

  useEffect(() => {
    loadCatalog();
    const unsub = subscribeToTable('products', loadCatalog);
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      unsub();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const allCategories = useMemo(() => {
    const set = new Set<string>([...BASE_CATEGORIES, ...customCategories]);
    products.forEach((p) => p.category && set.add(p.category));
    return Array.from(set);
  }, [products, customCategories]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      if (priceFilter === 'under3k' && p.price >= 3000) return false;
      if (priceFilter === '3k-5k' && (p.price < 3000 || p.price > 5000)) return false;
      if (priceFilter === 'over5k' && p.price <= 5000) return false;
      if (q) {
        const hit =
          p.name.toLowerCase().includes(q) ||
          getProductSku(p).toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [products, searchQuery, categoryFilter, priceFilter]);

  const isVisibleOnStore = (p: Product) =>
    p.status === 'active' && !hiddenMap.has(p.id);

  const openCreateDialog = () => {
    setEditingProduct(null);
    setName('');
    setSlug('');
    setSku('');
    setCategory('clothing');
    setPrice(3480);
    setCompareAtPrice('');
    setStock(15);
    setReorderPoint(10);
    setBadge('New');
    setDescription('Softly structured silhouette crafted in small batches in Manila.');
    setSizesText('XS, S, M, L, XL');
    setColorsList([
      { name: 'Dusty Rose', hex: '#E6B8BE' },
      { name: 'Sage', hex: '#7F8E7B' },
    ]);
    setColorError(null);
    setImagesList(['/assets/3e16ff8dea6796e9d9ce5ba607a11905_generated_3baffef2.png']);
    setImageError(null);
    setShades([]);
    setSaveError(null);
    setIsNew(true);
    setIsFeatured(false);
    setStatus('active');
    setIsDialogOpen(true);
  };

  const openEditDialog = async (prod: Product) => {
    setEditingProduct(prod);
    setName(prod.name);
    setSlug(prod.slug);
    setSku(getProductSku(prod));
    setCategory(prod.category);
    setPrice(prod.price);
    setCompareAtPrice(prod.compare_at_price ? String(prod.compare_at_price) : '');
    setStock(prod.stock);
    setReorderPoint(prod.reorder_point ?? 10);
    setBadge(prod.badge || '');
    setDescription(prod.description);
    setSizesText(prod.sizes.join(', '));
    setColorsList(
      Array.isArray(prod.colors)
        ? prod.colors.map((c) => ({ name: c.name || '', hex: c.hex || '#C87D65' }))
        : []
    );
    setColorError(null);
    setImagesList(prod.images?.length ? prod.images.slice(0, MAX_PRODUCT_IMAGES) : []);
    setImageError(null);
    setShades(prod.shades || []);
    setSaveError(null);
    setIsNew(prod.is_new);
    setIsFeatured(prod.is_featured);
    setStatus(prod.status);
    setIsDialogOpen(true);

    // Ensure full image/detail record is loaded before saving edits
    if (!prod.images?.length) {
      setLoadingEdit(true);
      try {
        const full = await getProductBySlug(prod.slug);
        if (full) {
          setEditingProduct(full);
          if (Array.isArray(full.images) && full.images.length > 0) {
            setImagesList(full.images.slice(0, MAX_PRODUCT_IMAGES));
          }
          if (Array.isArray(full.shades)) setShades(full.shades);
          if (full.details?.length) setEditingProduct(full);
        }
      } catch {
        // keep lightweight values already in form
      } finally {
        setLoadingEdit(false);
      }
    }
  };

  const compressImageToDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error(`Could not read "${file.name}".`));
      reader.onload = () => {
        if (typeof reader.result !== 'string') {
          reject(new Error(`Could not read "${file.name}".`));
          return;
        }
        // Keep animated GIFs as-is; compress PNG/JPG/WEBP via canvas to ~40-80KB for instant saves
        if (file.type === 'image/gif') {
          resolve(reader.result);
          return;
        }
        const img = new Image();
        img.onerror = () => resolve(reader.result as string);
        img.onload = () => {
          const MAX_W = 900;
          const scale = img.width > MAX_W ? MAX_W / img.width : 1;
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(reader.result as string);
            return;
          }
          ctx.fillStyle = '#F8F5F0';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', 0.78));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, replaceIndex?: number) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    setImageError(null);
    if (!files.length) return;

    const remainingSlots =
      replaceIndex !== undefined ? 1 : MAX_PRODUCT_IMAGES - imagesList.length;
    if (remainingSlots <= 0) {
      setImageError(`Maximum ${MAX_PRODUCT_IMAGES} product photos allowed.`);
      return;
    }

    const toProcess = files.slice(0, remainingSlots);
    if (files.length > remainingSlots) {
      setImageError(`Only ${remainingSlots} photo slot${remainingSlots === 1 ? '' : 's'} remaining (max ${MAX_PRODUCT_IMAGES}).`);
    }

    toProcess.forEach((file) => {
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        setImageError(`Unsupported format "${file.name}". Use PNG, JPG, WEBP, or GIF.`);
        return;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        setImageError(`"${file.name}" exceeds 5MB limit.`);
        return;
      }
      compressImageToDataUrl(file)
        .then((dataUrl) => {
          setImagesList((prev) => {
            if (replaceIndex !== undefined) {
              const copy = [...prev];
              copy[replaceIndex] = dataUrl;
              return copy;
            }
            if (prev.length >= MAX_PRODUCT_IMAGES) return prev;
            return [...prev, dataUrl];
          });
        })
        .catch(() => setImageError(`Could not read "${file.name}".`));
    });
  };

  const moveImage = (from: number, to: number) => {
    if (to < 0 || to >= imagesList.length) return;
    setImagesList((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(from, 1);
      copy.splice(to, 0, moved);
      return copy;
    });
  };

  const setAsCover = (idx: number) => moveImage(idx, 0);

  const toggleVisibility = async (prod: Product) => {
    const currentlyLive = isVisibleOnStore(prod);
    const nextStatus: ProductStatus = currentlyLive ? 'draft' : 'active';
    try {
      await updateProductStatus(prod.id, nextStatus);
      setProductHiddenLocal(prod.id, currentlyLive);
      setHiddenMap(new Set(getHiddenProductIds()));
      setProducts((prev) =>
        prev.map((p) => (p.id === prod.id ? { ...p, status: nextStatus } : p))
      );
      recordAdminAuditEvent(
        'PRODUCT_VISIBILITY_TOGGLED',
        'jadericsaldua.fitte@stg.ph',
        `${prod.name} set to ${currentlyLive ? 'Hidden' : 'Live on Store'}`,
        'info'
      );
      toast({
        title: currentlyLive ? 'Hidden from store' : 'Live on store',
        description: `${prod.name} updated in Fitte catalog (hidden items stay editable in Admin).`,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Visibility update blocked by permissions.';
      toast({ title: 'Visibility save failed', description: msg });
    }
  };

  const handleDelete = async (prod: Product) => {
    if (!window.confirm(`Delete "${prod.name}" permanently from Fitte & Superadmin HQ?`)) return;
    try {
      await deleteProduct(prod.id);
      await loadCatalog();
      recordAdminAuditEvent('PRODUCT_DELETED', 'jadericsaldua.fitte@stg.ph', `Deleted ${prod.name} (${getProductSku(prod)})`, 'warning');
      toast({ title: 'Deleted', description: `${prod.name} removed.` });
    } catch (err: unknown) {
      toast({ title: 'Supabase error', description: err instanceof Error ? err.message : 'Delete failed' });
    }
  };

  const handleAddCustomCategory = () => {
    const clean = newCategoryInput.trim().toLowerCase();
    if (!clean) return;
    if (!allCategories.includes(clean)) {
      setCustomCategories((prev) => [...prev, clean]);
    }
    setCategory(clean);
    setNewCategoryInput('');
    setShowNewCat(false);
  };

  const moveColor = (from: number, to: number) => {
    if (to < 0 || to >= colorsList.length) return;
    setColorsList((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(from, 1);
      copy.splice(to, 0, moved);
      return copy;
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setColorError(null);
    setSaveError(null);

    // Validate Available Colors (optional; no duplicate names; valid 6-digit hex)
    const seenNames = new Set<string>();
    const normalizedColors: ProductColor[] = [];
    for (let i = 0; i < colorsList.length; i++) {
      const cName = colorsList[i].name.trim();
      const cHex = colorsList[i].hex.trim();
      if (!cName) {
        setColorError(`Color #${i + 1} needs a name (or remove the row).`);
        return;
      }
      if (!/^#[0-9A-Fa-f]{6}$/.test(cHex)) {
        setColorError(`"${cName}" needs a valid 6-digit hex code (e.g. #E6B8BE).`);
        return;
      }
      const key = cName.toLowerCase();
      if (seenNames.has(key)) {
        setColorError(`Duplicate color name "${cName}". Each color must be unique.`);
        return;
      }
      seenNames.add(key);
      normalizedColors.push({ name: cName, hex: cHex.toUpperCase() });
    }

    setSaving(true);
    const generatedSlug =
      slug.trim() || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const sizes = sizesText.split(',').map((s) => s.trim()).filter(Boolean);
    const images = imagesList.filter(Boolean).slice(0, MAX_PRODUCT_IMAGES);

    try {
      const saved = await saveProduct({
        id: editingProduct?.id,
        name,
        slug: generatedSlug,
        category: category as ProductCategory,
        sku: sku.trim() || undefined,
        price: Number(price),
        compare_at_price: compareAtPrice ? Number(compareAtPrice) : null,
        unit_cost: editingProduct ? getProductCost(editingProduct) : Math.round(Number(price) * 0.42),
        stock: Number(stock),
        reorder_point: Number(reorderPoint),
        badge: badge.trim() || null,
        description,
        details: editingProduct?.details?.length
          ? editingProduct.details
          : ['100% atelier natural materials', 'Made in small batches'],
        sizes: sizes.length ? sizes : ['One size'],
        colors: normalizedColors,
        shades: category === 'makeup' && shades.length ? shades : undefined,
        images: images.length
          ? images
          : ['/assets/3e16ff8dea6796e9d9ce5ba607a11905_generated_3baffef2.png'],
        is_new: isNew,
        is_featured: isFeatured,
        status,
      });
      // Update catalog immediately without blocking on a full reload
      setProducts((prev) => {
        const idx = prev.findIndex((p) => p.id === saved.id || p.slug === saved.slug);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = saved;
          return copy;
        }
        return [saved, ...prev];
      });
      setIsDialogOpen(false);
      recordAdminAuditEvent(
        editingProduct ? 'PRODUCT_UPDATED' : 'PRODUCT_CREATED',
        'jadericsaldua.fitte@stg.ph',
        `${editingProduct ? 'Edited' : 'Created'} ${name} (₱${price}, stock ${stock})`,
        'info'
      );
      toast({
        title: 'Saved & syncing live',
        description: `${name} saved to Fitte DB; HQ sync running in background.`,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Save failed';
      setSaveError(msg);
      toast({ title: 'Save blocked / sync error', description: msg });
    } finally {
      setSaving(false);
    }
  };

  const stockBadge = (p: Product) => {
    const reorder = p.reorder_point ?? 10;
    if (p.stock === 0) return <span className="px-2 py-0.5 text-[9px] uppercase border border-red-400/50 text-red-300 bg-red-900/20">Sold Out</span>;
    if (p.stock <= reorder) return <span className="px-2 py-0.5 text-[9px] uppercase border border-terracotta/60 text-terracotta bg-terracotta/10">Low</span>;
    return <span className="px-2 py-0.5 text-[9px] uppercase border border-sage/50 text-sage bg-sage/10">In Stock</span>;
  };

  return (
    <StudioShell>
      <div className="flex flex-col gap-6 max-w-7xl mx-auto">
        {/* Header + Animated Search & Filters */}
        <div className="flex flex-col gap-4 border-b border-alabaster/15 pb-5 animate-fade-up">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
            <div>
              <span className="text-[9px] uppercase tracking-[0.26em] text-terracotta block mb-1 font-semibold">
                CATALOG &amp; ASSORTMENT
              </span>
              <h1 className="display text-3xl md:text-4xl text-alabaster">
                Products &amp; Catalog
              </h1>
              <p className="text-[12px] text-alabaster/55 mt-1">
                {loadingCatalog
                  ? 'Loading catalog from Supabase…'
                  : catalogError
                  ? 'Catalog request failed — retry below'
                  : `${filtered.length} of ${products.length} pieces shown · live synced to Fitte & Superadmin HQ`}
              </p>
            </div>

            <button
              type="button"
              onClick={openCreateDialog}
              className="border border-terracotta bg-terracotta text-alabaster hover:bg-alabaster hover:text-espresso hover:border-alabaster px-5 h-10 text-[10px] uppercase tracking-[0.22em] font-medium flex items-center gap-2 transition-all duration-200"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add product</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-alabaster/45" />
              <input
                ref={searchInputRef}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products, SKU, description…"
                className="w-full h-10 bg-alabaster/[0.04] border border-alabaster/20 pl-9 pr-24 text-[12px] text-alabaster placeholder:text-alabaster/35 focus:outline-none focus:border-terracotta focus:bg-alabaster/[0.07] transition-all duration-200"
              />
              <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="text-[10px] uppercase tracking-wider px-2 py-0.5 border border-alabaster/20 text-alabaster/70 hover:text-terracotta"
                  >
                    Clear
                  </button>
                )}
                <kbd className="text-[10px] px-1.5 py-0.5 border border-alabaster/15 text-alabaster/45 font-mono">
                  ⌘K
                </kbd>
              </div>
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
              className="h-10 bg-alabaster/[0.04] border border-alabaster/20 px-3 text-[11px] uppercase tracking-wider text-alabaster focus:outline-none focus:border-terracotta"
            >
              <option value="All" className="bg-espresso">All Categories</option>
              {allCategories.map((c) => (
                <option key={c} value={c} className="bg-espresso capitalize">
                  {c}
                </option>
              ))}
            </select>

            <select
              value={priceFilter}
              onChange={(e) => setPriceFilter(e.target.value)}
              aria-label="Filter by price"
              className="h-10 bg-alabaster/[0.04] border border-alabaster/20 px-3 text-[11px] uppercase tracking-wider text-alabaster focus:outline-none focus:border-terracotta"
            >
              <option value="All" className="bg-espresso">All Prices</option>
              <option value="under3k" className="bg-espresso">Under ₱3,000</option>
              <option value="3k-5k" className="bg-espresso">₱3,000 – ₱5,000</option>
              <option value="over5k" className="bg-espresso">Over ₱5,000</option>
            </select>
          </div>
        </div>

        {/* Continuous Scrollable Product List (no pagination) */}
        <div className="border border-alabaster/15 bg-espresso overflow-x-auto animate-fade-up">
          <table className="w-full text-left text-[12px] border-collapse">
            <thead>
              <tr className="border-b border-alabaster/15 bg-alabaster/[0.04] text-alabaster/55 text-[10px] uppercase tracking-[0.18em]">
                <th className="p-3.5">Product &amp; SKU</th>
                <th className="p-3.5">Category</th>
                <th className="p-3.5">Price &amp; Sale</th>
                <th className="p-3.5">Stock</th>
                <th className="p-3.5">Storefront</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-alabaster/10">
              {loadingCatalog ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-alabaster/60">
                    Loading catalog…
                  </td>
                </tr>
              ) : catalogError ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center space-y-3">
                    <p className="text-red-300 text-[12.5px]">Failed to load products: {catalogError}</p>
                    <button
                      type="button"
                      onClick={loadCatalog}
                      className="border border-terracotta text-terracotta hover:bg-terracotta hover:text-alabaster px-4 h-9 text-[10px] uppercase tracking-[0.2em] transition-colors"
                    >
                      Retry
                    </button>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-alabaster/50">
                    No matching pieces in catalog.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => {
                  const live = isVisibleOnStore(p);
                  return (
                    <tr key={p.id} className="hover:bg-alabaster/[0.03] transition-colors">
                      <td className="p-3.5">
                        <div className="flex items-center gap-3">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={p.images[0] || '/assets/3e16ff8dea6796e9d9ce5ba607a11905_generated_3baffef2.png'}
                            alt={p.name}
                            className="w-10 h-13 object-cover bg-alabaster/10 border border-alabaster/15 shrink-0"
                          />
                          <div>
                            <p className="font-medium text-alabaster">{p.name}</p>
                            <p className="text-[10px] text-alabaster/45 font-mono">{getProductSku(p)}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-3.5 uppercase text-[10px] tracking-wider text-alabaster/70">
                        {p.category}
                      </td>
                      <td className="p-3.5 tabular-nums">
                        <span className="text-alabaster font-medium">{formatCurrency(p.price)}</span>
                        {p.compare_at_price && (
                          <span className="block text-[10px] text-alabaster/40 line-through">
                            {formatCurrency(p.compare_at_price)}
                          </span>
                        )}
                      </td>
                      <td className="p-3.5">
                        <div className="flex items-center gap-2">
                          <span className="tabular-nums text-alabaster font-medium">{p.stock}</span>
                          {stockBadge(p)}
                        </div>
                      </td>
                      <td className="p-3.5">
                        <div className="flex flex-col items-start gap-1.5">
                          <button
                            type="button"
                            onClick={() => toggleVisibility(p)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 border text-[10px] uppercase tracking-wider transition-colors ${
                              live
                                ? 'border-sage/50 text-sage bg-sage/10 hover:bg-sage/20'
                                : 'border-alabaster/20 text-alabaster/50 hover:text-alabaster'
                            }`}
                          >
                            {live ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                            <span>{live ? 'Live on Store' : 'Hidden'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleRedeemable(p)}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 border text-[9px] uppercase tracking-wider transition-colors ${
                              isProductEligibleForRedemption(p, redeemableMap)
                                ? 'border-terracotta/60 text-terracotta bg-terracotta/15 hover:bg-terracotta/25'
                                : 'border-alabaster/15 text-alabaster/40 hover:text-alabaster/75'
                            }`}
                          >
                            <Sparkles className="w-2.5 h-2.5" />
                            <span>{isProductEligibleForRedemption(p, redeemableMap) ? '500-Pt Eligible' : 'Not 500-Pt'}</span>
                          </button>
                        </div>
                      </td>
                      <td className="p-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openReviewsDialog(p)}
                            className="border border-alabaster/20 px-2.5 py-1 text-[10px] uppercase tracking-wider text-alabaster/75 hover:border-terracotta hover:text-terracotta inline-flex items-center gap-1 transition-colors"
                          >
                            <Star className="w-3 h-3" />
                            <span>Reviews</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditDialog(p)}
                            className="border border-alabaster/25 px-3 py-1 text-[10px] uppercase tracking-wider text-alabaster/80 hover:border-terracotta hover:text-terracotta inline-flex items-center gap-1 transition-colors"
                          >
                            <Edit2 className="w-3 h-3" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(p)}
                            aria-label={`Delete ${p.name}`}
                            className="border border-red-400/35 px-2 py-1 text-red-300 hover:bg-red-900/30 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Product Modal */}
      <Dialog.Root open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-espresso/75 backdrop-blur-sm" />
          <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-[94vw] max-w-2xl max-h-[88vh] overflow-y-auto bg-espresso border border-alabaster/20 p-6 text-alabaster focus:outline-none animate-fade-up">
            <div className="flex justify-between items-center border-b border-alabaster/15 pb-3 mb-4">
              <Dialog.Title className="display text-2xl text-alabaster">
                {editingProduct ? `Edit — ${editingProduct.name}` : 'Add New Product'}
              </Dialog.Title>
              <Dialog.Close asChild>
                <button className="p-1 text-alabaster/60 hover:text-alabaster" aria-label="Close">
                  <X className="w-4 h-4" />
                </button>
              </Dialog.Close>
            </div>

            <form onSubmit={handleSave} className="space-y-4 text-[12px]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] uppercase text-alabaster/60 block mb-1">Name *</label>
                  <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full h-9 bg-alabaster/5 border border-alabaster/20 px-3 focus:outline-none focus:border-terracotta" />
                </div>
                <div>
                  <label className="text-[10px] uppercase text-alabaster/60 block mb-1">SKU</label>
                  <input value={sku} onChange={(e) => setSku(e.target.value)} placeholder="FIT-112" className="w-full h-9 bg-alabaster/5 border border-alabaster/20 px-3 font-mono focus:outline-none focus:border-terracotta" />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[10px] uppercase text-alabaster/60">Category</label>
                  <button
                    type="button"
                    onClick={() => setShowNewCat((s) => !s)}
                    className="text-[10px] uppercase tracking-wider text-terracotta hover:underline"
                  >
                    + Add custom category
                  </button>
                </div>
                {showNewCat && (
                  <div className="flex gap-2 mb-2">
                    <input
                      value={newCategoryInput}
                      onChange={(e) => setNewCategoryInput(e.target.value)}
                      placeholder="e.g. outerwear"
                      className="flex-1 h-8 bg-alabaster/5 border border-terracotta/50 px-2.5 text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomCategory}
                      className="bg-terracotta px-3 text-[10px] uppercase tracking-wider text-alabaster"
                    >
                      Add
                    </button>
                  </div>
                )}
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full h-9 bg-alabaster/5 border border-alabaster/20 px-2.5 capitalize focus:outline-none focus:border-terracotta"
                >
                  {allCategories.map((c) => (
                    <option key={c} value={c} className="bg-espresso capitalize">
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="text-[10px] uppercase text-alabaster/60 block mb-1">Price (₱) *</label>
                  <input type="number" required value={price} onChange={(e) => setPrice(Number(e.target.value))} className="w-full h-9 bg-alabaster/5 border border-alabaster/20 px-3" />
                </div>
                <div>
                  <label className="text-[10px] uppercase text-alabaster/60 block mb-1">Sale / Compare (₱)</label>
                  <input type="number" value={compareAtPrice} onChange={(e) => setCompareAtPrice(e.target.value)} placeholder="Optional" className="w-full h-9 bg-alabaster/5 border border-alabaster/20 px-3" />
                </div>
                <div>
                  <label className="text-[10px] uppercase text-alabaster/60 block mb-1">Stock</label>
                  <input type="number" value={stock} onChange={(e) => setStock(Number(e.target.value))} className="w-full h-9 bg-alabaster/5 border border-alabaster/20 px-3" />
                </div>
                <div>
                  <label className="text-[10px] uppercase text-alabaster/60 block mb-1">Reorder Level</label>
                  <input type="number" value={reorderPoint} onChange={(e) => setReorderPoint(Number(e.target.value))} className="w-full h-9 bg-alabaster/5 border border-alabaster/20 px-3" />
                </div>
              </div>

              <div>
                <label className="text-[10px] uppercase text-alabaster/60 block mb-1">Description</label>
                <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full bg-alabaster/5 border border-alabaster/20 p-2.5 focus:outline-none focus:border-terracotta" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] uppercase text-alabaster/60 block mb-1">Sizes (comma)</label>
                  <input value={sizesText} onChange={(e) => setSizesText(e.target.value)} className="w-full h-9 bg-alabaster/5 border border-alabaster/20 px-3" />
                </div>
                <div>
                  <label className="text-[10px] uppercase text-alabaster/60 block mb-1">Badge</label>
                  <input value={badge} onChange={(e) => setBadge(e.target.value)} placeholder="New / Sale" className="w-full h-9 bg-alabaster/5 border border-alabaster/20 px-3" />
                </div>
              </div>

              {/* Available Colors Editor (directly below Sizes, above Product Photos) */}
              <div className="border border-alabaster/15 bg-alabaster/[0.03] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <label className="text-[10px] uppercase tracking-wider text-alabaster/75 block font-semibold">
                      Available Colors ({colorsList.length})
                    </label>
                    <p className="text-[10px] text-alabaster/45">
                      Optional. First color is selected by default on the product page.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setColorError(null);
                      setColorsList((prev) => [...prev, { name: '', hex: '#C87D65' }]);
                    }}
                    className="h-8 px-3 border border-terracotta/60 text-terracotta hover:bg-terracotta hover:text-alabaster text-[10px] uppercase tracking-wider inline-flex items-center gap-1 transition-colors shrink-0"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add color</span>
                  </button>
                </div>

                {colorsList.length === 0 ? (
                  <p className="text-[11px] text-alabaster/45 italic">
                    No color options — swatch row stays hidden on the storefront.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {colorsList.map((col, idx) => (
                      <div key={idx} className="flex flex-wrap sm:flex-nowrap items-center gap-2 border border-alabaster/12 bg-espresso p-2">
                        {/* Live circular swatch preview */}
                        <span
                          className="w-6 h-6 rounded-full border border-alabaster/30 shrink-0"
                          style={{ backgroundColor: /^#[0-9A-Fa-f]{6}$/.test(col.hex) ? col.hex : '#C87D65' }}
                          title={col.name || `Color ${idx + 1}`}
                        />
                        {/* Color name */}
                        <input
                          value={col.name}
                          onChange={(e) => {
                            const val = e.target.value;
                            setColorError(null);
                            setColorsList((prev) =>
                              prev.map((row, i) => (i === idx ? { ...row, name: val } : row))
                            );
                          }}
                          placeholder="e.g. Dusty Rose"
                          aria-label={`Color ${idx + 1} name`}
                          className="flex-1 min-w-[130px] h-8 bg-alabaster/5 border border-alabaster/20 px-2.5 text-[11.5px] text-alabaster focus:outline-none focus:border-terracotta"
                        />
                        {/* Native color picker */}
                        <input
                          type="color"
                          value={/^#[0-9A-Fa-f]{6}$/.test(col.hex) ? col.hex : '#C87D65'}
                          onChange={(e) => {
                            const hex = e.target.value.toUpperCase();
                            setColorError(null);
                            setColorsList((prev) =>
                              prev.map((row, i) => (i === idx ? { ...row, hex } : row))
                            );
                          }}
                          aria-label={`Pick hex for ${col.name || `color ${idx + 1}`}`}
                          className="w-8 h-8 bg-transparent border border-alabaster/20 cursor-pointer shrink-0"
                        />
                        {/* Hex code input */}
                        <input
                          value={col.hex}
                          onChange={(e) => {
                            const hex = e.target.value;
                            setColorError(null);
                            setColorsList((prev) =>
                              prev.map((row, i) => (i === idx ? { ...row, hex } : row))
                            );
                          }}
                          placeholder="#E6B8BE"
                          aria-label={`Color ${idx + 1} hex`}
                          className="w-24 h-8 bg-alabaster/5 border border-alabaster/20 px-2 text-[11px] font-mono uppercase text-alabaster focus:outline-none focus:border-terracotta shrink-0"
                        />
                        {/* Reorder + Remove */}
                        <div className="flex items-center gap-1 shrink-0 ml-auto">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveColor(idx, idx - 1)}
                            aria-label={`Move ${col.name || 'color'} up`}
                            className="p-1.5 border border-alabaster/20 text-alabaster/70 hover:border-terracotta disabled:opacity-30"
                          >
                            <ArrowLeft className="w-3 h-3 rotate-90" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === colorsList.length - 1}
                            onClick={() => moveColor(idx, idx + 1)}
                            aria-label={`Move ${col.name || 'color'} down`}
                            className="p-1.5 border border-alabaster/20 text-alabaster/70 hover:border-terracotta disabled:opacity-30"
                          >
                            <ArrowRight className="w-3 h-3 rotate-90" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setColorsList((prev) => prev.filter((_, i) => i !== idx))}
                            aria-label={`Remove ${col.name || 'color'}`}
                            className="p-1.5 border border-red-400/30 text-red-300 hover:bg-red-900/30"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {colorError && (
                  <p role="alert" className="text-[11px] text-red-300">{colorError}</p>
                )}
              </div>

              {/* Optional Makeup Shades Section */}
              {category === 'makeup' && (
                <div className="border border-terracotta/30 bg-terracotta/5 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase tracking-wider text-terracotta font-semibold">
                      Makeup Shades (separate from apparel sizes/colors)
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <input
                      value={newShadeName}
                      onChange={(e) => setNewShadeName(e.target.value)}
                      placeholder="Shade name (e.g. Fig Tint)"
                      className="flex-1 min-w-[160px] h-8 bg-alabaster/5 border border-alabaster/20 px-2.5 text-[11px]"
                    />
                    <input
                      type="color"
                      value={newShadeHex}
                      onChange={(e) => setNewShadeHex(e.target.value)}
                      aria-label="Shade swatch color"
                      className="w-9 h-8 bg-transparent border border-alabaster/20 cursor-pointer"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const clean = newShadeName.trim();
                        if (!clean) return;
                        setShades((prev) => [...prev, { name: clean, hex: newShadeHex }]);
                        setNewShadeName('');
                      }}
                      className="bg-terracotta px-3 h-8 text-[10px] uppercase tracking-wider text-alabaster"
                    >
                      Add shade
                    </button>
                  </div>
                  {shades.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {shades.map((sh, i) => (
                        <span key={`${sh.name}-${i}`} className="inline-flex items-center gap-1.5 px-2 py-1 border border-alabaster/20 bg-espresso text-[11px]">
                          <span className="w-3 h-3 rounded-full border border-alabaster/30" style={{ backgroundColor: sh.hex || '#C87D65' }} />
                          <span>{sh.name}</span>
                          <button type="button" onClick={() => setShades((prev) => prev.filter((_, idx) => idx !== i))} aria-label="Remove shade" className="text-alabaster/50 hover:text-terracotta">
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[10px] uppercase text-alabaster/60">
                    Product Photos ({imagesList.length}/{MAX_PRODUCT_IMAGES}) — Device upload only
                  </label>
                  <span className="text-[9.5px] text-alabaster/45">PNG, JPG, WEBP, GIF · max 5MB</span>
                </div>
                {imagesList.length < MAX_PRODUCT_IMAGES && (
                  <label className="w-full min-h-[44px] border border-dashed border-alabaster/30 bg-alabaster/[0.04] hover:border-terracotta px-3 py-2 flex items-center justify-center gap-2 cursor-pointer text-[11px] text-alabaster/80 transition-colors">
                    <Upload className="w-3.5 h-3.5 text-terracotta shrink-0" />
                    <span>Upload photo(s) from device</span>
                    <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple onChange={(e) => handleImageUpload(e)} className="hidden" />
                  </label>
                )}
                {imageError && (
                  <p role="alert" className="text-[11px] text-red-300 mt-1.5">{imageError}</p>
                )}
                {imagesList.length > 0 && (
                  <div className="grid grid-cols-3 gap-2.5 mt-2.5">
                    {imagesList.map((img, idx) => (
                      <div key={`${idx}-${img.slice(0, 16)}`} className={`border ${idx === 0 ? 'border-terracotta' : 'border-alabaster/20'} bg-alabaster/5 p-1.5 space-y-1.5`}>
                        <div className="relative aspect-[3/4] overflow-hidden bg-alabaster/10">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={img} alt={`Photo ${idx + 1}`} className="w-full h-full object-cover" />
                          {idx === 0 && (
                            <span className="absolute top-1 left-1 bg-terracotta text-alabaster text-[8.5px] uppercase tracking-wider px-1.5 py-0.5">
                              Cover
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => setImagesList((prev) => prev.filter((_, i) => i !== idx))}
                            aria-label={`Remove photo ${idx + 1}`}
                            className="absolute top-1 right-1 w-5 h-5 bg-espresso/90 text-alabaster hover:bg-terracotta flex items-center justify-center"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                        <div className="flex items-center justify-between gap-1 text-[9px] uppercase">
                          <div className="flex gap-1">
                            <button type="button" disabled={idx === 0} onClick={() => moveImage(idx, idx - 1)} aria-label="Move left" className="p-1 border border-alabaster/20 disabled:opacity-30">
                              <ArrowLeft className="w-2.5 h-2.5" />
                            </button>
                            <button type="button" disabled={idx === imagesList.length - 1} onClick={() => moveImage(idx, idx + 1)} aria-label="Move right" className="p-1 border border-alabaster/20 disabled:opacity-30">
                              <ArrowRight className="w-2.5 h-2.5" />
                            </button>
                          </div>
                          {idx > 0 && (
                            <button type="button" onClick={() => setAsCover(idx)} className="text-terracotta hover:underline">
                              Cover
                            </button>
                          )}
                          <label className="text-alabaster/70 hover:text-alabaster cursor-pointer">
                            Replace
                            <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={(e) => handleImageUpload(e, idx)} className="hidden" />
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {saveError && (
                <div role="alert" className="border border-red-400/50 bg-red-950/40 p-3 text-[11.5px] text-red-200">
                  <strong>Save failed:</strong> {saveError}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-6 pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <Switch.Root checked={isNew} onCheckedChange={setIsNew} className="w-9 h-5 bg-alabaster/20 data-[state=checked]:bg-terracotta rounded-full relative">
                    <Switch.Thumb className="block w-4 h-4 bg-alabaster rounded-full transition-transform translate-x-0.5 data-[state=checked]:translate-x-4" />
                  </Switch.Root>
                  <span className="text-[11px] uppercase tracking-wider">New in rail</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <Switch.Root checked={isFeatured} onCheckedChange={setIsFeatured} className="w-9 h-5 bg-alabaster/20 data-[state=checked]:bg-terracotta rounded-full relative">
                    <Switch.Thumb className="block w-4 h-4 bg-alabaster rounded-full transition-transform translate-x-0.5 data-[state=checked]:translate-x-4" />
                  </Switch.Root>
                  <span className="text-[11px] uppercase tracking-wider">Best sellers rail</span>
                </label>
              </div>

              <div className="flex justify-end gap-3 border-t border-alabaster/15 pt-4">
                <button type="button" onClick={() => setIsDialogOpen(false)} className="border border-alabaster/25 px-4 py-2 text-[10px] uppercase tracking-wider">
                  Cancel
                </button>
                <button type="submit" disabled={saving || loadingEdit} className="bg-terracotta text-alabaster px-6 py-2 text-[10px] uppercase tracking-[0.2em] font-medium hover:bg-terracotta/90 flex items-center gap-2 disabled:opacity-50">
                  <Check className="w-3.5 h-3.5" />
                  <span>{loadingEdit ? 'Loading details…' : saving ? 'Syncing…' : editingProduct ? 'Save & Sync Live' : 'Create & Sync Live'}</span>
                </button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Product Reviews Dialog (Studio View Reviews) */}
      <Dialog.Root open={Boolean(reviewsTarget)} onOpenChange={(o) => !o && setReviewsTarget(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-espresso/75 backdrop-blur-sm" />
          <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-[92vw] max-w-lg max-h-[82vh] overflow-y-auto bg-espresso border border-alabaster/20 p-6 text-alabaster focus:outline-none">
            <div className="flex justify-between items-start border-b border-alabaster/15 pb-3 mb-4">
              <div>
                <Dialog.Title className="display text-2xl text-alabaster">
                  {reviewsTarget?.name}
                </Dialog.Title>
                {(() => {
                  const s = computeRatingSummary(reviewsList);
                  return (
                    <p className="text-[11px] text-terracotta uppercase tracking-wider mt-1">
                      {s.count === 0 ? 'No ratings yet' : `${s.average?.toFixed(1)} average · ${s.count} ${s.count === 1 ? 'rating' : 'ratings'}`}
                    </p>
                  );
                })()}
              </div>
              <Dialog.Close asChild>
                <button className="p-1 text-alabaster/60 hover:text-alabaster" aria-label="Close reviews">
                  <X className="w-4 h-4" />
                </button>
              </Dialog.Close>
            </div>
            {reviewsLoading ? (
              <p className="text-[12px] text-alabaster/60">Loading published reviews…</p>
            ) : reviewsList.length === 0 ? (
              <p className="text-[12px] text-alabaster/60 italic">No ratings yet for this product.</p>
            ) : (
              <div className="divide-y divide-alabaster/10">
                {reviewsList.map((r) => (
                  <div key={r.id} className="py-3 space-y-1">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star key={i} className={`w-3.5 h-3.5 ${i < r.rating ? 'fill-terracotta text-terracotta' : 'text-alabaster/20'}`} />
                        ))}
                      </div>
                      <span className="text-[10px] text-alabaster/50 uppercase">{r.author_name}</span>
                    </div>
                    {r.body ? (
                      <p className="text-[12px] text-alabaster/80 leading-relaxed">&ldquo;{r.body}&rdquo;</p>
                    ) : (
                      <p className="text-[11px] text-alabaster/45 italic">Star rating only.</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </StudioShell>
  );
}
