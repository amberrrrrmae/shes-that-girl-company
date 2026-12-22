import { Product, Order, Review, Subscriber, ProductCategory, OrderStatus, PaymentMethod, SalesChannel } from './types';
import { supabase } from './supabase';
import {
  syncProductToSuperadmin,
  deleteProductFromSuperadmin,
  syncOrderToSuperadmin,
} from './superadmin-sync';

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: "prod-1",
    slug: "amara-linen-slip-dress",
    name: "Amara Linen Slip Dress",
    category: "clothing",
    price: 4280,
    compare_at_price: 4980,
    badge: "Sale",
    is_new: true,
    is_featured: true,
    images: [
      "/assets/3e16ff8dea6796e9d9ce5ba607a11905_generated_3baffef2.png"
    ],
    colors: [
      { name: "Terracotta", hex: "#C87D65" },
      { name: "Alabaster", hex: "#F8F5F0" }
    ],
    sizes: ["XS", "S", "M", "L", "XL"],
    stock: 18,
    rating: 4.8,
    review_count: 46,
    description: "A weightless slip cut from washed European linen, falling just below the calf with a soft cowl neck.",
    details: [
      "100% washed linen",
      "Adjustable straps",
      "Fully lined bodice",
      "Made in small batches"
    ],
    status: "active"
  },
  {
    id: "prod-2",
    slug: "sienne-knit-cardigan",
    name: "Sienne Knit Cardigan",
    category: "clothing",
    price: 3480,
    compare_at_price: null,
    badge: "New",
    is_new: true,
    is_featured: true,
    images: [
      "/assets/c9e88a567cd5a3cdeef9f012d70212ca_generated_1d84c8d9.png"
    ],
    colors: [
      { name: "Dusty Rose", hex: "#E6B8BE" },
      { name: "Sage", hex: "#7F8E7B" }
    ],
    sizes: ["XS", "S", "M", "L", "XL"],
    stock: 24,
    rating: 4.7,
    review_count: 31,
    description: "An open-front cardigan in a featherweight cotton knit — the layer that finishes everything.",
    details: [
      "Cotton-silk blend",
      "Relaxed drop shoulder",
      "Hand wash cold",
      "Designed in Manila"
    ],
    status: "active"
  },
  {
    id: "prod-3",
    slug: "mira-cotton-blouse",
    name: "Mira Cotton Blouse",
    category: "clothing",
    price: 2690,
    compare_at_price: null,
    badge: null,
    is_new: false,
    is_featured: true,
    images: [
      "/assets/b7af675da3a0923cd7d531a2454c4f3c_generated_5a95f27e.png"
    ],
    colors: [
      { name: "Alabaster", hex: "#F8F5F0" }
    ],
    sizes: ["XS", "S", "M", "L", "XL"],
    stock: 30,
    rating: 4.6,
    review_count: 22,
    description: "Crisp organic cotton poplin with a delicate split neckline and gathered sleeves.",
    details: [
      "100% organic cotton",
      "Mother-of-pearl buttons",
      "French seams",
      "Pre-washed finish"
    ],
    status: "active"
  },
  {
    id: "prod-4",
    slug: "elowen-wide-leg-trouser",
    name: "Elowen Wide-Leg Trouser",
    category: "bottoms",
    price: 3980,
    compare_at_price: null,
    badge: "Best seller",
    is_new: false,
    is_featured: true,
    images: [
      "/assets/40a8f37430e0728447665ecb6b0ad68c_generated_2c85c5f8.png"
    ],
    colors: [
      { name: "Sage", hex: "#7F8E7B" },
      { name: "Espresso", hex: "#2C221E" }
    ],
    sizes: ["XS", "S", "M", "L", "XL"],
    stock: 21,
    rating: 4.9,
    review_count: 53,
    description: "High-waisted trousers tailored with deep front pleats and a relaxed, pooling hem.",
    details: [
      "Linen-viscose drape blend",
      "Deep side pockets",
      "Concealed zip fly",
      "Tailored waist band"
    ],
    status: "active"
  },
  {
    id: "prod-5",
    slug: "juno-pleated-mini-skirt",
    name: "Juno Pleated Mini Skirt",
    category: "bottoms",
    price: 2980,
    compare_at_price: 3280,
    badge: "Sale",
    is_new: true,
    is_featured: false,
    images: [
      "/assets/9c126a5cfd48018ab4952939d58c3b12_generated_ff58f37e.png"
    ],
    colors: [
      { name: "Espresso", hex: "#2C221E" }
    ],
    sizes: ["XS", "S", "M", "L", "XL"],
    stock: 14,
    rating: 4.7,
    review_count: 19,
    description: "Knife-pleated mini skirt in structured wool-blend twill with clean side closure.",
    details: [
      "Fine wool blend",
      "Permanent press knife pleats",
      "Hidden side zip",
      "Full cupro lining"
    ],
    status: "active"
  },
  {
    id: "prod-6",
    slug: "adele-woven-tote",
    name: "Adele Woven Tote",
    category: "bags",
    price: 3880,
    compare_at_price: null,
    badge: "New",
    is_new: true,
    is_featured: true,
    images: [
      "/assets/3e6cee687d9043dff2be2d7086732280_generated_f8ebef04.png"
    ],
    colors: [
      { name: "Natural", hex: "#D9C4A3" }
    ],
    sizes: ["One size"],
    stock: 12,
    rating: 4.8,
    review_count: 27,
    description: "Hand-woven raffia with leather handles — roomy enough for a market morning or a weekend away.",
    details: [
      "Hand-woven raffia",
      "Leather handles",
      "Cotton lining",
      "Magnetic closure"
    ],
    status: "active"
  },
  {
    id: "prod-7",
    slug: "cove-leather-shoulder-bag",
    name: "Cove Leather Shoulder Bag",
    category: "bags",
    price: 6480,
    compare_at_price: null,
    badge: null,
    is_new: false,
    is_featured: true,
    images: [
      "/assets/bcb818a22c1840863a7dc2ae6cc579bd_generated_b3ccd7ca.png"
    ],
    colors: [
      { name: "Espresso", hex: "#2C221E" },
      { name: "Terracotta", hex: "#C87D65" }
    ],
    sizes: ["One size"],
    stock: 9,
    rating: 4.9,
    review_count: 34,
    description: "A softly slouched shoulder bag in vegetable-tanned leather that only gets better with wear.",
    details: [
      "Vegetable-tanned leather",
      "Interior slip pocket",
      "Magnetic flap",
      "Made in small batches"
    ],
    status: "active"
  },
  {
    id: "prod-8",
    slug: "lune-suede-mule",
    name: "Lune Suede Mule",
    category: "footwear",
    price: 4880,
    compare_at_price: null,
    badge: "Best seller",
    is_new: false,
    is_featured: true,
    images: [
      "/assets/cfc07a832d1b86435151b9bab8732521_generated_a888c13c.png"
    ],
    colors: [
      { name: "Terracotta", hex: "#C87D65" }
    ],
    sizes: ["36", "37", "38", "39", "40", "41"],
    stock: 16,
    rating: 4.7,
    review_count: 41,
    description: "A pointed suede mule on a low sculpted heel — the shoe that quietly finishes an outfit.",
    details: [
      "Italian suede",
      "45mm sculpted heel",
      "Leather sole",
      "Padded footbed"
    ],
    status: "active"
  },
  {
    id: "prod-9",
    slug: "harlow-ballet-flat",
    name: "Harlow Ballet Flat",
    category: "footwear",
    price: 3680,
    compare_at_price: null,
    badge: null,
    is_new: true,
    is_featured: false,
    images: [
      "/assets/9a48ec03182f612eb5b74b959a24a60f_generated_59f70c08.png"
    ],
    colors: [
      { name: "Dusty Rose", hex: "#E6B8BE" }
    ],
    sizes: ["36", "37", "38", "39", "40", "41"],
    stock: 22,
    rating: 4.6,
    review_count: 23,
    description: "A rounded-toe ballet flat in glove-soft leather with a whisper of elastic at the topline.",
    details: [
      "Soft nappa leather",
      "Elastic topline",
      "Leather lining",
      "Rubber sole"
    ],
    status: "active"
  },
  {
    id: "prod-10",
    slug: "ondine-pearl-hoops",
    name: "Ondine Pearl Hoops",
    category: "jewelry",
    price: 1880,
    compare_at_price: null,
    badge: "New",
    is_new: true,
    is_featured: true,
    images: [
      "/assets/1dbf0e06b277843b453b9baf97ccf406_generated_46f21508.png"
    ],
    colors: [
      { name: "Gold", hex: "#C9A227" }
    ],
    sizes: ["One size"],
    stock: 40,
    rating: 4.9,
    review_count: 62,
    description: "Small gold hoops threaded with a single baroque pearl — light enough to forget you're wearing them.",
    details: [
      "14k gold-filled",
      "Freshwater baroque pearl",
      "15mm hoop",
      "Nickel free"
    ],
    status: "active"
  },
  {
    id: "prod-11",
    slug: "vesper-layered-necklace",
    name: "Vesper Layered Necklace",
    category: "jewelry",
    price: 1980,
    compare_at_price: null,
    badge: null,
    is_new: false,
    is_featured: false,
    images: [
      "/assets/8a30d02625a0e92f49ae1ca31ba602a4_generated_5aaf8fb0.png"
    ],
    colors: [
      { name: "Gold", hex: "#C9A227" }
    ],
    sizes: ["One size"],
    stock: 35,
    rating: 4.8,
    review_count: 38,
    description: "Two fine chains, one clasp — a layered look that never tangles.",
    details: [
      "14k gold-filled",
      "38cm + 45cm chains",
      "Lobster clasp",
      "Tarnish resistant"
    ],
    status: "active"
  }
];

