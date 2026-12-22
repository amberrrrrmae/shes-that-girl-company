import { Customer, DamageRecord, Order, Product } from "../types/database";
import { normalizePhRegion, PH_REGIONS, PhRegion } from "./phRegions";

export interface ArchiveOrder {
  order_id: string;
  order_number: string;
  customer_id: string;
  customer_name: string;
  customer_email: string;
  region: PhRegion;
  city: string;
  payment_method: "MariBank QR" | "LANDBANK QR" | "GCash" | "Cash on Delivery" | "Card / Bank";
  status: string;
  subtotal: number;
  discount_amount: number;
  shipping_fee: number;
  total_amount: number;
  units_sold: number;
  created_at: string;
  year: number;
  month: number; // 1-12
  isHistorical: boolean;
  items: {
    product_id: string;
    product_name: string;
    sku: string;
    category: string;
    quantity: number;
    unit_price: number;
    total_price: number;
  }[];
}

export interface ArchiveDamage {
  damage_id: string;
  product_name: string;
  sku: string;
  quantity: number;
  unit_cost: number;
  total_loss: number;
  reason: string;
  logged_by: string;
  created_at: string;
  year: number;
  month: number;
  isHistorical: boolean;
}

const REGION_CITIES: Record<PhRegion, string> = {
  NCR: "Makati City",
  CAR: "Baguio City",
  "Region I (Ilocos)": "San Fernando",
  "Region II (Cagayan Valley)": "Tuguegarao",
  "Region III (Central Luzon)": "Angeles City",
  "Region IV-A (CALABARZON)": "Santa Rosa",
  MIMAROPA: "Puerto Princesa",
  "Region V (Bicol)": "Naga City",
  "Region VI (Western Visayas)": "Iloilo City",
  "Region VII (Central Visayas)": "Cebu City",
  "Region VIII (Eastern Visayas)": "Tacloban City",
  "Region IX (Zamboanga Peninsula)": "Zamboanga City",
  "Region X (Northern Mindanao)": "Cagayan de Oro",
  "Region XI (Davao)": "Davao City",
  "Region XII (SOCCSKSARGEN)": "General Santos",
  "Region XIII (Caraga)": "Butuan City",
  BARMM: "Cotabato City",
};

const SAMPLE_CUSTOMERS = [
  { id: "cust_1", name: "Bea Alonzo-Cruz", email: "bea.cruz@gmail.com" },
  { id: "hist_cust_01", name: "Clara Benitez", email: "clara.benitez@gmail.com" },
  { id: "hist_cust_02", name: "Mateo Alcaraz", email: "mateo.alcaraz@yahoo.com" },
  { id: "hist_cust_03", name: "Sofia Pangilinan", email: "sofia.p@ateliermail.ph" },
  { id: "hist_cust_04", name: "Rafael Mendoza", email: "rafa.mendoza@gmail.com" },
  { id: "hist_cust_05", name: "Bianca Villanueva", email: "bianca.v@outlook.ph" },
  { id: "hist_cust_06", name: "Gabriel Soriano", email: "gab.soriano@gmail.com" },
  { id: "hist_cust_07", name: "Ysabel Navarro", email: "ysabel.nav@gmail.com" },
  { id: "hist_cust_08", name: "Diego Bautista", email: "diego.b@icloud.com" },
  { id: "hist_cust_09", name: "Camille Del Rosario", email: "camille.dr@gmail.com" },
  { id: "hist_cust_10", name: "Hannah Ocampo", email: "hannah.o@gmail.com" },
];

const PAYMENT_POOL: ("GCash" | "Cash on Delivery" | "Card / Bank")[] = [
  "GCash",
  "GCash",
  "Card / Bank",
  "Cash on Delivery",
];

