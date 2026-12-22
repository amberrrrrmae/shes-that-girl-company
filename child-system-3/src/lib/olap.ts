import { Order, OrderItem, ProductCategory, PaymentMethod, SalesChannel } from './types';

export type Dimension = 'time' | 'category' | 'product' | 'region' | 'channel' | 'size' | 'payment';
export type Measure = 'revenue' | 'units' | 'orders' | 'aov';
export type DateGrain = 'day' | 'week' | 'month' | 'quarter' | 'year';
export type DateRange = '30d' | '90d' | '12m' | 'all';

export interface Slices {
  category?: ProductCategory | ProductCategory[];
  region?: string | string[];
  channel?: SalesChannel | SalesChannel[];
  product?: string | string[];
  size?: string | string[];
  payment?: PaymentMethod | PaymentMethod[];
}

export interface FactLine {
  orderId: string;
  orderNumber: string;
  date: string; // YYYY-MM-DD
  year: number;
  month: number;
  monthName: string;
  quarter: string;
  week: string;
  day: string;
  category: ProductCategory;
  productSlug: string;
  productName: string;
  region: string;
  province: string;
  channel: SalesChannel;
  size: string;
  payment: PaymentMethod;
  unitPrice: number;
  quantity: number;
  revenue: number;
}

export interface KpiData {
  revenue: number;
  orders: number;
  units: number;
  itemsPerOrder: number;
  aov: number;
}

export interface TrendPoint {
  period: string;
  revenue: number;
  orders: number;
  units: number;
}

export interface ShareItem {
  name: string;
  value: number;
  percentage: number;
  sublabel?: string;
}

export interface PivotSubRow {
  member: string;
  cells: Record<string, number>;
  total: number;
}

export interface PivotRow {
  member: string;
  cells: Record<string, number>;
  total: number;
  subRows?: PivotSubRow[];
}

export interface PivotTableData {
  rowDim: Dimension;
  colDim: Dimension;
  measure: Measure;
  columns: string[]; // period headers or member names
  rows: PivotRow[];
  columnTotals: Record<string, number>;
  grandTotal: number;
  maxValue: number;
  totalLines: number;
}

export function provinceToRegion(province: string): string {
  const p = province.toLowerCase();
  if (p.includes('metro manila') || p.includes('manila') || p.includes('taguig') || p.includes('makati')) return 'NCR';
  if (['cebu', 'iloilo', 'negros occidental'].some(x => p.includes(x))) return 'Visayas';
  if (['davao', 'misamis', 'zamboanga'].some(x => p.includes(x))) return 'Mindanao';
  return 'Luzon';
}

function getPeriodKey(dateStr: string, grain: DateGrain): string {
  const d = new Date(dateStr);
  const year = d.getFullYear();
  const month = d.getMonth(); // 0-11
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  switch (grain) {
    case 'day':
      return `${monthNames[month]} ${d.getDate()}`;
    case 'week': {
      const firstDayOfYear = new Date(year, 0, 1);
      const pastDaysOfYear = (d.getTime() - firstDayOfYear.getTime()) / 86400000;
      const weekNum = Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);
      return `W${weekNum} ${year}`;
    }
    case 'month':
      return `${monthNames[month]} ${year}`;
    case 'quarter': {
      const q = Math.floor(month / 3) + 1;
      return `Q${q} ${year}`;
    }
    case 'year':
      return `${year}`;
  }
}

export function extractFactLines(orders: Order[]): FactLine[] {
  // RULE: Only orders with status paid or fulfilled count
  const validOrders = orders.filter((o) => o.status === 'paid' || o.status === 'fulfilled');
  const lines: FactLine[] = [];

  for (const o of validOrders) {
    const d = new Date(o.order_date);
    const year = d.getFullYear();
    const month = d.getMonth() + 1;
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthName = monthNames[d.getMonth()];
    const quarter = `Q${Math.floor((month - 1) / 3) + 1} ${year}`;
    const day = `${monthName} ${d.getDate()}`;
    const week = `W${Math.ceil((d.getDate() + 6) / 7)} ${year}`;
    const region = provinceToRegion(o.province);

    for (const item of o.items) {
      lines.push({
        orderId: o.id,
        orderNumber: o.order_number,
        date: o.order_date,
        year,
        month,
        monthName,
        quarter,
        week,
        day,
        category: item.category,
        productSlug: item.product_slug,
        productName: item.name,
        region,
        province: o.province,
        channel: o.channel,
        size: item.size,
        payment: o.payment_method,
        unitPrice: item.unit_price,
        quantity: item.quantity,
        revenue: item.line_total
      });
    }
  }

  return lines;
}

