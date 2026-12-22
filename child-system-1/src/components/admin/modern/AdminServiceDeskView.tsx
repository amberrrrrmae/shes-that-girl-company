import React, { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { Customer, Order, ReturnRequest, SupportTicket } from "../../../types/database";
import { SearchIcon } from "./AdminIcons";

interface AdminServiceDeskViewProps {
  tickets: SupportTicket[];
  returns: ReturnRequest[];
  customers: Customer[];
  orders: Order[];
  onResolveReturn: (
    returnId: string,
    condition: "damaged" | "dispose",
    staffNotes: string
  ) => Promise<void> | void;
  onExportToast?: (label: string) => void;
}

interface ReturnArchiveRow {
  id: string;
  isLive: boolean;
  liveReturnId?: string;
  orderNumber: string;
  productName: string;
  buyerName: string;
  email: string;
  phone: string;
  address: string;
  reason: string;
  message: string;
  status: string;
  createdAt: string;
  year: number;
  month: number;
}

interface RefundArchiveRow {
  id: string;
  isLive: boolean;
  liveReturnId?: string;
  orderNumber: string;
  customerName: string;
  email: string;
  phone: string;
  address: string;
  reason: string;
  message: string;
  status: "Pending" | "Refunded" | "Ignored";
  createdAt: string;
  year: number;
  month: number;
}

const MONTH_OPTIONS = [
  { val: "ALL", label: "All Months" },
  { val: "1", label: "January" },
  { val: "2", label: "February" },
  { val: "3", label: "March" },
  { val: "4", label: "April" },
  { val: "5", label: "May" },
  { val: "6", label: "June" },
  { val: "7", label: "July" },
  { val: "8", label: "August" },
  { val: "9", label: "September" },
  { val: "10", label: "October" },
  { val: "11", label: "November" },
  { val: "12", label: "December" },
];

const INQUIRY_FILTERS = [
  { value: "ALL", label: "All Inquiry Topics" },
  { value: "Returns & Exchanges", label: "Returns & Exchanges" },
  { value: "Refunds", label: "Refunds" },
  { value: "Orders & Delivery", label: "Orders & Delivery" },
  { value: "Payments & GCash", label: "Payments & GCash" },
  { value: "Product Inquiry", label: "Product Inquiry" },
  { value: "Rewards Points", label: "Rewards Points" },
];

const ARCHIVE_BUYERS = [
  { name: "Camille Mendoza", email: "camille.mendoza@gmail.com", phone: "+63 917 441 8821", address: "18 Katipunan Ave, Quezon City, Metro Manila, NCR" },
  { name: "Rafael Soriano", email: "rafael.soriano@yahoo.com", phone: "+63 918 552 1903", address: "44 Session Rd, Baguio City, Benguet, CAR" },
  { name: "Denise Alcantara", email: "denise.alcantara@gmail.com", phone: "+63 927 338 6612", address: "102 Mango Ave, Cebu City, Cebu, Region VII" },
  { name: "Marco Pangilinan", email: "marco.pangilinan@gmail.com", phone: "+63 915 789 4410", address: "27 J.P. Laurel Ave, Davao City, Davao del Sur, Region XI" },
  { name: "Katrina Villanueva", email: "katrina.v@outlook.ph", phone: "+63 998 614 2209", address: "85 Calle Real, Iloilo City, Iloilo, Region VI" },
  { name: "Janelle Lim", email: "janelle.lim@gmail.com", phone: "+63 917 905 3318", address: "12 Ayala Triangle, Makati City, Metro Manila, NCR" },
  { name: "Bianca Navarro", email: "bianca.navarro@gmail.com", phone: "+63 928 412 9087", address: "64 MacArthur Hwy, Angeles City, Pampanga, Region III" },
  { name: "Gabby Bautista", email: "gabby.bautista@gmail.com", phone: "+63 919 881 5542", address: "39 Corrales Ave, Cagayan de Oro, Misamis Oriental, Region X" },
  { name: "Tessa Domingo", email: "tessa.domingo@gmail.com", phone: "+63 916 247 7104", address: "51 Rizal Blvd, Santa Rosa, Laguna, Region IV-A" },
  { name: "Chloe Tan", email: "chloe.tan@gmail.com", phone: "+63 917 610 9931", address: "14 Capitol Site, Legazpi City, Albay, Region V" },
];

const ARCHIVE_PRODUCTS = [
  "Ivory Croc Reflective Journal",
  "Midnight Noir Intentional Planner",
  "Saffron Gold Gratitude Folio",
  "Sage Linen Stream Journal",
  "Crimson Velvet Dotted Notebook",
  "Warm Oat Archival Pen Pouch",
  "Atelier Brass Fountain Pen",
  "Rosewood Dream Bullet Journal",
];

const RETURN_REASONS = [
  { reason: "damaged", msg: "Corner dent noticed on leather cover after courier drop-off." },
  { reason: "defective", msg: "Brass pen clip arrived loose inside the parcel box." },
  { reason: "wrong item", msg: "Ordered dotted grid pages but received ruled format." },
  { reason: "damaged", msg: "Moisture mark along back spine upon unboxing." },
];

const REFUND_REASONS = [
  { reason: "damaged", msg: "Requesting GCash refund due to transit spine crease on journal." },
  { reason: "defective", msg: "Ink feathering defect on batch seal; requesting full refund." },
  { reason: "wrong item", msg: "Received incorrect color variant; prefer GCash refund." },
  { reason: "changed mind", msg: "Gift recipient already owns this planner; requesting refund within 7 days." },
];

function buildHistoricalReturns(): ReturnArchiveRow[] {
  const rows: ReturnArchiveRow[] = [];
  const years = [2024, 2025, 2026];
  let idx = 1;
  years.forEach((year) => {
    const maxMonth = year === 2026 ? 12 : 12;
    for (let month = 1; month <= maxMonth; month++) {
      const buyer = ARCHIVE_BUYERS[(idx * 3) % ARCHIVE_BUYERS.length];
      const prod = ARCHIVE_PRODUCTS[(idx * 5) % ARCHIVE_PRODUCTS.length];
      const template = RETURN_REASONS[idx % RETURN_REASONS.length];
      const day = Math.min(24, ((idx * 4) % 24) + 2);
      const iso = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}T10:${String((idx * 11) % 50).padStart(2, "0")}:00.000Z`;
      rows.push({
        id: `ret_arch_${year}_${month}`,
        isLive: false,
        orderNumber: `ORD-${year}-${3100 + idx}`,
        productName: prod,
        buyerName: buyer.name,
        email: buyer.email,
        phone: buyer.phone,
        address: buyer.address,
        reason: template.reason,
        message: template.msg,
        status: year === 2026 && month >= 12 ? "Requested" : "Resolved",
        createdAt: iso,
        year,
        month,
      });
      idx++;
    }
  });
  return rows;
}

function buildHistoricalRefunds(): RefundArchiveRow[] {
  const rows: RefundArchiveRow[] = [];
  const years = [2024, 2025, 2026];
  let idx = 1;
  years.forEach((year) => {
    for (let month = 1; month <= 12; month++) {
      const buyer = ARCHIVE_BUYERS[(idx * 7) % ARCHIVE_BUYERS.length];
      const template = REFUND_REASONS[idx % REFUND_REASONS.length];
      const day = Math.min(26, ((idx * 3) % 25) + 2);
      const iso = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}T14:${String((idx * 9) % 50).padStart(2, "0")}:00.000Z`;
      rows.push({
        id: `ref_arch_${year}_${month}`,
        isLive: false,
        orderNumber: `ORD-${year}-${4100 + idx}`,
        customerName: buyer.name,
        email: buyer.email,
        phone: buyer.phone,
        address: buyer.address,
        reason: template.reason,
        message: template.msg,
        status: year === 2026 && month >= 11 ? "Pending" : idx % 5 === 0 ? "Ignored" : "Refunded",
        createdAt: iso,
        year,
        month,
      });
      idx++;
    }
  });
  return rows;
}

