import React, { useMemo, useState } from "react";
import { Customer } from "../../../types/database";
import { SearchIcon } from "./AdminIcons";

interface AdminCustomersViewProps {
  customers: Customer[];
  balanceCap: number;
  onAdjustPoints: (customerId: string, pointsDelta: number, reason: string) => void;
}

const getTierBadgeStyle = (tier?: string): React.CSSProperties => {
  switch (tier) {
    case "VIP Bloom":
      return { background: "var(--wine)", color: "var(--cream)" };
    case "Gold Petal":
      return { background: "var(--butter)", color: "var(--butter-ink)" };
    case "Silver Petal":
      return { background: "var(--powder)", color: "var(--powder-ink)" };
    case "Bronze Petal":
      return { background: "var(--blush)", color: "var(--blush-ink)" };
    default:
      return { background: "var(--bg)", color: "var(--muted)", border: "1px solid var(--line)" };
  }
};

const formatLocation = (c: Customer) =>
  [c.city, c.province].map((s) => (s || "").trim()).filter(Boolean).join(", ") || "—";

const formatFullAddress = (c: Customer) =>
  [c.street_address, c.city, c.province, c.region]
    .map((s) => (s || "").trim())
    .filter(Boolean)
    .join(", ") || "—";

export const AdminCustomersView: React.FC<AdminCustomersViewProps> = ({
  customers,
  balanceCap,
  onAdjustPoints,
}) => {
  const [loyaltySearch, setLoyaltySearch] = useState("");
  const [accountsSearch, setAccountsSearch] = useState("");
  const [pointsDraft, setPointsDraft] = useState<Record<string, number>>({});

  const filteredLoyalty = useMemo(() => {
    const q = loyaltySearch.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter((c) => {
      const loc = formatLocation(c).toLowerCase();
      return (
        c.full_name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        loc.includes(q) ||
        (c.tier || "").toLowerCase().includes(q) ||
        (c.segment || "").toLowerCase().includes(q)
      );
    });
  }, [customers, loyaltySearch]);

  const filteredAccounts = useMemo(() => {
    const q = accountsSearch.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter((c) => {
      const addr = formatFullAddress(c).toLowerCase();
      return (
        c.full_name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        (c.phone || "").toLowerCase().includes(q) ||
        addr.includes(q) ||
        (c.tier || "").toLowerCase().includes(q) ||
        (c.segment === "VIP" ? "vip bloom" : "regular").includes(q)
      );
    });
  }, [customers, accountsSearch]);

  return (
    <div className="space-y-6">
      {/* Clean Page Header */}
      <div className="head" style={{ marginTop: 12 }}>
        <div>
          <h1>Customers</h1>
        </div>
      </div>

      {/* Section 1: Customers Loyalty & Spend Directory */}
      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="catalog-search" style={{ maxWidth: 380 }}>
            <SearchIcon />
            <input
              type="text"
              value={loyaltySearch}
              onChange={(e) => setLoyaltySearch(e.target.value)}
              placeholder="Search customer, location, tier, points…"
              aria-label="Search customer loyalty directory"
            />
          </div>
          <span className="text-[12px] font-semibold num" style={{ color: "var(--muted)" }}>
            {filteredLoyalty.length} {filteredLoyalty.length === 1 ? "customer" : "customers"}
          </span>
        </div>

        <div className="tile" style={{ padding: 0, overflow: "hidden" }}>
          <div className="w-full overflow-x-hidden">
            <table className="w-full table-fixed text-left border-collapse">
              <thead>
                <tr
                  className="text-[10px] uppercase tracking-[0.05em] font-bold"
                  style={{
                    background: "var(--bg)",
                    color: "var(--faint)",
                    borderBottom: "1px solid var(--line)",
                  }}
                >
                  <th className="py-2.5 pl-3.5 pr-2 w-[21%]">Customer</th>
                  <th className="py-2.5 px-2 w-[16%]">Location</th>
                  <th className="py-2.5 px-2 w-[17%]">Tier / Segment</th>
                  <th className="py-2.5 px-2 w-[14%]">Spend / Orders</th>
                  <th className="py-2.5 px-2 w-[12%]">Points</th>
                  <th className="py-2.5 pl-2 pr-3.5 text-right w-[20%]">Adjust Points</th>
                </tr>
              </thead>
              <tbody>
                {filteredLoyalty.map((c) => {
                  const draft = pointsDraft[c.customer_id] ?? 20;
                  const orderLabel = c.order_count === 1 ? "order" : "orders";
                  const locText = formatLocation(c);
                  return (
                    <tr
                      key={c.customer_id}
                      className="transition-colors hover:bg-[var(--bg)]/55"
                      style={{ borderBottom: "1px solid var(--line)" }}
                    >
                      <td className="py-2.5 pl-3.5 pr-2">
                        <div
                          className="text-[12px] font-semibold truncate"
                          style={{ color: "var(--ink)" }}
                          title={c.full_name}
                        >
                          {c.full_name}
                        </div>
                        <div
                          className="text-[10.5px] truncate"
                          style={{ color: "var(--faint)" }}
                          title={c.email}
                        >
                          {c.email}
                        </div>
                      </td>

                      <td
                        className="py-2.5 px-2 text-[11.5px] truncate"
                        style={{ color: "var(--muted)" }}
                        title={locText}
                      >
                        {locText}
                      </td>

                      <td className="py-2.5 px-2 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1 whitespace-nowrap">
                          <span
                            className="inline-flex items-center px-2 py-0.5 rounded-full text-[10.5px] font-bold whitespace-nowrap"
                            style={getTierBadgeStyle(c.tier)}
                          >
                            {c.tier || "Regular"}
                          </span>
                          <span
                            className="text-[11px] font-medium whitespace-nowrap"
                            style={{ color: "var(--muted)" }}
                          >
                            {c.segment}
                          </span>
                        </div>
                      </td>

                      <td
                        className="py-2.5 px-2 text-[11.5px] num whitespace-nowrap truncate"
                        style={{ color: "var(--ink)" }}
                        title={`₱${c.total_spent.toLocaleString()} (${c.order_count} ${orderLabel})`}
                      >
                        ₱{c.total_spent.toLocaleString()} ({c.order_count} {orderLabel})
                      </td>

                      <td
                        className="py-2.5 px-2 text-[11.5px] font-bold num whitespace-nowrap"
                        style={{ color: "var(--powder-ink)" }}
                      >
                        {c.points_balance} / {balanceCap} pts
                      </td>

                      <td className="py-2.5 pl-2 pr-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5 whitespace-nowrap">
                          <input
                            type="number"
                            aria-label={`Adjust points for ${c.full_name}`}
                            value={draft}
                            onChange={(e) =>
                              setPointsDraft((prev) => ({
                                ...prev,
                                [c.customer_id]: Number(e.target.value),
                              }))
                            }
                            className="w-16 h-8 px-2.5 rounded-full text-[12.5px] font-bold num text-center [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                            style={{
                              background: "var(--bg)",
                              border: "1px solid var(--line-strong)",
                              color: "var(--ink)",
                            }}
                          />
                          <button
                            type="button"
                            onClick={() =>
                              onAdjustPoints(
                                c.customer_id,
                                draft,
                                "Manager manual loyalty adjustment"
                              )
                            }
                            className="h-8 px-3 rounded-full text-[11.5px] font-bold cursor-pointer transition-opacity hover:opacity-90 whitespace-nowrap"
                            style={{ background: "var(--wine)", color: "var(--cream)", border: 0 }}
                          >
                            Apply
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredLoyalty.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-8 text-center text-[13px]"
                      style={{ color: "var(--muted)" }}
                    >
                      No customers match that search.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Section 2: All Customer Accounts Directory */}
      <section className="space-y-3 pt-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div style={{ fontSize: "17px", lineHeight: 1.25, fontWeight: 700, color: "var(--ink)" }}>
            Customer Accounts Directory
          </div>

          <div className="catalog-search" style={{ maxWidth: 340 }}>
            <SearchIcon />
            <input
              type="text"
              value={accountsSearch}
              onChange={(e) => setAccountsSearch(e.target.value)}
              placeholder="Search customer name…"
              aria-label="Search customer accounts by name"
            />
          </div>
        </div>

        <div className="tile" style={{ padding: 0, overflow: "hidden" }}>
          <div className="w-full overflow-x-hidden">
            <table className="w-full table-fixed text-left border-collapse">
              <thead>
                <tr
                  className="text-[10px] uppercase tracking-[0.05em] font-bold"
                  style={{
                    background: "var(--bg)",
                    color: "var(--faint)",
                    borderBottom: "1px solid var(--line)",
                  }}
                >
                  <th className="py-2.5 pl-3.5 pr-2 w-[17%]">Name</th>
                  <th className="py-2.5 px-2 w-[22%]">Email</th>
                  <th className="py-2.5 px-2 w-[15%]">Phone Number</th>
                  <th className="py-2.5 px-2 w-[25%]">Address</th>
                  <th className="py-2.5 pl-2 pr-3.5 text-right w-[21%]">Tier / Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredAccounts.map((c) => {
                  const isVipBloom = c.tier === "VIP Bloom";
                  const accountType = isVipBloom || c.segment === "VIP" ? "VIP Bloom" : "Regular";
                  const fullAddr = formatFullAddress(c);
                  return (
                    <tr
                      key={`acct-${c.customer_id}`}
                      className="transition-colors hover:bg-[var(--bg)]/55"
                      style={{ borderBottom: "1px solid var(--line)" }}
                    >
                      <td
                        className="py-2.5 pl-3.5 pr-2 text-[12px] font-semibold truncate"
                        style={{ color: "var(--ink)" }}
                        title={c.full_name}
                      >
                        {c.full_name}
                      </td>
                      <td
                        className="py-2.5 px-2 text-[11.5px] truncate"
                        style={{ color: "var(--muted)" }}
                        title={c.email}
                      >
                        {c.email}
                      </td>
                      <td
                        className="py-2.5 px-2 text-[11.5px] num whitespace-nowrap truncate"
                        style={{ color: "var(--ink)" }}
                        title={c.phone || "—"}
                      >
                        {c.phone || "—"}
                      </td>
                      <td
                        className="py-2.5 px-2 text-[11.5px] truncate"
                        style={{ color: "var(--muted)" }}
                        title={fullAddr}
                      >
                        {fullAddr}
                      </td>
                      <td className="py-2.5 pl-2 pr-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1 whitespace-nowrap">
                          {!isVipBloom && (
                            <span
                              className="inline-flex items-center px-2 py-0.5 rounded-full text-[10.5px] font-semibold whitespace-nowrap"
                              style={{
                                background: "var(--bg)",
                                color: "var(--muted)",
                                border: "1px solid var(--line)",
                              }}
                            >
                              {accountType}
                            </span>
                          )}
                          <span
                            className="inline-flex items-center px-2 py-0.5 rounded-full text-[10.5px] font-bold whitespace-nowrap"
                            style={getTierBadgeStyle(c.tier)}
                          >
                            {c.tier || "Regular"}
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredAccounts.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-8 text-center text-[13px]"
                      style={{ color: "var(--muted)" }}
                    >
                      No customer accounts found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
};
