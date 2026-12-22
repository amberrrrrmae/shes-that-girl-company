import { Order, Product, Customer, DamageRecord, ReturnRequest } from "../types/database";
import { normalizePhRegion } from "../data/phRegions";

// Snowflake Dimensions
export interface DimDate {
  date_key: number; // e.g. 20260515
  full_date: string;
  day_of_week: string;
  day_of_month: number;
  month_name: string;
  month_num: number;
  quarter: string; // Q1, Q2, Q3, Q4
  year: number; // 2026
}

export interface DimProductType {
  product_type_key: number;
  type_name: string;
  organization_name: string;
  organization_id: number;
}

export interface DimProduct {
  product_key: number;
  product_id: string;
  sku: string;
  product_name: string;
  product_type_key: number;
  product_type: string;
  cover_type: string;
  current_price: number;
  points_exclusive: boolean;
  effective_date: string;
  expiration_date: string | null;
  current_flag: boolean; // SCD Type 2
}

export interface DimLocation {
  location_key: number;
  city: string;
  province: string;
  region: string;
  country: "Philippines";
}

export interface DimCustomer {
  customer_key: number;
  customer_id: string;
  full_name: string;
  email: string;
  segment: "New" | "Returning" | "VIP";
  location_key: number;
  city: string;
  region: string;
}

// Galaxy Schema Facts
export interface FactSales {
  sales_key: number;
  date_key: number;
  product_key: number;
  customer_key: number;
  organization_id: number;
  order_number: string;
  payment_method: string;
  voucher_applied: string;
  quantity: number;
  unit_price: number;
  gross_sales: number;
  discount_amount: number;
  net_revenue: number;
  shipping_fee: number;
  points_earned: number;
}

export interface FactInventorySnapshot {
  snapshot_key: number;
  date_key: number;
  product_key: number;
  organization_id: number;
  opening_stock: number;
  units_received: number;
  units_sold: number;
  units_damaged: number;
  units_returned: number;
  adjustments: number;
  closing_stock: number;
  reorder_level: number;
  is_low_stock: boolean;
}

// Multidimensional Cube Cell
export interface OlapCubeCell {
  dimensionValues: Record<string, string>;
  measures: {
    quantity: number;
    grossSales: number;
    discountAmount: number;
    netRevenue: number;
    orderCount: number;
    aov: number;
    unitsDamaged: number;
    unitsReturned: number;
  };
}

export function buildDataWarehouse(
  orders: Order[],
  products: Product[],
  customers: Customer[],
  damages: DamageRecord[],
  returns: ReturnRequest[]
) {
  // 1. Build Dimensions
  const dimProductMap = new Map<string, DimProduct>();
  products.forEach((p, idx) => {
    dimProductMap.set(p.product_id, {
      product_key: 1000 + idx,
      product_id: p.product_id,
      sku: p.sku,
      product_name: p.name,
      product_type_key: 200 + (idx % 8),
      product_type: p.product_type,
      cover_type: p.cover_type,
      current_price: p.price,
      points_exclusive: p.points_exclusive,
      effective_date: "2026-01-01",
      expiration_date: null,
      current_flag: true,
    });
  });

  const dimCustomerMap = new Map<string, DimCustomer>();
  customers.forEach((c, idx) => {
    dimCustomerMap.set(c.customer_id, {
      customer_key: 5000 + idx,
      customer_id: c.customer_id,
      full_name: c.full_name,
      email: c.email,
      segment: c.segment,
      location_key: 300 + idx,
      city: c.city,
      region: c.region,
    });
  });

  // 2. Build FactSales (One row per order item)
  const factSalesList: FactSales[] = [];
  let salesKeyCounter = 1;

  orders.forEach((ord) => {
    const d = new Date(ord.created_at);
    const date_key = parseInt(
      `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`,
      10
    );

    const cust = dimCustomerMap.get(ord.customer_id) || {
      customer_key: 9999,
      customer_id: ord.customer_id,
      full_name: ord.customer_name,
      email: ord.customer_email,
      segment: "New" as const,
      location_key: 999,
      city: ord.shipping_address.city,
      region: normalizePhRegion(ord.shipping_address.region, ord.shipping_address.province || ord.shipping_address.city),
    };

    ord.items.forEach((item) => {
      const prod = dimProductMap.get(item.product_id);
      const gross = item.unit_price * item.quantity;
      const discount = ord.discount_amount / (ord.items.length || 1);
      const net = Math.max(0, gross - discount);

      factSalesList.push({
        sales_key: salesKeyCounter++,
        date_key,
        product_key: prod?.product_key || 1000,
        customer_key: cust.customer_key,
        organization_id: ord.organization_id,
        order_number: ord.order_number,
        payment_method: ord.payment_method,
        voucher_applied: ord.voucher_code || "None",
        quantity: item.quantity,
        unit_price: item.unit_price,
        gross_sales: gross,
        discount_amount: discount,
        net_revenue: net,
        shipping_fee: ord.shipping_fee,
        points_earned: ord.points_earned,
      });
    });
  });

  // 3. Build FactInventorySnapshot (Reconciliation per product)
  const factInventoryList: FactInventorySnapshot[] = products.map((p, idx) => {
    const soldCount = orders.reduce((sum, ord) => {
      const itm = ord.items.find((i) => i.product_id === p.product_id);
      return sum + (itm ? itm.quantity : 0);
    }, 0);

    const dmgCount = damages
      .filter((d) => d.product_id === p.product_id)
      .reduce((sum, d) => sum + d.quantity, 0);

    const retCount = returns
      .filter((r) => r.product_id === p.product_id && r.condition_assessment === "restock")
      .reduce((sum, r) => sum + r.quantity, 0);

    const openingStock = p.units_on_hand + soldCount + dmgCount - retCount;

    return {
      snapshot_key: 8000 + idx,
      date_key: 20261124,
      product_key: dimProductMap.get(p.product_id)?.product_key || 1000 + idx,
      organization_id: p.organization_id,
      opening_stock: openingStock,
      units_received: 0,
      units_sold: soldCount,
      units_damaged: dmgCount,
      units_returned: retCount,
      adjustments: 0,
      closing_stock: p.units_on_hand,
      reorder_level: p.reorder_level,
      is_low_stock: p.units_on_hand < p.reorder_level,
    };
  });

  return {
    dimensions: {
      products: Array.from(dimProductMap.values()),
      customers: Array.from(dimCustomerMap.values()),
    },
    facts: {
      sales: factSalesList,
      inventory: factInventoryList,
    },
  };
}
