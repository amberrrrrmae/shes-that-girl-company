import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createClient } from '@supabase/supabase-js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

// Load .env
const envPath = path.join(rootDir, '.env');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
    const m = line.match(/^\s*([^#=\s]+)\s*=\s*(.*)\s*$/);
    if (m) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
}

const supabaseUrl = process.env.SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY;

if (!supabaseUrl || !secretKey) {
  console.error('Missing SUPABASE_URL or SUPABASE_SECRET_KEY in .env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, secretKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const products = JSON.parse(fs.readFileSync(path.join(rootDir, 'public/products-data.json'), 'utf8'));
const categories = JSON.parse(fs.readFileSync(path.join(rootDir, 'public/categories-data.json'), 'utf8'));
const coupons = JSON.parse(fs.readFileSync(path.join(rootDir, 'public/coupons-data.json'), 'utf8'));
const shippingZones = JSON.parse(fs.readFileSync(path.join(rootDir, 'public/shipping-zones-data.json'), 'utf8'));

async function upsert(table, rows, conflictCol) {
  const { error } = await supabase.from(table).upsert(rows, { onConflict: conflictCol });
  if (error) {
    console.error(`[${table}] error:`, error.message);
    return false;
  }
  console.log(`[${table}] synced ${rows.length} rows`);
  return true;
}

(async () => {
  await upsert(
    'categories',
    categories.map((c, i) => ({
      id: c.id || c.slug || `cat_${i}`,
      name: c.name,
      slug: c.slug,
      parent: c.parent || null,
      blurb: c.blurb || '',
      image: c.image || '',
      sub_categories: c.sub_categories || [],
      sort: c.sort ?? i,
    })),
    'id'
  );

  await supabase.from('products').delete().neq('id', '__none__');

  await upsert(
    'products',
    products.map(p => ({
      id: String(p.id),
      name: p.name,
      slug: p.slug,
      brand: p.brand || 'Allure',
      category: p.category,
      sub_category: p.sub_category || '',
      sku: p.sku || `SKU-${p.id}`,
      description: p.description || '',
      ingredients: p.ingredients || '',
      how_to_use: p.how_to_use || '',
      price: Number(p.price || 0),
      sale_price: p.sale_price ? Number(p.sale_price) : null,
      cost: Number(p.cost || Math.round((p.price || 0) * 0.45)),
      stock: Number(p.stock ?? 25),
      reserved: Number(p.reserved ?? 0),
      sold: Number(p.sold ?? 0),
      damaged: Number(p.damaged ?? 0),
      returned: Number(p.returned ?? 0),
      reorder_level: Number(p.reorder_level ?? 10),
      skin_types: p.skin_types || [],
      concerns: p.concerns || [],
      variants: p.variants || [],
      rating: Number(p.rating ?? 4.9),
      review_count: Number(p.review_count ?? 12),
      images: p.images || [],
      is_new: Boolean(p.is_new),
      is_best_seller: Boolean(p.is_best_seller),
      status: p.status || 'active',
    })),
    'id'
  );

  await upsert(
    'coupons',
    coupons.map(c => ({
      code: c.code,
      type: c.type,
      value: Number(c.value || 0),
      min_spend: Number(c.min_spend || 0),
      usage_limit: Number(c.usage_limit || 1000),
      per_customer_limit: Number(c.per_customer_limit || 1),
      start_date: c.start_date || '2026-01-01',
      expiry_date: c.expiry_date || '2027-12-31',
      categories: c.categories || [],
      status: String(c.status || 'active').toLowerCase(),
      used_count: Number(c.used_count || 0),
      description: c.description || '',
    })),
    'code'
  );

  await upsert(
    'shipping_zones',
    shippingZones.map((z, i) => ({
      id: z.id || `zone_${i}`,
      zone: z.zone || z.name,
      standard_fee: Number(z.standard_fee ?? 120),
      express_fee: Number(z.express_fee ?? 220),
      eta_standard: z.eta_standard || '3-5 days',
      eta_express: z.eta_express || '1-2 days',
      active_shipments: Number(z.active_shipments ?? 0),
    })),
    'id'
  );

  await upsert(
    'customers',
    [
      {
        email: 'isabel.r@example.ph',
        full_name: 'Isabel Rosales',
        phone: '+63 917 123 4567',
        role: 'customer',
        tier: 'Plum',
        points: 420,
        total_spent: 18450,
        order_count: 7,
        segment: 'VIP',
      },
      {
        email: 'camille.t@example.ph',
        full_name: 'Camille Tan',
        phone: '+63 917 882 1904',
        role: 'customer',
        tier: 'Plum',
        points: 850,
        total_spent: 24900,
        order_count: 11,
        segment: 'VIP',
      },
      {
        email: 'bea.l@example.ph',
        full_name: 'Bea Lopez',
        phone: '+63 917 441 7822',
        role: 'customer',
        tier: 'Rose',
        points: 310,
        total_spent: 9400,
        order_count: 5,
        segment: 'Loyal',
      },
      {
        email: 'sofia.v@example.ph',
        full_name: 'Sofia Villanueva',
        phone: '+63 917 550 1122',
        role: 'customer',
        tier: 'Rose',
        points: 240,
        total_spent: 7850,
        order_count: 4,
        segment: 'Loyal',
      },
      {
        email: 'patricia.g@example.ph',
        full_name: 'Patricia Gomez',
        phone: '+63 918 330 8941',
        role: 'customer',
        tier: 'Blush',
        points: 110,
        total_spent: 3150,
        order_count: 2,
        segment: 'New',
      },
      {
        email: 'elena.s@example.ph',
        full_name: 'Elena Santos',
        phone: '+63 917 205 9182',
        role: 'customer',
        tier: 'Rose',
        points: 360,
        total_spent: 11200,
        order_count: 6,
        segment: 'Loyal',
      },
      {
        email: 'trisha.m@example.ph',
        full_name: 'Trisha Mendoza',
        phone: '+63 917 610 3491',
        role: 'customer',
        tier: 'Blush',
        points: 185,
        total_spent: 4920,
        order_count: 3,
        segment: 'Loyal',
      },
      {
        email: 'maria.c@example.ph',
        full_name: 'Maria Clara',
        phone: '+63 917 773 4512',
        role: 'customer',
        tier: 'Blush',
        points: 95,
        total_spent: 2680,
        order_count: 2,
        segment: 'New',
      },
      {
        email: 'admin@allure.ph',
        full_name: 'Allure Store Manager',
        phone: '+63 917 000 0000',
        role: 'admin',
        tier: 'Plum',
        points: 0,
        total_spent: 0,
        order_count: 0,
        segment: 'VIP',
      },
    ],
    'email'
  );

  const prodImg = (idx) => products[idx]?.images?.[0] || '';

  const seedOrders = [
    {
      order_number: 'ALR-202612-0218',
      user_email: 'sofia.v@example.ph',
      customer_name: 'Sofia Villanueva',
      phone: '+63 917 550 1122',
      items_count: 2,
      items: [
        { order_number: 'ALR-202612-0218', user_email: 'sofia.v@example.ph', product_id: 'alr_prod_001', sku: 'ALL-SKI-101', name: 'Velvet Rose Cloud Cleanser', category: 'Skincare', sub_category: 'Cleansers & Toners', brand: 'Allure Atelier', unit_price: 780, quantity: 1, line_total: 780, image: prodImg(0) },
        { order_number: 'ALR-202612-0218', user_email: 'sofia.v@example.ph', product_id: 'alr_prod_007', sku: 'ALL-SKI-107', name: 'Dewy Milk Daily UV Fluid SPF 50+', category: 'Skincare', sub_category: 'Sunscreens', brand: 'Allure Sun', unit_price: 890, quantity: 1, line_total: 890, image: prodImg(6) },
      ],
      subtotal: 1670,
      discount: 167,
      shipping_fee: 0,
      points_redeemed: 0,
      points_earned: 15,
      total: 1503,
      payment_method: 'GCash',
      shipping_method: 'Standard',
      coupon_code: 'WELCOME10',
      status: 'Placed',
      address_line: '128 Legazpi St., Legazpi Village',
      barangay: 'San Lorenzo',
      city: 'Makati',
      province: 'Metro Manila',
      region: 'NCR',
      postal_code: '1229',
      placed_at: '2026-12-11T09:15:00+08:00',
      eta: 'Est. Dec 15, 2026',
    },
    {
      order_number: 'ALR-202612-0217',
      user_email: 'patricia.g@example.ph',
      customer_name: 'Patricia Gomez',
      phone: '+63 918 330 8941',
      items_count: 1,
      items: [
        { order_number: 'ALR-202612-0217', user_email: 'patricia.g@example.ph', product_id: 'alr_prod_015', sku: 'ALL-MAK-105', name: 'Maison Mauve 9-Pan Eyeshadow Palette', category: 'Makeup', sub_category: 'Eyes', brand: 'Allure Color', unit_price: 1180, quantity: 1, line_total: 1180, image: prodImg(14) },
      ],
      subtotal: 1180,
      discount: 0,
      shipping_fee: 150,
      points_redeemed: 0,
      points_earned: 13,
      total: 1330,
      payment_method: 'Maya',
      shipping_method: 'Express',
      status: 'Placed',
      address_line: '88 Archbishop Reyes Ave.',
      barangay: 'Kamputhaw',
      city: 'Cebu City',
      province: 'Cebu',
      region: 'Central Visayas',
      postal_code: '6000',
      placed_at: '2026-12-11T08:40:00+08:00',
      eta: 'Est. Dec 13, 2026',
    },
    {
      order_number: 'ALR-202612-0214',
      user_email: 'camille.t@example.ph',
      customer_name: 'Camille Tan',
      phone: '+63 917 882 1904',
      items_count: 2,
      items: [
        { order_number: 'ALR-202612-0214', user_email: 'camille.t@example.ph', product_id: 'alr_prod_038', sku: 'ALL-BAT-108', name: 'La Vie En Plum Eau de Parfum', category: 'Bath, Body & Personal Care', sub_category: 'Fragrance', brand: 'Allure Parfums', unit_price: 2150, quantity: 1, line_total: 2150, image: prodImg(37) },
        { order_number: 'ALR-202612-0214', user_email: 'camille.t@example.ph', product_id: 'alr_prod_041', sku: 'ALL-TOO-101', name: 'Atelier 6-Piece Vegan Silk Brush Set', category: 'Tools & Accessories', sub_category: 'Application & Grooming', brand: 'Allure Tools', unit_price: 1450, quantity: 1, line_total: 1450, image: prodImg(40) },
      ],
      subtotal: 3600,
      discount: 0,
      shipping_fee: 0,
      points_redeemed: 200,
      points_earned: 35,
      total: 3500,
      payment_method: 'Credit/Debit Card',
      shipping_method: 'Express',
      status: 'Packed',
      address_line: 'Two Serendra, 11th Ave., BGC',
      barangay: 'Fort Bonifacio',
      city: 'Taguig',
      province: 'Metro Manila',
      region: 'NCR',
      postal_code: '1634',
      tracking_number: 'PH-ALR-994012',
      placed_at: '2026-12-10T14:20:00+08:00',
      packed_at: '2026-12-11T08:10:00+08:00',
      eta: 'Est. Dec 12, 2026',
    },
    {
      order_number: 'ALR-202612-0212',
      user_email: 'bea.l@example.ph',
      customer_name: 'Bea Lopez',
      phone: '+63 917 441 7822',
      items_count: 2,
      items: [
        { order_number: 'ALR-202612-0212', user_email: 'bea.l@example.ph', product_id: 'alr_prod_023', sku: 'ALL-HAI-103', name: 'Intensive Gloss Bond Repair Hair Mask', category: 'Hair Care', sub_category: 'Cleansing & Conditioning', brand: 'Allure Locks', unit_price: 980, quantity: 1, line_total: 980, image: prodImg(22) },
        { order_number: 'ALR-202612-0212', user_email: 'bea.l@example.ph', product_id: 'alr_prod_024', sku: 'ALL-HAI-104', name: 'Weightless Liquid Silk Hair Oil', category: 'Hair Care', sub_category: 'Cleansing & Conditioning', brand: 'Allure Locks', unit_price: 990, quantity: 1, line_total: 990, image: prodImg(23) },
      ],
      subtotal: 1970,
      discount: 0,
      shipping_fee: 0,
      points_redeemed: 0,
      points_earned: 19,
      total: 1970,
      payment_method: 'GCash',
      shipping_method: 'Standard',
      status: 'Packed',
      address_line: '42 Ramos St., Cogon Ramos',
      barangay: 'Cogon Ramos',
      city: 'Cebu City',
      province: 'Cebu',
      region: 'Central Visayas',
      postal_code: '6000',
      tracking_number: 'PH-ALR-994008',
      placed_at: '2026-12-10T11:05:00+08:00',
      packed_at: '2026-12-10T17:30:00+08:00',
      eta: 'Est. Dec 14, 2026',
    },
    {
      order_number: 'ALR-202612-0209',
      user_email: 'trisha.m@example.ph',
      customer_name: 'Trisha Mendoza',
      phone: '+63 917 610 3491',
      items_count: 2,
      items: [
        { order_number: 'ALR-202612-0209', user_email: 'trisha.m@example.ph', product_id: 'alr_prod_019', sku: 'ALL-MAK-109', name: 'Glass Glaze Hydrating Lip Tint', category: 'Makeup', sub_category: 'Lips', brand: 'Allure Color', unit_price: 490, quantity: 2, line_total: 980, image: prodImg(18) },
      ],
      subtotal: 980,
      discount: 0,
      shipping_fee: 0,
      points_redeemed: 0,
      points_earned: 9,
      total: 980,
      payment_method: 'Cash on Delivery',
      shipping_method: 'Standard',
      coupon_code: 'FREESHIP',
      status: 'Shipped',
      address_line: '15 J.P. Laurel Ave., Bajada',
      barangay: 'Bajada',
      city: 'Davao City',
      province: 'Davao del Sur',
      region: 'Davao Region',
      postal_code: '8000',
      tracking_number: 'PH-ALR-993845',
      placed_at: '2026-12-08T09:50:00+08:00',
      packed_at: '2026-12-08T15:10:00+08:00',
      shipped_at: '2026-12-09T10:00:00+08:00',
      eta: 'Est. Dec 12, 2026',
    },
    {
      order_number: 'ALR-202612-0205',
      user_email: 'elena.s@example.ph',
      customer_name: 'Elena Santos',
      phone: '+63 917 205 9182',
      items_count: 2,
      items: [
        { order_number: 'ALR-202612-0205', user_email: 'elena.s@example.ph', product_id: 'alr_prod_047', sku: 'ALL-TOO-107', name: 'Cooling Rose Quartz Sculpting Roller & Gua Sha', category: 'Tools & Accessories', sub_category: 'Application & Grooming', brand: 'Allure Tools', unit_price: 1090, quantity: 1, line_total: 1090, image: prodImg(46) },
        { order_number: 'ALR-202612-0205', user_email: 'elena.s@example.ph', product_id: 'alr_prod_033', sku: 'ALL-BAT-103', name: 'Velvet Whipped Niacinamide Body Lotion', category: 'Bath, Body & Personal Care', sub_category: 'Body Care', brand: 'Allure Rituals', unit_price: 780, quantity: 1, line_total: 780, image: prodImg(32) },
      ],
      subtotal: 1870,
      discount: 0,
      shipping_fee: 0,
      points_redeemed: 0,
      points_earned: 18,
      total: 1870,
      payment_method: 'Bank Transfer',
      shipping_method: 'Standard',
      status: 'Shipped',
      address_line: '302 Ortigas Ave., Greenhills',
      barangay: 'Greenhills',
      city: 'San Juan',
      province: 'Metro Manila',
      region: 'NCR',
      postal_code: '1502',
      tracking_number: 'PH-ALR-993710',
      placed_at: '2026-12-07T16:45:00+08:00',
      packed_at: '2026-12-08T09:20:00+08:00',
      shipped_at: '2026-12-08T17:15:00+08:00',
      eta: 'Est. Dec 11, 2026',
    },
    {
      order_number: 'ALR-202611-0192',
      user_email: 'isabel.r@example.ph',
      customer_name: 'Isabel Rosales',
      phone: '+63 917 123 4567',
      items_count: 2,
      items: [
        { order_number: 'ALR-202611-0192', user_email: 'isabel.r@example.ph', product_id: 'alr_prod_035', sku: 'ALL-BAT-105', name: 'Atelier Gel-Shine Breathable Nail Polish', category: 'Bath, Body & Personal Care', sub_category: 'Nail Care', brand: 'Allure Rituals', unit_price: 420, quantity: 2, line_total: 840, image: prodImg(34) },
      ],
      subtotal: 840,
      discount: 0,
      shipping_fee: 120,
      points_redeemed: 0,
      points_earned: 9,
      total: 960,
      payment_method: 'Cash on Delivery',
      shipping_method: 'Standard',
      status: 'Out for delivery',
      address_line: 'Villa Arevalo, 45 Guzman St.',
      barangay: 'San Jose',
      city: 'Iloilo City',
      province: 'Iloilo',
      region: 'Western Visayas',
      postal_code: '5000',
      tracking_number: 'PH-ALR-993182',
      placed_at: '2026-11-27T16:20:00+08:00',
      packed_at: '2026-11-28T09:00:00+08:00',
      shipped_at: '2026-11-28T14:00:00+08:00',
      out_for_delivery_at: '2026-12-11T08:00:00+08:00',
      eta: 'Arriving today',
    },
    {
      order_number: 'ALR-202612-0201',
      user_email: 'maria.c@example.ph',
      customer_name: 'Maria Clara',
      phone: '+63 917 773 4512',
      items_count: 1,
      items: [
        { order_number: 'ALR-202612-0201', user_email: 'maria.c@example.ph', product_id: 'alr_prod_012', sku: 'ALL-MAK-102', name: 'Second-Skin Luminous Serum Foundation', category: 'Makeup', sub_category: 'Face', brand: 'Allure Color', unit_price: 1290, quantity: 1, line_total: 1290, image: prodImg(11) },
      ],
      subtotal: 1290,
      discount: 0,
      shipping_fee: 140,
      points_redeemed: 0,
      points_earned: 14,
      total: 1430,
      payment_method: 'GCash',
      shipping_method: 'Standard',
      status: 'Out for delivery',
      address_line: '71 Rizal Blvd., Real',
      barangay: 'Real',
      city: 'Calamba',
      province: 'Laguna',
      region: 'Calabarzon',
      postal_code: '4027',
      tracking_number: 'PH-ALR-993612',
      placed_at: '2026-12-06T12:10:00+08:00',
      packed_at: '2026-12-07T09:30:00+08:00',
      shipped_at: '2026-12-07T16:40:00+08:00',
      out_for_delivery_at: '2026-12-11T07:45:00+08:00',
      eta: 'Arriving today',
    },
    {
      order_number: 'ALR-202611-0184',
      user_email: 'isabel.r@example.ph',
      customer_name: 'Isabel Rosales',
      phone: '+63 917 123 4567',
      items_count: 2,
      items: [
        { order_number: 'ALR-202611-0184', user_email: 'isabel.r@example.ph', product_id: 'alr_prod_003', sku: 'ALL-SKI-103', name: 'Radiance Reset Vitamin C Serum', category: 'Skincare', sub_category: 'Serums & Treatments', brand: 'Allure Atelier', unit_price: 1190, quantity: 1, line_total: 1190, image: prodImg(2) },
        { order_number: 'ALR-202611-0184', user_email: 'isabel.r@example.ph', product_id: 'alr_prod_005', sku: 'ALL-SKI-105', name: 'Silk Veil Barrier Moisturizer', category: 'Skincare', sub_category: 'Moisturizers & Eye Creams', brand: 'Allure Atelier', unit_price: 980, quantity: 1, line_total: 980, image: prodImg(4) },
      ],
      subtotal: 2170,
      discount: 217,
      shipping_fee: 0,
      points_redeemed: 0,
      points_earned: 19,
      total: 1953,
      payment_method: 'GCash',
      shipping_method: 'Standard',
      coupon_code: 'WELCOME10',
      status: 'Delivered',
      address_line: 'Villa Arevalo, 45 Guzman St.',
      barangay: 'San Jose',
      city: 'Iloilo City',
      province: 'Iloilo',
      region: 'Western Visayas',
      postal_code: '5000',
      tracking_number: 'PH-ALR-882941',
      placed_at: '2026-11-20T10:14:00+08:00',
      packed_at: '2026-11-20T14:30:00+08:00',
      shipped_at: '2026-11-21T09:00:00+08:00',
      out_for_delivery_at: '2026-11-22T08:30:00+08:00',
      delivered_at: '2026-11-22T14:15:00+08:00',
      eta: 'Delivered on Nov 22, 2026',
    },
    {
      order_number: 'ALR-202611-0176',
      user_email: 'camille.t@example.ph',
      customer_name: 'Camille Tan',
      phone: '+63 917 882 1904',
      items_count: 1,
      items: [
        { order_number: 'ALR-202611-0176', user_email: 'camille.t@example.ph', product_id: 'alr_prod_004', sku: 'ALL-SKI-104', name: 'Peptide Velvet Retinal Serum', category: 'Skincare', sub_category: 'Serums & Treatments', brand: 'Allure Clinical', unit_price: 1580, quantity: 1, line_total: 1580, image: prodImg(3) },
      ],
      subtotal: 1580,
      discount: 0,
      shipping_fee: 0,
      points_redeemed: 0,
      points_earned: 15,
      total: 1580,
      payment_method: 'Maya',
      shipping_method: 'Express',
      status: 'Delivered',
      address_line: 'Two Serendra, 11th Ave., BGC',
      barangay: 'Fort Bonifacio',
      city: 'Taguig',
      province: 'Metro Manila',
      region: 'NCR',
      postal_code: '1634',
      tracking_number: 'PH-ALR-882410',
      placed_at: '2026-11-12T11:30:00+08:00',
      packed_at: '2026-11-12T15:00:00+08:00',
      shipped_at: '2026-11-13T08:20:00+08:00',
      out_for_delivery_at: '2026-11-14T08:00:00+08:00',
      delivered_at: '2026-11-14T11:45:00+08:00',
      eta: 'Delivered on Nov 14, 2026',
    },
  ];
  await upsert('orders', seedOrders, 'order_number');

  await upsert(
    'tickets',
    [
      {
        id: 't_1',
        name: 'Sofia Villanueva',
        email: 'sofia.v@example.ph',
        subject: 'Change Makati delivery note before packing',
        message: 'Hi Allure team, please ask the rider to leave my parcel at the Legazpi Tower concierge desk.',
        order_number: 'ALR-202612-0218',
        status: 'Open',
        priority: 'High',
        created_at: '2026-12-11T09:30:00+08:00',
        replies: [
          { sender: 'customer', sender_name: 'Sofia Villanueva', message: 'Hi Allure team, please ask the rider to leave my parcel at the Legazpi Tower concierge desk.', created_at: '2026-12-11T09:30:00+08:00' },
        ],
      },
      {
        id: 't_2',
        name: 'Patricia Gomez',
        email: 'patricia.g@example.ph',
        subject: 'Express Courier ETA for Cebu City',
        message: 'Just checking if ALR-202612-0217 can make Friday arrival before my event.',
        order_number: 'ALR-202612-0217',
        status: 'Open',
        priority: 'Medium',
        created_at: '2026-12-11T09:05:00+08:00',
        replies: [
          { sender: 'customer', sender_name: 'Patricia Gomez', message: 'Just checking if ALR-202612-0217 can make Friday arrival before my event.', created_at: '2026-12-11T09:05:00+08:00' },
        ],
      },
      {
        id: 't_3',
        name: 'Trisha Mendoza',
        email: 'trisha.m@example.ph',
        subject: 'Shade exchange request on Lip Tint order',
        message: 'I received Lychee Rose instead of Fig Jam—can we arrange a quick swap?',
        order_number: 'ALR-202612-0209',
        status: 'In progress',
        priority: 'High',
        created_at: '2026-12-10T16:15:00+08:00',
        replies: [
          { sender: 'customer', sender_name: 'Trisha Mendoza', message: 'I received Lychee Rose instead of Fig Jam—can we arrange a quick swap?', created_at: '2026-12-10T16:15:00+08:00' },
          { sender: 'agent', sender_name: 'Allure Concierge (Bea)', message: 'So sorry about that, Trisha! We booked a Davao pickup and queued your Fig Jam replacement.', created_at: '2026-12-10T17:02:00+08:00' },
        ],
      },
      {
        id: 't_4',
        name: 'Camille Tan',
        email: 'camille.t@example.ph',
        subject: 'Allure Points deduction confirmation',
        message: 'Confirmed 200 points were applied for ₱100 off on ALR-202612-0214!',
        order_number: 'ALR-202612-0214',
        status: 'In progress',
        priority: 'Low',
        created_at: '2026-12-10T14:40:00+08:00',
        replies: [
          { sender: 'customer', sender_name: 'Camille Tan', message: 'Confirmed 200 points were applied for ₱100 off on ALR-202612-0214!', created_at: '2026-12-10T14:40:00+08:00' },
        ],
      },
      {
        id: 't_5',
        name: 'Isabel Rosales',
        email: 'isabel.r@example.ph',
        subject: 'Delivery confirmation for ALR-202611-0184',
        message: 'Hello! I just wanted to ask what time the rider usually arrives in Villa Arevalo.',
        order_number: 'ALR-202611-0184',
        status: 'Resolved',
        priority: 'Medium',
        created_at: '2026-11-21T11:00:00+08:00',
        replies: [
          { sender: 'customer', sender_name: 'Isabel Rosales', message: 'Hello! I just wanted to ask what time the rider usually arrives in Villa Arevalo.', created_at: '2026-11-21T11:00:00+08:00' },
          { sender: 'agent', sender_name: 'Allure Concierge (Bea)', message: 'Hi Isabel! Standard deliveries in Iloilo City arrive between 1:00 PM and 5:00 PM. Our courier will send an SMS prior to arrival.', created_at: '2026-11-21T11:24:00+08:00' },
        ],
      },
    ],
    'id'
  );

  await upsert(
    'inventory_movements',
    [
      { id: 'mov_1', product_id: 'alr_prod_001', sku: 'ALL-SKI-101', product_name: 'Velvet Rose Cloud Cleanser', type: 'sale', quantity: -1, note: 'Order ALR-202612-0218', order_ref: 'ALR-202612-0218', balance_after: 25, created_at: '2026-12-11T09:15:00+08:00' },
      { id: 'mov_2', product_id: 'alr_prod_038', sku: 'ALL-BAT-108', product_name: 'La Vie En Plum Eau de Parfum', type: 'sale', quantity: -1, note: 'Order ALR-202612-0214 packed', order_ref: 'ALR-202612-0214', balance_after: 39, created_at: '2026-12-10T14:20:00+08:00' },
      { id: 'mov_3', product_id: 'alr_prod_015', sku: 'ALL-MAK-105', product_name: 'Maison Mauve 9-Pan Eyeshadow Palette', type: 'stock-in', quantity: 25, note: 'Manila warehouse restock batch #2612', balance_after: 46, created_at: '2026-12-09T11:30:00+08:00' },
      { id: 'mov_4', product_id: 'alr_prod_003', sku: 'ALL-SKI-103', product_name: 'Radiance Reset Vitamin C Serum', type: 'damage', quantity: -2, note: 'Dropper seal cracked during transit inspection', order_ref: 'ALR-202611-0184', balance_after: 37, created_at: '2026-12-08T16:10:00+08:00' },
      { id: 'mov_5', product_id: 'alr_prod_041', sku: 'ALL-TOO-101', product_name: 'Atelier 6-Piece Vegan Silk Brush Set', type: 'stock-in', quantity: 20, note: 'Allure Tools Q4 restock', balance_after: 53, created_at: '2026-12-07T09:45:00+08:00' },
      { id: 'mov_6', product_id: 'alr_prod_019', sku: 'ALL-MAK-109', product_name: 'Glass Glaze Hydrating Lip Tint', type: 'return', quantity: 1, note: 'Sealed shade exchange return', order_ref: 'ALR-202612-0209', balance_after: 46, created_at: '2026-12-06T13:20:00+08:00' },
    ],
    'id'
  );

  await upsert(
    'return_damages',
    [
      { id: 'ret_1', order_number: 'ALR-202612-0209', product_id: 'alr_prod_019', sku: 'ALL-MAK-109', product_name: 'Glass Glaze Hydrating Lip Tint', type: 'return', quantity: 1, reason: 'Wrong shade selected (Exchange for Fig Jam)', disposition: 'restock', status: 'Pending', customer_email: 'trisha.m@example.ph', note: 'Unopened safety seal verified', logged_at: '2026-12-10T16:20:00+08:00' },
      { id: 'ret_2', order_number: 'ALR-202612-0205', product_id: 'alr_prod_047', sku: 'ALL-TOO-107', product_name: 'Cooling Rose Quartz Sculpting Roller & Gua Sha', type: 'damage', quantity: 1, reason: 'Outer gift box dented at courier hub', disposition: 'repack', status: 'Approved', customer_email: 'elena.s@example.ph', note: 'Quartz intact, replacement velvet box approved', logged_at: '2026-12-09T14:05:00+08:00' },
      { id: 'ret_3', order_number: 'ALR-202611-0184', product_id: 'alr_prod_003', sku: 'ALL-SKI-103', product_name: 'Radiance Reset Vitamin C Serum', type: 'damage', quantity: 1, reason: 'Transit bottle hairline crack', disposition: 'write-off', status: 'Completed', customer_email: 'isabel.r@example.ph', note: 'Courier insurance claim settled', logged_at: '2026-11-24T15:00:00+08:00' },
      { id: 'ret_4', order_number: 'ALR-202611-0176', product_id: 'alr_prod_004', sku: 'ALL-SKI-104', product_name: 'Peptide Velvet Retinal Serum', type: 'return', quantity: 1, reason: 'Requested after 7-day return window (14 days)', disposition: 'no-return', status: 'Rejected', customer_email: 'camille.t@example.ph', note: 'Offered 10% loyalty goodwill coupon instead', logged_at: '2026-11-28T10:30:00+08:00' },
    ],
    'id'
  );

  await upsert(
    'login_attempts',
    [
      { email: 'admin@allure.ph', failed_count: 0, locked_until: null, last_attempt: '2026-12-11T09:02:00+08:00', last_status: 'success' },
      { email: 'intruder.test@example.ph', failed_count: 5, locked_until: '2026-12-11T09:15:00+08:00', last_attempt: '2026-12-11T09:00:00+08:00', last_status: 'locked' },
    ],
    'email'
  );

  await upsert(
    'security_logs',
    [
      { id: 'sec_1', email: 'admin@allure.ph', event: 'Manager portal sign-in', detail: 'Successful credentials verification with role check', strikes: 0, severity: 'low', created_at: '2026-12-11T09:02:00+08:00' },
      { id: 'sec_2', email: 'intruder.test@example.ph', event: '5-strike lockout triggered', detail: 'Account locked for 15 minutes after 5 consecutive failed manager attempts', strikes: 5, severity: 'high', created_at: '2026-12-11T09:00:00+08:00' },
      { id: 'sec_3', email: 'isabel.r@example.ph', event: '2FA OTP verified', detail: 'Customer two-factor challenge cleared during checkout', strikes: 0, severity: 'low', created_at: '2026-12-10T18:15:00+08:00' },
      { id: 'sec_4', email: 'admin@allure.ph', event: 'ETL data cleaning executed', detail: 'Automated deduplication, COALESCE & outlier guard across 3-year FactSales', strikes: 0, severity: 'medium', created_at: '2026-12-10T16:00:00+08:00' },
      { id: 'sec_5', email: 'camille.t@example.ph', event: 'Password reset link issued', detail: 'Email reset confirmation dispatched for customer portal', strikes: 0, severity: 'low', created_at: '2026-12-09T14:22:00+08:00' },
    ],
    'id'
  );

  // Seed deterministic 3-year OLAP fact_sales (2024, 2025, 2026) — 300 facts synced to Supabase
  const years = [2024, 2025, 2026];
  const quarters = ['Q1', 'Q2', 'Q3', 'Q4'];
  const monthsByQ = {
    Q1: ['Jan', 'Feb', 'Mar'],
    Q2: ['Apr', 'May', 'Jun'],
    Q3: ['Jul', 'Aug', 'Sep'],
    Q4: ['Oct', 'Nov', 'Dec'],
  };
  const locations = [
    { region: 'NCR', province: 'Metro Manila', city: 'Makati' },
    { region: 'NCR', province: 'Metro Manila', city: 'Taguig' },
    { region: 'Western Visayas', province: 'Iloilo', city: 'Iloilo City' },
    { region: 'Central Visayas', province: 'Cebu', city: 'Cebu City' },
    { region: 'Davao Region', province: 'Davao del Sur', city: 'Davao City' },
    { region: 'Calabarzon', province: 'Laguna', city: 'Calamba' },
  ];
  const custTiers = [
    { email: 'isabel.r@example.ph', tier: 'Plum', seg: 'VIP' },
    { email: 'camille.t@example.ph', tier: 'Plum', seg: 'VIP' },
    { email: 'bea.l@example.ph', tier: 'Rose', seg: 'Loyal' },
    { email: 'sofia.v@example.ph', tier: 'Rose', seg: 'Loyal' },
    { email: 'patricia.g@example.ph', tier: 'Blush', seg: 'New' },
  ];
  const payments = ['GCash', 'Maya', 'Credit/Debit Card', 'Cash on Delivery', 'Bank Transfer'];
  const couponChoices = ['None', 'None', 'WELCOME10', 'FREESHIP'];

  const seedFacts = [];
  for (let i = 0; i < 300; i++) {
    const year = years[i % years.length];
    const quarter = quarters[Math.floor(i / 3) % quarters.length];
    const monthList = monthsByQ[quarter];
    const month = monthList[i % monthList.length];
    const prod = products[i % products.length];
    const loc = locations[i % locations.length];
    const cust = custTiers[i % custTiers.length];
    const payment = payments[i % payments.length];
    const coupon = couponChoices[i % couponChoices.length];
    const qty = (i % 3) + 1;
    const unitPrice = Number(prod.sale_price || prod.price || 790);
    const salesAmount = unitPrice * qty;
    const discountAmount = coupon === 'WELCOME10' ? Math.round(salesAmount * 0.1) : 0;
    const costAmount = Math.round(unitPrice * 0.45) * qty;
    const profit = Math.max(0, salesAmount - discountAmount - costAmount);

    seedFacts.push({
      id: `fact_seed_${String(i + 1).padStart(4, '0')}`,
      order_number: `ALR-${year}${String((i % 12) + 1).padStart(2, '0')}-${String(1000 + i)}`,
      year,
      quarter,
      month,
      category: prod.category,
      sub_category: prod.sub_category || '',
      product_name: prod.name,
      brand: prod.brand || 'Allure',
      region: loc.region,
      province: loc.province,
      city: loc.city,
      customer_tier: cust.tier,
      customer_segment: cust.seg,
      customer_name: cust.email,
      payment_method: payment,
      coupon_used: coupon,
      quantity_sold: qty,
      sales_amount: salesAmount,
      discount_amount: discountAmount,
      profit,
      returns_qty: i % 29 === 0 ? 1 : 0,
      damaged_qty: i % 47 === 0 ? 1 : 0,
    });
  }
  await upsert('fact_sales', seedFacts, 'id');

  console.log('Seed finished.');
})();
