import React, { useMemo } from 'react';
import { Download, Plus } from 'lucide-react';
import {
  appendActivity,
  formatPHP,
  nowParts,
  type AdminStoreState,
  type HouseFilter,
} from '../../data/adminStore';

interface ReportsTabProps {
  state: AdminStoreState;
  orgFilter: HouseFilter;
  actorEmail: string;
  onUpdateState: (next: AdminStoreState) => void;
}

export const ReportsTab: React.FC<ReportsTabProps> = ({
  state,
  orgFilter,
  actorEmail,
  onUpdateState,
}) => {
  const scopedSales = useMemo(
    () => state.sales.filter((s) => orgFilter === 'All Houses' || s.org === orgFilter),
    [state.sales, orgFilter]
  );

  const scopedProducts = useMemo(
    () => state.products.filter((p) => orgFilter === 'All Houses' || p.org === orgFilter),
    [state.products, orgFilter]
  );

  const byCategory = useMemo(() => {
    const map = new Map<string, number>();
    scopedSales.forEach((s) => map.set(s.category, (map.get(s.category) || 0) + s.netRevenue));
    return [...map.entries()].map(([k, v]) => ({ k, v })).sort((a, b) => b.v - a.v);
  }, [scopedSales]);

  const byRegion = useMemo(() => {
    const map = new Map<string, number>();
    scopedSales.forEach((s) => map.set(s.region, (map.get(s.region) || 0) + s.netRevenue));
    return [...map.entries()].map(([k, v]) => ({ k, v })).sort((a, b) => b.v - a.v);
  }, [scopedSales]);

  const byPayment = useMemo(() => {
    const map = new Map<string, number>();
    scopedSales.forEach((s) => map.set(s.paymentMethod, (map.get(s.paymentMethod) || 0) + s.netRevenue));
    return [...map.entries()].map(([k, v]) => ({ k, v })).sort((a, b) => b.v - a.v);
  }, [scopedSales]);

  const topCustomers = useMemo(() => {
    const map = new Map<string, { orders: number; rev: number }>();
    scopedSales.forEach((s) => {
      const cur = map.get(s.customer) || { orders: 0, rev: 0 };
      cur.orders += 1;
      cur.rev += s.netRevenue;
      map.set(s.customer, cur);
    });
    return [...map.entries()].map(([k, v]) => ({ k, ...v })).sort((a, b) => b.rev - a.rev).slice(0, 5);
  }, [scopedSales]);

  const valuation = useMemo(() => {
    const cost = scopedProducts.reduce((a, p) => a + p.stock * p.unitCost, 0);
    const retail = scopedProducts.reduce((a, p) => a + p.stock * p.unitPrice, 0);
    const returns = scopedSales.filter((s) => s.returned).length;
    const rate = scopedSales.length ? ((returns / scopedSales.length) * 100).toFixed(2) : '0.00';
    return { cost, retail, returns, rate };
  }, [scopedProducts, scopedSales]);

  const restockProduct = (productId: string) => {
    const prod = state.products.find((p) => p.id === productId);
    if (!prod) return;
    const t = nowParts();
    onUpdateState(
      appendActivity(
        {
          ...state,
          products: state.products.map((p) => (p.id === productId ? { ...p, stock: p.stock + 10 } : p)),
          stockMovements: [
            {
              id: `mv-${Date.now()}`,
              date: t.date,
              timestamp: t.timestamp,
              productId: prod.id,
              product: prod.name,
              org: prod.org,
              delta: 10,
              reason: 'Restock',
              ref: `RST-${t.date}`,
            },
            ...state.stockMovements,
          ],
        },
        {
          actor: actorEmail,
          org: prod.org,
          action: 'Restock +10',
          detail: `${prod.sku} ${prod.name}`,
          category: 'Inventory',
        }
      )
    );
  };

  const exportCsv = () => {
    const header = 'Order,Date,Org,Product,Category,Region,Customer,Payment,Qty,NetRevenue,Profit,Returned';
    const rows = scopedSales.map((s) =>
      [s.orderNumber, s.date, `"${s.org}"`, `"${s.product}"`, `"${s.category}"`, `"${s.region}"`, `"${s.customer}"`, `"${s.paymentMethod}"`, s.qty, s.netRevenue, s.profit, s.returned].join(',')
    );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `report-${orgFilter.toLowerCase().replace(/\s+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#E7DDD9] bg-white p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-8 text-xs">
          <div>
            <div className="text-[#6E5A5E]">Inventory Cost</div>
            <div className="mt-0.5 text-lg font-semibold tabular-nums">{formatPHP(valuation.cost)}</div>
          </div>
          <div>
            <div className="text-[#6E5A5E]">Retail Value</div>
            <div className="mt-0.5 text-lg font-semibold tabular-nums">{formatPHP(valuation.retail)}</div>
          </div>
          <div>
            <div className="text-[#6E5A5E]">Returns Rate</div>
            <div className="mt-0.5 text-lg font-semibold tabular-nums">
              {valuation.rate}% ({valuation.returns})
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#AF1718] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#8E1213] cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export CSV</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {[
          { title: 'Category', rows: byCategory.slice(0, 5) },
          { title: 'Region', rows: byRegion },
          { title: 'Payment', rows: byPayment },
          { title: 'Top Customers', rows: topCustomers.map((c) => ({ k: `${c.k} (${c.orders})`, v: c.rev })) },
        ].map((box) => (
          <div key={box.title} className="rounded-xl border border-[#E7DDD9] bg-white p-4 space-y-2">
            <h3 className="text-xs font-semibold text-[#2A1216]">{box.title}</h3>
            <div className="divide-y divide-[#F2ECEA] text-xs">
              {box.rows.map((r) => (
                <div key={r.k} className="py-1.5 flex justify-between">
                  <span className="text-[#4E3E41] truncate pr-2">{r.k}</span>
                  <span className="font-semibold tabular-nums text-[#2A1216]">{formatPHP(r.v)}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-[#E7DDD9] bg-white overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[#E7DDD9] bg-[#FAF8F7] text-[11px] font-medium text-[#6E5A5E]">
              <th className="py-2.5 px-4">SKU</th>
              <th className="py-2.5 px-3">Product</th>
              <th className="py-2.5 px-3">House</th>
              <th className="py-2.5 px-3 text-right">Price</th>
              <th className="py-2.5 px-3 text-right">Stock</th>
              <th className="py-2.5 px-4 text-right">Restock</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F2ECEA]">
            {scopedProducts.map((p) => {
              const low = p.stock <= p.reorderPoint;
              return (
                <tr key={p.id} className="hover:bg-[#FAF8F7]">
                  <td className="py-2.5 px-4 font-mono text-[11px] text-[#6E5A5E]">{p.sku}</td>
                  <td className="py-2.5 px-3 font-medium text-[#2A1216]">{p.name}</td>
                  <td className="py-2.5 px-3 text-[#6E5A5E]">{p.org}</td>
                  <td className="py-2.5 px-3 text-right tabular-nums">{formatPHP(p.unitPrice)}</td>
                  <td className="py-2.5 px-3 text-right">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        low ? 'bg-[#FFDCE8] text-[#AF1718]' : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {p.stock}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => restockProduct(p.id)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#E7DDD9] px-2.5 py-1 text-[11px] font-medium hover:border-[#AF1718] hover:text-[#AF1718] cursor-pointer"
                    >
                      <Plus className="w-3 h-3" /> 10
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
