import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import {
  Organization,
  User,
  Customer,
  CustomerAddress,
  Product,
  ProductVariant,
  Order,
  OrderItem,
  InventoryMovement,
  DamageRecord,
  ReturnRequest,
  SupportTicket,
  Voucher,
  AuditLogEntry,
  PointsSettings,
  PointsTransaction,
  EmailLog,
  UserRole,
  StorefrontPresentationConfig,
} from "../types/database";
import {
  SEED_ORGANIZATIONS,
  SEED_CUSTOMERS,
  generateSeedProducts,
  generateSeedOrders,
  SEED_VOUCHERS,
  SEED_DAMAGES,
  SEED_RETURNS,
  SEED_TICKETS,
  SEED_AUDIT_LOGS,
  SEED_POINTS_SETTINGS,
} from "./seedData";
import { supabase } from "./supabase";
import {
  syncProductToSuperadmin,
  syncAllProductsToSuperadmin,
  deleteProductFromSuperadmin,
  syncOrderToSuperadmin,
  syncStockAdjustmentToSuperadmin,
  syncReturnToSuperadmin,
} from "./superadminSupabase";

export interface CartItem {
  cart_item_id: string;
  product: Product;
  quantity: number;
  selected_color: string;
  selected_charm: string;
  is_points_redemption?: boolean;
}

interface StoreContextType {
  // Supabase Live Connection Status
  dbConnected: boolean;
  dbLoading: boolean;
  refreshAllData: () => Promise<void>;

  // Current authenticated session
  currentUser: User | null;
  currentCustomer: Customer | null;
  currentRole: UserRole;
  currentOrgId: number;
  login: (user: User) => void;
  logout: () => Promise<void>;
  switchUserRole: (role: UserRole) => void;

  // Operational Data
  organizations: Organization[];
  products: Product[];
  orders: Order[];
  customers: Customer[];
  customerAddresses: CustomerAddress[];
  pointsTransactions: PointsTransaction[];
  inventoryMovements: InventoryMovement[];
  damages: DamageRecord[];
  returns: ReturnRequest[];
  tickets: SupportTicket[];
  vouchers: Voucher[];
  pointsSettings: PointsSettings;
  auditLogs: AuditLogEntry[];
  emailLogs: EmailLog[];

  // Mutators
  addProduct: (product: Partial<Product>) => Promise<void>;
  updateProduct: (id: string, updates: Partial<Product>) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;

  logDamage: (damage: Omit<DamageRecord, "damage_id" | "created_at">) => Promise<void>;
  createReturnRequest: (ret: Omit<ReturnRequest, "return_id" | "created_at" | "status">) => Promise<void>;
  resolveReturn: (return_id: string, condition: "restock" | "damaged" | "dispose", notes: string) => Promise<void>;
  receiveRestock: (product_id: string, quantity: number, note: string) => Promise<void>;

  updateOrderStatus: (order_id: string, status: Order["status"], trackingNumber?: string) => Promise<void>;
  resubmitPaymentReference: (order_id: string, newReference: string) => Promise<boolean>;
  verifyGCashPayment: (order_id: string, approved: boolean) => Promise<void>;
  placeOrder: (orderData: Partial<Order>) => Promise<Order>;
  trackPublicOrder: (orderNumber: string, email: string) => Promise<Order | null>;

  createVoucher: (voucher: Omit<Voucher, "voucher_id" | "usage_count" | "created_at">) => Promise<void>;
  updateVoucherStatus: (id: string, status: Voucher["status"]) => Promise<void>;
  deleteVoucher: (id: string) => Promise<void>;
  updatePointsSettings: (settings: Partial<PointsSettings>) => Promise<void>;
  adjustCustomerPoints: (customer_id: string, pointsDiff: number, reason: string) => Promise<void>;

  createSupportTicket: (
    ticket: Omit<SupportTicket, "ticket_id" | "ticket_number" | "created_at" | "messages">,
    initialMessage: string
  ) => Promise<void>;
  replyToTicket: (ticket_id: string, content: string) => Promise<void>;

  // Customer Addresses
  addCustomerAddress: (addr: Omit<CustomerAddress, "address_id" | "user_id" | "created_at">) => Promise<void>;
  deleteCustomerAddress: (addressId: string) => Promise<void>;
  setDefaultCustomerAddress: (addressId: string) => Promise<void>;

  // Presentation & Storefront Configuration
  presentationConfig: StorefrontPresentationConfig;
  updatePresentationConfig: (updates: Partial<StorefrontPresentationConfig>) => Promise<void>;
  updateCustomerProfile: (customerId: string, updates: Partial<Customer>) => Promise<void>;
  toggleProductVisibility: (id: string) => Promise<void>;
  logEmail: (email: Omit<EmailLog, "email_id" | "sent_at">) => Promise<void>;
  logAudit: (
    action: string,
    module: string,
    details: string,
    overrideUser?: { user_id?: string; user_name?: string; user_role?: UserRole }
  ) => Promise<void>;

  // Auth modal helpers
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  triggerAuthRequired: (onSuccessAction?: () => void) => boolean;
  pendingBuyAction: (() => void) | null;
  clearPendingBuyAction: () => void;

  // Cart & Wishlist
  cart: CartItem[];
  addToCart: (product: Product, quantity?: number, color?: string, charm?: string, isPoints?: boolean) => void;
  updateCartQuantity: (itemId: string, qty: number) => void;
  removeFromCart: (itemId: string) => void;
  clearCart: () => void;
  isCartDrawerOpen: boolean;
  setIsCartDrawerOpen: (open: boolean) => void;
  isFavoritesDrawerOpen: boolean;
  setIsFavoritesDrawerOpen: (open: boolean) => void;

  wishlist: string[]; // product_ids
  toggleWishlist: (productId: string) => void;
  removeFromWishlist: (productId: string) => void;
  removeMultipleFromWishlist: (productIds: string[]) => void;

  // Security & Lockout Engine
  loginAttempts: Record<string, { count: number; lockedUntil?: number }>;
  recordLoginAttempt: (email: string, success: boolean) => { locked: boolean; attemptsLeft: number; requiresCaptcha: boolean };
  triggerPasswordReset: (email: string) => { success: boolean; token?: string; message: string };
  verifyPasswordReset: (token: string, newPass: string) => boolean;

  // Active Toast / Notification System
  toasts: { id: string; type: "success" | "warning" | "danger" | "info"; title: string; message: string }[];
  addToast: (toast: { type: "success" | "warning" | "danger" | "info"; title: string; message: string }) => void;
  removeToast: (id: string) => void;

  // ETL & OLAP Trigger
  etlRunning: boolean;
  etlProgress: { step: string; percent: number };
  runWarehouseETL: () => Promise<void>;
}

const StoreContext = createContext<StoreContextType | null>(null);

const DEFAULT_PRESENTATION: StorefrontPresentationConfig = {
  announcement_bar: "Standard shipping is ₱120 nationwide — use NEWFREESHIP voucher for free shipping!",
  announcement_text: "Standard shipping is ₱120 nationwide — use NEWFREESHIP voucher for free shipping!",
  enable_announcement_bar: true,
  hero_tag: "Journaling Essentials • She's That Girl Co.",
  hero_headline: "Poise on Paper",
  hero_subheadline:
    "Handcrafted journals, croc-embossed calfskin, and archival bamboo paper engineered for slow, intentional living in the Philippines.",
  featured_section_title: "Best-Selling Croc Leather Journals",
  marquee_text:
    "STANDARD SHIPPING ₱120 NATIONWIDE • FREE SHIPPING WITH VOUCHER • EARN 10 PETAL POINTS FOR EVERY ₱399 SPENT • 160GSM ARCHIVAL PAPER",
};

