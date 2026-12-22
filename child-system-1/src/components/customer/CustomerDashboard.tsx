import React, { useState, useEffect } from "react";
import "./customer-account.css";
import { useStore } from "../../lib/store";
import { supabase } from "../../lib/supabase";
import {
  Package,
  Clock,
  Heart,
  Tag,
  Sparkles,
  MapPin,
  MessageSquare,
  Shield,
  RotateCcw,
  CheckCircle2,
  Trash2,
  User as UserIcon,
  ShoppingBag,
  LogOut,
  Plus,
  Star,
  Printer,
  Download,
  X,
  ArrowRight,
} from "lucide-react";
import { Order } from "../../types/database";
import { buildThreeYearArchive } from "../../data/historicalArchive";
import {
  loadProductReviews,
  submitVerifiedReview,
  ProductReview,
  normalizeReviewerKey,
} from "../../lib/reviews";
import {
  PSGC_REGIONS,
  PSGC_VERSION,
  getProvincesForRegion,
  getCitiesForSelection,
  getBarangaysForSelection,
  validatePsgcChain,
} from "../../data/phPsgc";

export const CustomerDashboard: React.FC<{ onSelectProductById?: (id: string) => void }> = () => {
  const {
    dbConnected,
    currentUser,
    currentCustomer,
    orders,
    wishlist,
    products,
    addToCart,
    toggleWishlist,
    vouchers,
    pointsSettings,
    pointsTransactions,
    customerAddresses,
    returns,
    tickets,
    resubmitPaymentReference,
    createReturnRequest,
    createSupportTicket,
    replyToTicket,
    updateCustomerProfile,
    addCustomerAddress,
    deleteCustomerAddress,
    setDefaultCustomerAddress,
    logout,
    addToast,
  } = useStore();

  const [activeTab, setActiveTab] = useState<
    | "overview"
    | "orders"
    | "bought"
    | "favorites"
    | "profile"
    | "vouchers"
    | "points"
    | "addresses"
    | "help"
    | "security"
  >("overview");

  // Profile Form State synchronized with live Supabase customer/profile
  const [profileName, setProfileName] = useState(currentCustomer?.full_name || currentUser?.full_name || "");
  const [profilePhone, setProfilePhone] = useState(currentCustomer?.phone || currentUser?.phone || "");
  const [profileEmail, setProfileEmail] = useState(currentCustomer?.email || currentUser?.email || "");
  const [profileCity, setProfileCity] = useState(currentCustomer?.city || "");
  const [profileProvince, setProfileProvince] = useState(currentCustomer?.province || "");
  const [profileStreet, setProfileStreet] = useState(currentCustomer?.street_address || "");
  const [profileBio, setProfileBio] = useState(currentCustomer?.bio || "");
  const [profileBirthday, setProfileBirthday] = useState(currentCustomer?.birthday || "");

  useEffect(() => {
    setProfileName(currentCustomer?.full_name || currentUser?.full_name || "");
    setProfilePhone(currentCustomer?.phone || currentUser?.phone || "");
    setProfileEmail(currentCustomer?.email || currentUser?.email || "");
    setProfileCity(currentCustomer?.city || "");
    setProfileProvince(currentCustomer?.province || "");
    setProfileStreet(currentCustomer?.street_address || "");
    setProfileBio(currentCustomer?.bio || "");
    setProfileBirthday(currentCustomer?.birthday || "");
  }, [currentCustomer, currentUser]);

  // Return Claim modal
  const [returnClaimOrder, setReturnClaimOrder] = useState<Order | null>(null);
  const [returnReason, setReturnReason] = useState<"damaged" | "wrong item" | "defective" | "changed mind">("damaged");
  const [returnResolution, setReturnResolution] = useState<"replacement" | "refund" | "store credit">("replacement");
  const [returnNotes, setReturnNotes] = useState("");

  // Support tickets
  const [ticketSubject, setTicketSubject] = useState("");
  const [ticketMessage, setTicketMessage] = useState("");
  const [ticketReplyMap, setTicketReplyMap] = useState<Record<string, string>>({});

  // Address form (Official PSGC cascading)
  const [addrLabel, setAddrLabel] = useState("Home");
  const [addrLine1, setAddrLine1] = useState("");
  const [addrRegion, setAddrRegion] = useState("NCR");
  const [addrProvince, setAddrProvince] = useState("");
  const [addrCity, setAddrCity] = useState("Makati City");
  const [addrBarangay, setAddrBarangay] = useState("");
  const [addrPostal, setAddrPostal] = useState("1226");

  // Order history filters, pagination, details modal & verified ratings
  const [orderYearFilter, setOrderYearFilter] = useState<string>("ALL");
  const [orderMonthFilter, setOrderMonthFilter] = useState<string>("ALL");
  const [orderCategoryFilter, setOrderCategoryFilter] = useState<string>("ALL");
  const [orderVisibleCount, setOrderVisibleCount] = useState<number>(8);
  const [detailOrder, setDetailOrder] = useState<Order | null>(null);
  const [myReviews, setMyReviews] = useState<ProductReview[]>([]);
  const [ratingTarget, setRatingTarget] = useState<{ order: Order; productId: string; productName: string } | null>(null);
  const [ratingStars, setRatingStars] = useState<number>(5);
  const [ratingComment, setRatingComment] = useState<string>("");
  const [savingRating, setSavingRating] = useState<boolean>(false);
  const [resubmitDrafts, setResubmitDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    loadProductReviews().then((list) => {
      if (active) setMyReviews(list);
    });
    return () => {
      active = false;
    };
  }, []);

  // Security password update
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [updatingPass, setUpdatingPass] = useState(false);

  // Customer Orders & Stats (live Supabase orders + 3-year historical archive strictly for this customer)
  const customerOrders: Order[] = React.useMemo(() => {
    const emailLower = (currentUser?.email || "").toLowerCase();
    const custId = currentCustomer?.customer_id;
    const usrId = currentUser?.user_id;

    const liveMine = orders.filter(
      (o) =>
        (emailLower && o.customer_email?.toLowerCase() === emailLower) ||
        (custId && o.customer_id === custId) ||
        (usrId && o.customer_id === usrId)
    );

    const seenNumbers = new Set(liveMine.map((o) => o.order_number));
    const prodImgMap = new Map(products.map((p) => [p.product_id, p.image_primary]));
    const { allOrders } = buildThreeYearArchive(orders, products, [], []);

    const archiveMine: Order[] = allOrders
      .filter(
        (ao) =>
          ao.isHistorical &&
          !seenNumbers.has(ao.order_number) &&
          ((emailLower && ao.customer_email?.toLowerCase() === emailLower) ||
            (custId && ao.customer_id === custId) ||
            (usrId && ao.customer_id === usrId))
      )
      .map((ao) => ({
        order_id: ao.order_id,
        organization_id: 2,
        order_number: ao.order_number,
        receipt_number: `RCPT-STG-${ao.year}-${ao.order_number.slice(-4)}`,
        customer_id: custId || ao.customer_id,
        customer_name: ao.customer_name,
        customer_email: ao.customer_email,
        customer_phone: currentCustomer?.phone || "+63 917 555 4321",
        shipping_address: {
          line1: currentCustomer?.street_address || "142 Atelier Residences",
          city: ao.city,
          province: ao.city,
          region: ao.region,
          postal_code: "1200",
        },
        subtotal: ao.subtotal,
        discount_amount: ao.discount_amount,
        shipping_fee: ao.shipping_fee,
        total_amount: ao.total_amount,
        status: (ao.status as Order["status"]) || "Delivered",
        payment_method: ao.payment_method,
        payment_status: "Verified",
        points_earned: Math.floor(ao.total_amount / 25),
        points_redeemed: 0,
        courier_name: "J&T Express Philippines",
        tracking_number: `JNT-${ao.year}-${ao.order_number.slice(-4)}`,
        items: ao.items.map((it, idx) => ({
          order_item_id: `${ao.order_id}_it_${idx}`,
          order_id: ao.order_id,
          organization_id: 2,
          product_id: it.product_id,
          product_name: it.product_name,
          sku: it.sku,
          quantity: it.quantity,
          unit_price: it.unit_price,
          total_price: it.total_price,
          selected_color: "Signature Atelier",
          selected_charm: "None",
          image_url: prodImgMap.get(it.product_id) || "/brand/journal-rose.png",
          is_points_redemption: false,
        })),
        created_at: ao.created_at,
        updated_at: ao.created_at,
      }));

    return [...liveMine, ...archiveMine].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }, [orders, products, currentUser?.email, currentUser?.user_id, currentCustomer]);
  const totalSpent = customerOrders.reduce((sum, o) => sum + o.total_amount, 0) || (currentCustomer?.total_spent ?? 0);
  const livePoints = currentCustomer?.points_balance ?? 0;
  const activeVouchers = vouchers.filter((v) => v.status === "Active");
  const myTickets = tickets.filter(
    (t) => t.customer_email?.toLowerCase() === currentUser?.email?.toLowerCase()
  );
  const myPointsLedger = pointsTransactions.filter(
    (pt) =>
      !currentCustomer ||
      pt.customer_id === currentCustomer.customer_id ||
      pt.customer_id === `cust_${currentUser?.user_id?.replace(/-/g, "")}`
  );

  // Distinct products bought before
  const boughtBeforeMap = new Map<string, { product_id: string; product_name: string; image_url: string; qty: number; lastDate: string }>();
  customerOrders
    .filter((o) => o.status !== "Cancelled" && o.status !== "Refunded")
    .forEach((o) => {
      o.items.forEach((itm) => {
        const prev = boughtBeforeMap.get(itm.product_id);
        boughtBeforeMap.set(itm.product_id, {
          product_id: itm.product_id,
          product_name: itm.product_name,
          image_url: itm.image_url,
          qty: (prev?.qty || 0) + itm.quantity,
          lastDate: prev ? (prev.lastDate > o.created_at ? prev.lastDate : o.created_at) : o.created_at,
        });
      });
    });
  const boughtBeforeItems = Array.from(boughtBeforeMap.values());

  const prodCategoryById = React.useMemo(() => {
    const m = new Map<string, string>();
    products.forEach((p) => m.set(p.product_id, p.product_type));
    return m;
  }, [products]);

  const activeOrders = React.useMemo(
    () =>
      customerOrders.filter(
        (o) =>
          o.status === "Pending" ||
          o.status === "Paid" ||
          o.status === "Packed" ||
          o.status === "Shipped" ||
          o.status === "Out for delivery"
      ),
    [customerOrders]
  );

  const availableOrderYears = React.useMemo(
    () =>
      Array.from(
        new Set(
          customerOrders.map((o) => String(new Date(o.created_at).getFullYear()))
        )
      ).sort((a, b) => Number(b) - Number(a)),
    [customerOrders]
  );

  const availableOrderCategories = React.useMemo(() => {
    const set = new Set<string>();
    customerOrders.forEach((o) =>
      o.items.forEach((it) => {
        const cat = prodCategoryById.get(it.product_id);
        if (cat) set.add(cat);
      })
    );
    return Array.from(set).sort();
  }, [customerOrders, prodCategoryById]);

  const filteredOrderHistory = React.useMemo(() => {
    return customerOrders.filter((o) => {
      const dt = new Date(o.created_at);
      if (orderYearFilter !== "ALL" && String(dt.getFullYear()) !== orderYearFilter) return false;
      if (orderMonthFilter !== "ALL" && String(dt.getMonth() + 1) !== orderMonthFilter) return false;
      if (orderCategoryFilter !== "ALL") {
        const hasCat = o.items.some((it) => prodCategoryById.get(it.product_id) === orderCategoryFilter);
        if (!hasCat) return false;
      }
      return true;
    });
  }, [customerOrders, orderYearFilter, orderMonthFilter, orderCategoryFilter, prodCategoryById]);

  const pagedOrderHistory = filteredOrderHistory.slice(0, orderVisibleCount);

  const formatPhDateTime = (iso: string) =>
    new Date(iso).toLocaleString("en-PH", {
      timeZone: "Asia/Manila",
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  const handlePrintReceipt = (ord: Order) => {
    const isPaid = ord.payment_status === "Verified";
    const win = window.open("", "_blank", "width=760,height=900");
    if (!win) {
      window.print();
      return;
    }
    const rowsHtml = ord.items
      .map(
        (it) =>
          `<tr><td style="padding:8px;border-bottom:1px solid #ddd;">${it.product_name}${it.selected_color ? ` (${it.selected_color})` : ""}</td><td style="padding:8px;border-bottom:1px solid #ddd;text-align:center;">${it.quantity}</td><td style="padding:8px;border-bottom:1px solid #ddd;text-align:right;">₱${Number(it.unit_price).toLocaleString()}</td><td style="padding:8px;border-bottom:1px solid #ddd;text-align:right;">₱${Number(it.total_price).toLocaleString()}</td></tr>`
      )
      .join("");
    win.document.write(`<!doctype html><html><head><title>${isPaid ? "Receipt" : "Order Summary"} ${ord.order_number}</title></head><body style="font-family:Georgia,serif;color:#5E0A0A;max-width:680px;margin:28px auto;padding:24px;border:2px solid #5E0A0A;">
      <div style="display:flex;justify-content:space-between;border-bottom:2px solid #5E0A0A;padding-bottom:12px;">
        <div><h1 style="margin:0;font-size:24px;">Poise on Paper</h1><div style="font-size:12px;">Manila Atelier · She's That Girl Co.</div></div>
        <div style="text-align:right;"><strong style="font-size:13px;color:${isPaid ? "#307E51" : "#B77A1F"};">${isPaid ? "OFFICIAL RECEIPT" : "ORDER SUMMARY (UNPAID)"}</strong><div style="font-size:12px;">${ord.order_number}</div><div style="font-size:11px;">${formatPhDateTime(ord.created_at)} PHT</div></div>
      </div>
      <div style="margin:14px 0;font-size:12px;">
        <div><strong>Recipient:</strong> ${ord.customer_name} (${ord.customer_phone})</div>
        <div><strong>Address:</strong> ${ord.shipping_address.line1}, ${ord.shipping_address.city}, ${ord.shipping_address.province} ${ord.shipping_address.postal_code}</div>
        <div><strong>Payment:</strong> ${ord.payment_method}${ord.payment_reference ? ` · Ref: ${ord.payment_reference}` : ""} — ${isPaid ? "Paid" : ord.payment_method === "Cash on Delivery" ? "Awaiting collection" : "Pending verification"}</div>
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:12px;"><thead><tr style="background:#FFF9C7;"><th style="padding:8px;text-align:left;">Item</th><th style="padding:8px;">Qty</th><th style="padding:8px;text-align:right;">Price</th><th style="padding:8px;text-align:right;">Line Total</th></tr></thead><tbody>${rowsHtml}</tbody></table>
      <div style="margin-top:16px;text-align:right;font-size:13px;line-height:1.8;">
        <div>Subtotal: <strong>₱${Number(ord.subtotal).toLocaleString()}</strong></div>
        ${ord.discount_amount > 0 ? `<div>Discount: <strong>-₱${Number(ord.discount_amount).toLocaleString()}</strong></div>` : ""}
        <div>Shipping: <strong>${ord.shipping_fee === 0 ? "FREE" : `₱${Number(ord.shipping_fee).toLocaleString()}`}</strong></div>
        <div style="font-size:18px;border-top:2px solid #5E0A0A;padding-top:6px;">Total: <strong>₱${Number(ord.total_amount).toLocaleString()}</strong></div>
      </div>
      <script>window.onload=function(){window.print();};</script>
    </body></html>`);
    win.document.close();
  };

  const handleOpenRate = (ord: Order, productId: string, productName: string) => {
    const actorKey = normalizeReviewerKey(currentUser?.email || "");
    const existing = myReviews.find(
      (r) => r.order_id === ord.order_id && r.product_id === productId && r.reviewer_key === actorKey
    );
    setRatingTarget({ order: ord, productId, productName });
    setRatingStars(existing?.rating || 5);
    setRatingComment(existing?.comment || "");
  };

  const handleSubmitRating = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ratingTarget || !currentUser || savingRating) return;
    setSavingRating(true);
    const res = await submitVerifiedReview({
      orderId: ratingTarget.order.order_id,
      orderStatus: ratingTarget.order.status,
      orderCustomerEmail: ratingTarget.order.customer_email,
      currentUserEmail: currentUser.email,
      reviewerName: currentUser.full_name || "Verified Buyer",
      productId: ratingTarget.productId,
      rating: ratingStars,
      comment: ratingComment,
    });
    setSavingRating(false);
    if (!res.ok) {
      addToast({ type: "danger", title: "Review Error", message: res.error || "Could not save review." });
      return;
    }
    const refreshed = await loadProductReviews();
    setMyReviews(refreshed);
    setRatingTarget(null);
    addToast({ type: "success", title: "Rating Saved", message: "Your verified rating is now published." });
  };

  // TAB 1: OVERVIEW (Compact Redesign)
  const activeOrder = activeOrders[0] || customerOrders[0];

  const orderTimelineSteps = ["Placed", "Paid", "Packed", "Shipped", "Out for delivery", "Delivered"];
  const currentStepIdx = activeOrder
    ? Math.max(0, orderTimelineSteps.indexOf(activeOrder.status === "Pending" ? "Placed" : activeOrder.status))
    : 0;

  const handleFileReturnClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnClaimOrder) return;
    const item = returnClaimOrder.items[0];
    await createReturnRequest({
      organization_id: 2,
      order_id: returnClaimOrder.order_id,
      order_number: returnClaimOrder.order_number,
      customer_id: returnClaimOrder.customer_id,
      customer_name: returnClaimOrder.customer_name,
      customer_email: returnClaimOrder.customer_email,
      product_id: item?.product_id || products[0]?.product_id || "prod_pop-rd-001",
      product_name: item?.product_name || "Croc Journal",
      quantity: 1,
      reason: returnReason,
      preferred_resolution: returnResolution,
      customer_notes: returnNotes,
      photo_url: item?.image_url || "/brand/journal-rose.png",
    });
    setReturnClaimOrder(null);
    setReturnNotes("");
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    await createSupportTicket(
      {
        organization_id: 2,
        customer_name: currentUser?.full_name || "Valued Customer",
        customer_email: currentUser?.email || "customer@example.com",
        subject: ticketSubject,
        category: "Orders & Delivery",
        status: "Open",
        priority: "Medium",
        sla_deadline: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
      },
      ticketMessage
    );
    setTicketSubject("");
    setTicketMessage("");
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validatePsgcChain({
      region: addrRegion,
      province: addrProvince,
      city: addrCity,
      barangay: addrBarangay || undefined,
    });
    if (!check.valid) {
      addToast({ type: "danger", title: "Invalid Address", message: check.error || "Check PSGC selection." });
      return;
    }
    const regObj = PSGC_REGIONS.find((r) => r.name === addrRegion);
    await addCustomerAddress({
      label: addrLabel || "Home",
      recipient_name: currentUser?.full_name || profileName || "Atelier Writer",
      phone: profilePhone || "+63 917 000 0000",
      line1: addrBarangay ? `${addrLine1}, Brgy. ${addrBarangay}` : addrLine1,
      city: addrCity,
      province: regObj?.hasProvinces ? addrProvince : "NCR (No Provincial Parent)",
      postal_code: addrPostal,
      delivery_notes: "",
      is_default: customerAddresses.length === 0,
    });
    setAddrLine1("");
    setAddrBarangay("");
    addToast({ type: "success", title: "Address Saved", message: `Validated against PSGC ${PSGC_VERSION}.` });
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 15) {
      addToast({ type: "danger", title: "Weak Password", message: "Minimum 15 characters required." });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      addToast({ type: "danger", title: "Mismatch", message: "Passwords do not match." });
      return;
    }
    setUpdatingPass(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setUpdatingPass(false);
    if (error) {
      addToast({ type: "danger", title: "Update Failed", message: error.message });
      return;
    }
    setNewPassword("");
    setConfirmNewPassword("");
    addToast({ type: "success", title: "Password Updated", message: "Your account password has been changed." });
  };

  const handleExportPersonalData = () => {
    const payload = {
      exported_at: new Date().toISOString(),
      profile: currentUser,
      customer: currentCustomer,
      addresses: customerAddresses,
      orders: customerOrders,
      wishlist_product_ids: wishlist,
      points_ledger: myPointsLedger,
      support_tickets: myTickets,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `poise-on-paper-data-${currentUser?.email || "account"}.json`;
    a.click();
    URL.revokeObjectURL(url);
    addToast({ type: "info", title: "Archive Downloaded", message: "Personal data JSON exported." });
  };

  const greetingName = (currentUser?.full_name || "").trim();
  const greetingHeading = greetingName ? `Hello, ${greetingName.split(" ")[0]}` : "Welcome";
  const paymentAttentionOrder = customerOrders.find(
    (o) =>
      o.payment_status === "Failed" ||
      (o.payment_method !== "Cash on Delivery" && o.payment_status === "Awaiting Verification")
  );
  const navItems: { id: typeof activeTab; label: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "orders", label: "My Orders" },
    { id: "favorites", label: "Saved Items" },
    { id: "points", label: "Rewards" },
    { id: "addresses", label: "Addresses" },
    { id: "profile", label: "Profile" },
    { id: "help", label: "Support" },
  ];

  return (
    <div className="pop-acct-shell min-h-screen py-7 sm:py-10 px-4 sm:px-6 lg:px-10">
      {/* Persistent single decorative video layer — never unmounts across tabs */}
      <div className="pop-acct-video-clip" aria-hidden="true">
        <div className="pop-acct-video-layer">
          <video
            className="pop-acct-video"
            src="/videos/account-bg.mp4"
            poster="/videos/account-bg-poster.jpg"
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            tabIndex={-1}
            disablePictureInPicture
          />
        </div>
        <div className="pop-acct-scrim" />
      </div>

      <div className="relative z-10 max-w-4xl space-y-6">
        {/* Compact Editorial Greeting + Sign Out */}
        <header className="pop-acct-greeting space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#375AA4]">
                <span>{currentCustomer?.tier || "Bronze Petal"}</span>
                <span aria-hidden="true">·</span>
                <span>{livePoints} pts</span>
              </div>
              <h1 className="font-heading-2 text-3xl sm:text-4xl font-bold text-[#5E0A0A] leading-tight">
                {greetingHeading}
              </h1>
              {currentUser?.email && (
                <p className="text-xs text-[#5E0A0A]/70 truncate">{currentUser.email}</p>
              )}
            </div>
            <button
              type="button"
              onClick={async () => {
                await logout();
                window.location.href = "/";
              }}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5E0A0A]/80 hover:text-[#375AA4] cursor-pointer py-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign out</span>
            </button>
          </div>

          {/* Narrow Phone Section Selector (320px / 390px) */}
          <div className="sm:hidden">
            <label htmlFor="acct-section-select" className="sr-only">
              Account section
            </label>
            <select
              id="acct-section-select"
              value={activeTab}
              onChange={(e) => setActiveTab(e.target.value as any)}
              className="w-full h-10 px-3 rounded-lg pop-acct-input text-sm font-bold"
            >
              {navItems.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          {/* Slim Horizontal Nav with Moving Underline (Tablet/Desktop) */}
          <nav
            role="tablist"
            aria-label="Account sections"
            className="hidden sm:flex items-center gap-6 border-b pop-acct-divider overflow-x-auto no-scrollbar"
          >
            {navItems.map((tab) => (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className="pop-acct-nav-btn"
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </header>

        {/* Active Section Container (re-enters only when activeTab changes, never on live data refresh) */}
        <div key={activeTab} className="pop-acct-section space-y-5">
        {/* TAB 1: OVERVIEW */}
        {activeTab === "overview" && (
          <div className="space-y-6 max-w-2xl">
            {/* Priority: Payment Attention Notice when rejected or awaiting verification */}
            {paymentAttentionOrder && (
              <div
                className={`py-4 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  paymentAttentionOrder.payment_status === "Failed"
                    ? "border-[#B32318]/45"
                    : "pop-acct-divider"
                }`}
              >
                <div className="min-w-0">
                  <div
                    className={`text-[11px] font-bold uppercase tracking-wider ${
                      paymentAttentionOrder.payment_status === "Failed"
                        ? "text-[#B32318]"
                        : "text-[#375AA4]"
                    }`}
                  >
                    {paymentAttentionOrder.payment_status === "Failed"
                      ? "Payment needs attention"
                      : "Payment awaiting verification"}
                  </div>
                  <div className="text-sm font-bold text-[#5E0A0A] truncate">
                    {paymentAttentionOrder.order_number} · {paymentAttentionOrder.payment_method} · ₱{paymentAttentionOrder.total_amount.toLocaleString()}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("orders");
                    setDetailOrder(paymentAttentionOrder);
                  }}
                  className="pop-acct-link text-xs whitespace-nowrap shrink-0"
                >
                  <span>View payment details</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {activeOrder ? (
              <div className="pb-6 border-b pop-acct-divider space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <img
                      src={activeOrder.items?.[0]?.image_url || "/brand/journal-cream.png"}
                      alt={activeOrder.items?.[0]?.product_name || "Order item"}
                      className="w-14 h-16 object-contain bg-[#FEF5EE]/75 border border-[#5E0A0A]/20 rounded-lg p-1 shrink-0"
                    />
                    <div className="min-w-0 space-y-1">
                      <span className="text-[10.5px] font-bold text-[#375AA4] uppercase tracking-wider block">
                        Latest Order
                      </span>
                      <h2 className="font-yuji text-2xl font-bold text-[#5E0A0A] truncate">
                        {activeOrder.order_number}
                      </h2>
                      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                        <span className="text-[#5E0A0A]">{activeOrder.status}</span>
                        <span aria-hidden="true" className="text-[#5E0A0A]/35">·</span>
                        <span className="text-[#375AA4]">
                          {activeOrder.payment_method === "Cash on Delivery"
                            ? activeOrder.payment_status === "Verified"
                              ? "Paid"
                              : "Awaiting collection"
                            : activeOrder.payment_status === "Verified"
                            ? "Paid"
                            : activeOrder.payment_status === "Failed"
                            ? "Rejected"
                            : "Pending verification"}
                        </span>
                      </div>
                      {activeOrder.tracking_number && (
                        <div className="text-[11px] font-mono text-[#5E0A0A]/75 pt-0.5">
                          Tracking: {activeOrder.tracking_number}
                        </div>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab("orders");
                      setDetailOrder(activeOrder);
                    }}
                    className="pop-acct-link text-xs whitespace-nowrap shrink-0 self-start sm:self-center"
                  >
                    <span>View order</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center text-[10.5px] font-semibold pt-2">
                  {orderTimelineSteps.map((stepName, idx) => {
                    const isCompleted = idx <= currentStepIdx;
                    return (
                      <div key={stepName} className="space-y-1">
                        <div
                          className={`h-1 rounded-full ${
                            isCompleted ? "bg-[#375AA4]" : "bg-[#5E0A0A]/18"
                          }`}
                        />
                        <span className={isCompleted ? "text-[#375AA4]" : "text-[#5E0A0A]/55"}>
                          {stepName}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="py-5 pb-7 border-b pop-acct-divider space-y-2.5">
                <h2 className="font-yuji text-3xl sm:text-4xl font-bold text-[#5E0A0A] leading-tight">
                  A fresh page awaits
                </h2>
                <p className="text-sm text-[#5E0A0A]/85 max-w-md leading-relaxed">
                  Your orders and receipts will appear here after your first purchase.
                </p>
                <div className="pt-2">
                  <a
                    href="/shop"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#5E0A0A] text-[#FEF5EE] text-xs font-bold hover:opacity-90 transition-opacity"
                  >
                    <span>Explore journals</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            )}

            {/* Open, Unboxed Shortcut Links with Fine Dividers */}
            <div className="divide-y pop-acct-divider border-b pop-acct-divider">
              {[
                { label: "My Orders", tab: "orders", meta: `${customerOrders.length} total` },
                { label: "Saved Items", tab: "favorites", meta: `${wishlist.length} saved` },
                { label: "Rewards", tab: "points", meta: `${livePoints} / ${pointsSettings.balance_cap} pts` },
                { label: "Help & Returns", tab: "help", meta: "Support" },
              ].map((s) => (
                <button
                  key={s.tab}
                  type="button"
                  onClick={() => setActiveTab(s.tab as any)}
                  className="w-full py-3.5 flex items-center justify-between gap-4 text-left hover:bg-[#FEF5EE]/35 transition-colors cursor-pointer group"
                >
                  <span className="text-sm font-bold text-[#5E0A0A] group-hover:text-[#375AA4] transition-colors">
                    {s.label}
                  </span>
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#375AA4]">
                    <span>{s.meta}</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: COMPLETE ORDER HISTORY & ACTIVE ORDERS */}
        {activeTab === "orders" && (
          <div className="pop-acct-open-panel space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b pop-acct-divider pb-3">
              <div>
                <h3 className="font-yuji text-2xl font-bold text-[#5E0A0A]">
                  My Orders ({filteredOrderHistory.length})
                </h3>
                <p className="text-xs text-[#5E0A0A]/75">
                  {activeOrders.length} active · All purchase timestamps shown in Philippine Time (PHT).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <select
                  value={orderYearFilter}
                  onChange={(e) => {
                    setOrderYearFilter(e.target.value);
                    setOrderVisibleCount(8);
                  }}
                  aria-label="Filter orders by year"
                  className="bg-[#FFF9C7] border border-[#5E0A0A] rounded-xl px-2.5 py-1.5 font-bold"
                >
                  <option value="ALL">All Years</option>
                  {availableOrderYears.map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
                <select
                  value={orderMonthFilter}
                  onChange={(e) => {
                    setOrderMonthFilter(e.target.value);
                    setOrderVisibleCount(8);
                  }}
                  aria-label="Filter orders by month"
                  className="bg-[#FFF9C7] border border-[#5E0A0A] rounded-xl px-2.5 py-1.5 font-bold"
                >
                  <option value="ALL">All Months</option>
                  {["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].map((m, i) => (
                    <option key={m} value={String(i + 1)}>{m}</option>
                  ))}
                </select>
                <select
                  value={orderCategoryFilter}
                  onChange={(e) => {
                    setOrderCategoryFilter(e.target.value);
                    setOrderVisibleCount(8);
                  }}
                  aria-label="Filter orders by category"
                  className="bg-[#FFF9C7] border border-[#5E0A0A] rounded-xl px-2.5 py-1.5 font-bold"
                >
                  <option value="ALL">All Categories</option>
                  {availableOrderCategories.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                {(orderYearFilter !== "ALL" || orderMonthFilter !== "ALL" || orderCategoryFilter !== "ALL") && (
                  <button
                    type="button"
                    onClick={() => {
                      setOrderYearFilter("ALL");
                      setOrderMonthFilter("ALL");
                      setOrderCategoryFilter("ALL");
                      setOrderVisibleCount(8);
                    }}
                    className="px-2.5 py-1.5 rounded-xl border border-[#5E0A0A] bg-[#FEF5EE] font-bold cursor-pointer hover:bg-[#C0E6FF]"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            </div>

            {filteredOrderHistory.length === 0 ? (
              <p className="text-xs text-[#5E0A0A]/75 py-6 text-center">
                No orders match these filters.
              </p>
            ) : (
              <div className="divide-y pop-acct-divider border-b pop-acct-divider">
                {pagedOrderHistory.map((ord) => (
                  <div
                    key={ord.order_id}
                    className="py-4 space-y-2.5 hover:bg-[#FEF5EE]/30 transition-colors"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-[#5E0A0A]/20 pb-2 text-xs gap-2">
                      <div>
                        <strong className="text-sm font-mono">{ord.order_number}</strong>
                        <span className="mx-2">•</span>
                        <span>{formatPhDateTime(ord.created_at)} PHT</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="bg-[#C0E6FF] text-[#5E0A0A] px-2.5 py-0.5 rounded-full font-bold border border-[#5E0A0A]">
                          {ord.status}
                        </span>
                        <span className="font-bold text-sm">₱{ord.total_amount.toLocaleString()}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-[#5E0A0A]">{ord.payment_method}</span>
                        {ord.payment_reference && (
                          <span className="font-mono text-[#5E0A0A]/75">Ref: {ord.payment_reference}</span>
                        )}
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold border border-[#5E0A0A] ${
                          ord.payment_status === "Verified"
                            ? "bg-[#EAF3EC] text-[#307E51]"
                            : ord.payment_status === "Failed"
                            ? "bg-[#FBEDEB] text-[#B32318]"
                            : "bg-[#FFF9C7] text-[#5E0A0A]"
                        }`}
                      >
                        {ord.payment_method === "Cash on Delivery"
                          ? ord.payment_status === "Verified"
                            ? "Paid"
                            : "Awaiting collection"
                          : ord.payment_status === "Verified"
                          ? "Paid"
                          : ord.payment_status === "Failed"
                          ? "Rejected"
                          : "Pending verification"}
                      </span>
                    </div>

                    <div className="space-y-1">
                      {ord.items.map((item) => (
                        <div key={item.order_item_id} className="flex items-center justify-between text-xs gap-2">
                          <span className="truncate">
                            {item.quantity}× {item.product_name} {item.selected_color ? `(${item.selected_color})` : ""}
                          </span>
                          <span className="font-mono shrink-0">₱{item.total_price.toLocaleString()}</span>
                        </div>
                      ))}
                    </div>

                    {/* P0: Payment Rejected Banner + Resubmit Reference */}
                    {ord.payment_status === "Failed" && (
                      <div className="bg-[#FBEDEB] border-2 border-[#B32318] rounded-xl p-3 text-xs space-y-2">
                        <div className="font-bold text-[#B32318]">
                          Payment Rejected — please verify your transfer reference and resubmit.
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <input
                            type="text"
                            placeholder="New transaction reference #"
                            value={resubmitDrafts[ord.order_id] || ""}
                            onChange={(e) =>
                              setResubmitDrafts((prev) => ({ ...prev, [ord.order_id]: e.target.value }))
                            }
                            className="flex-1 min-w-[160px] bg-white border border-[#B32318] rounded-lg px-2.5 py-1.5 font-mono text-xs"
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              const ok = await resubmitPaymentReference(
                                ord.order_id,
                                resubmitDrafts[ord.order_id] || ""
                              );
                              if (ok) {
                                setResubmitDrafts((prev) => ({ ...prev, [ord.order_id]: "" }));
                              }
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#B32318] text-white font-bold cursor-pointer"
                          >
                            Resubmit Reference
                          </button>
                        </div>
                      </div>
                    )}

                    {/* P1: Live Return / Damage Claim Status (internal staff notes kept strictly private) */}
                    {returns
                      .filter(
                        (r) =>
                          r.order_id === ord.order_id ||
                          (r.order_number && r.order_number === ord.order_number)
                      )
                      .map((claim) => (
                        <div
                          key={claim.return_id}
                          className="bg-[#FEF5EE] border border-[#375AA4]/40 rounded-xl px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2"
                        >
                          <div>
                            <strong className="text-[#375AA4]">Claim status:</strong>{" "}
                            <span>{claim.product_name} ({claim.reason})</span>
                          </div>
                          <span className="px-2 py-0.5 rounded-full bg-[#C0E6FF]/80 text-[#5E0A0A] font-bold text-[10.5px]">
                            {claim.status}
                          </span>
                        </div>
                      ))}

                    <div className="pt-2 border-t border-[#5E0A0A]/20 flex flex-wrap gap-2 justify-end">
                      <button
                        type="button"
                        onClick={() => setDetailOrder(ord)}
                        className="px-3 py-1.5 rounded-xl bg-[#FEF5EE] border border-[#5E0A0A] text-xs font-bold cursor-pointer hover:bg-[#C0E6FF]"
                      >
                        Order Details
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePrintReceipt(ord)}
                        className="px-3 py-1.5 rounded-xl bg-[#FEF5EE] border border-[#5E0A0A] text-xs font-bold inline-flex items-center gap-1 cursor-pointer hover:bg-[#C0E6FF]"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>{ord.payment_status === "Verified" ? "Print receipt" : "Order summary"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setReturnClaimOrder(ord)}
                        className="px-3 py-1.5 rounded-xl bg-[#FEF5EE] border border-[#5E0A0A] text-xs font-bold inline-flex items-center gap-1 cursor-pointer hover:bg-[#C0E6FF]"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Return / Damage</span>
                      </button>
                    </div>
                  </div>
                ))}

                {orderVisibleCount < filteredOrderHistory.length && (
                  <div className="text-center pt-2">
                    <button
                      type="button"
                      onClick={() => setOrderVisibleCount((c) => c + 8)}
                      className="btn-stamp btn-stamp-secondary text-xs py-2 px-6 cursor-pointer"
                    >
                      Load more ({filteredOrderHistory.length - orderVisibleCount} remaining)
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Order Details Modal + Verified-Purchase Ratings */}
            {detailOrder && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#5E0A0A]/30 backdrop-blur-[2px]">
                <div className="bg-[#FEF5EE] border-3 border-[#5E0A0A] rounded-3xl p-6 max-w-xl w-full max-h-[88vh] overflow-y-auto shadow-[8px_8px_0_#5E0A0A] space-y-4">
                  <div className="flex items-start justify-between border-b-2 border-[#5E0A0A] pb-3">
                    <div>
                      <span className="text-[10.5px] font-bold uppercase text-[#375AA4]">Order Details</span>
                      <h4 className="font-yuji text-2xl font-bold text-[#5E0A0A]">{detailOrder.order_number}</h4>
                      <p className="text-xs text-[#5E0A0A]/75">{formatPhDateTime(detailOrder.created_at)} PHT · {detailOrder.status}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDetailOrder(null)}
                      aria-label="Close order details"
                      className="p-1.5 rounded-full hover:bg-[#FFF9C7] cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="bg-[#FFF9C7] border border-[#5E0A0A] rounded-2xl p-3.5 text-xs space-y-1">
                    <div><strong>Saved Address Snapshot:</strong> {detailOrder.shipping_address.line1}, {detailOrder.shipping_address.city}, {detailOrder.shipping_address.province} {detailOrder.shipping_address.postal_code}</div>
                    <div><strong>Courier / Tracking:</strong> {detailOrder.courier_name || "J&T Express Philippines"} · {detailOrder.tracking_number || "Pending barcode"}</div>
                    <div><strong>Payment:</strong> {detailOrder.payment_method}{detailOrder.payment_reference ? ` · Ref: ${detailOrder.payment_reference}` : ""}</div>
                  </div>

                  <div className="space-y-2">
                    {detailOrder.items.map((it) => {
                      const actorKey = normalizeReviewerKey(currentUser?.email || "");
                      const existingRev = myReviews.find(
                        (r) =>
                          r.order_id === detailOrder.order_id &&
                          r.product_id === it.product_id &&
                          r.reviewer_key === actorKey
                      );
                      return (
                        <div key={it.order_item_id} className="bg-white border border-[#5E0A0A]/30 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div>
                            <div className="font-bold text-[#5E0A0A]">{it.quantity}× {it.product_name}</div>
                            <div className="text-[#5E0A0A]/70">{it.selected_color || "Standard"} · ₱{Number(it.unit_price).toLocaleString()} each</div>
                          </div>
                          <div className="flex items-center gap-2">
                            <strong className="font-mono">₱{Number(it.total_price).toLocaleString()}</strong>
                            {detailOrder.status === "Delivered" && (
                              <button
                                type="button"
                                onClick={() => handleOpenRate(detailOrder, it.product_id, it.product_name)}
                                className="px-2.5 py-1 rounded-full bg-[#FFF9C7] border border-[#5E0A0A] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer hover:bg-[#C0E6FF]"
                              >
                                <Star className="w-3 h-3 fill-[#5E0A0A]" />
                                <span>{existingRev ? `Edit rating (${existingRev.rating}★)` : "Rate this product"}</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="text-right text-xs space-y-1 border-t border-[#5E0A0A]/20 pt-3">
                    <div>Subtotal: <strong>₱{Number(detailOrder.subtotal).toLocaleString()}</strong></div>
                    {detailOrder.discount_amount > 0 && <div>Discount: <strong>-₱{Number(detailOrder.discount_amount).toLocaleString()}</strong></div>}
                    <div>Shipping: <strong>{detailOrder.shipping_fee === 0 ? "FREE" : `₱${Number(detailOrder.shipping_fee).toLocaleString()}`}</strong></div>
                    <div className="text-base font-bold">Total: ₱{Number(detailOrder.total_amount).toLocaleString()}</div>
                  </div>

                  <div className="flex flex-wrap justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => handlePrintReceipt(detailOrder)}
                      className="btn-stamp btn-stamp-royal text-xs py-2 px-4 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download PDF / Print receipt</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Verified-Purchase Star Rating Modal */}
            {ratingTarget && (
              <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#5E0A0A]/40">
                <form
                  onSubmit={handleSubmitRating}
                  className="bg-[#FEF5EE] border-3 border-[#5E0A0A] rounded-3xl p-6 max-w-md w-full shadow-[8px_8px_0_#5E0A0A] space-y-4"
                >
                  <h4 className="font-yuji text-xl font-bold text-[#5E0A0A]">
                    Rate {ratingTarget.productName}
                  </h4>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setRatingStars(n)}
                        aria-label={`${n} star`}
                        className="p-1 cursor-pointer"
                      >
                        <Star
                          className={`w-7 h-7 ${
                            n <= ratingStars ? "fill-[#5E0A0A] text-[#5E0A0A]" : "text-[#5E0A0A]/25"
                          }`}
                        />
                      </button>
                    ))}
                    <span className="text-xs font-bold ml-1">{ratingStars} / 5</span>
                  </div>
                  <textarea
                    rows={3}
                    value={ratingComment}
                    onChange={(e) => setRatingComment(e.target.value)}
                    placeholder="Optional comment about paper quality, finish, or packaging..."
                    className="w-full bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-xl p-3 text-xs"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setRatingTarget(null)}
                      className="btn-stamp btn-stamp-secondary text-xs py-2 px-4 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingRating}
                      className="btn-stamp btn-stamp-royal text-xs py-2 px-4 cursor-pointer"
                    >
                      {savingRating ? "Saving..." : "Publish Rating"}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: BOUGHT BEFORE */}
        {activeTab === "bought" && (
          <div className="pop-acct-open-panel space-y-6">
            <h3 className="font-yuji text-2xl font-bold text-[#5E0A0A] border-b pop-acct-divider pb-3">
              Items You Bought Before ({boughtBeforeItems.length})
            </h3>
            {boughtBeforeItems.length === 0 ? (
              <p className="text-xs text-[#5E0A0A]/75 py-8 text-center">Complete an order to see your reorder archive.</p>
            ) : (
              <div className="divide-y pop-acct-divider border-b pop-acct-divider">
                {boughtBeforeItems.map((b) => {
                  const prod = products.find((p) => p.product_id === b.product_id);
                  return (
                    <div
                      key={b.product_id}
                      className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={b.image_url || prod?.image_primary || "/brand/journal-cream.png"}
                          alt={b.product_name}
                          className="w-16 h-16 object-contain bg-[#FEF5EE] border border-[#5E0A0A] rounded-xl p-1"
                        />
                        <div className="min-w-0">
                          <h4 className="font-yuji font-bold text-base truncate">{b.product_name}</h4>
                          <p className="text-xs text-[#5E0A0A]/70">
                            Ordered {b.qty}× · Last {new Date(b.lastDate).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      {prod && (
                        <button
                          onClick={() => addToCart(prod)}
                          className="btn-stamp btn-stamp-royal text-xs py-1.5 px-3 flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>Buy Again (₱{prod.price.toLocaleString()})</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: FAVORITES & WISHLIST */}
        {activeTab === "favorites" && (
          <div className="pop-acct-open-panel space-y-6">
            <div className="flex flex-wrap justify-between items-center gap-3 border-b pop-acct-divider pb-3">
              <div>
                <h3 className="font-yuji text-2xl font-bold text-[#5E0A0A]">
                  Stamped Favorites ({wishlist.length}/10)
                </h3>
                <p className="text-xs text-[#5E0A0A]/70">
                  Synced live with Supabase wishlist_items (10 items max).
                </p>
              </div>
              {wishlist.length > 0 && (
                <button
                  onClick={() => {
                    products.filter((p) => wishlist.includes(p.product_id)).forEach((p) => addToCart(p));
                    addToast({ type: "success", title: "All Moved to Bag", message: `${wishlist.length} items added to your cart.` });
                  }}
                  className="btn-stamp btn-stamp-royal text-xs py-2 px-3.5 cursor-pointer"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>Move All to Bag</span>
                </button>
              )}
            </div>

            {wishlist.length === 0 ? (
              <div className="py-10 space-y-2 border-b pop-acct-divider">
                <h4 className="font-yuji text-2xl font-bold text-[#5E0A0A]">Your wishlist is unwritten</h4>
                <p className="text-xs sm:text-sm text-[#5E0A0A]/80 max-w-sm">
                  Click the heart icon on any journal in our catalog to save up to 10 dream bindings.
                </p>
              </div>
            ) : (
              <div className="divide-y pop-acct-divider border-b pop-acct-divider">
                {products
                  .filter((p) => wishlist.includes(p.product_id))
                  .map((p) => (
                    <div
                      key={p.product_id}
                      className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <img src={p.image_primary} alt={p.name} className="w-16 h-16 object-contain bg-[#FEF5EE]/75 rounded-lg p-1 shrink-0" />
                        <div className="min-w-0">
                          <span className="text-[11px] font-bold text-[#375AA4] uppercase block">
                            {p.product_type}
                          </span>
                          <h4 className="font-yuji font-bold text-lg truncate">{p.name}</h4>
                          <span className="text-xs text-[#5E0A0A]/75 block mt-0.5">
                            {p.units_on_hand >= 12 ? "In Stock" : `Only ${p.units_on_hand} left`}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-bold text-base font-mono">₱{p.price.toLocaleString()}</span>
                        <button
                          onClick={() => addToCart(p, 1)}
                          className="btn-stamp btn-stamp-royal text-xs py-1.5 px-3 flex items-center gap-1 cursor-pointer"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>Move to Bag</span>
                        </button>
                        <button
                          onClick={() => toggleWishlist(p.product_id)}
                          className="p-1.5 rounded-full hover:bg-[#5E0A0A]/10 text-[#5E0A0A] cursor-pointer"
                          title="Remove from favorites"
                          aria-label={`Remove ${p.name} from favorites`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 5: EDIT PROFILE */}
        {activeTab === "profile" && (
          <div className="pop-acct-open-panel space-y-6">
            <div className="border-b pop-acct-divider pb-3">
              <h3 className="font-yuji text-2xl font-bold text-[#5E0A0A]">
                Edit Customer Profile & Delivery Defaults
              </h3>
              <p className="text-xs text-[#5E0A0A]/70">
                Saved directly to Supabase `profiles` and `customers` tables.
              </p>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const custId =
                  currentCustomer?.customer_id ||
                  `cust_${currentUser?.user_id?.replace(/-/g, "") || "1"}`;
                await updateCustomerProfile(custId, {
                  full_name: profileName,
                  phone: profilePhone,
                  email: profileEmail,
                  city: profileCity,
                  province: profileProvince,
                  street_address: profileStreet,
                  bio: profileBio,
                  birthday: profileBirthday,
                });
              }}
              className="space-y-4 max-w-2xl text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="font-bold uppercase block mb-1">Full Legal / Preferred Name</label>
                  <input
                    type="text"
                    required
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    className="w-full bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-xl p-2.5 text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold uppercase block mb-1">Mobile Contact (+63)</label>
                  <input
                    type="tel"
                    required
                    value={profilePhone}
                    onChange={(e) => setProfilePhone(e.target.value)}
                    className="w-full bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-xl p-2.5 text-sm font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="font-bold uppercase block mb-1">Email Address</label>
                  <input
                    type="email"
                    disabled
                    value={profileEmail}
                    className="w-full bg-[#FFF9C7]/60 border-2 border-[#5E0A0A] rounded-xl p-2.5 text-sm font-bold opacity-80"
                  />
                </div>
                <div>
                  <label className="font-bold uppercase block mb-1">Birthday (For Birthday Petal Points)</label>
                  <input
                    type="date"
                    value={profileBirthday}
                    onChange={(e) => setProfileBirthday(e.target.value)}
                    className="w-full bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-xl p-2.5 text-sm font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold uppercase block mb-1">Default Street Address & Unit</label>
                <input
                  type="text"
                  required
                  value={profileStreet}
                  onChange={(e) => setProfileStreet(e.target.value)}
                  className="w-full bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-xl p-2.5 text-sm font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="font-bold uppercase block mb-1">City</label>
                  <input
                    type="text"
                    required
                    value={profileCity}
                    onChange={(e) => setProfileCity(e.target.value)}
                    className="w-full bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-xl p-2.5 text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold uppercase block mb-1">Province / Region</label>
                  <input
                    type="text"
                    required
                    value={profileProvince}
                    onChange={(e) => setProfileProvince(e.target.value)}
                    className="w-full bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-xl p-2.5 text-sm font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold uppercase block mb-1">Journaling Intentions / Bio</label>
                <textarea
                  rows={2}
                  value={profileBio}
                  onChange={(e) => setProfileBio(e.target.value)}
                  className="w-full bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-xl p-2.5 text-sm"
                />
              </div>

              <div className="pt-2">
                <button type="submit" className="btn-stamp btn-stamp-royal py-3 px-8 text-sm cursor-pointer">
                  Save Profile Changes
                </button>
              </div>
            </form>
          </div>
        )}

        {/* TAB 6: VOUCHERS WALLET */}
        {activeTab === "vouchers" && (
          <div className="pop-acct-open-panel space-y-6">
            <h3 className="font-yuji text-2xl font-bold text-[#5E0A0A] border-b pop-acct-divider pb-3">
              Vouchers Wallet ({activeVouchers.length} Active)
            </h3>
            <div className="divide-y pop-acct-divider border-b pop-acct-divider">
              {activeVouchers.map((v) => (
                <div
                  key={v.voucher_id}
                  className="py-4 space-y-1.5 relative"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-lg font-bold text-[#375AA4]">{v.code}</span>
                    <span className="text-xs bg-[#FEF5EE] px-2 py-0.5 rounded font-bold border border-[#5E0A0A]">
                      {v.status}
                    </span>
                  </div>
                  <p className="text-sm">
                    {v.type === "free_shipping"
                      ? "FREE SHIPPING (Waives ₱120 fee)"
                      : v.type === "percentage"
                      ? `${v.discount_value}% OFF`
                      : `₱${v.discount_value} OFF`}{" "}
                    • Min Spend ₱{v.min_spend}
                  </p>
                  <div className="text-xs text-[#5E0A0A]/70 pt-2 border-t border-[#5E0A0A]/20">
                    Expires: {new Date(v.end_date).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 7: POINTS LEDGER */}
        {activeTab === "points" && (
          <div className="pop-acct-open-panel space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b pop-acct-divider pb-3">
              <div>
                <h3 className="font-yuji text-2xl font-bold text-[#5E0A0A]">
                  Petal Points Ledger
                </h3>
                <p className="text-xs text-[#5E0A0A]/80">
                  Earn {pointsSettings.earn_points} pts per ₱{pointsSettings.earn_rate_php} spent • Cap {pointsSettings.balance_cap} pts
                </p>
              </div>
              <span className="font-mono text-sm font-bold text-[#375AA4]">
                {livePoints} / {pointsSettings.balance_cap} points
              </span>
            </div>

            {myPointsLedger.length === 0 ? (
              <p className="text-xs text-[#5E0A0A]/75 py-8 text-center">No points transactions recorded yet.</p>
            ) : (
              <div className="divide-y pop-acct-divider border-b pop-acct-divider">
                {myPointsLedger.map((tx) => (
                  <div
                    key={tx.transaction_id}
                    className="py-3.5 flex items-center justify-between gap-4 text-xs"
                  >
                    <div>
                      <span className="uppercase font-mono font-bold text-[#375AA4] mr-2">{tx.type}</span>
                      <strong className="text-sm">{tx.note}</strong>
                      <div className="text-[#5E0A0A]/60 mt-0.5">{new Date(tx.created_at).toLocaleString()}</div>
                    </div>
                    <div className="text-right font-mono">
                      <strong className="text-base block">
                        {tx.points > 0 ? `+${tx.points}` : tx.points} pts
                      </strong>
                      <span className="text-[#5E0A0A]/70">Bal: {tx.balance_after}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 8: ADDRESSES & PAYMENT */}
        {activeTab === "addresses" && (
          <div className="pop-acct-open-panel space-y-6">
            <h3 className="font-yuji text-2xl font-bold text-[#5E0A0A] border-b pop-acct-divider pb-3">
              Saved Philippine Delivery Addresses ({customerAddresses.length})
            </h3>

            <div className="divide-y pop-acct-divider border-b pop-acct-divider">
              {customerAddresses.map((addr) => (
                <div
                  key={addr.address_id}
                  className="py-4 space-y-1.5 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold uppercase text-sm text-[#375AA4]">{addr.label}</span>
                    {addr.is_default ? (
                      <span className="bg-[#375AA4] text-[#FFF9C7] px-2 py-0.5 rounded-full font-bold text-[10px]">
                        Default
                      </span>
                    ) : (
                      <button
                        onClick={() => setDefaultCustomerAddress(addr.address_id)}
                        className="text-[#375AA4] underline font-bold cursor-pointer"
                      >
                        Set Default
                      </button>
                    )}
                  </div>
                  <div className="font-bold">{addr.recipient_name} • {addr.phone}</div>
                  <div>{addr.line1}, {addr.city}, {addr.province} {addr.postal_code}</div>
                  <div className="pt-1 text-right">
                    <button
                      onClick={() => deleteCustomerAddress(addr.address_id)}
                      className="text-red-700 font-bold hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddAddress} className="pt-2 space-y-3 max-w-xl text-xs">
              <strong className="text-sm font-yuji flex items-center gap-1.5">
                <Plus className="w-4 h-4" /> Add New Delivery Address
              </strong>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Label (Home / Office)"
                  value={addrLabel}
                  onChange={(e) => setAddrLabel(e.target.value)}
                  className="bg-[#FEF5EE] border-2 border-[#5E0A0A] rounded-xl p-2 font-bold"
                />
                <input
                  type="text"
                  required
                  placeholder="Postal Code"
                  value={addrPostal}
                  onChange={(e) => setAddrPostal(e.target.value)}
                  className="bg-[#FEF5EE] border-2 border-[#5E0A0A] rounded-xl p-2 font-bold"
                />
              </div>
              <input
                type="text"
                required
                placeholder="Street, Unit, Building"
                value={addrLine1}
                onChange={(e) => setAddrLine1(e.target.value)}
                className="w-full bg-[#FEF5EE] border-2 border-[#5E0A0A] rounded-xl p-2 font-bold"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  value={addrRegion}
                  onChange={(e) => {
                    setAddrRegion(e.target.value);
                    setAddrProvince("");
                    setAddrCity("");
                    setAddrBarangay("");
                  }}
                  aria-label="Region"
                  className="bg-[#FEF5EE] border-2 border-[#5E0A0A] rounded-xl p-2 font-bold"
                >
                  {PSGC_REGIONS.map((reg) => (
                    <option key={reg.code} value={reg.name}>
                      {reg.name}
                    </option>
                  ))}
                </select>
                {PSGC_REGIONS.find((r) => r.name === addrRegion)?.hasProvinces ? (
                  <select
                    required
                    value={addrProvince}
                    onChange={(e) => {
                      setAddrProvince(e.target.value);
                      setAddrCity("");
                      setAddrBarangay("");
                    }}
                    aria-label="Province"
                    className="bg-[#FEF5EE] border-2 border-[#5E0A0A] rounded-xl p-2 font-bold"
                  >
                    <option value="">Select province...</option>
                    {getProvincesForRegion(addrRegion).map((prov) => (
                      <option key={prov.code} value={prov.name}>
                        {prov.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    readOnly
                    value="No provincial parent (NCR)"
                    className="bg-[#FEF5EE]/70 border-2 border-[#5E0A0A]/40 rounded-xl p-2 text-xs font-semibold text-[#5E0A0A]/70"
                  />
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  required
                  value={getCitiesForSelection(addrRegion, addrProvince).some((c) => c.name === addrCity) ? addrCity : ""}
                  onChange={(e) => {
                    const nextCity = e.target.value;
                    setAddrCity(nextCity);
                    setAddrBarangay("");
                    const found = getCitiesForSelection(addrRegion, addrProvince).find((c) => c.name === nextCity);
                    if (found?.zip) setAddrPostal(found.zip);
                  }}
                  aria-label="City or Municipality"
                  className="bg-[#FEF5EE] border-2 border-[#5E0A0A] rounded-xl p-2 font-bold"
                >
                  <option value="">Select city / municipality...</option>
                  {getCitiesForSelection(addrRegion, addrProvince).map((c) => (
                    <option key={c.code} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <select
                  value={addrBarangay}
                  onChange={(e) => setAddrBarangay(e.target.value)}
                  aria-label="Barangay"
                  className="bg-[#FEF5EE] border-2 border-[#5E0A0A] rounded-xl p-2 font-bold"
                >
                  <option value="">Select barangay...</option>
                  {getBarangaysForSelection(addrRegion, addrProvince, addrCity).map((b) => (
                    <option key={b.code} value={b.name}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="text-[11px] text-[#5E0A0A]/70 font-mono">
                Dataset: PSA PSGC {PSGC_VERSION} · Postal code auto-fills when city is selected.
              </div>
              <button type="submit" className="btn-stamp btn-stamp-royal text-xs py-2 px-5 cursor-pointer">
                Save Address
              </button>
            </form>
          </div>
        )}

        {/* TAB 9: SUPPORT TICKETS */}
        {activeTab === "help" && (
          <div className="pop-acct-open-panel space-y-6">
            <h3 className="font-yuji text-2xl font-bold text-[#5E0A0A] border-b pop-acct-divider pb-3">
              Customer Service Desk & Live Conversations ({myTickets.length})
            </h3>

            {myTickets.length > 0 && (
              <div className="divide-y pop-acct-divider border-b pop-acct-divider">
                {myTickets.map((tck) => (
                  <div key={tck.ticket_id} className="py-4 space-y-3 text-xs">
                    <div className="flex items-center justify-between border-b border-[#5E0A0A]/20 pb-2">
                      <div>
                        <span className="font-mono font-bold text-[#375AA4] mr-2">{tck.ticket_number}</span>
                        <strong className="text-sm">{tck.subject}</strong>
                      </div>
                      <span className="bg-[#C0E6FF] px-2.5 py-0.5 rounded-full border border-[#5E0A0A] font-bold">
                        {tck.status}
                      </span>
                    </div>
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                      {tck.messages.map((m) => (
                        <div key={m.message_id} className="bg-[#FEF5EE] p-2.5 rounded-xl border border-[#5E0A0A]/30">
                          <span className="font-bold text-[#375AA4] uppercase mr-2">{m.sender_name}:</span>
                          <span>{m.content}</span>
                        </div>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Write reply..."
                        value={ticketReplyMap[tck.ticket_id] || ""}
                        onChange={(e) => setTicketReplyMap((prev) => ({ ...prev, [tck.ticket_id]: e.target.value }))}
                        className="flex-1 bg-[#FEF5EE] border border-[#5E0A0A] rounded-xl px-3 py-1.5"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          const msg = (ticketReplyMap[tck.ticket_id] || "").trim();
                          if (!msg) return;
                          await replyToTicket(tck.ticket_id, msg);
                          setTicketReplyMap((prev) => ({ ...prev, [tck.ticket_id]: "" }));
                        }}
                        className="btn-stamp btn-stamp-royal text-xs py-1.5 px-4 cursor-pointer"
                      >
                        Send
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleCreateTicket} className="space-y-4 max-w-xl pt-4 border-t border-[#5E0A0A]/20">
              <strong className="text-sm font-yuji block">Open New Ticket</strong>
              <div>
                <label className="text-xs font-bold uppercase block mb-1">Subject</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Inquiring about fountain pen ink or delivery status"
                  value={ticketSubject}
                  onChange={(e) => setTicketSubject(e.target.value)}
                  className="w-full bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-xl p-3 text-sm font-bold"
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase block mb-1">Message</label>
                <textarea
                  rows={3}
                  required
                  placeholder="How can our stationery artisans assist you?"
                  value={ticketMessage}
                  onChange={(e) => setTicketMessage(e.target.value)}
                  className="w-full bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-xl p-3 text-sm"
                />
              </div>
              <button type="submit" className="btn-stamp btn-stamp-royal text-sm py-2.5 px-6 cursor-pointer">
                Open Support Ticket
              </button>
            </form>
          </div>
        )}

        {/* TAB 10: SECURITY & PRIVACY */}
        {activeTab === "security" && (
          <div className="pop-acct-open-panel space-y-6">
            <h3 className="font-yuji text-2xl font-bold text-[#5E0A0A] border-b pop-acct-divider pb-3">
              Account Security & Privacy Compliance
            </h3>
            <div className="space-y-5 max-w-xl text-sm">
              <form onSubmit={handlePasswordChange} className="pb-5 border-b pop-acct-divider space-y-3 text-xs">
                <strong className="text-sm block">Change Password (Minimum 15 Characters)</strong>
                <input
                  type="password"
                  required
                  minLength={15}
                  placeholder="New password (min 15 characters)"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full bg-[#FEF5EE] border-2 border-[#5E0A0A] rounded-xl p-2.5 font-bold"
                />
                <input
                  type="password"
                  required
                  minLength={15}
                  placeholder="Confirm new password"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  className="w-full bg-[#FEF5EE] border-2 border-[#5E0A0A] rounded-xl p-2.5 font-bold"
                />
                <button type="submit" disabled={updatingPass} className="btn-stamp btn-stamp-royal text-xs py-2 px-5 cursor-pointer">
                  {updatingPass ? "Updating..." : "Update Password"}
                </button>
              </form>

              <div className="py-3 flex flex-wrap items-center justify-between gap-3 border-b pop-acct-divider">
                <div>
                  <strong>Philippine Data Privacy Act (RA 10173)</strong>
                  <p className="text-xs text-[#5E0A0A]/70">Download your live Supabase personal data archive as JSON.</p>
                </div>
                <button
                  onClick={handleExportPersonalData}
                  className="btn-stamp bg-[#FEF5EE] text-[#5E0A0A] text-xs py-1 px-3 cursor-pointer"
                >
                  Export Data
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Return & Damage Claim Modal */}
        {returnClaimOrder && (
          <div className="fixed inset-0 z-50 overflow-y-auto p-4 flex justify-center items-center">
            <div className="fixed inset-0 bg-[#5E0A0A]/40 backdrop-blur-sm" onClick={() => setReturnClaimOrder(null)} />
            <div className="relative bg-[#FEF5EE] border-3 border-[#5E0A0A] rounded-3xl p-6 sm:p-8 shadow-[8px_8px_0_#5E0A0A] max-w-lg w-full z-10 space-y-4">
              <div className="flex justify-between items-center border-b-2 border-[#5E0A0A] pb-3">
                <h3 className="font-yuji text-xl font-bold text-[#5E0A0A]">
                  File Return Claim • {returnClaimOrder.order_number}
                </h3>
                <button onClick={() => setReturnClaimOrder(null)} className="font-bold text-lg">✕</button>
              </div>

              <form onSubmit={handleFileReturnClaim} className="space-y-3 text-xs">
                <div>
                  <label className="font-bold block mb-1">Reason for Claim (7 Days Guarantee)</label>
                  <select
                    value={returnReason}
                    onChange={(e) => setReturnReason(e.target.value as any)}
                    className="w-full bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-xl p-2.5 font-bold"
                  >
                    <option value="damaged">Transit Damaged / Torn Pages</option>
                    <option value="wrong item">Received Wrong Color or Charm</option>
                    <option value="defective">Defective Clasp or Spine</option>
                    <option value="changed mind">Changed Mind</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold block mb-1">Preferred Resolution</label>
                  <select
                    value={returnResolution}
                    onChange={(e) => setReturnResolution(e.target.value as any)}
                    className="w-full bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-xl p-2.5 font-bold"
                  >
                    <option value="replacement">Immediate Courier Replacement</option>
                    <option value="refund">Refund to GCash / Original Payment</option>
                    <option value="store credit">Store Credit Voucher + 50 Petal Points</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold block mb-1">Description / Observations</label>
                  <textarea
                    rows={3}
                    required
                    placeholder="Provide details about the issue..."
                    value={returnNotes}
                    onChange={(e) => setReturnNotes(e.target.value)}
                    className="w-full bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-xl p-2.5"
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setReturnClaimOrder(null)}
                    className="btn-stamp btn-stamp-secondary text-xs flex-1"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn-stamp btn-stamp-oxblood text-xs flex-1 cursor-pointer">
                    Submit Return Claim
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
        </div>
      </div>
    </div>
  );
};