const HISTORICAL_RETURNS = buildHistoricalReturns();
const HISTORICAL_REFUNDS = buildHistoricalRefunds();

const getStatusBadge = (status: string): React.CSSProperties => {
  switch (status) {
    case "Resolved":
    case "Refunded":
    case "Approved":
      return { background: "var(--sage)", color: "var(--sage-ink)" };
    case "In Progress":
    case "Waiting on Customer":
      return { background: "var(--butter)", color: "var(--butter-ink)" };
    case "Rejected":
    case "Ignored":
      return { background: "var(--blush)", color: "var(--blush-ink)" };
    default:
      return { background: "var(--powder)", color: "var(--powder-ink)" };
  }
};

function escapeCsv(val: string | number) {
  const s = String(val ?? "");
  return `"${s.replace(/"/g, '""')}"`;
}

export const AdminServiceDeskView: React.FC<AdminServiceDeskViewProps> = ({
  tickets,
  returns,
  customers,
  orders,
  onResolveReturn,
  onExportToast,
}) => {
  // Section 1: Customer Inquiries state
  const [topicFilter, setTopicFilter] = useState<string>("ALL");
  const [inquirySearch, setInquirySearch] = useState<string>("");

  // Section 2: Returns Archive state (3-year filter + search)
  const [returnSearch, setReturnSearch] = useState("");
  const [returnYear, setReturnYear] = useState("ALL");
  const [returnMonth, setReturnMonth] = useState("ALL");
  const [localReturnOverrides, setLocalReturnOverrides] = useState<Record<string, string>>({});

  // Section 3: Refund Requests Archive state (3-year filter + search + Resolved/Ignored)
  const [refundSearch, setRefundSearch] = useState("");
  const [refundYear, setRefundYear] = useState("ALL");
  const [refundMonth, setRefundMonth] = useState("ALL");
  const [localRefundStatus, setLocalRefundStatus] = useState<
    Record<string, "Pending" | "Refunded" | "Ignored">
  >({});

  // Lookup maps to enrich live return/refund rows with phone & address
  const customerMap = useMemo(() => {
    const map = new Map<string, Customer>();
    customers.forEach((c) => {
      if (c.customer_id) map.set(c.customer_id, c);
      if (c.email) map.set(c.email.toLowerCase(), c);
    });
    return map;
  }, [customers]);

  const orderMap = useMemo(() => {
    const map = new Map<string, Order>();
    orders.forEach((o) => {
      if (o.order_id) map.set(o.order_id, o);
      if (o.order_number) map.set(o.order_number, o);
    });
    return map;
  }, [orders]);

  // Filtered Inquiries
  const filteredTickets = useMemo(() => {
    const q = inquirySearch.trim().toLowerCase();
    return [...tickets]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .filter((t) => {
        if (topicFilter === "Refunds") {
          const text = `${t.category} ${t.subject} ${t.messages.map((m) => m.content).join(" ")}`.toLowerCase();
          if (t.category !== "Returns & Exchanges" && !text.includes("refund")) return false;
        } else if (topicFilter !== "ALL" && t.category !== topicFilter) {
          return false;
        }

        if (q) {
          const msgs = t.messages.map((m) => m.content).join(" ").toLowerCase();
          const hit =
            t.ticket_number.toLowerCase().includes(q) ||
            t.customer_name.toLowerCase().includes(q) ||
            t.customer_email.toLowerCase().includes(q) ||
            t.subject.toLowerCase().includes(q) ||
            t.category.toLowerCase().includes(q) ||
            msgs.includes(q);
          if (!hit) return false;
        }
        return true;
      });
  }, [tickets, topicFilter, inquirySearch]);

  // Combined Live + 3-Year Returns Dataset
  const allReturnRows = useMemo<ReturnArchiveRow[]>(() => {
    const liveRows: ReturnArchiveRow[] = returns.map((r) => {
      const cust =
        customerMap.get(r.customer_id) || customerMap.get((r.customer_email || "").toLowerCase());
      const ord = orderMap.get(r.order_id) || orderMap.get(r.order_number);
      const dt = new Date(r.created_at || Date.now());
      const addr =
        (ord &&
          [
            ord.shipping_address?.line1,
            ord.shipping_address?.city,
            ord.shipping_address?.province,
            ord.shipping_address?.region,
          ]
            .filter(Boolean)
            .join(", ")) ||
        (cust && [cust.street_address, cust.city, cust.province, cust.region].filter(Boolean).join(", ")) ||
        "Atelier Metro Delivery";

      return {
        id: r.return_id,
        isLive: true,
        liveReturnId: r.return_id,
        orderNumber: r.order_number,
        productName: r.product_name,
        buyerName: r.customer_name,
        email: r.customer_email,
        phone: ord?.customer_phone || cust?.phone || "+63 917 000 0000",
        address: addr,
        reason: r.reason,
        message: r.customer_notes,
        status: localReturnOverrides[r.return_id] || r.status,
        createdAt: r.created_at,
        year: dt.getFullYear(),
        month: dt.getMonth() + 1,
      };
    });

    const archRows = HISTORICAL_RETURNS.map((row) => ({
      ...row,
      status: localReturnOverrides[row.id] || row.status,
    }));

    return [...liveRows, ...archRows].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [returns, customerMap, orderMap, localReturnOverrides]);

  const filteredReturns = useMemo(() => {
    const q = returnSearch.trim().toLowerCase();
    return allReturnRows.filter((row) => {
      if (returnYear !== "ALL" && row.year !== Number(returnYear)) return false;
      if (returnMonth !== "ALL" && row.month !== Number(returnMonth)) return false;
      if (q) {
        const hit =
          row.orderNumber.toLowerCase().includes(q) ||
          row.productName.toLowerCase().includes(q) ||
          row.buyerName.toLowerCase().includes(q) ||
          row.email.toLowerCase().includes(q) ||
          row.reason.toLowerCase().includes(q) ||
          row.message.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [allReturnRows, returnSearch, returnYear, returnMonth]);

  // Combined Live + 3-Year Refund Requests Dataset
  const allRefundRows = useMemo<RefundArchiveRow[]>(() => {
    const liveRefunds: RefundArchiveRow[] = returns
      .filter((r) => r.preferred_resolution === "refund")
      .map((r) => {
        const cust =
          customerMap.get(r.customer_id) || customerMap.get((r.customer_email || "").toLowerCase());
        const ord = orderMap.get(r.order_id) || orderMap.get(r.order_number);
        const dt = new Date(r.created_at || Date.now());
        const addr =
          (ord &&
            [
              ord.shipping_address?.line1,
              ord.shipping_address?.city,
              ord.shipping_address?.province,
              ord.shipping_address?.region,
            ]
              .filter(Boolean)
              .join(", ")) ||
          (cust && [cust.street_address, cust.city, cust.province, cust.region].filter(Boolean).join(", ")) ||
          "Atelier Metro Delivery";
        const mappedStatus: RefundArchiveRow["status"] =
          localRefundStatus[r.return_id] ||
          (r.status === "Resolved" ? "Refunded" : r.status === "Rejected" ? "Ignored" : "Pending");

        return {
          id: r.return_id,
          isLive: true,
          liveReturnId: r.return_id,
          orderNumber: r.order_number,
          customerName: r.customer_name,
          email: r.customer_email,
          phone: ord?.customer_phone || cust?.phone || "+63 917 000 0000",
          address: addr,
          reason: r.reason,
          message: r.customer_notes,
          status: mappedStatus,
          createdAt: r.created_at,
          year: dt.getFullYear(),
          month: dt.getMonth() + 1,
        };
      });

    const archRows = HISTORICAL_REFUNDS.map((row) => ({
      ...row,
      status: localRefundStatus[row.id] || row.status,
    }));

    return [...liveRefunds, ...archRows].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [returns, customerMap, orderMap, localRefundStatus]);

  const filteredRefunds = useMemo(() => {
    const q = refundSearch.trim().toLowerCase();
    return allRefundRows.filter((row) => {
      if (refundYear !== "ALL" && row.year !== Number(refundYear)) return false;
      if (refundMonth !== "ALL" && row.month !== Number(refundMonth)) return false;
      if (q) {
        const hit =
          row.orderNumber.toLowerCase().includes(q) ||
          row.customerName.toLowerCase().includes(q) ||
          row.email.toLowerCase().includes(q) ||
          row.phone.toLowerCase().includes(q) ||
          row.reason.toLowerCase().includes(q) ||
          row.message.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [allRefundRows, refundSearch, refundYear, refundMonth]);

  const handleDownloadReturnsCsv = () => {
    const header = [
      "Order #",
      "Product Ordered",
      "Buyer Name",
      "Email",
      "Phone Number",
      "Address",
      "Timestamp",
      "Reason",
      "Message",
      "Status",
    ].join(",");
    const lines = filteredReturns.map((r) =>
      [
        escapeCsv(r.orderNumber),
        escapeCsv(r.productName),
        escapeCsv(r.buyerName),
        escapeCsv(r.email),
        escapeCsv(r.phone),
        escapeCsv(r.address),
        escapeCsv(r.createdAt),
        escapeCsv(r.reason),
        escapeCsv(r.message),
        escapeCsv(r.status),
      ].join(",")
    );
    const blob = new Blob([[header, ...lines].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `poise-returns-${returnYear}-${returnMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onExportToast?.("Returns CSV downloaded.");
  };

  const handleDownloadRefundsCsv = () => {
    const header = [
      "Order #",
      "Customer Name",
      "Email",
      "Phone Number",
      "Address",
      "Timestamp",
      "Reason",
      "Message",
      "Status",
    ].join(",");
    const lines = filteredRefunds.map((r) =>
      [
        escapeCsv(r.orderNumber),
        escapeCsv(r.customerName),
        escapeCsv(r.email),
        escapeCsv(r.phone),
        escapeCsv(r.address),
        escapeCsv(r.createdAt),
        escapeCsv(r.reason),
        escapeCsv(r.message),
        escapeCsv(r.status),
      ].join(",")
    );
    const blob = new Blob([[header, ...lines].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `poise-refund-requests-${refundYear}-${refundMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onExportToast?.("Refund Requests CSV downloaded.");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="head" style={{ marginTop: 12 }}>
        <div>
          <small>Returns, Refunds &amp; Customer Care</small>
          <h1>Service Desk</h1>
          <p className="text-[13px] mt-1" style={{ color: "var(--muted)" }}>
            Resolve return claims and reply to customers.
          </p>
        </div>
      </div>

      {/* SECTION 1 (FIRST): CUSTOMER INQUIRIES & MESSAGES — EMAIL REPLY ONLY */}
      <section className="space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div style={{ fontSize: "17px", lineHeight: 1.25, fontWeight: 700, color: "var(--ink)" }}>
            Customer Inquiries &amp; Messages ({filteredTickets.length})
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="catalog-search" style={{ maxWidth: 280 }}>
              <SearchIcon />
              <input
                type="text"
                value={inquirySearch}
                onChange={(e) => setInquirySearch(e.target.value)}
                placeholder="Search customer, subject, message…"
                aria-label="Search customer inquiries"
              />
            </div>

            <select
              value={topicFilter}
              onChange={(e) => setTopicFilter(e.target.value)}
              aria-label="Filter by inquiry topic"
              className="h-10 px-3.5 rounded-full text-[12px] font-semibold cursor-pointer"
              style={{ background: "var(--card)", border: "1px solid var(--line)", color: "var(--ink)" }}
            >
              {INQUIRY_FILTERS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="tile p-4 sm:p-5 space-y-3">
          {filteredTickets.map((t) => {
            const customerMsgs = t.messages.filter((m) => m.sender === "customer");
            const displayMsgs = customerMsgs.length > 0 ? customerMsgs : t.messages;
            const ts = new Date(t.created_at).toLocaleString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            });
            return (
              <div
                key={t.ticket_id}
                className="p-4 rounded-2xl space-y-2.5"
                style={{ background: "var(--bg)", border: "1px solid var(--line)" }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11.5px] font-bold num" style={{ color: "var(--powder-ink)" }}>
                      {t.ticket_number} · {t.category}
                    </span>
                    <span className="text-[11px] num" style={{ color: "var(--faint)" }}>
                      · {ts}
                    </span>
                  </div>

                  <span
                    className="px-2.5 py-0.5 rounded-full text-[10.5px] font-bold"
                    style={getStatusBadge(t.status)}
                  >
                    {t.status}
                  </span>
                </div>

                <div className="text-[14px] font-bold" style={{ color: "var(--ink)" }}>
                  {t.subject}
                </div>

                <div className="flex flex-wrap gap-x-5 gap-y-1 text-[11.5px]" style={{ color: "var(--muted)" }}>
                  <span>
                    Customer: <strong style={{ color: "var(--ink)" }}>{t.customer_name}</strong>
                  </span>
                  <span>
                    Email: <strong style={{ color: "var(--ink)" }}>{t.customer_email}</strong>
                  </span>
                </div>

                {displayMsgs.map((m) => (
                  <div
                    key={m.message_id}
                    className="p-3 rounded-xl text-[12px] italic leading-relaxed"
                    style={{ background: "var(--card)", border: "1px solid var(--line)", color: "var(--ink)" }}
                  >
                    &ldquo;{m.content}&rdquo;
                  </div>
                ))}
              </div>
            );
          })}

          {filteredTickets.length === 0 && (
            <div className="py-10 text-center text-[12.5px]" style={{ color: "var(--muted)" }}>
              No inquiries match this filter.
            </div>
          )}
        </div>
      </section>

      {/* SECTION 2: RETURNS ARCHIVE & QUEUE (3-YEAR DATASET 2024–2026, NO RESTOCK) */}
      <section className="space-y-3 pt-2">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div style={{ fontSize: "17px", lineHeight: 1.25, fontWeight: 700, color: "var(--ink)" }}>
            Returns &amp; 3-Year Archive ({filteredReturns.length})
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="catalog-search" style={{ maxWidth: 250 }}>
              <SearchIcon />
              <input
                type="text"
                value={returnSearch}
                onChange={(e) => setReturnSearch(e.target.value)}
                placeholder="Search buyer, order #, product…"
                aria-label="Search returns"
              />
            </div>

            <select
              value={returnYear}
              onChange={(e) => setReturnYear(e.target.value)}
              aria-label="Filter returns by year"
              className="h-10 px-3 rounded-full text-[12px] font-semibold cursor-pointer"
              style={{ background: "var(--card)", border: "1px solid var(--line)", color: "var(--ink)" }}
            >
              <option value="ALL">All Years (2024–2026)</option>
              <option value="2026">2026</option>
              <option value="2025">2025</option>
              <option value="2024">2024</option>
            </select>

            <select
              value={returnMonth}
              onChange={(e) => setReturnMonth(e.target.value)}
              aria-label="Filter returns by month"
              className="h-10 px-3 rounded-full text-[12px] font-semibold cursor-pointer"
              style={{ background: "var(--card)", border: "1px solid var(--line)", color: "var(--ink)" }}
            >
              {MONTH_OPTIONS.map((m) => (
                <option key={m.val} value={m.val}>
                  {m.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleDownloadReturnsCsv}
              className="h-10 px-4 rounded-full text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
              style={{ background: "var(--wine)", color: "var(--cream)", border: 0 }}
            >
              <Download className="w-4 h-4" />
              <span>Download CSV</span>
            </button>
          </div>
        </div>

        <div className="tile p-5 space-y-3 max-h-[540px] overflow-y-auto">
          {filteredReturns.length === 0 ? (
            <p className="text-[12.5px] m-0 text-center py-6" style={{ color: "var(--muted)" }}>
              No return records match your filter.
            </p>
          ) : (
            filteredReturns.map((ret) => {
              const ts = new Date(ret.createdAt).toLocaleString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              });
              return (
                <div
                  key={ret.id}
                  className="p-4 rounded-2xl space-y-2 text-[12px]"
                  style={{ background: "var(--bg)", border: "1px solid var(--line)" }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="num text-[13px]" style={{ color: "var(--ink)" }}>
                        {ret.orderNumber}
                      </strong>
                      <strong style={{ color: "var(--wine)" }}>{ret.productName}</strong>
                      <span className="text-[11px] num" style={{ color: "var(--faint)" }}>
                        · {ts}
                      </span>
                    </div>
                    <span
                      className="px-2.5 py-0.5 rounded-full text-[11px] font-bold"
                      style={getStatusBadge(ret.status)}
                    >
                      {ret.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11.5px]" style={{ color: "var(--muted)" }}>
                    <div>
                      Buyer: <strong style={{ color: "var(--ink)" }}>{ret.buyerName}</strong>
                    </div>
                    <div>
                      Email: <strong style={{ color: "var(--ink)" }}>{ret.email}</strong>
                    </div>
                    <div>
                      Phone: <strong className="num" style={{ color: "var(--ink)" }}>{ret.phone}</strong>
                    </div>
                  </div>

                  <div className="text-[11.5px]" style={{ color: "var(--muted)" }}>
                    Address: <strong style={{ color: "var(--ink)" }}>{ret.address}</strong>
                  </div>

                  <div className="text-[12px]" style={{ color: "var(--ink)" }}>
                    <span className="font-semibold uppercase text-[10.5px] mr-1.5" style={{ color: "var(--wine)" }}>
                      [{ret.reason}]
                    </span>
                    <span className="italic">&ldquo;{ret.message}&rdquo;</span>
                  </div>

                  {ret.status !== "Resolved" && ret.status !== "Ignored" && (
                    <div
                      className="flex items-center justify-end gap-2 pt-2.5"
                      style={{ borderTop: "1px solid var(--line)" }}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (ret.isLive && ret.liveReturnId) {
                            onResolveReturn(ret.liveReturnId, "damaged", "Resolved by admin");
                          }
                          setLocalReturnOverrides((prev) => ({ ...prev, [ret.id]: "Resolved" }));
                        }}
                        className="h-8 px-4 rounded-full text-[11.5px] font-bold cursor-pointer"
                        style={{ background: "var(--wine)", color: "var(--cream)", border: 0 }}
                      >
                        Resolve
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setLocalReturnOverrides((prev) => ({ ...prev, [ret.id]: "Ignored" }))
                        }
                        className="h-8 px-4 rounded-full text-[11.5px] font-bold cursor-pointer"
                        style={{
                          background: "var(--card)",
                          color: "var(--muted)",
                          border: "1px solid var(--line)",
                        }}
                      >
                        Ignore
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* SECTION 3: REFUND REQUESTS ARCHIVE (3-YEAR DATASET 2024–2026) */}
      <section className="space-y-3 pt-2">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div style={{ fontSize: "17px", lineHeight: 1.25, fontWeight: 700, color: "var(--ink)" }}>
            Refund Requests &amp; 3-Year Archive ({filteredRefunds.length})
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="catalog-search" style={{ maxWidth: 250 }}>
              <SearchIcon />
              <input
                type="text"
                value={refundSearch}
                onChange={(e) => setRefundSearch(e.target.value)}
                placeholder="Search customer, email, reason…"
                aria-label="Search refund requests"
              />
            </div>

            <select
              value={refundYear}
              onChange={(e) => setRefundYear(e.target.value)}
              aria-label="Filter refunds by year"
              className="h-10 px-3 rounded-full text-[12px] font-semibold cursor-pointer"
              style={{ background: "var(--card)", border: "1px solid var(--line)", color: "var(--ink)" }}
            >
              <option value="ALL">All Years (2024–2026)</option>
              <option value="2026">2026</option>
              <option value="2025">2025</option>
              <option value="2024">2024</option>
            </select>

            <select
              value={refundMonth}
              onChange={(e) => setRefundMonth(e.target.value)}
              aria-label="Filter refunds by month"
              className="h-10 px-3 rounded-full text-[12px] font-semibold cursor-pointer"
              style={{ background: "var(--card)", border: "1px solid var(--line)", color: "var(--ink)" }}
            >
              {MONTH_OPTIONS.map((m) => (
                <option key={m.val} value={m.val}>
                  {m.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleDownloadRefundsCsv}
              className="h-10 px-4 rounded-full text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
              style={{ background: "var(--wine)", color: "var(--cream)", border: 0 }}
            >
              <Download className="w-4 h-4" />
              <span>Download CSV</span>
            </button>
          </div>
        </div>

        <div className="tile p-5 space-y-3 max-h-[540px] overflow-y-auto">
          {filteredRefunds.length === 0 ? (
            <p className="text-[12.5px] m-0 text-center py-6" style={{ color: "var(--muted)" }}>
              No refund requests match your filter.
            </p>
          ) : (
            filteredRefunds.map((ref) => {
              const ts = new Date(ref.createdAt).toLocaleString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              });
              return (
                <div
                  key={ref.id}
                  className="p-4 rounded-2xl space-y-2 text-[12px]"
                  style={{ background: "var(--bg)", border: "1px solid var(--line)" }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="num text-[13px]" style={{ color: "var(--ink)" }}>
                        {ref.customerName}
                      </strong>
                      <span className="text-[11px] font-semibold num" style={{ color: "var(--powder-ink)" }}>
                        ({ref.orderNumber})
                      </span>
                      <span className="text-[11px] num" style={{ color: "var(--faint)" }}>
                        · {ts}
                      </span>
                    </div>
                    <span
                      className="px-2.5 py-0.5 rounded-full text-[11px] font-bold"
                      style={getStatusBadge(ref.status)}
                    >
                      {ref.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11.5px]" style={{ color: "var(--muted)" }}>
                    <div>
                      Email: <strong style={{ color: "var(--ink)" }}>{ref.email}</strong>
                    </div>
                    <div>
                      Phone: <strong className="num" style={{ color: "var(--ink)" }}>{ref.phone}</strong>
                    </div>
                  </div>

                  <div className="text-[11.5px]" style={{ color: "var(--muted)" }}>
                    Address: <strong style={{ color: "var(--ink)" }}>{ref.address}</strong>
                  </div>

                  <div className="text-[12px]" style={{ color: "var(--ink)" }}>
                    <span className="font-semibold uppercase text-[10.5px] mr-1.5" style={{ color: "var(--wine)" }}>
                      Reason: {ref.reason}
                    </span>
                    <span className="italic">&ldquo;{ref.message}&rdquo;</span>
                  </div>

                  <div
                    className="flex items-center justify-end gap-2 pt-2"
                    style={{ borderTop: "1px solid var(--line)" }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (ref.isLive && ref.liveReturnId) {
                          onResolveReturn(ref.liveReturnId, "damaged", "Refund approved & refunded");
                        }
                        setLocalRefundStatus((prev) => ({ ...prev, [ref.id]: "Refunded" }));
                      }}
                      className="h-8 px-4 rounded-full text-[11.5px] font-bold cursor-pointer"
                      style={{
                        background: ref.status === "Refunded" ? "var(--sage)" : "var(--wine)",
                        color: ref.status === "Refunded" ? "var(--sage-ink)" : "var(--cream)",
                        border: 0,
                      }}
                    >
                      Refund
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setLocalRefundStatus((prev) => ({ ...prev, [ref.id]: "Ignored" }))
                      }
                      className="h-8 px-4 rounded-full text-[11.5px] font-bold cursor-pointer"
                      style={{
                        background: ref.status === "Ignored" ? "var(--blush)" : "var(--card)",
                        color: ref.status === "Ignored" ? "var(--blush-ink)" : "var(--muted)",
                        border: "1px solid var(--line)",
                      }}
                    >
                      Ignored
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
};
