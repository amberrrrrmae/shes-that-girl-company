import React, { useState, useMemo, useEffect, useRef } from "react";
import "./modern/admin-modern.css";
import { AdminSidebar } from "./modern/AdminSidebar";
import { AdminTopbar } from "./modern/AdminTopbar";
import { AdminDashboardView } from "./modern/AdminDashboardView";
import { AdminReportsView } from "./modern/AdminReportsView";
import { AdminInventoryView } from "./modern/AdminInventoryView";
import { AdminOrdersView } from "./modern/AdminOrdersView";
import { AdminCustomersView } from "./modern/AdminCustomersView";
import { AdminServiceDeskView } from "./modern/AdminServiceDeskView";
import { AdminAnalyticsView } from "./modern/AdminAnalyticsView";
import { AdminAuditLogView } from "./modern/AdminAuditLogView";
import { SearchIcon } from "./modern/AdminIcons";
import { useStore } from "../../lib/store";
import { supabase } from "../../lib/supabase";
import {
  fetchSuperadminRestockNotes,
  readLocalRestockNotes,
  SuperadminRestockNote,
} from "../../lib/superadminSupabase";
import { PH_REGIONS } from "../../data/phRegions";
import { buildThreeYearArchive } from "../../data/historicalArchive";
import { EmailOutboxModal } from "./EmailOutboxModal";
import { Product, ProductType, Order } from "../../types/database";
import {
  LayoutDashboard,
  Package,
  Boxes,
  ShoppingBag,
  Truck,
  Users,
  Tag,
  Gift,
  FileText,
  LifeBuoy,
  BarChart3,
  ShieldAlert,
  Settings,
  Search,
  Bell,
  Plus,
  AlertTriangle,
  Sparkles,
  Download,
  Eye,
  EyeOff,
  ChevronRight,
  ChevronDown,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon,
  Menu,
  X,
  MoreVertical,
} from "lucide-react";

interface ManagerConsoleProps {
  initialModule?: string;
  isOwnerView?: boolean;
}

