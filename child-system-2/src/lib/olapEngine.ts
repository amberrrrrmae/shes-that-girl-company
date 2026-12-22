import { FactSales } from '../types';
import { INITIAL_PRODUCTS } from '../data/allureData';

export type HierarchyDimension = 'Product' | 'Time' | 'Location' | 'Customer' | 'Payment';

export interface HierarchyLevelConfig {
  dimension: HierarchyDimension;
  levels: string[];
}

export const HIERARCHIES: Record<HierarchyDimension, string[]> = {
  Product: ['Category', 'Sub-category', 'Product'],
  Time: ['Year', 'Quarter', 'Month'],
  Location: ['Region', 'City'],
  Customer: ['Tier', 'Segment', 'Customer'],
  Payment: ['Method'],
};

export type OLAPMeasure =
  | 'sales_amount'
  | 'quantity_sold'
  | 'profit'
  | 'discount_amount'
  | 'returns_qty'
  | 'damaged_qty'
  | 'aov';

export const MEASURE_LABELS: Record<OLAPMeasure, string> = {
  sales_amount: 'Total Sales (₱)',
  quantity_sold: 'Quantity Sold',
  profit: 'Gross Profit (₱)',
  discount_amount: 'Discount Given (₱)',
  returns_qty: 'Returned Units',
  damaged_qty: 'Damaged Units',
  aov: 'Avg Order Value (₱)',
};

export interface CubeFilter {
  category?: string;
  region?: string;
  year?: string;
  quarter?: string;
  payment?: string;
  brand?: string;
  coupon?: string;
}

export interface PivotCell {
  rowValue: string;
  colValue: string;
  value: number;
  facts: FactSales[];
}

export interface PivotTableData {
  rowLevels: string[];
  colLevels: string[];
  matrix: Record<string, Record<string, number>>;
  rowTotals: Record<string, number>;
  colTotals: Record<string, number>;
  grandTotal: number;
  cellFacts: Record<string, Record<string, FactSales[]>>;
  minValue: number;
  maxValue: number;
}

export interface OperationLogEntry {
  id: string;
  timestamp: string;
  action: string;
  details: string;
}