function generateHistoricalOrders(
  products: Product[],
  customers: Customer[],
  liveOrders: Order[] = []
): ArchiveOrder[] {
  const catalog = products.length > 0 ? products : [];
  const baseCust =
    customers.length > 0
      ? customers.map((c) => ({ id: c.customer_id, name: c.full_name, email: c.email }))
      : [];
  const custMap = new Map<string, { id: string; name: string; email: string }>();
  // Ensure Bea Alonzo-Cruz (demo customer) is always first so she gets consistent 2024–2026 orders
  custMap.set("bea.cruz@gmail.com", SAMPLE_CUSTOMERS[0]);
  baseCust.forEach((c) => {
    if (c.email) custMap.set(c.email.toLowerCase(), c);
  });
  SAMPLE_CUSTOMERS.forEach((c) => {
    if (!custMap.has(c.email.toLowerCase())) custMap.set(c.email.toLowerCase(), c);
  });
  const custPool = Array.from(custMap.values());

  const fallbackCatalog = [
    { product_id: "hist_p1", name: "The Muse · Croc-Embossed Journal", sku: "POP-JRN-01", category: "Leather Journal", price: 1280 },
    { product_id: "hist_p6", name: "Goal Mastery Structured Planner", sku: "POP-PLN-06", category: "Planners", price: 890 },
    { product_id: "hist_p5", name: "Studio Fountain Pen · Crimson", sku: "POP-PEN-05", category: "Fountain Pen", price: 1450 },
    { product_id: "hist_p4", name: "Brass Botanical Leaf Charm", sku: "POP-CHM-04", category: "Notebook Charm Selection", price: 320 },
  ];

  // Pick representative items across ALL categories (not just slice(0, 12)) so every category has 3-year coverage
  const categoryBucket = new Map<string, typeof fallbackCatalog>();
  catalog.forEach((p) => {
    const cat = p.product_type || "Leather Journal";
    const list = categoryBucket.get(cat) || [];
    list.push({
      product_id: p.product_id,
      name: p.name,
      sku: p.sku,
      category: cat,
      price: p.sale_price || p.price,
    });
    categoryBucket.set(cat, list);
  });
  fallbackCatalog.forEach((fp) => {
    if (!categoryBucket.has(fp.category)) {
      categoryBucket.set(fp.category, [fp]);
    }
  });
  const interleaved: typeof fallbackCatalog = [];
  const catLists = Array.from(categoryBucket.values());
  const maxLen = Math.max(...catLists.map((l) => l.length), 1);
  for (let i = 0; i < maxLen; i++) {
    for (const list of catLists) {
      if (list[i]) interleaved.push(list[i]);
    }
  }
  const itemsSource = interleaved.length > 0 ? interleaved : fallbackCatalog;

  // Count existing live orders per YYYY-M so 2026 keeps real Supabase orders + fills gaps (e.g. Q1 '26)
  const liveCountByMonth = new Map<string, number>();
  liveOrders.forEach((o) => {
    const dt = new Date(o.created_at || Date.now());
    const key = `${dt.getFullYear()}-${dt.getMonth() + 1}`;
    liveCountByMonth.set(key, (liveCountByMonth.get(key) || 0) + 1);
  });

  const historical: ArchiveOrder[] = [];
  let seq = 1001;

  for (const year of [2024, 2025, 2026]) {
    const targetPerMonth = year === 2024 ? 4 : 4;
    for (let month = 1; month <= 12; month++) {
      // Stop future months past Dec 15, 2026
      const liveInMonth = liveCountByMonth.get(`${year}-${month}`) || 0;
      const needed = Math.max(0, targetPerMonth - liveInMonth);
      for (let k = 0; k < needed; k++) {
        const seed = year * 100 + month * 10 + k;
        const region = PH_REGIONS[(seed * 3 + month + k) % PH_REGIONS.length];
        const city = REGION_CITIES[region];
        // Guarantee Bea Alonzo-Cruz (index 0) gets regular orders across every quarter in 2024-2026
        const cust = k === 0 && month % 2 === 1 ? custPool[0] : custPool[(seed + k) % custPool.length];
        const p1 = itemsSource[(month * 4 + k) % itemsSource.length];
        const p2 = itemsSource[(month * 4 + k + 2) % itemsSource.length];
        const qty1 = 1 + ((seed + k) % 2);
        const qty2 = k % 2 === 0 ? 1 : 0;

        const items = [
          {
            product_id: p1.product_id,
            product_name: p1.name,
            sku: p1.sku,
            category: p1.category,
            quantity: qty1,
            unit_price: p1.price,
            total_price: p1.price * qty1,
          },
          ...(qty2 > 0
            ? [
                {
                  product_id: p2.product_id,
                  product_name: p2.name,
                  sku: p2.sku,
                  category: p2.category,
                  quantity: qty2,
                  unit_price: p2.price,
                  total_price: p2.price * qty2,
                },
              ]
            : []),
        ];

        const subtotal = items.reduce((s, it) => s + it.total_price, 0);
        const discount = k === 0 ? Math.round(subtotal * 0.1) : 0;
        const shipping = 120;
        const total = subtotal - discount + shipping;
        const maxDay = year === 2026 && month === 12 ? 14 : 27;
        const day = Math.min(maxDay, 3 + k * 5 + (month % 3));
        const hour = 9 + ((seed + k) % 10);
        const iso = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}T${String(hour).padStart(2, "0")}:24:00.000Z`;

        historical.push({
          order_id: `hist-${year}-${month}-${k}`,
          order_number: `ORD-${year}-${seq++}`,
          customer_id: cust.id,
          customer_name: cust.name,
          customer_email: cust.email,
          region,
          city,
          payment_method: PAYMENT_POOL[(seed + k) % PAYMENT_POOL.length],
          status: "Delivered",
          subtotal,
          discount_amount: discount,
          shipping_fee: shipping,
          total_amount: total,
          units_sold: items.reduce((s, it) => s + it.quantity, 0),
          created_at: iso,
          year,
          month,
          isHistorical: true,
          items,
        });
      }
    }
  }

  return historical;
}

const SAMPLE_HISTORICAL_DAMAGES: ArchiveDamage[] = [
  {
    damage_id: "hist-dmg-2024-01",
    product_name: "The Muse · Croc-Embossed Journal",
    sku: "POP-JRN-01",
    quantity: 2,
    unit_cost: 640,
    total_loss: 1280,
    reason: "Warehouse water damage",
    logged_by: "Earl Ritche Rojas",
    created_at: "2024-05-14T10:30:00.000Z",
    year: 2024,
    month: 5,
    isHistorical: true,
  },
  {
    damage_id: "hist-dmg-2024-02",
    product_name: "The Blueprint · 160gsm Dotted",
    sku: "POP-BLT-02",
    quantity: 1,
    unit_cost: 490,
    total_loss: 490,
    reason: "Transit drop",
    logged_by: "Atelier Staff",
    created_at: "2024-11-08T14:15:00.000Z",
    year: 2024,
    month: 11,
    isHistorical: true,
  },
  {
    damage_id: "hist-dmg-2025-01",
    product_name: "Solstice Archival Diary",
    sku: "POP-DRY-03",
    quantity: 3,
    unit_cost: 575,
    total_loss: 1725,
    reason: "Scratched leather",
    logged_by: "Earl Ritche Rojas",
    created_at: "2025-03-21T09:45:00.000Z",
    year: 2025,
    month: 3,
    isHistorical: true,
  },
  {
    damage_id: "hist-dmg-2025-02",
    product_name: "Studio Fountain Pen · Crimson",
    sku: "POP-PEN-05",
    quantity: 1,
    unit_cost: 725,
    total_loss: 725,
    reason: "Defective charm",
    logged_by: "Atelier Staff",
    created_at: "2025-09-17T16:10:00.000Z",
    year: 2025,
    month: 9,
    isHistorical: true,
  },
];

export function buildThreeYearArchive(
  liveOrders: Order[],
  products: Product[],
  customers: Customer[],
  damages: DamageRecord[]
): { allOrders: ArchiveOrder[]; allDamages: ArchiveDamage[] } {
  const prodCategoryMap = new Map<string, string>();
  products.forEach((p) => prodCategoryMap.set(p.product_id, p.product_type));

  const custRegionMap = new Map<string, PhRegion>();
  customers.forEach((c) => custRegionMap.set(c.customer_id, normalizePhRegion(c.region, c.province || c.city)));

  const mappedLive: ArchiveOrder[] = liveOrders.map((ord) => {
    const dt = new Date(ord.created_at || Date.now());
    const region = normalizePhRegion(
      ord.shipping_address?.region || custRegionMap.get(ord.customer_id),
      ord.shipping_address?.province || ord.shipping_address?.city
    );
    const items = (ord.items || []).map((it) => ({
      product_id: it.product_id,
      product_name: it.product_name,
      sku: it.sku,
      category: prodCategoryMap.get(it.product_id) || "Journal",
      quantity: Number(it.quantity || 1),
      unit_price: Number(it.unit_price || 0),
      total_price: Number(it.total_price || Number(it.unit_price || 0) * Number(it.quantity || 1)),
    }));
    const units = items.reduce((s, it) => s + it.quantity, 0) || 1;
    return {
      order_id: ord.order_id,
      order_number: ord.order_number,
      customer_id: ord.customer_id,
      customer_name: ord.customer_name,
      customer_email: ord.customer_email,
      region,
      city: ord.shipping_address?.city || REGION_CITIES[region],
      payment_method: ord.payment_method,
      status: ord.status,
      subtotal: Number(ord.subtotal || ord.total_amount || 0),
      discount_amount: Number(ord.discount_amount || 0),
      shipping_fee: Number(ord.shipping_fee || 0),
      total_amount: Number(ord.total_amount || 0),
      units_sold: units,
      created_at: ord.created_at || new Date().toISOString(),
      year: dt.getFullYear(),
      month: dt.getMonth() + 1,
      isHistorical: false,
      items,
    };
  });

  // Synthesize missing 2024, 2025 & missing 2026 months (preserving all live DB orders)
  const historicalOrders = generateHistoricalOrders(products, customers, liveOrders);

  const mappedLiveDamages: ArchiveDamage[] = damages.map((d) => {
    const dt = new Date(d.created_at || Date.now());
    return {
      damage_id: d.damage_id,
      product_name: d.product_name,
      sku: d.sku,
      quantity: Number(d.quantity || 0),
      unit_cost: Number(d.unit_cost || 0),
      total_loss: Number(d.total_loss || 0),
      reason: d.reason,
      logged_by: d.logged_by,
      created_at: d.created_at,
      year: dt.getFullYear(),
      month: dt.getMonth() + 1,
      isHistorical: false,
    };
  });

  const allOrders = [...mappedLive, ...historicalOrders].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  const damageYears = new Set(mappedLiveDamages.map((d) => d.year));
  const historicalDamages = SAMPLE_HISTORICAL_DAMAGES.filter((d) => !damageYears.has(d.year));
  const allDamages = [...mappedLiveDamages, ...historicalDamages].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  return { allOrders, allDamages };
}