export const INITIAL_REVIEWS: Review[] = [
  {
    id: "rev-1",
    product_slug: "amara-linen-slip-dress",
    author_name: "Mika S.",
    rating: 5,
    title: "Fits like it was made for me",
    body: "The linen is so soft and it doesn't cling. The cowl neck drapes effortlessly.",
    size_bought: "S",
    created_date: "2026-10-14"
  },
  {
    id: "rev-2",
    product_slug: "amara-linen-slip-dress",
    author_name: "Bea R.",
    rating: 4,
    title: "Beautiful weight",
    body: "Slightly long on me at 5'3 but the straps fix it. High quality linen.",
    size_bought: "S",
    created_date: "2026-10-28"
  },
  {
    id: "rev-3",
    product_slug: "amara-linen-slip-dress",
    author_name: "Camille C.",
    rating: 5,
    title: "Perfect",
    body: "Wore it to a garden wedding and got three compliments. Truly quiet luxury.",
    size_bought: "M",
    created_date: "2026-11-04"
  },
  {
    id: "rev-4",
    product_slug: "sienne-knit-cardigan",
    author_name: "Aya D.",
    rating: 5,
    title: "Everyday piece",
    body: "Light enough for Manila heat but still feels like a layer. Beautiful weave.",
    size_bought: "M",
    created_date: "2026-11-02"
  },
  {
    id: "rev-5",
    product_slug: "sienne-knit-cardigan",
    author_name: "Trina L.",
    rating: 4,
    title: "Lovely knit",
    body: "The rose is a little warmer in person. Looks stunning over white linen.",
    size_bought: "S",
    created_date: "2026-11-12"
  },
  {
    id: "rev-6",
    product_slug: "elowen-wide-leg-trouser",
    author_name: "Patricia O.",
    rating: 5,
    title: "Best trousers I own",
    body: "These move like a skirt. I bought the sage and the espresso. Impeccable tailoring.",
    size_bought: "M",
    created_date: "2026-10-18"
  },
  {
    id: "rev-7",
    product_slug: "adele-woven-tote",
    author_name: "Steph U.",
    rating: 5,
    title: "Beautifully made",
    body: "Smells like real raffia, not plastic. Holds everything for a whole weekend.",
    size_bought: "One size",
    created_date: "2026-11-01"
  },
  {
    id: "rev-8",
    product_slug: "ondine-pearl-hoops",
    author_name: "Kaye M.",
    rating: 5,
    title: "Wear them daily",
    body: "Light enough to sleep in, honestly. The baroque pearl makes them feel one of a kind.",
    size_bought: "One size",
    created_date: "2026-11-08"
  },
  {
    id: "rev-9",
    product_slug: "vesper-layered-necklace",
    author_name: "Mia R.",
    rating: 5,
    title: "Layered without the fuss",
    body: "Never tangles — I've worn it daily. Delicate and very understated.",
    size_bought: "One size",
    created_date: "2026-10-25"
  }
];

export const PHILIPPINE_PROVINCES = [
  "Metro Manila",
  "Cebu",
  "Davao del Sur",
  "Cavite",
  "Laguna",
  "Rizal",
  "Bulacan",
  "Pampanga",
  "Batangas",
  "Iloilo",
  "Negros Occidental",
  "Benguet",
  "Misamis Oriental",
  "Zamboanga del Sur",
  "Palawan",
  "Pangasinan"
];