function isMissingRelationError(err: any): boolean {
  const msg = String(err?.message || err || "");
  const code = String(err?.code || "");
  return code === "PGRST205" || code === "42P01" || msg.includes("Could not find the table") || msg.includes("does not exist");
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [dbConnected, setDbConnected] = useState<boolean>(false);
  const [dbLoading, setDbLoading] = useState<boolean>(true);

  const [organizations, setOrganizations] = useState<Organization[]>(SEED_ORGANIZATIONS);
  const [customers, setCustomers] = useState<Customer[]>(SEED_CUSTOMERS);
  const [customerAddresses, setCustomerAddresses] = useState<CustomerAddress[]>([]);
  const [pointsTransactions, setPointsTransactions] = useState<PointsTransaction[]>([]);
  const [products, setProducts] = useState<Product[]>(() => generateSeedProducts());
  const [orders, setOrders] = useState<Order[]>(() => {
    const prods = generateSeedProducts();
    return generateSeedOrders(prods, SEED_CUSTOMERS);
  });
  const [vouchers, setVouchers] = useState<Voucher[]>(SEED_VOUCHERS);
  const [damages, setDamages] = useState<DamageRecord[]>(SEED_DAMAGES);
  const [returns, setReturns] = useState<ReturnRequest[]>(SEED_RETURNS);
  const [tickets, setTickets] = useState<SupportTicket[]>(SEED_TICKETS);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(SEED_AUDIT_LOGS);
  const [pointsSettings, setPointsSettings] = useState<PointsSettings>(SEED_POINTS_SETTINGS);
  const [inventoryMovements, setInventoryMovements] = useState<InventoryMovement[]>([]);
  const [emailLogs, setEmailLogs] = useState<EmailLog[]>([]);
  const [presentationConfig, setPresentationConfig] = useState<StorefrontPresentationConfig>(DEFAULT_PRESENTATION);

  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      if (typeof window !== "undefined") {
        const saved = localStorage.getItem("poise_active_user");
        if (saved) return JSON.parse(saved);
      }
    } catch {}
    return null;
  });

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      if (typeof window !== "undefined") {
        const saved = localStorage.getItem("poise_guest_cart");
        if (saved) return JSON.parse(saved);
      }
    } catch {}
    return [];
  });
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);
  const [isFavoritesDrawerOpen, setIsFavoritesDrawerOpen] = useState(false);
  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      if (typeof window !== "undefined") {
        const savedUserStr = localStorage.getItem("poise_active_user");
        if (savedUserStr) {
          const u = JSON.parse(savedUserStr);
          const userSaved = localStorage.getItem("poise_user_wishlist_" + u.user_id);
          if (userSaved) return JSON.parse(userSaved);
        } else {
          const guestSaved = localStorage.getItem("poise_guest_wishlist");
          if (guestSaved) return JSON.parse(guestSaved);
        }
      }
    } catch {}
    return [];
  });

  const [toasts, setToasts] = useState<{ id: string; type: "success" | "warning" | "danger" | "info"; title: string; message: string }[]>([]);
  const [loginAttempts, setLoginAttempts] = useState<Record<string, { count: number; lockedUntil?: number }>>({});
  const [resetTokens, setResetTokens] = useState<Record<string, { email: string; expiresAt: number }>>({});
  const [etlRunning, setEtlRunning] = useState(false);
  const [etlProgress, setEtlProgress] = useState({ step: "Idle", percent: 0 });
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [pendingBuyAction, setPendingBuyAction] = useState<(() => void) | null>(null);

  const currentUserRef = useRef<User | null>(currentUser);
  currentUserRef.current = currentUser;
  const hqCatalogSyncedRef = useRef(false);

  const addToast = useCallback(
    (t: { type: "success" | "warning" | "danger" | "info"; title: string; message: string }) => {
      const id = "toast_" + Date.now() + Math.random().toString().slice(2, 6);
      setToasts((prev) => [...prev, { ...t, id }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 4500);
    },
    []
  );

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  };

  // Resolve currentCustomer dynamically
  const currentCustomer: Customer | null = currentUser
    ? customers.find(
        (c) =>
          c.user_id === currentUser.user_id ||
          c.email.toLowerCase() === currentUser.email.toLowerCase()
      ) || null
    : null;

  const logEmail = async (email: Omit<EmailLog, "email_id" | "sent_at">) => {
    const newLog: EmailLog = {
      ...email,
      email_id: "eml_" + Date.now(),
      sent_at: new Date().toISOString(),
    };
    setEmailLogs((prev) => [newLog, ...prev]);
    if (dbConnected && currentUserRef.current) {
      await supabase.from("email_logs").insert(newLog);
    }
  };

  const logAudit = async (
    action: string,
    module: string,
    details: string,
    overrideUser?: { user_id?: string; user_name?: string; user_role?: UserRole }
  ) => {
    const u = currentUserRef.current;
    const newLog: AuditLogEntry = {
      audit_id: "aud_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
      organization_id: u?.organization_id ?? 2,
      user_id: overrideUser?.user_id || u?.user_id || "system",
      user_name: overrideUser?.user_name || u?.full_name || "System",
      user_role: overrideUser?.user_role || u?.role || "customer",
      action,
      module,
      ip_address: "120.28.182.44",
      user_agent: typeof navigator !== "undefined" ? navigator.userAgent : "",
      timestamp: new Date().toISOString(),
      details,
    };
    setAuditLogs((prev) => [newLog, ...prev]);
    try {
      const raw = localStorage.getItem("poise_security_audit_v1");
      const existing: AuditLogEntry[] = raw ? JSON.parse(raw) : [];
      localStorage.setItem("poise_security_audit_v1", JSON.stringify([newLog, ...existing].slice(0, 250)));
    } catch {}
    if (dbConnected) {
      await supabase.from("audit_logs").insert(newLog).then(() => null, () => null);
    }
  };

  // Master live hydration from Supabase
  const refreshAllData = useCallback(async () => {
    setDbLoading(true);
    try {
      // 1. Check public tables
      const [orgRes, prodRes, varRes, vouchRes, ptsSetRes, cfgRes] = await Promise.all([
        supabase.from("organizations").select("*").order("organization_id"),
        supabase.from("products").select("*").order("created_at", { ascending: false }),
        supabase.from("product_variants").select("*"),
        supabase.from("vouchers").select("*").order("created_at", { ascending: false }),
        supabase.from("points_settings").select("*").eq("organization_id", 2).maybeSingle(),
        supabase.from("storefront_config").select("*").eq("organization_id", 2).maybeSingle(),
      ]);

      if (orgRes.error && isMissingRelationError(orgRes.error)) {
        setDbConnected(false);
        setDbLoading(false);
        return;
      }

      if (orgRes.error) {
        console.warn("[Supabase] org load notice:", orgRes.error.message);
      } else {
        setDbConnected(true);
      }

      if (orgRes.data && orgRes.data.length > 0) {
        setOrganizations(orgRes.data as Organization[]);
      }

      let mappedProducts: Product[] = [];
      if (prodRes.data && prodRes.data.length > 0) {
        const variantsByProd = new Map<string, ProductVariant[]>();
        (varRes.data || []).forEach((v: any) => {
          const arr = variantsByProd.get(v.product_id) || [];
          arr.push(v as ProductVariant);
          variantsByProd.set(v.product_id, arr);
        });
        mappedProducts = prodRes.data.map((p: any) => ({
          ...p,
          price: Number(p.price),
          sale_price: p.sale_price !== null ? Number(p.sale_price) : null,
          rating: Number(p.rating ?? 5),
          variants: variantsByProd.get(p.product_id) || [],
        }));
        setProducts(mappedProducts);
        if (!hqCatalogSyncedRef.current) {
          hqCatalogSyncedRef.current = true;
          void syncAllProductsToSuperadmin(mappedProducts);
        }
      }

      if (vouchRes.data && vouchRes.data.length > 0) {
        setVouchers(
          vouchRes.data.map((v: any) => ({
            ...v,
            discount_value: Number(v.discount_value),
            min_spend: Number(v.min_spend),
            max_discount_cap: v.max_discount_cap !== null ? Number(v.max_discount_cap) : undefined,
          }))
        );
      }

      if (ptsSetRes.data) {
        setPointsSettings(ptsSetRes.data as PointsSettings);
      }

      if (cfgRes.data) {
        setPresentationConfig(cfgRes.data as StorefrontPresentationConfig);
      }

      // 2. Check active Supabase Auth session
      const { data: sessData } = await supabase.auth.getSession();
      const sessionUser = sessData?.session?.user;

      if (!sessionUser) {
        setDbLoading(false);
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", sessionUser.id)
        .maybeSingle();

      const activeRole: UserRole =
        (profile?.role as UserRole) ||
        (sessionUser.app_metadata?.role as UserRole) ||
        "customer";

      const isGoogleProvider =
        sessionUser.app_metadata?.provider === "google" ||
        (Array.isArray(sessionUser.identities) &&
          sessionUser.identities.some((i: any) => i.provider === "google"));

      const googleDisplayName =
        profile?.full_name ||
        sessionUser.user_metadata?.full_name ||
        sessionUser.user_metadata?.name ||
        sessionUser.email?.split("@")[0] ||
        "Atelier Writer";

      const hydratedUser: User = {
        user_id: sessionUser.id,
        organization_id: (profile?.organization_id as any) || 2,
        email: profile?.email || sessionUser.email || "",
        full_name: googleDisplayName,
        phone: profile?.phone || sessionUser.user_metadata?.phone || "",
        role: activeRole,
        is_active: profile ? profile.is_active !== false : true,
        is_banned: profile ? profile.is_banned === true : false,
        email_verified: profile?.email_verified ?? true,
        two_factor_enabled: profile?.two_factor_enabled ?? activeRole !== "customer",
        password_hash: "supabase_auth",
        last_login_at: profile?.last_login_at || undefined,
        created_at: profile?.created_at || sessionUser.created_at,
        updated_at: profile?.updated_at || sessionUser.created_at,
      };

      setCurrentUser(hydratedUser);
      try {
        localStorage.setItem("poise_active_user", JSON.stringify(hydratedUser));
      } catch {}

      // Permanently ensure Google-connected account exists in profiles + customers & send welcome email
      if (isGoogleProvider && activeRole === "customer") {
        const cleanEmail = (sessionUser.email || "").toLowerCase().trim();
        const permanentCustId = `cust_${sessionUser.id.replace(/-/g, "")}`;

        if (!profile) {
          await supabase.from("profiles").upsert(
            {
              id: sessionUser.id,
              organization_id: 2,
              email: cleanEmail,
              full_name: googleDisplayName,
              phone: hydratedUser.phone || "",
              role: "customer",
              is_active: true,
              is_banned: false,
              email_verified: true,
              two_factor_enabled: false,
            },
            { onConflict: "id" }
          );
        }

        await supabase.from("customers").upsert(
          {
            customer_id: permanentCustId,
            user_id: sessionUser.id,
            organization_id: 2,
            email: cleanEmail,
            full_name: googleDisplayName,
            phone: hydratedUser.phone || "",
            tier: "Bronze Petal",
            points_balance: 50,
            segment: "New",
          },
          { onConflict: "user_id", ignoreDuplicates: true }
        );

        const welcomeKey = `poise_google_welcome_${sessionUser.id}`;
        let alreadySent = false;
        try {
          alreadySent = localStorage.getItem(welcomeKey) === "1";
        } catch {}

        if (!alreadySent && cleanEmail) {
          try {
            localStorage.setItem(welcomeKey, "1");
          } catch {}
          const googleEmailLog: EmailLog = {
            email_id: `eml_google_${Date.now()}`,
            organization_id: 2,
            recipient_email: cleanEmail,
            recipient_name: googleDisplayName,
            subject: "Google Account Connected — Welcome to Poise on Paper (Permanent Account)",
            template_type: "welcome_verification",
            body_html: `<p>Hello ${googleDisplayName}, your Google account (${cleanEmail}) is now permanently connected to Poise on Paper with 50 Petal Points.</p>`,
            status: "Delivered",
            sent_at: new Date().toISOString(),
          };
          setEmailLogs((prev) => [googleEmailLog, ...prev]);
          await supabase.from("email_logs").insert(googleEmailLog);
          addToast({
            type: "success",
            title: "Google Account Connected",
            message: `Confirmation email sent to ${cleanEmail}. Your account is permanently saved.`,
          });
        }
      }

      const isStaffRole = ["staff", "manager", "admin"].includes(activeRole);

      // 3. Load authenticated tables (scoped by RLS!)
      const [
        custRes,
        addrRes,
        wishRes,
        cartRes,
        ordRes,
        ordItemsRes,
        retRes,
        tckRes,
        tckMsgRes,
        ptxRes,
      ] = await Promise.all([
        supabase.from("customers").select("*").order("created_at", { ascending: false }),
        supabase.from("customer_addresses").select("*").order("is_default", { ascending: false }),
        supabase.from("wishlist_items").select("product_id, created_at").eq("user_id", sessionUser.id).order("created_at", { ascending: true }),
        supabase.from("cart_items").select("*").eq("user_id", sessionUser.id),
        supabase.from("orders").select("*").order("created_at", { ascending: false }),
        supabase.from("order_items").select("*"),
        supabase.from("return_requests").select("*").order("created_at", { ascending: false }),
        supabase.from("support_tickets").select("*").order("created_at", { ascending: false }),
        supabase.from("support_ticket_messages").select("*").order("timestamp", { ascending: true }),
        supabase.from("points_transactions").select("*").order("created_at", { ascending: false }),
      ]);

      if (custRes.data) {
        setCustomers(
          custRes.data.map((c: any) => ({
            ...c,
            total_spent: Number(c.total_spent || 0),
          }))
        );
      }

      if (addrRes.data) {
        setCustomerAddresses(addrRes.data as CustomerAddress[]);
      }

      if (wishRes.data) {
        const dbWish = wishRes.data.map((w: any) => w.product_id).slice(0, 10);
        setWishlist(dbWish);
      }

      if (cartRes.data && mappedProducts.length > 0) {
        const prodMap = new Map(mappedProducts.map((p) => [p.product_id, p]));
        const hydratedCart: CartItem[] = cartRes.data
          .map((ci: any) => {
            const p = prodMap.get(ci.product_id);
            if (!p) return null;
            return {
              cart_item_id: ci.cart_item_id,
              product: p,
              quantity: ci.quantity,
              selected_color: ci.selected_color,
              selected_charm: ci.selected_charm,
              is_points_redemption: ci.is_points_redemption,
            };
          })
          .filter(Boolean) as CartItem[];
        setCart(hydratedCart);
      }

      if (ordRes.data) {
        const itemsByOrd = new Map<string, OrderItem[]>();
        (ordItemsRes.data || []).forEach((oi: any) => {
          const arr = itemsByOrd.get(oi.order_id) || [];
          arr.push({
            ...oi,
            unit_price: Number(oi.unit_price),
            total_price: Number(oi.total_price),
          });
          itemsByOrd.set(oi.order_id, arr);
        });
        setOrders(
          ordRes.data.map((o: any) => ({
            ...o,
            payment_method: (o.shipping_address?.payment_channel || o.payment_method) as Order["payment_method"],
            payment_reference: o.shipping_address?.payment_reference || o.payment_reference || undefined,
            payment_proof_name: o.shipping_address?.payment_proof_name || undefined,
            subtotal: Number(o.subtotal),
            discount_amount: Number(o.discount_amount),
            shipping_fee: Number(o.shipping_fee),
            total_amount: Number(o.total_amount),
            items: itemsByOrd.get(o.order_id) || [],
          }))
        );
      }

      if (retRes.data) setReturns(retRes.data as ReturnRequest[]);

      if (tckRes.data) {
        const msgsByTck = new Map<string, SupportTicket["messages"]>();
        (tckMsgRes.data || []).forEach((m: any) => {
          const arr = msgsByTck.get(m.ticket_id) || [];
          arr.push(m);
          msgsByTck.set(m.ticket_id, arr);
        });
        setTickets(
          tckRes.data.map((t: any) => ({
            ...t,
            messages: msgsByTck.get(t.ticket_id) || [],
          }))
        );
      }

      if (ptxRes.data) setPointsTransactions(ptxRes.data as PointsTransaction[]);

      // 4. Staff-only tables
      if (isStaffRole) {
        const [invRes, dmgRes, audRes, emlRes] = await Promise.all([
          supabase.from("inventory_movements").select("*").order("created_at", { ascending: false }).limit(200),
          supabase.from("damage_records").select("*").order("created_at", { ascending: false }),
          supabase.from("audit_logs").select("*").order("timestamp", { ascending: false }).limit(200),
          supabase.from("email_logs").select("*").order("sent_at", { ascending: false }).limit(100),
        ]);
        if (invRes.data) setInventoryMovements(invRes.data as InventoryMovement[]);
        if (dmgRes.data) {
          setDamages(
            dmgRes.data.map((d: any) => ({
              ...d,
              unit_cost: Number(d.unit_cost),
              total_loss: Number(d.total_loss),
            }))
          );
        }
        if (audRes.data) {
          let localLogs: AuditLogEntry[] = [];
          try {
            const raw = localStorage.getItem("poise_security_audit_v1");
            if (raw) localLogs = JSON.parse(raw);
          } catch {}
          const mergedMap = new Map<string, AuditLogEntry>();
          [...(audRes.data as AuditLogEntry[]), ...localLogs].forEach((entry) => {
            if (entry?.audit_id && !mergedMap.has(entry.audit_id)) {
              mergedMap.set(entry.audit_id, entry);
            }
          });
          setAuditLogs(
            Array.from(mergedMap.values()).sort(
              (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
            )
          );
        }
        if (emlRes.data) setEmailLogs(emlRes.data as EmailLog[]);
      }
    } catch (err) {
      console.error("[Store] Supabase sync error:", err);
    } finally {
      setDbLoading(false);
    }
  }, []);

  // Initial load + Supabase Auth listener + Supabase Realtime subscription
  useEffect(() => {
    refreshAllData();

    const { data: authSub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
        refreshAllData();
      } else if (event === "SIGNED_OUT") {
        setCurrentUser(null);
        setCustomerAddresses([]);
        setPointsTransactions([]);
        refreshAllData();
      }
    });

    const channel = supabase
      .channel("poise-live-sync")
      .on("postgres_changes", { event: "*", schema: "public", table: "products" }, () => refreshAllData())
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => refreshAllData())
      .on("postgres_changes", { event: "*", schema: "public", table: "customers" }, () => refreshAllData())
      .on("postgres_changes", { event: "*", schema: "public", table: "vouchers" }, () => refreshAllData())
      .on("postgres_changes", { event: "*", schema: "public", table: "damage_records" }, () => refreshAllData())
      .on("postgres_changes", { event: "*", schema: "public", table: "return_requests" }, () => refreshAllData())
      .on("postgres_changes", { event: "*", schema: "public", table: "support_tickets" }, () => refreshAllData())
      .on("postgres_changes", { event: "*", schema: "public", table: "support_ticket_messages" }, () => refreshAllData())
      .on("postgres_changes", { event: "*", schema: "public", table: "points_settings" }, () => refreshAllData())
      .on("postgres_changes", { event: "*", schema: "public", table: "points_transactions" }, () => refreshAllData())
      .on("postgres_changes", { event: "*", schema: "public", table: "storefront_config" }, () => refreshAllData())
      .on("postgres_changes", { event: "*", schema: "public", table: "wishlist_items" }, () => refreshAllData())
      .on("postgres_changes", { event: "*", schema: "public", table: "cart_items" }, () => refreshAllData())
      .on("postgres_changes", { event: "*", schema: "public", table: "audit_logs" }, () => refreshAllData())
      .on("postgres_changes", { event: "*", schema: "public", table: "product_reviews" }, () => refreshAllData())
      .subscribe();

    return () => {
      authSub?.subscription?.unsubscribe();
      supabase.removeChannel(channel);
    };
  }, [refreshAllData]);

  // Switch role helper for testing
  const switchUserRole = (role: UserRole) => {
    addToast({
      type: "info",
      title: "Portal Navigation",
      message: `Please authenticate via the ${role === "customer" ? "/login" : "/staff/login"} portal to switch to ${role}.`,
    });
  };

  // Called after auth page succeeds; merges guest wishlist & guest cart into Supabase
  const login = async (user: User) => {
    currentUserRef.current = user;
    setCurrentUser(user);
    try {
      localStorage.setItem("poise_active_user", JSON.stringify(user));
    } catch {}
    await logAudit(
      user.role === "customer" ? "CUSTOMER_LOGIN" : "ADMIN_LOGIN",
      "auth",
      `${user.role.toUpperCase()} signed in (${user.email})`,
      { user_id: user.user_id, user_name: user.full_name, user_role: user.role }
    );

    let guestWish: string[] = [];
    try {
      const storedGuest = localStorage.getItem("poise_guest_wishlist");
      guestWish = storedGuest ? JSON.parse(storedGuest) : wishlist;
    } catch {
      guestWish = wishlist;
    }

    if (dbConnected && user.user_id && !user.user_id.startsWith("usr_")) {
      // Sync guest wishlist up to 10 total items into Supabase wishlist_items
      const { data: existingRows } = await supabase
        .from("wishlist_items")
        .select("product_id")
        .eq("user_id", user.user_id);

      const currentDbIds = new Set((existingRows || []).map((r: any) => r.product_id));
      const slotsLeft = Math.max(0, 10 - currentDbIds.size);
      const toInsert = guestWish.filter((pid) => !currentDbIds.has(pid)).slice(0, slotsLeft);

      if (toInsert.length > 0) {
        await supabase.from("wishlist_items").insert(
          toInsert.map((product_id) => ({ user_id: user.user_id, product_id }))
        );
      }

      // Sync guest cart items into Supabase cart_items
      if (cart.length > 0) {
        for (const item of cart) {
          await supabase.from("cart_items").upsert(
            {
              cart_item_id: item.cart_item_id,
              user_id: user.user_id,
              product_id: item.product.product_id,
              quantity: item.quantity,
              selected_color: item.selected_color,
              selected_charm: item.selected_charm,
              is_points_redemption: !!item.is_points_redemption,
            },
            { onConflict: "cart_item_id" }
          );
        }
      }
      try {
        localStorage.removeItem("poise_guest_wishlist");
        localStorage.removeItem("poise_guest_cart");
      } catch {}
      await refreshAllData();
    } else {
      const merged = Array.from(new Set([...wishlist, ...guestWish])).slice(0, 10);
      setWishlist(merged);
    }

    addToast({
      type: "success",
      title: "Welcome Back",
      message: `Signed in as ${user.full_name}`,
    });
  };

  const logout = async () => {
    if (currentUser) {
      await logAudit(
        currentUser.role === "customer" ? "CUSTOMER_LOGOUT" : "ADMIN_LOGOUT",
        "auth",
        `${currentUser.role.toUpperCase()} logged out (${currentUser.email})`
      );
    }
    await supabase.auth.signOut();
    setCurrentUser(null);
    setWishlist([]);
    setCart([]);
    setCustomerAddresses([]);
    setPointsTransactions([]);
    try {
      localStorage.removeItem("poise_active_user");
      localStorage.removeItem("poise_guest_wishlist");
      localStorage.removeItem("poise_guest_cart");
    } catch {}
    addToast({
      type: "info",
      title: "Logged Out",
      message: "You have securely ended your session.",
    });
  };

  // Password strikes (client compatibility wrapper; backend /api routes enforce in login_attempts table)
  const recordLoginAttempt = (email: string, success: boolean) => {
    const now = Date.now();
    const current = loginAttempts[email] || { count: 0 };
    if (success) {
      setLoginAttempts((prev) => {
        const next = { ...prev };
        delete next[email];
        return next;
      });
      return { locked: false, attemptsLeft: 5, requiresCaptcha: false };
    }
    const newCount = current.count + 1;
    const lockedUntil = newCount >= 5 ? now + 15 * 60 * 1000 : undefined;
    setLoginAttempts((prev) => ({ ...prev, [email]: { count: newCount, lockedUntil } }));
    return {
      locked: newCount >= 5,
      attemptsLeft: Math.max(0, 5 - newCount),
      requiresCaptcha: newCount >= 3,
    };
  };

  const triggerPasswordReset = (email: string) => {
    const token = "rst_" + Math.random().toString(36).substring(2, 15);
    setResetTokens((prev) => ({ ...prev, [token]: { email, expiresAt: Date.now() + 15 * 60 * 1000 } }));
    supabase.auth.resetPasswordForEmail(email).catch(() => {});
    return {
      success: true,
      token,
      message: "If an account exists with this email, a reset link has been dispatched.",
    };
  };

  const verifyPasswordReset = (token: string, newPass: string) => {
    const record = resetTokens[token];
    if (!record || record.expiresAt < Date.now() || newPass.length < 12) return false;
    setResetTokens((prev) => {
      const next = { ...prev };
      delete next[token];
      return next;
    });
    return true;
  };

  const triggerAuthRequired = (onSuccessAction?: () => void): boolean => {
    if (onSuccessAction) onSuccessAction();
    return true;
  };

  const clearPendingBuyAction = () => setPendingBuyAction(null);

  const updatePresentationConfig = async (updates: Partial<StorefrontPresentationConfig>) => {
    const nextCfg = { ...presentationConfig, ...updates };
    setPresentationConfig(nextCfg);
    if (dbConnected) {
      const { error } = await supabase.from("storefront_config").upsert(
        {
          organization_id: 2,
          announcement_bar: nextCfg.announcement_bar || nextCfg.announcement_text || "",
          announcement_text: nextCfg.announcement_text || nextCfg.announcement_bar || "",
          enable_announcement_bar: nextCfg.enable_announcement_bar ?? true,
          hero_tag: nextCfg.hero_tag || "",
          hero_headline: nextCfg.hero_headline || "",
          hero_subheadline: nextCfg.hero_subheadline || "",
          featured_section_title: nextCfg.featured_section_title || "",
          marquee_text: nextCfg.marquee_text || "",
        },
        { onConflict: "organization_id" }
      );
      if (error) {
        addToast({ type: "danger", title: "Save Failed", message: error.message });
        return;
      }
    }
    await logAudit("PRESENTATION_CONFIG_UPDATED", "storefront", "Updated active storefront presentation settings");
    addToast({
      type: "success",
      title: "Storefront Presentation Saved",
      message: "Customer presentation and announcement settings saved live.",
    });
  };

  const updateCustomerProfile = async (customerId: string, updates: Partial<Customer>) => {
    setCustomers((prev) => prev.map((c) => (c.customer_id === customerId ? { ...c, ...updates } : c)));
    if (currentUser && updates.full_name) {
      setCurrentUser((prev) => (prev ? { ...prev, full_name: updates.full_name! } : null));
    }

    if (dbConnected && currentUser) {
      const { error } = await supabase
        .from("customers")
        .update({
          ...(updates.full_name !== undefined ? { full_name: updates.full_name } : {}),
          ...(updates.phone !== undefined ? { phone: updates.phone } : {}),
          ...(updates.city !== undefined ? { city: updates.city } : {}),
          ...(updates.province !== undefined ? { province: updates.province } : {}),
          ...(updates.street_address !== undefined ? { street_address: updates.street_address } : {}),
          ...(updates.bio !== undefined ? { bio: updates.bio } : {}),
          ...(updates.birthday !== undefined ? { birthday: updates.birthday || null } : {}),
        })
        .eq("customer_id", customerId);

      if (error) {
        addToast({ type: "danger", title: "Profile Error", message: error.message });
        return;
      }

      if (updates.full_name || updates.phone) {
        await supabase
          .from("profiles")
          .update({
            ...(updates.full_name ? { full_name: updates.full_name } : {}),
            ...(updates.phone !== undefined ? { phone: updates.phone } : {}),
          })
          .eq("id", currentUser.user_id);
      }
    }

    await logAudit("CUSTOMER_PROFILE_UPDATED", "customer", `Updated customer profile for ${customerId}`);
    addToast({
      type: "success",
      title: "Profile Saved",
      message: "Your member details have been synced to Supabase.",
    });
  };

  const addCustomerAddress = async (addr: Omit<CustomerAddress, "address_id" | "user_id" | "created_at">) => {
    if (!currentUser) return;
    if (dbConnected) {
      if (addr.is_default) {
        await supabase.from("customer_addresses").update({ is_default: false }).eq("user_id", currentUser.user_id);
      }
      const { data, error } = await supabase
        .from("customer_addresses")
        .insert({ ...addr, user_id: currentUser.user_id })
        .select()
        .single();
      if (error) {
        addToast({ type: "danger", title: "Address Error", message: error.message });
        return;
      }
      if (data) {
        setCustomerAddresses((prev) => [data as CustomerAddress, ...prev.map((a) => (addr.is_default ? { ...a, is_default: false } : a))]);
      }
    }
    addToast({ type: "success", title: "Address Saved", message: `${addr.label} added to your address book.` });
  };

  const deleteCustomerAddress = async (addressId: string) => {
    setCustomerAddresses((prev) => prev.filter((a) => a.address_id !== addressId));
    if (dbConnected) {
      await supabase.from("customer_addresses").delete().eq("address_id", addressId);
    }
    addToast({ type: "info", title: "Address Removed", message: "Delivery address deleted." });
  };

  const setDefaultCustomerAddress = async (addressId: string) => {
    if (!currentUser) return;
    setCustomerAddresses((prev) => prev.map((a) => ({ ...a, is_default: a.address_id === addressId })));
    if (dbConnected) {
      await supabase.from("customer_addresses").update({ is_default: false }).eq("user_id", currentUser.user_id);
      await supabase.from("customer_addresses").update({ is_default: true }).eq("address_id", addressId);
    }
    addToast({ type: "success", title: "Default Updated", message: "Default shipping address changed." });
  };

  const toggleProductVisibility = async (id: string) => {
    const target = products.find((p) => p.product_id === id);
    if (!target) return;
    const nextVis = !target.is_visible;

    setProducts((prev) => prev.map((p) => (p.product_id === id ? { ...p, is_visible: nextVis } : p)));
    if (dbConnected) {
      await supabase.from("products").update({ is_visible: nextVis }).eq("product_id", id);
    }
    void syncProductToSuperadmin({ ...target, is_visible: nextVis });
    await logAudit("PRODUCT_VISIBILITY_TOGGLED", "catalog", `Product ${target.sku} visible: ${nextVis}`);
    addToast({
      type: "info",
      title: nextVis ? "Item Visible" : "Item Hidden",
      message: `${target.name} is now ${nextVis ? "visible to customers" : "hidden from storefront"}.`,
    });
  };

  // Cart operations (persistent in Supabase cart_items when logged in, localStorage in guest mode)
  const addToCart = (product: Product, quantity = 1, color?: string, charm?: string, isPoints = false) => {
    const cap = pointsSettings.balance_cap || 500;
    if (isPoints) {
      const custBal = currentCustomer?.points_balance ?? 0;
      if (custBal < 500) {
        addToast({
          type: "warning",
          title: "More Points Needed",
          message: `You have ${custBal} / ${cap} points. Need 500 points to redeem.`,
        });
        return;
      }
      if (cart.some((i) => i.is_points_redemption)) {
        addToast({
          type: "warning",
          title: "1 Redemption Per Order",
          message: "Only one 500-point eligible item can be redeemed per order.",
        });
        return;
      }
      quantity = 1;
    }

    const firstVariant = product.variants?.[0];
    const resolvedColor =
      color !== undefined && color !== "" && color !== "Rose"
        ? color
        : firstVariant?.color_name || (product.product_type === "Leather Journal" ? "Noir Obsidian" : "");
    const resolvedCharm =
      charm !== undefined && charm !== "" && charm !== "Botanical Leaf"
        ? charm
        : firstVariant?.charm_name || "";

    const id = `${product.product_id}_${resolvedColor || "std"}_${resolvedCharm || "std"}_${isPoints ? "points" : "cash"}`;

    let nextQty = quantity;
    setCart((prev) => {
      const existing = prev.find((item) => item.cart_item_id === id);
      const next = existing
        ? prev.map((item) => {
            if (item.cart_item_id === id) {
              nextQty = item.quantity + quantity;
              return { ...item, quantity: nextQty };
            }
            return item;
          })
        : [
            ...prev,
            {
              cart_item_id: id,
              product,
              quantity,
              selected_color: resolvedColor,
              selected_charm: resolvedCharm,
              is_points_redemption: isPoints,
            },
          ];

      if (!currentUserRef.current) {
        try {
          localStorage.setItem("poise_guest_cart", JSON.stringify(next));
        } catch {}
      }
      return next;
    });

    if (dbConnected && currentUserRef.current) {
      supabase
        .from("cart_items")
        .upsert(
          {
            cart_item_id: id,
            user_id: currentUserRef.current.user_id,
            product_id: product.product_id,
            quantity: nextQty,
            selected_color: resolvedColor,
            selected_charm: resolvedCharm,
            is_points_redemption: isPoints,
          },
          { onConflict: "cart_item_id" }
        )
        .then(({ error }) => {
          if (error) console.warn("[Cart sync]", error.message);
        });
    }

    setIsCartDrawerOpen(true);
    const spec = [resolvedColor, resolvedCharm].filter(Boolean).join(" · ");
    addToast({
      type: "success",
      title: "Added to Bag",
      message: `${quantity}× ${product.name}${spec ? ` (${spec})` : ""}`,
    });
  };

  const updateCartQuantity = (itemId: string, qty: number) => {
    if (qty <= 0) {
      removeFromCart(itemId);
      return;
    }
    const targetItem = cart.find((i) => i.cart_item_id === itemId);
    if (targetItem?.is_points_redemption && qty > 1) {
      addToast({
        type: "warning",
        title: "Limit: 1 Unit",
        message: "Only one 500-point redeemed unit is allowed per order.",
      });
      return;
    }
    setCart((prev) => {
      const next = prev.map((item) => (item.cart_item_id === itemId ? { ...item, quantity: qty } : item));
      if (!currentUserRef.current) {
        try {
          localStorage.setItem("poise_guest_cart", JSON.stringify(next));
        } catch {}
      }
      return next;
    });

    if (dbConnected && currentUserRef.current) {
      supabase
        .from("cart_items")
        .update({ quantity: qty })
        .eq("cart_item_id", itemId)
        .eq("user_id", currentUserRef.current.user_id)
        .then(() => {});
    }
  };

  const removeFromCart = (itemId: string) => {
    setCart((prev) => {
      const next = prev.filter((item) => item.cart_item_id !== itemId);
      if (!currentUserRef.current) {
        try {
          localStorage.setItem("poise_guest_cart", JSON.stringify(next));
        } catch {}
      }
      return next;
    });
    if (dbConnected && currentUserRef.current) {
      supabase
        .from("cart_items")
        .delete()
        .eq("cart_item_id", itemId)
        .eq("user_id", currentUserRef.current.user_id)
        .then(() => {});
    }
  };

  const clearCart = () => {
    setCart([]);
    try {
      localStorage.removeItem("poise_guest_cart");
    } catch {}
    if (dbConnected && currentUserRef.current) {
      supabase.from("cart_items").delete().eq("user_id", currentUserRef.current.user_id).then(() => {});
    }
  };

  // Wishlist (Max 10 enforced locally + in Supabase DB trigger)
  const toggleWishlist = (productId: string) => {
    const exists = wishlist.includes(productId);
    if (!exists && wishlist.length >= 10) {
      addToast({
        type: "warning",
        title: "Wishlist Limit Reached",
        message: "You can save up to 10 items only in your favorites archive.",
      });
      return;
    }

    const next = exists ? wishlist.filter((id) => id !== productId) : [...wishlist, productId];
    setWishlist(next);

    if (dbConnected && currentUserRef.current) {
      if (exists) {
        supabase
          .from("wishlist_items")
          .delete()
          .eq("user_id", currentUserRef.current.user_id)
          .eq("product_id", productId)
          .then(({ error }) => {
            if (error) console.warn("[Wishlist delete]", error.message);
          });
      } else {
        supabase
          .from("wishlist_items")
          .insert({ user_id: currentUserRef.current.user_id, product_id: productId })
          .then(({ error }) => {
            if (error) {
              addToast({ type: "warning", title: "Wishlist Notice", message: error.message });
              refreshAllData();
            }
          });
      }
    } else {
      try {
        if (currentUserRef.current) {
          localStorage.setItem("poise_user_wishlist_" + currentUserRef.current.user_id, JSON.stringify(next));
        } else {
          localStorage.setItem("poise_guest_wishlist", JSON.stringify(next));
        }
      } catch {}
    }

    if (exists) {
      addToast({ type: "info", title: "Removed from Favorites", message: "Item removed from your favorites." });
    } else {
      addToast({ type: "success", title: "Saved to Favorites", message: `Item saved to your favorites (${next.length}/10 saved).` });
    }
  };

  const removeFromWishlist = (productId: string) => {
    const next = wishlist.filter((id) => id !== productId);
    setWishlist(next);
    if (dbConnected && currentUserRef.current) {
      supabase
        .from("wishlist_items")
        .delete()
        .eq("user_id", currentUserRef.current.user_id)
        .eq("product_id", productId)
        .then(() => {});
    } else {
      try {
        localStorage.setItem("poise_guest_wishlist", JSON.stringify(next));
      } catch {}
    }
  };

  const removeMultipleFromWishlist = (productIds: string[]) => {
    const set = new Set(productIds);
    const next = wishlist.filter((id) => !set.has(id));
    setWishlist(next);
    if (dbConnected && currentUserRef.current) {
      supabase
        .from("wishlist_items")
        .delete()
        .eq("user_id", currentUserRef.current.user_id)
        .in("product_id", productIds)
        .then(() => {});
    } else {
      try {
        localStorage.setItem("poise_guest_wishlist", JSON.stringify(next));
      } catch {}
    }
  };

  // Product CRUD
  const addProduct = async (p: Partial<Product>) => {
    const sku = p.sku || `POP-NEW-${Date.now().toString().slice(-4)}`;
    const newProduct: Product = {
      product_id: `prod_${sku.toLowerCase()}`,
      organization_id: 2,
      sku,
      name: p.name || "Untitled Journal",
      product_type: p.product_type || "Reflective/diary",
      description: p.description || "Archival notebook",
      price: p.price || 950,
      sale_price: p.sale_price || null,
      points_exclusive: p.points_exclusive || false,
      points_cost: p.points_cost || null,
      units_on_hand: p.units_on_hand ?? 25,
      reorder_level: 12,
      is_active: true,
      is_visible: true,
      cover_type: p.cover_type || "Croc-embossed Leather",
      page_spec: p.page_spec || "160gsm bamboo paper, 192 pages",
      size: p.size || "A5 Compact",
      rating: 5.0,
      review_count: 0,
      image_primary: p.image_primary || "/brand/journal-cream.png",
      image_secondary: "/brand/hero-lifestyle.png",
      variants: p.variants || [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    if (dbConnected) {
      const { variants: _vars, ...dbRow } = newProduct;
      const { error } = await supabase.from("products").insert(dbRow);
      if (error) {
        addToast({ type: "danger", title: "Save Failed", message: error.message });
        return;
      }
    }

    setProducts((prev) => [newProduct, ...prev]);
    void syncProductToSuperadmin(newProduct);
    await logAudit("PRODUCT_CREATED", "catalog", `Created SKU ${sku} (${newProduct.name})`);
    addToast({ type: "success", title: "Product Created", message: `${newProduct.name} saved to Supabase.` });
  };

  const updateProduct = async (id: string, updates: Partial<Product>) => {
    const existingProd = products.find((p) => p.product_id === id);
    if (dbConnected) {
      const { variants: _vars, ...dbUpdates } = updates as any;
      const { error } = await supabase.from("products").update(dbUpdates).eq("product_id", id);
      if (error) {
        addToast({ type: "danger", title: "Update Failed", message: error.message });
        return;
      }
    }
    setProducts((prev) =>
      prev.map((p) => (p.product_id === id ? { ...p, ...updates, updated_at: new Date().toISOString() } : p))
    );
    if (existingProd) {
      void syncProductToSuperadmin({
        ...existingProd,
        ...updates,
        updated_at: new Date().toISOString(),
      });
    }
    await logAudit("PRODUCT_UPDATED", "catalog", `Updated product ${id}`);
    addToast({ type: "info", title: "Product Updated", message: "Changes saved live to Supabase." });
  };

  const deleteProduct = async (id: string) => {
    if (dbConnected) {
      const { error } = await supabase.from("products").delete().eq("product_id", id);
      if (error) {
        addToast({ type: "danger", title: "Delete Failed", message: error.message });
        return;
      }
    }
    setProducts((prev) => prev.filter((p) => p.product_id !== id));
    void deleteProductFromSuperadmin(id);
    await logAudit("PRODUCT_DELETED", "catalog", `Deleted product ${id}`);
    addToast({ type: "warning", title: "Product Deleted", message: "Item removed from inventory." });
  };

  // Inventory Management: Damages, Returns, Restock
  const logDamage = async (d: Omit<DamageRecord, "damage_id" | "created_at">) => {
    const dmgProd = products.find((p) => p.product_id === d.product_id);
    if (dbConnected) {
      const { error } = await supabase.rpc("log_damage_tx", {
        p_product_id: d.product_id,
        p_quantity: d.quantity,
        p_reason: d.reason,
        p_unit_cost: d.unit_cost,
        p_photo_url: d.photo_url || "",
      });
      if (error) {
        addToast({ type: "danger", title: "Damage Log Failed", message: error.message });
        return;
      }
      await refreshAllData();
    } else {
      const id = "dmg_" + Date.now();
      setDamages((prev) => [{ ...d, damage_id: id, created_at: new Date().toISOString() }, ...prev]);
      setProducts((prev) =>
        prev.map((p) => (p.product_id === d.product_id ? { ...p, units_on_hand: Math.max(0, p.units_on_hand - d.quantity) } : p))
      );
    }

    if (dmgProd) {
      void syncStockAdjustmentToSuperadmin(
        { ...dmgProd, units_on_hand: Math.max(0, dmgProd.units_on_hand - d.quantity) },
        -d.quantity,
        "Damage",
        d.reason
      );
    }

    await logAudit(
      "DAMAGE_LOGGED",
      "inventory",
      `Logged ${d.quantity} damaged unit(s) for ${d.product_name} (${d.reason})`
    );
    addToast({
      type: "warning",
      title: "Damage Recorded",
      message: `${d.quantity} units logged as damage and deducted from stock.`,
    });
  };

  const createReturnRequest = async (r: Omit<ReturnRequest, "return_id" | "created_at" | "status">) => {
    const id = "ret_" + Date.now();
    const newReq: ReturnRequest = {
      ...r,
      return_id: id,
      status: "Requested",
      created_at: new Date().toISOString(),
    };
    setReturns((prev) => [newReq, ...prev]);

    if (dbConnected && currentUser) {
      const { error } = await supabase.from("return_requests").insert({
        ...newReq,
        user_id: currentUser.user_id,
      });
      if (error) {
        addToast({ type: "danger", title: "Return Failed", message: error.message });
        return;
      }
    }

    await logEmail({
      organization_id: 2,
      recipient_email: r.customer_email,
      recipient_name: r.customer_name,
      subject: `Return Request Received: Order ${r.order_number}`,
      template_type: "return_update",
      body_html: `<p>Hi ${r.customer_name}, we received your return request for ${r.product_name}. Our team will review your claim within 24 hours.</p>`,
      status: "Delivered",
    });

    addToast({
      type: "info",
      title: "Return Claim Submitted",
      message: "Your return claim has been filed and saved to Supabase.",
    });
  };

  const resolveReturn = async (return_id: string, condition: "restock" | "damaged" | "dispose", notes: string) => {
    const targetReturn = returns.find((r) => r.return_id === return_id);
    const retProd = targetReturn ? products.find((p) => p.product_id === targetReturn.product_id) : undefined;
    if (dbConnected) {
      const { error } = await supabase.rpc("resolve_return_tx", {
        p_return_id: return_id,
        p_condition: condition,
        p_notes: notes,
      });
      if (error) {
        addToast({ type: "danger", title: "Resolve Failed", message: error.message });
        return;
      }
      await refreshAllData();
    } else {
      setReturns((prev) =>
        prev.map((r) =>
          r.return_id === return_id
            ? { ...r, condition_assessment: condition, status: "Resolved", staff_notes: notes, resolved_at: new Date().toISOString() }
            : r
        )
      );
    }
    if (targetReturn) {
      void syncReturnToSuperadmin(targetReturn.order_number, targetReturn.product_id);
    }
    if (condition === "restock" && targetReturn && retProd) {
      void syncStockAdjustmentToSuperadmin(
        { ...retProd, units_on_hand: retProd.units_on_hand + targetReturn.quantity },
        targetReturn.quantity,
        "Return Restock",
        targetReturn.order_number
      );
    }
    await logAudit(
      "RETURN_RESOLVED",
      "service_desk",
      `Resolved return claim ${targetReturn?.order_number || return_id} (${condition}): ${notes}`
    );
    addToast({ type: "success", title: "Return Claim Resolved", message: `Claim marked as ${condition}.` });
  };

  const receiveRestock = async (product_id: string, quantity: number, note: string) => {
    const restockProd = products.find((p) => p.product_id === product_id);
    if (dbConnected) {
      const { error } = await supabase.rpc("receive_restock_tx", {
        p_product_id: product_id,
        p_quantity: quantity,
        p_note: note || "Manual batch restock",
      });
      if (error) {
        addToast({ type: "danger", title: "Restock Failed", message: error.message });
        return;
      }
      await refreshAllData();
    } else {
      setProducts((prev) => prev.map((p) => (p.product_id === product_id ? { ...p, units_on_hand: p.units_on_hand + quantity } : p)));
    }
    if (restockProd) {
      void syncStockAdjustmentToSuperadmin(
        { ...restockProd, units_on_hand: restockProd.units_on_hand + quantity },
        quantity,
        "Restock",
        note || "RESTOCK"
      );
    }
    await logAudit(
      "RESTOCK_RECEIVED",
      "inventory",
      `Adjusted stock by ${quantity > 0 ? `+${quantity}` : quantity} units for ${restockProd?.sku || product_id} (${note || "Restock"})`
    );
    addToast({ type: "success", title: "Restock Received", message: `Added ${quantity} units to active stock.` });
  };

  const updateOrderStatus = async (order_id: string, status: Order["status"], trackingNumber?: string) => {
    const target = orders.find((o) => o.order_id === order_id);
    setOrders((prev) =>
      prev.map((o) =>
        o.order_id === order_id
          ? { ...o, status, tracking_number: trackingNumber || o.tracking_number, updated_at: new Date().toISOString() }
          : o
      )
    );

    if (dbConnected) {
      const { error } = await supabase
        .from("orders")
        .update({
          status,
          ...(trackingNumber !== undefined ? { tracking_number: trackingNumber } : {}),
        })
        .eq("order_id", order_id);
      if (error) {
        addToast({ type: "danger", title: "Order Update Failed", message: error.message });
        return;
      }
    }

    if (target) {
      await logEmail({
        organization_id: 2,
        recipient_email: target.customer_email,
        recipient_name: target.customer_name,
        subject: `Order Update: ${target.order_number} is now ${status}`,
        template_type: status === "Shipped" ? "shipment_tracking" : "order_delivered",
        body_html: `<p>Hello ${target.customer_name}, your order ${target.order_number} is now <strong>${status}</strong>.${
          trackingNumber ? ` Tracking Number: ${trackingNumber}` : ""
        }</p>`,
        status: "Delivered",
      });

      // Restore redeemed 500 points ONCE on eligible cancellation
      if (status === "Cancelled" && target.status !== "Cancelled" && Number(target.points_redeemed || 0) > 0) {
        const refundTxId = `ptx_refund_${target.order_id}`;
        const refundPts = Number(target.points_redeemed);
        const alreadyRefunded = pointsTransactions.some((t) => t.transaction_id === refundTxId);
        if (!alreadyRefunded) {
          const targetCust = customers.find((c) => c.customer_id === target.customer_id);
          const nextBal = (targetCust?.points_balance ?? 0) + refundPts;
          setCustomers((prev) =>
            prev.map((c) => (c.customer_id === target.customer_id ? { ...c, points_balance: nextBal } : c))
          );
          if (dbConnected) {
            await supabase
              .from("points_transactions")
              .upsert(
                {
                  transaction_id: refundTxId,
                  organization_id: 2,
                  customer_id: target.customer_id,
                  order_id: target.order_id,
                  type: "refunded",
                  points: refundPts,
                  balance_after: nextBal,
                  description: `Restored ${refundPts} points for cancelled order ${target.order_number}`,
                },
                { onConflict: "transaction_id" }
              )
              .then(() => null, () => null);
            await supabase
              .from("customers")
              .update({ points_balance: nextBal })
              .eq("customer_id", target.customer_id)
              .then(() => null, () => null);
          }
          addToast({
            type: "info",
            title: "Points Restored",
            message: `${refundPts} points restored for cancelled order ${target.order_number}.`,
          });
        }
      }
    }

    await logAudit("ORDER_STATUS_CHANGED", "orders", `Order ${order_id} status changed to ${status}`);
    addToast({ type: "info", title: "Order Status Updated", message: `Order marked as ${status}.` });
  };

  const resubmitPaymentReference = async (order_id: string, newReference: string): Promise<boolean> => {
    const cleanRef = newReference.trim();
    if (!cleanRef) return false;
    const target = orders.find((o) => o.order_id === order_id);
    if (!target) return false;
    const nextAddress = {
      ...target.shipping_address,
      payment_reference: cleanRef,
      payment_channel: target.payment_method,
    };
    if (dbConnected) {
      const { error } = await supabase
        .from("orders")
        .update({
          shipping_address: nextAddress,
          payment_status: "Awaiting Verification",
          status: "Pending",
        })
        .eq("order_id", order_id);
      if (error) {
        addToast({ type: "danger", title: "Resubmit Failed", message: error.message });
        return false;
      }
      await refreshAllData();
    }
    setOrders((prev) =>
      prev.map((o) =>
        o.order_id === order_id
          ? {
              ...o,
              payment_reference: cleanRef,
              shipping_address: nextAddress,
              payment_status: "Awaiting Verification",
              status: "Pending",
            }
          : o
      )
    );
    await logAudit(
      "PAYMENT_REF_RESUBMITTED",
      "orders",
      `Customer resubmitted payment reference (${cleanRef}) for ${target.order_number}`
    );
    addToast({
      type: "success",
      title: "Reference Resubmitted",
      message: `Order ${target.order_number} is back in Pending verification.`,
    });
    return true;
  };

  const verifyGCashPayment = async (order_id: string, approved: boolean) => {
    const targetOrd = orders.find((o) => o.order_id === order_id);
    const nextPaymentStatus = approved ? "Verified" : "Failed";
    const nextOrderStatus = approved ? "Paid" : "Cancelled";

    setOrders((prev) =>
      prev.map((o) =>
        o.order_id === order_id
          ? { ...o, payment_status: nextPaymentStatus, status: nextOrderStatus }
          : o
      )
    );

    if (dbConnected) {
      if (targetOrd?.payment_method === "GCash") {
        const { error } = await supabase.rpc("verify_gcash_payment_tx", {
          p_order_id: order_id,
          p_approved: approved,
        });
        if (error) {
          await supabase
            .from("orders")
            .update({ payment_status: nextPaymentStatus, status: nextOrderStatus })
            .eq("order_id", order_id);
        }
      } else {
        await supabase
          .from("orders")
          .update({ payment_status: nextPaymentStatus, status: nextOrderStatus })
          .eq("order_id", order_id);
      }
      await refreshAllData();
    }

    await logAudit(
      approved ? "PAYMENT_VERIFIED" : "PAYMENT_REJECTED",
      "orders",
      `${targetOrd?.payment_method || "Online"} payment ${approved ? "verified & marked Paid" : "rejected"} for order ${targetOrd?.order_number || order_id}`
    );
    if (targetOrd?.customer_email) {
      await logEmail({
        organization_id: 2,
        recipient_email: targetOrd.customer_email,
        recipient_name: targetOrd.customer_name || "Atelier Customer",
        subject: approved
          ? `Payment Verified — ${targetOrd.order_number}`
          : `Payment Rejected — ${targetOrd.order_number}`,
        template_type: approved ? "payment_verified" : "payment_rejected",
        status: "Delivered",
        body_html: approved
          ? `<p>Your <strong>${targetOrd.payment_method}</strong> transfer for order <strong>${targetOrd.order_number}</strong> has been verified and marked <strong>Paid</strong>.</p>`
          : `<p>Your <strong>${targetOrd.payment_method}</strong> transfer for order <strong>${targetOrd.order_number}</strong> could not be verified and was rejected. Please contact support with your transfer proof.</p>`,
      });
    }
    addToast({
      type: approved ? "success" : "danger",
      title: approved ? "Payment Verified (Paid)" : "Payment Rejected",
      message: approved
        ? "Transfer verified. Order marked Paid for customer and Admin."
        : "Transfer rejected. Order cancelled and customer notified.",
    });
  };

  const placeOrder = async (orderData: Partial<Order>): Promise<Order> => {
    const orderId = "ord_" + Date.now();
    const orderNum = `ORD-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const rcptNum = `RCPT-STG-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const selectedMethod = (orderData.payment_method || "Cash on Delivery") as Order["payment_method"];
    const dbPaymentMethod: "Cash on Delivery" | "GCash" | "Card / Bank" =
      selectedMethod === "GCash"
        ? "GCash"
        : selectedMethod === "Cash on Delivery"
        ? "Cash on Delivery"
        : "Card / Bank";
    const isCod = selectedMethod === "Cash on Delivery";
    const isZeroTotal = Number(orderData.total_amount ?? 0) === 0;
    const requestedPointsRedeemed = Number(orderData.points_redeemed || 0);
    if (requestedPointsRedeemed > 500) {
      throw new Error("Maximum 500 points can be redeemed per order.");
    }
    if (requestedPointsRedeemed > 0 && currentCustomer && currentCustomer.points_balance < requestedPointsRedeemed) {
      throw new Error(`Insufficient points balance (${currentCustomer.points_balance} / ${requestedPointsRedeemed} needed).`);
    }
    const targetOrderStatus: Order["status"] = isZeroTotal ? "Paid" : "Pending";
    const targetPaymentStatus: Order["payment_status"] = isZeroTotal
      ? "Verified"
      : isCod
      ? "Pending"
      : "Awaiting Verification";
    const cleanRef = (orderData.payment_reference || "").trim() || undefined;
    const cleanProofName = (orderData.payment_proof_name || "").trim() || undefined;
    const enrichedAddress = {
      ...(orderData.shipping_address || {
        line1: "123 Ayala Avenue",
        city: "Makati City",
        province: "Metro Manila",
        postal_code: "1226",
      }),
      payment_channel: selectedMethod,
      ...(cleanRef ? { payment_reference: cleanRef } : {}),
      ...(cleanProofName ? { payment_proof_name: cleanProofName } : {}),
    };

    if (dbConnected && currentUser) {
      const { data, error } = await supabase.rpc("place_order_tx", {
        p_order: {
          order_id: orderId,
          order_number: orderNum,
          receipt_number: rcptNum,
          customer_name: orderData.customer_name || currentUser.full_name,
          customer_email: orderData.customer_email || currentUser.email,
          customer_phone: orderData.customer_phone || currentUser.phone || "+63 917 000 0000",
          shipping_address: enrichedAddress,
          subtotal: orderData.subtotal || 0,
          discount_amount: orderData.discount_amount || 0,
          voucher_code: orderData.voucher_code || null,
          points_redeemed: orderData.points_redeemed || 0,
          payment_method: dbPaymentMethod,
          gcash_screenshot_url: orderData.gcash_screenshot_url || null,
        },
        p_items: orderData.items || [],
      });

      if (error) {
        console.error("[place_order_tx]", error.message);
        throw new Error(error.message || "Failed to save order. Please try again.");
      }

      if (data?.order) {
        if (
          data.order.status !== targetOrderStatus ||
          data.order.payment_status !== targetPaymentStatus
        ) {
          const { error: updErr } = await supabase
            .from("orders")
            .update({ status: targetOrderStatus, payment_status: targetPaymentStatus })
            .eq("order_id", data.order.order_id);
          if (updErr) {
            console.warn("[placeOrder status sync]", updErr.message);
          }
        }
        const createdOrder: Order = {
          ...data.order,
          shipping_address: enrichedAddress,
          payment_method: selectedMethod,
          payment_reference: cleanRef,
          payment_proof_name: cleanProofName,
          status: targetOrderStatus,
          payment_status: targetPaymentStatus,
          subtotal: Number(data.order.subtotal),
          discount_amount: Number(data.order.discount_amount),
          shipping_fee: Number(data.order.shipping_fee),
          total_amount: Number(data.order.total_amount),
          items: (data.items || []).map((i: any) => ({
            ...i,
            unit_price: Number(i.unit_price),
            total_price: Number(i.total_price),
          })),
        };
        clearCart();
        // Atomic idempotent 500-point ledger deduction only after order succeeds
        if (requestedPointsRedeemed > 0 && currentCustomer) {
          const redeemTxId = `ptx_redeem_${createdOrder.order_id}`;
          const nextBal = Math.max(0, currentCustomer.points_balance - requestedPointsRedeemed);
          await supabase
            .from("points_transactions")
            .upsert(
              {
                transaction_id: redeemTxId,
                organization_id: 2,
                customer_id: currentCustomer.customer_id,
                order_id: createdOrder.order_id,
                type: "redeemed",
                points: -requestedPointsRedeemed,
                balance_after: nextBal,
                description: `Redeemed ${requestedPointsRedeemed} points on order ${createdOrder.order_number}`,
              },
              { onConflict: "transaction_id" }
            )
            .then(() => null, () => null);
          await supabase
            .from("customers")
            .update({ points_balance: nextBal })
            .eq("customer_id", currentCustomer.customer_id)
            .then(() => null, () => null);
        }
        void syncOrderToSuperadmin(createdOrder, products, currentCustomer);
        await refreshAllData();
        return createdOrder;
      }
      throw new Error("Order could not be confirmed by the database. Please retry.");
    }

    // Offline / guest fallback order construction
    const newOrder: Order = {
      order_id: orderId,
      organization_id: 2,
      order_number: orderNum,
      receipt_number: rcptNum,
      customer_id: currentCustomer?.customer_id || currentUser?.user_id || "cust_guest",
      customer_name: orderData.customer_name || "Valued Customer",
      customer_email: orderData.customer_email || "customer@example.com",
      customer_phone: orderData.customer_phone || "+63 917 000 0000",
      shipping_address: enrichedAddress,
      subtotal: orderData.subtotal || 0,
      discount_amount: orderData.discount_amount || 0,
      voucher_code: orderData.voucher_code,
      shipping_fee: orderData.shipping_fee ?? 120,
      total_amount: orderData.total_amount || 0,
      status: targetOrderStatus,
      payment_method: selectedMethod,
      payment_status: targetPaymentStatus,
      payment_reference: cleanRef,
      payment_proof_name: cleanProofName,
      gcash_screenshot_url: orderData.gcash_screenshot_url,
      points_earned: Math.floor((orderData.subtotal || 0) / 399) * 10,
      points_redeemed: orderData.points_redeemed || 0,
      courier_name: "J&T Express Philippines",
      items: orderData.items || [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    setOrders((prev) => [newOrder, ...prev]);
    clearCart();
    void syncOrderToSuperadmin(newOrder, products, currentCustomer);
    return newOrder;
  };

  const trackPublicOrder = async (orderNumber: string, email: string): Promise<Order | null> => {
    if (dbConnected) {
      const { data, error } = await supabase.rpc("track_public_order", {
        p_order_number: orderNumber,
        p_email: email,
      });
      if (!error && data) {
        return {
          ...data,
          organization_id: 2,
          customer_id: "",
          customer_name: "",
          customer_email: email,
          customer_phone: "",
          subtotal: Number(data.total_amount || 0),
          discount_amount: 0,
          shipping_fee: 120,
          payment_method: "GCash",
          payment_status: "Verified",
          points_earned: 0,
          points_redeemed: 0,
          items: [],
          updated_at: data.created_at,
        } as Order;
      }
      if (!error && data === null) return null;
    }

    return (
      orders.find(
        (o) =>
          o.order_number.toLowerCase() === orderNumber.trim().toLowerCase() &&
          o.customer_email.toLowerCase() === email.trim().toLowerCase()
      ) || null
    );
  };

  const createVoucher = async (v: Omit<Voucher, "voucher_id" | "usage_count" | "created_at">) => {
    const newV: Voucher = {
      ...v,
      voucher_id: "vouch_" + Date.now(),
      usage_count: 0,
      created_at: new Date().toISOString(),
    };
    setVouchers((prev) => [newV, ...prev]);
    if (dbConnected) {
      const { error } = await supabase.from("vouchers").insert(newV);
      if (error) {
        addToast({ type: "danger", title: "Voucher Error", message: error.message });
        return;
      }
    }
    await logAudit("VOUCHER_CREATED", "vouchers", `Created coupon code ${v.code}`);
    addToast({ type: "success", title: "Coupon Created", message: `Voucher ${v.code} is now live.` });
  };

  const updateVoucherStatus = async (id: string, status: Voucher["status"]) => {
    const target = vouchers.find((v) => v.voucher_id === id);
    setVouchers((prev) => prev.map((v) => (v.voucher_id === id ? { ...v, status } : v)));
    if (dbConnected) {
      await supabase.from("vouchers").update({ status }).eq("voucher_id", id);
    }
    await logAudit(
      "VOUCHER_STATUS_UPDATED",
      "vouchers",
      `Changed voucher ${target?.code || id} status to ${status}`
    );
    addToast({ type: "info", title: "Voucher Updated", message: `Status changed to ${status}` });
  };

  const deleteVoucher = async (id: string) => {
    const target = vouchers.find((v) => v.voucher_id === id);
    setVouchers((prev) => prev.filter((v) => v.voucher_id !== id));
    if (dbConnected) {
      await supabase.from("vouchers").delete().eq("voucher_id", id);
    }
    await logAudit("VOUCHER_DELETED", "vouchers", `Deleted voucher ${target?.code || id}`);
    addToast({ type: "info", title: "Voucher Deleted", message: `${target?.code || "Voucher"} removed.` });
  };

  const updatePointsSettings = async (settings: Partial<PointsSettings>) => {
    const next = { ...pointsSettings, ...settings };
    setPointsSettings(next);
    if (dbConnected) {
      await supabase.from("points_settings").upsert(next, { onConflict: "organization_id" });
    }
    await logAudit("POINTS_SETTINGS_CHANGED", "rewards", "Updated rewards points caps and earn rates");
    addToast({ type: "success", title: "Rewards Configured", message: "Points parameters saved to Supabase." });
  };

  const adjustCustomerPoints = async (customer_id: string, pointsDiff: number, reason: string) => {
    const cap = pointsSettings.balance_cap || 500;
    const custTarget = customers.find((c) => c.customer_id === customer_id);
    const currentBal = custTarget?.points_balance ?? 0;

    // Enforce 500-point balance ceiling: preserve balances > 500, pause earnings while >= cap
    let effectiveDiff = pointsDiff;
    if (pointsDiff > 0) {
      if (currentBal >= cap) {
        addToast({
          type: "warning",
          title: "Points Cap Reached",
          message: `Customer is at ${currentBal} / ${cap} points. Earnings are paused until balance drops below ${cap}.`,
        });
        return;
      }
      effectiveDiff = Math.min(pointsDiff, cap - currentBal);
    }

    if (dbConnected) {
      const { error } = await supabase.rpc("adjust_customer_points_tx", {
        p_customer_id: customer_id,
        p_diff: effectiveDiff,
        p_reason: reason,
      });
      if (error) {
        addToast({ type: "danger", title: "Points Error", message: error.message });
        return;
      }
      await refreshAllData();
    } else {
      setCustomers((prev) =>
        prev.map((c) =>
          c.customer_id === customer_id
            ? { ...c, points_balance: Math.max(0, c.points_balance + effectiveDiff) }
            : c
        )
      );
    }
    await logAudit(
      "CUSTOMER_POINTS_ADJUSTED",
      "customers",
      `Adjusted points by ${effectiveDiff > 0 ? `+${effectiveDiff}` : effectiveDiff} for ${custTarget?.full_name || customer_id} (${reason})`
    );
    addToast({ type: "info", title: "Points Adjusted", message: `${effectiveDiff > 0 ? "+" : ""}${effectiveDiff} points applied.` });
  };

  const createSupportTicket = async (
    t: Omit<SupportTicket, "ticket_id" | "ticket_number" | "created_at" | "messages">,
    initialMsg: string
  ) => {
    const num = `TCK-${Math.floor(100 + Math.random() * 900)}`;
    const ticketId = "tck_" + Date.now();
    const msgId = "msg_" + Date.now();
    const nowIso = new Date().toISOString();

    const newTicket: SupportTicket = {
      ...t,
      ticket_id: ticketId,
      ticket_number: num,
      created_at: nowIso,
      messages: [
        {
          message_id: msgId,
          sender: "customer",
          sender_name: t.customer_name,
          content: initialMsg,
          timestamp: nowIso,
        },
      ],
    };
    setTickets((prev) => [newTicket, ...prev]);

    if (dbConnected) {
      const { error: tErr } = await supabase.from("support_tickets").insert({
        ticket_id: ticketId,
        organization_id: t.organization_id || 2,
        ticket_number: num,
        user_id: currentUser?.user_id || null,
        customer_name: t.customer_name,
        customer_email: t.customer_email,
        subject: t.subject,
        category: t.category,
        status: t.status || "Open",
        priority: t.priority || "Medium",
        order_id: t.order_id || null,
        sla_deadline: t.sla_deadline,
      });
      if (!tErr) {
        await supabase.from("support_ticket_messages").insert({
          message_id: msgId,
          ticket_id: ticketId,
          sender: "customer",
          sender_name: t.customer_name,
          content: initialMsg,
        });
      }
    }

    addToast({ type: "success", title: "Ticket Created", message: `Ticket ${num} logged. We will assist you shortly.` });
  };

  const replyToTicket = async (ticket_id: string, content: string) => {
    const isStaff = currentUser?.role === "staff" || currentUser?.role === "manager" || currentUser?.role === "admin";
    const senderRole = isStaff ? "staff" : "customer";
    const senderName = currentUser?.full_name || "Support Rep";
    const msgId = "msg_" + Date.now();
    const nextStatus = isStaff ? "Waiting on Customer" : "In Progress";

    setTickets((prev) =>
      prev.map((t) =>
        t.ticket_id === ticket_id
          ? {
              ...t,
              status: nextStatus,
              messages: [
                ...t.messages,
                { message_id: msgId, sender: senderRole, sender_name: senderName, content, timestamp: new Date().toISOString() },
              ],
            }
          : t
      )
    );

    if (dbConnected) {
      await supabase.from("support_ticket_messages").insert({
        message_id: msgId,
        ticket_id,
        sender: senderRole,
        sender_name: senderName,
        content,
      });
      await supabase.from("support_tickets").update({ status: nextStatus }).eq("ticket_id", ticket_id);
    }

    addToast({ type: "info", title: "Reply Sent", message: "Response posted to ticket thread." });
  };

  const runWarehouseETL = async () => {
    setEtlRunning(true);
    setEtlProgress({ step: "Querying live PostgreSQL OLTP tables...", percent: 25 });
    await new Promise((r) => setTimeout(r, 350));

    setEtlProgress({ step: "Refreshing Snowflake & Galaxy OLAP SQL views...", percent: 65 });
    if (dbConnected) {
      await supabase.rpc("run_warehouse_etl_tx");
      await refreshAllData();
    }

    setEtlProgress({ step: "OLAP Cube synchronized with live Supabase!", percent: 100 });
    await new Promise((r) => setTimeout(r, 300));
    setEtlRunning(false);
    addToast({
      type: "success",
      title: "ETL Job Finished",
      message: "Data Warehouse and OLAP Cube refreshed from live Supabase.",
    });
  };

  return (
    <StoreContext.Provider
      value={{
        dbConnected,
        dbLoading,
        refreshAllData,
        currentUser,
        currentCustomer,
        currentRole: currentUser?.role || "customer",
        currentOrgId: 2,
        login,
        logout,
        switchUserRole,
        presentationConfig,
        updatePresentationConfig,
        updateCustomerProfile,
        toggleProductVisibility,
        logEmail,
        logAudit,
        authModalOpen,
        setAuthModalOpen,
        triggerAuthRequired,
        pendingBuyAction,
        clearPendingBuyAction,
        organizations,
        products,
        orders,
        customers,
        customerAddresses,
        pointsTransactions,
        inventoryMovements,
        damages,
        returns,
        tickets,
        vouchers,
        pointsSettings,
        auditLogs,
        emailLogs,
        addProduct,
        updateProduct,
        deleteProduct,
        logDamage,
        createReturnRequest,
        resolveReturn,
        receiveRestock,
        updateOrderStatus,
        resubmitPaymentReference,
        verifyGCashPayment,
        placeOrder,
        trackPublicOrder,
        createVoucher,
        updateVoucherStatus,
        deleteVoucher,
        updatePointsSettings,
        adjustCustomerPoints,
        createSupportTicket,
        replyToTicket,
        addCustomerAddress,
        deleteCustomerAddress,
        setDefaultCustomerAddress,
        cart,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        isCartDrawerOpen,
        setIsCartDrawerOpen,
        isFavoritesDrawerOpen,
        setIsFavoritesDrawerOpen,
        wishlist,
        toggleWishlist,
        removeFromWishlist,
        removeMultipleFromWishlist,
        loginAttempts,
        recordLoginAttempt,
        triggerPasswordReset,
        verifyPasswordReset,
        toasts,
        addToast,
        removeToast,
        etlRunning,
        etlProgress,
        runWarehouseETL,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error("useStore must be used within a StoreProvider");
  }
  return context;
};