export function filterFactLines(
  lines: FactLine[],
  range: DateRange,
  slices: Slices
): FactLine[] {
  // Reference date: latest date in orders (or 2026-11-29)
  const now = new Date('2026-11-29T23:59:59');

  let filtered = lines.filter((l) => {
    if (range === 'all') return true;
    const lineDate = new Date(l.date);
    const diffDays = (now.getTime() - lineDate.getTime()) / (1000 * 3600 * 24);

    if (range === '30d') return diffDays <= 30 && diffDays >= 0;
    if (range === '90d') return diffDays <= 90 && diffDays >= 0;
    if (range === '12m') return diffDays <= 365 && diffDays >= 0;
    return true;
  });

  if (slices.category) {
    const cats = Array.isArray(slices.category) ? slices.category : [slices.category];
    if (cats.length > 0) {
      filtered = filtered.filter((l) => cats.some((c) => c.toLowerCase() === l.category.toLowerCase()));
    }
  }
  if (slices.region) {
    const regs = Array.isArray(slices.region) ? slices.region : [slices.region];
    if (regs.length > 0) {
      filtered = filtered.filter((l) => regs.some((r) => r.toLowerCase() === l.region.toLowerCase()));
    }
  }
  if (slices.channel) {
    const chans = Array.isArray(slices.channel) ? slices.channel : [slices.channel];
    if (chans.length > 0) {
      filtered = filtered.filter((l) => chans.some((c) => c.toLowerCase() === l.channel.toLowerCase()));
    }
  }
  if (slices.product) {
    const prods = Array.isArray(slices.product) ? slices.product : [slices.product];
    if (prods.length > 0) {
      filtered = filtered.filter((l) => prods.includes(l.productSlug));
    }
  }
  if (slices.size) {
    const sizes = Array.isArray(slices.size) ? slices.size : [slices.size];
    if (sizes.length > 0) {
      filtered = filtered.filter((l) => sizes.some((s) => s.toLowerCase() === l.size.toLowerCase()));
    }
  }
  if (slices.payment) {
    const pays = Array.isArray(slices.payment) ? slices.payment : [slices.payment];
    if (pays.length > 0) {
      filtered = filtered.filter((l) => pays.includes(l.payment));
    }
  }

  return filtered;
}

export function calculateKpis(lines: FactLine[]): KpiData {
  const revenue = lines.reduce((acc, l) => acc + l.revenue, 0);
  const units = lines.reduce((acc, l) => acc + l.quantity, 0);
  const uniqueOrderIds = new Set(lines.map((l) => l.orderId));
  const orders = uniqueOrderIds.size;
  const itemsPerOrder = orders > 0 ? Number((units / orders).toFixed(1)) : 0;
  const aov = orders > 0 ? Math.round(revenue / orders) : 0;

  return {
    revenue,
    orders,
    units,
    itemsPerOrder,
    aov
  };
}

export function calculateTrend(lines: FactLine[], grain: DateGrain): TrendPoint[] {
  const map: Record<string, { revenue: number; units: number; orders: Set<string>; sortDate: string }> = {};

  for (const l of lines) {
    const period = getPeriodKey(l.date, grain);
    if (!map[period]) {
      map[period] = { revenue: 0, units: 0, orders: new Set(), sortDate: l.date };
    }
    map[period].revenue += l.revenue;
    map[period].units += l.quantity;
    map[period].orders.add(l.orderId);
    if (l.date < map[period].sortDate) {
      map[period].sortDate = l.date;
    }
  }

  // Sort periods chronologically
  const sortedPeriods = Object.keys(map).sort((a, b) => {
    return new Date(map[a].sortDate).getTime() - new Date(map[b].sortDate).getTime();
  });

  return sortedPeriods.map((period) => ({
    period,
    revenue: map[period].revenue,
    orders: map[period].orders.size,
    units: map[period].units
  }));
}

export function calculateShares(lines: FactLine[], dimension: 'category' | 'region' | 'channel' | 'product'): ShareItem[] {
  const totalRevenue = lines.reduce((acc, l) => acc + l.revenue, 0);
  const map: Record<string, { value: number; sublabel?: string }> = {};

  for (const l of lines) {
    let key = '';
    let sub = '';
    if (dimension === 'category') {
      key = l.category.toUpperCase();
    } else if (dimension === 'region') {
      key = l.region;
    } else if (dimension === 'channel') {
      key = l.channel.toUpperCase();
    } else if (dimension === 'product') {
      key = l.productName;
      sub = l.category.toUpperCase();
    }

    if (!map[key]) {
      map[key] = { value: 0, sublabel: sub };
    }
    map[key].value += l.revenue;
  }

  const items = Object.entries(map).map(([name, data]) => ({
    name,
    value: data.value,
    percentage: totalRevenue > 0 ? (data.value / totalRevenue) * 100 : 0,
    sublabel: data.sublabel
  }));

  return items.sort((a, b) => b.value - a.value);
}