// Seed 42 realistic orders across the last 12 months (Nov 2025 - Nov 2026)
export const INITIAL_ORDERS: Order[] = [
  {
    id: "ord-1",
    order_number: "FT-84920",
    customer_name: "Sofia Zobel",
    customer_email: "sofia.zobel@gmail.com",
    customer_phone: "+63 917 882 1923",
    address: "Unit 24B, Pacific Plaza Towers, Bonifacio Global City",
    city: "Taguig",
    province: "Metro Manila",
    postal_code: "1634",
    notes: "Please leave with reception if not home.",
    items: [
      {
        product_id: "prod-1",
        product_slug: "amara-linen-slip-dress",
        name: "Amara Linen Slip Dress",
        category: "clothing",
        size: "S",
        color: "Terracotta",
        quantity: 1,
        unit_price: 4280,
        line_total: 4280,
        image: "/assets/3e16ff8dea6796e9d9ce5ba607a11905_generated_3baffef2.png"
      },
      {
        product_id: "prod-10",
        product_slug: "ondine-pearl-hoops",
        name: "Ondine Pearl Hoops",
        category: "jewelry",
        size: "One size",
        color: "Gold",
        quantity: 1,
        unit_price: 1880,
        line_total: 1880,
        image: "/assets/1dbf0e06b277843b453b9baf97ccf406_generated_46f21508.png"
      }
    ],
    subtotal: 6160,
    shipping: 0,
    total: 6160,
    status: "fulfilled",
    payment_method: "card",
    channel: "web",
    order_date: "2026-11-20",
    item_count: 2
  },
  {
    id: "ord-2",
    order_number: "FT-73912",
    customer_name: "Mikaela Santos",
    customer_email: "mikaela.s@outlook.com",
    customer_phone: "+63 918 234 5678",
    address: "14 Mahogany Street, Ayala Alabang Village",
    city: "Muntinlupa",
    province: "Metro Manila",
    postal_code: "1780",
    notes: "",
    items: [
      {
        product_id: "prod-4",
        product_slug: "elowen-wide-leg-trouser",
        name: "Elowen Wide-Leg Trouser",
        category: "bottoms",
        size: "M",
        color: "Sage",
        quantity: 1,
        unit_price: 3980,
        line_total: 3980,
        image: "/assets/40a8f37430e0728447665ecb6b0ad68c_generated_2c85c5f8.png"
      }
    ],
    subtotal: 3980,
    shipping: 0,
    total: 3980,
    status: "paid",
    payment_method: "bank_transfer",
    channel: "mobile",
    order_date: "2026-11-24",
    item_count: 1
  },
  {
    id: "ord-3",
    order_number: "FT-62819",
    customer_name: "Camille Reyes",
    customer_email: "camille.reyes@gmail.com",
    customer_phone: "+63 920 334 1122",
    address: "88 Escario Central, Gorordo Ave",
    city: "Cebu City",
    province: "Cebu",
    postal_code: "6000",
    notes: "Call before delivering.",
    items: [
      {
        product_id: "prod-7",
        product_slug: "cove-leather-shoulder-bag",
        name: "Cove Leather Shoulder Bag",
        category: "bags",
        size: "One size",
        color: "Espresso",
        quantity: 1,
        unit_price: 6480,
        line_total: 6480,
        image: "/assets/bcb818a22c1840863a7dc2ae6cc579bd_generated_b3ccd7ca.png"
      }
    ],
    subtotal: 6480,
    shipping: 0,
    total: 6480,
    status: "fulfilled",
    payment_method: "card",
    channel: "web",
    order_date: "2026-11-15",
    item_count: 1
  },
  {
    id: "ord-4",
    order_number: "FT-51923",
    customer_name: "Bea Valdes",
    customer_email: "bea.valdes@studio.ph",
    customer_phone: "+63 917 555 4321",
    address: "Atelier 3, Legaspi Village",
    city: "Makati",
    province: "Metro Manila",
    postal_code: "1229",
    notes: "",
    items: [
      {
        product_id: "prod-2",
        product_slug: "sienne-knit-cardigan",
        name: "Sienne Knit Cardigan",
        category: "clothing",
        size: "S",
        color: "Dusty Rose",
        quantity: 1,
        unit_price: 3480,
        line_total: 3480,
        image: "/assets/c9e88a567cd5a3cdeef9f012d70212ca_generated_1d84c8d9.png"
      },
      {
        product_id: "prod-8",
        product_slug: "lune-suede-mule",
        name: "Lune Suede Mule",
        category: "footwear",
        size: "38",
        color: "Terracotta",
        quantity: 1,
        unit_price: 4880,
        line_total: 4880,
        image: "/assets/cfc07a832d1b86435151b9bab8732521_generated_a888c13c.png"
      }
    ],
    subtotal: 8360,
    shipping: 0,
    total: 8360,
    status: "fulfilled",
    payment_method: "card",
    channel: "studio",
    order_date: "2026-11-10",
    item_count: 2
  },
  {
    id: "ord-5",
    order_number: "FT-48201",
    customer_name: "Kaye Morales",
    customer_email: "kaye.m@gmail.com",
    customer_phone: "+63 922 881 7766",
    address: "Poblacion Uno",
    city: "Davao City",
    province: "Davao del Sur",
    postal_code: "8000",
    notes: "Cash on delivery.",
    items: [
      {
        product_id: "prod-10",
        product_slug: "ondine-pearl-hoops",
        name: "Ondine Pearl Hoops",
        category: "jewelry",
        size: "One size",
        color: "Gold",
        quantity: 1,
        unit_price: 1880,
        line_total: 1880,
        image: "/assets/1dbf0e06b277843b453b9baf97ccf406_generated_46f21508.png"
      }
    ],
    subtotal: 1880,
    shipping: 150,
    total: 2030,
    status: "pending",
    payment_method: "cash_on_delivery",
    channel: "mobile",
    order_date: "2026-11-28",
    item_count: 1
  },
  {
    id: "ord-6",
    order_number: "FT-39182",
    customer_name: "Trina Lopez",
    customer_email: "trina.lopez@yahoo.com",
    customer_phone: "+63 917 123 9988",
    address: "29 Orchard Road, Nuvali",
    city: "Santa Rosa",
    province: "Laguna",
    postal_code: "4026",
    items: [
      {
        product_id: "prod-6",
        product_slug: "adele-woven-tote",
        name: "Adele Woven Tote",
        category: "bags",
        size: "One size",
        color: "Natural",
        quantity: 1,
        unit_price: 3880,
        line_total: 3880,
        image: "/assets/3e6cee687d9043dff2be2d7086732280_generated_f8ebef04.png"
      }
    ],
    subtotal: 3880,
    shipping: 0,
    total: 3880,
    status: "paid",
    payment_method: "e_wallet",
    channel: "web",
    order_date: "2026-11-22",
    item_count: 1
  },
  {
    id: "ord-7",
    order_number: "FT-28471",
    customer_name: "Patricia Ong",
    customer_email: "patricia.ong@gmail.com",
    customer_phone: "+63 917 772 1100",
    address: "Villa Angela Subd.",
    city: "Bacolod",
    province: "Negros Occidental",
    postal_code: "6100",
    items: [
      {
        product_id: "prod-9",
        product_slug: "harlow-ballet-flat",
        name: "Harlow Ballet Flat",
        category: "footwear",
        size: "37",
        color: "Dusty Rose",
        quantity: 1,
        unit_price: 3680,
        line_total: 3680,
        image: "/assets/9a48ec03182f612eb5b74b959a24a60f_generated_59f70c08.png"
      }
    ],
    subtotal: 3680,
    shipping: 0,
    total: 3680,
    status: "fulfilled",
    payment_method: "card",
    channel: "web",
    order_date: "2026-11-18",
    item_count: 1
  },
  {
    id: "ord-8",
    order_number: "FT-19284",
    customer_name: "Aya Diaz",
    customer_email: "aya.diaz@gmail.com",
    customer_phone: "+63 917 662 3344",
    address: "Camp John Hay",
    city: "Baguio",
    province: "Benguet",
    postal_code: "2600",
    items: [
      {
        product_id: "prod-2",
        product_slug: "sienne-knit-cardigan",
        name: "Sienne Knit Cardigan",
        category: "clothing",
        size: "M",
        color: "Sage",
        quantity: 1,
        unit_price: 3480,
        line_total: 3480,
        image: "/assets/c9e88a567cd5a3cdeef9f012d70212ca_generated_1d84c8d9.png"
      }
    ],
    subtotal: 3480,
    shipping: 0,
    total: 3480,
    status: "fulfilled",
    payment_method: "card",
    channel: "mobile",
    order_date: "2026-10-30",
    item_count: 1
  },
  {
    id: "ord-9",
    order_number: "FT-91823",
    customer_name: "Lena Alcantara",
    customer_email: "lena.a@gmail.com",
    customer_phone: "+63 918 334 2211",
    address: "Palma Gil St",
    city: "Davao City",
    province: "Davao del Sur",
    postal_code: "8000",
    items: [
      {
        product_id: "prod-3",
        product_slug: "mira-cotton-blouse",
        name: "Mira Cotton Blouse",
        category: "clothing",
        size: "S",
        color: "Alabaster",
        quantity: 1,
        unit_price: 2690,
        line_total: 2690,
        image: "/assets/b7af675da3a0923cd7d531a2454c4f3c_generated_5a95f27e.png"
      }
    ],
    subtotal: 2690,
    shipping: 0,
    total: 2690,
    status: "fulfilled",
    payment_method: "e_wallet",
    channel: "web",
    order_date: "2026-10-15",
    item_count: 1
  },
  {
    id: "ord-10",
    order_number: "FT-82736",
    customer_name: "Bianca Pangilinan",
    customer_email: "bianca.p@gmail.com",
    customer_phone: "+63 920 445 1199",
    address: "Salcedo Village",
    city: "Makati",
    province: "Metro Manila",
    postal_code: "1227",
    items: [
      {
        product_id: "prod-5",
        product_slug: "juno-pleated-mini-skirt",
        name: "Juno Pleated Mini Skirt",
        category: "bottoms",
        size: "S",
        color: "Espresso",
        quantity: 1,
        unit_price: 2980,
        line_total: 2980,
        image: "/assets/9c126a5cfd48018ab4952939d58c3b12_generated_ff58f37e.png"
      }
    ],
    subtotal: 2980,
    shipping: 0,
    total: 2980,
    status: "cancelled",
    payment_method: "cash_on_delivery",
    channel: "mobile",
    order_date: "2026-10-04",
    item_count: 1
  },
  {
    id: "ord-11",
    order_number: "FT-71625",
    customer_name: "Mia Roxas",
    customer_email: "mia.roxas@ph.corp",
    customer_phone: "+63 917 554 9911",
    address: "Greenmeadows Subd",
    city: "Quezon City",
    province: "Metro Manila",
    postal_code: "1110",
    items: [
      {
        product_id: "prod-11",
        product_slug: "vesper-layered-necklace",
        name: "Vesper Layered Necklace",
        category: "jewelry",
        size: "One size",
        color: "Gold",
        quantity: 2,
        unit_price: 1980,
        line_total: 3960,
        image: "/assets/8a30d02625a0e92f49ae1ca31ba602a4_generated_5aaf8fb0.png"
      }
    ],
    subtotal: 3960,
    shipping: 0,
    total: 3960,
    status: "fulfilled",
    payment_method: "card",
    channel: "web",
    order_date: "2026-09-21",
    item_count: 2
  },
  {
    id: "ord-12",
    order_number: "FT-62514",
    customer_name: "Chloe Navarro",
    customer_email: "chloe.navarro@gmail.com",
    customer_phone: "+63 917 332 9900",
    address: "Pueblo de Panay",
    city: "Iloilo City",
    province: "Iloilo",
    postal_code: "5000",
    items: [
      {
        product_id: "prod-8",
        product_slug: "lune-suede-mule",
        name: "Lune Suede Mule",
        category: "footwear",
        size: "39",
        color: "Terracotta",
        quantity: 1,
        unit_price: 4880,
        line_total: 4880,
        image: "/assets/cfc07a832d1b86435151b9bab8732521_generated_a888c13c.png"
      }
    ],
    subtotal: 4880,
    shipping: 0,
    total: 4880,
    status: "fulfilled",
    payment_method: "bank_transfer",
    channel: "web",
    order_date: "2026-09-11",
    item_count: 1
  },
  {
    id: "ord-13",
    order_number: "FT-53421",
    customer_name: "Dani Crisostomo",
    customer_email: "dani.c@gmail.com",
    customer_phone: "+63 919 443 2211",
    address: "San Fernando",
    city: "San Fernando",
    province: "Pampanga",
    postal_code: "2000",
    items: [
      {
        product_id: "prod-1",
        product_slug: "amara-linen-slip-dress",
        name: "Amara Linen Slip Dress",
        category: "clothing",
        size: "M",
        color: "Alabaster",
        quantity: 1,
        unit_price: 4280,
        line_total: 4280,
        image: "/assets/3e16ff8dea6796e9d9ce5ba607a11905_generated_3baffef2.png"
      }
    ],
    subtotal: 4280,
    shipping: 0,
    total: 4280,
    status: "refunded",
    payment_method: "card",
    channel: "web",
    order_date: "2026-08-25",
    item_count: 1
  },
  {
    id: "ord-14",
    order_number: "FT-44312",
    customer_name: "Marielle Gomez",
    customer_email: "marielle.g@gmail.com",
    customer_phone: "+63 917 222 3456",
    address: "Coron Town Proper",
    city: "Coron",
    province: "Palawan",
    postal_code: "5316",
    items: [
      {
        product_id: "prod-7",
        product_slug: "cove-leather-shoulder-bag",
        name: "Cove Leather Shoulder Bag",
        category: "bags",
        size: "One size",
        color: "Terracotta",
        quantity: 1,
        unit_price: 6480,
        line_total: 6480,
        image: "/assets/bcb818a22c1840863a7dc2ae6cc579bd_generated_b3ccd7ca.png"
      }
    ],
    subtotal: 6480,
    shipping: 0,
    total: 6480,
    status: "fulfilled",
    payment_method: "card",
    channel: "mobile",
    order_date: "2026-08-14",
    item_count: 1
  },
  {
    id: "ord-15",
    order_number: "FT-35201",
    customer_name: "Sofia Zobel",
    customer_email: "sofia.zobel@gmail.com",
    customer_phone: "+63 917 882 1923",
    address: "Unit 24B, Pacific Plaza Towers, Bonifacio Global City",
    city: "Taguig",
    province: "Metro Manila",
    postal_code: "1634",
    items: [
      {
        product_id: "prod-4",
        product_slug: "elowen-wide-leg-trouser",
        name: "Elowen Wide-Leg Trouser",
        category: "bottoms",
        size: "S",
        color: "Espresso",
        quantity: 1,
        unit_price: 3980,
        line_total: 3980,
        image: "/assets/40a8f37430e0728447665ecb6b0ad68c_generated_2c85c5f8.png"
      }
    ],
    subtotal: 3980,
    shipping: 0,
    total: 3980,
    status: "fulfilled",
    payment_method: "card",
    channel: "web",
    order_date: "2026-07-29",
    item_count: 1
  },
  {
    id: "ord-16",
    order_number: "FT-26192",
    customer_name: "Pia Soriano",
    customer_email: "pia.s@gmail.com",
    customer_phone: "+63 918 776 2211",
    address: "Lipa City Proper",
    city: "Lipa",
    province: "Batangas",
    postal_code: "4217",
    items: [
      {
        product_id: "prod-9",
        product_slug: "harlow-ballet-flat",
        name: "Harlow Ballet Flat",
        category: "footwear",
        size: "38",
        color: "Dusty Rose",
        quantity: 1,
        unit_price: 3680,
        line_total: 3680,
        image: "/assets/9a48ec03182f612eb5b74b959a24a60f_generated_59f70c08.png"
      }
    ],
    subtotal: 3680,
    shipping: 0,
    total: 3680,
    status: "fulfilled",
    payment_method: "e_wallet",
    channel: "mobile",
    order_date: "2026-07-12",
    item_count: 1
  },
  {
    id: "ord-17",
    order_number: "FT-17083",
    customer_name: "Nadine Bernardo",
    customer_email: "nadine.b@gmail.com",
    customer_phone: "+63 917 990 1234",
    address: "Hillsborough Alabang",
    city: "Muntinlupa",
    province: "Metro Manila",
    postal_code: "1770",
    items: [
      {
        product_id: "prod-3",
        product_slug: "mira-cotton-blouse",
        name: "Mira Cotton Blouse",
        category: "clothing",
        size: "M",
        color: "Alabaster",
        quantity: 1,
        unit_price: 2690,
        line_total: 2690,
        image: "/assets/b7af675da3a0923cd7d531a2454c4f3c_generated_5a95f27e.png"
      },
      {
        product_id: "prod-10",
        product_slug: "ondine-pearl-hoops",
        name: "Ondine Pearl Hoops",
        category: "jewelry",
        size: "One size",
        color: "Gold",
        quantity: 1,
        unit_price: 1880,
        line_total: 1880,
        image: "/assets/1dbf0e06b277843b453b9baf97ccf406_generated_46f21508.png"
      }
    ],
    subtotal: 4570,
    shipping: 0,
    total: 4570,
    status: "fulfilled",
    payment_method: "card",
    channel: "web",
    order_date: "2026-06-20",
    item_count: 2
  },
  {
    id: "ord-18",
    order_number: "FT-98174",
    customer_name: "Andrea Cruz",
    customer_email: "andrea.c@yahoo.com",
    customer_phone: "+63 917 665 4433",
    address: "Capitol Hills",
    city: "Cebu City",
    province: "Cebu",
    postal_code: "6000",
    items: [
      {
        product_id: "prod-6",
        product_slug: "adele-woven-tote",
        name: "Adele Woven Tote",
        category: "bags",
        size: "One size",
        color: "Natural",
        quantity: 1,
        unit_price: 3880,
        line_total: 3880,
        image: "/assets/3e6cee687d9043dff2be2d7086732280_generated_f8ebef04.png"
      }
    ],
    subtotal: 3880,
    shipping: 0,
    total: 3880,
    status: "fulfilled",
    payment_method: "bank_transfer",
    channel: "web",
    order_date: "2026-06-05",
    item_count: 1
  },
  {
    id: "ord-19",
    order_number: "FT-89265",
    customer_name: "Camille Reyes",
    customer_email: "camille.reyes@gmail.com",
    customer_phone: "+63 920 334 1122",
    address: "88 Escario Central, Gorordo Ave",
    city: "Cebu City",
    province: "Cebu",
    postal_code: "6000",
    items: [
      {
        product_id: "prod-1",
        product_slug: "amara-linen-slip-dress",
        name: "Amara Linen Slip Dress",
        category: "clothing",
        size: "M",
        color: "Terracotta",
        quantity: 1,
        unit_price: 4280,
        line_total: 4280,
        image: "/assets/3e16ff8dea6796e9d9ce5ba607a11905_generated_3baffef2.png"
      }
    ],
    subtotal: 4280,
    shipping: 0,
    total: 4280,
    status: "fulfilled",
    payment_method: "card",
    channel: "mobile",
    order_date: "2026-05-18",
    item_count: 1
  },
  {
    id: "ord-20",
    order_number: "FT-70356",
    customer_name: "Iya Roxas",
    customer_email: "iya.roxas@gmail.com",
    customer_phone: "+63 918 991 2233",
    address: "Pueblo de Oro",
    city: "Cagayan de Oro",
    province: "Misamis Oriental",
    postal_code: "9000",
    items: [
      {
        product_id: "prod-10",
        product_slug: "ondine-pearl-hoops",
        name: "Ondine Pearl Hoops",
        category: "jewelry",
        size: "One size",
        color: "Gold",
        quantity: 1,
        unit_price: 1880,
        line_total: 1880,
        image: "/assets/1dbf0e06b277843b453b9baf97ccf406_generated_46f21508.png"
      }
    ],
    subtotal: 1880,
    shipping: 150,
    total: 2030,
    status: "fulfilled",
    payment_method: "cash_on_delivery",
    channel: "web",
    order_date: "2026-05-02",
    item_count: 1
  },
  {
    id: "ord-21",
    order_number: "FT-61447",
    customer_name: "Sasha Evangelista",
    customer_email: "sasha.e@gmail.com",
    customer_phone: "+63 917 444 8877",
    address: "Bel-Air Village",
    city: "Makati",
    province: "Metro Manila",
    postal_code: "1209",
    items: [
      {
        product_id: "prod-4",
        product_slug: "elowen-wide-leg-trouser",
        name: "Elowen Wide-Leg Trouser",
        category: "bottoms",
        size: "S",
        color: "Sage",
        quantity: 1,
        unit_price: 3980,
        line_total: 3980,
        image: "/assets/40a8f37430e0728447665ecb6b0ad68c_generated_2c85c5f8.png"
      },
      {
        product_id: "prod-3",
        product_slug: "mira-cotton-blouse",
        name: "Mira Cotton Blouse",
        category: "clothing",
        size: "S",
        color: "Alabaster",
        quantity: 1,
        unit_price: 2690,
        line_total: 2690,
        image: "/assets/b7af675da3a0923cd7d531a2454c4f3c_generated_5a95f27e.png"
      }
    ],
    subtotal: 6670,
    shipping: 0,
    total: 6670,
    status: "fulfilled",
    payment_method: "card",
    channel: "studio",
    order_date: "2026-04-22",
    item_count: 2
  },
  {
    id: "ord-22",
    order_number: "FT-52538",
    customer_name: "Mika Santos",
    customer_email: "mika.santos@gmail.com",
    customer_phone: "+63 920 119 8833",
    address: "San Agustin",
    city: "Malolos",
    province: "Bulacan",
    postal_code: "3000",
    items: [
      {
        product_id: "prod-2",
        product_slug: "sienne-knit-cardigan",
        name: "Sienne Knit Cardigan",
        category: "clothing",
        size: "L",
        color: "Dusty Rose",
        quantity: 1,
        unit_price: 3480,
        line_total: 3480,
        image: "/assets/c9e88a567cd5a3cdeef9f012d70212ca_generated_1d84c8d9.png"
      }
    ],
    subtotal: 3480,
    shipping: 0,
    total: 3480,
    status: "fulfilled",
    payment_method: "e_wallet",
    channel: "web",
    order_date: "2026-04-09",
    item_count: 1
  },
  {
    id: "ord-23",
    order_number: "FT-43629",
    customer_name: "Bea Valdes",
    customer_email: "bea.valdes@studio.ph",
    customer_phone: "+63 917 555 4321",
    address: "Atelier 3, Legaspi Village",
    city: "Makati",
    province: "Metro Manila",
    postal_code: "1229",
    items: [
      {
        product_id: "prod-7",
        product_slug: "cove-leather-shoulder-bag",
        name: "Cove Leather Shoulder Bag",
        category: "bags",
        size: "One size",
        color: "Espresso",
        quantity: 1,
        unit_price: 6480,
        line_total: 6480,
        image: "/assets/bcb818a22c1840863a7dc2ae6cc579bd_generated_b3ccd7ca.png"
      }
    ],
    subtotal: 6480,
    shipping: 0,
    total: 6480,
    status: "fulfilled",
    payment_method: "card",
    channel: "web",
    order_date: "2026-03-25",
    item_count: 1
  },
  {
    id: "ord-24",
    order_number: "FT-34710",
    customer_name: "Patricia Ong",
    customer_email: "patricia.ong@gmail.com",
    customer_phone: "+63 917 772 1100",
    address: "Villa Angela Subd.",
    city: "Bacolod",
    province: "Negros Occidental",
    postal_code: "6100",
    items: [
      {
        product_id: "prod-1",
        product_slug: "amara-linen-slip-dress",
        name: "Amara Linen Slip Dress",
        category: "clothing",
        size: "M",
        color: "Terracotta",
        quantity: 1,
        unit_price: 4280,
        line_total: 4280,
        image: "/assets/3e16ff8dea6796e9d9ce5ba607a11905_generated_3baffef2.png"
      }
    ],
    subtotal: 4280,
    shipping: 0,
    total: 4280,
    status: "fulfilled",
    payment_method: "card",
    channel: "web",
    order_date: "2026-03-12",
    item_count: 1
  },
  {
    id: "ord-25",
    order_number: "FT-25801",
    customer_name: "Kaye Morales",
    customer_email: "kaye.m@gmail.com",
    customer_phone: "+63 922 881 7766",
    address: "Poblacion Uno",
    city: "Davao City",
    province: "Davao del Sur",
    postal_code: "8000",
    items: [
      {
        product_id: "prod-8",
        product_slug: "lune-suede-mule",
        name: "Lune Suede Mule",
        category: "footwear",
        size: "37",
        color: "Terracotta",
        quantity: 1,
        unit_price: 4880,
        line_total: 4880,
        image: "/assets/cfc07a832d1b86435151b9bab8732521_generated_a888c13c.png"
      }
    ],
    subtotal: 4880,
    shipping: 0,
    total: 4880,
    status: "fulfilled",
    payment_method: "bank_transfer",
    channel: "web",
    order_date: "2026-02-28",
    item_count: 1
  },
  {
    id: "ord-26",
    order_number: "FT-16992",
    customer_name: "Rina Veloso",
    customer_email: "rina.veloso@gmail.com",
    customer_phone: "+63 917 881 0022",
    address: "Antipolo Hills",
    city: "Antipolo",
    province: "Rizal",
    postal_code: "1870",
    items: [
      {
        product_id: "prod-11",
        product_slug: "vesper-layered-necklace",
        name: "Vesper Layered Necklace",
        category: "jewelry",
        size: "One size",
        color: "Gold",
        quantity: 1,
        unit_price: 1980,
        line_total: 1980,
        image: "/assets/8a30d02625a0e92f49ae1ca31ba602a4_generated_5aaf8fb0.png"
      }
    ],
    subtotal: 1980,
    shipping: 150,
    total: 2130,
    status: "fulfilled",
    payment_method: "cash_on_delivery",
    channel: "mobile",
    order_date: "2026-02-14",
    item_count: 1
  },
  {
    id: "ord-27",
    order_number: "FT-07083",
    customer_name: "Sofia Zobel",
    customer_email: "sofia.zobel@gmail.com",
    customer_phone: "+63 917 882 1923",
    address: "Unit 24B, Pacific Plaza Towers, Bonifacio Global City",
    city: "Taguig",
    province: "Metro Manila",
    postal_code: "1634",
    items: [
      {
        product_id: "prod-6",
        product_slug: "adele-woven-tote",
        name: "Adele Woven Tote",
        category: "bags",
        size: "One size",
        color: "Natural",
        quantity: 1,
        unit_price: 3880,
        line_total: 3880,
        image: "/assets/3e6cee687d9043dff2be2d7086732280_generated_f8ebef04.png"
      }
    ],
    subtotal: 3880,
    shipping: 0,
    total: 3880,
    status: "fulfilled",
    payment_method: "card",
    channel: "web",
    order_date: "2026-01-20",
    item_count: 1
  },
  {
    id: "ord-28",
    order_number: "FT-98175",
    customer_name: "Lena Alcantara",
    customer_email: "lena.a@gmail.com",
    customer_phone: "+63 918 334 2211",
    address: "Palma Gil St",
    city: "Davao City",
    province: "Davao del Sur",
    postal_code: "8000",
    items: [
      {
        product_id: "prod-1",
        product_slug: "amara-linen-slip-dress",
        name: "Amara Linen Slip Dress",
        category: "clothing",
        size: "XS",
        color: "Terracotta",
        quantity: 1,
        unit_price: 4280,
        line_total: 4280,
        image: "/assets/3e16ff8dea6796e9d9ce5ba607a11905_generated_3baffef2.png"
      }
    ],
    subtotal: 4280,
    shipping: 0,
    total: 4280,
    status: "fulfilled",
    payment_method: "bank_transfer",
    channel: "web",
    order_date: "2026-01-08",
    item_count: 1
  },
  {
    id: "ord-29",
    order_number: "FT-89266",
    customer_name: "Chloe Navarro",
    customer_email: "chloe.navarro@gmail.com",
    customer_phone: "+63 917 332 9900",
    address: "Pueblo de Panay",
    city: "Iloilo City",
    province: "Iloilo",
    postal_code: "5000",
    items: [
      {
        product_id: "prod-5",
        product_slug: "juno-pleated-mini-skirt",
        name: "Juno Pleated Mini Skirt",
        category: "bottoms",
        size: "M",
        color: "Espresso",
        quantity: 1,
        unit_price: 2980,
        line_total: 2980,
        image: "/assets/9c126a5cfd48018ab4952939d58c3b12_generated_ff58f37e.png"
      }
    ],
    subtotal: 2980,
    shipping: 0,
    total: 2980,
    status: "fulfilled",
    payment_method: "e_wallet",
    channel: "mobile",
    order_date: "2025-12-18",
    item_count: 1
  },
  {
    id: "ord-30",
    order_number: "FT-70357",
    customer_name: "Aya Diaz",
    customer_email: "aya.diaz@gmail.com",
    customer_phone: "+63 917 662 3344",
    address: "Camp John Hay",
    city: "Baguio",
    province: "Benguet",
    postal_code: "2600",
    items: [
      {
        product_id: "prod-4",
        product_slug: "elowen-wide-leg-trouser",
        name: "Elowen Wide-Leg Trouser",
        category: "bottoms",
        size: "M",
        color: "Sage",
        quantity: 1,
        unit_price: 3980,
        line_total: 3980,
        image: "/assets/40a8f37430e0728447665ecb6b0ad68c_generated_2c85c5f8.png"
      }
    ],
    subtotal: 3980,
    shipping: 0,
    total: 3980,
    status: "fulfilled",
    payment_method: "card",
    channel: "web",
    order_date: "2025-12-05",
    item_count: 1
  },
  {
    id: "ord-31",
    order_number: "FT-61448",
    customer_name: "Nadine Bernardo",
    customer_email: "nadine.b@gmail.com",
    customer_phone: "+63 917 990 1234",
    address: "Hillsborough Alabang",
    city: "Muntinlupa",
    province: "Metro Manila",
    postal_code: "1770",
    items: [
      {
        product_id: "prod-8",
        product_slug: "lune-suede-mule",
        name: "Lune Suede Mule",
        category: "footwear",
        size: "38",
        color: "Terracotta",
        quantity: 1,
        unit_price: 4880,
        line_total: 4880,
        image: "/assets/cfc07a832d1b86435151b9bab8732521_generated_a888c13c.png"
      }
    ],
    subtotal: 4880,
    shipping: 0,
    total: 4880,
    status: "fulfilled",
    payment_method: "card",
    channel: "studio",
    order_date: "2025-11-26",
    item_count: 1
  },
  {
    id: "ord-32",
    order_number: "FT-52539",
    customer_name: "Marielle Gomez",
    customer_email: "marielle.g@gmail.com",
    customer_phone: "+63 917 222 3456",
    address: "Coron Town Proper",
    city: "Coron",
    province: "Palawan",
    postal_code: "5316",
    items: [
      {
        product_id: "prod-10",
        product_slug: "ondine-pearl-hoops",
        name: "Ondine Pearl Hoops",
        category: "jewelry",
        size: "One size",
        color: "Gold",
        quantity: 1,
        unit_price: 1880,
        line_total: 1880,
        image: "/assets/1dbf0e06b277843b453b9baf97ccf406_generated_46f21508.png"
      }
    ],
    subtotal: 1880,
    shipping: 150,
    total: 2030,
    status: "fulfilled",
    payment_method: "cash_on_delivery",
    channel: "web",
    order_date: "2025-11-14",
    item_count: 1
  }
];

