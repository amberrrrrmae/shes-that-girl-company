'use client';

import React, { useEffect, useState } from 'react';
import { Check, Sparkles } from 'lucide-react';
import { StudioShell } from '@/components/studio/StudioShell';
import {
  adjustCustomerPoints,
  DEFAULT_STORE_SETTINGS,
  getCustomerRewards,
  getRewardsLedger,
  getStoreSettings,
  saveStoreSettings,
} from '@/lib/admin-data';
import { CustomerReward, RewardsLedgerEntry, StoreSettings } from '@/lib/types';
import { POINTS_CAP } from '@/lib/points';
import { useToast } from '@/components/Toaster';

export default function StudioRewardsPage() {
  const { toast } = useToast();
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [customers, setCustomers] = useState<CustomerReward[]>([]);
  const [ledger, setLedger] = useState<RewardsLedgerEntry[]>([]);
  const [selectedEmail, setSelectedEmail] = useState('');
  const [delta, setDelta] = useState(150);
  const [reason, setReason] = useState('Atelier milestone bonus');

  const loadAll = async () => {
    const [cfg, custs, led] = await Promise.all([
      getStoreSettings(),
      getCustomerRewards(),
      getRewardsLedger(),
    ]);
    setSettings(cfg);
    setCustomers(custs);
    setLedger(led);
    if (!selectedEmail && custs[0]) setSelectedEmail(custs[0].email);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleSaveRules = async (e: React.FormEvent) => {
    e.preventDefault();
    const clamped: StoreSettings = { ...settings, points_cap: Math.min(POINTS_CAP, Math.max(100, settings.points_cap || POINTS_CAP)) };
    setSettings(clamped);
    await saveStoreSettings(clamped);
    toast({ title: 'Rules saved', description: `Earn rate and ${clamped.points_cap}-pt cap updated live.` });
  };

  const handleAdjustPoints = async (e: React.FormEvent) => {
    e.preventDefault();
    const c = customers.find((x) => x.email === selectedEmail);
    if (!c) return;
    const res = await adjustCustomerPoints({
      email: c.email,
      name: c.name,
      currentPoints: c.points,
      delta,
      reason,
      pointsCap: POINTS_CAP,
    });
    await loadAll();
    const msg =
      delta > 0 && res.appliedDelta < delta
        ? res.appliedDelta === 0
          ? `${c.name} is at/above ${POINTS_CAP} pts — earnings paused (${res.points} pts preserved).`
          : `Credited +${res.appliedDelta} of +${delta} pts (${res.points} / ${POINTS_CAP} points).`
        : `${c.name} balance updated to ${res.points} pts & logged.`;
    toast({ title: 'Atelier Points Synced', description: msg });
  };

  return (
    <StudioShell>
      <div className="flex flex-col gap-6 max-w-7xl mx-auto">
        <div className="border-b border-alabaster/15 pb-5 animate-fade-up">
          <span className="text-[9px] uppercase tracking-[0.26em] text-terracotta block mb-1 font-semibold">
            LOYALTY &amp; ATELIER CREDITS
          </span>
          <h1 className="display text-3xl md:text-4xl text-alabaster">Rewards &amp; Credits</h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Points Program Rules & Caps */}
          <form onSubmit={handleSaveRules} className="border border-alabaster/15 bg-espresso p-5 space-y-4 text-[12px] animate-fade-up">
            <div className="flex items-center gap-2 text-terracotta border-b border-alabaster/15 pb-3">
              <Sparkles className="w-4 h-4" />
              <span className="text-[10px] uppercase tracking-[0.2em] font-medium">Points Program Rules &amp; Caps</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[10px] uppercase text-alabaster/55 block mb-1">Earn Rate (₱ / 1 Pt)</label>
                <input
                  type="number"
                  min={1}
                  value={settings.earn_rate_peso ?? 100}
                  onChange={(e) => setSettings({ ...settings, earn_rate_peso: Number(e.target.value) })}
                  className="w-full h-9 bg-alabaster/5 border border-alabaster/20 px-3"
                />
              </div>
              <div>
                <label className="text-[10px] uppercase text-alabaster/55 block mb-1">Redeem Value (₱ / Pt)</label>
                <input
                  type="number"
                  min={1}
                  value={settings.redemption_value_peso ?? 1}
                  onChange={(e) => setSettings({ ...settings, redemption_value_peso: Number(e.target.value) })}
                  className="w-full h-9 bg-alabaster/5 border border-alabaster/20 px-3"
                />
              </div>
              <div>
                <label className="text-[10px] uppercase text-alabaster/55 block mb-1">Max Points Cap</label>
                <input
                  type="number"
                  min={100}
                  max={POINTS_CAP}
                  value={Math.min(POINTS_CAP, settings.points_cap || POINTS_CAP)}
                  onChange={(e) => setSettings({ ...settings, points_cap: Math.min(POINTS_CAP, Number(e.target.value)) })}
                  className="w-full h-9 bg-alabaster/5 border border-alabaster/20 px-3"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 text-[11px] text-alabaster/70 pt-1">
              <div className="border border-alabaster/15 p-2.5">Blush: 0 – 499 pts</div>
              <div className="border border-terracotta/45 p-2.5 text-terracotta">Cap: 500 / 500 pts</div>
              <div className="border border-alabaster/15 p-2.5 text-alabaster/55">Above 500: Paused</div>
            </div>
            <button type="submit" className="h-9 bg-terracotta text-alabaster px-5 text-[10px] uppercase tracking-[0.2em] flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5" /> Save Program Rules
            </button>
          </form>

          {/* Manual Points Adjustment */}
          <form onSubmit={handleAdjustPoints} className="border border-alabaster/15 bg-espresso p-5 space-y-4 text-[12px] animate-fade-up">
            <div className="border-b border-alabaster/15 pb-3">
              <span className="text-[10px] uppercase tracking-[0.2em] text-alabaster/50 block">LEDGER SYNC</span>
              <h2 className="display text-xl text-alabaster">Manual Customer Points Adjustment</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_110px] gap-3">
              <select value={selectedEmail} onChange={(e) => setSelectedEmail(e.target.value)} className="w-full h-9 bg-alabaster/5 border border-alabaster/20 px-3">
                {customers.map((c) => (
                  <option key={c.email} value={c.email} className="bg-espresso">
                    {c.name} — {c.points} pts ({c.tier})
                  </option>
                ))}
              </select>
              <input type="number" value={delta} onChange={(e) => setDelta(Number(e.target.value))} className="w-full h-9 bg-alabaster/5 border border-alabaster/20 px-3" />
            </div>
            <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Adjustment reason" className="w-full h-9 bg-alabaster/5 border border-alabaster/20 px-3" />
            <button type="submit" className="h-9 border border-terracotta text-terracotta hover:bg-terracotta hover:text-alabaster px-5 text-[10px] uppercase tracking-[0.2em] transition-colors">
              Apply &amp; Sync Ledger
            </button>
          </form>
        </div>

        {/* Ledger Table */}
        <div className="border border-alabaster/15 bg-espresso p-5 space-y-3">
          <span className="text-[10px] uppercase tracking-[0.2em] text-alabaster/45 block">Points Transactions Ledger</span>
          <div className="divide-y divide-alabaster/10 text-[12px]">
            {ledger.map((l) => (
              <div key={l.id} className="py-2.5 flex justify-between items-center">
                <div>
                  <span className="text-alabaster font-medium">{l.customer_email}</span>
                  <span className="text-alabaster/55 ml-3">{l.reason}</span>
                </div>
                <div className="font-mono">
                  <span className={l.delta >= 0 ? 'text-sage' : 'text-terracotta'}>{l.delta >= 0 ? `+${l.delta}` : l.delta}</span>
                  <span className="text-alabaster/45 ml-3">Bal: {l.balance_after}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Formal Poetic Policy Terms */}
        <div className="border border-alabaster/15 bg-espresso p-6 space-y-3">
          <span className="text-[10px] uppercase tracking-[0.24em] text-terracotta block">HOUSE CHARTER</span>
          <h2 className="display text-2xl text-alabaster">The Fitte Atelier Credits Covenant</h2>
          <p className="text-[12.5px] text-alabaster/70 leading-relaxed max-w-4xl">
            Every Fitte piece is cut slowly, and every Atelier Point follows the same measured cadence. Credits accrue solely on settled, unreturned orders at ₱{settings.earn_rate_peso ?? 100} per Point and carry a strict standing balance cap of {POINTS_CAP} Points per client account. New earnings pause once a balance reaches 500 / 500 points (existing balances above 500 are preserved until redeemed below the cap). Redeeming 500 Atelier Points makes one eligible unit free per order; eligible cancellations restore those 500 points once in the ledger.
          </p>
        </div>
      </div>
    </StudioShell>
  );
}
