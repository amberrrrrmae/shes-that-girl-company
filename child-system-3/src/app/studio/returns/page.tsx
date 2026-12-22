'use client';

import React, { useEffect, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Check, Plus, X } from 'lucide-react';
import { StudioShell } from '@/components/studio/StudioShell';
import { getProducts } from '@/lib/data';
import { subscribeToTable } from '@/lib/supabase';
import {
  createReturnDamage,
  getProductSku,
  getReturnDamages,
  updateReturnDamageStatus,
} from '@/lib/admin-data';
import { Product, ReturnDamage } from '@/lib/types';
import { formatCurrency } from '@/lib/format';
import { useToast } from '@/components/Toaster';

export default function StudioReturnsPage() {
  const { toast } = useToast();
  const [items, setItems] = useState<ReturnDamage[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [openLog, setOpenLog] = useState(false);

  const [orderNumber, setOrderNumber] = useState('FT-');
  const [productId, setProductId] = useState('');
  const [type, setType] = useState<'return' | 'damage'>('return');
  const [qty, setQty] = useState(1);
  const [reason, setReason] = useState('');
  const [disposition, setDisposition] = useState<ReturnDamage['disposition']>('Restock');
  const [refundAmount, setRefundAmount] = useState(0);
  const [busy, setBusy] = useState(false);

  const loadAll = async () => {
    const [rd, prods] = await Promise.all([
      getReturnDamages(),
      getProducts({ includeDrafts: true, limit: 300 }).then((r) => r.items),
    ]);
    setItems(rd);
    setProducts(prods);
    if (!productId && prods[0]) setProductId(prods[0].id);
  };

  useEffect(() => {
    loadAll();
    const u1 = subscribeToTable('return_damages', loadAll);
    return () => u1();
  }, []);

  const handleAction = async (item: ReturnDamage, status: ReturnDamage['status']) => {
    try {
      await updateReturnDamageStatus(item, status);
      toast({ title: 'Updated', description: `${item.order_number} marked ${status}.` });
      await loadAll();
    } catch (err: unknown) {
      toast({ title: 'Supabase error', description: err instanceof Error ? err.message : 'Update failed' });
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const prod = products.find((p) => p.id === productId);
    if (!prod) return;
    setBusy(true);
    try {
      await createReturnDamage({
        order_number: orderNumber.trim() || `FT-${Date.now().toString().slice(-5)}`,
        sku: getProductSku(prod),
        product_id: prod.id,
        product_name: prod.name,
        type,
        qty: Number(qty),
        reason: reason.trim(),
        disposition,
        status: 'Pending',
        refund_amount: Number(refundAmount),
      });
      toast({ title: 'Logged', description: `${type} recorded in Supabase.` });
      setOpenLog(false);
      await loadAll();
    } catch (err: unknown) {
      toast({ title: 'Supabase error', description: err instanceof Error ? err.message : 'Create failed' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <StudioShell>
      <div className="flex flex-col gap-6 max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 border-b border-alabaster/15 pb-5">
          <div>
            <span className="text-[9px] uppercase tracking-[0.24em] text-terracotta block mb-1 font-semibold">
              POST-PURCHASE & QA
            </span>
            <h1 className="display text-3xl md:text-4xl text-alabaster">Returns &amp; Damages</h1>
          </div>
          <button
            type="button"
            onClick={() => setOpenLog(true)}
            className="border border-terracotta text-terracotta hover:bg-terracotta hover:text-alabaster px-4 py-2 text-[10px] uppercase tracking-[0.2em] font-medium flex items-center gap-2"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Log Return / Damage</span>
          </button>
        </div>

        <div className="border border-alabaster/15 bg-espresso overflow-x-auto">
          <table className="w-full text-left text-[12px] border-collapse">
            <thead>
              <tr className="border-b border-alabaster/15 bg-alabaster/5 text-alabaster/70 text-[10px] uppercase tracking-wider">
                <th className="p-3.5 border-r border-alabaster/15">Order</th>
                <th className="p-3.5 border-r border-alabaster/15">SKU / Piece</th>
                <th className="p-3.5 border-r border-alabaster/15">Type</th>
                <th className="p-3.5 border-r border-alabaster/15 text-center">Qty</th>
                <th className="p-3.5 border-r border-alabaster/15">Reason</th>
                <th className="p-3.5 border-r border-alabaster/15">Disposition</th>
                <th className="p-3.5 border-r border-alabaster/15">Status</th>
                <th className="p-3.5 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-alabaster/10">
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-alabaster/[0.03]">
                  <td className="p-3.5 border-r border-alabaster/15 font-mono text-alabaster">{item.order_number}</td>
                  <td className="p-3.5 border-r border-alabaster/15">
                    <span className="text-alabaster block">{item.product_name}</span>
                    <span className="text-[10px] font-mono text-alabaster/45">{item.sku}</span>
                  </td>
                  <td className="p-3.5 border-r border-alabaster/15 uppercase text-[10px]">{item.type}</td>
                  <td className="p-3.5 border-r border-alabaster/15 text-center tabular-nums">{item.qty}</td>
                  <td className="p-3.5 border-r border-alabaster/15 text-alabaster/75">
                    {item.reason}
                    {item.refund_amount > 0 && (
                      <span className="block text-[10px] text-terracotta">Refund: {formatCurrency(item.refund_amount)}</span>
                    )}
                  </td>
                  <td className="p-3.5 border-r border-alabaster/15 text-alabaster/75">{item.disposition}</td>
                  <td className="p-3.5 border-r border-alabaster/15">
                    <span className="border border-alabaster/25 px-2 py-0.5 text-[10px] uppercase">{item.status}</span>
                  </td>
                  <td className="p-3.5 text-center">
                    <div className="inline-flex items-center gap-1.5 text-[10px] uppercase">
                      {item.status === 'Pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleAction(item, 'Approved')}
                            className="border border-[#7F8E7B] text-[#7F8E7B] px-2 py-1 hover:bg-[#7F8E7B] hover:text-alabaster"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAction(item, 'Rejected')}
                            className="border border-red-400 text-red-400 px-2 py-1 hover:bg-red-400 hover:text-alabaster"
                          >
                            Reject
                          </button>
                        </>
                      )}
                      {item.status === 'Approved' && (
                        <button
                          type="button"
                          onClick={() => handleAction(item, 'Completed')}
                          className="border border-terracotta text-terracotta px-2 py-1 hover:bg-terracotta hover:text-alabaster inline-flex items-center gap-1"
                        >
                          <Check className="w-3 h-3" />
                          <span>Complete &amp; Sync Stock</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Dialog.Root open={openLog} onOpenChange={setOpenLog}>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-50 bg-espresso/70 backdrop-blur-sm" />
            <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-[92vw] max-w-md bg-espresso border border-alabaster/20 p-6 text-alabaster focus:outline-none">
              <div className="flex items-center justify-between border-b border-alabaster/15 pb-3 mb-5">
                <Dialog.Title className="display text-2xl">Log Return / Damage</Dialog.Title>
                <Dialog.Close asChild>
                  <button className="text-alabaster/50 hover:text-alabaster p-1" aria-label="Close">
                    <X className="w-4 h-4" />
                  </button>
                </Dialog.Close>
              </div>
              <form onSubmit={handleCreate} className="space-y-3.5 text-[13px]">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] uppercase text-alabaster/60 block mb-1">Order #</label>
                    <input value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} required className="w-full h-10 bg-alabaster/5 border border-alabaster/20 px-3 text-alabaster" />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase text-alabaster/60 block mb-1">Type</label>
                    <select value={type} onChange={(e) => setType(e.target.value as 'return' | 'damage')} className="w-full h-10 bg-alabaster/5 border border-alabaster/20 px-3 text-alabaster">
                      <option value="return" className="bg-espresso">Return</option>
                      <option value="damage" className="bg-espresso">Damage</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="text-[10px] uppercase text-alabaster/60 block mb-1">Product</label>
                  <select value={productId} onChange={(e) => setProductId(e.target.value)} className="w-full h-10 bg-alabaster/5 border border-alabaster/20 px-3 text-alabaster">
                    {products.map((p) => (
                      <option key={p.id} value={p.id} className="bg-espresso">{p.name}</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-[10px] uppercase text-alabaster/60 block mb-1">Qty</label>
                    <input type="number" min={1} value={qty} onChange={(e) => setQty(Number(e.target.value))} className="w-full h-10 bg-alabaster/5 border border-alabaster/20 px-3 text-alabaster" />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase text-alabaster/60 block mb-1">Disposition</label>
                    <select value={disposition} onChange={(e) => setDisposition(e.target.value as ReturnDamage['disposition'])} className="w-full h-10 bg-alabaster/5 border border-alabaster/20 px-2 text-alabaster">
                      <option value="Restock" className="bg-espresso">Restock</option>
                      <option value="Write-off" className="bg-espresso">Write-off</option>
                      <option value="Repair" className="bg-espresso">Repair</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] uppercase text-alabaster/60 block mb-1">Refund ₱</label>
                    <input type="number" min={0} value={refundAmount} onChange={(e) => setRefundAmount(Number(e.target.value))} className="w-full h-10 bg-alabaster/5 border border-alabaster/20 px-3 text-alabaster" />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] uppercase text-alabaster/60 block mb-1">Reason</label>
                  <input value={reason} onChange={(e) => setReason(e.target.value)} required placeholder="Seam defect / Wrong size" className="w-full h-10 bg-alabaster/5 border border-alabaster/20 px-3 text-alabaster" />
                </div>
                <button type="submit" disabled={busy} className="w-full h-11 bg-terracotta text-alabaster text-[10px] uppercase tracking-[0.2em] font-medium">
                  {busy ? 'Saving...' : 'Submit Entry'}
                </button>
              </form>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </div>
    </StudioShell>
  );
}
