import React, { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { Customer, Order, OrderStatus, Product } from "../../../types/database";
import { buildThreeYearArchive, ArchiveOrder } from "../../../data/historicalArchive";
import { SearchIcon } from "./AdminIcons";

interface AdminOrdersViewProps {
  orders: Order[];
  products: Product[];
  customers: Customer[];
  onUpdateStatus: (orderId: string, status: OrderStatus) => void;
  onVerifyGCash: (orderId: string, approved: boolean) => void;
  onOpenPackingSlip: (order: Order) => void;
  onExportToast?: () => void;
}

const ORDER_STATUSES: OrderStatus[] = [
  "Pending",
  "Paid",
  "Packed",
  "Shipped",
  "Out for delivery",
  "Delivered",
  "Cancelled",
];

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

export const AdminOrdersView: React.FC<AdminOrdersViewProps> = ({
  orders,
  products,
  customers,
  onUpdateStatus,
  onVerifyGCash,
  onOpenPackingSlip,
  onExportToast,
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [yearFilter, setYearFilter] = useState<string>("ALL");
  const [monthFilter, setMonthFilter] = useState<string>("ALL");
  const [proofOrder, setProofOrder] = useState<Order | null>(null);

  const liveOrderMap = useMemo(() => {
    const map = new Map<string, Order>();
    orders.forEach((o) => map.set(o.order_id, o));
    return map;
  }, [orders]);

  const { allOrders } = useMemo(
    () => buildThreeYearArchive(orders, products, customers, []),
    [orders, products, customers]
  );

  // Always sort newest orders first so live checkouts stay on top while supporting 3-year monthly archive
  const filteredRows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return allOrders.filter((row) => {
      if (yearFilter !== "ALL" && row.year !== Number(yearFilter)) return false;
      if (monthFilter !== "ALL" && row.month !== Number(monthFilter)) return false;
      if (statusFilter !== "ALL" && row.status !== statusFilter) return false;
      if (q) {
        const hit =
          row.order_number.toLowerCase().includes(q) ||
          row.customer_name.toLowerCase().includes(q) ||
          row.customer_email.toLowerCase().includes(q) ||
          row.city.toLowerCase().includes(q) ||
          row.region.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [allOrders, searchTerm, statusFilter, yearFilter, monthFilter]);

  const toOrderObject = (row: ArchiveOrder): Order => {
    const live = liveOrderMap.get(row.order_id);
    if (live) return live;
    return {
      order_id: row.order_id,
      organization_id: 2,
      order_number: row.order_number,
      receipt_number: `RCPT-${row.order_number}`,
      customer_id: row.customer_id,
      customer_name: row.customer_name,
      customer_email: row.customer_email,
      customer_phone: "+63 917 555 0100",
      shipping_address: {
        line1: "Atelier Customer Address",
        city: row.city,
        province: row.region,
        region: row.region,
        postal_code: "1000",
      },
      subtotal: row.subtotal,
      discount_amount: row.discount_amount,
      shipping_fee: row.shipping_fee,
      total_amount: row.total_amount,
      status: row.status as OrderStatus,
      payment_method: row.payment_method,
      payment_status: "Verified",
      points_earned: 0,
      points_redeemed: 0,
      items: row.items.map((it, i) => ({
        order_item_id: `${row.order_id}_i_${i}`,
        order_id: row.order_id,
        organization_id: 2,
        product_id: it.product_id,
        product_name: it.product_name,
        sku: it.sku,
        unit_price: it.unit_price,
        quantity: it.quantity,
        total_price: it.total_price,
        selected_color: "Standard",
        selected_charm: "None",
        image_url: "/brand/journal-cream.png",
        is_points_redemption: false,
      })),
      created_at: row.created_at,
      updated_at: row.created_at,
    };
  };

  const handleDownloadCsv = () => {
    const header = [
      "Order Number",
      "Timestamp",
      "Year",
      "Month",
      "Customer",
      "Email",
      "Region",
      "City",
      "Total PHP",
      "Mode of Payment",
      "Fulfillment",
      "Source",
    ];
    const rows = filteredRows.map((o) =>
      [
        `"${o.order_number}"`,
        `"${o.created_at}"`,
        o.year,
        o.month,
        `"${o.customer_name.replace(/"/g, '""')}"`,
        `"${o.customer_email}"`,
        `"${o.region}"`,
        `"${o.city}"`,
        Number(o.total_amount || 0),
        `"${o.payment_method}"`,
        `"${o.status}"`,
        `"${o.isHistorical ? "3-Year Archive" : "Live Supabase"}"`,
      ].join(",")
    );

    const csv = [header.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `poise-orders-${yearFilter}-${monthFilter}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onExportToast?.();
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="head" style={{ marginTop: 12 }}>
        <div>
          <small>Live Checkout Stream &amp; 3-Year Monthly Archive ({filteredRows.length} orders)</small>
          <h1>
            Orders &amp; <span>Transactions</span>
          </h1>
        </div>

        <button
          type="button"
          onClick={handleDownloadCsv}
          className="h-9 px-4 rounded-full text-[12.5px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
          style={{ background: "var(--wine)", color: "var(--cream)", border: 0 }}
        >
          <Download className="w-4 h-4" />
          <span>Download CSV</span>
        </button>
      </div>

      {/* Toolbar: Search + Year + Month + Fulfillment Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="catalog-search" style={{ maxWidth: 340 }}>
          <SearchIcon />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search order #, customer, city…"
            aria-label="Search orders and transactions"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            aria-label="Filter by year"
            className="h-9 px-3 rounded-full text-[12px] font-semibold cursor-pointer"
            style={{ background: "var(--card)", border: "1px solid var(--line)", color: "var(--ink)" }}
          >
            <option value="ALL">All Years (2024–2026)</option>
            <option value="2026">2026 (Live)</option>
            <option value="2025">2025 (Archive)</option>
            <option value="2024">2024 (Archive)</option>
          </select>

          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            aria-label="Filter by month"
            className="h-9 px-3 rounded-full text-[12px] font-semibold cursor-pointer"
            style={{ background: "var(--card)", border: "1px solid var(--line)", color: "var(--ink)" }}
          >
            {MONTH_OPTIONS.map((m) => (
              <option key={m.val} value={m.val}>
                {m.label}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by fulfillment status"
            className="h-9 px-3 rounded-full text-[12px] font-semibold cursor-pointer"
            style={{ background: "var(--card)", border: "1px solid var(--line)", color: "var(--ink)" }}
          >
            <option value="ALL">All Fulfillment</option>
            {ORDER_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Orders & Transactions Table (Clean widths, full words visible, Action centered) */}
      <div className="tile" style={{ padding: 0, overflow: "hidden" }}>
        <div className="w-full overflow-x-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr
                style={{
                  borderBottom: "1px solid var(--line)",
                  background: "var(--bg)",
                  color: "var(--faint)",
                  fontSize: 10.5,
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}
              >
                <th className="py-2.5 pl-3 pr-1.5">Order</th>
                <th className="py-2.5 px-1.5">Customer &amp; Address</th>
                <th className="py-2.5 px-1.5">Total</th>
                <th className="py-2.5 px-1.5">Payment</th>
                <th className="py-2.5 px-1.5">Fulfillment</th>
                <th className="py-2.5 px-2 text-center">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((row) => {
                const liveOrd = liveOrderMap.get(row.order_id);
                const displayMethod = liveOrd?.payment_method || row.payment_method;
                const isOnlineMop =
                  displayMethod === "MariBank QR" ||
                  displayMethod === "LANDBANK QR" ||
                  displayMethod === "GCash" ||
                  displayMethod === "Card / Bank";
                const rawPayStatus = liveOrd?.payment_status;
                const needsVerification =
                  isOnlineMop &&
                  (rawPayStatus === "Awaiting Verification" ||
                    (row.status === "Pending" && rawPayStatus !== "Verified" && rawPayStatus !== "Failed"));
                const isPending = row.status === "Pending" || needsVerification;
                const paymentBadgeText = isOnlineMop
                  ? rawPayStatus === "Verified"
                    ? "Paid"
                    : rawPayStatus === "Failed"
                    ? "Rejected"
                    : "Pending verification"
                  : rawPayStatus === "Verified" && row.status === "Delivered"
                  ? "Paid"
                  : "Awaiting collection";
                const paymentRef = liveOrd?.payment_reference || liveOrd?.shipping_address?.payment_reference;
                const hasPrivateProof = Boolean(liveOrd?.gcash_screenshot_url);
                const addressText = liveOrd
                  ? [
                      liveOrd.shipping_address?.line1,
                      liveOrd.shipping_address?.city,
                      liveOrd.shipping_address?.province || liveOrd.shipping_address?.region,
                    ]
                      .filter(Boolean)
                      .join(", ")
                  : `${row.city}, ${row.region}`;

                const ts = row.created_at
                  ? new Date(row.created_at).toLocaleString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : "Recent";

                return (
                  <tr
                    key={row.order_id}
                    className="transition-colors duration-150 hover:bg-[#F3EFE8]/45"
                    style={{ borderBottom: "1px solid var(--line)", fontSize: 12 }}
                  >
                    <td className="py-2.5 pl-3 pr-1.5 whitespace-nowrap">
                      <div className="font-bold num text-[12px]" style={{ color: "var(--ink)" }}>
                        {row.order_number}
                      </div>
                      <div className="text-[10px] num" style={{ color: "var(--faint)" }}>
                        {ts}
                      </div>
                    </td>

                    <td className="py-2.5 px-1.5 min-w-0">
                      <div className="font-bold text-[12px] truncate max-w-[135px]" style={{ color: "var(--ink)" }}>
                        {row.customer_name}
                      </div>
                      <div className="text-[10px] truncate max-w-[145px]" style={{ color: "var(--muted)" }} title={addressText}>
                        {addressText}
                      </div>
                    </td>

                    <td className="py-2.5 px-1.5 num whitespace-nowrap">
                      <div className="font-bold text-[12px]" style={{ color: "var(--ink)" }}>
                        ₱{Number(row.total_amount || 0).toLocaleString()}
                      </div>
                      <div className="text-[10px]" style={{ color: "var(--faint)" }}>
                        {row.units_sold} {row.units_sold === 1 ? "item" : "items"}
                      </div>
                    </td>

                    <td className="py-2.5 px-1.5 whitespace-nowrap">
                      <span
                        className="inline-flex items-center px-2 py-0.5 rounded-full text-[10.5px] font-semibold"
                        style={
                          isOnlineMop
                            ? { background: "var(--powder)", color: "var(--powder-ink)" }
                            : { background: "var(--sage)", color: "var(--sage-ink)" }
                        }
                      >
                        {displayMethod}
                      </span>
                      <div
                        className="text-[10px] mt-0.5 font-semibold"
                        style={{
                          color:
                            paymentBadgeText === "Pending verification" ||
                            paymentBadgeText === "Awaiting collection"
                              ? "var(--butter-ink)"
                              : paymentBadgeText === "Rejected"
                              ? "var(--blush-ink)"
                              : "var(--sage-ink)",
                        }}
                      >
                        {paymentBadgeText}
                      </div>
                      {paymentRef && (
                        <div className="text-[9.5px] font-mono mt-0.5" style={{ color: "var(--muted)" }}>
                          Ref: {paymentRef}
                        </div>
                      )}
                      {hasPrivateProof && liveOrd && (
                        <button
                          type="button"
                          onClick={() => setProofOrder(liveOrd)}
                          className="mt-1 px-2 py-0.5 rounded-full text-[9.5px] font-bold cursor-pointer"
                          style={{ background: "var(--bg)", color: "var(--ink)", border: "1px solid var(--line)" }}
                        >
                          View Proof
                        </button>
                      )}
                    </td>

                    <td className="py-2.5 px-1.5 whitespace-nowrap">
                      {row.isHistorical ? (
                        <span
                          className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold"
                          style={{ background: "var(--sage)", color: "var(--sage-ink)" }}
                        >
                          {row.status}
                        </span>
                      ) : (
                        <div className="flex flex-col gap-1 items-start">
                          <select
                            value={row.status}
                            onChange={(e) => onUpdateStatus(row.order_id, e.target.value as OrderStatus)}
                            aria-label={`Fulfillment status for ${row.order_number}`}
                            className="h-7 min-w-[126px] pl-2.5 pr-6 rounded-full text-[11px] font-semibold cursor-pointer"
                            style={{ background: "var(--bg)", border: "1px solid var(--line)", color: "var(--ink)" }}
                          >
                            {ORDER_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>

                          {isPending && (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  needsVerification
                                    ? onVerifyGCash(row.order_id, true)
                                    : onUpdateStatus(row.order_id, "Paid")
                                }
                                className="px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer"
                                style={{ background: "var(--sage)", color: "var(--sage-ink)", border: 0 }}
                              >
                                {needsVerification ? "Mark Paid" : "Accept"}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  needsVerification
                                    ? onVerifyGCash(row.order_id, false)
                                    : onUpdateStatus(row.order_id, "Cancelled")
                                }
                                className="px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer"
                                style={{ background: "var(--blush)", color: "var(--blush-ink)", border: 0 }}
                              >
                                Reject
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </td>

                    <td className="py-2.5 px-2 text-center whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onOpenPackingSlip(toOrderObject(row))}
                        className="px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer whitespace-nowrap"
                        style={{ background: "var(--powder)", color: "var(--powder-ink)", border: 0 }}
                      >
                        Packing slip
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Private Payment Proof Modal (Authorized Admin Only) */}
      {proofOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="modern-modal-backdrop" onClick={() => setProofOrder(null)} />
          <div className="modern-modal-card p-6 max-w-md w-full z-10 space-y-4">
            <div className="flex items-center justify-between pb-3" style={{ borderBottom: "1px solid var(--line)" }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "var(--ink)" }}>
                  Private Payment Proof — {proofOrder.order_number}
                </h3>
                <p className="text-[11.5px] m-0 mt-0.5" style={{ color: "var(--muted)" }}>
                  {proofOrder.payment_method}
                  {proofOrder.payment_reference ? ` · Ref: ${proofOrder.payment_reference}` : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProofOrder(null)}
                className="px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer"
                style={{ background: "var(--bg)", color: "var(--muted)", border: "1px solid var(--line)" }}
              >
                Close
              </button>
            </div>
            {proofOrder.gcash_screenshot_url && (
              <img
                src={proofOrder.gcash_screenshot_url}
                alt={`Private payment proof for ${proofOrder.order_number}`}
                className="w-full max-h-[380px] object-contain rounded-xl bg-white"
                style={{ border: "1px solid var(--line)" }}
              />
            )}
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  onVerifyGCash(proofOrder.order_id, false);
                  setProofOrder(null);
                }}
                className="px-4 py-2 rounded-full text-[12px] font-bold cursor-pointer"
                style={{ background: "var(--blush)", color: "var(--blush-ink)", border: 0 }}
              >
                Reject
              </button>
              <button
                type="button"
                onClick={() => {
                  onVerifyGCash(proofOrder.order_id, true);
                  setProofOrder(null);
                }}
                className="px-4 py-2 rounded-full text-[12px] font-bold cursor-pointer"
                style={{ background: "var(--sage)", color: "var(--sage-ink)", border: 0 }}
              >
                Confirm &amp; Mark Paid
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
