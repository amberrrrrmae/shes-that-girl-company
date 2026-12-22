export interface ProductVariant {
  name: string;
  color?: string;
  sku?: string;
  price?: number;
  stock?: number;
  options?: string[];
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  brand: string;
  category: string;
  sub_category: string;
  sku: string;
  description: string;
  ingredients: string;
  how_to_use: string;
  price: number;
  sale_price?: number;
  cost: number;
  stock: number;
  reserved: number;
  sold: number;
  damaged: number;
  returned: number;
  reorder_level: number;
  skin_types: string[];
  concerns: string[];
  variants: (string | ProductVariant)[];
  rating: number;
  review_count: number;
  images: string[];
  is_new: boolean;
  is_best_seller: boolean;
  status: 'active' | 'archived' | 'draft';
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  parent: string | null;
  blurb: string;
  image: string;
  sub_categories: string[];
  sort: number;
}

export interface CartItem {
  product: Product;
  quantity: number;
  selectedVariant?: string;
}

export interface Coupon {
  id?: string;
  code: string;
  type: 'percent' | 'fixed' | 'free_shipping';
  value: number;
  min_spend: number;
  usage_limit: number;
  per_customer_limit: number;
  start_date: string;
  expiry_date: string;
  categories: string[];
  status: 'Active' | 'Expired' | 'Disabled' | 'Paused';
  used_count: number;
  description: string;
  target_audience?: 'All' | 'VIP' | 'First-Time';
}

export interface ShippingZone {
  id: string;
  name: string;
  region: string;
  region_code?: string;
  cities: string[];
  standard_fee: number;
  express_fee: number;
  days: string;
  is_active: boolean;
}

export type OrderStatus = 'Pending' | 'Placed' | 'Paid' | 'Packed' | 'Shipped' | 'Out for delivery' | 'Delivered' | 'Cancelled';

export interface OrderItemRecord {
  order_number: string;
  user_email: string;
  product_id: string;
  sku: string;
  name: string;
  category: string;
  sub_category: string;
  brand: string;
  unit_price: number;
  unit_cost: number;
  quantity: number;
  line_total: number;
  image: string;
}

export interface Order {
  order_number: string;
  user_email: string;
  user_id?: string;
  customer_name: string;
  phone: string;
  items_count: number;
  items: OrderItemRecord[];
  subtotal: number;
  discount: number;
  shipping_fee: number;
  points_redeemed: number;
  points_earned: number;
  total: number;
  payment_method: string;
  shipping_method: 'Standard' | 'Express' | 'Pick-up';
  coupon_code?: string;
  status: OrderStatus;
  address_line: string;
  barangay: string;
  city: string;
  province: string;
  region: string;
  postal_code: string;
  notes?: string;
  tracking_number?: string;
  placed_at: string;
  packed_at?: string;
  shipped_at?: string;
  out_for_delivery_at?: string;
  delivered_at?: string;
  eta: string;
  return_status?: 'None' | 'Requested' | 'Approved' | 'Rejected' | 'Refunded';
  mop_verified?: 'Pending' | 'Verified' | 'Rejected';
}

export interface User {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  role: 'customer' | 'manager' | 'admin';
  tier: 'Blush' | 'Rose' | 'Plum';
  points: number;
  total_spent: number;
  order_count: number;
  segment: 'New' | 'Loyal' | 'VIP';
  addresses: SavedAddress[];
  mfa_enabled?: boolean;
}

export interface SavedAddress {
  id: string;
  label: string;
  is_default: boolean;
  full_name: string;
  phone: string;
  address_line: string;
  barangay: string;
  city: string;
  province: string;
  region: string;
  postal_code: string;
  region_code?: string;
  province_code?: string | null;
  city_code?: string;
  barangay_code?: string;
  psgc_version?: string;
}

export interface RewardsLedger {
  id: string;
  user_email: string;
  type: 'earn' | 'redeem' | 'adjust' | 'expire';
  points: number;
  balance_after: number;
  order_number?: string;
  note: string;
  date: string;
}

export interface InventoryMovement {
  id: string;
  product_id: string;
  sku: string;
  product_name: string;
  type: 'sale' | 'stock-in' | 'damage' | 'return' | 'adjustment';
  quantity: number;
  note: string;
  order_ref?: string;
  balance_after: number;
  created_at: string;
}

export interface ReturnDamage {
  id: string;
  order_number: string;
  product_id: string;
  sku: string;
  product_name: string;
  type: 'return' | 'damage';
  quantity: number;
  reason: string;
  disposition: 'restock' | 'write-off' | 'quarantine';
  status: 'Pending' | 'Approved' | 'Completed' | 'Rejected';
  customer_email: string;
  note?: string;
  logged_at: string;
}

export interface SupportTicket {
  id: string;
  ticket_number: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  order_number?: string;
  status: 'Open' | 'In Progress' | 'Resolved';
  priority: 'Low' | 'Medium' | 'High';
  created_at: string;
  replies: {
    sender: 'customer' | 'agent';
    sender_name: string;
    message: string;
    created_at: string;
  }[];
}

export interface LoginAttempt {
  email: string;
  failed_count: number;
  locked_until: string | null;
  last_attempt: string;
  last_status: 'success' | 'failed' | 'locked';
}

export interface SecurityLog {
  id: string;
  email: string;
  event: string;
  detail: string;
  strikes: number;
  severity: 'low' | 'medium' | 'high';
  created_at: string;
}

// OLAP Dimensions & Fact schema
export interface FactSales {
  fact_id: string;
  order_number: string;
  order_date: string;
  // DimTime keys
  year: number;
  quarter: string; // Q1, Q2, Q3, Q4
  month: string;   // Jan, Feb...
  // DimProduct keys
  product_id: string;
  sku: string;
  product_name: string;
  category: string;
  sub_category: string;
  brand: string;
  // DimCustomer keys
  customer_email: string;
  customer_tier: 'Blush' | 'Rose' | 'Plum';
  customer_segment: 'New' | 'Loyal' | 'VIP';
  // DimLocation keys
  region: string;
  province: string;
  city: string;
  // DimPayment keys
  payment_method: string;
  // DimCoupon keys
  coupon_code: string;
  // Measures
  quantity_sold: number;
  sales_amount: number;
  cost_amount: number;
  profit: number;
  discount_amount: number;
  returns_qty: number;
  damaged_qty: number;
}

export interface SystemEmail {
  id: string;
  to: string;
  subject: string;
  category: 'Order' | 'Payment' | 'HQ Supplier' | 'Security';
  body: string;
  created_at: string;
  read: boolean;
}

export interface HqRestockNote {
  id: string;
  product_id: string;
  product_name: string;
  qty: number;
  note: string;
  status: 'Pending' | 'Supplier Contacted' | 'Cleared';
  created_at: string;
}
