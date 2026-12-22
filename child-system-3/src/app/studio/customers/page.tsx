'use client';

import React, { useEffect, useMemo, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Plus, Search, X } from 'lucide-react';
import { StudioShell } from '@/components/studio/StudioShell';
import { getOrders } from '@/lib/data';
import { subscribeToTable } from '@/lib/supabase';
import {
  adjustCustomerPoints,
  CustomerProfileRow,
  getCustomerProfiles,
  getCustomerRewards,
  getStoreSettings,
} from '@/lib/admin-data';
import { CustomerReward, Order } from '@/lib/types';
import { POINTS_CAP } from '@/lib/points';
import { formatCurrency } from '@/lib/format';
import { useToast } from '@/components/Toaster';

interface CustomerDirectoryRow {
  id?: string;
  email: string;
  name: string;
  location: string;
  phone: string;
  address: string;
  spend: number;
  orderCount: number;
  points: number;
  tier: CustomerReward['tier'];
}

export default function StudioCustomersPage() {
  const { toast } = useToast();
  const [profiles, setProfiles] = useState<CustomerProfileRow[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [rewards, setRewards] = useState<CustomerReward[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [pointsCap, setPointsCap] = useState(POINTS_CAP);

  // Add points modal
  const [selected, setSelected] = useState<CustomerDirectoryRow | null>(null);
  const [deltaPts, setDeltaPts] = useState(100);
  const [reason, setReason] = useState('Atelier appreciation credit');

  const loadData = async () => {
    const [profs, ords, rews, cfg] = await Promise.all([
      getCustomerProfiles(),
      getOrders(),
      getCustomerRewards(),
      getStoreSettings(),
    ]);
    setProfiles(profs);
    setOrders(ords);
    setRewards(rews);
    setPointsCap(Math.min(POINTS_CAP, cfg.points_cap || POINTS_CAP));
  };

  useEffect(() => {
    loadData();
    const u1 = subscribeToTable('profiles', loadData);
    const u2 = subscribeToTable('orders', loadData);
    const u3 = subscribeToTable('customer_rewards', loadData);
    return () => {
      u1();
      u2();
      u3();
    };
  }, []);

  const directory = useMemo(() => {
    const rewMap = new Map<string, CustomerReward>();
    rewards.forEach((r) => rewMap.set(r.email.toLowerCase(), r));

    const custMap = new Map<string, CustomerDirectoryRow>();

    // 1. Seed with registered profiles so 0-order signups always appear
    for (const p of profiles) {
      const email = p.email.trim().toLowerCase();
      if (!email || custMap.has(email)) continue;
      const rew = rewMap.get(email);
      custMap.set(email, {
        id: p.id,
        email,
        name: p.name || email.split('@')[0],
        location: '—',
        phone: '—',
        address: '—',
        spend: 0,
        orderCount: 0,
        points: rew?.points ?? 0,
        tier: rew?.tier ?? 'Blush',
      });
    }

    // 2. Roll up orders (updates profile rows or adds guest checkouts)
    for (const o of orders) {
      if (o.status === 'cancelled' || o.status === 'refunded') continue;
      const email = o.customer_email.trim().toLowerCase();
      const existing = custMap.get(email);
      const rew = rewMap.get(email);
      if (!existing) {
        custMap.set(email, {
          email,
          name: o.customer_name,
          location: `${o.city}, ${o.province}`,
          phone: o.customer_phone,
          address: `${o.address}, ${o.city}, ${o.province} ${o.postal_code}`,
          spend: o.total,
          orderCount: 1,
          points: rew?.points ?? Math.min(pointsCap, Math.round(o.total / 100)),
          tier: rew?.tier ?? (o.total >= 12000 ? 'Plum' : o.total >= 5000 ? 'Rose' : 'Blush'),
        });
      } else {
        existing.spend += o.total;
        existing.orderCount += 1;
        if (existing.location === '—' && o.city) existing.location = `${o.city}, ${o.province}`;
        if (existing.phone === '—' && o.customer_phone) existing.phone = o.customer_phone;
        if (existing.address === '—' && o.address) existing.address = `${o.address}, ${o.city}, ${o.province} ${o.postal_code}`;
        if (!rew) {
          existing.points = Math.min(pointsCap, Math.round(existing.spend / 100));
          existing.tier = existing.spend >= 12000 ? 'Plum' : existing.spend >= 5000 ? 'Rose' : 'Blush';
        }
      }
    }
    return Array.from(custMap.values()).sort((a, b) => b.spend - a.spend || a.name.localeCompare(b.name));
  }, [profiles, orders, rewards, pointsCap]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return directory;
    return directory.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q)
    );
  }, [directory, searchQuery]);

  const handleAddPoints = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    await adjustCustomerPoints({
      email: selected.email,
      name: selected.name,
      currentPoints: selected.points,
      delta: deltaPts,
      reason,
      pointsCap,
    });
    setSelected(null);
    await loadData();
    toast({ title: 'Points updated', description: `Added ${deltaPts} pts to ${selected.name}.` });
  };

  return (
    <StudioShell>
      <div className="flex flex-col gap-6 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-alabaster/15 pb-5 animate-fade-up">
          <div>
            <span className="text-[9px] uppercase tracking-[0.26em] text-terracotta block mb-1 font-semibold">
              SEGMENT DIRECTORY (2024–2026)
            </span>
            <h1 className="display text-3xl md:text-4xl text-alabaster">Customers</h1>
            <p className="text-[12px] text-alabaster/60 mt-1">
              {directory.length} clients rolled up with 3-year spend, location, contact info, and Fitte Atelier Points balance.
            </p>
          </div>
          <div className="relative w-full md:w-72">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-alabaster/40" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search client, city, email..."
              className="w-full h-9 bg-alabaster/5 border border-alabaster/20 pl-9 pr-3 text-[11px] text-alabaster focus:outline-none focus:border-terracotta"
            />
          </div>
        </div>

        {/* Single-line Clean Table */}
        <div className="border border-alabaster/15 bg-espresso overflow-x-auto animate-fade-up">
          <table className="w-full text-left text-[12px] border-collapse">
            <thead>
              <tr className="border-b border-alabaster/15 bg-alabaster/[0.04] text-alabaster/55 text-[10px] uppercase tracking-wider">
                <th className="p-3.5 whitespace-nowrap">Customer Name</th>
                <th className="p-3.5 whitespace-nowrap">Location</th>
                <th className="p-3.5 whitespace-nowrap">Email</th>
                <th className="p-3.5 whitespace-nowrap">Phone Number</th>
                <th className="p-3.5 whitespace-nowrap">Full Address</th>
                <th className="p-3.5 whitespace-nowrap text-right">3-Yr Spend &amp; Orders</th>
                <th className="p-3.5 whitespace-nowrap text-right">Points Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-alabaster/10">
              {filtered.map((c) => (
                <tr key={c.email} className="hover:bg-alabaster/[0.03] transition-colors whitespace-nowrap">
                  <td className="p-3.5 font-medium text-alabaster">{c.name}</td>
                  <td className="p-3.5 text-alabaster/75">{c.location}</td>
                  <td className="p-3.5 text-alabaster/65">{c.email}</td>
                  <td className="p-3.5 font-mono text-[11px] text-alabaster/65">{c.phone}</td>
                  <td className="p-3.5 text-alabaster/55 max-w-[240px] truncate">{c.address}</td>
                  <td className="p-3.5 text-right tabular-nums">
                    <span className="text-alabaster font-medium">{formatCurrency(c.spend)}</span>
                    <span className="text-[10px] text-alabaster/45 ml-1.5">({c.orderCount})</span>
                  </td>
                  <td className="p-3.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <span className="font-mono text-terracotta font-medium">
                        {c.points > pointsCap ? `${c.points} pts (paused)` : `${c.points} / ${pointsCap} pts`}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setSelected(c);
                          setDeltaPts(100);
                        }}
                        className="border border-alabaster/25 px-2 py-0.5 text-[9px] uppercase tracking-wider hover:border-terracotta hover:text-terracotta inline-flex items-center gap-1 transition-colors"
                      >
                        <Plus className="w-2.5 h-2.5" /> Pts
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog.Root open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-espresso/75 backdrop-blur-sm" />
          <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-[92vw] max-w-md bg-espresso border border-alabaster/20 p-6 text-alabaster animate-fade-up focus:outline-none">
            <div className="flex justify-between items-center border-b border-alabaster/15 pb-3 mb-4">
              <Dialog.Title className="display text-2xl">Add Atelier Points</Dialog.Title>
              <Dialog.Close asChild>
                <button aria-label="Close"><X className="w-4 h-4" /></button>
              </Dialog.Close>
            </div>
            <form onSubmit={handleAddPoints} className="space-y-4 text-[12px]">
              <p className="text-alabaster/80">{selected?.name} ({selected?.points} / {pointsCap} pts)</p>
              <input type="number" required value={deltaPts} onChange={(e) => setDeltaPts(Number(e.target.value))} className="w-full h-9 bg-alabaster/5 border border-alabaster/20 px-3" />
              <input value={reason} onChange={(e) => setReason(e.target.value)} className="w-full h-9 bg-alabaster/5 border border-alabaster/20 px-3" />
              <button type="submit" className="w-full h-10 bg-terracotta text-alabaster text-[10px] uppercase tracking-[0.2em] font-medium">
                Apply Points
              </button>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </StudioShell>
  );
}