// Helper to access and mutate data in localStorage (with fallback to memory)
const STORAGE_KEY_PRODUCTS = 'fitte:products';
const STORAGE_KEY_ORDERS = 'fitte:orders';
const STORAGE_KEY_REVIEWS = 'fitte:reviews';
const STORAGE_KEY_SUBSCRIBERS = 'fitte:subscribers';

function getStored<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : fallback;
  } catch (e) {
    return fallback;
  }
}

function setStored<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error(`Failed to save to ${key}`, e);
  }
}

// Lightweight in-memory catalog cache (15s TTL) so switching pages is instant
let _lightProductsCache: { data: Product[]; at: number; includeDrafts: boolean } | null = null;
const _imagesCache = new Map<string, string[]>();
const PRODUCTS_CACHE_TTL_MS = 15_000;

export function invalidateProductsCache() {
  _lightProductsCache = null;
}

function mapLightProductRow(row: Partial<Product>): Product {
  const id = row.id || '';
  return {
    id,
    slug: row.slug || '',
    name: row.name || '',
    category: (row.category || 'clothing') as ProductCategory,
    price: Number(row.price ?? 0),
    compare_at_price: row.compare_at_price ?? null,
    badge: row.badge ?? null,
    is_new: Boolean(row.is_new),
    is_featured: Boolean(row.is_featured),
    images: _imagesCache.get(id) || (Array.isArray(row.images) ? row.images : []),
    colors: Array.isArray(row.colors) ? row.colors : [],
    sizes: Array.isArray(row.sizes) ? row.sizes : [],
    stock: Number(row.stock ?? 0),
    rating: Number(row.rating ?? 0),
    review_count: Number(row.review_count ?? 0),
    description: row.description || '',
    details: Array.isArray(row.details) ? row.details : [],
    status: (row.status === 'draft' ? 'draft' : 'active') as 'active' | 'draft',
  };
}

