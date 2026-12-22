import React, { useMemo, useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from "recharts";
import {
  ArrowLeftRight,
  ArrowUp,
  ArrowDown,
  Download,
  RotateCcw,
  X,
} from "lucide-react";
import { Customer, Order, Product, ReturnRequest } from "../../../types/database";
import { PH_REGIONS } from "../../../data/phRegions";
import { buildThreeYearArchive } from "../../../data/historicalArchive";

interface AdminAnalyticsViewProps {
  orders: Order[];
  products: Product[];
  customers: Customer[];
  returns: ReturnRequest[];
  onExportToast?: (msg: string) => void;
}

type CubeDimKey =
  | "time_year"
  | "time_quarter"
  | "time_month"
  | "time_day"
  | "product_category"
  | "product_name"
  | "location_region"
  | "location_city"
  | "customer_segment"
  | "payment_method";

type CubeMeasureKey =
  | "net_sales"
  | "gross_sales"
  | "net_profit"
  | "transactions"
  | "units_sold"
  | "aov"
  | "return_rate";

type TimeLevel = "year" | "quarter" | "month" | "day";
type ProductLevel = "category" | "product";
type GeoLevel = "region" | "city";

interface FactLine {
  order_id: string;
  order_number: string;
  date_str: string;
  year: string;
  quarter: string;
  month: string;
  day: string;
  region: string;
  city: string;
  category: string;
  product: string;
  segment: string;
  payment: string;
  units: number;
  gross: number;
  net: number;
  profit: number;
  is_returned: boolean;
}

const DIM_OPTIONS: { value: CubeDimKey; label: string }[] = [
  { value: "time_quarter", label: "Time · quarter" },
  { value: "time_year", label: "Time · year" },
  { value: "time_month", label: "Time · month" },
  { value: "time_day", label: "Time · day" },
  { value: "product_category", label: "Product · category" },
  { value: "product_name", label: "Product · product" },
  { value: "location_region", label: "Location · region" },
  { value: "location_city", label: "Location · city" },
  { value: "customer_segment", label: "Customer · segment" },
  { value: "payment_method", label: "Payment Method" },
];

const MEASURE_OPTIONS: { value: CubeMeasureKey; label: string }[] = [
  { value: "net_sales", label: "Net Sales (₱)" },
  { value: "gross_sales", label: "Gross Sales (₱)" },
  { value: "net_profit", label: "Net Profit (₱)" },
  { value: "transactions", label: "Transactions" },
  { value: "units_sold", label: "Units Sold" },
  { value: "aov", label: "Avg Order Value (₱)" },
  { value: "return_rate", label: "Return Rate (%)" },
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

const getDimLabel = (k: CubeDimKey) => DIM_OPTIONS.find((d) => d.value === k)?.label || k;

const getFactDimValue = (r: FactLine, dim: CubeDimKey): string => {
  switch (dim) {
    case "time_year":
      return r.year;
    case "time_quarter":
      return r.quarter;
    case "time_month":
      return r.month;
    case "time_day":
      return r.day;
    case "product_category":
      return r.category;
    case "product_name":
      return r.product;
    case "location_region":
      return r.region;
    case "location_city":
      return r.city;
    case "customer_segment":
      return r.segment;
    case "payment_method":
      return r.payment;
  }
};

export const AdminAnalyticsView: React.FC<AdminAnalyticsViewProps> = ({
  orders,
  products,
  customers,
  returns,
  onExportToast,
}) => {
  // OLAP Dimensions & Measure (Defaults per spec: Rows = Time·Quarter, Cols = Product·Category, Measure = Net Sales)
  const [rowDim, setRowDim] = useState<CubeDimKey>("time_quarter");
  const [colDim, setColDim] = useState<CubeDimKey>("product_category");
  const [measure, setMeasure] = useState<CubeMeasureKey>("net_sales");

  // Dimension hierarchy trackers for Roll-up / Drill-down
  const [timeLevel, setTimeLevel] = useState<TimeLevel>("quarter");
  const [productLevel, setProductLevel] = useState<ProductLevel>("category");
  const [geoLevel, setGeoLevel] = useState<GeoLevel>("region");

  // Slice / Dice state (empty array = "All")
  const [sliceTimeLevel, setSliceTimeLevel] = useState<TimeLevel>("year");
  const [selectedTimes, setSelectedTimes] = useState<string[]>([]);
  const [selectedRegions, setSelectedRegions] = useState<string[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedChannel, setSelectedChannel] = useState<string>("ALL");

  // Interactive Chart & Heatmap toggles
  const [trendLevel, setTrendLevel] = useState<TimeLevel>("quarter");
  const [breakdownType, setBreakdownType] = useState<"product" | "category" | "channel">("category");
  const [heatmapRowType, setHeatmapRowType] = useState<"product" | "category">("category");
  const [heatmapColType, setHeatmapColType] = useState<"quarter" | "month">("quarter");

  // Export All to CSV Modal state
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [expYear, setExpYear] = useState("ALL");
  const [expMonth, setExpMonth] = useState("ALL");
  const [expDate, setExpDate] = useState("");
  const [expRegion, setExpRegion] = useState("ALL");
  const [expCategory, setExpCategory] = useState("ALL");

  const { allOrders } = useMemo(
    () => buildThreeYearArchive(orders, products, customers, []),
    [orders, products, customers]
  );

  // Denormalize 2024-2026 orders into granular OLAP fact rows
  const factLines = useMemo<FactLine[]>(() => {
    const returnOrderSet = new Set(returns.map((r) => r.order_number));
    const custMap = new Map<string, Customer>();
    customers.forEach((c) => {
      if (c.customer_id) custMap.set(c.customer_id, c);
      if (c.email) custMap.set(c.email.toLowerCase(), c);
    });

    return allOrders.flatMap((o) => {
      const yr = String(o.year);
      const qtr = `${yr} Q${Math.floor((o.month - 1) / 3) + 1}`;
      const mo = `${yr}-${String(o.month).padStart(2, "0")}`;
      const day = o.created_at.slice(0, 10);
      const cust =
        custMap.get(o.customer_id) || custMap.get((o.customer_email || "").toLowerCase());
      const seg = cust?.segment || "Returning";
      const segmentLabel = seg === "VIP" ? "VIP Bloom" : seg;
      const isRet = o.status === "Refunded" || returnOrderSet.has(o.order_number);
      const orderGross = o.items.reduce((s, i) => s + i.total_price, 0) || o.subtotal || 1;

      return o.items.map((it) => {
        const share = it.total_price / orderGross;
        const gross = Math.round(it.total_price);
        const net = Math.max(0, Math.round(gross - o.discount_amount * share));
        const estCost = Math.round(gross * 0.42);
        return {
          order_id: o.order_id,
          order_number: o.order_number,
          date_str: day,
          year: yr,
          quarter: qtr,
          month: mo,
          day,
          region: o.region,
          city: o.city,
          category: it.category || "Journal",
          product: it.product_name,
          segment: segmentLabel,
          payment: o.payment_method,
          units: it.quantity,
          gross,
          net,
          profit: Math.max(0, net - estCost),
          is_returned: isRet,
        };
      });
    });
  }, [allOrders, customers, returns]);

  // Available Slice / Dice option pools
  const availableTimeValues = useMemo(() => {
    const key: CubeDimKey = `time_${sliceTimeLevel}` as CubeDimKey;
    return Array.from(new Set(factLines.map((f) => getFactDimValue(f, key)))).sort();
  }, [factLines, sliceTimeLevel]);

  const availableCategories = useMemo(
    () => Array.from(new Set(factLines.map((f) => f.category))).sort(),
    [factLines]
  );

  // Toggle helper for single-click Slice or multi-click Dice
  const toggleDice = (val: string, list: string[], setter: (next: string[]) => void) => {
    if (val === "ALL") {
      setter([]);
      return;
    }
    if (list.includes(val)) {
      setter(list.filter((x) => x !== val));
    } else {
      setter([...list, val]);
    }
  };

  // Active Sliced/Diced Facts
  const slicedFacts = useMemo(() => {
    const timeKey: CubeDimKey = `time_${sliceTimeLevel}` as CubeDimKey;
    return factLines.filter((f) => {
      if (selectedTimes.length > 0 && !selectedTimes.includes(getFactDimValue(f, timeKey))) {
        return false;
      }
      if (selectedRegions.length > 0 && !selectedRegions.includes(f.region)) return false;
      if (selectedCategories.length > 0 && !selectedCategories.includes(f.category)) return false;
      if (selectedChannel !== "ALL" && f.payment !== selectedChannel) return false;
      return true;
    });
  }, [factLines, sliceTimeLevel, selectedTimes, selectedRegions, selectedCategories, selectedChannel]);

  // 4 Top KPIs (Net Sales, Units Sold, Orders, Average Order)
  const kpis = useMemo(() => {
    const netSales = slicedFacts.reduce((s, f) => s + f.net, 0);
    const unitsSold = slicedFacts.reduce((s, f) => s + f.units, 0);
    const orderSet = new Set(slicedFacts.map((f) => f.order_id));
    const ordersCount = orderSet.size;
    const avgOrder = ordersCount > 0 ? Math.round(netSales / ordersCount) : 0;
    return { netSales, unitsSold, ordersCount, avgOrder };
  }, [slicedFacts]);

  // Build Multidimensional OLAP Pivot Matrix
  const pivotData = useMemo(() => {
    const rowSet = new Set<string>();
    const colSet = new Set<string>();

    interface Bucket {
      net: number;
      gross: number;
      profit: number;
      units: number;
      orders: Set<string>;
      returnedOrders: Set<string>;
    }
    const cells = new Map<string, Bucket>();

    const emptyBucket = (): Bucket => ({
      net: 0,
      gross: 0,
      profit: 0,
      units: 0,
      orders: new Set(),
      returnedOrders: new Set(),
    });

    const addFact = (b: Bucket, f: FactLine) => {
      b.net += f.net;
      b.gross += f.gross;
      b.profit += f.profit;
      b.units += f.units;
      b.orders.add(f.order_id);
      if (f.is_returned) b.returnedOrders.add(f.order_id);
    };

    const rowBuckets = new Map<string, Bucket>();
    const colBuckets = new Map<string, Bucket>();
    const grandBucket = emptyBucket();

    slicedFacts.forEach((f) => {
      const rv = getFactDimValue(f, rowDim);
      const cv = getFactDimValue(f, colDim);
      rowSet.add(rv);
      colSet.add(cv);

      const ck = `${rv}|||${cv}`;
      const cell = cells.get(ck) || emptyBucket();
      addFact(cell, f);
      cells.set(ck, cell);

      const rb = rowBuckets.get(rv) || emptyBucket();
      addFact(rb, f);
      rowBuckets.set(rv, rb);

      const cb = colBuckets.get(cv) || emptyBucket();
      addFact(cb, f);
      colBuckets.set(cv, cb);

      addFact(grandBucket, f);
    });

    const rowKeys = Array.from(rowSet).sort();
    const colKeys = Array.from(colSet).sort();

    const extractMeasure = (b?: Bucket): number => {
      if (!b || b.orders.size === 0) return 0;
      switch (measure) {
        case "net_sales":
          return b.net;
        case "gross_sales":
          return b.gross;
        case "net_profit":
          return b.profit;
        case "transactions":
          return b.orders.size;
        case "units_sold":
          return b.units;
        case "aov":
          return Math.round(b.net / b.orders.size);
        case "return_rate":
          return Number(((b.returnedOrders.size / b.orders.size) * 100).toFixed(1));
      }
    };

    return { rowKeys, colKeys, cells, rowBuckets, colBuckets, grandBucket, extractMeasure };
  }, [slicedFacts, rowDim, colDim, measure]);

  const formatMeasureVal = (val: number) => {
    if (measure === "net_sales" || measure === "gross_sales" || measure === "net_profit" || measure === "aov") {
      return `₱${Math.round(val).toLocaleString()}`;
    }
    if (measure === "return_rate") return `${val.toFixed(1)}%`;
    return Math.round(val).toLocaleString();
  };

  // Hierarchy Roll-up / Drill-down helpers
  const stepTime = (dir: "up" | "down") => {
    const order: TimeLevel[] = ["year", "quarter", "month", "day"];
    const idx = order.indexOf(timeLevel);
    const nextIdx = dir === "down" ? Math.min(3, idx + 1) : Math.max(0, idx - 1);
    const nextLvl = order[nextIdx];
    setTimeLevel(nextLvl);
    const targetDim: CubeDimKey = `time_${nextLvl}` as CubeDimKey;
    if (rowDim.startsWith("time_")) setRowDim(targetDim);
    else if (colDim.startsWith("time_")) setColDim(targetDim);
    else setRowDim(targetDim);
  };

  const stepProduct = (dir: "up" | "down") => {
    const nextLvl: ProductLevel = dir === "up" ? "category" : "product";
    setProductLevel(nextLvl);
    const targetDim: CubeDimKey = nextLvl === "category" ? "product_category" : "product_name";
    if (rowDim.startsWith("product_")) setRowDim(targetDim);
    else if (colDim.startsWith("product_")) setColDim(targetDim);
    else setColDim(targetDim);
  };

  const stepGeo = (dir: "up" | "down") => {
    const nextLvl: GeoLevel = dir === "up" ? "region" : "city";
    setGeoLevel(nextLvl);
    const targetDim: CubeDimKey = nextLvl === "region" ? "location_region" : "location_city";
    if (rowDim.startsWith("location_")) setRowDim(targetDim);
    else if (colDim.startsWith("location_")) setColDim(targetDim);
    else setRowDim(targetDim);
  };

  const rollUpAxis = (axis: "row" | "col") => {
    const dim = axis === "row" ? rowDim : colDim;
    const setter = axis === "row" ? setRowDim : setColDim;
    if (dim === "time_day") {
      setter("time_month");
      setTimeLevel("month");
    } else if (dim === "time_month") {
      setter("time_quarter");
      setTimeLevel("quarter");
    } else if (dim === "time_quarter") {
      setter("time_year");
      setTimeLevel("year");
    } else if (dim === "product_name") {
      setter("product_category");
      setProductLevel("category");
    } else if (dim === "location_city") {
      setter("location_region");
      setGeoLevel("region");
    }
  };

  const handleClearSliceDice = () => {
    setSelectedTimes([]);
    setSelectedRegions([]);
    setSelectedCategories([]);
    setSelectedChannel("ALL");
  };

  const handleResetCube = () => {
    setRowDim("time_quarter");
    setColDim("product_category");
    setMeasure("net_sales");
    setTimeLevel("quarter");
    setProductLevel("category");
    setGeoLevel("region");
    setSliceTimeLevel("year");
    handleClearSliceDice();
    setTrendLevel("quarter");
    setBreakdownType("category");
  };

  const handlePivot = () => {
    const prevRow = rowDim;
    setRowDim(colDim);
    setColDim(prevRow);
  };

  // Click any cube header/cell to focus
  const focusDimensionValue = (dim: CubeDimKey, val: string) => {
    if (dim.startsWith("time_")) {
      const lvl = dim.replace("time_", "") as TimeLevel;
      setSliceTimeLevel(lvl);
      setSelectedTimes([val]);
    } else if (dim === "location_region") {
      setSelectedRegions([val]);
    } else if (dim === "product_category") {
      setSelectedCategories([val]);
    } else if (dim === "payment_method") {
      setSelectedChannel((prev) => (prev === val ? "ALL" : val));
    }
  };

  // Chart 1: Net sales over time (Year -> Quarter -> Month -> Day drill-down)
  const overTimeData = useMemo(() => {
    const dimKey: CubeDimKey = `time_${trendLevel}` as CubeDimKey;
    const map = new Map<string, number>();
    slicedFacts.forEach((f) => {
      const k = getFactDimValue(f, dimKey);
      map.set(k, (map.get(k) || 0) + f.net);
    });
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-24)
      .map(([label, sales]) => ({ label, sales: Math.round(sales) }));
  }, [slicedFacts, trendLevel]);

  const handleTrendPointClick = (label: string) => {
    if (!label) return;
    setSliceTimeLevel(trendLevel);
    setSelectedTimes([label]);
    const order: TimeLevel[] = ["year", "quarter", "month", "day"];
    const nextIdx = Math.min(3, order.indexOf(trendLevel) + 1);
    setTrendLevel(order[nextIdx]);
  };

  // Chart 2: Net sales breakdown (Product / Category / Channel)
  const breakdownData = useMemo(() => {
    const map = new Map<string, number>();
    slicedFacts.forEach((f) => {
      const k =
        breakdownType === "product"
          ? f.product
          : breakdownType === "category"
          ? f.category
          : f.payment;
      map.set(k, (map.get(k) || 0) + f.net);
    });
    return Array.from(map.entries())
      .map(([name, sales]) => ({ name, sales: Math.round(sales) }))
      .sort((a, b) => b.sales - a.sales)
      .slice(0, 10);
  }, [slicedFacts, breakdownType]);

  const handleBreakdownClick = (name: string) => {
    if (!name) return;
    if (breakdownType === "category") {
      toggleDice(name, selectedCategories, setSelectedCategories);
    } else if (breakdownType === "channel") {
      setSelectedChannel((prev) => (prev === name ? "ALL" : name));
    } else {
      const match = factLines.find((f) => f.product === name);
      if (match) setSelectedCategories([match.category]);
    }
  };

  // Bottom: Cube Heatmap (Product|Category x Quarter|Month) with top 3 ranked cells
  const heatmapData = useMemo(() => {
    const rSet = new Set<string>();
    const cSet = new Set<string>();
    const valMap = new Map<string, number>();

    slicedFacts.forEach((f) => {
      const rKey = heatmapRowType === "product" ? f.product : f.category;
      const cKey = heatmapColType === "month" ? f.month : f.quarter;
      rSet.add(rKey);
      cSet.add(cKey);
      const key = `${rKey}|||${cKey}`;
      valMap.set(key, (valMap.get(key) || 0) + f.net);
    });

    const rows = Array.from(rSet).sort().slice(0, 10);
    const cols = Array.from(cSet).sort().slice(-12);

    const rankedCells: { key: string; val: number }[] = [];
    rows.forEach((rk) => {
      cols.forEach((ck) => {
        const key = `${rk}|||${ck}`;
        const val = valMap.get(key) || 0;
        if (val > 0) rankedCells.push({ key, val });
      });
    });
    rankedCells.sort((a, b) => b.val - a.val);

    const maxVal = rankedCells[0]?.val || 1;
    const rankMap = new Map<string, number>();
    rankedCells.slice(0, 3).forEach((c, idx) => rankMap.set(c.key, idx + 1));

    return { rows, cols, valMap, maxVal, rankMap };
  }, [slicedFacts, heatmapRowType, heatmapColType]);

  // CSV Exporter (Modal: Filtered OR All 2024-2026)
  const runCsvExport = (exportAll: boolean) => {
    const rows = factLines.filter((f) => {
      if (exportAll) return true;
      if (expDate && f.date_str !== expDate) return false;
      if (expYear !== "ALL" && f.year !== expYear) return false;
      if (expMonth !== "ALL" && Number(f.month.slice(5, 7)) !== Number(expMonth)) return false;
      if (expRegion !== "ALL" && f.region !== expRegion) return false;
      if (expCategory !== "ALL" && f.category !== expCategory) return false;
      return true;
    });

    const header = [
      "Order #",
      "Date",
      "Year",
      "Quarter",
      "Month",
      "Region",
      "City",
      "Category",
      "Product",
      "Segment",
      "Payment Method",
      "Units",
      "Gross Sales PHP",
      "Net Sales PHP",
      "Net Profit PHP",
      "Returned",
    ].join(",");

    const lines = rows.map((r) =>
      [
        `"${r.order_number}"`,
        `"${r.date_str}"`,
        r.year,
        `"${r.quarter}"`,
        `"${r.month}"`,
        `"${r.region}"`,
        `"${r.city}"`,
        `"${r.category}"`,
        `"${r.product}"`,
        `"${r.segment}"`,
        `"${r.payment}"`,
        r.units,
        r.gross,
        r.net,
        r.profit,
        r.is_returned ? "Yes" : "No",
      ].join(",")
    );

    const filename = exportAll
      ? "poise-olap-complete-2024-2026.csv"
      : `poise-olap-${expYear}-${expMonth}-${expRegion.replace(/[^a-z0-9]+/gi, "-")}.csv`;

    const blob = new Blob([[header, ...lines].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    setIsExportModalOpen(false);
    onExportToast?.(`Exported ${rows.length} OLAP fact rows (${exportAll ? "2024–2026" : "Filtered"}).`);
  };

  return (
    <div className="space-y-5">
      {/* Header + Analytics-only Export All to CSV Button */}
      <div className="head" style={{ marginTop: 12 }}>
        <div>
          <h1>
            OLAP <span>Cube</span>
          </h1>
          <p className="text-[13px] mt-1" style={{ color: "var(--muted)" }}>
            Look at the same sales from different angles: Time, Geography and Product.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsExportModalOpen(true)}
          className="h-10 px-5 rounded-full text-[12.5px] font-bold inline-flex items-center gap-2 cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.98]"
          style={{
            background: "linear-gradient(145deg, var(--wine-2), var(--wine))",
            color: "var(--cream)",
            border: 0,
            boxShadow: "0 10px 22px -12px rgba(91, 15, 21, 0.55)",
          }}
        >
          <Download className="w-4 h-4" />
          <span>Export All to CSV</span>
        </button>
      </div>

      {/* 4 Compact KPI Cards: Net sales, Units sold, Orders, Average order */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div
          className="tile t-wine transition-transform duration-200 hover:-translate-y-0.5"
          style={{ padding: "16px 20px", minHeight: "unset", justifyContent: "flex-start", gap: 4 }}
        >
          <div className="lbl">Net sales</div>
          <div className="val num" style={{ fontSize: 26, lineHeight: 1.15, marginTop: 4 }}>
            <small>₱</small>
            {Math.round(kpis.netSales).toLocaleString()}
          </div>
          <div className="meta num" style={{ marginTop: 2 }}>{slicedFacts.length} fact lines</div>
        </div>

        <div
          className="tile t-powder transition-transform duration-200 hover:-translate-y-0.5"
          style={{ padding: "16px 20px", minHeight: "unset", justifyContent: "flex-start", gap: 4 }}
        >
          <div className="lbl">Units sold</div>
          <div className="val num" style={{ fontSize: 26, lineHeight: 1.15, marginTop: 4 }}>
            {kpis.unitsSold.toLocaleString()}
          </div>
          <div className="meta num" style={{ marginTop: 2 }}>Across selected slice</div>
        </div>

        <div
          className="tile t-blush transition-transform duration-200 hover:-translate-y-0.5"
          style={{ padding: "16px 20px", minHeight: "unset", justifyContent: "flex-start", gap: 4 }}
        >
          <div className="lbl">Orders</div>
          <div className="val num" style={{ fontSize: 26, lineHeight: 1.15, marginTop: 4 }}>
            {kpis.ordersCount.toLocaleString()}
          </div>
          <div className="meta num" style={{ marginTop: 2 }}>Unique transactions</div>
        </div>

        <div
          className="tile t-sage transition-transform duration-200 hover:-translate-y-0.5"
          style={{ padding: "16px 20px", minHeight: "unset", justifyContent: "flex-start", gap: 4 }}
        >
          <div className="lbl">Average order</div>
          <div className="val num" style={{ fontSize: 26, lineHeight: 1.15, marginTop: 4 }}>
            <small>₱</small>
            {kpis.avgOrder.toLocaleString()}
          </div>
          <div className="meta num" style={{ marginTop: 2 }}>Net revenue / order</div>
        </div>
      </div>

      {/* OLAP Controls Panel (Rows, Pivot, Columns, Measure, Roll-up/Drill-down, Reset Cube) */}
      <div className="tile p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-3">
            <label className="text-[10.5px] font-bold uppercase tracking-wider block mb-1" style={{ color: "var(--wine)" }}>
              Rows (Dimension)
            </label>
            <select
              value={rowDim}
              onChange={(e) => setRowDim(e.target.value as CubeDimKey)}
              className="w-full h-10 px-3 rounded-xl text-[12.5px] font-semibold cursor-pointer"
              style={{ background: "var(--bg)", border: "1px solid var(--line)", color: "var(--ink)" }}
            >
              {DIM_OPTIONS.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2 flex items-center justify-center">
            <button
              type="button"
              onClick={handlePivot}
              className="w-full h-10 px-3 rounded-xl text-[12.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all hover:opacity-90 active:scale-[0.98]"
              style={{ background: "var(--blush)", color: "var(--wine)", border: "1px solid var(--line)" }}
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>Pivot</span>
            </button>
          </div>

          <div className="md:col-span-4">
            <label className="text-[10.5px] font-bold uppercase tracking-wider block mb-1" style={{ color: "var(--wine)" }}>
              Columns (Dimension)
            </label>
            <select
              value={colDim}
              onChange={(e) => setColDim(e.target.value as CubeDimKey)}
              className="w-full h-10 px-3 rounded-xl text-[12.5px] font-semibold cursor-pointer"
              style={{ background: "var(--bg)", border: "1px solid var(--line)", color: "var(--ink)" }}
            >
              {DIM_OPTIONS.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label className="text-[10.5px] font-bold uppercase tracking-wider block mb-1" style={{ color: "var(--wine)" }}>
              Measure
            </label>
            <select
              value={measure}
              onChange={(e) => setMeasure(e.target.value as CubeMeasureKey)}
              className="w-full h-10 px-3 rounded-xl text-[12.5px] font-semibold cursor-pointer"
              style={{ background: "var(--bg)", border: "1px solid var(--line)", color: "var(--ink)" }}
            >
              {MEASURE_OPTIONS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Action Row: Roll up rows / Roll up columns / Clear slice & dice / Reset Cube */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2" style={{ borderTop: "1px solid var(--line)" }}>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => rollUpAxis("row")}
              className="h-8 px-3 rounded-full text-[11.5px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors hover:bg-[var(--bg)]"
              style={{ background: "var(--card)", border: "1px solid var(--line)", color: "var(--ink)" }}
            >
              <ArrowUp className="w-3 h-3" />
              <span>Roll up rows</span>
            </button>

            <button
              type="button"
              onClick={() => rollUpAxis("col")}
              className="h-8 px-3 rounded-full text-[11.5px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors hover:bg-[var(--bg)]"
              style={{ background: "var(--card)", border: "1px solid var(--line)", color: "var(--ink)" }}
            >
              <ArrowUp className="w-3 h-3" />
              <span>Roll up columns</span>
            </button>

            <button
              type="button"
              onClick={handlePivot}
              className="h-8 px-3 rounded-full text-[11.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
              style={{ background: "var(--blush)", border: "1px solid var(--line)", color: "var(--wine)" }}
            >
              <ArrowLeftRight className="w-3 h-3" />
              <span>Pivot (swap rows and columns)</span>
            </button>

            <button
              type="button"
              onClick={handleClearSliceDice}
              className="h-8 px-3 rounded-full text-[11.5px] font-semibold cursor-pointer"
              style={{ background: "var(--bg)", border: "1px solid var(--line)", color: "var(--muted)" }}
            >
              Clear slice / dice
            </button>

            <button
              type="button"
              onClick={handleResetCube}
              className="h-8 px-3 rounded-full text-[11.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
              style={{ background: "var(--card)", border: "1px solid var(--line)", color: "var(--ink)" }}
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Cube</span>
            </button>
          </div>
        </div>

        {/* Hierarchy Level Controls (TIME / PRODUCT / LOCATION — Matching Photo 3) */}
        <div
          className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2.5 text-[11.5px]"
          style={{ borderTop: "1px solid var(--line)" }}
        >
          <div className="flex items-center gap-1.5">
            <span className="font-bold uppercase tracking-wider text-[10.5px]" style={{ color: "var(--faint)" }}>
              TIME
            </span>
            <span className="px-2.5 py-0.5 rounded-full font-bold" style={{ background: "var(--blush)", color: "var(--wine)" }}>
              {timeLevel}
            </span>
            <button
              type="button"
              onClick={() => stepTime("down")}
              className="h-7 px-2.5 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
              style={{ background: "var(--card)", border: "1px solid var(--line)", color: "var(--wine)" }}
            >
              <ArrowDown className="w-3 h-3" />
              <span>Drill-down</span>
            </button>
            <button
              type="button"
              onClick={() => stepTime("up")}
              className="h-7 px-2.5 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
              style={{ background: "var(--card)", border: "1px solid var(--line)", color: "var(--muted)" }}
            >
              <ArrowUp className="w-3 h-3" />
              <span>Roll-up</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="font-bold uppercase tracking-wider text-[10.5px]" style={{ color: "var(--faint)" }}>
              PRODUCT
            </span>
            <span className="px-2.5 py-0.5 rounded-full font-bold" style={{ background: "var(--blush)", color: "var(--wine)" }}>
              {productLevel}
            </span>
            <button
              type="button"
              onClick={() => stepProduct(productLevel === "product" ? "up" : "down")}
              className="h-7 px-2.5 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
              style={{ background: "var(--card)", border: "1px solid var(--line)", color: "var(--wine)" }}
            >
              {productLevel === "product" ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />}
              <span>{productLevel === "product" ? "Roll-up" : "Drill-down"}</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="font-bold uppercase tracking-wider text-[10.5px]" style={{ color: "var(--faint)" }}>
              LOCATION
            </span>
            <span className="px-2.5 py-0.5 rounded-full font-bold" style={{ background: "var(--blush)", color: "var(--wine)" }}>
              {geoLevel}
            </span>
            <button
              type="button"
              onClick={() => stepGeo(geoLevel === "region" ? "down" : "up")}
              className="h-7 px-2.5 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
              style={{ background: "var(--card)", border: "1px solid var(--line)", color: "var(--wine)" }}
            >
              {geoLevel === "region" ? <ArrowDown className="w-3 h-3" /> : <ArrowUp className="w-3 h-3" />}
              <span>{geoLevel === "region" ? "Drill-down" : "Roll-up"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* SLICE / DICE PANEL (Dropdowns) */}
      <div className="tile p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2" style={{ borderBottom: "1px solid var(--line)" }}>
          <div>
            <h2 style={{ fontSize: "16px", lineHeight: 1.25, fontWeight: 700, color: "var(--ink)", margin: 0 }}>
              SLICE / DICE
            </h2>
            <p className="text-[12px] m-0 mt-0.5" style={{ color: "var(--muted)" }}>
              Choose the level (Time, Geography: region, Product: category), then select a value from the dropdown or reset to All.
            </p>
          </div>
          {selectedChannel !== "ALL" && (
            <button
              type="button"
              onClick={() => setSelectedChannel("ALL")}
              className="px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer"
              style={{ background: "var(--powder)", color: "var(--powder-ink)", border: 0 }}
            >
              Channel: {selectedChannel} ✕
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-5 items-end">
          {/* Time Dropdown */}
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-1.5 min-h-[26px]">
              <span className="text-[11px] font-bold uppercase tracking-wider shrink-0" style={{ color: "var(--faint)" }}>
                Time
              </span>
              <div className="inline-flex shrink-0 rounded-full p-0.5" style={{ background: "var(--bg)", border: "1px solid var(--line)" }}>
                {(["year", "quarter", "month", "day"] as TimeLevel[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => {
                      setSliceTimeLevel(lvl);
                      setSelectedTimes([]);
                    }}
                    className="px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize cursor-pointer whitespace-nowrap"
                    style={
                      sliceTimeLevel === lvl
                        ? { background: "var(--wine)", color: "var(--cream)", border: 0 }
                        : { background: "transparent", color: "var(--muted)", border: 0 }
                    }
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>
            {sliceTimeLevel === "day" ? (
              <input
                type="date"
                aria-label="Slice by exact date"
                value={selectedTimes[0] || ""}
                onChange={(e) => {
                  const v = e.target.value;
                  setSelectedTimes(v ? [v] : []);
                }}
                className="w-full h-10 px-3 rounded-xl text-[12.5px] font-semibold"
                style={{ background: "var(--bg)", border: "1px solid var(--line)", color: "var(--ink)" }}
              />
            ) : (
              <select
                value={selectedTimes.length === 1 ? selectedTimes[0] : "ALL"}
                onChange={(e) => {
                  const v = e.target.value;
                  setSelectedTimes(v === "ALL" ? [] : [v]);
                }}
                aria-label="Slice by Time"
                className="w-full h-10 px-3 rounded-xl text-[12.5px] font-semibold cursor-pointer"
                style={{ background: "var(--bg)", border: "1px solid var(--line)", color: "var(--ink)" }}
              >
                <option value="ALL">All ({sliceTimeLevel})</option>
                {availableTimeValues.map((val) => (
                  <option key={val} value={val}>
                    {val}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Geography Dropdown */}
          <div className="min-w-0 space-y-1.5">
            <div className="flex items-center justify-between gap-2 min-h-[26px]">
              <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--faint)" }}>
                Geography (Region)
              </span>
            </div>
            <select
              value={selectedRegions.length === 1 ? selectedRegions[0] : "ALL"}
              onChange={(e) => {
                const v = e.target.value;
                setSelectedRegions(v === "ALL" ? [] : [v]);
              }}
              aria-label="Slice by Philippine Region"
              className="w-full h-10 px-3 rounded-xl text-[12.5px] font-semibold cursor-pointer"
              style={{ background: "var(--bg)", border: "1px solid var(--line)", color: "var(--ink)" }}
            >
              <option value="ALL">All 17 PH Regions</option>
              {PH_REGIONS.map((reg) => (
                <option key={reg} value={reg}>
                  {reg}
                </option>
              ))}
            </select>
          </div>

          {/* Product Category Dropdown */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 min-h-[24px]">
              <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--faint)" }}>
                Product (Category)
              </span>
            </div>
            <select
              value={selectedCategories.length === 1 ? selectedCategories[0] : "ALL"}
              onChange={(e) => {
                const v = e.target.value;
                setSelectedCategories(v === "ALL" ? [] : [v]);
              }}
              aria-label="Slice by Product Category"
              className="w-full h-10 px-3 rounded-xl text-[12.5px] font-semibold cursor-pointer"
              style={{ background: "var(--bg)", border: "1px solid var(--line)", color: "var(--ink)" }}
            >
              <option value="ALL">All Categories</option>
              {availableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* OLAP PIVOT CUBE MATRIX */}
      <div className="tile" style={{ padding: 0, overflow: "hidden" }}>
        <div
          className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-2"
          style={{ borderBottom: "1px solid var(--line)" }}
        >
          <div>
            <h3 className="text-[15px] font-bold m-0" style={{ color: "var(--ink)" }}>
              OLAP Pivot Cube: {getDimLabel(rowDim)} × {getDimLabel(colDim)}
            </h3>
            <p className="text-[11.5px] m-0" style={{ color: "var(--muted)" }}>
              Measure: {MEASURE_OPTIONS.find((m) => m.value === measure)?.label} · Click any row, column, or cell to focus
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[12px]">
            <thead>
              <tr style={{ background: "var(--bg)", borderBottom: "1px solid var(--line)", color: "var(--faint)" }}>
                <th className="py-2.5 px-4 text-[10.5px] uppercase font-bold whitespace-nowrap">
                  {getDimLabel(rowDim)} \ {getDimLabel(colDim)}
                </th>
                {pivotData.colKeys.map((ck) => (
                  <th
                    key={ck}
                    onClick={() => focusDimensionValue(colDim, ck)}
                    title={`Focus on ${ck}`}
                    className="py-2.5 px-3 text-right text-[11px] font-bold whitespace-nowrap cursor-pointer hover:underline"
                    style={{ color: "var(--ink)" }}
                  >
                    {ck}
                  </th>
                ))}
                <th className="py-2.5 px-4 text-right text-[11px] uppercase font-bold whitespace-nowrap" style={{ color: "var(--wine)" }}>
                  Row Total
                </th>
              </tr>
            </thead>
            <tbody>
              {pivotData.rowKeys.map((rk) => (
                <tr
                  key={rk}
                  className="transition-colors hover:bg-[var(--bg)]/60"
                  style={{ borderBottom: "1px solid var(--line)" }}
                >
                  <td
                    onClick={() => focusDimensionValue(rowDim, rk)}
                    title={`Focus on ${rk}`}
                    className="py-2.5 px-4 font-semibold whitespace-nowrap cursor-pointer hover:underline"
                    style={{ color: "var(--ink)" }}
                  >
                    {rk}
                  </td>
                  {pivotData.colKeys.map((ck) => {
                    const b = pivotData.cells.get(`${rk}|||${ck}`);
                    const val = pivotData.extractMeasure(b);
                    return (
                      <td
                        key={ck}
                        onClick={() => {
                          focusDimensionValue(rowDim, rk);
                          focusDimensionValue(colDim, ck);
                        }}
                        className="py-2.5 px-3 text-right num whitespace-nowrap cursor-pointer transition-colors hover:bg-[var(--blush)]/40"
                        style={{ color: val > 0 ? "var(--ink)" : "var(--faint)" }}
                      >
                        {val > 0 ? formatMeasureVal(val) : "—"}
                      </td>
                    );
                  })}
                  <td
                    className="py-2.5 px-4 text-right num font-bold whitespace-nowrap"
                    style={{ background: "var(--bg)", color: "var(--wine)" }}
                  >
                    {formatMeasureVal(pivotData.extractMeasure(pivotData.rowBuckets.get(rk)))}
                  </td>
                </tr>
              ))}
              {pivotData.rowKeys.length === 0 && (
                <tr>
                  <td colSpan={pivotData.colKeys.length + 2} className="py-8 text-center" style={{ color: "var(--muted)" }}>
                    No records match current Slice / Dice filters. Click Reset Cube to restore.
                  </td>
                </tr>
              )}
            </tbody>
            {pivotData.rowKeys.length > 0 && (
              <tfoot>
                <tr style={{ background: "var(--bg)", borderTop: "1.5px solid var(--line)" }}>
                  <td className="py-2.5 px-4 text-[11px] uppercase font-bold" style={{ color: "var(--faint)" }}>
                    Column Total
                  </td>
                  {pivotData.colKeys.map((ck) => (
                    <td key={ck} className="py-2.5 px-3 text-right num font-bold whitespace-nowrap" style={{ color: "var(--ink)" }}>
                      {formatMeasureVal(pivotData.extractMeasure(pivotData.colBuckets.get(ck)))}
                    </td>
                  ))}
                  <td className="py-2.5 px-4 text-right num font-extrabold whitespace-nowrap" style={{ color: "var(--wine)" }}>
                    {formatMeasureVal(pivotData.extractMeasure(pivotData.grandBucket))}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* INTERACTIVE CHARTS */}
      <div className="space-y-2">
        <div>
          <h2 className="text-[17px] font-bold m-0" style={{ color: "var(--ink)" }}>
            Interactive charts
          </h2>
          <p className="text-[12px] m-0" style={{ color: "var(--muted)" }}>
            They follow the slice / dice above. Hover for exact figures, click to drill down or to focus the whole cube.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Chart 1: Net sales over time */}
          <div className="lg:col-span-6 tile p-5 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-[15px] font-bold m-0" style={{ color: "var(--ink)" }}>
                  Net sales over time
                </h3>
                <p className="text-[11.5px] m-0" style={{ color: "var(--muted)" }}>
                  Click a point to drill down: Year → Quarter → Month → Day.
                </p>
              </div>
              <div className="inline-flex rounded-full p-0.5" style={{ background: "var(--bg)", border: "1px solid var(--line)" }}>
                {(["year", "quarter", "month", "day"] as TimeLevel[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setTrendLevel(lvl)}
                    className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize cursor-pointer"
                    style={
                      trendLevel === lvl
                        ? { background: "var(--wine)", color: "var(--cream)", border: 0 }
                        : { background: "transparent", color: "var(--muted)", border: 0 }
                    }
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={overTimeData}
                  onClick={(state: any) => {
                    if (state?.activeLabel) handleTrendPointClick(String(state.activeLabel));
                  }}
                >
                  <defs>
                    <linearGradient id="olapTrendGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#2F4E94" stopOpacity={0.22} />
                      <stop offset="100%" stopColor="#2F4E94" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 10.5, fill: "var(--faint)" }} axisLine={false} tickLine={false} />
                  <YAxis
                    tick={{ fontSize: 11, fill: "var(--faint)" }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `₱${v >= 1000 ? `${Math.round(v / 1000)}K` : v}`}
                  />
                  <Tooltip formatter={(v: any) => [`₱${Number(v).toLocaleString()}`, "Net sales"]} />
                  <Area
                    type="monotone"
                    dataKey="sales"
                    stroke="#2F4E94"
                    strokeWidth={2.25}
                    fill="url(#olapTrendGrad)"
                    activeDot={{ r: 6, cursor: "pointer" }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 2: Net sales breakdown */}
          <div className="lg:col-span-6 tile p-5 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-[15px] font-bold m-0" style={{ color: "var(--ink)" }}>
                  Net sales breakdown
                </h3>
                <p className="text-[11.5px] m-0" style={{ color: "var(--muted)" }}>
                  Lowest level of the hierarchy. Click a bar to focus on it.
                </p>
              </div>
              <div className="inline-flex rounded-full p-0.5" style={{ background: "var(--bg)", border: "1px solid var(--line)" }}>
                {(["product", "category", "channel"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setBreakdownType(t)}
                    className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize cursor-pointer"
                    style={
                      breakdownType === t
                        ? { background: "var(--wine)", color: "var(--cream)", border: 0 }
                        : { background: "transparent", color: "var(--muted)", border: 0 }
                    }
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={breakdownData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: "var(--faint)" }} axisLine={false} tickLine={false} />
                  <YAxis
                    tick={{ fontSize: 11, fill: "var(--faint)" }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `₱${v >= 1000 ? `${Math.round(v / 1000)}K` : v}`}
                  />
                  <Tooltip formatter={(v: any) => [`₱${Number(v).toLocaleString()}`, "Net sales"]} />
                  <Bar
                    dataKey="sales"
                    radius={[6, 6, 0, 0]}
                    cursor="pointer"
                    onClick={(data: any) => {
                      if (data?.name) handleBreakdownClick(String(data.name));
                    }}
                  >
                    {breakdownData.map((entry, idx) => (
                      <Cell key={entry.name} fill={idx % 2 === 0 ? "#5B0F15" : "#2F4E94"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM: CUBE HEATMAP (NO HORIZONTAL SCROLL) */}
      <div className="tile p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 style={{ fontSize: "17px", lineHeight: 1.25, fontWeight: 700, color: "var(--ink)", margin: 0 }}>
              Cube heatmap
            </h2>
            <p className="text-[12px] m-0 mt-0.5" style={{ color: "var(--muted)" }}>
              Colour intensity = share of the strongest cell. The top 3 cells are ranked.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-full p-0.5" style={{ background: "var(--bg)", border: "1px solid var(--line)" }}>
              {(["product", "category"] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setHeatmapRowType(r)}
                  className="px-3 py-1 rounded-full text-[11px] font-semibold capitalize cursor-pointer"
                  style={
                    heatmapRowType === r
                      ? { background: "var(--wine)", color: "var(--cream)", border: 0 }
                      : { background: "transparent", color: "var(--muted)", border: 0 }
                  }
                >
                  {r}
                </button>
              ))}
            </div>

            <div className="inline-flex rounded-full p-0.5" style={{ background: "var(--bg)", border: "1px solid var(--line)" }}>
              {(["quarter", "month"] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setHeatmapColType(c)}
                  className="px-3 py-1 rounded-full text-[11px] font-semibold capitalize cursor-pointer"
                  style={
                    heatmapColType === c
                      ? { background: "var(--powder-ink)", color: "#fff", border: 0 }
                      : { background: "transparent", color: "var(--muted)", border: 0 }
                  }
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[780px] table-fixed text-left border-collapse">
            <thead>
              <tr style={{ borderBottom: "1px solid var(--line)", color: "var(--faint)" }}>
                <th className="py-2 pl-2 pr-2 font-bold uppercase text-[9px] w-[15%] truncate">
                  {heatmapRowType} \ {heatmapColType}
                </th>
                {heatmapData.cols.map((c) => (
                  <th
                    key={c}
                    className="py-2 px-1 text-right font-bold num text-[9px] whitespace-nowrap"
                    title={c}
                  >
                    {c.replace(/^20(\d{2})/, "'$1")}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {heatmapData.rows.map((r) => (
                <tr key={r} style={{ borderBottom: "1px solid var(--line)" }}>
                  <td
                    className="py-2 pl-2 pr-2 font-semibold text-[10.5px] truncate"
                    style={{ color: "var(--ink)" }}
                    title={r}
                  >
                    {r}
                  </td>
                  {heatmapData.cols.map((c) => {
                    const key = `${r}|||${c}`;
                    const val = heatmapData.valMap.get(key) || 0;
                    const rank = heatmapData.rankMap.get(key);
                    const ratio = val > 0 ? val / heatmapData.maxVal : 0;
                    const alpha = val > 0 ? Math.max(0.08, Math.min(0.85, ratio * 0.85)) : 0;
                    const darkBg = alpha > 0.45;
                    return (
                      <td
                        key={c}
                        onClick={() => {
                          setSliceTimeLevel(heatmapColType);
                          setSelectedTimes([c]);
                          if (heatmapRowType === "category") setSelectedCategories([r]);
                        }}
                        className="py-1.5 px-1 text-right num cursor-pointer transition-all align-middle"
                        style={{
                          background: val > 0 ? `rgba(91, 15, 21, ${alpha})` : "transparent",
                          color: darkBg ? "#FBF3E6" : val > 0 ? "var(--ink)" : "var(--faint)",
                        }}
                        title={`${r} · ${c}: ₱${Math.round(val).toLocaleString()}`}
                      >
                        <div className="flex flex-col items-end justify-center leading-none gap-0.5">
                          {rank && (
                            <span
                              className="px-1 py-[1px] rounded-full text-[8px] font-extrabold leading-none"
                              style={{ background: "#FFF9C7", color: "#5B0F15" }}
                            >
                              #{rank}
                            </span>
                          )}
                          <span className="text-[9px] font-semibold tracking-tight whitespace-nowrap">
                            {val > 0 ? `₱${Math.round(val).toLocaleString()}` : "—"}
                          </span>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ANALYTICS-ONLY MODAL: EXPORT ALL TO CSV (FILTERED OR COMPLETE 2024–2026) */}
      {isExportModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="modern-modal-backdrop" onClick={() => setIsExportModalOpen(false)} />
          <div className="modern-modal-card p-6 sm:p-7 max-w-lg w-full z-10 space-y-5">
            <div className="flex items-center justify-between pb-3" style={{ borderBottom: "1px solid var(--line)" }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: "var(--ink)" }}>
                  Export OLAP Data to CSV
                </h3>
                <p className="text-[12px] m-0 mt-0.5" style={{ color: "var(--muted)" }}>
                  Choose Year, Month, Exact Date, Region &amp; Category—or export all 2024–2026 facts.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsExportModalOpen(false)}
                aria-label="Close export modal"
                className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
                style={{ background: "var(--bg)", color: "var(--muted)", border: 0 }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10.5px] font-bold uppercase block mb-1" style={{ color: "var(--faint)" }}>
                    Year
                  </label>
                  <select
                    value={expYear}
                    onChange={(e) => {
                      setExpYear(e.target.value);
                      setExpDate("");
                    }}
                    className="modern-field cursor-pointer"
                  >
                    <option value="ALL">All (2024–2026)</option>
                    <option value="2026">2026</option>
                    <option value="2025">2025</option>
                    <option value="2024">2024</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10.5px] font-bold uppercase block mb-1" style={{ color: "var(--faint)" }}>
                    Month
                  </label>
                  <select
                    value={expMonth}
                    onChange={(e) => {
                      setExpMonth(e.target.value);
                      setExpDate("");
                    }}
                    className="modern-field cursor-pointer"
                  >
                    {MONTH_OPTIONS.map((m) => (
                      <option key={m.val} value={m.val}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[10.5px] font-bold uppercase block mb-1" style={{ color: "var(--faint)" }}>
                  Exact Date (Optional)
                </label>
                <input
                  type="date"
                  value={expDate}
                  onChange={(e) => setExpDate(e.target.value)}
                  className="modern-field"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10.5px] font-bold uppercase block mb-1" style={{ color: "var(--faint)" }}>
                    Region
                  </label>
                  <select
                    value={expRegion}
                    onChange={(e) => setExpRegion(e.target.value)}
                    className="modern-field cursor-pointer"
                  >
                    <option value="ALL">All 17 PH Regions</option>
                    {PH_REGIONS.map((reg) => (
                      <option key={reg} value={reg}>
                        {reg}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10.5px] font-bold uppercase block mb-1" style={{ color: "var(--faint)" }}>
                    Category
                  </label>
                  <select
                    value={expCategory}
                    onChange={(e) => setExpCategory(e.target.value)}
                    className="modern-field cursor-pointer"
                  >
                    <option value="ALL">All Categories</option>
                    {availableCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={() => runCsvExport(true)}
                className="h-11 px-5 rounded-full text-[12.5px] font-bold flex-1 cursor-pointer whitespace-nowrap"
                style={{ background: "var(--bg)", color: "var(--ink)", border: "1px solid var(--line)" }}
              >
                Export All (2024–2026)
              </button>
              <button
                type="button"
                onClick={() => runCsvExport(false)}
                className="h-11 px-5 rounded-full text-[12.5px] font-bold flex-1 cursor-pointer whitespace-nowrap"
                style={{ background: "var(--wine)", color: "var(--cream)", border: 0 }}
              >
                Export Filtered CSV
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
