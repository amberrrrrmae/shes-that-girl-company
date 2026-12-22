const fs = require('fs');
const path = require('path');

const publicDir = 'C:/Users/Angelie/.gemini/antigravity/scratch/allure-beauty-edit/public';
const srcDir = 'C:/Users/Angelie/.gemini/antigravity/scratch/allure-beauty-edit/src';

const products = JSON.parse(fs.readFileSync(path.join(publicDir, 'products-data.json'), 'utf8'));
const categories = JSON.parse(fs.readFileSync(path.join(publicDir, 'categories-data.json'), 'utf8'));
const coupons = JSON.parse(fs.readFileSync(path.join(publicDir, 'coupons-data.json'), 'utf8'));
const shipping = JSON.parse(fs.readFileSync(path.join(publicDir, 'shipping-zones-data.json'), 'utf8'));

fs.mkdirSync(path.join(srcDir, 'data'), { recursive: true });

const tsContent = `import { Product, Category, Coupon, ShippingZone } from '../types';

export const MEDIA_BASE = 'https://media.base44.com/images/public/6b0aaa448c92be28c8d1eca6/';

export const BRAND_ASSETS = {
  monogram: '/allure-mark.png',
  wordmark: '/allure-wordmark.png',
};

export const HERO_MEDIA = {
  heroSkincare: \`\${MEDIA_BASE}93d435e59d82784983376e615cabb614_generated_7c52d983.png\`,
  heroMakeup: \`\${MEDIA_BASE}8f9e3257022fe3e89618d6ffd753d9c6_generated_751b3595.png\`,
  heroRituals: \`\${MEDIA_BASE}59ce93ac2b12dca56957cae9e5a64a4c_generated_3f23a436.png\`,
  brandPoise: \`\${MEDIA_BASE}c98519bc4ca5c0b7ee8faaba75e44791_generated_d3f61df4.png\`,
  brandAllure: \`\${MEDIA_BASE}fc6ec93d872f133ff70ea296fcd8d17d_generated_63959453.png\`,
  brandFitte: \`\${MEDIA_BASE}92eff30ee745b95d62b34f1016a633dc_generated_d50f9a24.png\`,
  promoGlow: \`\${MEDIA_BASE}fef5d0609a12e46f124b3bd7259c46b8_generated_f80703bd.png\`,
  promoGifting: \`\${MEDIA_BASE}a3c73a7f405dfe4c4545f20dbdda77be_generated_062883a0.png\`,
  skincare: \`\${MEDIA_BASE}a65803fac522415515dcb52b6e60a344_generated_dfc2b658.png\`,
  makeup: \`\${MEDIA_BASE}cef8a2e5e28a92f9ff2724238a1b53d3_generated_301cc3d1.png\`,
  hair: \`\${MEDIA_BASE}5080641da7d6379b0ca5ea29fd904f46_generated_4618d62c.png\`,
  body: \`\${MEDIA_BASE}0dc3cec8c21630dcdd62c0fd9e0e1353_generated_968f7b05.png\`,
  fragrance: \`\${MEDIA_BASE}58439d40449837c3eb08561c6cf4a9a1_generated_57e37418.png\`,
  tools: \`\${MEDIA_BASE}8105584c3655492d9b59b18497988a21_generated_aa1bfc0a.png\`,
  gift: \`\${MEDIA_BASE}4d100128338720814ca947e9b0669372_generated_078a9b44.png\`
};

export const HERO_SLIDES = [
  {
    eyebrow: 'The Glow Edit',
    headlineLine1: 'Radiance,',
    headlineLine2: 'bottled.',
    copy: 'Vitamin C serums, barrier creams and daily SPF — a lit-from-within routine, curated for Philippine skin.',
    ctaText: 'Shop skincare',
    ctaLink: '/shop?category=Skincare',
    gradient: 'from-[#FFF7FB] via-[#FDEDF4] to-[#F8D9E7]',
    image: HERO_MEDIA.heroSkincare,
    imageAlt: 'Clear glass serum bottle on ivory silk with floating peony petals'
  },
  {
    eyebrow: 'The Art of Pigment',
    headlineLine1: 'Colour that',
    headlineLine2: 'feels like silk.',
    copy: 'Blush-pink tints, soft-focus powders and a lit-from-within flush. Buildable, weightless, yours.',
    ctaText: 'Shop makeup',
    ctaLink: '/shop?category=Makeup',
    gradient: 'from-[#FFF7FB] via-[#FCE7F0] to-[#F3CEDF]',
    image: HERO_MEDIA.heroMakeup,
    imageAlt: 'Silk-finish blush powders and lip tints in delicate plum glass'
  },
  {
    eyebrow: 'Self-Care Rituals',
    headlineLine1: 'Slow down.',
    headlineLine2: 'Glow up.',
    copy: 'Rose quartz rollers, gold-tipped brushes and body butters for the quiet minutes that are yours.',
    ctaText: 'Shop rituals',
    ctaLink: '/shop?category=Tools+%26+Accessories',
    gradient: 'from-[#FFF7FB] via-[#FBF1EA] to-[#E7EEDF]',
    image: HERO_MEDIA.heroRituals,
    imageAlt: 'Rose quartz face roller and gold-embossed beauty accessories on cream marble'
  }
];

export const CATEGORIES: Category[] = ${JSON.stringify(categories, null, 2)};

export const NAV_ITEMS = [
  { label: 'Shop All', to: '/shop' },
  {
    label: 'Skincare',
    to: '/shop?category=Skincare',
    category: 'Skincare',
    subs: ['Cleansers & Toners', 'Serums & Treatments', 'Moisturizers & Eye Creams', 'Sunscreens', 'Exfoliants & Masks'],
    featured: {
      image: HERO_MEDIA.heroSkincare,
      title: 'The Glow Ritual',
      copy: 'Serums and sunscreens for a lit-from-within finish.'
    }
  },
  {
    label: 'Makeup',
    to: '/shop?category=Makeup',
    category: 'Makeup',
    subs: ['Face', 'Eyes', 'Lips'],
    featured: {
      image: HERO_MEDIA.heroMakeup,
      title: 'The Art of Pigment',
      copy: 'Blush-pink tints and soft-focus powders.'
    }
  },
  {
    label: 'Hair Care',
    to: '/shop?category=Hair+Care',
    category: 'Hair Care',
    subs: ['Cleansing & Conditioning', 'Styling & Color'],
    featured: {
      image: HERO_MEDIA.hair,
      title: 'Silk Strands',
      copy: 'Weightless oils and reparative masks.'
    }
  },
  {
    label: 'Bath, Body & Personal Care',
    to: '/shop?category=Bath%2C+Body+%26+Personal+Care',
    category: 'Bath, Body & Personal Care',
    subs: ['Body Care', 'Nail Care', 'Fragrance'],
    featured: {
      image: HERO_MEDIA.body,
      title: 'Soft Skin',
      copy: 'Whipped butters, nail care and fragrance.'
    }
  },
  {
    label: 'Tools & Accessories',
    to: '/shop?category=Tools+%26+Accessories',
    category: 'Tools & Accessories',
    subs: ['Application & Grooming'],
    featured: {
      image: HERO_MEDIA.tools,
      title: 'Ritual Tools',
      copy: 'Brushes, sponges, rollers and grooming.'
    }
  },
  { label: 'New Arrivals', to: '/shop?sort=newest' },
  { label: 'Best Sellers', to: '/shop?sort=best' },
  { label: 'Sale', to: '/shop?sale=true', isSale: true }
];

export const MARQUEE_ITEMS = [
  'Free shipping over ₱1,500',
  'Use code WELCOME10 for 10% off',
  'Earn Allure Points on every order',
  "Authentic products, curated by She's That Girl Co."
];

export const CONCERN_TILES = [
  { name: 'Acne', copy: 'Clarifying, non-stripping care', tint: 'from-[#FBE4EE] to-[#F6C9DC]' },
  { name: 'Brightening', copy: 'Vitamin C and niacinamide', tint: 'from-[#FFF7FB] to-[#F3D9E7]' },
  { name: 'Anti-aging', copy: 'Peptides and retinal', tint: 'from-[#F4E7EE] to-[#E9C9DC]' },
  { name: 'Hydration', copy: 'Hyaluronic layers', tint: 'from-[#FDF0F6] to-[#DDE8D6]' },
  { name: 'Sensitive Skin', copy: 'Barrier-first formulas', tint: 'from-[#F7F3E9] to-[#E4EBDC]' }
];

export const WHY_ALLURE = [
  {
    title: '100% Authentic',
    copy: 'Every product is sourced directly from authorised distributors.',
    icon: 'ShieldCheck'
  },
  {
    title: 'Secure Payment',
    copy: 'COD, GCash, Maya, cards and bank transfer — all protected.',
    icon: 'Lock'
  },
  {
    title: 'Fast Shipping',
    copy: 'Same-day dispatch from Manila, 1–5 days nationwide.',
    icon: 'Truck'
  },
  {
    title: 'Customer Care',
    copy: 'Real humans on chat and email, seven days a week.',
    icon: 'HeartHandshake'
  }
];

export const TESTIMONIALS = [
  {
    name: 'Isabel R.',
    city: 'Iloilo City',
    quote: 'The Radiance Reset serum changed my skin in three weeks. Packaging arrived like a gift — plum ribbon and all.',
    rating: 5,
    product: 'Radiance Reset Vitamin C Serum'
  },
  {
    name: 'Camille T.',
    city: 'Makati',
    quote: 'I order monthly. The points add up fast and the team replies within minutes. It feels like having a personal beauty concierge.',
    rating: 5,
    product: 'Silk Veil Hydrating Moisturizer'
  },
  {
    name: 'Bea L.',
    city: 'Cebu City',
    quote: 'Finally a local shop that stocks authentic K-beauty and local formulas together. My vanity has never looked so curated.',
    rating: 5,
    product: 'Plum Velvet Lip Tint'
  },
  {
    name: 'Trisha M.',
    city: 'Davao City',
    quote: 'Ordered on a Monday, arrived Wednesday in Davao. The lip tint shade range is unmatched.',
    rating: 4,
    product: 'Luminous Glow Cheek & Lip Stain'
  }
];

export const INSTAGRAM_POSTS = [
  { id: '1', image: HERO_MEDIA.skincare, likes: '1.2k', handle: '@allure.ph' },
  { id: '2', image: HERO_MEDIA.makeup, likes: '1.5k', handle: '@allure.ph' },
  { id: '3', image: HERO_MEDIA.hair, likes: '980', handle: '@allure.ph' },
  { id: '4', image: HERO_MEDIA.body, likes: '1.8k', handle: '@allure.ph' },
  { id: '5', image: HERO_MEDIA.fragrance, likes: '2.1k', handle: '@allure.ph' },
  { id: '6', image: HERO_MEDIA.tools, likes: '1.4k', handle: '@allure.ph' }
];

export const BRAND_WORLDS = [
  {
    name: 'Poise on Paper',
    copy: 'Journaling essentials',
    image: HERO_MEDIA.brandPoise,
    status: 'Coming soon',
    isCurrent: false,
    tone: 'from-[#F4E7EE]/95 to-[#E8D3E1]/85'
  },
  {
    name: 'Allure',
    copy: 'Skincare & beauty products',
    image: HERO_MEDIA.brandAllure,
    status: 'You are here',
    isCurrent: true,
    tone: 'from-[#702044]/85 to-[#8E2A56]/70'
  },
  {
    name: 'Fitte',
    copy: 'Boutique essentials & tailored wear',
    image: HERO_MEDIA.brandFitte,
    status: 'Coming soon',
    isCurrent: false,
    tone: 'from-[#E4EBDC]/95 to-[#D6E1CB]/85'
  }
];

export const SHIPPING_ZONES: ShippingZone[] = ${JSON.stringify(shipping, null, 2)};

export const INITIAL_COUPONS: Coupon[] = ${JSON.stringify(coupons, null, 2)};

export const INITIAL_PRODUCTS: Product[] = ${JSON.stringify(products, null, 2)};
`;

fs.writeFileSync(path.join(srcDir, 'data', 'allureData.ts'), tsContent, 'utf8');
console.log('Successfully generated allureData.ts with all 51 products!');