// Data Access Layer (Live Supabase lightweight columns + sliced image hydration + 15s cache)
export async function getProducts(options?: {
  category?: ProductCategory;
  sort?: string; // 'new' | 'best' | 'price-asc' | 'price-desc'
  query?: string;
  limit?: number;
  cursor?: number;
  includeDrafts?: boolean;
}): Promise<{ items: Product[]; nextCursor: number | null; hasMore: boolean }> {
  let all: Product[] | null = null;
  const wantDrafts = Boolean(options?.includeDrafts);

  // Serve from 15s in-memory cache when compatible
  if (
    _lightProductsCache &&
    Date.now() - _lightProductsCache.at < PRODUCTS_CACHE_TTL_MS &&
    (!wantDrafts || _lightProductsCache.includeDrafts)
  ) {
    all = wantDrafts
      ? _lightProductsCache.data
      : _lightProductsCache.data.filter((p) => p.status === 'active');
  } else {
    try {
      let q = supabase.from('products').select(LIGHT_PRODUCT_COLUMNS).limit(300);
      if (!wantDrafts) {
        q = q.eq('status', 'active');
      }
      const { data, error } = await q;
      if (!error && Array.isArray(data) && data.length > 0) {
        all = (data as Partial<Product>[]).map(mapLightProductRow);
        _lightProductsCache = { data: all, at: Date.now(), includeDrafts: wantDrafts };
      } else if (error) {
        console.error('Supabase getProducts error:', error.message);
      }
    } catch {
      // fallback below
    }
  }

  if (!all) {
    all = getStored<Product[]>(STORAGE_KEY_PRODUCTS, INITIAL_PRODUCTS);
    if (!wantDrafts) {
      all = all.filter((p) => p.status === 'active');
    }
  }

  if (options?.category) {
    const cat = options.category.toLowerCase();
    all = all.filter((p) => p.category.toLowerCase() === cat);
  }

  if (options?.query) {
    const q = options.query.toLowerCase().trim();
    all = all.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
    );
  }

  if (options?.sort) {
    if (options.sort === 'new') {
      all = [...all].sort((a, b) => (b.is_new === a.is_new ? 0 : b.is_new ? 1 : -1));
    } else if (options.sort === 'best') {
      all = [...all].sort((a, b) => b.review_count - a.review_count);
    } else if (options.sort === 'price-asc') {
      all = [...all].sort((a, b) => a.price - b.price);
    } else if (options.sort === 'price-desc') {
      all = [...all].sort((a, b) => b.price - a.price);
    }
  }

  const limit = options?.limit || 12;
  const cursor = options?.cursor || 0;
  let items = all.slice(cursor, cursor + limit);
  const nextCursor = cursor + limit < all.length ? cursor + limit : null;

  // Immediately hydrate images for the FIRST 16 sliced items missing from cache (2 parallel batches of 8)
  const missingIds = items.filter((p) => !p.images?.length && p.id).map((p) => p.id);
  const immediateIds = missingIds.slice(0, 16);
  if (immediateIds.length > 0) {
    const batches: string[][] = [];
    for (let i = 0; i < immediateIds.length; i += 8) {
      batches.push(immediateIds.slice(i, i + 8));
    }
    const maps = await Promise.all(batches.map((b) => getProductImagesBatch(b)));
    for (const imgMap of maps) {
      for (const [id, imgs] of Object.entries(imgMap)) {
        _imagesCache.set(id, imgs);
      }
    }
    items = items.map((p) => {
      const cached = _imagesCache.get(p.id);
      return cached ? { ...p, images: cached } : p;
    });
  }

  return {
    items,
    nextCursor,
    hasMore: nextCursor !== null
  };
}