export const ManagerConsole: React.FC<ManagerConsoleProps> = ({
  initialModule = "dashboard",
  isOwnerView = false,
}) => {
  const {
    dbConnected,
    currentUser,
    products,
    orders,
    customers,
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
    resolveReturn,
    receiveRestock,
    updateOrderStatus,
    verifyGCashPayment,
    createVoucher,
    updateVoucherStatus,
    deleteVoucher,
    updatePointsSettings,
    adjustCustomerPoints,
    logAudit,
    logEmail,
    runWarehouseETL,
    addToast,
    presentationConfig,
    updatePresentationConfig,
    toggleProductVisibility,
    logout,
  } = useStore();

  const [activeModule, setActiveModule] = useState<string>(
    initialModule === "company-overview" ? "dashboard" : initialModule
  );
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem("atelier_sidebar_collapsed") === "1";
    } catch {
      return false;
    }
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState<boolean>(false);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem("atelier_theme") === "dark";
    } catch {
      return false;
    }
  });
  const toggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("atelier_sidebar_collapsed", next ? "1" : "0");
      } catch {}
      return next;
    });
  };
  const toggleDarkMode = () => {
    setDarkMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("atelier_theme", next ? "dark" : "light");
      } catch {}
      return next;
    });
  };
  const [searchTerm, setSearchTerm] = useState<string>("");
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const [defaultShippingFee, setDefaultShippingFee] = useState<number>(() => {
    try {
      const saved = localStorage.getItem("poise_default_shipping_fee_v1");
      return saved ? Number(saved) || 120 : 120;
    } catch {
      return 120;
    }
  });
  const [shippingRates, setShippingRates] = useState<Record<string, number>>(() => {
    const fallback: Record<string, number> = {};
    PH_REGIONS.forEach((r) => {
      fallback[r] = 120;
    });
    try {
      const raw = localStorage.getItem("poise_shipping_rates_v1");
      if (!raw) return fallback;
      return { ...fallback, ...JSON.parse(raw) };
    } catch {
      return fallback;
    }
  });

  // Hydrate shipping rates from Supabase `shipping_zones` when provisioned
  useEffect(() => {
    let active = true;
    supabase
      .from("shipping_zones")
      .select("id, region, standard_fee")
      .then(({ data, error }) => {
        if (!active || error || !Array.isArray(data) || data.length === 0) return;
        setShippingRates((prev) => {
          const next = { ...prev };
          data.forEach((z: any) => {
            if (z.region && Number.isFinite(Number(z.standard_fee))) {
              next[String(z.region)] = Number(z.standard_fee);
            }
          });
          try {
            localStorage.setItem("poise_shipping_rates_v1", JSON.stringify(next));
          } catch {}
          return next;
        });
      });
    return () => {
      active = false;
    };
  }, []);

  const REGION_ZONE_IDS: Record<string, string> = {
    NCR: "zone_ncr",
    CAR: "zone_car",
    "Region I (Ilocos)": "zone_r01",
    "Region II (Cagayan Valley)": "zone_r02",
    "Region III (Central Luzon)": "zone_r03",
    "Region IV-A (CALABARZON)": "zone_r04a",
    MIMAROPA: "zone_mimaropa",
    "Region V (Bicol)": "zone_r05",
    "Region VI (Western Visayas)": "zone_r06",
    "Region VII (Central Visayas)": "zone_r07",
    "Region VIII (Eastern Visayas)": "zone_r08",
    "Region IX (Zamboanga Peninsula)": "zone_r09",
    "Region X (Northern Mindanao)": "zone_r10",
    "Region XI (Davao)": "zone_r11",
    "Region XII (SOCCSKSARGEN)": "zone_r12",
    "Region XIII (Caraga)": "zone_r13",
    BARMM: "zone_barmm",
  };
  const toZoneId = (region: string) =>
    REGION_ZONE_IDS[region] || `zone_${region.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "")}`;

  const updateRegionShippingRate = (region: string, fee: number) => {
    const clean = Math.max(0, Number.isFinite(fee) ? fee : 0);
    setShippingRates((prev) => {
      const next = { ...prev, [region]: clean };
      try {
        localStorage.setItem("poise_shipping_rates_v1", JSON.stringify(next));
      } catch {}
      void supabase
        .from("shipping_zones")
        .upsert(
          { id: toZoneId(region), organization_id: 2, region, standard_fee: clean, updated_at: new Date().toISOString() },
          { onConflict: "id" }
        );
      void updatePresentationConfig({ shipping_rates: next } as any);
      return next;
    });
  };

  const applyDefaultShippingToAll = () => {
    const clean = Math.max(0, Number.isFinite(defaultShippingFee) ? defaultShippingFee : 0);
    const next: Record<string, number> = {};
    PH_REGIONS.forEach((r) => {
      next[r] = clean;
    });
    setShippingRates(next);
    try {
      localStorage.setItem("poise_default_shipping_fee_v1", String(clean));
      localStorage.setItem("poise_shipping_rates_v1", JSON.stringify(next));
    } catch {}
    void supabase.from("shipping_zones").upsert(
      PH_REGIONS.map((region) => ({
        id: toZoneId(region),
        organization_id: 2,
        region,
        standard_fee: clean,
        updated_at: new Date().toISOString(),
      })),
      { onConflict: "id" }
    );
    void logAudit("SHIPPING_RATES_UPDATED", "shipping", `Applied ₱${clean} shipping fee across all ${PH_REGIONS.length} regions`);
    addToast({
      type: "success",
      title: "Shipping Rates Updated",
      message: `All ${PH_REGIONS.length} regions set to ₱${clean}.`,
    });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Product Management Modal State (Add)
  const [isAddProductOpen, setIsAddProductOpen] = useState(false);
  const [newProdName, setNewProdName] = useState("");
  const [newProdType, setNewProdType] = useState<string>("Bullet");
  const [newProdCustomCategory, setNewProdCustomCategory] = useState("");
  const [newProdDesc, setNewProdDesc] = useState("");
  const [newProdPrice, setNewProdPrice] = useState(885);
  const [newProdStock, setNewProdStock] = useState(25);
  const [newProdSku, setNewProdSku] = useState("");
  const [newProdImage, setNewProdImage] = useState("");

  // Product Management Modal State (Edit)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editName, setEditName] = useState("");
  const [editType, setEditType] = useState<string>("Bullet");
  const [editCustomCategory, setEditCustomCategory] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editPrice, setEditPrice] = useState(885);
  const [editSalePrice, setEditSalePrice] = useState<string>("");
  const [editStock, setEditStock] = useState(25);
  const [editSku, setEditSku] = useState("");
  const [editIsVisible, setEditIsVisible] = useState(true);
  const [editPointsExclusive, setEditPointsExclusive] = useState(false);
  const [editImage, setEditImage] = useState("");
  const [newProdGallery, setNewProdGallery] = useState<string[]>([]);
  const [editGallery, setEditGallery] = useState<string[]>([]);

  // Catalog Filters
  const [prodCategoryFilter, setProdCategoryFilter] = useState<string>("ALL");
  const [prodPriceFilter, setProdPriceFilter] = useState<string>("ALL");

  const handleUploadImageFile = (file: File | undefined, onLoaded: (dataUrl: string) => void) => {
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      addToast({ type: "danger", title: "Image Too Large", message: "Upload an image under 4 MB." });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") onLoaded(reader.result);
    };
    reader.onerror = () => {
      addToast({ type: "danger", title: "Upload Failed", message: "Could not read selected image." });
    };
    reader.readAsDataURL(file);
  };

  const handleAddGalleryPhoto = (file: File | undefined, list: string[], setter: (next: string[]) => void) => {
    if (!file) return;
    if (list.length >= 3) {
      addToast({ type: "warning", title: "Max 3 Photos", message: "Remove or replace an existing photo first." });
      return;
    }
    handleUploadImageFile(file, (url) => setter([...list, url].slice(0, 3)));
  };

  const moveGalleryPhoto = (idx: number, dir: -1 | 1, list: string[], setter: (next: string[]) => void) => {
    const target = idx + dir;
    if (target < 0 || target >= list.length) return;
    const copy = [...list];
    const tmp = copy[idx];
    copy[idx] = copy[target];
    copy[target] = tmp;
    setter(copy);
  };

  // Storefront Presentation (Campaigns) State synced live
  const [announcementText, setAnnouncementText] = useState(
    presentationConfig?.announcement_text || presentationConfig?.announcement_bar || ""
  );
  const [heroHeadline, setHeroHeadline] = useState(presentationConfig?.hero_headline || "");
  const [heroSubheadline, setHeroSubheadline] = useState(presentationConfig?.hero_subheadline || "");
  const [marqueeText, setMarqueeText] = useState(presentationConfig?.marquee_text || "");
  const [featuredTitle, setFeaturedTitle] = useState(presentationConfig?.featured_section_title || "");
  const [announcementEnabled, setAnnouncementEnabled] = useState(presentationConfig?.enable_announcement_bar ?? true);

  useEffect(() => {
    setAnnouncementText(presentationConfig?.announcement_text || presentationConfig?.announcement_bar || "");
    setHeroHeadline(presentationConfig?.hero_headline || "");
    setHeroSubheadline(presentationConfig?.hero_subheadline || "");
    setMarqueeText(presentationConfig?.marquee_text || "");
    setFeaturedTitle(presentationConfig?.featured_section_title || "");
    setAnnouncementEnabled(presentationConfig?.enable_announcement_bar ?? true);
  }, [presentationConfig]);

  // Shipping, Customers, Desk, Security, Email Outbox & OLAP local state
  const [trackingDrafts, setTrackingDrafts] = useState<Record<string, string>>({});
  const [pointsAdjustDraft, setPointsAdjustDraft] = useState<Record<string, number>>({});
  const [isEmailOutboxOpen, setIsEmailOutboxOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [hqRestockNotes, setHqRestockNotes] = useState<SuperadminRestockNote[]>(() =>
    readLocalRestockNotes()
  );
  const [dashRange, setDashRange] = useState<"today" | "7D" | "30D" | "90D" | "ALL">("ALL");
  const [staffUsers, setStaffUsers] = useState<any[]>([]);
  const [strikeList, setStrikeList] = useState<any[]>([]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteName, setInviteName] = useState("");
  const [inviteRole, setInviteRole] = useState<"staff" | "manager">("staff");
  const [generatedInviteUrl, setGeneratedInviteUrl] = useState("");
  const [resetPassDraft, setResetPassDraft] = useState<Record<string, string>>({});

  const loadSecurityDirectory = async () => {
    const { data: sessData } = await supabase.auth.getSession();
    const token = sessData?.session?.access_token;
    if (!token) return;
    const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
    const [uRes, sRes] = await Promise.all([
      fetch("/api/staff/users", { headers }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch("/api/staff/strikes", { headers }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]);
    if (uRes?.users) setStaffUsers(uRes.users);
    if (sRes?.strikes) setStrikeList(sRes.strikes);
  };

  useEffect(() => {
    if (activeModule === "settings" || activeModule === "security-center") {
      loadSecurityDirectory();
    }
  }, [activeModule]);

  // Log Damage Modal
  const [isLogDamageOpen, setIsLogDamageOpen] = useState(false);
  const [damageProdId, setDamageProdId] = useState(products[0]?.product_id || "");
  const [damageQty, setDamageQty] = useState(1);
  const [damageReason, setDamageReason] = useState<any>("Transit drop");

  // Voucher Creation Wizard State
  const [isCreateVoucherOpen, setIsCreateVoucherOpen] = useState(false);
  const [openVoucherMenuId, setOpenVoucherMenuId] = useState<string | null>(null);
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3 | 4>(1);
  const [newVouchCode, setNewVouchCode] = useState("");
  const [newVouchType, setNewVouchType] = useState<any>("percentage");
  const [newVouchDiscount, setNewVouchDiscount] = useState(15);
  const [newVouchMinSpend, setNewVouchMinSpend] = useState(800);
  const [newVouchUsageLimit, setNewVouchUsageLimit] = useState(100);
  const [newVouchValidUntil, setNewVouchValidUntil] = useState(() =>
    new Date(Date.now() + 60 * 24 * 3600 * 1000).toISOString().slice(0, 10)
  );
  const [newVouchBenefit, setNewVouchBenefit] = useState("15% OFF Storewide");
  const [newVouchAudience, setNewVouchAudience] = useState<any>("all");

  // Packing Slip Print Preview
  const [packingSlipOrder, setPackingSlipOrder] = useState<Order | null>(null);

  // Derived KPIs
  const orgOrders = isOwnerView ? orders : orders.filter((o) => o.organization_id === 2);
  const totalRevenue = orgOrders.reduce((sum, o) => sum + o.total_amount, 0);
  const totalOrdersCount = orgOrders.length;
  const aov = totalOrdersCount > 0 ? Math.round(totalRevenue / totalOrdersCount) : 0;

  const orgProducts = isOwnerView ? products : products.filter((p) => p.organization_id === 2);
  const totalUnitsOnHand = orgProducts.reduce((sum, p) => sum + p.units_on_hand, 0);
  const lowStockCount = orgProducts.filter((p) => p.units_on_hand > 0 && p.units_on_hand < 12).length;
  const soldOutCount = orgProducts.filter((p) => p.units_on_hand === 0).length;
  const totalDamagedUnits = damages.reduce((sum, d) => sum + d.quantity, 0);
  const totalReturnedUnits = returns.reduce((sum, r) => sum + r.quantity, 0);

  const pendingGCashOrders = orgOrders.filter((o) => o.payment_method === "GCash" && o.payment_status === "Awaiting Verification");

  const handleHqReplyDispatch = React.useCallback(
    (note: SuperadminRestockNote) => {
      logEmail({
        organization_id: 2,
        recipient_email: note.sender_email || currentUser?.email || "earlrtchrojas.poise@stg.ph",
        recipient_name: "Poise on Paper Admin",
        subject: `[Superadmin HQ] Supplier PO ${note.status}: ${note.product_name} (+${note.qty_needed} pcs)`,
        template_type: "low_stock_alert",
        status: "Delivered",
        body_html: `<p>Superadmin HQ marked restock request for <strong>${note.product_name}</strong> (${note.sku}, +${note.qty_needed} pcs) as <strong>${note.status}</strong>.</p><p>Supplier contacted and delivery clearance dispatched to Poise on Paper.</p>`,
      });
      addToast({
        type: "success",
        title: `HQ Supplier ${note.status}`,
        message: `${note.product_name} clearance logged in System Email Outbox.`,
      });
    },
    [logEmail, addToast, currentUser?.email]
  );

  useEffect(() => {
    let active = true;
    fetchSuperadminRestockNotes().then((list) => {
      if (!active) return;
      setHqRestockNotes(list);
      try {
        const key = "poise_hq_reply_emailed_v1";
        const seen: string[] = JSON.parse(localStorage.getItem(key) || "[]");
        const nextSeen = [...seen];
        let changed = false;
        list.forEach((n) => {
          if (
            (n.status === "Supplier Contacted" || n.status === "Cleared") &&
            !nextSeen.includes(`${n.id}:${n.status}`)
          ) {
            nextSeen.push(`${n.id}:${n.status}`);
            changed = true;
            handleHqReplyDispatch(n);
          }
        });
        if (changed) localStorage.setItem(key, JSON.stringify(nextSeen));
      } catch {
        // non-blocking
      }
    });
    return () => {
      active = false;
    };
  }, [handleHqReplyDispatch]);

  const systemNotifications = useMemo(() => {
    const items: Array<{
      id: string;
      kind: "order" | "payment" | "refund" | "security" | "voucher" | "stock" | "supplier";
      title: string;
      detail: string;
      time: string;
      severity: "danger" | "warning" | "info" | "success";
      targetModule: string;
    }> = [];

    // 1. Online payment verifications & online payments received (GCash / Card / Bank)
    orgOrders
      .filter((o) => o.payment_method === "GCash" || o.payment_method === "Card / Bank")
      .slice(0, 6)
      .forEach((o) => {
        const awaiting = o.payment_status === "Awaiting Verification";
        items.push({
          id: `pay-${o.order_id}`,
          kind: "payment",
          title: awaiting
            ? `${o.payment_method} payment awaiting verification`
            : `${o.payment_method} payment received`,
          detail: `${o.order_number} · ${o.customer_name} · ₱${Number(o.total_amount).toLocaleString()}`,
          time: o.created_at,
          severity: awaiting ? "warning" : "info",
          targetModule: "orders",
        });
      });

    // 2. Customer orders (recent / pending)
    orgOrders.slice(0, 6).forEach((o) => {
      items.push({
        id: `ord-${o.order_id}`,
        kind: "order",
        title: `Order ${o.order_number} (${o.status})`,
        detail: `${o.customer_name} · ${o.payment_method} · ₱${Number(o.total_amount).toLocaleString()}`,
        time: o.created_at,
        severity: o.status === "Pending" ? "warning" : "info",
        targetModule: "orders",
      });
    });

    // 3. Returns & Refund Requests
    returns
      .filter((r) => r.status === "Requested" || r.status === "Approved")
      .slice(0, 5)
      .forEach((r) => {
        items.push({
          id: `ret-${r.return_id}`,
          kind: "refund",
          title: `Return / Refund Request (${r.status})`,
          detail: `${r.order_number || r.return_id} · ${r.product_name || "Item"} (${r.reason})`,
          time: r.created_at,
          severity: "warning",
          targetModule: "desk",
        });
      });

    // 4. Failed password strikes & 15-min admin lockouts
    auditLogs
      .filter((a) => {
        const act = (a.action || "").toUpperCase();
        return act.includes("FAILED") || act.includes("LOCK") || act.includes("STRIKE");
      })
      .slice(0, 5)
      .forEach((a) => {
        items.push({
          id: `sec-${a.audit_id}`,
          kind: "security",
          title: `Security Alert: ${a.action}`,
          detail: `${a.user_name || "Staff"} — ${a.details || "Incorrect password attempt / lockout"}`,
          time: a.timestamp,
          severity: "danger",
          targetModule: "settings",
        });
      });
    try {
      const rawStrikes = localStorage.getItem("poise_staff_strikes_v1");
      if (rawStrikes) {
        const parsed = JSON.parse(rawStrikes) as Record<
          string,
          { count?: number; lockedUntil?: string }
        >;
        Object.entries(parsed).forEach(([email, info]) => {
          if ((info?.count || 0) > 0 || info?.lockedUntil) {
            items.push({
              id: `strike-${email}`,
              kind: "security",
              title: info?.lockedUntil
                ? "Admin account locked (15 min)"
                : `Failed login strikes (${info?.count || 0}/5)`,
              detail: `${email}${info?.lockedUntil ? " · Temporary 15m lockout active" : ""}`,
              time: new Date().toISOString(),
              severity: "danger",
              targetModule: "settings",
            });
          }
        });
      }
    } catch {
      // ignore storage errors
    }

    // 5. Vouchers expired or expiring within 7 days
    const nowMs = Date.now();
    vouchers.forEach((v) => {
      const endMs = v.end_date ? new Date(v.end_date).getTime() : NaN;
      if (Number.isNaN(endMs)) return;
      const diffDays = Math.ceil((endMs - nowMs) / (24 * 3600 * 1000));
      if (endMs < nowMs || v.status === "Expired") {
        items.push({
          id: `vch-exp-${v.voucher_id}`,
          kind: "voucher",
          title: `Voucher ${v.code} expired`,
          detail: `Ended ${new Date(v.end_date).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" })}`,
          time: v.end_date,
          severity: "danger",
          targetModule: "coupons",
        });
      } else if (diffDays <= 7) {
        items.push({
          id: `vch-soon-${v.voucher_id}`,
          kind: "voucher",
          title: `Voucher ${v.code} expiring soon (${diffDays}d left)`,
          detail: `Valid until ${new Date(v.end_date).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" })}`,
          time: v.end_date,
          severity: "warning",
          targetModule: "coupons",
        });
      }
    });

    // 6. Out of stock & Low stock alerts
    orgProducts.forEach((p) => {
      const qty = Number(p.units_on_hand || 0);
      const reorder = Math.max(12, Number(p.reorder_level || 12));
      if (qty === 0) {
        items.push({
          id: `stk-out-${p.product_id}`,
          kind: "stock",
          title: `Out of Stock: ${p.name}`,
          detail: `${p.sku} · 0 units remaining — contact Superadmin supplier`,
          time: p.updated_at || new Date().toISOString(),
          severity: "danger",
          targetModule: "inventory",
        });
      } else if (qty < reorder) {
        items.push({
          id: `stk-low-${p.product_id}`,
          kind: "stock",
          title: `Low Stock: ${p.name} (${qty} left)`,
          detail: `${p.sku} · Below reorder level (${reorder})`,
          time: p.updated_at || new Date().toISOString(),
          severity: "warning",
          targetModule: "inventory",
        });
      }
    });

    // 7. Superadmin HQ supplier restock clearances & requests
    hqRestockNotes.forEach((n) => {
      items.push({
        id: `hq-${n.id}`,
        kind: "supplier",
        title:
          n.status === "Cleared" || n.status === "Supplier Contacted"
            ? `Superadmin HQ: ${n.status} (${n.product_name})`
            : `Supplier Restock Sent: ${n.product_name}`,
        detail: `Need +${n.qty_needed} pcs · ${n.message}`,
        time: n.created_at,
        severity:
          n.status === "Cleared"
            ? "success"
            : n.status === "Supplier Contacted"
            ? "info"
            : "warning",
        targetModule: "inventory",
      });
    });

    return items.slice(0, 30);
  }, [orgOrders, returns, auditLogs, vouchers, orgProducts, hqRestockNotes]);

  const catalogCategories = useMemo(() => {
    const defaults = [
      "Leather Journal",
      "Planners",
      "Reflective/diary",
      "Bullet",
      "Gratitude",
      "Stream-of-consciousness",
      "Prompt-based",
      "Goal/planning",
      "Travel",
      "Art/visual",
      "Fountain Pen",
      "Notebook Charm Selection",
    ];
    const set = new Set<string>(defaults);
    orgProducts.forEach((p) => {
      if (p.product_type) set.add(p.product_type);
    });
    return Array.from(set);
  }, [orgProducts]);

  // Filtered Products (Search + Category + Price)
  const displayedProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return orgProducts.filter((p) => {
      if (q) {
        const match =
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.product_type.toLowerCase().includes(q) ||
          (p.description || "").toLowerCase().includes(q);
        if (!match) return false;
      }
      if (prodCategoryFilter !== "ALL" && p.product_type !== prodCategoryFilter) return false;
      const effPrice = Number(p.sale_price || p.price || 0);
      if (prodPriceFilter === "under500" && effPrice >= 500) return false;
      if (prodPriceFilter === "500to1000" && (effPrice < 500 || effPrice > 1000)) return false;
      if (prodPriceFilter === "1000to1500" && (effPrice < 1000 || effPrice > 1500)) return false;
      if (prodPriceFilter === "over1500" && effPrice <= 1500) return false;
      return true;
    });
  }, [orgProducts, searchTerm, prodCategoryFilter, prodPriceFilter]);

  // Exact 13 Sidebar Items across 5 Groups
  const sidebarGroups: {
    title: string;
    items: { id: string; label: string; icon: any; badge?: string }[];
  }[] = [
    {
      title: "Overview",
      items: [{ id: "dashboard", label: "Dashboard", icon: LayoutDashboard }],
    },
    {
      title: "Commerce",
      items: [
        { id: "products", label: "Products & catalog", icon: Package },
        {
          id: "inventory",
          label: "Inventory & stock",
          icon: Boxes,
          badge: lowStockCount > 0 ? `${lowStockCount}` : undefined,
        },
        {
          id: "orders",
          label: "Orders & gift cards",
          icon: ShoppingBag,
          badge: pendingGCashOrders.length > 0 ? `${pendingGCashOrders.length}` : undefined,
        },
        { id: "shipping", label: "Shipping (J&T)", icon: Truck },
        { id: "coupons", label: "Coupons & vouchers", icon: Tag },
      ],
    },
    {
      title: "People",
      items: [
        { id: "customers", label: "Customers", icon: Users },
        { id: "rewards", label: "Rewards & credits", icon: Gift },
        {
          id: "desk",
          label: "Service desk",
          icon: LifeBuoy,
          badge:
            tickets.filter((t) => t.status !== "Resolved").length + returns.filter((r) => r.status === "Requested").length > 0
              ? `${tickets.filter((t) => t.status !== "Resolved").length + returns.filter((r) => r.status === "Requested").length}`
              : undefined,
        },
      ],
    },
    {
      title: "Insights",
      items: [
        { id: "reports", label: "Reports", icon: FileText },
        { id: "analytics", label: "Analytics", icon: BarChart3 },
      ],
    },
    {
      title: "System",
      items: [
        { id: "security-center", label: "Security center", icon: ShieldAlert },
        { id: "settings", label: "Settings & admin", icon: Settings },
      ],
    },
  ];
  const allNavItems = sidebarGroups.flatMap((g) => g.items);
  const activeNavLabel = allNavItems.find((i) => i.id === activeModule)?.label || "Dashboard";

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedCategory = (newProdType === "__new__" ? newProdCustomCategory.trim() : newProdType) || "Bullet";
    addProduct({
      name: newProdName,
      product_type: resolvedCategory as ProductType,
      price: Number(newProdPrice),
      units_on_hand: Number(newProdStock),
      sku: newProdSku || `POP-${resolvedCategory.slice(0, 2).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`,
      description: newProdDesc.trim() || "Handcrafted edition with 160gsm archival bamboo pages.",
      cover_type: "Croc-embossed Leather",
      size: "A5 Compact",
      page_spec: "160gsm archival paper, 192 pages",
      ...(newProdGallery[0] || newProdImage ? { image_primary: newProdGallery[0] || newProdImage } : {}),
      ...(newProdGallery[1] ? { image_secondary: newProdGallery[1] } : {}),
    });
    setIsAddProductOpen(false);
    setNewProdName("");
    setNewProdSku("");
    setNewProdDesc("");
    setNewProdCustomCategory("");
    setNewProdImage("");
    setNewProdGallery([]);
  };

  const handleOpenEditProduct = (p: Product) => {
    setEditingProduct(p);
    setEditName(p.name);
    setEditType(p.product_type);
    setEditCustomCategory("");
    setEditDesc(p.description || "");
    setEditPrice(p.price);
    setEditSalePrice(p.sale_price ? String(p.sale_price) : "");
    setEditStock(p.units_on_hand);
    setEditSku(p.sku);
    setEditIsVisible(p.is_visible !== false);
    setEditPointsExclusive(Boolean(p.points_exclusive));
    setEditImage(p.image_primary || "");
    const existing = [
      p.image_primary,
      p.image_secondary,
      ...(p.variants?.map((v) => v.image_url) || []),
    ].filter(Boolean) as string[];
    setEditGallery(Array.from(new Set(existing)).slice(0, 3));
  };

  const handleSaveEditedProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    const resolvedCategory = (editType === "__new__" ? editCustomCategory.trim() : editType) || editingProduct.product_type;
    const coverImg = editGallery[0] || editImage || editingProduct.image_primary;
    const secondImg = editGallery[1] || editingProduct.image_secondary;
    updateProduct(editingProduct.product_id, {
      name: editName,
      product_type: resolvedCategory as ProductType,
      description: editDesc.trim() || editingProduct.description,
      price: Number(editPrice),
      sale_price: editSalePrice ? Number(editSalePrice) : undefined,
      units_on_hand: Number(editStock),
      sku: editSku,
      is_visible: editIsVisible,
      points_exclusive: editPointsExclusive,
      points_cost: editPointsExclusive ? 500 : undefined,
      ...(coverImg ? { image_primary: coverImg } : {}),
      ...(secondImg ? { image_secondary: secondImg } : {}),
    });
    setEditingProduct(null);
  };

  const handleSavePresentation = (e: React.FormEvent) => {
    e.preventDefault();
    updatePresentationConfig({
      announcement_text: announcementText,
      hero_headline: heroHeadline,
      hero_subheadline: heroSubheadline,
      marquee_text: marqueeText,
      featured_section_title: featuredTitle,
      enable_announcement_bar: announcementEnabled,
    });
    addToast({
      type: "success",
      title: "Storefront Published",
      message: "Storefront banners, marquee, and headlines updated for all visitors.",
    });
  };

  const handleSaveDamage = (e: React.FormEvent) => {
    e.preventDefault();
    const prod = products.find((p) => p.product_id === damageProdId);
    if (!prod) return;
    logDamage({
      organization_id: 2,
      product_id: prod.product_id,
      product_name: prod.name,
      sku: prod.sku,
      quantity: Number(damageQty),
      unit_cost: Math.round(prod.price * 0.5),
      total_loss: Math.round(prod.price * 0.5) * Number(damageQty),
      reason: damageReason,
      photo_url: prod.image_primary,
      logged_by: currentUser?.full_name || "Manager",
    });
    setIsLogDamageOpen(false);
  };

  const handleCreateVoucherSubmit = () => {
    if (!newVouchCode.trim()) return;
    createVoucher({
      organization_id: isOwnerView ? null : 2,
      code: newVouchCode.trim().toUpperCase(),
      type: newVouchType,
      discount_value: newVouchType === "free_shipping" ? 120 : Number(newVouchDiscount),
      min_spend: Number(newVouchMinSpend) || 0,
      usage_limit_total: Math.max(1, Number(newVouchUsageLimit) || 100),
      usage_limit_per_user: 1,
      start_date: new Date().toISOString(),
      end_date: newVouchValidUntil
        ? new Date(`${newVouchValidUntil}T23:59:59`).toISOString()
        : new Date(Date.now() + 60 * 24 * 3600 * 1000).toISOString(),
      status: "Active",
      audience: newVouchAudience,
    });
    setIsCreateVoucherOpen(false);
    setWizardStep(1);
    setNewVouchCode("");
  };

  return (
    <div
      id="admin-console-root"
      data-theme={darkMode ? "dark" : "light"}
      className="app"
    >
      <AdminSidebar
        activeModule={activeModule}
        onSelectModule={setActiveModule}
        userName={currentUser?.full_name || "Earl Ritche Rojas"}
        userRole={currentUser?.role || "Admin"}
        profileMenuOpen={profileMenuOpen}
        onToggleProfileMenu={() => setProfileMenuOpen((v) => !v)}
        onCloseProfileMenu={() => setProfileMenuOpen(false)}
        onLogout={async () => {
          await logout();
          window.location.href = "/staff/login";
        }}
      />

      <div className="main">
        <AdminTopbar
          leftSlot={
            activeModule === "products" ? (
              <div
                className="catalog-search"
                onClick={() => searchInputRef.current?.focus()}
              >
                <SearchIcon />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search products, SKU, description…"
                  aria-label="Search products"
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSearchTerm("");
                    }}
                    className="text-[11px] font-bold px-2 py-0.5 rounded-full cursor-pointer"
                    style={{ background: "var(--bg)", color: "var(--muted)", border: 0 }}
                  >
                    Clear
                  </button>
                )}
                <kbd className="kbd">⌘K</kbd>
              </div>
            ) : undefined
          }
          unreadMessages={emailLogs.length}
          unreadNotifications={systemNotifications.length}
          notificationsOpen={notificationsOpen}
          onOpenMessages={() => {
            setNotificationsOpen(false);
            setIsEmailOutboxOpen(true);
          }}
          onOpenNotifications={() => setNotificationsOpen((prev) => !prev)}
          notificationsPanel={
            <div
              className="absolute right-0 top-12 w-[370px] max-w-[92vw] rounded-2xl shadow-xl z-50 overflow-hidden"
              style={{ background: "var(--card)", border: "1px solid var(--line)" }}
            >
              <div
                className="flex items-center justify-between px-4 py-3"
                style={{ borderBottom: "1px solid var(--line)", background: "var(--bg)" }}
              >
                <div>
                  <div className="text-[13px] font-bold" style={{ color: "var(--ink)" }}>
                    System Notifications ({systemNotifications.length})
                  </div>
                  <div className="text-[11px]" style={{ color: "var(--muted)" }}>
                    Orders, MOP, refunds, lockouts, vouchers, stock & HQ supplier alerts
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setNotificationsOpen(false)}
                  className="text-[11px] font-bold px-2.5 py-1 rounded-full cursor-pointer"
                  style={{ background: "var(--card)", color: "var(--muted)", border: "1px solid var(--line)" }}
                >
                  Close
                </button>
              </div>
              <div className="max-h-[420px] overflow-y-auto divide-y" style={{ borderColor: "var(--line)" }}>
                {systemNotifications.length === 0 ? (
                  <div className="py-8 text-center text-[12px]" style={{ color: "var(--muted)" }}>
                    All systems clear — no pending alerts.
                  </div>
                ) : (
                  systemNotifications.map((n) => {
                    const dotColor =
                      n.severity === "danger"
                        ? "#B32318"
                        : n.severity === "warning"
                        ? "#B77A1F"
                        : n.severity === "success"
                        ? "#307E51"
                        : "#3B5DAA";
                    return (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          setActiveModule(n.targetModule);
                          setNotificationsOpen(false);
                        }}
                        className="w-full text-left px-4 py-3 flex items-start gap-2.5 transition-colors hover:bg-[#F3EFE8]/60 cursor-pointer"
                        style={{ background: "transparent", border: 0 }}
                      >
                        <span
                          className="w-2 h-2 rounded-full mt-1.5 shrink-0"
                          style={{ background: dotColor }}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-[12.5px] font-bold leading-snug" style={{ color: "var(--ink)" }}>
                            {n.title}
                          </div>
                          <div className="text-[11.5px] mt-0.5 truncate" style={{ color: "var(--muted)" }}>
                            {n.detail}
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          }
        />

        {/* Main Content Area */}
        <main className="flex-1 min-w-0">
          <div key={activeModule}>
          {/* MODULE: DASHBOARD — 2026 Live Operations */}
          {activeModule === "dashboard" && (
            <AdminDashboardView
              orders={orgOrders}
              products={orgProducts}
              customers={customers}
              userName={currentUser?.full_name || "Earl Ritche Rojas"}
              onNavigate={setActiveModule}
              onVerifyGCash={verifyGCashPayment}
              moduleSummaries={[
                {
                  id: "products",
                  label: "Catalog",
                  metric: `${orgProducts.length}`,
                  status: `${orgProducts.filter((p) => p.is_visible !== false).length} live`,
                  available: true,
                },
                {
                  id: "inventory",
                  label: "Inventory",
                  metric: `${totalUnitsOnHand}`,
                  status: `${lowStockCount} low · ${soldOutCount} out`,
                  available: true,
                },
                {
                  id: "orders",
                  label: "Orders",
                  metric: `${orgOrders.length}`,
                  status: `${orgOrders.filter((o) => o.status === "Pending").length} pending`,
                  available: true,
                },
                {
                  id: "shipping",
                  label: "Shipping",
                  metric: `${orgOrders.filter((o) => o.status === "Shipped" || o.status === "Out for delivery").length}`,
                  status: "17 PH regions",
                  available: true,
                },
                {
                  id: "coupons",
                  label: "Vouchers",
                  metric: `${vouchers.filter((v) => v.status === "Active").length}`,
                  status: `${vouchers.length} total`,
                  available: true,
                },
                {
                  id: "customers",
                  label: "Customers",
                  metric: `${customers.length}`,
                  status: "Linked profiles",
                  available: true,
                },
                {
                  id: "rewards",
                  label: "Rewards",
                  metric: `${pointsSettings.per_order_cap}`,
                  status: "Max pts/order",
                  available: true,
                },
                {
                  id: "desk",
                  label: "Service Desk",
                  metric: `${tickets.filter((t) => t.status === "Open").length + returns.filter((r) => r.status === "Requested").length}`,
                  status: `${returns.length} returns`,
                  available: true,
                },
                {
                  id: "reports",
                  label: "Reports",
                  metric: "3-Yr",
                  status: `${damages.length} damages`,
                  available: true,
                },
                {
                  id: "analytics",
                  label: "OLAP Cube",
                  metric: "Live",
                  status: "2024–2026+",
                  available: true,
                },
                {
                  id: "settings",
                  label: "Audit Log",
                  metric: `${auditLogs.length}`,
                  status: "Append-only",
                  available: true,
                },
              ]}
            />
          )}

          {/* MODULE: PRODUCTS & CATALOG */}
          {activeModule === "products" && (
            <div className="space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-1">
                <div>
                  <h2 style={{ margin: 0, fontSize: 28, fontWeight: 800, letterSpacing: "-0.03em", color: "var(--ink)" }}>
                    Product Catalog
                  </h2>
                  <p className="text-[13px] mt-1" style={{ color: "var(--muted)" }}>
                    Manage prices, stocks, categories, and storefront visibility.
                  </p>
                </div>

                {/* Right Toolbar: Category Filter + Price Filter + Add New Journal */}
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <select
                    value={prodCategoryFilter}
                    onChange={(e) => setProdCategoryFilter(e.target.value)}
                    aria-label="Filter by category"
                    className="h-9 px-3 rounded-full text-[12px] font-semibold cursor-pointer"
                    style={{ background: "var(--card)", border: "1px solid var(--line)", color: "var(--ink)" }}
                  >
                    <option value="ALL">All Categories</option>
                    {catalogCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>

                  <select
                    value={prodPriceFilter}
                    onChange={(e) => setProdPriceFilter(e.target.value)}
                    aria-label="Filter by price"
                    className="h-9 px-3 rounded-full text-[12px] font-semibold cursor-pointer"
                    style={{ background: "var(--card)", border: "1px solid var(--line)", color: "var(--ink)" }}
                  >
                    <option value="ALL">All Prices</option>
                    <option value="under500">Under ₱500</option>
                    <option value="500to1000">₱500 – ₱1,000</option>
                    <option value="1000to1500">₱1,000 – ₱1,500</option>
                    <option value="over1500">Over ₱1,500</option>
                  </select>

                  <button
                    onClick={() => setIsAddProductOpen(true)}
                    className="h-9 px-4 rounded-full text-[12.5px] font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-transform duration-150 hover:scale-[1.02]"
                    style={{ background: "var(--wine)", color: "var(--cream)", border: 0 }}
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add New Journal</span>
                  </button>
                </div>
              </div>

              {/* Continuous Products List (no inner scrollbars, flows cleanly with page scroll) */}
              <div className="tile" style={{ padding: 0, overflow: "hidden" }}>
                <div className="w-full overflow-x-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 z-10">
                      <tr style={{ borderBottom: "1px solid var(--line)", background: "var(--bg)", color: "var(--faint)", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                        <th className="py-3 pl-3 pr-1.5">SKU &amp; Item</th>
                        <th className="py-3 px-1.5">Category</th>
                        <th className="py-3 px-1.5">Price</th>
                        <th className="py-3 px-1.5">Stock</th>
                        <th className="py-3 px-1.5">Status</th>
                        <th className="py-3 px-1.5">Storefront</th>
                        <th className="py-3 pl-1.5 pr-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {displayedProducts.map((p) => (
                        <tr
                          key={p.product_id}
                          className="transition-colors duration-150 hover:bg-[#F3EFE8]/50"
                          style={{ borderBottom: "1px solid var(--line)", fontSize: 12.5 }}
                        >
                          <td className="py-2.5 pl-3 pr-1.5 flex items-center gap-2.5">
                            <img
                              src={p.image_primary}
                              alt={p.name}
                              className="w-9 h-10 object-contain rounded-lg p-0.5 shrink-0"
                              style={{ background: "var(--bg)", border: "1px solid var(--line)" }}
                            />
                            <div className="min-w-0">
                              <div className="font-bold text-[12.5px] truncate max-w-[155px]" style={{ color: "var(--ink)" }}>
                                {p.name}
                              </div>
                              <span className="font-mono text-[10.5px]" style={{ color: "var(--faint)" }}>{p.sku}</span>
                            </div>
                          </td>
                          <td className="py-2.5 px-1.5 text-[11px] font-semibold whitespace-nowrap" style={{ color: "var(--powder-ink)" }}>
                            {p.product_type}
                          </td>
                          <td className="py-2.5 px-2 num font-bold text-[12px] whitespace-nowrap" style={{ color: "var(--ink)" }}>
                            ₱{p.price.toLocaleString()}
                            {p.sale_price && (
                              <span className="text-[10px] block font-medium" style={{ color: "var(--muted)" }}>Sale: ₱{p.sale_price}</span>
                            )}
                          </td>
                          <td className="py-2.5 px-2 num font-bold text-[12px]">{p.units_on_hand}</td>
                          <td className="py-2.5 px-2 whitespace-nowrap">
                            {p.units_on_hand >= 12 ? (
                              <span
                                className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap"
                                style={{ background: "var(--powder)", color: "var(--powder-ink)" }}
                              >
                                In Stock
                              </span>
                            ) : p.units_on_hand > 0 ? (
                              <span
                                className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap"
                                style={{ background: "var(--butter)", color: "var(--butter-ink)" }}
                              >
                                Low ({p.units_on_hand})
                              </span>
                            ) : (
                              <span
                                className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap"
                                style={{ background: "var(--blush)", color: "var(--blush-ink)" }}
                              >
                                Sold Out
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-2 whitespace-nowrap">
                            <button
                              onClick={() => toggleProductVisibility(p.product_id)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap cursor-pointer"
                              style={
                                p.is_visible !== false
                                  ? { background: "var(--sage)", color: "var(--sage-ink)", border: 0 }
                                  : { background: "var(--blush)", color: "var(--blush-ink)", border: 0 }
                              }
                            >
                              {p.is_visible !== false ? (
                                <>
                                  <Eye className="w-3 h-3" />
                                  <span>Live on Store</span>
                                </>
                              ) : (
                                <>
                                  <EyeOff className="w-3 h-3" />
                                  <span>Hidden</span>
                                </>
                              )}
                            </button>
                          </td>
                          <td className="py-2.5 pl-2 pr-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                onClick={() => handleOpenEditProduct(p)}
                                className="px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap cursor-pointer"
                                style={{ background: "var(--powder)", color: "var(--powder-ink)", border: 0 }}
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => deleteProduct(p.product_id)}
                                className="px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap cursor-pointer"
                                style={{ background: "var(--blush)", color: "var(--blush-ink)", border: 0 }}
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* MODULE: INVENTORY & STOCK */}
          {activeModule === "inventory" && (
            <AdminInventoryView
              products={orgProducts}
              movements={inventoryMovements}
              damages={damages}
              userName={currentUser?.full_name || "Earl Ritche Rojas"}
              userEmail={currentUser?.email || "earlrtchrojas.poise@stg.ph"}
              onReceiveRestock={receiveRestock}
              onUpdateStock={(productId, units_on_hand) => {
                updateProduct(productId, { units_on_hand, updated_at: new Date().toISOString() });
                addToast({ type: "success", title: "Stock Updated", message: "Physical stock count synced to Supabase." });
              }}
              onLogDamage={logDamage}
              onHqReplyDispatch={handleHqReplyDispatch}
              onExportSuccessToast={() =>
                addToast({ type: "success", title: "CSV Exported", message: "Inventory stock report downloaded." })
              }
            />
          )}

          {/* MODULE: ORDERS & TRANSACTIONS */}
          {activeModule === "orders" && (
            <AdminOrdersView
              orders={orgOrders}
              products={orgProducts}
              customers={customers}
              onUpdateStatus={(orderId, status) => updateOrderStatus(orderId, status)}
              onVerifyGCash={verifyGCashPayment}
              onOpenPackingSlip={setPackingSlipOrder}
              onExportToast={() =>
                addToast({ type: "success", title: "CSV Exported", message: "Orders & transactions CSV downloaded." })
              }
            />
          )}

          {/* MODULE: SHIPPING */}
          {activeModule === "shipping" && (
            <div className="space-y-5">
              <div className="head" style={{ marginTop: 12 }}>
                <div>
                  <small>Nationwide Fulfillment</small>
                  <h1>Shipping</h1>
                  <p className="text-[13px] mt-1" style={{ color: "var(--muted)" }}>
                    Flat rate ₱{defaultShippingFee} nationwide unless Free Shipping voucher applied.
                  </p>
                </div>
              </div>

              {/* Top Section: Editable Shipping Rates Across All PH Regions */}
              <div className="tile p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3" style={{ borderBottom: "1px solid var(--line)" }}>
                  <div>
                    <h2 className="text-[15px] font-bold tracking-tight" style={{ color: "var(--ink)" }}>
                      Shipping Rates by Region ({PH_REGIONS.length} PH Regions)
                    </h2>
                    <p className="text-[12px]" style={{ color: "var(--muted)" }}>
                      Adjust shipping fee per region or apply a default nationwide rate.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div
                      className="inline-flex items-center h-9 rounded-full px-3 gap-1.5"
                      style={{ background: "var(--bg)", border: "1px solid var(--line)" }}
                    >
                      <span className="text-[12px] font-semibold" style={{ color: "var(--muted)" }}>
                        ₱
                      </span>
                      <input
                        type="number"
                        min={0}
                        aria-label="Default shipping fee"
                        value={defaultShippingFee}
                        onChange={(e) => setDefaultShippingFee(Number(e.target.value))}
                        className="w-14 bg-transparent border-0 outline-none text-[12.5px] font-bold num"
                        style={{ color: "var(--ink)" }}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={applyDefaultShippingToAll}
                      className="h-9 px-4 rounded-full text-[12px] font-bold cursor-pointer transition-opacity hover:opacity-90 whitespace-nowrap"
                      style={{ background: "var(--wine)", color: "var(--cream)", border: 0 }}
                    >
                      Apply to All
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {PH_REGIONS.map((region) => (
                    <div
                      key={region}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl"
                      style={{ background: "var(--bg)", border: "1px solid var(--line)" }}
                    >
                      <span
                        className="text-[12px] font-semibold truncate"
                        style={{ color: "var(--ink)" }}
                        title={region}
                      >
                        {region}
                      </span>
                      <div
                        className="inline-flex items-center h-7 px-2.5 rounded-full gap-1 shrink-0"
                        style={{ background: "var(--card)", border: "1px solid var(--line)" }}
                      >
                        <span className="text-[11px] font-semibold" style={{ color: "var(--muted)" }}>
                          ₱
                        </span>
                        <input
                          type="number"
                          min={0}
                          aria-label={`Shipping price for ${region}`}
                          value={shippingRates[region] ?? defaultShippingFee}
                          onChange={(e) => updateRegionShippingRate(region, Number(e.target.value))}
                          className="w-12 bg-transparent border-0 outline-none text-[12px] font-bold num text-right"
                          style={{ color: "var(--ink)" }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                {orgOrders
                  .filter((o) => ["Paid", "Packed", "Shipped", "Out for delivery", "Delivered"].includes(o.status))
                  .sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime())
                  .map((ord) => {
                    const ts = ord.created_at
                      ? new Date(ord.created_at).toLocaleString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : "Just now";
                    const isDelivered = ord.status === "Delivered";
                    return (
                      <div
                        key={ord.order_id}
                        className="tile"
                        style={{ padding: "16px 20px", flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 16 }}
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <strong className="num text-[14px]" style={{ color: "var(--ink)" }}>
                              {ord.order_number}
                            </strong>
                            <span
                              className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                              style={
                                isDelivered
                                  ? { background: "var(--sage)", color: "var(--sage-ink)" }
                                  : { background: "var(--powder)", color: "var(--powder-ink)" }
                              }
                            >
                              {ord.status}
                            </span>
                            <span className="text-[11.5px] font-medium num" style={{ color: "var(--muted)" }}>
                              Shipping Fee: {ord.shipping_fee === 0 ? "FREE (Voucher)" : `₱${ord.shipping_fee}`}
                            </span>
                            <span className="text-[11px] num" style={{ color: "var(--faint)" }}>
                              · {ts}
                            </span>
                          </div>
                          <div className="mt-1 text-[12.5px]" style={{ color: "var(--ink)" }}>
                            <strong>{ord.customer_name}</strong>{" "}
                            <span style={{ color: "var(--muted)" }}>
                              · {ord.shipping_address.line1}, {ord.shipping_address.city},{" "}
                              {ord.shipping_address.province}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              updateOrderStatus(
                                ord.order_id,
                                "Shipped",
                                ord.tracking_number || `JT-PH-${ord.order_number.slice(-4)}`
                              )
                            }
                            className="h-9 px-4 rounded-full text-[12px] font-bold cursor-pointer"
                            style={{ background: "var(--wine)", color: "var(--cream)", border: 0 }}
                          >
                            Mark Shipped
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateOrderStatus(ord.order_id, "Delivered", ord.tracking_number)
                            }
                            className="h-9 px-4 rounded-full text-[12px] font-bold cursor-pointer"
                            style={{ background: "var(--bg)", color: "var(--ink)", border: "1px solid var(--line)" }}
                          >
                            Delivered
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {/* MODULE: CUSTOMERS CRM */}
          {activeModule === "customers" && (
            <AdminCustomersView
              customers={(() => {
                const { allOrders } = buildThreeYearArchive(orgOrders, orgProducts, customers, damages);
                const spendMap = new Map<string, { spend: number; count: number }>();
                allOrders.forEach((o) => {
                  const key = (o.customer_email || o.customer_id || "").toLowerCase();
                  if (!key) return;
                  const prev = spendMap.get(key) || { spend: 0, count: 0 };
                  spendMap.set(key, {
                    spend: prev.spend + Number(o.total_amount || 0),
                    count: prev.count + 1,
                  });
                });
                return customers.map((c) => {
                  const agg = spendMap.get((c.email || "").toLowerCase()) || spendMap.get((c.customer_id || "").toLowerCase());
                  if (!agg) return c;
                  return {
                    ...c,
                    total_spent: Math.max(Number(c.total_spent || 0), agg.spend),
                    order_count: Math.max(Number(c.order_count || 0), agg.count),
                  };
                });
              })()}
              balanceCap={pointsSettings.balance_cap}
              onAdjustPoints={adjustCustomerPoints}
            />
          )}

          {/* MODULE: COUPONS & VOUCHERS */}
          {activeModule === "coupons" && (
            <div className="space-y-4">
              <div className="head" style={{ marginTop: 12 }}>
                <div>
                  <small>Promotional Codes ({vouchers.length})</small>
                  <h1>
                    Vouchers &amp; <span>Coupons</span>
                  </h1>
                  <p className="text-[13px] mt-1" style={{ color: "var(--muted)" }}>
                    Draft → Scheduled → Active → Expired/Depleted.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCreateVoucherOpen(true)}
                  className="h-10 px-5 rounded-full text-[13px] font-bold inline-flex items-center gap-2 cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.98]"
                  style={{
                    background: "linear-gradient(145deg, var(--wine-2), var(--wine))",
                    color: "var(--cream)",
                    border: 0,
                    boxShadow: "0 10px 22px -12px rgba(91, 15, 21, 0.55)",
                  }}
                >
                  <Plus className="w-4 h-4" />
                  <span>Create Voucher</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {vouchers.map((v) => {
                  const menuOpen = openVoucherMenuId === v.voucher_id;
                  const isDateExpired =
                    Boolean(v.end_date) && new Date(v.end_date).getTime() < Date.now();
                  const effectiveStatus: "Active" | "Paused" | "Expired" =
                    isDateExpired || v.status === "Expired" || v.status === "Depleted"
                      ? "Expired"
                      : v.status === "Paused"
                      ? "Paused"
                      : "Active";
                  const dotColor =
                    effectiveStatus === "Active"
                      ? "#2B6B47"
                      : effectiveStatus === "Paused"
                      ? "#D97706"
                      : "#B32318";
                  return (
                    <div
                      key={v.voucher_id}
                      className="tile relative"
                      style={{ padding: "20px 22px" }}
                    >
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="font-mono text-[20px] font-extrabold tracking-tight" style={{ color: "var(--powder-ink)" }}>
                          {v.code}
                        </span>
                        <div className="flex items-center gap-2 relative">
                          <span
                            className="inline-flex items-center gap-1.5 text-[11px] font-bold"
                            title={`Status: ${effectiveStatus}`}
                            style={{ color: dotColor }}
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-full inline-block shrink-0"
                              style={{ backgroundColor: dotColor }}
                            />
                            {effectiveStatus === "Expired" && <span>Expired</span>}
                          </span>
                          <button
                            type="button"
                            aria-label={`Actions for ${v.code}`}
                            onClick={() =>
                              setOpenVoucherMenuId((prev) => (prev === v.voucher_id ? null : v.voucher_id))
                            }
                            className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-colors hover:bg-[#F3EFE8]"
                            style={{ background: "var(--bg)", color: "var(--ink)", border: 0 }}
                          >
                            <MoreVertical className="w-4 h-4" />
                          </button>

                          {menuOpen && (
                            <div
                              className="absolute right-0 top-10 w-36 rounded-2xl p-1.5 z-30"
                              style={{
                                background: "var(--card)",
                                boxShadow: "0 0 0 1px var(--line), 0 18px 36px -18px rgba(31, 21, 23, 0.35)",
                              }}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  updateVoucherStatus(v.voucher_id, "Active");
                                  setOpenVoucherMenuId(null);
                                }}
                                className="w-full h-8 px-3 rounded-xl text-left text-[12px] font-semibold hover:bg-[#E3EFE0] cursor-pointer"
                                style={{ color: "var(--sage-ink)", background: "transparent", border: 0 }}
                              >
                                Active
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  updateVoucherStatus(v.voucher_id, "Paused");
                                  setOpenVoucherMenuId(null);
                                }}
                                className="w-full h-8 px-3 rounded-xl text-left text-[12px] font-semibold hover:bg-[#F9EEC6] cursor-pointer"
                                style={{ color: "var(--butter-ink)", background: "transparent", border: 0 }}
                              >
                                Pause
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  deleteVoucher(v.voucher_id);
                                  setOpenVoucherMenuId(null);
                                }}
                                className="w-full h-8 px-3 rounded-xl text-left text-[12px] font-semibold hover:bg-[#F8E4E3] cursor-pointer"
                                style={{ color: "var(--blush-ink)", background: "transparent", border: 0 }}
                              >
                                Delete
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="text-[12.5px] space-y-1" style={{ color: "var(--muted)" }}>
                        <div>
                          Benefit:{" "}
                          <strong style={{ color: "var(--ink)" }}>
                            {v.type === "free_shipping"
                              ? "Free Shipping (Waives ₱120)"
                              : v.type === "percentage"
                              ? `${v.discount_value}% OFF`
                              : `₱${v.discount_value} OFF`}
                          </strong>{" "}
                          (Min Spend: ₱{v.min_spend})
                        </div>
                        <div className="num">
                          Usage:{" "}
                          <strong style={{ color: "var(--ink)" }}>
                            {v.usage_count} / {v.usage_limit_total} redemptions
                          </strong>
                        </div>
                        <div className="num">
                          Valid until:{" "}
                          <strong style={{ color: "var(--ink)" }}>
                            {new Date(v.end_date).toLocaleDateString()}
                          </strong>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* MODULE: REWARDS & POINTS CAPS */}
          {activeModule === "rewards" && (
            <div className="space-y-6 max-w-4xl">
              <div className="head" style={{ marginTop: 12 }}>
                <div>
                  <h1>Petal Points Ceiling</h1>
                </div>
              </div>

              <div className="tile p-6 sm:p-7 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      className="text-[11px] font-bold uppercase tracking-[0.06em] block mb-1.5"
                      style={{ color: "var(--muted)" }}
                    >
                      Earn Rate (PHP Spent per 10 pts)
                    </label>
                    <input
                      type="number"
                      value={pointsSettings.earn_rate_php}
                      onChange={(e) => updatePointsSettings({ earn_rate_php: Number(e.target.value) })}
                      className="modern-field num font-bold"
                    />
                  </div>
                  <div>
                    <label
                      className="text-[11px] font-bold uppercase tracking-[0.06em] block mb-1.5"
                      style={{ color: "var(--muted)" }}
                    >
                      Max Balance Cap (Default 500)
                    </label>
                    <input
                      type="number"
                      value={pointsSettings.balance_cap}
                      onChange={(e) => updatePointsSettings({ balance_cap: Number(e.target.value) })}
                      className="modern-field num font-bold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      className="text-[11px] font-bold uppercase tracking-[0.06em] block mb-1.5"
                      style={{ color: "var(--muted)" }}
                    >
                      Per-Order Earning Cap (Max 100)
                    </label>
                    <input
                      type="number"
                      value={pointsSettings.per_order_cap}
                      onChange={(e) => updatePointsSettings({ per_order_cap: Number(e.target.value) })}
                      className="modern-field num font-bold"
                    />
                  </div>
                  <div>
                    <label
                      className="text-[11px] font-bold uppercase tracking-[0.06em] block mb-1.5"
                      style={{ color: "var(--muted)" }}
                    >
                      Monthly Earning Cap (Max 200)
                    </label>
                    <input
                      type="number"
                      value={pointsSettings.monthly_cap}
                      onChange={(e) => updatePointsSettings({ monthly_cap: Number(e.target.value) })}
                      className="modern-field num font-bold"
                    />
                  </div>
                </div>
              </div>

              <div className="tile p-6 sm:p-7 space-y-4">
                <div
                  className="pb-3"
                  style={{ borderBottom: "1px solid var(--line)" }}
                >
                  <div
                    className="text-[10.5px] font-bold uppercase tracking-[0.1em]"
                    style={{ color: "var(--faint)" }}
                  >
                    Binding Terms &amp; Governance
                  </div>
                  <h2
                    className="text-[17px] font-bold tracking-tight mt-0.5"
                    style={{ color: "var(--ink)" }}
                  >
                    The Petal Points Charter
                  </h2>
                </div>

                <ol className="space-y-3 text-[13px] leading-relaxed" style={{ color: "var(--ink)" }}>
                  <li className="flex gap-3">
                    <span className="num font-bold shrink-0" style={{ color: "var(--wine)" }}>
                      01.
                    </span>
                    <p className="m-0">
                      <strong>Accrual &amp; Precision:</strong> Every ₱{pointsSettings.earn_rate_php} spent in settled, verified orders yields 10 Petal Points. Shipping fees, taxes, cancelled items, and voucher discounts accrue no weight upon the ledger.
                    </p>
                  </li>
                  <li className="flex gap-3">
                    <span className="num font-bold shrink-0" style={{ color: "var(--wine)" }}>
                      02.
                    </span>
                    <p className="m-0">
                      <strong>Strict Ceilings:</strong> No single transaction may surpass {pointsSettings.per_order_cap} points, no calendar month may exceed {pointsSettings.monthly_cap} points, and no patron wallet may hold beyond {pointsSettings.balance_cap} points—any excess is permanently forfeited at settlement.
                    </p>
                  </li>
                  <li className="flex gap-3">
                    <span className="num font-bold shrink-0" style={{ color: "var(--wine)" }}>
                      03.
                    </span>
                    <p className="m-0">
                      <strong>Sacred &amp; Non-Transferable:</strong> Petal Points remain bound exclusively to the earning patron&apos;s verified account; they carry zero monetary value and may never be sold, bartered, pooled, or transferred.
                    </p>
                  </li>
                  <li className="flex gap-3">
                    <span className="num font-bold shrink-0" style={{ color: "var(--wine)" }}>
                      04.
                    </span>
                    <p className="m-0">
                      <strong>Reversal Upon Return or Dispute:</strong> Any refunded, returned, or contested purchase invokes immediate clawback of credited petals, and outstanding deficits shall be reconciled against future settlements.
                    </p>
                  </li>
                  <li className="flex gap-3">
                    <span className="num font-bold shrink-0" style={{ color: "var(--wine)" }}>
                      05.
                    </span>
                    <p className="m-0">
                      <strong>Integrity &amp; Audit Enforcement:</strong> Split-order manipulation, duplicate accounts, or automated abuse incur swift forfeiture of all accumulated balances and permanent expulsion from the Petal Program.
                    </p>
                  </li>
                  <li className="flex gap-3">
                    <span className="num font-bold shrink-0" style={{ color: "var(--wine)" }}>
                      06.
                    </span>
                    <p className="m-0">
                      <strong>Atelier Discretion:</strong> Poise on Paper preserves sole authority to audit every ledger, recalibrate earning ceilings, or revoke privileges without prior notice to safeguard the standing of the house.
                    </p>
                  </li>
                </ol>
              </div>
            </div>
          )}

          {/* MODULE: 3-YEAR REPORTS, P&L & ARCHIVE (2024-2026) */}
          {activeModule === "reports" && (
            <AdminReportsView
              orders={orgOrders}
              products={orgProducts}
              customers={customers}
              damages={damages}
            />
          )}

          {/* MODULE: SERVICE DESK & RETURN CLAIMS */}
          {activeModule === "desk" && (
            <AdminServiceDeskView
              tickets={tickets}
              returns={returns}
              customers={customers}
              orders={orgOrders}
              onResolveReturn={(id, cond, notes) => resolveReturn(id, cond, notes)}
              onExportToast={(label) =>
                addToast({ type: "success", title: "CSV Exported", message: label })
              }
            />
          )}

          {/* MODULE: STOREFRONT PRESENTATION & BANNERS (Manager Earl Ritche Rojas) */}
          {activeModule === "campaigns" && (
            <div className="space-y-6 max-w-4xl">
              <div className="border-b-2 border-[#5E0A0A] pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-heading-2 text-2xl font-bold text-[#5E0A0A]">
                    Storefront Presentation & Marketing Controls
                  </h2>
                  <p className="text-xs text-[#5E0A0A]/80">
                    Direct controls for Earl Ritche Rojas to edit what customers see, promotional headlines, announcements, and featured displays.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="bg-[#C0E6FF] text-[#5E0A0A] text-xs font-bold px-3 py-1 rounded-full border border-[#5E0A0A]">
                    Manager Auth: Earl Ritche Rojas
                  </span>
                </div>
              </div>

              {/* Live Preview Card */}
              <div className="bg-[#FFF9C7] border-3 border-[#5E0A0A] rounded-3xl p-6 shadow-[6px_6px_0_#5E0A0A] space-y-4">
                <span className="text-xs font-bold text-[#375AA4] uppercase block tracking-wider">
                  Live Customer Preview (Real-time Broadcast)
                </span>
                
                {/* Announcement pill preview */}
                {announcementEnabled && (
                  <div className="bg-[#375AA4] text-[#FFF9C7] px-4 py-2 rounded-xl text-xs font-bold flex items-center justify-between border border-[#5E0A0A]">
                    <span>📢 {announcementText || "No announcement set"}</span>
                    <span className="text-[10px] bg-[#FFF9C7] text-[#5E0A0A] px-2 py-0.5 rounded">Active</span>
                  </div>
                )}

                {/* Hero preview */}
                <div className="bg-[#5E0A0A] text-[#FEF5EE] p-5 rounded-2xl border-2 border-[#5E0A0A] text-center space-y-2">
                  <h3 className="font-yuji text-2xl font-bold text-[#FFF9C7]">{heroHeadline || "Poise on Paper"}</h3>
                  <p className="text-xs text-[#FEF5EE]/90 max-w-xl mx-auto">{heroSubheadline || "Subheadline goes here..."}</p>
                </div>

                {/* Marquee preview */}
                <div className="bg-[#375AA4] text-[#FFF9C7] py-2 px-3 rounded-lg text-xs font-bold overflow-hidden truncate">
                  {marqueeText}
                </div>
              </div>

              {/* Edit Presentation Form */}
              <form onSubmit={handleSavePresentation} className="bg-[#FEF5EE] border-3 border-[#5E0A0A] rounded-3xl p-6 sm:p-8 shadow-[6px_6px_0_#5E0A0A] space-y-5">
                <h3 className="font-yuji text-xl font-bold text-[#5E0A0A] border-b-2 border-[#5E0A0A] pb-2">
                  Configure Storefront Copy & Presentation
                </h3>

                {/* 1. Announcement Bar */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold uppercase text-[#5E0A0A]">
                      Top Announcement Bar Message
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer text-xs font-bold">
                      <input
                        type="checkbox"
                        checked={announcementEnabled}
                        onChange={(e) => setAnnouncementEnabled(e.target.checked)}
                        className="rounded accent-[#375AA4]"
                      />
                      <span>Show Bar to Visitors</span>
                    </label>
                  </div>
                  <input
                    type="text"
                    value={announcementText}
                    onChange={(e) => setAnnouncementText(e.target.value)}
                    placeholder="e.g. Free shipping nationwide on orders ₱1,500+ • Use NEWFREESHIP"
                    className="w-full bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-xl p-3 text-sm font-bold text-[#5E0A0A]"
                  />
                </div>

                {/* 2. Hero Headline & Subheadline */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold uppercase text-[#5E0A0A] block">
                      Hero Headline
                    </label>
                    <input
                      type="text"
                      value={heroHeadline}
                      onChange={(e) => setHeroHeadline(e.target.value)}
                      placeholder="Poise on Paper"
                      className="w-full bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-xl p-3 text-sm font-bold text-[#5E0A0A]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold uppercase text-[#5E0A0A] block">
                      Featured Collection Title
                    </label>
                    <input
                      type="text"
                      value={featuredTitle}
                      onChange={(e) => setFeaturedTitle(e.target.value)}
                      placeholder="Best Sellers: Croc-Embossed Editions"
                      className="w-full bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-xl p-3 text-sm font-bold text-[#5E0A0A]"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase text-[#5E0A0A] block">
                    Hero Subheadline / Value Proposition
                  </label>
                  <textarea
                    rows={2}
                    value={heroSubheadline}
                    onChange={(e) => setHeroSubheadline(e.target.value)}
                    className="w-full bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-xl p-3 text-sm font-normal text-[#5E0A0A]"
                  />
                </div>

                {/* 3. Marquee Ticker */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase text-[#5E0A0A] block">
                    Marquee Ticker Text (Separated by • or ✦)
                  </label>
                  <textarea
                    rows={2}
                    value={marqueeText}
                    onChange={(e) => setMarqueeText(e.target.value)}
                    className="w-full bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-xl p-3 text-sm font-bold text-[#5E0A0A]"
                  />
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    className="btn-stamp btn-stamp-royal py-3.5 px-8 text-sm flex items-center gap-2"
                  >
                    <Sparkles className="w-4 h-4 text-[#FFF9C7]" />
                    <span>Publish Changes to Live Storefront</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* MODULE: ANALYTICS & EXACT INTERACTIVE OLAP CUBE EXPLORER */}
          {activeModule === "analytics" && (
            <AdminAnalyticsView
              orders={orgOrders}
              products={orgProducts}
              customers={customers}
              returns={returns}
              onExportToast={(msg) =>
                addToast({ type: "success", title: "OLAP Export Complete", message: msg })
              }
            />
          )}

          {/* MODULE: SECURITY CENTER & SETTINGS */}
          {(activeModule === "security-center" || activeModule === "settings") && (
            <AdminAuditLogView
              auditLogs={auditLogs}
              strikeList={strikeList}
              onUnlockStrike={async (targetEmail) => {
                const { data: sessData } = await supabase.auth.getSession();
                const token = sessData?.session?.access_token;
                if (token) {
                  await fetch(`/api/staff/strikes/${encodeURIComponent(targetEmail)}/unlock`, {
                    method: "POST",
                    headers: { Authorization: `Bearer ${token}` },
                  }).catch(() => null);
                }
                await logAudit("ACCOUNT_UNLOCKED", "security", `Admin unlocked account ${targetEmail}`);
                loadSecurityDirectory();
              }}
              onExportToast={() =>
                addToast({ type: "success", title: "CSV Exported", message: "Audit log CSV downloaded." })
              }
            />
          )}
          </div>
        </main>
      </div>

      {/* Add Product Modal (Animated & Modern) */}
      {isAddProductOpen && (
        <div className="fixed inset-0 z-[100] overflow-y-auto p-4 flex justify-center items-start sm:items-center">
          <div className="modern-modal-backdrop" onClick={() => setIsAddProductOpen(false)} />
          <div className="modern-modal-card p-6 sm:p-7 max-w-lg w-full z-10 my-auto space-y-5">
            <div className="flex items-center justify-between pb-3" style={{ borderBottom: "1px solid var(--line)" }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 20, fontWeight: 800, letterSpacing: "-0.025em", color: "var(--ink)" }}>
                  Add New Journal
                </h3>
                <p className="text-[12px] mt-0.5" style={{ color: "var(--muted)" }}>
                  Create a product SKU with category, description, and photo.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddProductOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold cursor-pointer shrink-0"
                style={{ background: "var(--bg)", color: "var(--muted)", border: 0 }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4 text-xs">
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider block mb-1.5" style={{ color: "var(--faint)" }}>
                  Journal Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Celestial Dot Grid Notebook"
                  value={newProdName}
                  onChange={(e) => setNewProdName(e.target.value)}
                  className="modern-field"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider block mb-1.5" style={{ color: "var(--faint)" }}>
                    Category
                  </label>
                  <select
                    value={newProdType}
                    onChange={(e) => setNewProdType(e.target.value)}
                    className="modern-field cursor-pointer"
                  >
                    {catalogCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                    <option value="__new__">+ Add new category…</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-bold uppercase tracking-wider block mb-1.5" style={{ color: "var(--faint)" }}>
                      Price (₱)
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={newProdPrice}
                      onChange={(e) => setNewProdPrice(Number(e.target.value))}
                      className="modern-field num"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold uppercase tracking-wider block mb-1.5" style={{ color: "var(--faint)" }}>
                      Stock
                    </label>
                    <input
                      type="number"
                      required
                      min="0"
                      value={newProdStock}
                      onChange={(e) => setNewProdStock(Number(e.target.value))}
                      className="modern-field num"
                    />
                  </div>
                </div>
              </div>

              {newProdType === "__new__" && (
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider block mb-1.5" style={{ color: "var(--wine)" }}>
                    New Category Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Wax Seals & Calligraphy"
                    value={newProdCustomCategory}
                    onChange={(e) => setNewProdCustomCategory(e.target.value)}
                    className="modern-field"
                  />
                </div>
              )}

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider block mb-1.5" style={{ color: "var(--faint)" }}>
                  Description
                </label>
                <textarea
                  rows={3}
                  placeholder="Paper GSM, binding finish, cover texture, and inclusions…"
                  value={newProdDesc}
                  onChange={(e) => setNewProdDesc(e.target.value)}
                  className="modern-field"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider block mb-1.5" style={{ color: "var(--faint)" }}>
                  Product Image (Any format)
                </label>
                <label
                  className="flex items-center gap-3 p-3 rounded-2xl cursor-pointer transition-colors"
                  style={{ background: "var(--bg)", border: "1px dashed var(--line-strong)" }}
                >
                  {newProdImage ? (
                    <img
                      src={newProdImage}
                      alt="Preview"
                      className="w-12 h-12 object-cover rounded-xl shrink-0"
                      style={{ border: "1px solid var(--line)" }}
                    />
                  ) : (
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 text-[11px] font-bold"
                      style={{ background: "var(--card)", color: "var(--wine)", border: "1px solid var(--line)" }}
                    >
                      IMG
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="text-[12.5px] font-bold" style={{ color: "var(--ink)" }}>
                      {newProdImage ? "Image selected — click to replace" : "Click to upload any image"}
                    </div>
                    <div className="text-[11px]" style={{ color: "var(--faint)" }}>
                      PNG, JPG, WEBP, SVG, GIF supported
                    </div>
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => handleUploadImageFile(e.target.files?.[0], setNewProdImage)}
                  />
                </label>
              </div>

              <div className="flex flex-col-reverse sm:flex-row gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddProductOpen(false)}
                  className="min-h-10 py-2 px-4 rounded-full text-[13px] font-bold flex-1 cursor-pointer whitespace-nowrap"
                  style={{ background: "var(--bg)", color: "var(--ink)", border: "1px solid var(--line)" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-10 py-2 px-4 rounded-full text-[13px] font-bold flex-1 cursor-pointer whitespace-nowrap"
                  style={{ background: "var(--wine)", color: "var(--cream)", border: 0 }}
                >
                  Save to Catalog
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Log Damage Modal */}
      {isLogDamageOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto p-4 flex justify-center items-center">
          <div className="fixed inset-0 bg-[#5E0A0A]/40 backdrop-blur-sm" onClick={() => setIsLogDamageOpen(false)} />
          <div className="relative bg-[#FEF5EE] border-3 border-[#5E0A0A] rounded-3xl p-8 max-w-md w-full z-10 shadow-[8px_8px_0_#5E0A0A] space-y-4">
            <h3 className="font-yuji text-2xl font-bold text-[#5E0A0A]">Log Warehouse / Transit Damage</h3>
            <form onSubmit={handleSaveDamage} className="space-y-3 text-xs">
              <div>
                <label className="font-bold block mb-1">Select Product</label>
                <select
                  value={damageProdId}
                  onChange={(e) => setDamageProdId(e.target.value)}
                  className="w-full bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-xl p-2.5 font-bold"
                >
                  {products.map((p) => (
                    <option key={p.product_id} value={p.product_id}>
                      {p.name} ({p.sku})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold block mb-1">Quantity Damaged</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={damageQty}
                    onChange={(e) => setDamageQty(Number(e.target.value))}
                    className="w-full bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-xl p-2.5 font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Reason</label>
                  <select
                    value={damageReason}
                    onChange={(e) => setDamageReason(e.target.value as any)}
                    className="w-full bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-xl p-2.5 font-bold"
                  >
                    <option value="Transit drop">Transit drop</option>
                    <option value="Scratched leather">Scratched leather</option>
                    <option value="Warehouse water damage">Warehouse water damage</option>
                    <option value="Defective charm">Defective charm</option>
                    <option value="Cover tear">Cover tear</option>
                  </select>
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsLogDamageOpen(false)}
                  className="btn-stamp btn-stamp-secondary text-xs flex-1"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-stamp btn-stamp-oxblood text-xs flex-1">
                  Log & Auto-Deduct
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Packing Slip Modal */}
      {packingSlipOrder && (
        <div className="fixed inset-0 z-50 overflow-y-auto p-4 flex justify-center items-center">
          <div className="fixed inset-0 bg-[#5E0A0A]/40 backdrop-blur-sm" onClick={() => setPackingSlipOrder(null)} />
          <div className="relative bg-[#FFF9C7] border-3 border-[#5E0A0A] rounded-3xl p-8 max-w-lg w-full z-10 shadow-[8px_8px_0_#5E0A0A] space-y-4 font-mono text-xs">
            <div className="flex justify-between items-center border-b-2 border-[#5E0A0A] pb-3 font-sans">
              <h3 className="font-yuji text-xl font-bold text-[#5E0A0A]">Dispatch Packing Slip</h3>
              <button onClick={() => setPackingSlipOrder(null)} className="font-bold text-lg">✕</button>
            </div>
            <div>ORDER: <strong>{packingSlipOrder.order_number}</strong></div>
            <div>RECIPIENT: <strong>{packingSlipOrder.customer_name}</strong></div>
            <div>ADDRESS: <strong>{packingSlipOrder.shipping_address.line1}, {packingSlipOrder.shipping_address.city}</strong></div>
            <div className="border-t border-b border-[#5E0A0A]/30 py-2 space-y-1">
              {packingSlipOrder.items.map((i) => (
                <div key={i.order_item_id} className="flex justify-between">
                  <span>{i.quantity}× {i.product_name} ({i.selected_color})</span>
                  <span>{i.selected_charm}</span>
                </div>
              ))}
            </div>
            <div className="flex gap-2 pt-2">
              <button onClick={() => window.print()} className="btn-stamp btn-stamp-royal text-xs flex-1">
                Print Slip
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Edit Product Modal (Animated & Modern) */}
      {editingProduct && (
        <div className="fixed inset-0 z-[100] overflow-y-auto p-4 flex justify-center items-start sm:items-center">
          <div className="modern-modal-backdrop" onClick={() => setEditingProduct(null)} />
          <div className="modern-modal-card p-6 sm:p-7 max-w-lg w-full z-10 my-auto space-y-4">
            <div className="flex items-center justify-between pb-3" style={{ borderBottom: "1px solid var(--line)" }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 20, fontWeight: 800, letterSpacing: "-0.025em", color: "var(--ink)" }}>
                  Edit Journal
                </h3>
                <span className="text-[11px] font-mono" style={{ color: "var(--faint)" }}>
                  ID: {editingProduct.product_id}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold cursor-pointer shrink-0"
                style={{ background: "var(--bg)", color: "var(--muted)", border: 0 }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveEditedProduct} className="space-y-3.5 text-xs">
              <div className="p-3 rounded-2xl space-y-2.5" style={{ background: "var(--bg)", border: "1px solid var(--line)" }}>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--faint)" }}>
                    Product Photos ({editGallery.length}/3)
                  </span>
                  {editGallery.length < 3 && (
                    <label className="text-[11px] font-bold cursor-pointer px-2.5 py-1 rounded-full" style={{ background: "var(--wine)", color: "var(--cream)" }}>
                      + Upload photo
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={(e) => handleAddGalleryPhoto(e.target.files?.[0], editGallery, setEditGallery)}
                      />
                    </label>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {editGallery.map((img, idx) => (
                    <div key={idx} className="relative rounded-xl p-1.5 space-y-1 text-center" style={{ background: "var(--card)", border: idx === 0 ? "2px solid var(--wine)" : "1px solid var(--line)" }}>
                      <img src={img} alt={`Photo ${idx + 1}`} className="w-full h-16 object-contain rounded-lg" />
                      <div className="text-[9.5px] font-bold" style={{ color: idx === 0 ? "var(--wine)" : "var(--muted)" }}>
                        {idx === 0 ? "Cover" : `Photo ${idx + 1}`}
                      </div>
                      <div className="flex items-center justify-center gap-1">
                        {idx > 0 && (
                          <button type="button" onClick={() => moveGalleryPhoto(idx, -1, editGallery, setEditGallery)} className="px-1.5 py-0.5 rounded text-[9px] font-bold cursor-pointer" style={{ background: "var(--bg)" }} title="Move left">←</button>
                        )}
                        {idx < editGallery.length - 1 && (
                          <button type="button" onClick={() => moveGalleryPhoto(idx, 1, editGallery, setEditGallery)} className="px-1.5 py-0.5 rounded text-[9px] font-bold cursor-pointer" style={{ background: "var(--bg)" }} title="Move right">→</button>
                        )}
                        <button type="button" onClick={() => setEditGallery(editGallery.filter((_, i) => i !== idx))} className="px-1.5 py-0.5 rounded text-[9px] font-bold cursor-pointer" style={{ background: "var(--blush)", color: "var(--blush-ink)" }} title="Remove">✕</button>
                      </div>
                    </div>
                  ))}
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider block mb-1" style={{ color: "var(--faint)" }}>
                    Journal Title
                  </label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="modern-field"
                    style={{ background: "var(--card)" }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider block mb-1" style={{ color: "var(--faint)" }}>
                    SKU Code
                  </label>
                  <input
                    type="text"
                    required
                    value={editSku}
                    onChange={(e) => setEditSku(e.target.value)}
                    className="modern-field font-mono"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider block mb-1" style={{ color: "var(--faint)" }}>
                    Category
                  </label>
                  <select
                    value={editType}
                    onChange={(e) => setEditType(e.target.value)}
                    className="modern-field cursor-pointer"
                  >
                    {catalogCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                    <option value="__new__">+ Add new category…</option>
                  </select>
                </div>
              </div>

              {editType === "__new__" && (
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider block mb-1" style={{ color: "var(--wine)" }}>
                    New Category Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Enter new category name…"
                    value={editCustomCategory}
                    onChange={(e) => setEditCustomCategory(e.target.value)}
                    className="modern-field"
                  />
                </div>
              )}

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider block mb-1" style={{ color: "var(--faint)" }}>
                  Description
                </label>
                <textarea
                  rows={2}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="modern-field"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider block mb-1" style={{ color: "var(--faint)" }}>
                    Price (₱)
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={editPrice}
                    onChange={(e) => setEditPrice(Number(e.target.value))}
                    className="modern-field num"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider block mb-1" style={{ color: "var(--faint)" }}>
                    Sale Price (₱)
                  </label>
                  <input
                    type="number"
                    placeholder="None"
                    value={editSalePrice}
                    onChange={(e) => setEditSalePrice(e.target.value)}
                    className="modern-field num"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider block mb-1" style={{ color: "var(--faint)" }}>
                    Stock Units
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={editStock}
                    onChange={(e) => setEditStock(Number(e.target.value))}
                    className="modern-field num"
                  />
                </div>
              </div>

              <div className="p-3 rounded-2xl flex items-center justify-between" style={{ background: "var(--powder)" }}>
                <div>
                  <strong className="block text-[13px]" style={{ color: "var(--ink)" }}>Storefront Visibility</strong>
                  <span className="text-[11px]" style={{ color: "var(--muted)" }}>
                    {editIsVisible ? "Visible on storefront for customers" : "Hidden from storefront"}
                  </span>
                </div>
                <label className="flex items-center gap-2 cursor-pointer font-bold" style={{ color: "var(--powder-ink)" }}>
                  <input
                    type="checkbox"
                    checked={editIsVisible}
                    onChange={(e) => setEditIsVisible(e.target.checked)}
                    className="w-4 h-4 cursor-pointer"
                  />
                  <span>{editIsVisible ? "LIVE" : "HIDDEN"}</span>
                </label>
              </div>

              <div className="p-3 rounded-2xl flex items-center justify-between" style={{ background: "var(--bg)", border: "1px solid var(--line)" }}>
                <div>
                  <strong className="block text-[13px]" style={{ color: "var(--ink)" }}>Points-Exclusive (500 points)</strong>
                  <span className="text-[11px]" style={{ color: "var(--muted)" }}>
                    {editPointsExclusive ? "Redeemable for 500 points (max 1 unit per order)" : "Standard purchase item"}
                  </span>
                </div>
                <label className="flex items-center gap-2 cursor-pointer font-bold" style={{ color: "var(--wine)" }}>
                  <input
                    type="checkbox"
                    checked={editPointsExclusive}
                    onChange={(e) => setEditPointsExclusive(e.target.checked)}
                    className="w-4 h-4 cursor-pointer"
                  />
                  <span>{editPointsExclusive ? "ELIGIBLE (500 PTS)" : "STANDARD"}</span>
                </label>
              </div>

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="h-10 px-4 rounded-full text-[13px] font-bold flex-1 cursor-pointer"
                  style={{ background: "var(--bg)", color: "var(--ink)", border: "1px solid var(--line)" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-10 px-4 rounded-full text-[13px] font-bold flex-1 cursor-pointer"
                  style={{ background: "var(--wine)", color: "var(--cream)", border: 0 }}
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Voucher Modal (Animated & Minimalist) */}
      {isCreateVoucherOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto p-4 flex justify-center items-center">
          <div className="modern-modal-backdrop" onClick={() => setIsCreateVoucherOpen(false)} />
          <div className="modern-modal-card p-6 sm:p-7 max-w-md w-full z-10 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3" style={{ borderBottom: "1px solid var(--line)" }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 19, fontWeight: 800, color: "var(--ink)" }}>
                  Create Voucher
                </h3>
                <p className="text-[12px] mt-0.5" style={{ color: "var(--muted)" }}>
                  Launch a promotional voucher or free-shipping code.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateVoucherOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold cursor-pointer shrink-0"
                style={{ background: "var(--bg)", color: "var(--muted)", border: 0 }}
              >
                ✕
              </button>
            </div>

            <div className="space-y-3.5">
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider block mb-1.5" style={{ color: "var(--faint)" }}>
                  Coupon Code
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. INKFLOW20"
                  value={newVouchCode}
                  onChange={(e) => setNewVouchCode(e.target.value.toUpperCase())}
                  className="modern-field font-mono"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider block mb-1.5" style={{ color: "var(--faint)" }}>
                    Discount Type
                  </label>
                  <select
                    value={newVouchType}
                    onChange={(e) => setNewVouchType(e.target.value)}
                    className="modern-field cursor-pointer"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed PHP (₱)</option>
                    <option value="free_shipping">Free Shipping (₱120)</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider block mb-1.5" style={{ color: "var(--faint)" }}>
                    Discount Value
                  </label>
                  <input
                    type="number"
                    value={newVouchDiscount}
                    onChange={(e) => setNewVouchDiscount(Number(e.target.value))}
                    className="modern-field num"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider block mb-1.5" style={{ color: "var(--faint)" }}>
                    Benefit
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 15% OFF or Free Shipping"
                    value={newVouchBenefit}
                    onChange={(e) => setNewVouchBenefit(e.target.value)}
                    className="modern-field"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider block mb-1.5" style={{ color: "var(--faint)" }}>
                    Limit Usage
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={newVouchUsageLimit}
                    onChange={(e) => setNewVouchUsageLimit(Number(e.target.value))}
                    className="modern-field num"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider block mb-1.5" style={{ color: "var(--faint)" }}>
                    Valid Until
                  </label>
                  <input
                    type="date"
                    value={newVouchValidUntil}
                    onChange={(e) => setNewVouchValidUntil(e.target.value)}
                    className="modern-field num"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider block mb-1.5" style={{ color: "var(--faint)" }}>
                    Min Spend (₱)
                  </label>
                  <input
                    type="number"
                    value={newVouchMinSpend}
                    onChange={(e) => setNewVouchMinSpend(Number(e.target.value))}
                    className="modern-field num"
                  />
                </div>
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider block mb-1.5" style={{ color: "var(--faint)" }}>
                  Audience
                </label>
                <select
                  value={newVouchAudience}
                  onChange={(e) => setNewVouchAudience(e.target.value)}
                  className="modern-field cursor-pointer"
                >
                  <option value="all">All Customers</option>
                  <option value="new_customers">New Customers</option>
                  <option value="vip">VIP Bloom Only</option>
                </select>
              </div>
              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreateVoucherOpen(false)}
                  className="h-10 px-4 rounded-full text-[13px] font-bold flex-1 cursor-pointer"
                  style={{ background: "var(--bg)", color: "var(--ink)", border: "1px solid var(--line)" }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleCreateVoucherSubmit}
                  className="h-10 px-4 rounded-full text-[13px] font-bold flex-1 cursor-pointer"
                  style={{ background: "var(--wine)", color: "var(--cream)", border: 0 }}
                >
                  Publish Voucher
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <EmailOutboxModal isOpen={isEmailOutboxOpen} onClose={() => setIsEmailOutboxOpen(false)} />
    </div>
  );
};
