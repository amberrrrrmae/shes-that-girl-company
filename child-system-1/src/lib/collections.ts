import { Product } from "../types/database";

export interface AtelierCollection {
  slug: string;
  name: string;
  tagline: string;
  desc: string;
  skuPrefixes: string[];
  matchProductType?: string;
  tone: "butter" | "coral" | "sky";
  colorHex: string;
}

export const ATELIER_COLLECTIONS: AtelierCollection[] = [
  {
    slug: "four-pillar",
    name: "The Four Pillar Collection",
    tagline: "The Cult Classics",
    desc: "Glossy crocodile leather and hand-tied charms. The refillable heirloom your desk has been dreaming of.",
    skuPrefixes: ["POP-FPC"],
    tone: "butter",
    colorHex: "#5E0A0A",
  },
  {
    slug: "orchid",
    name: "The Orchid Collection",
    tagline: "Pastel Petal Folios",
    desc: "Soft, shimmering floral croc shades with natural stone drops. Pure romantic stationery energy.",
    skuPrefixes: ["POP-OC"],
    tone: "coral",
    colorHex: "#E59E9E",
  },
  {
    slug: "intentional-planner-core",
    name: "The Intentional Planner — Core Collection",
    tagline: "Undated Linen Agendas",
    desc: "Clothbound, cloud-soft, and completely undated. Plan when you want, pause when life happens.",
    skuPrefixes: ["POP-IPC"],
    matchProductType: "Planners",
    tone: "sky",
    colorHex: "#375AA4",
  },
  {
    slug: "anima",
    name: "The Anima Collection",
    tagline: "Wild & Tactile",
    desc: "Real hair-on calfskin with cozy spotted patterns. Irresistibly touchable and endlessly unique.",
    skuPrefixes: ["POP-AC"],
    tone: "butter",
    colorHex: "#A05A32",
  },
  {
    slug: "ruffle-lace",
    name: "The Ruffle Lace Collection",
    tagline: "Victorian Keepsakes",
    desc: "Delicate organza ruffle lace borders framing rich leather. For poetry, dried petals, and vintage letters.",
    skuPrefixes: ["POP-RL"],
    tone: "coral",
    colorHex: "#C0E6FF",
  },
  {
    slug: "the-scribe",
    name: "The Scribe",
    tagline: "Solid Brass Pens",
    desc: "Satisfyingly heavy brass that glides like melted butter. The pen you never let anyone borrow.",
    skuPrefixes: ["POP-SC"],
    tone: "butter",
    colorHex: "#375AA4",
  },
  {
    slug: "notebook-charms",
    name: "Notebook Charm Selection",
    tagline: "Almanac, Talisman & Signature Charms",
    desc: "Hand-cast brass, freshwater pearls, and genuine birthstones. Little treasures to clip onto your journal spine.",
    skuPrefixes: ["POP-CH-"],
    matchProductType: "Notebook Charm Selection",
    tone: "coral",
    colorHex: "#D4AF37",
  },
  {
    slug: "the-aftercare",
    name: "The Aftercare",
    tagline: "Atelier Leather Balm",
    desc: "Organic beeswax and French lavender to keep your favorite binder soft, glossy, and glowing.",
    skuPrefixes: ["POP-AF"],
    tone: "sky",
    colorHex: "#5E0A0A",
  },
];

export function getCollectionBySlug(slug: string | null | undefined): AtelierCollection | undefined {
  if (!slug) return undefined;
  const clean = slug.toLowerCase();
  return ATELIER_COLLECTIONS.find((c) => c.slug === clean);
}

export function getCollectionByName(name: string | null | undefined): AtelierCollection | undefined {
  if (!name) return undefined;
  return ATELIER_COLLECTIONS.find((c) => c.name === name);
}

export function matchesCollection(p: Product, slug: string): boolean {
  const col = getCollectionBySlug(slug);
  if (!col) return false;
  if (p.collection_name && p.collection_name === col.name) return true;
  if (col.matchProductType && !p.collection_name && p.product_type === col.matchProductType) return true;
  const sku = (p.sku || "").toUpperCase();
  return col.skuPrefixes.some((prefix) => sku.startsWith(prefix));
}