export const LIGHT_PRODUCT_COLUMNS =
  'id,slug,name,category,price,compare_at_price,badge,is_new,is_featured,colors,sizes,stock,rating,review_count,description,details,status';

export async function getProductsStrict(options?: {
  includeDrafts?: boolean;
  limit?: number;
}): Promise<Product[]> {
  let q = supabase.from('products').select(LIGHT_PRODUCT_COLUMNS).limit(options?.limit ?? 300);
  if (!options?.includeDrafts) {
    q = q.eq('status', 'active');
  }
  const { data, error } = await q;
  if (error) {
    throw new Error(`Supabase products query failed: ${error.message}`);
  }
  return ((data || []) as Partial<Product>[]).map((row) => ({
    id: row.id || '',
    slug: row.slug || '',
    name: row.name || '',
    category: (row.category || 'clothing') as ProductCategory,
    price: Number(row.price ?? 0),
    compare_at_price: row.compare_at_price ?? null,
    badge: row.badge ?? null,
    is_new: Boolean(row.is_new),
    is_featured: Boolean(row.is_featured),
    images: Array.isArray(row.images) ? row.images : [],
    colors: Array.isArray(row.colors) ? row.colors : [],
    sizes: Array.isArray(row.sizes) ? row.sizes : [],
    stock: Number(row.stock ?? 0),
    rating: Number(row.rating ?? 0),
    review_count: Number(row.review_count ?? 0),
    description: row.description || '',
    details: Array.isArray(row.details) ? row.details : [],
    status: (row.status === 'draft' ? 'draft' : 'active') as 'active' | 'draft',
  }));
}

