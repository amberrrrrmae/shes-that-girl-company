import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { Download, Plus, RefreshCw, Send, Truck } from "lucide-react";
import { DamageRecord, InventoryMovement, Product } from "../../../types/database";
import {
  fetchSuperadminRestockNotes,
  readLocalRestockNotes,
  sendRestockAlertToSuperadmin,
  SuperadminRestockNote,
} from "../../../lib/superadminSupabase";
import {
  CheckIcon,
  InventoryIcon,
  OrdersIcon,
  SearchIcon,
  SecurityIcon,
} from "./AdminIcons";
import { BentoTile } from "./AdminTile";

interface AdminInventoryViewProps {
  products: Product[];
  movements: InventoryMovement[];
  damages: DamageRecord[];
  userName: string;
  userEmail?: string;
  onReceiveRestock: (productId: string, quantity: number, note: string) => void;
  onUpdateStock: (productId: string, unitsOnHand: number) => void;
  onLogDamage: (d: Omit<DamageRecord, "damage_id" | "created_at">) => void;
  onHqReplyDispatch?: (note: SuperadminRestockNote) => void;
  onExportSuccessToast?: () => void;
}

const STOCK_STATUS_COLORS = ["#2B6B47", "#7A5B0B", "#9C2A33"];

export const AdminInventoryView: React.FC<AdminInventoryViewProps> = ({
  products,
  movements,
  damages,
  userName,
  userEmail = "earlrtchrojas.poise@stg.ph",
  onReceiveRestock,
  onUpdateStock,
  onLogDamage,
  onHqReplyDispatch,
  onExportSuccessToast,
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [levelFilter, setLevelFilter] = useState<"ALL" | "in_stock" | "low_stock" | "out_of_stock">("ALL");

  // Adjust Stock Modal
  const [adjustTarget, setAdjustTarget] = useState<Product | null>(null);
  const [adjustMode, setAdjustMode] = useState<"add" | "set">("add");
  const [adjustQty, setAdjustQty] = useState<number>(10);
  const [adjustReason, setAdjustReason] = useState<string>("Atelier batch restock");

  // Report Damage Modal
  const [damageModalOpen, setDamageModalOpen] = useState(false);
  const [damageProdId, setDamageProdId] = useState<string>(products[0]?.product_id || "");
  const [damageQty, setDamageQty] = useState<number>(1);
  const [damageReason, setDamageReason] = useState<string>("Transit drop");
  const [damageNotes, setDamageNotes] = useState<string>("");

  // Suppliers & Superadmin HQ Restock state
  const lowOrFirstProduct = useMemo(() => {
    const low = products.find((p) => Number(p.units_on_hand || 0) < Math.max(12, Number(p.reorder_level || 12)));
    return low || products[0];
  }, [products]);
  const [restockProdId, setRestockProdId] = useState<string>(lowOrFirstProduct?.product_id || "");
  const [restockQty, setRestockQty] = useState<number>(50);
  const [restockMessage, setRestockMessage] = useState<string>("");
  const [restockNotes, setRestockNotes] = useState<SuperadminRestockNote[]>(() => readLocalRestockNotes());
  const [sendingRestock, setSendingRestock] = useState<boolean>(false);
  const [checkingReplies, setCheckingReplies] = useState<boolean>(false);
  const [restockFeedback, setRestockFeedback] = useState<string | null>(null);

  const dispatchUnnotifiedHqReplies = useCallback(
    (list: SuperadminRestockNote[]) => {
      if (!onHqReplyDispatch) return;
      try {
        const key = "poise_hq_reply_emailed_v1";
        const seen: string[] = JSON.parse(localStorage.getItem(key) || "[]");
        const nextSeen = [...seen];
        let added = false;
        list.forEach((n) => {
          if ((n.status === "Supplier Contacted" || n.status === "Cleared") && !nextSeen.includes(`${n.id}:${n.status}`)) {
            nextSeen.push(`${n.id}:${n.status}`);
            added = true;
            onHqReplyDispatch(n);
          }
        });
        if (added) {
          localStorage.setItem(key, JSON.stringify(nextSeen));
        }
      } catch {
        // non-blocking
      }
    },
    [onHqReplyDispatch]
  );

  const refreshHqNotes = useCallback(
    async (manual = false) => {
      if (manual) setCheckingReplies(true);
      try {
        const latest = await fetchSuperadminRestockNotes();
        setRestockNotes(latest);
        dispatchUnnotifiedHqReplies(latest);
        if (manual) {
          setRestockFeedback("Synced latest supplier status & clearances from Superadmin HQ.");
          setTimeout(() => setRestockFeedback(null), 4000);
        }
      } finally {
        if (manual) setCheckingReplies(false);
      }
    },
    [dispatchUnnotifiedHqReplies]
  );

  useEffect(() => {
    refreshHqNotes(false);
  }, [refreshHqNotes]);

  useEffect(() => {
    if (!restockProdId && lowOrFirstProduct?.product_id) {
      setRestockProdId(lowOrFirstProduct.product_id);
    }
  }, [lowOrFirstProduct, restockProdId]);

  const totalUnits = useMemo(
    () => products.reduce((s, p) => s + Number(p.units_on_hand || 0), 0),
    [products]
  );

  const stockCounts = useMemo(() => {
    let inStock = 0;
    let lowStock = 0;
    let outOfStock = 0;
    products.forEach((p) => {
      const qty = Number(p.units_on_hand || 0);
      const reorder = Math.max(12, Number(p.reorder_level || 12));
      if (qty === 0) outOfStock += 1;
      else if (qty < reorder) lowStock += 1;
      else inStock += 1;
    });
    return { inStock, lowStock, outOfStock };
  }, [products]);

  const statusChartData = useMemo(() => {
    const total = products.length || 1;
    return [
      {
        name: "In Stock",
        value: stockCounts.inStock,
        pct: Math.round((stockCounts.inStock / total) * 100),
      },
      {
        name: "Low Stock",
        value: stockCounts.lowStock,
        pct: Math.round((stockCounts.lowStock / total) * 100),
      },
      {
        name: "Out of Stock",
        value: stockCounts.outOfStock,
        pct: Math.round((stockCounts.outOfStock / total) * 100),
      },
    ];
  }, [stockCounts, products.length]);

  const categoryChartData = useMemo(() => {
    const map = new Map<string, number>();
    products.forEach((p) => {
      const cat = p.product_type || "Journal";
      map.set(cat, (map.get(cat) || 0) + Number(p.units_on_hand || 0));
    });
    return Array.from(map.entries())
      .map(([category, units]) => ({
        category: category.length > 14 ? `${category.slice(0, 12)}…` : category,
        fullCategory: category,
        units,
      }))
      .sort((a, b) => b.units - a.units);
  }, [products]);

  const allCategories = useMemo(
    () => Array.from(new Set(products.map((p) => p.product_type).filter(Boolean))).sort(),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return products.filter((p) => {
      if (q) {
        const hit =
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.product_type.toLowerCase().includes(q);
        if (!hit) return false;
      }
      if (categoryFilter !== "ALL" && p.product_type !== categoryFilter) return false;
      const qty = Number(p.units_on_hand || 0);
      const reorder = Math.max(12, Number(p.reorder_level || 12));
      if (levelFilter === "in_stock" && qty < reorder) return false;
      if (levelFilter === "low_stock" && (qty === 0 || qty >= reorder)) return false;
      if (levelFilter === "out_of_stock" && qty !== 0) return false;
      return true;
    });
  }, [products, searchTerm, categoryFilter, levelFilter]);

  const handleOpenAdjust = (p: Product) => {
    setAdjustTarget(p);
    setAdjustMode("add");
    setAdjustQty(10);
    setAdjustReason("Atelier batch restock");
  };

  const handleConfirmAdjust = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustTarget) return;
    if (adjustMode === "add" && adjustQty > 0) {
      onReceiveRestock(adjustTarget.product_id, adjustQty, adjustReason || "Manual restock");
    } else {
      const nextStock = adjustMode === "set" ? Math.max(0, adjustQty) : Math.max(0, adjustTarget.units_on_hand + adjustQty);
      const diff = nextStock - adjustTarget.units_on_hand;
      if (diff > 0) {
        onReceiveRestock(adjustTarget.product_id, diff, adjustReason || "Manual stock adjustment");
      } else {
        onUpdateStock(adjustTarget.product_id, nextStock);
      }
    }
    setAdjustTarget(null);
  };

  const handleSubmitDamage = (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = damageProdId || products[0]?.product_id;
    const prod = products.find((p) => p.product_id === targetId);
    if (!prod) return;
    const combinedReason = damageNotes.trim()
      ? `${damageReason} — ${damageNotes.trim()}`
      : damageReason;
    onLogDamage({
      organization_id: 2,
      product_id: prod.product_id,
      product_name: prod.name,
      sku: prod.sku,
      quantity: Math.max(1, Number(damageQty)),
      unit_cost: Math.round(prod.price * 0.5),
      total_loss: Math.round(prod.price * 0.5) * Math.max(1, Number(damageQty)),
      reason: combinedReason as DamageRecord["reason"],
      photo_url: prod.image_primary,
      logged_by: userName,
    });
    setDamageModalOpen(false);
    setDamageNotes("");
    setDamageQty(1);
  };

  const handleExportCsv = () => {
    const rows = [
      ["SKU", "Product", "Category", "Quantity On Hand", "Reorder Level", "Status", "Last Updated"],
      ...filteredProducts.map((p) => {
        const qty = Number(p.units_on_hand || 0);
        const reorder = Math.max(12, Number(p.reorder_level || 12));
        const st = qty === 0 ? "Out of Stock" : qty < reorder ? "Low Stock" : "In Stock";
        return [
          `"${p.sku}"`,
          `"${p.name.replace(/"/g, '""')}"`,
          `"${p.product_type}"`,
          qty,
          reorder,
          `"${st}"`,
          `"${(p.updated_at || p.created_at || "").slice(0, 19)}"`,
        ];
      }),
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "poise-inventory-stock.csv";
    a.click();
    URL.revokeObjectURL(url);
    onExportSuccessToast?.();
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="head" style={{ marginTop: 12 }}>
        <div>
          <small>Live Supabase Warehouse &amp; Ledger</small>
          <h1>
            Inventory &amp; <span>Stock</span>
          </h1>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="h-9 px-4 rounded-full text-[12.5px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
          style={{ background: "var(--card)", color: "var(--ink)", border: "1px solid var(--line)" }}
        >
          <Download className="w-4 h-4" />
          <span>Export Stock CSV</span>
        </button>
      </div>

      {/* Row 1: 4 Cards (Total units, Products in stock, Low stock, Out of stock) */}
      <div className="bento" style={{ marginTop: 0 }}>
        <div className="tile t-wine">
          <div className="row">
            <span className="chip">
              <InventoryIcon />
            </span>
          </div>
          <div className="lbl">Total units</div>
          <div className="val num">{totalUnits.toLocaleString()}</div>
        </div>

        <BentoTile
          tone="sage"
          icon={<CheckIcon />}
          label="Products in stock"
          value={stockCounts.inStock}
        />

        <BentoTile
          tone="butter"
          icon={<OrdersIcon />}
          label="Low stock"
          value={stockCounts.lowStock}
        />

        <BentoTile
          tone="blush"
          icon={<SecurityIcon />}
          label="Out of stock"
          value={stockCounts.outOfStock}
        />
      </div>

      {/* Row 2: Stock Status (Circular Donut) + Units on Hand by Category (Column Chart) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 tile flex flex-col justify-between">
          <div>
            <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, letterSpacing: "-0.025em" }}>
              Stock status on display
            </h3>
            <p style={{ margin: "2px 0 8px", fontSize: 12.5, color: "var(--muted)" }}>
              In stock vs low stock vs out of stock
            </p>
            <div className="h-[180px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusChartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={72}
                    paddingAngle={2}
                  >
                    {statusChartData.map((entry, idx) => (
                      <Cell key={entry.name} fill={STOCK_STATUS_COLORS[idx % STOCK_STATUS_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: any) => [`${v} products`, "Count"]} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="space-y-1.5 mt-2">
            {statusChartData.map((s, idx) => (
              <div key={s.name} className="flex items-center justify-between text-[12px]">
                <span className="flex items-center gap-2" style={{ color: "var(--muted)" }}>
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ background: STOCK_STATUS_COLORS[idx] }}
                  />
                  <span>{s.name}</span>
                </span>
                <span className="font-bold num">
                  {s.value} ({s.pct}%)
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-8 tile">
          <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, letterSpacing: "-0.025em" }}>
            Units on hand by category
          </h3>
          <p style={{ margin: "2px 0 14px", fontSize: 12.5, color: "var(--muted)" }}>
            Physical stock distribution across atelier product categories
          </p>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryChartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
                <XAxis dataKey="category" tick={{ fontSize: 11, fill: "var(--faint)" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "var(--faint)" }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v: any) => [`${Number(v).toLocaleString()} units`, "Units on Hand"]} />
                <Bar dataKey="units" fill="#5B0F15" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 3: Search Left + Category & Stock Level Filters Right + Continuous Products Table */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="catalog-search" style={{ maxWidth: 380 }}>
            <SearchIcon />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search products or SKU…"
              aria-label="Search inventory products"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
              className="h-9 px-3 rounded-full text-[12px] font-semibold cursor-pointer"
              style={{ background: "var(--card)", border: "1px solid var(--line)", color: "var(--ink)" }}
            >
              <option value="ALL">All Categories</option>
              {allCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value as any)}
              aria-label="Filter by stock level"
              className="h-9 px-3 rounded-full text-[12px] font-semibold cursor-pointer"
              style={{ background: "var(--card)", border: "1px solid var(--line)", color: "var(--ink)" }}
            >
              <option value="ALL">All Stock Levels</option>
              <option value="in_stock">In Stock</option>
              <option value="low_stock">Low Stock</option>
              <option value="out_of_stock">Out of Stock</option>
            </select>
          </div>
        </div>

        <div className="tile" style={{ padding: 0, overflow: "hidden" }}>
          <div className="w-full overflow-x-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr
                  style={{
                    borderBottom: "1px solid var(--line)",
                    background: "var(--bg)",
                    color: "var(--faint)",
                    fontSize: 11,
                    fontWeight: 700,
                    textTransform: "uppercase",
                    letterSpacing: "0.06em",
                  }}
                >
                  <th className="py-3 pl-4 pr-2">Products</th>
                  <th className="py-3 px-2">Category</th>
                  <th className="py-3 px-2">Quantity on Hand</th>
                  <th className="py-3 px-2">Last Updated</th>
                  <th className="py-3 px-2">Status</th>
                  <th className="py-3 pl-2 pr-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((p) => {
                  const qty = Number(p.units_on_hand || 0);
                  const reorder = Math.max(12, Number(p.reorder_level || 12));
                  const statusLabel = qty === 0 ? "Out of Stock" : qty < reorder ? "Low Stock" : "In Stock";
                  const statusStyle =
                    qty === 0
                      ? { background: "var(--blush)", color: "var(--blush-ink)" }
                      : qty < reorder
                      ? { background: "var(--butter)", color: "var(--butter-ink)" }
                      : { background: "var(--sage)", color: "var(--sage-ink)" };
                  const updatedStr = p.updated_at || p.created_at
                    ? new Date(p.updated_at || p.created_at).toLocaleString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : "Synced";

                  return (
                    <tr key={p.product_id} style={{ borderBottom: "1px solid var(--line)", fontSize: 12.5 }}>
                      <td className="py-2.5 pl-4 pr-2 flex items-center gap-2.5">
                        <img
                          src={p.image_primary}
                          alt={p.name}
                          className="w-9 h-10 object-contain rounded-lg p-0.5 shrink-0"
                          style={{ background: "var(--bg)", border: "1px solid var(--line)" }}
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-[12.5px] truncate max-w-[180px]" style={{ color: "var(--ink)" }}>
                            {p.name}
                          </div>
                          <span className="font-mono text-[10.5px]" style={{ color: "var(--faint)" }}>
                            {p.sku}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-[11.5px] font-semibold whitespace-nowrap" style={{ color: "var(--powder-ink)" }}>
                        {p.product_type}
                      </td>
                      <td className="py-2.5 px-2 num font-bold text-[13px]">{qty}</td>
                      <td className="py-2.5 px-2 num text-[11.5px] whitespace-nowrap" style={{ color: "var(--faint)" }}>
                        {updatedStr}
                      </td>
                      <td className="py-2.5 px-2 whitespace-nowrap">
                        <span
                          className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap"
                          style={statusStyle}
                        >
                          {statusLabel}
                        </span>
                      </td>
                      <td className="py-2.5 pl-2 pr-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleOpenAdjust(p)}
                          className="px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer whitespace-nowrap"
                          style={{ background: "var(--powder)", color: "var(--powder-ink)", border: 0 }}
                        >
                          Adjust stock
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Row 4: Inventory Movement Ledger + Damages Logged */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 tile">
          <div className="row mb-3">
            <div>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, letterSpacing: "-0.025em" }}>
                Inventory Movement Ledger ({movements.length})
              </h3>
              <p style={{ margin: 0, fontSize: 12.5, color: "var(--muted)" }}>
                Restocks, sales deductions, returns &amp; manual adjustments
              </p>
            </div>
          </div>

          {movements.length === 0 ? (
            <p className="text-[12.5px]" style={{ color: "var(--faint)" }}>
              No movements recorded yet.
            </p>
          ) : (
            <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
              {movements.slice(0, 40).map((m) => (
                <div
                  key={m.movement_id}
                  className="p-3 rounded-2xl flex items-center justify-between gap-3"
                  style={{ background: "var(--bg)" }}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase"
                        style={{ background: "var(--powder)", color: "var(--powder-ink)" }}
                      >
                        {m.type}
                      </span>
                      <span className="text-[12.5px] font-bold truncate" style={{ color: "var(--ink)" }}>
                        {m.product_name}
                      </span>
                    </div>
                    <div className="text-[11px] mt-0.5" style={{ color: "var(--faint)" }}>
                      {m.reason || "Adjustment"} · {m.user_name} ·{" "}
                      {new Date(m.created_at).toLocaleString("en-US", {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </div>
                  </div>
                  <div className="text-right shrink-0 num">
                    <div
                      className="text-[13px] font-extrabold"
                      style={{ color: m.quantity >= 0 ? "var(--sage-ink)" : "var(--blush-ink)" }}
                    >
                      {m.quantity > 0 ? `+${m.quantity}` : m.quantity}
                    </div>
                    <div className="text-[11px]" style={{ color: "var(--faint)" }}>
                      {m.stock_before} → {m.stock_after}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Damages Logged with Report Damage CTA & Timestamp */}
        <div className="lg:col-span-6 tile">
          <div className="row mb-3">
            <div>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, letterSpacing: "-0.025em" }}>
                Damages logged ({damages.length})
              </h3>
              <p style={{ margin: 0, fontSize: 12.5, color: "var(--muted)" }}>
                Report damaged units with incident details &amp; timestamps
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setDamageProdId(products[0]?.product_id || "");
                setDamageModalOpen(true);
              }}
              className="h-9 px-4 rounded-full text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              style={{ background: "var(--wine)", color: "var(--cream)", border: 0 }}
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span>Report Damage</span>
            </button>
          </div>

          <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
            {damages.map((d) => (
              <div
                key={d.damage_id}
                className="p-3 rounded-2xl flex items-start justify-between gap-3"
                style={{ background: "var(--bg)" }}
              >
                <div className="min-w-0">
                  <div className="text-[13px] font-bold truncate" style={{ color: "var(--ink)" }}>
                    {d.product_name}{" "}
                    <span className="font-mono text-[11px] font-normal" style={{ color: "var(--faint)" }}>
                      ({d.sku})
                    </span>
                  </div>
                  <div className="text-[12px] font-medium mt-0.5" style={{ color: "var(--muted)" }}>
                    {d.reason}
                  </div>
                  <div className="text-[11px] mt-0.5 num" style={{ color: "var(--faint)" }}>
                    By {d.logged_by} ·{" "}
                    {new Date(d.created_at).toLocaleString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </div>
                </div>
                <div className="text-right shrink-0 num">
                  <span
                    className="inline-block px-2 py-0.5 rounded-full text-[11px] font-bold"
                    style={{ background: "var(--blush)", color: "var(--blush-ink)" }}
                  >
                    −{d.quantity} units
                  </span>
                  <div className="text-[11px] mt-1 font-semibold" style={{ color: "var(--muted)" }}>
                    ₱{Number(d.total_loss).toLocaleString()} loss
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 5: Suppliers & Superadmin HQ Restock Dispatch */}
      <div className="tile p-6 mb-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div className="flex items-start gap-3">
            <div
              className="w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0 mt-0.5"
              style={{ background: "var(--wine)", color: "var(--cream)" }}
            >
              <Truck className="w-4 h-4" />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "var(--ink)" }}>
                Suppliers & Superadmin HQ Restock ({restockNotes.length})
              </h3>
              <p className="mt-0.5 mb-0 text-[12px]" style={{ color: "var(--muted)" }}>
                Notify Superadmin HQ when stock is low or out of stock to coordinate supplier POs. HQ clearances notify back in System Email Outbox.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={checkingReplies}
            onClick={() => refreshHqNotes(true)}
            className="h-9 px-4 rounded-full text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center transition-opacity disabled:opacity-60"
            style={{ background: "var(--bg)", color: "var(--ink)", border: "1px solid var(--line)" }}
          >
            <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${checkingReplies ? "animate-spin" : ""}`} />
            <span>Check HQ Replies</span>
          </button>
        </div>

        {/* Compose & Send Restock Alert to Superadmin HQ */}
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const target = products.find((p) => p.product_id === restockProdId) || lowOrFirstProduct;
            if (!target || sendingRestock) return;
            setSendingRestock(true);
            try {
              const qtyNeeded = Math.max(1, Number(restockQty) || 50);
              const noteText =
                restockMessage.trim() ||
                `Only ${target.units_on_hand} units left (${target.sku}). Please coordinate ${qtyNeeded} pcs restock with supplier.`;
              const created = await sendRestockAlertToSuperadmin({
                product: target,
                qtyNeeded,
                message: noteText,
                senderEmail: userEmail,
              });
              setRestockNotes((prev) => [created, ...prev.filter((n) => n.id !== created.id)]);
              setRestockMessage("");
              setRestockFeedback(`Sent restock alert for ${target.name} (+${qtyNeeded} pcs) to Superadmin HQ.`);
              setTimeout(() => setRestockFeedback(null), 5000);
            } finally {
              setSendingRestock(false);
            }
          }}
          className="p-5 rounded-2xl mb-5 space-y-4"
          style={{ background: "var(--bg)", border: "1px solid var(--line)" }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
            <div className="sm:col-span-9">
              <label className="block text-[11px] font-bold uppercase tracking-wider mb-1.5" style={{ color: "var(--muted)" }}>
                Product to Restock
              </label>
              <select
                value={restockProdId}
                onChange={(e) => setRestockProdId(e.target.value)}
                className="w-full h-10 px-3.5 rounded-xl text-[13px] font-semibold outline-none"
                style={{ background: "var(--card)", color: "var(--ink)", border: "1px solid var(--line)" }}
              >
                {products.map((p) => (
                  <option key={p.product_id} value={p.product_id}>
                    {p.name} ({p.units_on_hand} in stock)
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-3">
              <label className="block text-[11px] font-bold uppercase tracking-wider mb-1.5" style={{ color: "var(--muted)" }}>
                Need Qty (pcs)
              </label>
              <input
                type="number"
                min={1}
                value={restockQty}
                onChange={(e) => setRestockQty(Math.max(1, Number(e.target.value) || 1))}
                className="w-full h-10 px-3.5 rounded-xl text-[13px] font-bold num outline-none"
                style={{ background: "var(--card)", color: "var(--ink)", border: "1px solid var(--line)" }}
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider mb-1.5" style={{ color: "var(--muted)" }}>
              Supplier Note for Superadmin HQ
            </label>
            <textarea
              rows={3}
              value={restockMessage}
              onChange={(e) => setRestockMessage(e.target.value)}
              placeholder="Write supplier details, stock urgency, and batch instructions (e.g. Only 9 units left before weekend pop-up. Please coordinate 50 pcs restock with supplier)..."
              className="w-full p-3.5 rounded-xl text-[13px] leading-relaxed resize-y min-h-[88px] outline-none"
              style={{ background: "var(--card)", color: "var(--ink)", border: "1px solid var(--line)" }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-[11.5px]" style={{ color: "var(--muted)" }}>
              Dispatches live to Superadmin HQ & tracks supplier PO clearance in System Email Outbox.
            </span>
            <button
              type="submit"
              disabled={sendingRestock || products.length === 0}
              className="h-9 px-5 rounded-full text-[12.5px] font-bold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0 transition-opacity disabled:opacity-60"
              style={{ background: "var(--wine)", color: "var(--cream)", border: 0 }}
            >
              <Send className="w-3.5 h-3.5 shrink-0" />
              <span>{sendingRestock ? "Sending…" : "Notify"}</span>
            </button>
          </div>
        </form>

        {restockFeedback && (
          <div
            className="mb-4 px-3.5 py-2.5 rounded-xl text-[12px] font-semibold"
            style={{ background: "var(--sage)", color: "var(--sage-ink)" }}
          >
            {restockFeedback}
          </div>
        )}

        {/* Restock Notes Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {restockNotes.length === 0 && (
            <div className="col-span-full py-6 text-center text-[12.5px]" style={{ color: "var(--muted)" }}>
              No supplier restock notes sent to Superadmin HQ yet.
            </div>
          )}
          {restockNotes.map((n) => {
            const pillStyle =
              n.status === "Cleared"
                ? { background: "var(--sage)", color: "var(--sage-ink)" }
                : n.status === "Supplier Contacted"
                ? { background: "var(--powder)", color: "var(--powder-ink)" }
                : { background: "var(--butter)", color: "var(--butter-ink)" };
            const dateLabel = n.created_at
              ? n.created_at.replace("T", " ").slice(0, 19)
              : "";
            return (
              <div
                key={n.id}
                className="p-4 rounded-xl flex flex-col justify-between gap-3"
                style={{ background: "var(--card)", border: "1px solid var(--line)" }}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span
                      className="px-2.5 py-0.5 rounded-full text-[11px] font-bold"
                      style={{ background: "var(--powder)", color: "var(--powder-ink)" }}
                    >
                      {n.org || "Poise on Paper"}
                    </span>
                    <span
                      className="px-2.5 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap"
                      style={pillStyle}
                    >
                      {n.status}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-2 mb-2">
                    <div className="font-bold text-[14px] truncate" style={{ color: "var(--ink)" }}>
                      {n.product_name}
                    </div>
                    <span className="text-[12px] font-extrabold whitespace-nowrap shrink-0" style={{ color: "var(--wine)" }}>
                      Need +{n.qty_needed} pcs
                    </span>
                  </div>
                  <div
                    className="p-3 rounded-lg text-[12px] leading-relaxed"
                    style={{ background: "var(--bg)", color: "var(--ink)" }}
                  >
                    “{n.message}”
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono pt-1" style={{ color: "var(--muted)" }}>
                  <span className="truncate">From: {n.sender_email}</span>
                  <span className="shrink-0">{dateLabel}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Animated Adjust Stock Modal */}
      {adjustTarget && (
        <div className="fixed inset-0 z-50 overflow-y-auto p-4 flex justify-center items-center">
          <div className="modern-modal-backdrop" onClick={() => setAdjustTarget(null)} />
          <div className="modern-modal-card p-6 sm:p-7 max-w-md w-full z-10 space-y-4">
            <div className="flex items-center justify-between pb-3" style={{ borderBottom: "1px solid var(--line)" }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 19, fontWeight: 800, color: "var(--ink)" }}>
                  Adjust Stock
                </h3>
                <p className="text-[12px] mt-0.5" style={{ color: "var(--muted)" }}>
                  {adjustTarget.name} ({adjustTarget.sku}) · Currently {adjustTarget.units_on_hand} units
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAdjustTarget(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold cursor-pointer"
                style={{ background: "var(--bg)", color: "var(--muted)", border: 0 }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleConfirmAdjust} className="space-y-3.5 text-xs">
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider block mb-1.5" style={{ color: "var(--faint)" }}>
                  Adjustment Type
                </label>
                <select
                  value={adjustMode}
                  onChange={(e) => setAdjustMode(e.target.value as "add" | "set")}
                  className="modern-field cursor-pointer"
                >
                  <option value="add">Add incoming units (+Restock)</option>
                  <option value="set">Set exact physical count</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider block mb-1.5" style={{ color: "var(--faint)" }}>
                  {adjustMode === "add" ? "Units to Add" : "New Exact Quantity"}
                </label>
                <input
                  type="number"
                  required
                  min={adjustMode === "add" ? 1 : 0}
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(Number(e.target.value))}
                  className="modern-field num"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider block mb-1.5" style={{ color: "var(--faint)" }}>
                  Reason / Note
                </label>
                <input
                  type="text"
                  required
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  className="modern-field"
                />
              </div>

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setAdjustTarget(null)}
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
                  Save Stock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Animated Report Damage Modal */}
      {damageModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto p-4 flex justify-center items-center">
          <div className="modern-modal-backdrop" onClick={() => setDamageModalOpen(false)} />
          <div className="modern-modal-card p-6 sm:p-7 max-w-md w-full z-10 space-y-4">
            <div className="flex items-center justify-between pb-3" style={{ borderBottom: "1px solid var(--line)" }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 19, fontWeight: 800, color: "var(--ink)" }}>
                  Report Damage
                </h3>
                <p className="text-[12px] mt-0.5" style={{ color: "var(--muted)" }}>
                  Log damaged product, incident details &amp; auto-deduct stock.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDamageModalOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold cursor-pointer"
                style={{ background: "var(--bg)", color: "var(--muted)", border: 0 }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitDamage} className="space-y-3.5 text-xs">
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider block mb-1.5" style={{ color: "var(--faint)" }}>
                  Select Product
                </label>
                <select
                  value={damageProdId}
                  onChange={(e) => setDamageProdId(e.target.value)}
                  className="modern-field cursor-pointer"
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
                  <label className="text-[11px] font-bold uppercase tracking-wider block mb-1.5" style={{ color: "var(--faint)" }}>
                    Quantity Damaged
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={damageQty}
                    onChange={(e) => setDamageQty(Number(e.target.value))}
                    className="modern-field num"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider block mb-1.5" style={{ color: "var(--faint)" }}>
                    Incident Type
                  </label>
                  <select
                    value={damageReason}
                    onChange={(e) => setDamageReason(e.target.value)}
                    className="modern-field cursor-pointer"
                  >
                    <option value="Transit drop">Transit drop</option>
                    <option value="Scratched leather">Scratched leather</option>
                    <option value="Warehouse water damage">Warehouse water damage</option>
                    <option value="Defective charm">Defective charm</option>
                    <option value="Cover tear">Cover tear</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider block mb-1.5" style={{ color: "var(--faint)" }}>
                  What happened?
                </label>
                <textarea
                  rows={2}
                  placeholder="Describe the incident or handling issue…"
                  value={damageNotes}
                  onChange={(e) => setDamageNotes(e.target.value)}
                  className="modern-field"
                />
              </div>

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setDamageModalOpen(false)}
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
                  Log &amp; Deduct Stock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
