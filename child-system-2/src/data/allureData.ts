import { Product, Category, Coupon, ShippingZone } from '../types';

export const MEDIA_BASE = 'https://media.base44.com/images/public/6b0aaa448c92be28c8d1eca6/';

export const BRAND_ASSETS = {
  monogram: '/allure-mark.png',
  wordmark: '/allure-wordmark.png',
  monogramLight: '/allure-mark-light.png',
  wordmarkLight: '/allure-wordmark-light.png',
};

export const HERO_MEDIA = {
  heroSkincare: `${MEDIA_BASE}93d435e59d82784983376e615cabb614_generated_7c52d983.png`,
  heroMakeup: `${MEDIA_BASE}8f9e3257022fe3e89618d6ffd753d9c6_generated_751b3595.png`,
  heroRituals: `${MEDIA_BASE}59ce93ac2b12dca56957cae9e5a64a4c_generated_3f23a436.png`,
  brandPoise: `${MEDIA_BASE}c98519bc4ca5c0b7ee8faaba75e44791_generated_d3f61df4.png`,
  brandAllure: `${MEDIA_BASE}fc6ec93d872f133ff70ea296fcd8d17d_generated_63959453.png`,
  brandFitte: `${MEDIA_BASE}92eff30ee745b95d62b34f1016a633dc_generated_d50f9a24.png`,
  promoGlow: `${MEDIA_BASE}fef5d0609a12e46f124b3bd7259c46b8_generated_f80703bd.png`,
  promoGifting: `${MEDIA_BASE}a3c73a7f405dfe4c4545f20dbdda77be_generated_062883a0.png`,
  skincare: `${MEDIA_BASE}a65803fac522415515dcb52b6e60a344_generated_dfc2b658.png`,
  makeup: `${MEDIA_BASE}cef8a2e5e28a92f9ff2724238a1b53d3_generated_301cc3d1.png`,
  hair: `${MEDIA_BASE}5080641da7d6379b0ca5ea29fd904f46_generated_4618d62c.png`,
  body: `${MEDIA_BASE}0dc3cec8c21630dcdd62c0fd9e0e1353_generated_968f7b05.png`,
  fragrance: `${MEDIA_BASE}58439d40449837c3eb08561c6cf4a9a1_generated_57e37418.png`,
  tools: `${MEDIA_BASE}8105584c3655492d9b59b18497988a21_generated_aa1bfc0a.png`,
  gift: `${MEDIA_BASE}4d100128338720814ca947e9b0669372_generated_078a9b44.png`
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

export const CATEGORIES: Category[] = [
  {
    "name": "Tools & Accessories",
    "slug": "tools-accessories",
    "parent": null,
    "blurb": "Brushes, sponges and grooming",
    "image": "https://media.base44.com/images/public/6b0aaa448c92be28c8d1eca6/8105584c3655492d9b59b18497988a21_generated_aa1bfc0a.png",
    "sub_categories": [
      "Application & Grooming"
    ],
    "sort": 4,
    "id": "6b0aadad2ebf29999d8823df",
    "created_date": "2026-11-28T10:32:13.595000",
    "updated_date": "2026-11-28T10:32:13.595000",
    "created_by_id": "6b0aaa468c92be28c8d1eca7",
    "is_sample": false
  },
  {
    "name": "Bath, Body & Personal Care",
    "slug": "bath-body-personal-care",
    "parent": null,
    "blurb": "Body, nails and fragrance",
    "image": "https://media.base44.com/images/public/6b0aaa448c92be28c8d1eca6/0dc3cec8c21630dcdd62c0fd9e0e1353_generated_968f7b05.png",
    "sub_categories": [
      "Body Care",
      "Nail Care",
      "Fragrance"
    ],
    "sort": 3,
    "id": "6b0aadad2ebf29999d8823de",
    "created_date": "2026-11-28T10:32:13.595000",
    "updated_date": "2026-11-28T10:32:13.595000",
    "created_by_id": "6b0aaa468c92be28c8d1eca7",
    "is_sample": false
  },
  {
    "name": "Hair Care",
    "slug": "hair-care",
    "parent": null,
    "blurb": "Cleansing and styling",
    "image": "https://media.base44.com/images/public/6b0aaa448c92be28c8d1eca6/5080641da7d6379b0ca5ea29fd904f46_generated_4618d62c.png",
    "sub_categories": [
      "Cleansing & Conditioning",
      "Styling & Color"
    ],
    "sort": 2,
    "id": "6b0aadad2ebf29999d8823dd",
    "created_date": "2026-11-28T10:32:13.595000",
    "updated_date": "2026-11-28T10:32:13.595000",
    "created_by_id": "6b0aaa468c92be28c8d1eca7",
    "is_sample": false
  },
  {
    "name": "Makeup",
    "slug": "makeup",
    "parent": null,
    "blurb": "Face, eyes and lips",
    "image": "https://media.base44.com/images/public/6b0aaa448c92be28c8d1eca6/cef8a2e5e28a92f9ff2724238a1b53d3_generated_301cc3d1.png",
    "sub_categories": [
      "Face",
      "Eyes",
      "Lips"
    ],
    "sort": 1,
    "id": "6b0aadad2ebf29999d8823dc",
    "created_date": "2026-11-28T10:32:13.595000",
    "updated_date": "2026-11-28T10:32:13.595000",
    "created_by_id": "6b0aaa468c92be28c8d1eca7",
    "is_sample": false
  },
  {
    "name": "Skincare",
    "slug": "skincare",
    "parent": null,
    "blurb": "Cleanse, treat, protect",
    "image": "https://media.base44.com/images/public/6b0aaa448c92be28c8d1eca6/a65803fac522415515dcb52b6e60a344_generated_dfc2b658.png",
    "sub_categories": [
      "Cleansers & Toners",
      "Serums & Treatments",
      "Moisturizers & Eye Creams",
      "Sunscreens",
      "Exfoliants & Masks"
    ],
    "sort": 0,
    "id": "6b0aadad2ebf29999d8823db",
    "created_date": "2026-11-28T10:32:13.595000",
    "updated_date": "2026-11-28T10:32:13.595000",
    "created_by_id": "6b0aaa468c92be28c8d1eca7",
    "is_sample": false
  }
];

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
  { label: 'New Arrivals', to: '/shop?collection=new-arrivals' },
  { label: 'Best Sellers', to: '/shop?collection=best-sellers' },
  { label: 'Sale', to: '/shop?collection=sale', isSale: true }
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

export const SHIPPING_ZONES: ShippingZone[] = [
  {
    "name": "Davao Region",
    "region": "Davao Region",
    "cities": [
      "Davao City",
      "Tagum",
      "Mati"
    ],
    "standard_fee": 150,
    "express_fee": 260,
    "days": "3-5 days",
    "is_active": true,
    "id": "6b0aab3fb7658137c06c2427",
    "created_date": "2026-11-28T10:21:51.137000",
    "updated_date": "2026-11-28T10:21:51.137000",
    "created_by_id": "6b0aaa468c92be28c8d1eca7",
    "is_sample": false
  },
  {
    "name": "Calabarzon",
    "region": "Calabarzon",
    "cities": [
      "Antipolo",
      "Dasmariñas",
      "Lucena",
      "Calamba"
    ],
    "standard_fee": 110,
    "express_fee": 200,
    "days": "2-3 days",
    "is_active": true,
    "id": "6b0aab3fb7658137c06c2426",
    "created_date": "2026-11-28T10:21:51.137000",
    "updated_date": "2026-11-28T10:21:51.137000",
    "created_by_id": "6b0aaa468c92be28c8d1eca7",
    "is_sample": false
  },
  {
    "name": "Central Visayas",
    "region": "Central Visayas",
    "cities": [
      "Cebu City",
      "Dumaguete",
      "Tagbilaran"
    ],
    "standard_fee": 130,
    "express_fee": 230,
    "days": "3-4 days",
    "is_active": true,
    "id": "6b0aab3fb7658137c06c2425",
    "created_date": "2026-11-28T10:21:51.137000",
    "updated_date": "2026-11-28T10:21:51.137000",
    "created_by_id": "6b0aaa468c92be28c8d1eca7",
    "is_sample": false
  },
  {
    "name": "Western Visayas",
    "region": "Western Visayas",
    "cities": [
      "Iloilo City",
      "Bacolod",
      "Roxas City"
    ],
    "standard_fee": 120,
    "express_fee": 220,
    "days": "2-4 days",
    "is_active": true,
    "id": "6b0aab3fb7658137c06c2424",
    "created_date": "2026-11-28T10:21:51.137000",
    "updated_date": "2026-11-28T10:21:51.137000",
    "created_by_id": "6b0aaa468c92be28c8d1eca7",
    "is_sample": false
  },
  {
    "name": "Metro Manila",
    "region": "NCR",
    "cities": [
      "Quezon City",
      "Makati",
      "Manila",
      "Pasig",
      "Taguig"
    ],
    "standard_fee": 90,
    "express_fee": 180,
    "days": "1-2 days",
    "is_active": true,
    "id": "6b0aab3fb7658137c06c2423",
    "created_date": "2026-11-28T10:21:51.137000",
    "updated_date": "2026-11-28T10:21:51.137000",
    "created_by_id": "6b0aaa468c92be28c8d1eca7",
    "is_sample": false
  }
];

export const PH_17_REGIONS: ShippingZone[] = [
  { id: 'reg_ncr', name: 'NCR (National Capital Region)', region: 'NCR', region_code: '1300000000', cities: ['Manila', 'Makati', 'Quezon City', 'Taguig', 'Pasig'], standard_fee: 120, express_fee: 190, days: '1-2 days', is_active: true },
  { id: 'reg_car', name: 'CAR (Cordillera Administrative Region)', region: 'CAR', region_code: '1400000000', cities: ['Baguio City', 'La Trinidad', 'Tabuk'], standard_fee: 150, express_fee: 240, days: '3-5 days', is_active: true },
  { id: 'reg_01', name: 'Region I (Ilocos Region)', region: 'Region I', region_code: '0100000000', cities: ['Laoag', 'Vigan', 'San Fernando'], standard_fee: 145, express_fee: 230, days: '3-5 days', is_active: true },
  { id: 'reg_02', name: 'Region II (Cagayan Valley)', region: 'Region II', region_code: '0200000000', cities: ['Tuguegarao', 'Santiago', 'Ilagan'], standard_fee: 155, express_fee: 250, days: '4-6 days', is_active: true },
  { id: 'reg_03', name: 'Region III (Central Luzon)', region: 'Region III', region_code: '0300000000', cities: ['Angeles', 'San Fernando', 'Olongapo', 'Malolos'], standard_fee: 125, express_fee: 210, days: '2-3 days', is_active: true },
  { id: 'reg_04a', name: 'Region IV-A (CALABARZON)', region: 'Region IV-A', region_code: '0400000000', cities: ['Calamba', 'Antipolo', 'Dasmariñas', 'Lucena'], standard_fee: 120, express_fee: 200, days: '2-3 days', is_active: true },
  { id: 'reg_04b', name: 'MIMAROPA Region', region: 'MIMAROPA', region_code: '1700000000', cities: ['Calapan', 'Puerto Princesa', 'San Jose'], standard_fee: 170, express_fee: 270, days: '4-7 days', is_active: true },
  { id: 'reg_05', name: 'Region V (Bicol Region)', region: 'Region V', region_code: '0500000000', cities: ['Legazpi', 'Naga', 'Sorsogon'], standard_fee: 150, express_fee: 240, days: '3-5 days', is_active: true },
  { id: 'reg_06', name: 'Region VI (Western Visayas)', region: 'Region VI', region_code: '0600000000', cities: ['Iloilo City', 'Roxas City', 'Kalibo'], standard_fee: 120, express_fee: 220, days: '2-4 days', is_active: true },
  { id: 'reg_18', name: 'NIR (Negros Island Region)', region: 'NIR', region_code: '1800000000', cities: ['Bacolod', 'Dumaguete', 'Siquijor'], standard_fee: 125, express_fee: 225, days: '2-4 days', is_active: true },
  { id: 'reg_07', name: 'Region VII (Central Visayas)', region: 'Region VII', region_code: '0700000000', cities: ['Cebu City', 'Tagbilaran', 'Mandaue'], standard_fee: 130, express_fee: 230, days: '3-4 days', is_active: true },
  { id: 'reg_08', name: 'Region VIII (Eastern Visayas)', region: 'Region VIII', region_code: '0800000000', cities: ['Tacloban', 'Ormoc', 'Catbalogan'], standard_fee: 160, express_fee: 250, days: '4-6 days', is_active: true },
  { id: 'reg_09', name: 'Region IX (Zamboanga Peninsula)', region: 'Region IX', region_code: '0900000000', cities: ['Zamboanga City', 'Dipolog', 'Pagadian'], standard_fee: 165, express_fee: 265, days: '4-6 days', is_active: true },
  { id: 'reg_10', name: 'Region X (Northern Mindanao)', region: 'Region X', region_code: '1000000000', cities: ['Cagayan de Oro', 'Iligan', 'Malaybalay'], standard_fee: 155, express_fee: 255, days: '3-5 days', is_active: true },
  { id: 'reg_11', name: 'Region XI (Davao Region)', region: 'Region XI', region_code: '1100000000', cities: ['Davao City', 'Tagum', 'Mati'], standard_fee: 150, express_fee: 260, days: '3-5 days', is_active: true },
  { id: 'reg_12', name: 'Region XII (SOCCSKSARGEN)', region: 'Region XII', region_code: '1200000000', cities: ['General Santos', 'Koronadal', 'Kidapawan'], standard_fee: 165, express_fee: 265, days: '4-6 days', is_active: true },
  { id: 'reg_13', name: 'Region XIII (Caraga)', region: 'Region XIII', region_code: '1600000000', cities: ['Butuan', 'Surigao', 'Bislig'], standard_fee: 165, express_fee: 265, days: '4-6 days', is_active: true },
  { id: 'reg_barmm', name: 'BARMM (Bangsamoro)', region: 'BARMM', region_code: '1900000000', cities: ['Cotabato City', 'Marawi', 'Lamitan'], standard_fee: 185, express_fee: 290, days: '5-7 days', is_active: true },
];

export const INITIAL_COUPONS: Coupon[] = [
  {
    "code": "FREESHIP",
    "type": "free_shipping",
    "value": 0,
    "min_spend": 800,
    "usage_limit": 0,
    "per_customer_limit": 3,
    "start_date": "2026-01-01",
    "expiry_date": "2027-06-30",
    "categories": [],
    "status": "Active",
    "used_count": 0,
    "description": "Free nationwide shipping on orders over ₱800",
    "id": "6b0aab3f50d8f50cdd9253a0",
    "created_date": "2026-11-28T10:21:51.270000",
    "updated_date": "2026-11-28T10:21:51.270000",
    "created_by_id": "6b0aaa468c92be28c8d1eca7",
    "is_sample": false
  },
  {
    "code": "SUMMER20",
    "type": "percent",
    "value": 20,
    "min_spend": 1500,
    "usage_limit": 200,
    "per_customer_limit": 1,
    "start_date": "2025-04-01",
    "expiry_date": "2025-08-31",
    "categories": [],
    "status": "Expired",
    "used_count": 118,
    "description": "Summer glow — 20% off orders over ₱1,500",
    "id": "6b0aab3f50d8f50cdd92539f",
    "created_date": "2026-11-28T10:21:51.270000",
    "updated_date": "2026-11-28T10:21:51.270000",
    "created_by_id": "6b0aaa468c92be28c8d1eca7",
    "is_sample": false
  },
  {
    "code": "WELCOME10",
    "type": "percent",
    "value": 10,
    "min_spend": 0,
    "usage_limit": 500,
    "per_customer_limit": 1,
    "start_date": "2026-01-01",
    "expiry_date": "2027-12-31",
    "categories": [],
    "status": "Active",
    "used_count": 0,
    "description": "10% off your first Allure order",
    "id": "6b0aab3f50d8f50cdd92539e",
    "created_date": "2026-11-28T10:21:51.270000",
    "updated_date": "2026-11-28T10:27:22.510000",
    "created_by_id": "6b0aaa468c92be28c8d1eca7",
    "is_sample": false
  }
];

export const INITIAL_PRODUCTS: Product[] = [
  {
    "id": "alr_prod_001",
    "name": "Velvet Rose Cloud Cleanser",
    "slug": "velvet-rose-cloud-cleanser",
    "brand": "Allure Atelier",
    "category": "Skincare",
    "sub_category": "Cleansers & Toners",
    "sku": "ALL-SKI-101",
    "description": "pH-balanced amino cream cleanser that melts away SPF, sebum, and daily impurities without stripping.",
    "ingredients": "Aqua, Glycerin, Sodium Cocoyl Isethionate, Rosa Damascena Flower Water, Panthenol, Centella Asiatica Extract.",
    "how_to_use": "Massage 1-2 pumps onto damp skin for 30 seconds, then rinse with lukewarm water morning and night.",
    "price": 780,
    "sale_price": 0,
    "cost": 374,
    "stock": 25,
    "reserved": 0,
    "sold": 14,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All",
      "Dry",
      "Sensitive"
    ],
    "concerns": [
      "Hydration",
      "Sensitive Skin"
    ],
    "variants": [
      "120ml",
      "200ml"
    ],
    "rating": 4.7,
    "review_count": 18,
    "images": [
      "https://images.unsplash.com/photo-1765964492963-b0aa8c172431?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1748639320154-6ba118bccc74?auto=format&fit=crop&w=800&q=80",
      "/products/skincare-cleansers-toners.jpg"
    ],
    "is_new": false,
    "is_best_seller": true,
    "status": "active"
  },
  {
    "id": "alr_prod_002",
    "name": "Plum Nectar Balancing Toner",
    "slug": "plum-nectar-balancing-toner",
    "brand": "Allure Atelier",
    "category": "Skincare",
    "sub_category": "Cleansers & Toners",
    "sku": "ALL-SKI-102",
    "description": "Alcohol-free botanical essence toner infused with plum ferment and PHA to refine pores and prep skin.",
    "ingredients": "Aqua, Prunus Mume Fruit Extract, Gluconolactone, Niacinamide, Sodium Hyaluronate, Allantoin.",
    "how_to_use": "Sweep gently over cleansed skin using a cotton pad or press directly with palms.",
    "price": 850,
    "sale_price": 740,
    "cost": 408,
    "stock": 32,
    "reserved": 0,
    "sold": 25,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All",
      "Oily",
      "Combination"
    ],
    "concerns": [
      "Acne",
      "Brightening"
    ],
    "variants": [
      "150ml"
    ],
    "rating": 4.8,
    "review_count": 27,
    "images": [
      "https://images.unsplash.com/photo-1687472238512-ccbfd3fa9238?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1670201203208-055d6d79db4a?auto=format&fit=crop&w=800&q=80",
      "/products/skincare-cleansers-toners.jpg"
    ],
    "is_new": true,
    "is_best_seller": false,
    "status": "active"
  },
  {
    "id": "alr_prod_003",
    "name": "Radiance Reset Vitamin C Serum",
    "slug": "radiance-reset-vitamin-c-serum",
    "brand": "Allure Atelier",
    "category": "Skincare",
    "sub_category": "Serums & Treatments",
    "sku": "ALL-SKI-103",
    "description": "15% stabilized ethyl ascorbic acid + ferulic serum for lit-from-within clarity and faded dark spots.",
    "ingredients": "Aqua, 3-O-Ethyl Ascorbic Acid, Propanediol, Ferulic Acid, Tocopherol, Alpha-Arbutin.",
    "how_to_use": "Apply 3 drops to clean skin every morning before moisturizer and SPF.",
    "price": 1390,
    "sale_price": 1190,
    "cost": 667,
    "stock": 39,
    "reserved": 0,
    "sold": 36,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All",
      "Dull"
    ],
    "concerns": [
      "Brightening",
      "Anti-aging"
    ],
    "variants": [
      "30ml",
      "50ml"
    ],
    "rating": 4.9,
    "review_count": 36,
    "images": [
      "https://images.unsplash.com/photo-1741896135512-084b251887f7?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1723951174326-2a97221d3b7f?auto=format&fit=crop&w=800&q=80",
      "/products/skincare-serums-treatments.jpg"
    ],
    "is_new": false,
    "is_best_seller": true,
    "status": "active"
  },
  {
    "id": "alr_prod_004",
    "name": "Peptide Velvet Retinal Serum",
    "slug": "peptide-velvet-retinal-serum",
    "brand": "Allure Clinical",
    "category": "Skincare",
    "sub_category": "Serums & Treatments",
    "sku": "ALL-SKI-104",
    "description": "Encapsulated 0.05% retinaldehyde with copper tripeptides to smooth fine lines overnight without irritation.",
    "ingredients": "Aqua, Squalane, Retinal, Copper Tripeptide-1, Ceramide NP, Bisabolol.",
    "how_to_use": "Smooth 1 pea-sized drop over dry skin 2-4 evenings per week, followed by barrier cream.",
    "price": 1580,
    "sale_price": 0,
    "cost": 758,
    "stock": 46,
    "reserved": 0,
    "sold": 47,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All",
      "Dry",
      "Mature"
    ],
    "concerns": [
      "Anti-aging",
      "Hydration"
    ],
    "variants": [
      "30ml"
    ],
    "rating": 5,
    "review_count": 45,
    "images": [
      "https://images.unsplash.com/photo-1770732766528-d0e9fd0df233?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1768254636839-9a2d2619c861?auto=format&fit=crop&w=800&q=80",
      "/products/skincare-serums-treatments.jpg"
    ],
    "is_new": true,
    "is_best_seller": false,
    "status": "active"
  },
  {
    "id": "alr_prod_005",
    "name": "Silk Veil Barrier Moisturizer",
    "slug": "silk-veil-barrier-moisturizer",
    "brand": "Allure Atelier",
    "category": "Skincare",
    "sub_category": "Moisturizers & Eye Creams",
    "sku": "ALL-SKI-105",
    "description": "Whipped five-ceramide cream-gel that locks in 72-hour hydration without heaviness in Philippine humidity.",
    "ingredients": "Aqua, Squalane, Ceramide NP, Ceramide AP, Cholesterol, Madecassoside, Shea Butter.",
    "how_to_use": "Press generously onto face and neck morning and evening after serum.",
    "price": 1120,
    "sale_price": 980,
    "cost": 538,
    "stock": 53,
    "reserved": 0,
    "sold": 58,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All",
      "Sensitive",
      "Dry"
    ],
    "concerns": [
      "Hydration",
      "Sensitive Skin"
    ],
    "variants": [
      "50ml",
      "100ml Refill"
    ],
    "rating": 4.7,
    "review_count": 54,
    "images": [
      "https://images.unsplash.com/photo-1772191530787-b9546da02fbc?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1629732047847-50219e9c5aef?auto=format&fit=crop&w=800&q=80",
      "/products/skincare-moisturizers-eye.jpg"
    ],
    "is_new": false,
    "is_best_seller": true,
    "status": "active"
  },
  {
    "id": "alr_prod_006",
    "name": "Rosehip & Caffeine Eye Elixir Cream",
    "slug": "rosehip-caffeine-eye-elixir-cream",
    "brand": "Allure Clinical",
    "category": "Skincare",
    "sub_category": "Moisturizers & Eye Creams",
    "sku": "ALL-SKI-106",
    "description": "Cooling peptide eye cream that visibly depuffs undereye shadows and softens crow-feet creases.",
    "ingredients": "Aqua, Caffeine, Rosa Canina Fruit Oil, Acetyl Hexapeptide-8, Niacinamide.",
    "how_to_use": "Tap a rice-grain amount along the orbital bone with your ring finger morning and night.",
    "price": 960,
    "sale_price": 0,
    "cost": 461,
    "stock": 25,
    "reserved": 0,
    "sold": 69,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All",
      "Sensitive"
    ],
    "concerns": [
      "Anti-aging",
      "Brightening"
    ],
    "variants": [
      "15ml"
    ],
    "rating": 4.8,
    "review_count": 63,
    "images": [
      "https://images.unsplash.com/photo-1608068811588-3a67006b7489?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1731768466934-3d98b5fff924?auto=format&fit=crop&w=800&q=80",
      "/products/skincare-moisturizers-eye.jpg"
    ],
    "is_new": false,
    "is_best_seller": false,
    "status": "active"
  },
  {
    "id": "alr_prod_007",
    "name": "Dewy Milk Daily UV Fluid SPF 50+",
    "slug": "dewy-milk-daily-uv-fluid-spf-50",
    "brand": "Allure Sun",
    "category": "Skincare",
    "sub_category": "Sunscreens",
    "sku": "ALL-SKI-107",
    "description": "Zero-white-cast PA++++ fluid sunscreen with centella and hyaluronic acid that wears like a glowing serum.",
    "ingredients": "Aqua, Ethylhexyl Triazone, Bis-Ethylhexyloxyphenol Methoxyphenyl Triazine, Centella Asiatica, Sodium Hyaluronate.",
    "how_to_use": "Apply two finger-lengths evenly over face and neck 15 minutes before sun exposure.",
    "price": 890,
    "sale_price": 0,
    "cost": 427,
    "stock": 32,
    "reserved": 0,
    "sold": 80,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All",
      "Oily",
      "Sensitive"
    ],
    "concerns": [
      "Hydration",
      "Brightening",
      "Sensitive Skin"
    ],
    "variants": [
      "50ml"
    ],
    "rating": 4.9,
    "review_count": 72,
    "images": [
      "https://images.unsplash.com/photo-1667266543254-505cf5b16ec4?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1655892810227-c0cffe1d9717?auto=format&fit=crop&w=800&q=80",
      "/products/skincare-sunscreens.jpg"
    ],
    "is_new": false,
    "is_best_seller": true,
    "status": "active"
  },
  {
    "id": "alr_prod_008",
    "name": "Velvet Matte Mineral Sun Stick SPF 50",
    "slug": "velvet-matte-mineral-sun-stick-spf-50",
    "brand": "Allure Sun",
    "category": "Skincare",
    "sub_category": "Sunscreens",
    "sku": "ALL-SKI-108",
    "description": "Pocket-sized non-greasy mineral sun stick formulated for effortless SPF touch-ups over makeup.",
    "ingredients": "Dimethicone, Zinc Oxide, Silica, Camellia Sinensis Leaf Extract, Tocopheryl Acetate.",
    "how_to_use": "Glide 3-4 passes across cheeks, forehead, and nose every 2 hours outdoors.",
    "price": 760,
    "sale_price": 680,
    "cost": 365,
    "stock": 39,
    "reserved": 0,
    "sold": 91,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "Oily",
      "Combination",
      "All"
    ],
    "concerns": [
      "Acne",
      "Sensitive Skin"
    ],
    "variants": [
      "18g"
    ],
    "rating": 5,
    "review_count": 81,
    "images": [
      "https://images.unsplash.com/photo-1585945037805-5fd82c2e60b1?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1657023828553-18c23601c4d7?auto=format&fit=crop&w=800&q=80",
      "/products/skincare-sunscreens.jpg"
    ],
    "is_new": true,
    "is_best_seller": false,
    "status": "active"
  },
  {
    "id": "alr_prod_009",
    "name": "Hibiscus BHA Clarity Exfoliant",
    "slug": "hibiscus-bha-clarity-exfoliant",
    "brand": "Allure Clinical",
    "category": "Skincare",
    "sub_category": "Exfoliants & Masks",
    "sku": "ALL-SKI-109",
    "description": "2% salicylic acid + hibiscus flower acid leave-on treatment that decongests pores without dryness.",
    "ingredients": "Aqua, Salicylic Acid, Hibiscus Sabdariffa Flower Extract, Betaine Salicylate, Green Tea.",
    "how_to_use": "Apply 2-3 evenings weekly after cleansing, avoiding the eye area.",
    "price": 940,
    "sale_price": 0,
    "cost": 451,
    "stock": 46,
    "reserved": 0,
    "sold": 17,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "Oily",
      "Combination",
      "Acne-Prone"
    ],
    "concerns": [
      "Acne",
      "Brightening"
    ],
    "variants": [
      "100ml"
    ],
    "rating": 4.7,
    "review_count": 90,
    "images": [
      "https://images.unsplash.com/photo-1559839914-17aae19cec71?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1670201202833-b0932731628f?auto=format&fit=crop&w=800&q=80",
      "/products/skincare-exfoliants-masks.jpg"
    ],
    "is_new": false,
    "is_best_seller": false,
    "status": "active"
  },
  {
    "id": "alr_prod_010",
    "name": "Camellia Overnight Recovery Mask",
    "slug": "camellia-overnight-recovery-mask",
    "brand": "Allure Atelier",
    "category": "Skincare",
    "sub_category": "Exfoliants & Masks",
    "sku": "ALL-SKI-110",
    "description": "Pink-tinted cushion sleeping mask packed with Jeju camellia oil and panthenol for glass-skin mornings.",
    "ingredients": "Aqua, Camellia Japonica Seed Oil, Panthenol, Squalane, Cyanocobalamin (Vitamin B12).",
    "how_to_use": "Smooth a generous layer as the final step of your evening skincare ritual.",
    "price": 1180,
    "sale_price": 0,
    "cost": 566,
    "stock": 53,
    "reserved": 0,
    "sold": 28,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All",
      "Dry",
      "Sensitive"
    ],
    "concerns": [
      "Hydration",
      "Anti-aging",
      "Sensitive Skin"
    ],
    "variants": [
      "60ml"
    ],
    "rating": 4.8,
    "review_count": 99,
    "images": [
      "https://images.unsplash.com/photo-1609097164502-59a1f0f9a66f?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1680789527339-90530da750bf?auto=format&fit=crop&w=800&q=80",
      "/products/skincare-exfoliants-masks.jpg"
    ],
    "is_new": true,
    "is_best_seller": false,
    "status": "active"
  },
  {
    "id": "alr_prod_011",
    "name": "Silk Blur Hydrating Primer",
    "slug": "silk-blur-hydrating-primer",
    "brand": "Allure Color",
    "category": "Makeup",
    "sub_category": "Face",
    "sku": "ALL-MAK-101",
    "description": "Soft-focus gripping primer enriched with niacinamide that blurs pores and extends wear for 12 hours.",
    "ingredients": "Aqua, Dimethicone, Niacinamide, Glycerin, Rosa Canina Extract.",
    "how_to_use": "Press 1 pump onto moisturized skin before foundation.",
    "price": 920,
    "sale_price": 0,
    "cost": 442,
    "stock": 25,
    "reserved": 0,
    "sold": 39,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All"
    ],
    "concerns": [
      "Hydration"
    ],
    "variants": [
      "30ml"
    ],
    "rating": 4.9,
    "review_count": 108,
    "images": [
      "https://images.unsplash.com/photo-1623143445418-40c192fa3d11?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1598528738936-c50861cc75a9?auto=format&fit=crop&w=800&q=80",
      "/products/makeup-face.jpg"
    ],
    "is_new": false,
    "is_best_seller": false,
    "status": "active"
  },
  {
    "id": "alr_prod_012",
    "name": "Second-Skin Luminous Serum Foundation",
    "slug": "second-skin-luminous-serum-foundation",
    "brand": "Allure Color",
    "category": "Makeup",
    "sub_category": "Face",
    "sku": "ALL-MAK-102",
    "description": "Weightless medium-buildable foundation formulated with hyaluronic spheres for breathable Philippine weather wear.",
    "ingredients": "Aqua, Titanium Dioxide, Caprylyl Methicone, Sodium Hyaluronate, Vitamin E.",
    "how_to_use": "Blend 1-2 pumps outward from the center of the face with a damp sponge or kabuki brush.",
    "price": 1490,
    "sale_price": 1290,
    "cost": 715,
    "stock": 32,
    "reserved": 0,
    "sold": 50,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All",
      "Dry",
      "Combination"
    ],
    "concerns": [
      "Hydration",
      "Brightening"
    ],
    "variants": [
      "Porcelain",
      "Warm Ivory",
      "Morena Honey",
      "Toasted Caramel"
    ],
    "rating": 5,
    "review_count": 117,
    "images": [
      "https://images.unsplash.com/photo-1776015036380-4022fe844ed8?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1599733589046-10c005739ef9?auto=format&fit=crop&w=800&q=80",
      "/products/makeup-face.jpg"
    ],
    "is_new": true,
    "is_best_seller": true,
    "status": "active"
  },
  {
    "id": "alr_prod_013",
    "name": "Crease-Proof Brightening Concealer",
    "slug": "crease-proof-brightening-concealer",
    "brand": "Allure Color",
    "category": "Makeup",
    "sub_category": "Face",
    "sku": "ALL-MAK-103",
    "description": "Serum-infused elastic concealer that camouflages dark circles and blemishes without settling into fine lines.",
    "ingredients": "Aqua, Cyclopentasiloxane, Squalane, Niacinamide, Silica.",
    "how_to_use": "Dot under eyes and over blemishes, wait 15 seconds, then tap gently with finger or sponge.",
    "price": 690,
    "sale_price": 0,
    "cost": 331,
    "stock": 39,
    "reserved": 0,
    "sold": 61,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All"
    ],
    "concerns": [
      "Brightening"
    ],
    "variants": [
      "Fair Vanilla",
      "Light Peach",
      "Medium Sand",
      "Warm Amber"
    ],
    "rating": 4.7,
    "review_count": 126,
    "images": [
      "https://images.unsplash.com/photo-1602910344008-22f323cc1817?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1631730486572-226d1f595b68?auto=format&fit=crop&w=800&q=80",
      "/products/makeup-face.jpg"
    ],
    "is_new": false,
    "is_best_seller": true,
    "status": "active"
  },
  {
    "id": "alr_prod_014",
    "name": "Plum Petal Velvet Cheek & Setting Mist Duo",
    "slug": "plum-petal-velvet-cheek-setting-mist-duo",
    "brand": "Allure Color",
    "category": "Makeup",
    "sub_category": "Face",
    "sku": "ALL-MAK-104",
    "description": "Cream-to-powder cloud blush compact paired with micro-fine setting mist for a seamless, humidity-proof flush.",
    "ingredients": "Talc-Free Mica, Squalane, Kaolin, Rosewater, PVP.",
    "how_to_use": "Tap blush onto apples of cheeks and lock look in place with 3 sprays of mist.",
    "price": 1150,
    "sale_price": 0,
    "cost": 552,
    "stock": 46,
    "reserved": 0,
    "sold": 72,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All"
    ],
    "concerns": [],
    "variants": [
      "Petal Pink",
      "Roasted Fig",
      "Sunlit Terracotta"
    ],
    "rating": 4.8,
    "review_count": 135,
    "images": [
      "https://images.unsplash.com/photo-1560130055-e3306e04884b?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1613803745799-ba6c10aace85?auto=format&fit=crop&w=800&q=80",
      "/products/makeup-face.jpg"
    ],
    "is_new": true,
    "is_best_seller": false,
    "status": "active"
  },
  {
    "id": "alr_prod_015",
    "name": "Maison Mauve 9-Pan Eyeshadow Palette",
    "slug": "maison-mauve-9-pan-eyeshadow-palette",
    "brand": "Allure Color",
    "category": "Makeup",
    "sub_category": "Eyes",
    "sku": "ALL-MAK-105",
    "description": "Curated editorial palette of velvety rosewoods, champagne shimmers, and deep plum mattes.",
    "ingredients": "Mica, Dimethicone, Synthetic Fluorphlogopite, Jojoba Esters, Tocopherol.",
    "how_to_use": "Sweep matte tones through crease with a fluffy brush and press shimmer onto center lid.",
    "price": 1380,
    "sale_price": 1180,
    "cost": 662,
    "stock": 53,
    "reserved": 0,
    "sold": 83,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All"
    ],
    "concerns": [],
    "variants": [
      "Rosewood Atelier"
    ],
    "rating": 4.9,
    "review_count": 24,
    "images": [
      "https://images.unsplash.com/photo-1547934659-7fa699ef3ce0?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1768983224486-b4dcd179b4a5?auto=format&fit=crop&w=800&q=80",
      "/products/makeup-eyes.jpg"
    ],
    "is_new": false,
    "is_best_seller": true,
    "status": "active"
  },
  {
    "id": "alr_prod_016",
    "name": "Calligraphy Ink Waterproof Eyeliner",
    "slug": "calligraphy-ink-waterproof-eyeliner",
    "brand": "Allure Color",
    "category": "Makeup",
    "sub_category": "Eyes",
    "sku": "ALL-MAK-106",
    "description": "Ultra-fine 0.1mm Japanese brush tip liner with smudge-proof, tear-resistant deep espresso and noir ink.",
    "ingredients": "Aqua, Acrylates Copolymer, Carbon Black, Panthenol, Chamomile Extract.",
    "how_to_use": "Glide closely along upper lash line in short strokes; cap tightly after use.",
    "price": 540,
    "sale_price": 0,
    "cost": 259,
    "stock": 25,
    "reserved": 0,
    "sold": 94,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All"
    ],
    "concerns": [],
    "variants": [
      "Noir Black",
      "Espresso Brown"
    ],
    "rating": 5,
    "review_count": 33,
    "images": [
      "https://images.unsplash.com/photo-1676570092589-a6c09ecbb373?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1631214524020-7e18db9a8f92?auto=format&fit=crop&w=800&q=80",
      "/products/makeup-eyes.jpg"
    ],
    "is_new": false,
    "is_best_seller": false,
    "status": "active"
  },
  {
    "id": "alr_prod_017",
    "name": "Flutter Lift Tubing Mascara & Brow Gel",
    "slug": "flutter-lift-tubing-mascara-brow-gel",
    "brand": "Allure Color",
    "category": "Makeup",
    "sub_category": "Eyes",
    "sku": "ALL-MAK-107",
    "description": "Curling warm-water tubing mascara paired with conditioning micro-fiber brow sculpting gel.",
    "ingredients": "Aqua, Acrylates Copolymer, Carnauba Wax, Castor Seed Oil, Biotin.",
    "how_to_use": "Wiggle wand from lash roots upward; brush brows up and outward in feathered strokes.",
    "price": 820,
    "sale_price": 0,
    "cost": 394,
    "stock": 32,
    "reserved": 0,
    "sold": 20,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All",
      "Sensitive"
    ],
    "concerns": [],
    "variants": [
      "Soft Black",
      "Dark Cocoa"
    ],
    "rating": 4.7,
    "review_count": 42,
    "images": [
      "https://images.unsplash.com/photo-1758738880203-8968fb4eda82?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1576426863848-c21f53c60b19?auto=format&fit=crop&w=800&q=80",
      "/products/makeup-eyes.jpg"
    ],
    "is_new": true,
    "is_best_seller": false,
    "status": "active"
  },
  {
    "id": "alr_prod_018",
    "name": "Cashmere Cloud Matte Lipstick",
    "slug": "cashmere-cloud-matte-lipstick",
    "brand": "Allure Color",
    "category": "Makeup",
    "sub_category": "Lips",
    "sku": "ALL-MAK-108",
    "description": "Weightless blurred-matte bullet lipstick infused with rosehip and camellia oil for plush comfort.",
    "ingredients": "Dimethicone, Caprylic/Capric Triglyceride, Rosa Canina Oil, Shea Butter.",
    "how_to_use": "Swipe directly from the bullet or blot lightly with fingertip for a soft French-girl stain.",
    "price": 680,
    "sale_price": 0,
    "cost": 326,
    "stock": 39,
    "reserved": 0,
    "sold": 31,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All"
    ],
    "concerns": [
      "Hydration"
    ],
    "variants": [
      "01 Crushed Peony",
      "02 Plum Wine",
      "03 Spiced Chai"
    ],
    "rating": 4.8,
    "review_count": 51,
    "images": [
      "https://images.unsplash.com/photo-1626895872564-b691b6877b83?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1625093742435-6fa192b6fb10?auto=format&fit=crop&w=800&q=80",
      "/products/makeup-lips.jpg"
    ],
    "is_new": false,
    "is_best_seller": true,
    "status": "active"
  },
  {
    "id": "alr_prod_019",
    "name": "Glass Glaze Hydrating Lip Tint",
    "slug": "glass-glaze-hydrating-lip-tint",
    "brand": "Allure Color",
    "category": "Makeup",
    "sub_category": "Lips",
    "sku": "ALL-MAK-109",
    "description": "Water-to-gloss lip stain delivering mirror shine and long-wearing berry tint without stickiness.",
    "ingredients": "Aqua, Octyldodecanol, Squalane, Tocopherol, Hibiscus Extract.",
    "how_to_use": "Apply one coat for translucent dewiness or layer twice for lacquer pigment.",
    "price": 560,
    "sale_price": 490,
    "cost": 269,
    "stock": 46,
    "reserved": 0,
    "sold": 42,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All"
    ],
    "concerns": [
      "Hydration"
    ],
    "variants": [
      "Lychee Rose",
      "Fig Jam",
      "Mulberry"
    ],
    "rating": 4.9,
    "review_count": 60,
    "images": [
      "https://images.unsplash.com/photo-1635263282145-253319c75fd4?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1631214524115-9942bf927d4a?auto=format&fit=crop&w=800&q=80",
      "/products/makeup-lips.jpg"
    ],
    "is_new": true,
    "is_best_seller": true,
    "status": "active"
  },
  {
    "id": "alr_prod_020",
    "name": "Peptide Butter Lip Balm & Liner Set",
    "slug": "peptide-butter-lip-balm-liner-set",
    "brand": "Allure Color",
    "category": "Makeup",
    "sub_category": "Lips",
    "sku": "ALL-MAK-110",
    "description": "Cushiony tripeptide lip treatment balm paired with a creamy twist-up sculpting lip liner.",
    "ingredients": "Polybutene, Tripeptide-1, Shea Butter, Jojoba Oil, Beeswax.",
    "how_to_use": "Outline lips with liner, then cushion with peptide balm for plump glossy definition.",
    "price": 750,
    "sale_price": 0,
    "cost": 360,
    "stock": 53,
    "reserved": 0,
    "sold": 53,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All",
      "Dry"
    ],
    "concerns": [
      "Hydration"
    ],
    "variants": [
      "Rosewood",
      "Cinnamon Nude"
    ],
    "rating": 5,
    "review_count": 69,
    "images": [
      "https://images.unsplash.com/photo-1599305090598-fe179d501227?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1663177213219-1aa295572917?auto=format&fit=crop&w=800&q=80",
      "/products/makeup-lips.jpg"
    ],
    "is_new": false,
    "is_best_seller": false,
    "status": "active"
  },
  {
    "id": "alr_prod_021",
    "name": "Silk Camellia Gentle Volume Shampoo",
    "slug": "silk-camellia-gentle-volume-shampoo",
    "brand": "Allure Locks",
    "category": "Hair Care",
    "sub_category": "Cleansing & Conditioning",
    "sku": "ALL-HAI-101",
    "description": "Sulfate-free amino acid shampoo that lifts scalp buildup while keeping colored strands soft and bouncy.",
    "ingredients": "Aqua, Sodium Lauroyl Methyl Isethionate, Camellia Japonica Seed Oil, Hydrolyzed Silk.",
    "how_to_use": "Lather onto wet scalp, massage gently for 1 minute, and rinse thoroughly.",
    "price": 790,
    "sale_price": 0,
    "cost": 379,
    "stock": 25,
    "reserved": 0,
    "sold": 64,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All"
    ],
    "concerns": [
      "Hydration"
    ],
    "variants": [
      "300ml",
      "500ml"
    ],
    "rating": 4.7,
    "review_count": 78,
    "images": [
      "https://images.unsplash.com/photo-1604603815783-2bd94c5a819f?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1655892817271-c66841c2506e?auto=format&fit=crop&w=800&q=80",
      "/products/allure-plum-hair.jpg"
    ],
    "is_new": false,
    "is_best_seller": true,
    "status": "active"
  },
  {
    "id": "alr_prod_022",
    "name": "Velvet Keratin Smoothing Conditioner",
    "slug": "velvet-keratin-smoothing-conditioner",
    "brand": "Allure Locks",
    "category": "Hair Care",
    "sub_category": "Cleansing & Conditioning",
    "sku": "ALL-HAI-102",
    "description": "Tame tropical frizz and seal split ends with hydrolyzed keratin, rice water, and white peony extract.",
    "ingredients": "Aqua, Cetearyl Alcohol, Hydrolyzed Keratin, Oryza Sativa Bran Water, Panthenol.",
    "how_to_use": "Smooth through damp mid-lengths to ends, leave 2-3 minutes, then rinse.",
    "price": 820,
    "sale_price": 0,
    "cost": 394,
    "stock": 32,
    "reserved": 0,
    "sold": 75,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All"
    ],
    "concerns": [
      "Hydration"
    ],
    "variants": [
      "300ml",
      "500ml"
    ],
    "rating": 4.8,
    "review_count": 87,
    "images": [
      "https://images.unsplash.com/photo-1786737554096-4b22c03ad991?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1523263889714-d345f8119047?auto=format&fit=crop&w=800&q=80",
      "/products/allure-plum-hair.jpg"
    ],
    "is_new": false,
    "is_best_seller": false,
    "status": "active"
  },
  {
    "id": "alr_prod_023",
    "name": "Intensive Gloss Bond Repair Hair Mask",
    "slug": "intensive-gloss-bond-repair-hair-mask",
    "brand": "Allure Locks",
    "category": "Hair Care",
    "sub_category": "Cleansing & Conditioning",
    "sku": "ALL-HAI-103",
    "description": "Weekly butter-rich treatment mask engineered to rebuild brittle, heat-styled or color-treated cuticles.",
    "ingredients": "Aqua, Butyrospermum Parkii Butter, Argania Spinosa Oil, Ceramide NG, Biotin.",
    "how_to_use": "Apply generously after shampooing, wrap in a warm towel for 10 minutes, and rinse.",
    "price": 1150,
    "sale_price": 980,
    "cost": 552,
    "stock": 39,
    "reserved": 0,
    "sold": 86,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All"
    ],
    "concerns": [
      "Hydration"
    ],
    "variants": [
      "250g"
    ],
    "rating": 4.9,
    "review_count": 96,
    "images": [
      "https://images.unsplash.com/photo-1728994062543-74a1dc2c9392?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1763503839418-2b45c3d7a3c3?auto=format&fit=crop&w=800&q=80",
      "/products/allure-plum-hair.jpg"
    ],
    "is_new": true,
    "is_best_seller": true,
    "status": "active"
  },
  {
    "id": "alr_prod_024",
    "name": "Weightless Liquid Silk Hair Oil",
    "slug": "weightless-liquid-silk-hair-oil",
    "brand": "Allure Locks",
    "category": "Hair Care",
    "sub_category": "Cleansing & Conditioning",
    "sku": "ALL-HAI-104",
    "description": "Non-greasy moringa and argan elixir oil that delivers glass-like shine and humidity flyaway control.",
    "ingredients": "Cyclopentasiloxane, Argania Spinosa Kernel Oil, Moringa Oleifera Seed Oil, Vitamin E.",
    "how_to_use": "Warm 1-2 drops between palms and glide through damp or dry hair ends.",
    "price": 990,
    "sale_price": 0,
    "cost": 475,
    "stock": 46,
    "reserved": 0,
    "sold": 97,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All"
    ],
    "concerns": [
      "Hydration"
    ],
    "variants": [
      "60ml"
    ],
    "rating": 5,
    "review_count": 105,
    "images": [
      "https://images.unsplash.com/photo-1671493235081-5842463637cd?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=800&q=80",
      "/products/allure-plum-hair.jpg"
    ],
    "is_new": false,
    "is_best_seller": true,
    "status": "active"
  },
  {
    "id": "alr_prod_025",
    "name": "Rosemary & Pink Salt Scalp Detox Scrub",
    "slug": "rosemary-pink-salt-scalp-detox-scrub",
    "brand": "Allure Locks",
    "category": "Hair Care",
    "sub_category": "Cleansing & Conditioning",
    "sku": "ALL-HAI-105",
    "description": "Purifying micro-crystal scalp exfoliant with rosemary leaf oil to refresh roots and balance excess oil.",
    "ingredients": "Sodium Chloride, Aqua, Rosmarinus Officinalis Leaf Oil, Menthol, Tea Tree Extract.",
    "how_to_use": "Use once a week before shampooing; massage directly on wet scalp and rinse clean.",
    "price": 880,
    "sale_price": 0,
    "cost": 422,
    "stock": 53,
    "reserved": 0,
    "sold": 23,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "Oily",
      "All"
    ],
    "concerns": [],
    "variants": [
      "200g"
    ],
    "rating": 4.7,
    "review_count": 114,
    "images": [
      "https://images.unsplash.com/photo-1622937309508-db3273465d8b?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1606791450998-d3859ac80814?auto=format&fit=crop&w=800&q=80",
      "/products/allure-plum-hair.jpg"
    ],
    "is_new": true,
    "is_best_seller": false,
    "status": "active"
  },
  {
    "id": "alr_prod_026",
    "name": "Satin Hold Sculpting Hair Balm & Wax",
    "slug": "satin-hold-sculpting-hair-balm-wax",
    "brand": "Allure Locks",
    "category": "Hair Care",
    "sub_category": "Styling & Color",
    "sku": "ALL-HAI-106",
    "description": "Touchably soft styling wax stick and gel hybrid that tames baby hairs for sleek clean-girl buns.",
    "ingredients": "Aqua, Candelilla Wax, Jojoba Esters, Glycerin, Vitamin E.",
    "how_to_use": "Swipe lightly over hairline and tame stray flyaways with a finishing comb.",
    "price": 640,
    "sale_price": 0,
    "cost": 307,
    "stock": 25,
    "reserved": 0,
    "sold": 34,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All"
    ],
    "concerns": [],
    "variants": [
      "40g Stick"
    ],
    "rating": 4.8,
    "review_count": 123,
    "images": [
      "https://images.unsplash.com/photo-1587909209111-5097ee578ec3?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1681124269585-2f0d2c63c2ce?auto=format&fit=crop&w=800&q=80",
      "/products/allure-plum-hair.jpg"
    ],
    "is_new": false,
    "is_best_seller": false,
    "status": "active"
  },
  {
    "id": "alr_prod_027",
    "name": "Sea Salt & Rosewater Texturizing Mist",
    "slug": "sea-salt-rosewater-texturizing-mist",
    "brand": "Allure Locks",
    "category": "Hair Care",
    "sub_category": "Styling & Color",
    "sku": "ALL-HAI-107",
    "description": "Alcohol-free botanical mist for effortless tousled waves with light touchable memory and floral scent.",
    "ingredients": "Aqua, Rosa Damascena Flower Water, Maris Sal, Aloe Barbadensis Juice, Panthenol.",
    "how_to_use": "Mist onto damp or dry lengths and scrunch gently for airy volume.",
    "price": 720,
    "sale_price": 0,
    "cost": 346,
    "stock": 32,
    "reserved": 0,
    "sold": 45,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All"
    ],
    "concerns": [],
    "variants": [
      "150ml"
    ],
    "rating": 4.9,
    "review_count": 132,
    "images": [
      "https://images.unsplash.com/photo-1733660227163-01bc46e0d7d7?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1632243575963-3143700087ed?auto=format&fit=crop&w=800&q=80",
      "/products/allure-plum-hair.jpg"
    ],
    "is_new": false,
    "is_best_seller": false,
    "status": "active"
  },
  {
    "id": "alr_prod_028",
    "name": "Thermal Veil 230°C Heat Protectant Spray",
    "slug": "thermal-veil-230-c-heat-protectant-spray",
    "brand": "Allure Locks",
    "category": "Hair Care",
    "sub_category": "Styling & Color",
    "sku": "ALL-HAI-108",
    "description": "Featherlight UV and thermal shield guarding strands up to 230°C from blow-dryers, wands, and flat irons.",
    "ingredients": "Aqua, Hydrolyzed Wheat Protein, Dimethicone PEG-8 Meadowfoamate, Argan Oil.",
    "how_to_use": "Spray evenly section-by-section on damp hair before blow-drying or heat styling.",
    "price": 790,
    "sale_price": 690,
    "cost": 379,
    "stock": 39,
    "reserved": 0,
    "sold": 56,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All"
    ],
    "concerns": [],
    "variants": [
      "150ml"
    ],
    "rating": 5,
    "review_count": 21,
    "images": [
      "https://images.unsplash.com/photo-1789751613892-11ff847889d7?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1697638176853-2595d726b859?auto=format&fit=crop&w=800&q=80",
      "/products/allure-plum-hair.jpg"
    ],
    "is_new": true,
    "is_best_seller": false,
    "status": "active"
  },
  {
    "id": "alr_prod_029",
    "name": "Botanical Demi-Permanent Hair Gloss Dye",
    "slug": "botanical-demi-permanent-hair-gloss-dye",
    "brand": "Allure Locks",
    "category": "Hair Care",
    "sub_category": "Styling & Color",
    "sku": "ALL-HAI-109",
    "description": "Ammonia-free botanical creme gloss that enriches tone, boosts mirror shine, and conditions in 20 minutes.",
    "ingredients": "Aqua, Cetearyl Alcohol, Sweet Almond Oil, Shea Butter, Botanical Pigments.",
    "how_to_use": "Mix cream color and conditioning developer 1:1, apply evenly for 20 minutes, and rinse.",
    "price": 950,
    "sale_price": 0,
    "cost": 456,
    "stock": 46,
    "reserved": 0,
    "sold": 67,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All"
    ],
    "concerns": [],
    "variants": [
      "Plum Espresso",
      "Soft Honey Brown",
      "Rose Chestnut"
    ],
    "rating": 4.7,
    "review_count": 30,
    "images": [
      "https://images.unsplash.com/photo-1717160675332-1a8d1080ae3d?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1717160675489-7779f2c91999?auto=format&fit=crop&w=800&q=80",
      "/products/allure-plum-hair.jpg"
    ],
    "is_new": false,
    "is_best_seller": false,
    "status": "active"
  },
  {
    "id": "alr_prod_030",
    "name": "Violet Bond-Protect Lightening & Toning Kit",
    "slug": "violet-bond-protect-lightening-toning-kit",
    "brand": "Allure Locks",
    "category": "Hair Care",
    "sub_category": "Styling & Color",
    "sku": "ALL-HAI-110",
    "description": "Cream bleach and violet anti-brass toning mask engineered with bond-builders to keep hair silky.",
    "ingredients": "Potassium Persulfate, Violet 43, Argan Oil, Hydrolyzed Keratin.",
    "how_to_use": "Follow enclosed timing guide; rinse thoroughly and finish with the purple bond mask.",
    "price": 1080,
    "sale_price": 0,
    "cost": 518,
    "stock": 53,
    "reserved": 0,
    "sold": 78,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All"
    ],
    "concerns": [],
    "variants": [
      "Complete Kit"
    ],
    "rating": 4.8,
    "review_count": 39,
    "images": [
      "https://images.unsplash.com/photo-1631390179406-0bfe17e9f89d?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1638609927040-8a7e97cd9d6a?auto=format&fit=crop&w=800&q=80",
      "/products/allure-plum-hair.jpg"
    ],
    "is_new": false,
    "is_best_seller": false,
    "status": "active"
  },
  {
    "id": "alr_prod_031",
    "name": "White Peony & Oat Silk Body Wash",
    "slug": "white-peony-oat-silk-body-wash",
    "brand": "Allure Rituals",
    "category": "Bath, Body & Personal Care",
    "sub_category": "Body Care",
    "sku": "ALL-BAT-101",
    "description": "Rich lathering botanical gel wash with colloidal oat and white peony for calm, supple skin post-shower.",
    "ingredients": "Aqua, Coco-Glucoside, Colloidal Oatmeal, Paeonia Lactiflora Root Extract, Glycerin.",
    "how_to_use": "Work into a creamy lather with damp palms or loofah and rinse.",
    "price": 690,
    "sale_price": 0,
    "cost": 331,
    "stock": 25,
    "reserved": 0,
    "sold": 89,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All",
      "Sensitive"
    ],
    "concerns": [
      "Hydration",
      "Sensitive Skin"
    ],
    "variants": [
      "300ml"
    ],
    "rating": 4.9,
    "review_count": 48,
    "images": [
      "https://images.unsplash.com/photo-1781388466821-609b24f7e12c?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1660090455992-4689dd4e2187?auto=format&fit=crop&w=800&q=80",
      "/products/allure-plum-body.jpg"
    ],
    "is_new": false,
    "is_best_seller": true,
    "status": "active"
  },
  {
    "id": "alr_prod_032",
    "name": "Plum & Shea Cold-Process Artisan Bar Soap",
    "slug": "plum-shea-cold-process-artisan-bar-soap",
    "brand": "Allure Rituals",
    "category": "Bath, Body & Personal Care",
    "sub_category": "Body Care",
    "sku": "ALL-BAT-102",
    "description": "Small-batch whipped olive oil and shea bar scented with crushed fig, plum blossom, and cedar.",
    "ingredients": "Sodium Olivate, Butyrospermum Parkii Butter, Coconut Oil, Kaolin Clay, Parfum.",
    "how_to_use": "Lather between wet hands; store on a draining ceramic dish between rituals.",
    "price": 380,
    "sale_price": 0,
    "cost": 182,
    "stock": 32,
    "reserved": 0,
    "sold": 15,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All",
      "Dry"
    ],
    "concerns": [
      "Hydration"
    ],
    "variants": [
      "120g Bar"
    ],
    "rating": 5,
    "review_count": 57,
    "images": [
      "https://images.unsplash.com/photo-1589060040782-234fa4ee0b61?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1614806687007-2215a9db3b1c?auto=format&fit=crop&w=800&q=80",
      "/products/allure-plum-body.jpg"
    ],
    "is_new": false,
    "is_best_seller": false,
    "status": "active"
  },
  {
    "id": "alr_prod_033",
    "name": "Velvet Whipped Niacinamide Body Lotion",
    "slug": "velvet-whipped-niacinamide-body-lotion",
    "brand": "Allure Rituals",
    "category": "Bath, Body & Personal Care",
    "sub_category": "Body Care",
    "sku": "ALL-BAT-103",
    "description": "Fast-absorbing 5% niacinamide lotion with ceramides that brightens uneven tone and softens dry elbows.",
    "ingredients": "Aqua, Niacinamide, Shea Butter, Ceramide NP, Squalane, Rosa Damascena Oil.",
    "how_to_use": "Massage generously into towel-dried skin directly after showering.",
    "price": 890,
    "sale_price": 780,
    "cost": 427,
    "stock": 39,
    "reserved": 0,
    "sold": 26,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All"
    ],
    "concerns": [
      "Brightening",
      "Hydration"
    ],
    "variants": [
      "250ml"
    ],
    "rating": 4.7,
    "review_count": 66,
    "images": [
      "https://images.unsplash.com/photo-1597931752949-98c74b5b159f?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1632221522866-bf40bad1db53?auto=format&fit=crop&w=800&q=80",
      "/products/allure-plum-body.jpg"
    ],
    "is_new": true,
    "is_best_seller": true,
    "status": "active"
  },
  {
    "id": "alr_prod_034",
    "name": "Pink Sugar Body Polish & Botanical Deo",
    "slug": "pink-sugar-body-polish-botanical-deo",
    "brand": "Allure Rituals",
    "category": "Bath, Body & Personal Care",
    "sub_category": "Body Care",
    "sku": "ALL-BAT-104",
    "description": "Fine cane sugar exfoliating scrub paired with an aluminum-free niacinamide underarm serum deodorant.",
    "ingredients": "Sucrose, Sweet Almond Oil, Niacinamide, Mandelic Acid, Aloe Vera.",
    "how_to_use": "Buff damp body skin twice weekly with scrub; swipe deodorant onto clean, dry underarms daily.",
    "price": 860,
    "sale_price": 0,
    "cost": 413,
    "stock": 46,
    "reserved": 0,
    "sold": 37,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All",
      "Sensitive"
    ],
    "concerns": [
      "Brightening",
      "Sensitive Skin"
    ],
    "variants": [
      "Set"
    ],
    "rating": 4.8,
    "review_count": 75,
    "images": [
      "https://images.unsplash.com/photo-1790159192043-b38480f424bd?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1630060257277-dcf4ec31374c?auto=format&fit=crop&w=800&q=80",
      "/products/allure-plum-body.jpg"
    ],
    "is_new": false,
    "is_best_seller": false,
    "status": "active"
  },
  {
    "id": "alr_prod_035",
    "name": "Atelier Gel-Shine Breathable Nail Polish",
    "slug": "atelier-gel-shine-breathable-nail-polish",
    "brand": "Allure Rituals",
    "category": "Bath, Body & Personal Care",
    "sub_category": "Nail Care",
    "sku": "ALL-BAT-105",
    "description": "10-free high-gloss manicure lacquer with plumping gel finish in signature Allure sheer pink and plum hues.",
    "ingredients": "Butyl Acetate, Ethyl Acetate, Nitrocellulose, Adipic Acid Copolymer.",
    "how_to_use": "Apply two thin coats over base coat, allowing 2 minutes between layers.",
    "price": 420,
    "sale_price": 0,
    "cost": 202,
    "stock": 53,
    "reserved": 0,
    "sold": 48,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All"
    ],
    "concerns": [],
    "variants": [
      "Ballet Blush",
      "Plum Velvet",
      "Milky Sheer"
    ],
    "rating": 4.9,
    "review_count": 84,
    "images": [
      "https://images.unsplash.com/photo-1602585578130-c9076e09330d?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1616427592814-195c30c24ea3?auto=format&fit=crop&w=800&q=80",
      "/products/nail-care.jpg"
    ],
    "is_new": false,
    "is_best_seller": true,
    "status": "active"
  },
  {
    "id": "alr_prod_036",
    "name": "Glass Seal Base & Plumping Top Coat Duo",
    "slug": "glass-seal-base-plumping-top-coat-duo",
    "brand": "Allure Rituals",
    "category": "Bath, Body & Personal Care",
    "sub_category": "Nail Care",
    "sku": "ALL-BAT-106",
    "description": "Ridge-filling ridge base coat and UV-gloss quick-dry top coat for salon longevity at home.",
    "ingredients": "Ethyl Acetate, Butyl Acetate, Cellulose Acetate Butyrate, Vitamin E.",
    "how_to_use": "Start with 1 layer of Base Coat under color and seal with Plumping Top Coat.",
    "price": 680,
    "sale_price": 590,
    "cost": 326,
    "stock": 25,
    "reserved": 0,
    "sold": 59,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All"
    ],
    "concerns": [],
    "variants": [
      "2 x 12ml"
    ],
    "rating": 5,
    "review_count": 93,
    "images": [
      "https://images.unsplash.com/photo-1544816135-b44f18b3c5d6?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1667242197482-ffe672de74da?auto=format&fit=crop&w=800&q=80",
      "/products/nail-care.jpg"
    ],
    "is_new": true,
    "is_best_seller": false,
    "status": "active"
  },
  {
    "id": "alr_prod_037",
    "name": "Keratin Nail Strengthener & Aloe Remover",
    "slug": "keratin-nail-strengthener-aloe-remover",
    "brand": "Allure Rituals",
    "category": "Bath, Body & Personal Care",
    "sub_category": "Nail Care",
    "sku": "ALL-BAT-107",
    "description": "Botanical keratin nail hardener paired with conditioning acetone-free aloe polish remover.",
    "ingredients": "Aqua, Hydrolyzed Keratin, Panthenol, Aloe Barbadensis Leaf Extract, Vitamin E.",
    "how_to_use": "Remove old polish with aloe pad; brush strengthener onto bare nails 3 times weekly.",
    "price": 590,
    "sale_price": 0,
    "cost": 283,
    "stock": 32,
    "reserved": 0,
    "sold": 70,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All"
    ],
    "concerns": [],
    "variants": [
      "Duo"
    ],
    "rating": 4.7,
    "review_count": 102,
    "images": [
      "https://images.unsplash.com/photo-1710410815589-dd83514104d0?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1631730359585-38a4935cbec4?auto=format&fit=crop&w=800&q=80",
      "/products/nail-care.jpg"
    ],
    "is_new": false,
    "is_best_seller": false,
    "status": "active"
  },
  {
    "id": "alr_prod_038",
    "name": "La Vie En Plum Eau de Parfum",
    "slug": "la-vie-en-plum-eau-de-parfum",
    "brand": "Allure Parfums",
    "category": "Bath, Body & Personal Care",
    "sub_category": "Fragrance",
    "sku": "ALL-BAT-108",
    "description": "Our signature house scent: spiced lychee, velvet plum, Turkish rose, and warm cashmere musk.",
    "ingredients": "Alcohol Denat., Parfum, Aqua, Linalool, Limonene, Citronellol.",
    "how_to_use": "Mist onto pulse points—wrists, collarbone, and behind the ears.",
    "price": 2450,
    "sale_price": 2150,
    "cost": 1176,
    "stock": 39,
    "reserved": 0,
    "sold": 81,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All"
    ],
    "concerns": [],
    "variants": [
      "50ml",
      "15ml Travel Spray"
    ],
    "rating": 4.8,
    "review_count": 111,
    "images": [
      "https://images.unsplash.com/photo-1458538977777-0549b2370168?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1535683577427-740aaac4ec25?auto=format&fit=crop&w=800&q=80",
      "/products/allure-plum-body.jpg"
    ],
    "is_new": false,
    "is_best_seller": true,
    "status": "active"
  },
  {
    "id": "alr_prod_039",
    "name": "Soft Linen & Peony Silk Body Mist",
    "slug": "soft-linen-peony-silk-body-mist",
    "brand": "Allure Parfums",
    "category": "Bath, Body & Personal Care",
    "sub_category": "Fragrance",
    "sku": "ALL-BAT-109",
    "description": "Airy skin-softening fragrance mist blending white peony, pear blossom, and clean cotton.",
    "ingredients": "Alcohol Denat., Aqua, Glycerin, Parfum, Chamomile Extract.",
    "how_to_use": "Spritz generously over skin and hair throughout the day for a fresh refresh.",
    "price": 890,
    "sale_price": 0,
    "cost": 427,
    "stock": 46,
    "reserved": 0,
    "sold": 92,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All"
    ],
    "concerns": [],
    "variants": [
      "150ml"
    ],
    "rating": 4.9,
    "review_count": 120,
    "images": [
      "https://images.unsplash.com/photo-1543422655-ac1c6ca993ed?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1673040879068-eae7800898a7?auto=format&fit=crop&w=800&q=80",
      "/products/allure-plum-body.jpg"
    ],
    "is_new": true,
    "is_best_seller": false,
    "status": "active"
  },
  {
    "id": "alr_prod_040",
    "name": "Neroli & Bergamot Botanical Eau de Cologne",
    "slug": "neroli-bergamot-botanical-eau-de-cologne",
    "brand": "Allure Parfums",
    "category": "Bath, Body & Personal Care",
    "sub_category": "Fragrance",
    "sku": "ALL-BAT-110",
    "description": "Sun-drenched Mediterranean citrus cologne balanced with crisp neroli blossom and cedarwood.",
    "ingredients": "Alcohol Denat., Aqua, Citrus Aurantium Bergamia Oil, Parfum.",
    "how_to_use": "Splash or spray after your morning bath for bright, effortless elegance.",
    "price": 1290,
    "sale_price": 0,
    "cost": 619,
    "stock": 53,
    "reserved": 0,
    "sold": 18,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All"
    ],
    "concerns": [],
    "variants": [
      "100ml"
    ],
    "rating": 5,
    "review_count": 129,
    "images": [
      "https://images.unsplash.com/photo-1553699357-fdefb876c402?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1769625310883-6c87ed402d6f?auto=format&fit=crop&w=800&q=80",
      "/products/allure-plum-body.jpg"
    ],
    "is_new": false,
    "is_best_seller": false,
    "status": "active"
  },
  {
    "id": "alr_prod_041",
    "name": "Atelier 6-Piece Vegan Silk Brush Set",
    "slug": "atelier-6-piece-vegan-silk-brush-set",
    "brand": "Allure Tools",
    "category": "Tools & Accessories",
    "sub_category": "Application & Grooming",
    "sku": "ALL-TOO-101",
    "description": "Plush synthetic taklon bristles with rose-gold ferrules and cream lacquered handles in a travel pouch.",
    "ingredients": "Cruelty-Free Micro-Silk Synthetic Fibers, Recycled Aluminum Ferrules.",
    "how_to_use": "Use fluffy dome brush for powder/blush, angled brush for contour, and flat shader for lids.",
    "price": 1650,
    "sale_price": 1450,
    "cost": 792,
    "stock": 25,
    "reserved": 0,
    "sold": 29,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All",
      "Sensitive"
    ],
    "concerns": [],
    "variants": [
      "6-Piece + Pouch"
    ],
    "rating": 4.7,
    "review_count": 18,
    "images": [
      "https://images.unsplash.com/photo-1600228390270-970186129936?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1620464003286-a5b0d79f32c2?auto=format&fit=crop&w=800&q=80",
      "/products/allure-plum-tools.jpg"
    ],
    "is_new": false,
    "is_best_seller": true,
    "status": "active"
  },
  {
    "id": "alr_prod_042",
    "name": "Marshmallow Mochi Blending Sponge Trio",
    "slug": "marshmallow-mochi-blending-sponge-trio",
    "brand": "Allure Tools",
    "category": "Tools & Accessories",
    "sub_category": "Application & Grooming",
    "sku": "ALL-TOO-102",
    "description": "Latex-free hydrophilic foam sponges that double in size when damp for streak-free skin-like coverage.",
    "ingredients": "Non-Latex Hydrophilic Polyurethane.",
    "how_to_use": "Soak in water, squeeze dry in a towel, and bounce foundation seamlessly onto skin.",
    "price": 540,
    "sale_price": 0,
    "cost": 259,
    "stock": 32,
    "reserved": 0,
    "sold": 40,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All"
    ],
    "concerns": [],
    "variants": [
      "3-Pack Blush"
    ],
    "rating": 4.8,
    "review_count": 27,
    "images": [
      "https://images.unsplash.com/photo-1631214499995-468422da65d4?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1631120234265-83988f58b8af?auto=format&fit=crop&w=800&q=80",
      "/products/allure-plum-tools.jpg"
    ],
    "is_new": true,
    "is_best_seller": true,
    "status": "active"
  },
  {
    "id": "alr_prod_043",
    "name": "Ergonomic Rose-Gold Eyelash Curler",
    "slug": "ergonomic-rose-gold-eyelash-curler",
    "brand": "Allure Tools",
    "category": "Tools & Accessories",
    "sub_category": "Application & Grooming",
    "sku": "ALL-TOO-103",
    "description": "Pinch-free wide-curve stainless steel curler tailored for Asian almond eye shapes with 2 silicone refills.",
    "ingredients": "Stainless Steel, Medical-Grade Silicone Pad.",
    "how_to_use": "Hold gently at lash roots for 5 seconds before applying mascara.",
    "price": 490,
    "sale_price": 0,
    "cost": 235,
    "stock": 39,
    "reserved": 0,
    "sold": 51,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All"
    ],
    "concerns": [],
    "variants": [
      "Rose Gold"
    ],
    "rating": 4.9,
    "review_count": 36,
    "images": [
      "https://images.unsplash.com/photo-1590005298234-fdc7ff540468?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1663771780986-fda25253e9b8?auto=format&fit=crop&w=800&q=80",
      "/products/allure-plum-tools.jpg"
    ],
    "is_new": false,
    "is_best_seller": false,
    "status": "active"
  },
  {
    "id": "alr_prod_044",
    "name": "Handcrafted Acetate Wide-Tooth Detangling Comb",
    "slug": "handcrafted-acetate-wide-tooth-detangling-comb",
    "brand": "Allure Tools",
    "category": "Tools & Accessories",
    "sub_category": "Application & Grooming",
    "sku": "ALL-TOO-104",
    "description": "Anti-static tortoiseshell rose cellulose acetate comb that glides through conditioner-coated wet hair without breakage.",
    "ingredients": "Plant-Based Cellulose Acetate.",
    "how_to_use": "Start detangling from the tips and work upward in gentle sections.",
    "price": 450,
    "sale_price": 0,
    "cost": 216,
    "stock": 46,
    "reserved": 0,
    "sold": 62,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All"
    ],
    "concerns": [],
    "variants": [
      "Blush Tortoise"
    ],
    "rating": 5,
    "review_count": 45,
    "images": [
      "https://images.unsplash.com/photo-1635423759716-53ccaa71b3fa?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1691519966444-847fdfdbb6dc?auto=format&fit=crop&w=800&q=80",
      "/products/allure-plum-tools.jpg"
    ],
    "is_new": false,
    "is_best_seller": false,
    "status": "active"
  },
  {
    "id": "alr_prod_045",
    "name": "Precision Rose-Gold Brow & Dermaplane Razor Trio",
    "slug": "precision-rose-gold-brow-dermaplane-razor-trio",
    "brand": "Allure Tools",
    "category": "Tools & Accessories",
    "sub_category": "Application & Grooming",
    "sku": "ALL-TOO-105",
    "description": "Japanese micro-guard stainless blades that safely sweep away peach fuzz and tidy brow arches.",
    "ingredients": "Recycled Alloy Handle, Japanese Micro-Guard Stainless Steel.",
    "how_to_use": "Apply facial oil first and hold at a 45-degree angle with featherlight downward strokes.",
    "price": 390,
    "sale_price": 0,
    "cost": 187,
    "stock": 53,
    "reserved": 0,
    "sold": 73,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All",
      "Sensitive"
    ],
    "concerns": [
      "Sensitive Skin"
    ],
    "variants": [
      "3 Blades"
    ],
    "rating": 4.7,
    "review_count": 54,
    "images": [
      "https://images.unsplash.com/photo-1655217292529-863c684e248c?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1629261651616-00c3e07ca6e8?auto=format&fit=crop&w=800&q=80",
      "/products/allure-plum-tools.jpg"
    ],
    "is_new": false,
    "is_best_seller": false,
    "status": "active"
  },
  {
    "id": "alr_prod_046",
    "name": "Bohemian Crystal Tempered Glass Nail File",
    "slug": "bohemian-crystal-tempered-glass-nail-file",
    "brand": "Allure Tools",
    "category": "Tools & Accessories",
    "sub_category": "Application & Grooming",
    "sku": "ALL-TOO-106",
    "description": "Micro-etched Czech tempered glass file that seals keratin edges to prevent peeling and splitting.",
    "ingredients": "Tempered Float Glass.",
    "how_to_use": "File gently in smooth strokes; rinse under warm water after use.",
    "price": 360,
    "sale_price": 0,
    "cost": 173,
    "stock": 25,
    "reserved": 0,
    "sold": 84,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All"
    ],
    "concerns": [],
    "variants": [
      "Plum Ombre + Case"
    ],
    "rating": 4.8,
    "review_count": 63,
    "images": [
      "https://images.unsplash.com/photo-1663229050022-ac26de6f05d3?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1631730486784-5456119f69ae?auto=format&fit=crop&w=800&q=80",
      "/products/allure-plum-tools.jpg"
    ],
    "is_new": false,
    "is_best_seller": false,
    "status": "active"
  },
  {
    "id": "alr_prod_047",
    "name": "Cooling Rose Quartz Sculpting Roller & Gua Sha",
    "slug": "cooling-rose-quartz-sculpting-roller-gua-sha",
    "brand": "Allure Tools",
    "category": "Tools & Accessories",
    "sub_category": "Application & Grooming",
    "sku": "ALL-TOO-107",
    "description": "Authentic Brazilian rose quartz facial massage set that depuffs morning fluid and releases jaw tension.",
    "ingredients": "100% Natural Rose Quartz, Brass Silent Hardware.",
    "how_to_use": "Roll upward and outward over facial oil or sleeping mask for 3 minutes daily.",
    "price": 1250,
    "sale_price": 1090,
    "cost": 600,
    "stock": 32,
    "reserved": 0,
    "sold": 95,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All",
      "Sensitive"
    ],
    "concerns": [
      "Anti-aging",
      "Hydration"
    ],
    "variants": [
      "Gift Box Set"
    ],
    "rating": 4.9,
    "review_count": 72,
    "images": [
      "https://images.unsplash.com/photo-1773305676182-5f34519e11b6?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1665378764540-8aca31360df9?auto=format&fit=crop&w=800&q=80",
      "/products/allure-plum-tools.jpg"
    ],
    "is_new": false,
    "is_best_seller": true,
    "status": "active"
  },
  {
    "id": "alr_prod_048",
    "name": "Dense Cloud Kabuki Complexion Brush",
    "slug": "dense-cloud-kabuki-complexion-brush",
    "brand": "Allure Tools",
    "category": "Tools & Accessories",
    "sub_category": "Application & Grooming",
    "sku": "ALL-TOO-108",
    "description": "Flat-top angled buffing brush that blends liquid foundation and cream blush into an airbrushed veil.",
    "ingredients": "Ultra-Soft Synthetic Taklon Fibers.",
    "how_to_use": "Buff liquid or cream formulas in small circular motions.",
    "price": 680,
    "sale_price": 0,
    "cost": 326,
    "stock": 39,
    "reserved": 0,
    "sold": 21,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All"
    ],
    "concerns": [],
    "variants": [
      "Single Brush"
    ],
    "rating": 5,
    "review_count": 81,
    "images": [
      "https://images.unsplash.com/photo-1766239303199-b45e6bcdc901?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1616529484837-8bcdf9d1407b?auto=format&fit=crop&w=800&q=80",
      "/products/allure-plum-tools.jpg"
    ],
    "is_new": true,
    "is_best_seller": false,
    "status": "active"
  },
  {
    "id": "alr_prod_049",
    "name": "Slant-Tip Atelier Tweezers & Dual Brow Spoolie",
    "slug": "slant-tip-atelier-tweezers-dual-brow-spoolie",
    "brand": "Allure Tools",
    "category": "Tools & Accessories",
    "sub_category": "Application & Grooming",
    "sku": "ALL-TOO-109",
    "description": "Hand-calibrated stainless slant tweezers paired with a dense dual-ended brow brush and spoolie.",
    "ingredients": "Matte Plum Coated Stainless Steel.",
    "how_to_use": "Brush brows upward with spoolie before tweezing stray hairs in the direction of growth.",
    "price": 420,
    "sale_price": 0,
    "cost": 202,
    "stock": 46,
    "reserved": 0,
    "sold": 32,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All"
    ],
    "concerns": [],
    "variants": [
      "2-Piece Set"
    ],
    "rating": 4.7,
    "review_count": 90,
    "images": [
      "https://images.unsplash.com/photo-1735151225764-eac694642dbf?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1709477542170-f11ee7d471a0?auto=format&fit=crop&w=800&q=80",
      "/products/allure-plum-tools.jpg"
    ],
    "is_new": false,
    "is_best_seller": false,
    "status": "active"
  },
  {
    "id": "alr_prod_050",
    "name": "Mulberry Silk Spa Headband & Scrunchie Set",
    "slug": "mulberry-silk-spa-headband-scrunchie-set",
    "brand": "Allure Tools",
    "category": "Tools & Accessories",
    "sub_category": "Application & Grooming",
    "sku": "ALL-TOO-110",
    "description": "100% 22-momme mulberry silk cushioned cleansing headband and crease-free sleeping scrunchie in signature blush.",
    "ingredients": "100% Grade 6A Mulberry Silk.",
    "how_to_use": "Wear while cleansing or masking to protect hairline without tugging strands.",
    "price": 750,
    "sale_price": 0,
    "cost": 360,
    "stock": 53,
    "reserved": 0,
    "sold": 43,
    "damaged": 0,
    "returned": 0,
    "reorder_level": 10,
    "skin_types": [
      "All"
    ],
    "concerns": [],
    "variants": [
      "Blush Pink"
    ],
    "rating": 4.8,
    "review_count": 99,
    "images": [
      "https://images.unsplash.com/photo-1607237294774-e05acee4c47a?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1593243981773-084a87495415?auto=format&fit=crop&w=800&q=80",
      "/products/allure-plum-tools.jpg"
    ],
    "is_new": true,
    "is_best_seller": false,
    "status": "active"
  }
];
