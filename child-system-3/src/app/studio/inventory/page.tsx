'use client';

import React, { useEffect, useMemo, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  Download,
  RefreshCw,
  Search,
  Send,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { StudioShell } from '@/components/studio/StudioShell';
import { getProducts } from '@/lib/data';
import {
  checkHqRestockReplies,
  createReturnDamage,
  downloadCsv,
  getHqRestockNotes,
  getInventoryMovements,
  getProductCost,
  getProductSku,
  getReturnDamages,
  recordAdminAuditEvent,
  recordInventoryMovement,
  sendHqRestockNote,
} from '@/lib/admin-data';
import { subscribeToTable } from '@/lib/supabase';
import {
  HqRestockNote,
  InventoryMovement,
  Product,
  ReturnDamage,
} from '@/lib/types';
import { formatCurrency } from '@/lib/format';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/Toaster';

const DONUT_COLORS = ['#7F8E7B', '#C87D65', '#E6B8BE'];

export default function StudioInventoryPage() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [products, setProducts] = useState<Product[]>([]);
  const [movements, setMovements] = useState<InventoryMovement[]>([]);
  const [damages, setDamages] = useState<ReturnDamage[]>([]);
  const [hqNotes, setHqNotes] = useState<HqRestockNote[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [stockFilter, setStockFilter] = useState('All');

  // Stock Adjust Modal
  const [adjustProd, setAdjustProd] = useState<Product | null>(null);
  const [adjustType, setAdjustType] = useState<'Stock-In' | 'Adjustment' | 'Set Physical Count'>('Stock-In');
  const [adjustQty, setAdjustQty] = useState(10);
  const [adjustReason, setAdjustReason] = useState('');
  const [busy, setBusy] = useState(false);

  // Report Damage Modal
  const [damageOpen, setDamageOpen] = useState(false);
  const [dmgProdId, setDmgProdId] = useState('');
  const [dmgQty, setDmgQty] = useState(1);
  const [dmgReason, setDmgReason] = useState('Transit drop');
  const [dmgNotes, setDmgNotes] = useState('');

  // Superadmin HQ Restock Form
  const [hqProdId, setHqProdId] = useState('');
  const [hqNeedQty, setHqNeedQty] = useState(15);
  const [hqNoteText, setHqNoteText] = useState('');
  const [hqBusy, setHqBusy] = useState(false);

  const loadAll = async () => {
    const [prodRes, movs, rets] = await Promise.all([
      getProducts({ includeDrafts: true, limit: 300 }),
      getInventoryMovements(),
      getReturnDamages(),
    ]);
    setProducts(prodRes.items);
    setMovements(movs);
    setDamages(rets.filter((r) => r.type === 'damage'));
    setHqNotes(getHqRestockNotes());
    if (!dmgProdId && prodRes.items[0]) setDmgProdId(prodRes.items[0].id);
    if (!hqProdId && prodRes.items[0]) setHqProdId(prodRes.items[0].id);
  };

  useEffect(() => {
    loadAll();
    const unsubP = subscribeToTable('products', loadAll);
    const unsubM = subscribeToTable('inventory_movements', loadAll);
    return () => {
      unsubP();
      unsubM();
    };
  }, []);

  const totalUnits = useMemo(() => products.reduce((s, p) => s + p.stock, 0), [products]);
  const outOfStockCount = useMemo(() => products.filter((p) => p.stock === 0).length, [products]);
  const lowStockCount = useMemo(
    () => products.filter((p) => p.stock > 0 && p.stock <= (p.reorder_point ?? 10)).length,
    [products]
  );
  const inStockCount = useMemo(
    () => products.filter((p) => p.stock > (p.reorder_point ?? 10)).length,
    [products]
  );

  const stockDonutData = useMemo(
    () => [
      { name: 'In Stock', value: inStockCount },
      { name: 'Low Stock', value: lowStockCount },
      { name: 'Out of Stock', value: outOfStockCount },
    ],
    [inStockCount, lowStockCount, outOfStockCount]
  );

  const unitsByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of products) {
      const cat = p.category.charAt(0).toUpperCase() + p.category.slice(1);
      map[cat] = (map[cat] || 0) + p.stock;
    }
    return Object.entries(map).map(([category, units]) => ({ category, units }));
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      const reorder = p.reorder_point ?? 10;
      if (stockFilter === 'In Stock' && p.stock <= reorder) return false;
      if (stockFilter === 'Low Stock' && (p.stock === 0 || p.stock > reorder)) return false;
      if (stockFilter === 'Out of Stock' && p.stock !== 0) return false;
      if (q && !p.name.toLowerCase().includes(q) && !getProductSku(p).toLowerCase().includes(q)) return false;
      return true;
    });
  }, [products, searchQuery, categoryFilter, stockFilter]);

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustProd) return;
    setBusy(true);
    const delta =
      adjustType === 'Set Physical Count'
        ? adjustQty - adjustProd.stock
        : adjustType === 'Stock-In'
        ? Math.abs(adjustQty)
        : adjustQty;

    try {
      await recordInventoryMovement({
        product: adjustProd,
        type: adjustType === 'Stock-In' ? 'Stock-In' : 'Adjustment',
        delta,
        reason: adjustReason || `${adjustType} via Studio Inventory`,
        ref: `INV-${Date.now().toString().slice(-4)}`,
        actorEmail: user?.email,
      });
      recordAdminAuditEvent(
        'STOCK_ADJUSTED',
        user?.email || 'jadericsaldua.fitte@stg.ph',
        `${adjustProd.name} (${getProductSku(adjustProd)}) delta ${delta >= 0 ? '+' : ''}${delta}`,
        'info'
      );
      setAdjustProd(null);
      await loadAll();
      toast({ title: 'Stock synced', description: `${adjustProd.name} updated in Org & HQ.` });
    } catch (err: unknown) {
      toast({ title: 'Adjustment failed', description: err instanceof Error ? err.message : 'Error' });
    } finally {
      setBusy(false);
    }
  };

  const handleReportDamage = async (e: React.FormEvent) => {
    e.preventDefault();
    const prod = products.find((p) => p.id === dmgProdId);
    if (!prod) return;
    setBusy(true);
    try {
      const loss = getProductCost(prod) * dmgQty;
      try {
        await createReturnDamage({
          order_number: `DMG-${Date.now().toString().slice(-5)}`,
          sku: getProductSku(prod),
          product_id: prod.id,
          product_name: prod.name,
          type: 'damage',
          qty: dmgQty,
          reason: `${dmgReason}${dmgNotes ? ` — ${dmgNotes}` : ''}`,
          disposition: 'Write-off',
          status: 'Approved',
          refund_amount: loss,
        });
      } catch {
        // log movement regardless
      }
      await recordInventoryMovement({
        product: prod,
        type: 'Damage',
        delta: -Math.abs(dmgQty),
        reason: `${dmgReason}${dmgNotes ? ` (${dmgNotes})` : ''}`,
        ref: `DMG-${Date.now().toString().slice(-4)}`,
        actorEmail: user?.email,
      });
      setDamageOpen(false);
      setDmgNotes('');
      await loadAll();
      toast({ title: 'Damage logged', description: `${dmgQty}x ${prod.name} synced to Ledger & HQ.` });
    } catch (err: unknown) {
      toast({ title: 'Error', description: err instanceof Error ? err.message : 'Failed' });
    } finally {
      setBusy(false);
    }
  };

  const handleSendHqNote = async (e: React.FormEvent) => {
    e.preventDefault();
    const prod = products.find((p) => p.id === hqProdId);
    if (!prod || !hqNoteText.trim()) return;
    setHqBusy(true);
    await sendHqRestockNote({ product: prod, needQty: hqNeedQty, note: hqNoteText });
    setHqNoteText('');
    setHqNotes(getHqRestockNotes());
    setHqBusy(false);
    toast({ title: 'Sent to Superadmin HQ', description: `Restock alert pushed for ${prod.name} (${hqNeedQty} pcs).` });
  };

  const handleCheckHqReplies = async () => {
    setHqBusy(true);
    const res = await checkHqRestockReplies();
    setHqNotes(res.notes);
    setHqBusy(false);
    toast({
      title: 'HQ Replies Synced',
      description: res.clearedCount > 0 ? `${res.clearedCount} supplier PO(s) cleared and logged to Mail Outbox + Bell.` : 'Synced latest supplier queue statuses.',
    });
  };

  const exportCsv = () => {
    downloadCsv(
      `fitte-inventory-${new Date().toISOString().slice(0, 10)}.csv`,
      ['SKU', 'Product', 'Category', 'Quantity on Hand', 'Reorder Level', 'Status'],
      filteredProducts.map((p) => [
        getProductSku(p),
        p.name,
        p.category,
        p.stock,
        p.reorder_point ?? 10,
        p.stock === 0 ? 'Out of Stock' : p.stock <= (p.reorder_point ?? 10) ? 'Low Stock' : 'In Stock',
      ])
    );
  };

  return (
    <StudioShell>
      <div className="flex flex-col gap-6 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-alabaster/15 pb-5 animate-fade-up">
          <div>
            <span className="text-[9px] uppercase tracking-[0.26em] text-terracotta block mb-1 font-semibold">
              WAREHOUSE &amp; REPLENISHMENT
            </span>
            <h1 className="display text-3xl md:text-4xl text-alabaster">Inventory &amp; Stock</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setDamageOpen(true)}
              className="border border-[#E6B8BE]/45 text-[#E6B8BE] hover:bg-[#E6B8BE] hover:text-espresso px-4 h-9 text-[10px] uppercase tracking-[0.18em] flex items-center gap-1.5 transition-colors"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Report Damage</span>
            </button>
            <button
              type="button"
              onClick={exportCsv}
              className="border border-alabaster/25 px-4 h-9 text-[10px] uppercase tracking-[0.18em] text-alabaster/80 hover:border-terracotta flex items-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* 4 KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 bg-alabaster/15 gap-px border border-alabaster/15 animate-fade-up">
          <div className="bg-espresso p-5">
            <span className="text-[9px] uppercase tracking-[0.2em] text-alabaster/45 block mb-2">Total Units</span>
            <span className="display text-3xl text-alabaster">{totalUnits}</span>
          </div>
          <div className="bg-espresso p-5">
            <span className="text-[9px] uppercase tracking-[0.2em] text-alabaster/45 block mb-2">Products in Stock</span>
            <span className="display text-3xl text-sage">{inStockCount}</span>
          </div>
          <div className="bg-espresso p-5">
            <span className="text-[9px] uppercase tracking-[0.2em] text-alabaster/45 block mb-2">Low Stock</span>
            <span className="display text-3xl text-terracotta">{lowStockCount}</span>
          </div>
          <div className="bg-espresso p-5">
            <span className="text-[9px] uppercase tracking-[0.2em] text-alabaster/45 block mb-2">Out of Stock</span>
            <span className="display text-3xl text-[#E6B8BE]">{outOfStockCount}</span>
          </div>
        </div>

        {/* 2 Visual Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="border border-alabaster/15 bg-espresso p-5">
            <span className="text-[10px] uppercase tracking-[0.2em] text-alabaster/45 block">Stock Status Split</span>
            <h2 className="display text-xl text-alabaster mb-3">Healthy vs Low vs Sold Out</h2>
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={stockDonutData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={76} paddingAngle={2}>
                    {stockDonutData.map((_, i) => (
                      <Cell key={i} fill={DONUT_COLORS[i % DONUT_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: '#2C221E', borderColor: 'rgba(248,245,240,0.2)', color: '#F8F5F0', fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex justify-center gap-6 text-[11px] pt-2">
              {stockDonutData.map((d, i) => (
                <div key={d.name} className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5" style={{ backgroundColor: DONUT_COLORS[i] }} />
                  <span className="text-alabaster/75">{d.name}: {d.value}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="border border-alabaster/15 bg-espresso p-5">
            <span className="text-[10px] uppercase tracking-[0.2em] text-alabaster/45 block">Physical Stock</span>
            <h2 className="display text-xl text-alabaster mb-3">Units on Hand by Category</h2>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={unitsByCategory}>
                  <CartesianGrid vertical={false} stroke="rgba(248,245,240,0.08)" />
                  <XAxis dataKey="category" stroke="rgba(248,245,240,0.5)" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="rgba(248,245,240,0.5)" fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#2C221E', borderColor: 'rgba(248,245,240,0.2)', color: '#F8F5F0', fontSize: '12px' }} />
                  <Bar dataKey="units" fill="#C87D65" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Stock Directory Table */}
        <div className="border border-alabaster/15 bg-espresso">
          <div className="p-4 border-b border-alabaster/15 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-alabaster/40" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search SKU or product..."
                className="w-full h-9 bg-alabaster/5 border border-alabaster/15 pl-8 pr-3 text-[11px] text-alabaster focus:outline-none focus:border-terracotta"
              />
            </div>
            <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="h-9 bg-alabaster/5 border border-alabaster/15 px-3 text-[11px] uppercase text-alabaster">
              <option value="All" className="bg-espresso">All Categories</option>
              {['clothing', 'bottoms', 'bags', 'footwear', 'jewelry'].map((c) => (
                <option key={c} value={c} className="bg-espresso">{c}</option>
              ))}
            </select>
            <select value={stockFilter} onChange={(e) => setStockFilter(e.target.value)} className="h-9 bg-alabaster/5 border border-alabaster/15 px-3 text-[11px] uppercase text-alabaster">
              {['All', 'In Stock', 'Low Stock', 'Out of Stock'].map((s) => (
                <option key={s} value={s} className="bg-espresso">{s}</option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-[12px] border-collapse">
              <thead>
                <tr className="border-b border-alabaster/15 bg-alabaster/[0.04] text-alabaster/55 text-[10px] uppercase tracking-wider">
                  <th className="p-3.5">Product &amp; SKU</th>
                  <th className="p-3.5">Category</th>
                  <th className="p-3.5">Quantity on Hand</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-alabaster/10">
                {filteredProducts.map((p) => {
                  const low = p.stock <= (p.reorder_point ?? 10);
                  return (
                    <tr key={p.id} className="hover:bg-alabaster/[0.03] transition-colors">
                      <td className="p-3.5">
                        <p className="font-medium text-alabaster">{p.name}</p>
                        <p className="text-[10px] font-mono text-alabaster/45">{getProductSku(p)}</p>
                      </td>
                      <td className="p-3.5 uppercase text-[10px] text-alabaster/65">{p.category}</td>
                      <td className="p-3.5 tabular-nums font-medium text-alabaster">{p.stock} pcs</td>
                      <td className="p-3.5">
                        {p.stock === 0 ? (
                          <span className="px-2 py-0.5 border border-red-400/50 text-red-300 text-[9px] uppercase">Out of Stock</span>
                        ) : low ? (
                          <span className="px-2 py-0.5 border border-terracotta/50 text-terracotta text-[9px] uppercase">Low Stock</span>
                        ) : (
                          <span className="px-2 py-0.5 border border-sage/50 text-sage text-[9px] uppercase">In Stock</span>
                        )}
                      </td>
                      <td className="p-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setAdjustProd(p);
                            setAdjustType('Stock-In');
                            setAdjustQty(10);
                            setAdjustReason('');
                          }}
                          className="border border-alabaster/25 px-3 py-1 text-[10px] uppercase tracking-wider hover:border-terracotta hover:text-terracotta inline-flex items-center gap-1.5 transition-colors"
                        >
                          <SlidersHorizontal className="w-3 h-3" />
                          <span>Adjust Stock</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Bottom 2 Panels: Movement Ledger + Damages + Superadmin HQ Restock */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="border border-alabaster/15 bg-espresso p-5 space-y-5">
            <div>
              <span className="text-[10px] uppercase tracking-[0.2em] text-alabaster/45 block">Audit Trail</span>
              <h2 className="display text-xl text-alabaster">Inventory Movement Ledger</h2>
            </div>
            <div className="max-h-64 overflow-y-auto divide-y divide-alabaster/10 text-[12px]">
              {movements.map((m) => (
                <div key={m.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-alabaster font-medium">{m.product_name} <span className="text-[10px] font-mono text-alabaster/45">({m.sku})</span></p>
                    <p className="text-[11px] text-alabaster/55">{m.type} · {m.reason} · <span className="font-mono">{m.ref}</span></p>
                  </div>
                  <span className={`font-mono font-medium ${m.delta >= 0 ? 'text-sage' : 'text-terracotta'}`}>
                    {m.delta >= 0 ? `+${m.delta}` : m.delta}
                  </span>
                </div>
              ))}
            </div>

            <div className="border-t border-alabaster/15 pt-4">
              <span className="text-[10px] uppercase tracking-[0.2em] text-[#E6B8BE] block">Damages Logged</span>
              <div className="mt-2 space-y-2 max-h-40 overflow-y-auto">
                {damages.map((d) => (
                  <div key={d.id} className="p-2.5 border border-[#E6B8BE]/25 bg-[#E6B8BE]/[0.04] flex items-center justify-between text-[11px]">
                    <div>
                      <p className="text-alabaster font-medium">{d.product_name} ({d.qty} unit{d.qty > 1 ? 's' : ''})</p>
                      <p className="text-alabaster/55">{d.reason}</p>
                    </div>
                    <span className="text-[#E6B8BE] font-mono">-{formatCurrency(d.refund_amount)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Suppliers & Superadmin HQ Restock */}
          <div className="border border-alabaster/15 bg-espresso p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-alabaster/15 pb-3">
              <div>
                <span className="text-[10px] uppercase tracking-[0.2em] text-terracotta block">SUPERADMIN HQ BRIDGE</span>
                <h2 className="display text-xl text-alabaster">Suppliers &amp; HQ Restock</h2>
              </div>
              <button
                type="button"
                onClick={handleCheckHqReplies}
                disabled={hqBusy}
                className="border border-alabaster/25 px-3 py-1.5 text-[10px] uppercase tracking-wider hover:border-terracotta hover:text-terracotta flex items-center gap-1.5 transition-colors"
              >
                <RefreshCw className={`w-3 h-3 ${hqBusy ? 'animate-spin' : ''}`} />
                <span>Check HQ Replies</span>
              </button>
            </div>

            <form onSubmit={handleSendHqNote} className="space-y-3 text-[12px]">
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_110px] gap-3">
                <div>
                  <label className="text-[10px] uppercase text-alabaster/55 block mb-1">Product</label>
                  <select value={hqProdId} onChange={(e) => setHqProdId(e.target.value)} className="w-full h-9 bg-alabaster/5 border border-alabaster/20 px-2.5">
                    {products.map((p) => (
                      <option key={p.id} value={p.id} className="bg-espresso">{p.name} ({p.stock} left)</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] uppercase text-alabaster/55 block mb-1">Need Qty (pcs)</label>
                  <input type="number" min={1} value={hqNeedQty} onChange={(e) => setHqNeedQty(Number(e.target.value))} className="w-full h-9 bg-alabaster/5 border border-alabaster/20 px-3" />
                </div>
              </div>
              <div>
                <label className="text-[10px] uppercase text-alabaster/55 block mb-1">Supplier Note for Superadmin HQ</label>
                <textarea rows={2} required value={hqNoteText} onChange={(e) => setHqNoteText(e.target.value)} placeholder="Request PO clearance for Manila atelier batch..." className="w-full bg-alabaster/5 border border-alabaster/20 p-2.5 focus:outline-none focus:border-terracotta" />
              </div>
              <button type="submit" disabled={hqBusy} className="w-full h-9 bg-terracotta text-alabaster text-[10px] uppercase tracking-[0.22em] font-medium hover:bg-terracotta/90 flex items-center justify-center gap-2 transition-colors">
                <Send className="w-3.5 h-3.5" />
                <span>Notify Superadmin HQ</span>
              </button>
            </form>

            <div className="space-y-2 max-h-44 overflow-y-auto pt-2 border-t border-alabaster/10">
              {hqNotes.map((n) => (
                <div key={n.id} className="p-2.5 border border-alabaster/15 text-[11px] flex items-start justify-between gap-2">
                  <div>
                    <p className="text-alabaster font-medium">{n.product_name} · {n.need_qty} pcs</p>
                    <p className="text-alabaster/55">{n.hq_reply || n.note}</p>
                  </div>
                  <span className={`px-2 py-0.5 text-[9px] uppercase border shrink-0 flex items-center gap-1 ${n.status === 'Cleared' ? 'border-sage/50 text-sage' : n.status === 'Supplier Contacted' ? 'border-terracotta/50 text-terracotta' : 'border-[#E6B8BE]/45 text-[#E6B8BE]'}`}>
                    {n.status === 'Cleared' && <CheckCircle2 className="w-2.5 h-2.5" />}
                    {n.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Adjust Stock Modal */}
      <Dialog.Root open={!!adjustProd} onOpenChange={(o) => !o && setAdjustProd(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-espresso/75 backdrop-blur-sm" />
          <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-[92vw] max-w-md bg-espresso border border-alabaster/20 p-6 text-alabaster animate-fade-up focus:outline-none">
            <div className="flex justify-between items-center border-b border-alabaster/15 pb-3 mb-4">
              <Dialog.Title className="display text-2xl">Adjust Stock</Dialog.Title>
              <Dialog.Close asChild>
                <button aria-label="Close"><X className="w-4 h-4" /></button>
              </Dialog.Close>
            </div>
            <form onSubmit={handleAdjustSubmit} className="space-y-4 text-[12px]">
              <p className="text-alabaster/80">{adjustProd?.name} (Current: {adjustProd?.stock} pcs)</p>
              <select value={adjustType} onChange={(e) => setAdjustType(e.target.value as 'Stock-In' | 'Adjustment' | 'Set Physical Count')} className="w-full h-9 bg-alabaster/5 border border-alabaster/20 px-3">
                <option value="Stock-In" className="bg-espresso">Receive Restock Batch (+)</option>
                <option value="Set Physical Count" className="bg-espresso">Set Physical Count (=)</option>
                <option value="Adjustment" className="bg-espresso">Manual Delta (+/-)</option>
              </select>
              <input type="number" required value={adjustQty} onChange={(e) => setAdjustQty(Number(e.target.value))} className="w-full h-9 bg-alabaster/5 border border-alabaster/20 px-3" />
              <input value={adjustReason} onChange={(e) => setAdjustReason(e.target.value)} placeholder="Reason / PO reference" className="w-full h-9 bg-alabaster/5 border border-alabaster/20 px-3" />
              <button type="submit" disabled={busy} className="w-full h-10 bg-terracotta text-alabaster text-[10px] uppercase tracking-[0.2em] font-medium">
                {busy ? 'Syncing…' : 'Confirm Stock Update'}
              </button>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Report Damage Modal */}
      <Dialog.Root open={damageOpen} onOpenChange={setDamageOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-espresso/75 backdrop-blur-sm" />
          <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-[92vw] max-w-md bg-espresso border border-alabaster/20 p-6 text-alabaster animate-fade-up focus:outline-none">
            <div className="flex justify-between items-center border-b border-alabaster/15 pb-3 mb-4">
              <Dialog.Title className="display text-2xl">Report Damage</Dialog.Title>
              <Dialog.Close asChild>
                <button aria-label="Close"><X className="w-4 h-4" /></button>
              </Dialog.Close>
            </div>
            <form onSubmit={handleReportDamage} className="space-y-4 text-[12px]">
              <select value={dmgProdId} onChange={(e) => setDmgProdId(e.target.value)} className="w-full h-9 bg-alabaster/5 border border-alabaster/20 px-3">
                {products.map((p) => (
                  <option key={p.id} value={p.id} className="bg-espresso">{p.name}</option>
                ))}
              </select>
              <input type="number" min={1} required value={dmgQty} onChange={(e) => setDmgQty(Number(e.target.value))} className="w-full h-9 bg-alabaster/5 border border-alabaster/20 px-3" />
              <select value={dmgReason} onChange={(e) => setDmgReason(e.target.value)} className="w-full h-9 bg-alabaster/5 border border-alabaster/20 px-3">
                {['Transit drop', 'Water damage', 'Defective stitching', 'Display wear'].map((r) => (
                  <option key={r} value={r} className="bg-espresso">{r}</option>
                ))}
              </select>
              <textarea rows={2} value={dmgNotes} onChange={(e) => setDmgNotes(e.target.value)} placeholder="Notes (optional)" className="w-full bg-alabaster/5 border border-alabaster/20 p-2.5" />
              <button type="submit" disabled={busy} className="w-full h-10 bg-terracotta text-alabaster text-[10px] uppercase tracking-[0.2em] font-medium">
                {busy ? 'Logging…' : 'Log Damage & Sync'}
              </button>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </StudioShell>
  );
}
