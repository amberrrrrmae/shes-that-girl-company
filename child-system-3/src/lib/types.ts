export type ProductCategory = 'clothing' | 'bottoms' | 'bags' | 'footwear' | 'jewelry' | 'makeup';

export type ProductStatus = 'active' | 'draft';

export interface ProductColor {
  name: string;
  hex: string;
}

export interface ProductShade {
  name: string;
  hex?: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: ProductCategory;
  price: number;
  compare_at_price: number | null;
  badge: string | null;
  is_new: boolean;
  is_featured: boolean;
  images: string[];
  colors: ProductColor[];
  sizes: string[];
  stock: number;
  rating: number;
  review_count: number;
  description: string;
  details: string[];
  status: ProductStatus;
  sku?: string;
  brand?: string;
  sub_category?: string;
  unit_cost?: number;
  reorder_point?: number;
  materials?: string;
  care_notes?: string;
  shades?: ProductShade[];
  points_redeemable?: boolean;
}

export type OrderStatus = 'pending' | 'paid' | 'fulfilled' | 'cancelled' | 'refunded';
export type FulfilmentStage = 'Placed' | 'Packed' | 'Shipped' | 'Out for delivery' | 'Delivered';
export type PaymentMethod = 'card' | 'cash_on_delivery' | 'bank_transfer' | 'e_wallet';
export type SalesChannel = 'web' | 'mobile' | 'studio';

export interface OrderItem {
  product_id: string;
  product_slug: string;
  name: string;
  category: ProductCategory;
  size: string;
  color: string;
  quantity: number;
  unit_price: number;
  line_total: number;
  image?: string;
}

export interface Order {
  id: string;
  order_number: string; // e.g. "FT-84920"
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  address: string;
  city: string;
  province: string;
  postal_code: string;
  notes?: string;
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  total: number;
  status: OrderStatus;
  payment_method: PaymentMethod;
  channel: SalesChannel;
  order_date: string; // YYYY-MM-DD
  item_count: number;
  fulfilment_stage?: FulfilmentStage;
  tracking_number?: string;
  packed_at?: string | null;
  shipped_at?: string | null;
  out_for_delivery_at?: string | null;
  delivered_at?: string | null;
  points_redeemed?: number;
  points_discount?: number;
  redeemed_item_name?: string | null;
}

export interface InventoryMovement {
  id: string;
  product_id: string;
  sku: string;
  product_name: string;
  type: 'Stock-In' | 'Adjustment' | 'Damage' | 'Return' | 'Sale';
  delta: number;
  previous_stock: number;
  new_stock: number;
  reason: string;
  ref: string;
  created_by: string;
  created_at: string;
}

export interface ReturnDamage {
  id: string;
  order_number: string;
  sku: string;
  product_id: string;
  product_name: string;
  type: 'return' | 'damage';
  qty: number;
  reason: string;
  disposition: 'Restock' | 'Write-off' | 'Repair' | 'Pending';
  status: 'Pending' | 'Approved' | 'Completed' | 'Rejected';
  refund_amount: number;
  created_at: string;
}

export interface Coupon {
  id: string;
  code: string;
  type: 'percent' | 'fixed' | 'free_shipping';
  value: number;
  benefit?: string;
  target_audience?: 'All' | 'VIP' | 'First-Time';
  min_spend: number;
  usage_limit: number;
  per_customer_limit: number;
  used_count: number;
  start_date: string;
  expiry_date: string;
  status: 'Active' | 'Disabled' | 'Expired';
}

export type RewardTier = 'Blush' | 'Rose' | 'Plum';

export interface CustomerReward {
  email: string;
  name: string;
  tier: RewardTier;
  points: number;
  updated_at?: string;
}

export interface RewardsLedgerEntry {
  id: string;
  customer_email: string;
  delta: number;
  balance_after: number;
  reason: string;
  created_by: string;
  created_at: string;
}

export interface ShippingZone {
  id: string;
  region: string;
  cities: string;
  standard_fee: number;
  express_fee: number;
  eta_days: string;
  is_active: boolean;
}

export interface TicketMessage {
  sender: 'customer' | 'studio';
  name: string;
  body: string;
  at: string;
}

export interface SupportTicket {
  id: string;
  customer_name: string;
  customer_email: string;
  subject: string;
  status: 'Open' | 'In progress' | 'Resolved';
  priority: 'Low' | 'Medium' | 'High';
  messages: TicketMessage[];
  updated_at: string;
}

export interface LoginAttempt {
  id: string;
  email: string;
  success: boolean;
  reason?: string;
  user_agent?: string;
  created_at: string;
}

export interface SecurityLog {
  id: string;
  event: string;
  actor_email: string;
  severity: 'info' | 'warning' | 'critical';
  detail: string;
  created_at: string;
}

export interface StoreSettings {
  id: string;
  store_name: string;
  support_email: string;
  points_cap: number;
  earn_rate_peso?: number;
  redemption_value_peso?: number;
  free_shipping_threshold: number;
  default_shipping_fee: number;
  lockout_max_attempts: number;
  lockout_minutes: number;
}

export interface SystemEmail {
  id: string;
  category: 'Order Confirmation' | 'Payment Verification' | 'HQ PO Clearance' | 'Password Reset' | 'Customer Reply';
  recipient: string;
  subject: string;
  preview: string;
  status: 'Dispatched' | 'Cleared';
  unread: boolean;
  created_at: string;
}

export interface HqRestockNote {
  id: string;
  product_id: string;
  product_name: string;
  sku: string;
  need_qty: number;
  note: string;
  status: 'Pending' | 'Supplier Contacted' | 'Cleared';
  hq_reply?: string;
  created_at: string;
  updated_at: string;
}

export interface ArchiveReturnRequest {
  id: string;
  order_number: string;
  buyer_name: string;
  email: string;
  phone: string;
  address: string;
  product_name: string;
  sku: string;
  year: number;
  month: number;
  timestamp: string;
  reason: string;
  kind: 'return' | 'refund';
  amount: number;
  status: 'Pending' | 'Resolved' | 'Refunded' | 'Ignored';
}

export interface Review {
  id: string;
  product_slug: string;
  author_name: string;
  rating: number; // 1-5
  title?: string;
  body: string;
  size_bought: string;
  created_date?: string;
  order_id?: string;
  product_id?: string;
  verified_purchase?: boolean;
  updated_at?: string;
}

export interface Subscriber {
  id: string;
  email: string;
  source: string;
  created_date: string;
}

export interface CartItem {
  id: string; // unique item id: slug-size-color
  product: Product;
  size: string;
  color: string;
  quantity: number;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'customer' | 'manager';
}