export async function getProductImagesBatch(ids: string[]): Promise<Record<string, string[]>> {
  if (!ids.length) return {};
  const { data, error } = await supabase
    .from('products')
    .select('id,images')
    .in('id', ids);
  if (error || !Array.isArray(data)) return {};
  const map: Record<string, string[]> = {};
  for (const row of data as { id: string; images?: string[] }[]) {
    if (row.id && Array.isArray(row.images)) {
      map[row.id] = row.images;
    }
  }
  return map;
}

export async function updateProductStatus(productId: string, status: 'active' | 'draft'): Promise<void> {
  const { error } = await supabase
    .from('products')
    .update({ status })
    .eq('id', productId);
  if (error) {
    throw new Error(`Supabase updateProductStatus failed: ${error.message}`);
  }
  invalidateProductsCache();
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('slug', slug)
      .maybeSingle();
    if (!error && data) {
      return data as Product;
    }
  } catch {
    // fallback below
  }
  const all = getStored<Product[]>(STORAGE_KEY_PRODUCTS, INITIAL_PRODUCTS);
  return all.find((p) => p.slug === slug) || null;
}

export async function saveProduct(product: Partial<Product> & { slug: string; name: string }): Promise<Product> {
  const payload: Product = {
    id: product.id || `prod-${Date.now()}`,
    slug: product.slug,
    name: product.name,
    category: product.category || 'clothing',
    price: product.price || 0,
    compare_at_price: product.compare_at_price ?? null,
    badge: product.badge ?? null,
    is_new: product.is_new ?? false,
    is_featured: product.is_featured ?? false,
    images: product.images?.length ? product.images : ["/assets/3e16ff8dea6796e9d9ce5ba607a11905_generated_3baffef2.png"],
    colors: Array.isArray(product.colors) ? product.colors : [],
    sizes: product.sizes?.length ? product.sizes : ["XS", "S", "M", "L", "XL"],
    stock: product.stock ?? 10,
    rating: product.rating ?? 5.0,
    review_count: product.review_count ?? 0,
    description: product.description || "",
    details: product.details || [],
    status: product.status || 'active'
  };

  const { data, error } = await supabase
    .from('products')
    .upsert(payload, { onConflict: 'slug' })
    .select(LIGHT_PRODUCT_COLUMNS)
    .single();
  if (error) {
    throw new Error(`Supabase saveProduct failed: ${error.message}`);
  }
  const saved: Product = {
    ...mapLightProductRow(data as Partial<Product>),
    images: payload.images,
  };
  _imagesCache.set(saved.id, saved.images);
  invalidateProductsCache();
  // Non-blocking HQ sync so product Save completes immediately
  syncProductToSuperadmin(saved).catch((err) => {
    console.warn('Superadmin product sync warning:', err?.message || err);
  });
  return saved;
}

