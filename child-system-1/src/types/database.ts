// Database types for She's That Girl Co. — Poise on Paper (Organization #2)

export type OrganizationId = 1 | 2 | 3 | null; // 1: Clothing, 2: Journaling Essentials (Poise on Paper), 3: Skin Care & Beauty

export interface Organization {
  organization_id: number;
  name: string;
  slug: string;
  category: "Clothing" | "Journaling Essentials" | "Skin Care & Beauty";
  is_active: boolean;
  on_vacation: boolean;
  currency: "PHP";
  timezone: "Asia/Manila";
  contact_email: string;
  created_at: string;
}

export type UserRole = "customer" | "staff" | "manager" | "admin";

export interface CustomerAddress {
  address_id: string;
  user_id: string;
  label: string;
  recipient_name: string;
  phone: string;
  line1: string;
  city: string;
  province: string;
  postal_code: string;
  delivery_notes: string;
  is_default: boolean;
  created_at: string;
}

export interface Permission {
  permission_id: string;
  name: string;
  description: string;
  module: "catalog" | "inventory" | "orders" | "vouchers" | "rewards" | "reports" | "users" | "settings";
}

export interface RolePermission {
  role: UserRole;
  permission_id: string;
}

export interface User {
  user_id: string;
  organization_id: OrganizationId;
  email: string;
  full_name: string;
  phone?: string;
  role: UserRole;
  is_active: boolean;
  is_banned: boolean;
  email_verified: boolean;
  two_factor_enabled: boolean;
  two_factor_secret?: string;
  password_hash: string;
  last_login_at?: string;
  created_at: string;
  updated_at: string;
}

export interface Customer {
  customer_id: string;
  organization_id: number; // 2
  user_id: string;
  email: string;
  full_name: string;
  phone: string;
  tier: "Bronze Petal" | "Silver Petal" | "Gold Petal" | "VIP Bloom";
  points_balance: number; // Max 500 default cap
  points_earned_this_month: number; // Max 200 cap
  total_spent: number;
  order_count: number;
  city: string;
  province: string;
  region: string;
  segment: "New" | "Returning" | "VIP";
  bio?: string;
  birthday?: string;
  street_address?: string;
  notes?: string;
  created_at: string;
}

export interface StorefrontPresentationConfig {
  announcement_bar: string;
  announcement_text?: string;
  enable_announcement_bar?: boolean;
  hero_tag: string;
  hero_headline: string;
  hero_subheadline: string;
  featured_section_title: string;
  marquee_text: string;
}

export type ProductType = 
  | "Fountain Pen"
  | "Notebook Charm Selection"
  | "Jewelry"
  | "Pen Pouch"
  | "Planners"
  | "Stickers"
  | "Journal"
  | "Leather Journal"
  | "Reflective/diary"
  | "Bullet"
  | "Gratitude"
  | "Stream-of-consciousness"
  | "Prompt-based"
  | "Goal/planning"
  | "Travel"
  | "Art/visual";

export interface ProductVariant {
  variant_id: string;
  product_id: string;
  color_name: string;
  color_hex: string;
  charm_name: string;
  sku_suffix: string;
  stock_quantity: number;
  image_url: string;
}

export interface Product {
  product_id: string;
  organization_id: number; // 2
  sku: string;
  name: string;
  product_type: ProductType;
  description: string;
  price: number;
  sale_price: number | null;
  points_exclusive: boolean;
  points_cost: number | null; // e.g. 150 points
  units_on_hand: number;
  reorder_level: number; // 12
  is_active: boolean;
  is_visible: boolean;
  cover_type: "Croc-embossed Leather" | "Hardcover Linen" | "Raw Canvas" | "Hand-stitched Softcover";
  page_spec: string; // e.g. "160gsm bamboo paper, 192 pages, archival ink-safe"
  size: "A5 Compact" | "B6 Pocket" | "Standard Notebook";
  rating: number;
  review_count: number;
  image_primary: string;
  image_secondary: string;
  collection_name?: string;
  variants: ProductVariant[];
  created_at: string;
  updated_at: string;
}

export type OrderStatus = 
  | "Pending"
  | "Paid"
  | "Packed"
  | "Shipped"
  | "Out for delivery"
  | "Delivered"
  | "Cancelled"
  | "Return requested"
  | "Refunded";

export interface OrderItem {
  order_item_id: string;
  order_id: string;
  organization_id: number;
  product_id: string;
  product_name: string;
  sku: string;
  unit_price: number;
  quantity: number;
  total_price: number;
  selected_color: string;
  selected_charm: string;
  image_url: string;
  is_points_redemption: boolean;
  points_paid?: number;
}

export interface Order {
  order_id: string;
  organization_id: number; // 2
  order_number: string; // e.g. "ORD-2026-8942"
  receipt_number: string; // e.g. "RCPT-STG-2026-8942"
  customer_id: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: {
    line1: string;
    city: string;
    province: string;
    region?: string;
    postal_code: string;
    delivery_notes?: string;
    payment_channel?: string;
    payment_reference?: string;
    payment_proof_name?: string;
  };
  subtotal: number;
  discount_amount: number;
  voucher_code?: string;
  shipping_fee: number; // 120 or 0
  total_amount: number;
  status: OrderStatus;
  payment_method: "MariBank QR" | "LANDBANK QR" | "GCash" | "Cash on Delivery" | "Card / Bank";
  payment_status: "Pending" | "Awaiting Verification" | "Verified" | "Failed";
  payment_reference?: string;
  payment_proof_name?: string;
  gcash_screenshot_url?: string;
  points_earned: number;
  points_redeemed: number;
  courier_name?: string;
  tracking_number?: string;
  items: OrderItem[];
  created_at: string;
  updated_at: string;
}

