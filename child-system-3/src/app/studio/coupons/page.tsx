'use client';

import React, { useEffect, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Check, MoreVertical, Plus, X } from 'lucide-react';
import { StudioShell } from '@/components/studio/StudioShell';
import {
  deleteCoupon,
  getCoupons,
  recordAdminAuditEvent,
  saveCoupon,
} from '@/lib/admin-data';
import { Coupon } from '@/lib/types';
import { formatCurrency } from '@/lib/format';
import { useToast } from '@/components/Toaster';

export default function StudioCouponsPage() {
  const { toast } = useToast();
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [modalOpen, setModalOpen] = useState(false);

  const [editing, setEditing] = useState<Coupon | null>(null);
  const [code, setCode] = useState('');
  const [type, setType] = useState<Coupon['type']>('percent');
  const [value, setValue] = useState(10);
  const [benefit, setBenefit] = useState('');
  const [minSpend, setMinSpend] = useState(2500);
  const [usageLimit, setUsageLimit] = useState(100);
  const [expiryDate, setExpiryDate] = useState('2026-12-31');
  const [audience, setAudience] = useState<'All' | 'VIP' | 'First-Time'>('All');

  const loadCoupons = async () => {
    setCoupons(await getCoupons());
  };

  useEffect(() => {
    loadCoupons();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setCode('');
    setType('percent');
    setValue(10);
    setBenefit('');
    setMinSpend(2500);
    setUsageLimit(100);
    setExpiryDate('2026-12-31');
    setAudience('All');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const saved = await saveCoupon({
      id: editing?.id,
      code,
      type,
      value,
      benefit,
      min_spend: minSpend,
      usage_limit: usageLimit,
      expiry_date: expiryDate,
      target_audience: audience,
      status: 'Active',
    });
    recordAdminAuditEvent('COUPON_SAVED', 'jadericsaldua.fitte@stg.ph', `Voucher ${saved.code} (${saved.type} ${saved.value}) saved`, 'info');
    setModalOpen(false);
    await loadCoupons();
    toast({ title: 'Voucher saved', description: `${saved.code} updated live.` });
  };

  const setStatus = async (c: Coupon, nextStatus: Coupon['status']) => {
    await saveCoupon({ ...c, status: nextStatus });
    await loadCoupons();
    toast({ title: `Voucher ${nextStatus}`, description: `${c.code} status updated.` });
  };

  const removeVoucher = async (c: Coupon) => {
    await deleteCoupon(c.id);
    recordAdminAuditEvent('COUPON_DELETED', 'jadericsaldua.fitte@stg.ph', `Deleted voucher ${c.code}`, 'warning');
    await loadCoupons();
    toast({ title: 'Deleted', description: `${c.code} removed.` });
  };

  const statusDot = (s: Coupon['status']) => {
    if (s === 'Active') return { dot: 'bg-emerald-400', label: 'Active', text: 'text-emerald-300' };
    if (s === 'Disabled') return { dot: 'bg-amber-400', label: 'Paused', text: 'text-amber-300' };
    return { dot: 'bg-red-400', label: 'Expired', text: 'text-red-300' };
  };

  return (
    <StudioShell>
      <div className="flex flex-col gap-6 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-alabaster/15 pb-5 animate-fade-up">
          <div>
            <span className="text-[9px] uppercase tracking-[0.26em] text-terracotta block mb-1 font-semibold">
              PROMOTIONS &amp; VOUCHERS
            </span>
            <h1 className="display text-3xl md:text-4xl text-alabaster">Coupons &amp; Vouchers</h1>
            <p className="text-[12px] text-alabaster/55 mt-1">
              Auto-expires past Valid Until date · expiring (&le; 7d) vouchers automatically raise Bell alerts.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="border border-terracotta bg-terracotta text-alabaster hover:bg-alabaster hover:text-espresso px-5 h-10 text-[10px] uppercase tracking-[0.22em] font-medium flex items-center gap-2 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Voucher</span>
          </button>
        </div>

        {/* Vouchers Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 bg-alabaster/15 gap-px border border-alabaster/15 animate-fade-up">
          {coupons.map((c) => {
            const st = statusDot(c.status);
            return (
              <div key={c.id} className="bg-espresso p-5 flex flex-col justify-between gap-4 hover:bg-alabaster/[0.03] transition-colors">
                <div>
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${st.dot}`} />
                      <span className={`text-[10px] uppercase tracking-wider font-medium ${st.text}`}>
                        {st.label}
                      </span>
                    </div>

                    <DropdownMenu.Root>
                      <DropdownMenu.Trigger asChild>
                        <button className="p-1 text-alabaster/55 hover:text-alabaster" aria-label={`Actions for ${c.code}`}>
                          <MoreVertical className="w-4 h-4" />
                        </button>
                      </DropdownMenu.Trigger>
                      <DropdownMenu.Portal>
                        <DropdownMenu.Content align="end" className="z-50 min-w-[140px] bg-espresso border border-alabaster/20 p-1 text-[11px] text-alabaster shadow-xl">
                          <DropdownMenu.Item onSelect={() => setStatus(c, 'Active')} className="px-3 py-1.5 hover:bg-alabaster/10 hover:text-emerald-300 cursor-pointer outline-none">
                            Active
                          </DropdownMenu.Item>
                          <DropdownMenu.Item onSelect={() => setStatus(c, 'Disabled')} className="px-3 py-1.5 hover:bg-alabaster/10 hover:text-amber-300 cursor-pointer outline-none">
                            Pause
                          </DropdownMenu.Item>
                          <DropdownMenu.Item onSelect={() => removeVoucher(c)} className="px-3 py-1.5 hover:bg-red-900/30 text-red-300 cursor-pointer outline-none">
                            Delete
                          </DropdownMenu.Item>
                        </DropdownMenu.Content>
                      </DropdownMenu.Portal>
                    </DropdownMenu.Root>
                  </div>

                  <p className="font-mono text-xl font-semibold text-alabaster tracking-wider mb-1">{c.code}</p>
                  <p className="text-[12px] text-terracotta font-medium mb-1">
                    {c.type === 'percent' ? `${c.value}% Off` : c.type === 'fixed' ? `${formatCurrency(c.value)} Off` : 'Free Shipping Voucher'}
                  </p>
                  <p className="text-[12px] text-alabaster/65">{c.benefit || 'Atelier member privilege'}</p>
                </div>

                <div className="border-t border-alabaster/10 pt-3 grid grid-cols-2 gap-y-1.5 text-[11px] text-alabaster/60">
                  <span>Min Spend: {formatCurrency(c.min_spend)}</span>
                  <span className="text-right">Audience: {c.target_audience || 'All'}</span>
                  <span>Used: {c.used_count} / {c.usage_limit}</span>
                  <span className="text-right font-mono">Until {c.expiry_date}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Create Voucher Modal */}
      <Dialog.Root open={modalOpen} onOpenChange={setModalOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-espresso/75 backdrop-blur-sm" />
          <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-[92vw] max-w-lg bg-espresso border border-alabaster/20 p-6 text-alabaster animate-fade-up focus:outline-none">
            <div className="flex justify-between items-center border-b border-alabaster/15 pb-3 mb-4">
              <Dialog.Title className="display text-2xl">Create Voucher / Coupon</Dialog.Title>
              <Dialog.Close asChild>
                <button aria-label="Close"><X className="w-4 h-4" /></button>
              </Dialog.Close>
            </div>
            <form onSubmit={handleSave} className="space-y-3 text-[12px]">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] uppercase text-alabaster/55 block mb-1">Code *</label>
                  <input required value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="ATELIER20" className="w-full h-9 bg-alabaster/5 border border-alabaster/20 px-3 font-mono uppercase" />
                </div>
                <div>
                  <label className="text-[10px] uppercase text-alabaster/55 block mb-1">Type</label>
                  <select value={type} onChange={(e) => setType(e.target.value as Coupon['type'])} className="w-full h-9 bg-alabaster/5 border border-alabaster/20 px-2.5">
                    <option value="percent" className="bg-espresso">Percentage (%)</option>
                    <option value="fixed" className="bg-espresso">Fixed (₱)</option>
                    <option value="free_shipping" className="bg-espresso">Free Shipping</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] uppercase text-alabaster/55 block mb-1">Discount Value</label>
                  <input type="number" required value={value} onChange={(e) => setValue(Number(e.target.value))} className="w-full h-9 bg-alabaster/5 border border-alabaster/20 px-3" />
                </div>
                <div>
                  <label className="text-[10px] uppercase text-alabaster/55 block mb-1">Target Audience</label>
                  <select value={audience} onChange={(e) => setAudience(e.target.value as 'All' | 'VIP' | 'First-Time')} className="w-full h-9 bg-alabaster/5 border border-alabaster/20 px-2.5">
                    <option value="All" className="bg-espresso">All</option>
                    <option value="VIP" className="bg-espresso">VIP</option>
                    <option value="First-Time" className="bg-espresso">First-Time</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="text-[10px] uppercase text-alabaster/55 block mb-1">Benefit Description</label>
                <input value={benefit} onChange={(e) => setBenefit(e.target.value)} placeholder="15% off washed linen drop" className="w-full h-9 bg-alabaster/5 border border-alabaster/20 px-3" />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-[10px] uppercase text-alabaster/55 block mb-1">Min Spend (₱)</label>
                  <input type="number" value={minSpend} onChange={(e) => setMinSpend(Number(e.target.value))} className="w-full h-9 bg-alabaster/5 border border-alabaster/20 px-3" />
                </div>
                <div>
                  <label className="text-[10px] uppercase text-alabaster/55 block mb-1">Usage Limit</label>
                  <input type="number" value={usageLimit} onChange={(e) => setUsageLimit(Number(e.target.value))} className="w-full h-9 bg-alabaster/5 border border-alabaster/20 px-3" />
                </div>
                <div>
                  <label className="text-[10px] uppercase text-alabaster/55 block mb-1">Valid Until</label>
                  <input type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} className="w-full h-9 bg-alabaster/5 border border-alabaster/20 px-2" />
                </div>
              </div>
              <button type="submit" className="w-full h-10 bg-terracotta text-alabaster text-[10px] uppercase tracking-[0.22em] font-medium flex items-center justify-center gap-2 mt-2">
                <Check className="w-3.5 h-3.5" />
                <span>Save Voucher</span>
              </button>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </StudioShell>
  );
}