// Generate realistic simulated FactSales across Philippine regions & categories
export function generateSeedFacts(): FactSales[] {
  const regions = [
    { region: 'NCR', city: 'Makati', province: 'Metro Manila' },
    { region: 'NCR', city: 'Quezon City', province: 'Metro Manila' },
    { region: 'NCR', city: 'Taguig', province: 'Metro Manila' },
    { region: 'Western Visayas', city: 'Iloilo City', province: 'Iloilo' },
    { region: 'Western Visayas', city: 'Bacolod', province: 'Negros Occidental' },
    { region: 'Central Visayas', city: 'Cebu City', province: 'Cebu' },
    { region: 'Calabarzon', city: 'Antipolo', province: 'Rizal' },
    { region: 'Calabarzon', city: 'Calamba', province: 'Laguna' },
    { region: 'Davao Region', city: 'Davao City', province: 'Davao del Sur' },
  ];

  const payments = ['GCash', 'Maya', 'Cash on Delivery', 'Credit/Debit Card', 'Bank Transfer'];
  const customers = [
    { email: 'isabel.r@example.ph', tier: 'Plum' as const, segment: 'VIP' as const },
    { email: 'camille.t@example.ph', tier: 'Plum' as const, segment: 'VIP' as const },
    { email: 'bea.l@example.ph', tier: 'Rose' as const, segment: 'Loyal' as const },
    { email: 'trisha.m@example.ph', tier: 'Rose' as const, segment: 'Loyal' as const },
    { email: 'sofia.v@example.ph', tier: 'Blush' as const, segment: 'New' as const },
    { email: 'patricia.g@example.ph', tier: 'Blush' as const, segment: 'New' as const },
    { email: 'elena.s@example.ph', tier: 'Rose' as const, segment: 'Loyal' as const },
    { email: 'maria.c@example.ph', tier: 'Blush' as const, segment: 'New' as const },
  ];

  const monthNames = [
    { name: 'Jan', q: 'Q1', monthNum: 1 },
    { name: 'Feb', q: 'Q1', monthNum: 2 },
    { name: 'Mar', q: 'Q1', monthNum: 3 },
    { name: 'Apr', q: 'Q2', monthNum: 4 },
    { name: 'May', q: 'Q2', monthNum: 5 },
    { name: 'Jun', q: 'Q2', monthNum: 6 },
    { name: 'Jul', q: 'Q3', monthNum: 7 },
    { name: 'Aug', q: 'Q3', monthNum: 8 },
    { name: 'Sep', q: 'Q3', monthNum: 9 },
    { name: 'Oct', q: 'Q4', monthNum: 10 },
    { name: 'Nov', q: 'Q4', monthNum: 11 },
    { name: 'Dec', q: 'Q4', monthNum: 12 },
  ];

  // 3-Year Enterprise Dataset: 2024, 2025, 2026 across all 12 months
  const yearConfigs = [
    { year: 2024, countBase: 4, scale: 0.72 },
    { year: 2025, countBase: 5, scale: 0.86 },
    { year: 2026, countBase: 6, scale: 1.0 },
  ];

  const facts: FactSales[] = [];
  let factCounter = 1000;
  let orderCounter = 500;

  yearConfigs.forEach(yc => {
    INITIAL_PRODUCTS.forEach((prod, pIdx) => {
      const numSales = yc.countBase + ((pIdx + yc.year) % 4);
      for (let i = 0; i < numSales; i++) {
        const mBase = monthNames[(pIdx * 3 + i + yc.year) % monthNames.length];
        const m = { ...mBase, year: yc.year };
        const loc = regions[(pIdx * 2 + i + yc.year) % regions.length];
        const cust = customers[(pIdx + i) % customers.length];
        const pay = payments[(pIdx + i + yc.year) % payments.length];
        const qty = 1 + ((i + yc.year) % 3);
        const rawUnit = prod.sale_price && prod.sale_price > 0 ? prod.sale_price : prod.price;
        const unitPrice = Math.round(rawUnit * yc.scale);
        const salesAmount = unitPrice * qty;
        const costAmount = Math.round(prod.cost * yc.scale) * qty;
        const discount = i % 4 === 0 ? Math.round(salesAmount * 0.1) : 0;
        const profit = salesAmount - costAmount - discount;
        const hasReturn = i === 3 && pIdx % 7 === 0 ? 1 : 0;
        const hasDamage = i === 2 && pIdx % 11 === 0 ? 1 : 0;
        const couponCode = discount > 0 ? (i % 8 === 0 ? 'FREESHIP' : 'WELCOME10') : 'None';

        const day = 1 + ((pIdx * 3 + i * 4) % 28);
        const dateStr = `${m.year}-${String(m.monthNum).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

        facts.push({
          fact_id: `F-${factCounter++}`,
          order_number: `ALR-${m.year}${String(m.monthNum).padStart(2, '0')}-${String(orderCounter++).padStart(4, '0')}`,
          order_date: dateStr,
          year: m.year,
          quarter: m.q,
          month: m.name,
          product_id: prod.id,
          sku: prod.sku,
          product_name: prod.name,
          category: prod.category,
          sub_category: prod.sub_category,
          brand: prod.brand,
          customer_email: cust.email,
          customer_tier: cust.tier,
          customer_segment: cust.segment,
          region: loc.region,
          province: loc.province,
          city: loc.city,
          payment_method: pay,
          coupon_code: couponCode,
          quantity_sold: qty,
          sales_amount: salesAmount,
          cost_amount: costAmount,
          profit: profit,
          discount_amount: discount,
          returns_qty: hasReturn,
          damaged_qty: hasDamage,
        });
      }
    });
  });

  return facts;
}

export function extractDimensionValue(
  fact: FactSales,
  dim: HierarchyDimension,
  level: string
): string {
  switch (dim) {
    case 'Product':
      if (level === 'Category') return fact.category;
      if (level === 'Sub-category') return fact.sub_category;
      return fact.product_name;
    case 'Time':
      if (level === 'Year') return String(fact.year);
      if (level === 'Quarter') return `${fact.year} ${fact.quarter}`;
      return `${fact.month} ${fact.year}`;
    case 'Location':
      if (level === 'Region') return fact.region;
      return fact.city;
    case 'Customer':
      if (level === 'Tier') return fact.customer_tier;
      if (level === 'Segment') return fact.customer_segment;
      return fact.customer_email;
    case 'Payment':
      return fact.payment_method;
    default:
      return 'All';
  }
}

export function computeMeasureValue(facts: FactSales[], measure: OLAPMeasure): number {
  if (facts.length === 0) return 0;
  switch (measure) {
    case 'sales_amount':
      return facts.reduce((acc, f) => acc + f.sales_amount, 0);
    case 'quantity_sold':
      return facts.reduce((acc, f) => acc + f.quantity_sold, 0);
    case 'profit':
      return facts.reduce((acc, f) => acc + f.profit, 0);
    case 'discount_amount':
      return facts.reduce((acc, f) => acc + f.discount_amount, 0);
    case 'returns_qty':
      return facts.reduce((acc, f) => acc + f.returns_qty, 0);
    case 'damaged_qty':
      return facts.reduce((acc, f) => acc + f.damaged_qty, 0);
    case 'aov': {
      const orders = new Set(facts.map(f => f.order_number)).size;
      const sales = facts.reduce((acc, f) => acc + f.sales_amount, 0);
      return orders > 0 ? Math.round(sales / orders) : 0;
    }
    default:
      return 0;
  }
}

export function buildPivotTable(
  facts: FactSales[],
  rowDim: HierarchyDimension,
  rowLevel: string,
  colDim: HierarchyDimension,
  colLevel: string,
  measure: OLAPMeasure,
  filters: CubeFilter
): PivotTableData {
  // Apply Slice & Dice filters
  const filteredFacts = facts.filter(f => {
    if (filters.category && f.category !== filters.category) return false;
    if (filters.region && f.region !== filters.region) return false;
    if (filters.year && String(f.year) !== filters.year) return false;
    if (filters.quarter && f.quarter !== filters.quarter) return false;
    if (filters.payment && f.payment_method !== filters.payment) return false;
    if (filters.brand && f.brand !== filters.brand) return false;
    if (filters.coupon && filters.coupon !== 'All') {
      if (filters.coupon === 'Used' && f.coupon_code === 'None') return false;
      if (filters.coupon === 'None' && f.coupon_code !== 'None') return false;
      if (filters.coupon !== 'Used' && filters.coupon !== 'None' && f.coupon_code !== filters.coupon) return false;
    }
    return true;
  });

  const rowSet = new Set<string>();
  const colSet = new Set<string>();
  const cellFacts: Record<string, Record<string, FactSales[]>> = {};

  filteredFacts.forEach(fact => {
    const rVal = extractDimensionValue(fact, rowDim, rowLevel) || 'Unknown';
    const cVal = extractDimensionValue(fact, colDim, colLevel) || 'Unknown';

    rowSet.add(rVal);
    colSet.add(cVal);

    if (!cellFacts[rVal]) cellFacts[rVal] = {};
    if (!cellFacts[rVal][cVal]) cellFacts[rVal][cVal] = [];
    cellFacts[rVal][cVal].push(fact);
  });

  const rowLevels = Array.from(rowSet).sort();
  const colLevels = Array.from(colSet).sort();

  const matrix: Record<string, Record<string, number>> = {};
  const rowTotals: Record<string, number> = {};
  const colTotals: Record<string, number> = {};

  colLevels.forEach(col => {
    colTotals[col] = 0;
  });

  let minValue = Infinity;
  let maxValue = -Infinity;

  rowLevels.forEach(row => {
    matrix[row] = {};
    let rSum = 0;
    const allRowFacts: FactSales[] = [];

    colLevels.forEach(col => {
      const bucket = (cellFacts[row] && cellFacts[row][col]) || [];
      const val = computeMeasureValue(bucket, measure);
      matrix[row][col] = val;
      allRowFacts.push(...bucket);

      if (val > 0) {
        if (val < minValue) minValue = val;
        if (val > maxValue) maxValue = val;
      }

      rSum += val;
      colTotals[col] = (colTotals[col] || 0) + val;
    });

    rowTotals[row] = measure === 'aov' ? computeMeasureValue(allRowFacts, measure) : rSum;
  });

  if (minValue === Infinity) minValue = 0;
  if (maxValue === -Infinity) maxValue = 0;

  const grandTotal = measure === 'aov'
    ? computeMeasureValue(filteredFacts, measure)
    : Object.values(rowTotals).reduce((a, b) => a + b, 0);

  return {
    rowLevels,
    colLevels,
    matrix,
    rowTotals,
    colTotals,
    grandTotal,
    cellFacts,
    minValue,
    maxValue,
  };
}

export function exportPivotToCSV(
  pivot: PivotTableData,
  rowLabel: string,
  colLabel: string,
  measure: OLAPMeasure
): string {
  const header = [rowLabel, ...pivot.colLevels, 'Total'].map(h => `"${h}"`).join(',');
  const rows = pivot.rowLevels.map(r => {
    const cells = pivot.colLevels.map(c => pivot.matrix[r]?.[c] || 0);
    const rowTotal = pivot.rowTotals[r] || 0;
    return [`"${r}"`, ...cells, rowTotal].join(',');
  });

  const bottomTotalRow = [
    '"Total"',
    ...pivot.colLevels.map(c => pivot.colTotals[c] || 0),
    pivot.grandTotal,
  ].join(',');

  return [header, ...rows, bottomTotalRow].join('\n');
}

export interface ThreeYearSummaryRow {
  year: number;
  revenue: number;
  profit: number;
  orders: number;
  units: number;
  aov: number;
  yoyGrowthPct: number | null;
}

export function computeThreeYearSummary(facts: FactSales[]): ThreeYearSummaryRow[] {
  const years = [2024, 2025, 2026];
  const rows: ThreeYearSummaryRow[] = years.map(y => {
    const bucket = facts.filter(f => f.year === y);
    const revenue = bucket.reduce((a, f) => a + f.sales_amount, 0);
    const profit = bucket.reduce((a, f) => a + f.profit, 0);
    const units = bucket.reduce((a, f) => a + f.quantity_sold, 0);
    const orders = new Set(bucket.map(f => f.order_number)).size;
    return {
      year: y,
      revenue,
      profit,
      orders,
      units,
      aov: orders > 0 ? Math.round(revenue / orders) : 0,
      yoyGrowthPct: null,
    };
  });
  for (let i = 1; i < rows.length; i++) {
    const prev = rows[i - 1].revenue;
    if (prev > 0) {
      rows[i].yoyGrowthPct = Number((((rows[i].revenue - prev) / prev) * 100).toFixed(1));
    }
  }
  return rows;
}

export interface ForecastPoint {
  period: string;
  actual?: number;
  forecast: number;
  lowerBound: number;
  upperBound: number;
}

export function computePredictiveForecast(facts: FactSales[]): ForecastPoint[] {
  const yearSummary = computeThreeYearSummary(facts);
  const pts = yearSummary.map((r, i) => ({ x: i, y: r.revenue }));
  const n = pts.length || 1;
  const sumX = pts.reduce((a, p) => a + p.x, 0);
  const sumY = pts.reduce((a, p) => a + p.y, 0);
  const sumXY = pts.reduce((a, p) => a + p.x * p.y, 0);
  const sumXX = pts.reduce((a, p) => a + p.x * p.x, 0);
  const slope = (n * sumXY - sumX * sumY) / Math.max(1, n * sumXX - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;

  const baseMonthly2026 = (yearSummary[2]?.revenue || 0) / 12;
  const monthlySlope = slope / 12;

  const history: ForecastPoint[] = [
    { period: '2024 Avg/Mo', actual: Math.round((yearSummary[0]?.revenue || 0) / 12), forecast: Math.round((intercept) / 12), lowerBound: Math.round((intercept * 0.92) / 12), upperBound: Math.round((intercept * 1.08) / 12) },
    { period: '2025 Avg/Mo', actual: Math.round((yearSummary[1]?.revenue || 0) / 12), forecast: Math.round((intercept + slope) / 12), lowerBound: Math.round(((intercept + slope) * 0.92) / 12), upperBound: Math.round(((intercept + slope) * 1.08) / 12) },
    { period: '2026 Avg/Mo', actual: Math.round(baseMonthly2026), forecast: Math.round((intercept + 2 * slope) / 12), lowerBound: Math.round(((intercept + 2 * slope) * 0.92) / 12), upperBound: Math.round(((intercept + 2 * slope) * 1.08) / 12) },
  ];

  ['Jan 2027 (Est)', 'Feb 2027 (Est)', 'Mar 2027 (Est)'].forEach((label, idx) => {
    const fVal = Math.max(0, Math.round(baseMonthly2026 + monthlySlope * ((idx + 1) * 0.35)));
    history.push({
      period: label,
      forecast: fVal,
      lowerBound: Math.round(fVal * 0.91),
      upperBound: Math.round(fVal * 1.09),
    });
  });

  return history;
}

export interface DataCleaningReport {
  scanned: number;
  duplicatesRemoved: number;
  nullsFixed: number;
  outliersCorrected: number;
  standardized: number;
  timestamp: string;
}

export function runClientDataCleaning(facts: FactSales[]): {
  cleanedFacts: FactSales[];
  report: DataCleaningReport;
} {
  const seen = new Set<string>();
  let duplicatesRemoved = 0;
  let nullsFixed = 0;
  let outliersCorrected = 0;
  let standardized = 0;
  const cleanedFacts: FactSales[] = [];

  for (const f of facts) {
    const dedupKey = `${f.order_number}::${f.sku}::${f.year}`;
    if (seen.has(dedupKey)) {
      duplicatesRemoved++;
      continue;
    }
    seen.add(dedupKey);

    let discount = f.discount_amount;
    if (discount === null || discount === undefined || Number.isNaN(discount)) {
      discount = 0;
      nullsFixed++;
    }

    let sales = f.sales_amount;
    let qty = f.quantity_sold;
    if (sales < 0 || qty <= 0) {
      sales = Math.max(0, sales);
      qty = Math.max(1, qty);
      outliersCorrected++;
    }

    const cleanRegion = (f.region || 'NCR').trim();
    if (cleanRegion !== f.region) {
      standardized++;
    }

    cleanedFacts.push({
      ...f,
      discount_amount: discount,
      sales_amount: sales,
      quantity_sold: qty,
      region: cleanRegion,
    });
  }

  return {
    cleanedFacts,
    report: {
      scanned: facts.length,
      duplicatesRemoved,
      nullsFixed,
      outliersCorrected,
      standardized,
      timestamp: new Date().toLocaleTimeString('en-PH'),
    },
  };
}

export function answerNaturalLanguageQuery(
  query: string,
  facts: FactSales[],
  lowStockCount: number,
  soldOutCount: number
): string {
  const q = query.toLowerCase().trim();
  if (!q) return 'Ask about 3-year sales, top category, top region, forecast, AOV, returns, or inventory stock.';

  if (q.includes('3 year') || q.includes('three year') || q.includes('yoy') || q.includes('2024') || q.includes('2025')) {
    const rows = computeThreeYearSummary(facts);
    return rows
      .map(r => `${r.year}: ₱${r.revenue.toLocaleString('en-PH')} (${r.orders} orders${r.yoyGrowthPct !== null ? `, +${r.yoyGrowthPct}% YoY` : ''})`)
      .join(' | ');
  }

  if (q.includes('forecast') || q.includes('predict') || q.includes('2027') || q.includes('next')) {
    const fc = computePredictiveForecast(facts).slice(-3);
    return `3-Month Forecast: ${fc.map(p => `${p.period}: ₱${p.forecast.toLocaleString('en-PH')}`).join(' | ')}`;
  }

  if (q.includes('region') || q.includes('where') || q.includes('city') || q.includes('location')) {
    const map: Record<string, number> = {};
    facts.forEach(f => (map[f.region] = (map[f.region] || 0) + f.sales_amount));
    const sorted = Object.entries(map).sort((a, b) => b[1] - a[1]);
    return `Top Regions: ${sorted.slice(0, 3).map(([r, v], i) => `${i + 1}. ${r} (₱${v.toLocaleString('en-PH')})`).join(', ')}`;
  }

  if (q.includes('stock') || q.includes('sold out') || q.includes('inventory')) {
    return `Inventory Status: ${lowStockCount} low-stock formulas need reorder, ${soldOutCount} sold-out formulas.`;
  }

  if (q.includes('return') || q.includes('damage')) {
    const ret = facts.reduce((a, f) => a + f.returns_qty, 0);
    const dmg = facts.reduce((a, f) => a + f.damaged_qty, 0);
    return `3-Year Quality Metrics: ${ret} returned units, ${dmg} damaged units logged across ${facts.length} line items.`;
  }

  // Default: top category & overall AOV
  const catMap: Record<string, number> = {};
  facts.forEach(f => (catMap[f.category] = (catMap[f.category] || 0) + f.sales_amount));
  const topCats = Object.entries(catMap).sort((a, b) => b[1] - a[1]);
  const totalSales = facts.reduce((a, f) => a + f.sales_amount, 0);
  const totalOrders = new Set(facts.map(f => f.order_number)).size;
  const aov = totalOrders > 0 ? Math.round(totalSales / totalOrders) : 0;
  return `Top Category: ${topCats[0]?.[0] || 'Skincare'} (₱${(topCats[0]?.[1] || 0).toLocaleString('en-PH')}) · Overall 3-Year Revenue: ₱${totalSales.toLocaleString('en-PH')} · AOV: ₱${aov.toLocaleString('en-PH')}.`;
}