function getDimensionValue(line: FactLine, dim: Dimension, grain: DateGrain): string {
  switch (dim) {
    case 'time':
      return getPeriodKey(line.date, grain);
    case 'category':
      return line.category.toUpperCase();
    case 'product':
      return line.productName;
    case 'region':
      return line.region;
    case 'channel':
      return line.channel.toUpperCase();
    case 'size':
      return line.size;
    case 'payment':
      return line.payment.toUpperCase().replace(/_/g, ' ');
  }
}

export function buildPivotTable(
  lines: FactLine[],
  rowDim: Dimension,
  colDim: Dimension,
  measure: Measure,
  grain: DateGrain
): PivotTableData {
  // Map row -> col -> array of matching lines
  const rowMembers = new Set<string>();
  const colMembers = new Set<string>();
  const cellMap: Record<string, Record<string, FactLine[]>> = {};

  // For subrows (hierarchical drill down over the same table)
  // e.g. Category row has child Products
  const subRowMap: Record<string, Record<string, Record<string, FactLine[]>>> = {};

  for (const l of lines) {
    const rowKey = getDimensionValue(l, rowDim, grain);
    const colKey = getDimensionValue(l, colDim, grain);

    rowMembers.add(rowKey);
    colMembers.add(colKey);

    if (!cellMap[rowKey]) cellMap[rowKey] = {};
    if (!cellMap[rowKey][colKey]) cellMap[rowKey][colKey] = [];
    cellMap[rowKey][colKey].push(l);

    // Subrows: if rowDim is category or region, child is product
    if (rowDim === 'category' || rowDim === 'region') {
      const childKey = l.productName;
      if (!subRowMap[rowKey]) subRowMap[rowKey] = {};
      if (!subRowMap[rowKey][childKey]) subRowMap[rowKey][childKey] = {};
      if (!subRowMap[rowKey][childKey][colKey]) subRowMap[rowKey][childKey][colKey] = [];
      subRowMap[rowKey][childKey][colKey].push(l);
    }
  }

  // Sort columns: if colDim is time, sort chronologically
  let cols = Array.from(colMembers);
  if (colDim === 'time') {
    // Find representative date
    const colFirstDate: Record<string, string> = {};
    for (const l of lines) {
      const key = getDimensionValue(l, colDim, grain);
      if (!colFirstDate[key] || l.date < colFirstDate[key]) {
        colFirstDate[key] = l.date;
      }
    }
    cols.sort((a, b) => new Date(colFirstDate[a] || 0).getTime() - new Date(colFirstDate[b] || 0).getTime());
  } else {
    cols.sort();
  }

  function computeMeasure(groupLines: FactLine[] | undefined): number {
    if (!groupLines || groupLines.length === 0) return 0;
    switch (measure) {
      case 'revenue':
        return groupLines.reduce((acc, l) => acc + l.revenue, 0);
      case 'units':
        return groupLines.reduce((acc, l) => acc + l.quantity, 0);
      case 'orders':
        return new Set(groupLines.map((l) => l.orderId)).size;
      case 'aov': {
        const rev = groupLines.reduce((acc, l) => acc + l.revenue, 0);
        const ords = new Set(groupLines.map((l) => l.orderId)).size;
        return ords > 0 ? Math.round(rev / ords) : 0;
      }
    }
  }

  let maxValue = 0;
  const columnTotals: Record<string, number> = {};
  for (const c of cols) {
    columnTotals[c] = 0;
  }

  const rows: PivotRow[] = [];

  for (const r of Array.from(rowMembers).sort()) {
    const cells: Record<string, number> = {};
    const rowLines: FactLine[] = [];

    for (const c of cols) {
      const g = cellMap[r]?.[c] || [];
      const val = computeMeasure(g);
      cells[c] = val;
      if (val > maxValue) maxValue = val;
      rowLines.push(...g);
    }

    const rowTotal = computeMeasure(rowLines);

    // Build subrows if applicable
    let subRows: PivotSubRow[] | undefined = undefined;
    if (subRowMap[r]) {
      subRows = Object.keys(subRowMap[r]).sort().map((subMember) => {
        const subCells: Record<string, number> = {};
        const subLines: FactLine[] = [];
        for (const c of cols) {
          const sg = subRowMap[r][subMember]?.[c] || [];
          const sVal = computeMeasure(sg);
          subCells[c] = sVal;
          subLines.push(...sg);
        }
        return {
          member: subMember,
          cells: subCells,
          total: computeMeasure(subLines)
        };
      });
    }

    rows.push({
      member: r,
      cells,
      total: rowTotal,
      subRows
    });
  }

  // Compute column totals
  for (const c of cols) {
    const colLines: FactLine[] = [];
    for (const r of rows) {
      const g = cellMap[r.member]?.[c] || [];
      colLines.push(...g);
    }
    columnTotals[c] = computeMeasure(colLines);
  }

  const grandTotal = computeMeasure(lines);

  return {
    rowDim,
    colDim,
    measure,
    columns: cols,
    rows,
    columnTotals,
    grandTotal,
    maxValue: maxValue > 0 ? maxValue : 1,
    totalLines: lines.length
  };
}