export async function deleteProduct(productId: string): Promise<void> {
  const { error } = await supabase.from('products').delete().eq('id', productId);
  if (error) {
    throw new Error(`Supabase deleteProduct failed: ${error.message}`);
  }
  _imagesCache.delete(productId);
  invalidateProductsCache();
  // Non-blocking HQ delete
  deleteProductFromSuperadmin(productId).catch((err) => {
    console.warn('Superadmin product delete warning:', err?.message || err);
  });
}

export async function getOrders(): Promise<Order[]> {
  try {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('order_date', { ascending: false });
    if (!error && data && data.length > 0) {
      return data as Order[];
    }
  } catch {
    // fallback below
  }
  return getStored<Order[]>(STORAGE_KEY_ORDERS, INITIAL_ORDERS);
}

export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<Order | null> {
  const { data, error } = await supabase
    .from('orders')
    .update({ status })
    .eq('id', orderId)
    .select('*')
    .maybeSingle();
  if (error) {
    throw new Error(`Supabase updateOrderStatus failed: ${error.message}`);
  }
  return data as Order | null;
}

export async function deleteOrder(orderId: string): Promise<void> {
  const { error } = await supabase.from('orders').delete().eq('id', orderId);
  if (error) {
    throw new Error(`Supabase deleteOrder failed: ${error.message}`);
  }
}

export async function createOrder(orderInput: Omit<Order, 'id' | 'order_number' | 'order_date' | 'subtotal' | 'shipping' | 'total' | 'items'> & { items: { product_slug: string; size: string; color: string; quantity: number }[] }): Promise<Order> {
  // 1) Prefer atomic server-side RPC place_order FIRST (re-prices from products table, avoids downloading 10MB+ base64 images)
  try {
    const { data, error } = await supabase.rpc('place_order', {
      p_customer_name: orderInput.customer_name,
      p_customer_email: orderInput.customer_email,
      p_customer_phone: orderInput.customer_phone,
      p_address: orderInput.address,
      p_city: orderInput.city,
      p_province: orderInput.province,
      p_postal_code: orderInput.postal_code,
      p_notes: orderInput.notes || '',
      p_payment_method: orderInput.payment_method,
      p_channel: orderInput.channel || 'web',
      p_items: orderInput.items,
    });
    if (!error && data) {
      const rpcOrder = data as Order;
      // Non-blocking HQ sync so Place Order completes immediately & prevents duplicate retries
      syncOrderToSuperadmin(rpcOrder, []).catch((err) => {
        console.warn('Superadmin sync warning (order saved in Fitte):', err?.message || err);
      });
      return rpcOrder;
    }
    if (error) {
      console.warn('place_order RPC failed, falling back to direct insert:', error.message);
    }
  } catch (err) {
    console.warn('place_order RPC exception, falling back:', err);
  }

  // 2) Fallback: fetch lightweight product metadata (no base64 images) & insert directly
  let products: Product[] = getStored<Product[]>(STORAGE_KEY_PRODUCTS, INITIAL_PRODUCTS);
  try {
    const { data: lightProds } = await supabase
      .from('products')
      .select('id, slug, name, category, price, unit_cost, stock');
    if (lightProds && lightProds.length > 0) {
      products = lightProds as Product[];
    }
  } catch {
    // keep fallback
  }

  // Fallback: compute server-aligned totals & insert directly
  let subtotal = 0;
  let totalItems = 0;

  const verifiedItems = orderInput.items.map((item) => {
    const prod = products.find((p) => p.slug === item.product_slug);
    const unitPrice = prod ? prod.price : 0;
    const lineTotal = unitPrice * item.quantity;
    subtotal += lineTotal;
    totalItems += item.quantity;

    return {
      product_id: prod?.id || `prod-unknown`,
      product_slug: item.product_slug,
      name: prod?.name || item.product_slug,
      category: prod?.category || 'clothing',
      size: item.size,
      color: item.color,
      quantity: item.quantity,
      unit_price: unitPrice,
      line_total: lineTotal,
      image: prod?.images[0]
    };
  });

  const shipping = subtotal >= 2500 ? 0 : 150;
  const total = subtotal + shipping;
  const rand5 = Math.random().toString(36).substring(2, 7).toUpperCase();
  const orderNumber = `FT-${rand5}`;
  const today = new Date().toISOString().split('T')[0];

  const newOrder: Order = {
    id: `ord-${Date.now()}`,
    order_number: orderNumber,
    customer_name: orderInput.customer_name,
    customer_email: orderInput.customer_email,
    customer_phone: orderInput.customer_phone,
    address: orderInput.address,
    city: orderInput.city,
    province: orderInput.province,
    postal_code: orderInput.postal_code,
    notes: orderInput.notes || '',
    items: verifiedItems,
    subtotal,
    shipping,
    total,
    status: 'pending',
    payment_method: orderInput.payment_method,
    channel: orderInput.channel || 'web',
    order_date: today,
    item_count: totalItems
  };

  const { data: sessionData } = await supabase.auth.getSession();
  const userId = sessionData.session?.user?.id || null;
  const { error } = await supabase.from('orders').insert({ ...newOrder, user_id: userId });
  if (error) {
    throw new Error(`Supabase createOrder failed: ${error.message}`);
  }
  syncOrderToSuperadmin(newOrder, products).catch((err) => {
    console.warn('Superadmin sync warning:', err?.message || err);
  });
  return newOrder;
}

export async function getReviewsForProduct(productSlug: string): Promise<Review[]> {
  try {
    const { data, error } = await supabase
      .from('reviews')
      .select('*')
      .eq('product_slug', productSlug)
      .order('created_at', { ascending: false });
    if (!error && data) {
      return data as Review[];
    }
  } catch {
    // fallback below
  }
  const all = getStored<Review[]>(STORAGE_KEY_REVIEWS, INITIAL_REVIEWS);
  return all.filter((r) => r.product_slug === productSlug);
}

export async function addReview(review: Omit<Review, 'id' | 'created_date'>): Promise<Review> {
  const newRev: Review = {
    ...review,
    id: `rev-${Date.now()}`,
    created_date: new Date().toISOString().split('T')[0]
  };

  const { data: sessionData } = await supabase.auth.getSession();
  const userId = sessionData.session?.user?.id || null;
  const { data, error } = await supabase
    .from('reviews')
    .insert({ ...newRev, user_id: userId })
    .select('*')
    .single();
  if (error) {
    throw new Error(`Supabase addReview failed: ${error.message}`);
  }
  return data as Review;
}

export async function subscribeNewsletter(email: string, source: string = 'footer'): Promise<Subscriber> {
  const cleanEmail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('Please try a valid email address.');
  }

  const STORAGE_KEY_SUBS = 'fitte:subscribers';
  const existingLocal = getStored<Subscriber[]>(STORAGE_KEY_SUBS, []);
  const dupLocal = existingLocal.find((s) => s.email.toLowerCase() === cleanEmail);
  if (dupLocal) {
    return dupLocal;
  }

  const sub: Subscriber = {
    id: `sub-${Date.now()}`,
    email: cleanEmail,
    source,
    created_date: new Date().toISOString()
  };

  try {
    const { error } = await supabase
      .from('subscribers')
      .upsert(sub, { onConflict: 'email', ignoreDuplicates: true });
    if (error && !error.message.toLowerCase().includes('duplicate')) {
      console.warn('Supabase subscribeNewsletter warning:', error.message);
    }
  } catch {
    // preserve local subscription below
  }

  setStored(STORAGE_KEY_SUBS, [sub, ...existingLocal]);
  return sub;
}