export interface InventoryMovement {
  movement_id: string;
  organization_id: number;
  product_id: string;
  product_name: string;
  sku: string;
  type: "received" | "sold" | "damaged" | "returned" | "adjusted";
  quantity: number;
  stock_before: number;
  stock_after: number;
  reason?: string;
  user_name: string;
  reference_id?: string; // Order ID or Damage Claim ID
  created_at: string;
}

export interface Voucher {
  voucher_id: string;
  organization_id: OrganizationId; // null if company-wide (NEWBLOOM15, NEWFREESHIP)
  code: string;
  type: "percentage" | "fixed" | "shipping_discount" | "free_shipping";
  discount_value: number; // 15 for 15%, 60 for ₱60
  min_spend: number;
  max_discount_cap?: number;
  usage_limit_total: number;
  usage_count: number;
  usage_limit_per_user: number;
  start_date: string;
  end_date: string;
  status: "Draft" | "Scheduled" | "Active" | "Expired" | "Paused" | "Depleted";
  audience: "all" | "new_customers" | "vip" | "order_reward" | "individual";
  assigned_customer_id?: string;
  created_at: string;
}

export interface VoucherRedemption {
  redemption_id: string;
  organization_id: number;
  voucher_id: string;
  voucher_code: string;
  customer_id: string;
  order_id: string;
  discount_applied: number;
  redeemed_at: string;
}

export interface PointsTransaction {
  transaction_id: string;
  organization_id: number;
  customer_id: string;
  type: "earned" | "redeemed" | "expired" | "adjusted";
  points: number;
  order_id?: string;
  note: string;
  balance_after: number;
  created_at: string;
}

export interface PointsSettings {
  organization_id: number;
  earn_rate_php: number; // 399
  earn_points: number; // 10
  balance_cap: number; // 500
  per_order_cap: number; // 100
  monthly_cap: number; // 200
  expiration_months: number; // 12
  is_earning_enabled: boolean;
}

export interface DamageRecord {
  damage_id: string;
  organization_id: number;
  product_id: string;
  product_name: string;
  sku: string;
  quantity: number;
  unit_cost: number;
  total_loss: number;
  reason: "Warehouse water damage" | "Transit drop" | "Defective charm" | "Scratched leather" | "Cover tear";
  photo_url: string;
  logged_by: string;
  created_at: string;
}

export interface ReturnRequest {
  return_id: string;
  organization_id: number;
  order_id: string;
  order_number: string;
  customer_id: string;
  customer_name: string;
  customer_email: string;
  product_id: string;
  product_name: string;
  quantity: number;
  reason: "damaged" | "wrong item" | "defective" | "changed mind";
  preferred_resolution: "replacement" | "refund" | "store credit";
  condition_assessment?: "restock" | "damaged" | "dispose";
  status: "Requested" | "Approved" | "Item Received" | "Resolved" | "Rejected";
  photo_url?: string;
  customer_notes: string;
  staff_notes?: string;
  created_at: string;
  resolved_at?: string;
}

export interface SupportTicket {
  ticket_id: string;
  organization_id: number;
  ticket_number: string; // e.g. "TCK-109"
  customer_name: string;
  customer_email: string;
  subject: string;
  category: "Orders & Delivery" | "Returns & Exchanges" | "Payments & GCash" | "Product Inquiry" | "Rewards Points";
  status: "Open" | "In Progress" | "Waiting on Customer" | "Resolved";
  priority: "Low" | "Medium" | "High";
  order_id?: string;
  sla_deadline: string;
  created_at: string;
  messages: {
    message_id: string;
    sender: "customer" | "staff" | "manager";
    sender_name: string;
    content: string;
    timestamp: string;
  }[];
}

export interface EmailLog {
  email_id: string;
  organization_id: OrganizationId;
  recipient_email: string;
  recipient_name: string;
  subject: string;
  template_type: 
    | "welcome_verification"
    | "order_confirmation"
    | "payment_verified"
    | "payment_rejected"
    | "shipment_tracking"
    | "order_delivered"
    | "return_update"
    | "voucher_issued"
    | "voucher_expiring"
    | "points_cap_reached"
    | "back_in_stock"
    | "low_stock_alert"
    | "failed_attempt_lockout"
    | "password_reset"
    | "staff_invitation"
    | "weekly_digest";
  body_html: string;
  status: "Delivered" | "Queued" | "Simulated";
  sent_at: string;
}

export interface AuditLogEntry {
  audit_id: string;
  organization_id: OrganizationId;
  user_id: string;
  user_name: string;
  user_role: UserRole;
  action: string;
  module: string;
  ip_address: string;
  user_agent: string;
  timestamp: string;
  details: string;
}

export interface LoginAttempt {
  attempt_id: string;
  email: string;
  ip_address: string;
  timestamp: string;
  success: boolean;
  failed_count: number;
  locked_until?: string;
}
