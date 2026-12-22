'use client';

import React, { useEffect, useState } from 'react';
import { Check, Save, Truck } from 'lucide-react';
import { StudioShell } from '@/components/studio/StudioShell';
import {
  DEFAULT_STORE_SETTINGS,
  getShippingZones,
  getStoreSettings,
  recordAdminAuditEvent,
  saveShippingZone,
  saveStoreSettings,
} from '@/lib/admin-data';
import { ShippingZone, StoreSettings } from '@/lib/types';
import { useToast } from '@/components/Toaster';

export default function StudioShippingPage() {
  const { toast } = useToast();
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [zones, setZones] = useState<ShippingZone[]>([]);
  const [savingDefault, setSavingDefault] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([getStoreSettings(), getShippingZones()]).then(([s, z]) => {
      setSettings(s);
      setZones(z);
    });
  }, []);

  const handleSaveDefaultFee = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingDefault(true);
    try {
      await saveStoreSettings({
        ...settings,
        free_shipping_threshold: 0,
      });
      toast({
        title: 'Shipping rule saved',
        description: `Default standard shipping set to ₱${settings.default_shipping_fee} (voucher required for free shipping).`,
      });
    } finally {
      setSavingDefault(false);
    }
  };

  const handleZoneChange = (id: string, patch: Partial<ShippingZone>) => {
    setZones((prev) => prev.map((z) => (z.id === id ? { ...z, ...patch } : z)));
  };

  const handleSaveZone = async (zone: ShippingZone) => {
    setSavingId(zone.id);
    try {
      await saveShippingZone(zone);
      recordAdminAuditEvent('SHIPPING_ZONE_UPDATED', 'jadericsaldua.fitte@stg.ph', `${zone.region}: standard ₱${zone.standard_fee}`, 'info');
      toast({ title: 'Region saved', description: `${zone.region} updated to ₱${zone.standard_fee}.` });
    } finally {
      setSavingId(null);
    }
  };

  return (
    <StudioShell>
      <div className="flex flex-col gap-6 max-w-7xl mx-auto">
        <div className="border-b border-alabaster/15 pb-5 animate-fade-up">
          <span className="text-[9px] uppercase tracking-[0.26em] text-terracotta block mb-1 font-semibold">
            LOGISTICS &amp; TARIFFS
          </span>
          <h1 className="display text-3xl md:text-4xl text-alabaster">Shipping</h1>
          <p className="text-[12px] text-alabaster/60 mt-1">
            Default standard rate &amp; all 17 Philippine Regions shipping matrix. No free shipping unless customer applies a Free Shipping voucher.
          </p>
        </div>

        {/* Editable Default Standard Shipping Fee */}
        <form
          onSubmit={handleSaveDefaultFee}
          className="border border-alabaster/15 bg-espresso p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4 animate-fade-up"
        >
          <div className="space-y-1 max-w-xl">
            <div className="flex items-center gap-2 text-terracotta">
              <Truck className="w-4 h-4" />
              <span className="text-[10px] uppercase tracking-[0.2em] font-medium">
                Default Standard Shipping Configuration
              </span>
            </div>
            <p className="text-[12px] text-alabaster/65">
              Base standard shipping fee applies flatly at checkout unless a Free Shipping voucher (`FREESHIP26`) is redeemed.
            </p>
          </div>
          <div className="flex items-end gap-3 shrink-0">
            <div>
              <label className="text-[10px] uppercase text-alabaster/55 block mb-1">Standard Fee (₱)</label>
              <input
                type="number"
                min={0}
                value={settings.default_shipping_fee}
                onChange={(e) => setSettings({ ...settings, default_shipping_fee: Number(e.target.value) })}
                className="w-32 h-10 bg-alabaster/5 border border-alabaster/25 px-3 text-[13px] text-alabaster focus:outline-none focus:border-terracotta"
              />
            </div>
            <button
              type="submit"
              disabled={savingDefault}
              className="h-10 bg-terracotta text-alabaster px-5 text-[10px] uppercase tracking-[0.2em] font-medium hover:bg-terracotta/90 flex items-center gap-1.5 transition-colors"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{savingDefault ? 'Saving…' : 'Save Rate'}</span>
            </button>
          </div>
        </form>

        {/* All 17 Philippine Regions Table */}
        <div className="border border-alabaster/15 bg-espresso overflow-x-auto animate-fade-up">
          <div className="px-4 py-3 border-b border-alabaster/15 flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-[0.2em] text-alabaster/60">
              All {zones.length} Philippine Regions
            </span>
          </div>
          <table className="w-full text-left text-[12px] border-collapse">
            <thead>
              <tr className="border-b border-alabaster/15 bg-alabaster/[0.04] text-alabaster/55 text-[10px] uppercase tracking-wider">
                <th className="p-3.5">Region</th>
                <th className="p-3.5">Key Cities / Coverage</th>
                <th className="p-3.5">Standard Rate (₱)</th>
                <th className="p-3.5">Express (₱)</th>
                <th className="p-3.5">ETA</th>
                <th className="p-3.5">Active</th>
                <th className="p-3.5 text-right">Save</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-alabaster/10">
              {zones.map((z) => (
                <tr key={z.id} className="hover:bg-alabaster/[0.03] transition-colors">
                  <td className="p-3.5 font-medium text-alabaster whitespace-nowrap">{z.region}</td>
                  <td className="p-3.5 text-alabaster/60 text-[11px] max-w-xs">{z.cities}</td>
                  <td className="p-3.5">
                    <input
                      type="number"
                      min={0}
                      value={z.standard_fee}
                      onChange={(e) => handleZoneChange(z.id, { standard_fee: Number(e.target.value) })}
                      className="w-24 h-8 bg-alabaster/5 border border-alabaster/20 px-2 text-alabaster tabular-nums focus:outline-none focus:border-terracotta"
                    />
                  </td>
                  <td className="p-3.5">
                    <input
                      type="number"
                      min={0}
                      value={z.express_fee}
                      onChange={(e) => handleZoneChange(z.id, { express_fee: Number(e.target.value) })}
                      className="w-24 h-8 bg-alabaster/5 border border-alabaster/20 px-2 text-alabaster tabular-nums focus:outline-none focus:border-terracotta"
                    />
                  </td>
                  <td className="p-3.5 text-[11px] text-alabaster/70 whitespace-nowrap">{z.eta_days}</td>
                  <td className="p-3.5">
                    <button
                      type="button"
                      onClick={() => handleZoneChange(z.id, { is_active: !z.is_active })}
                      className={`px-2 py-0.5 border text-[9px] uppercase ${z.is_active ? 'border-sage/50 text-sage' : 'border-alabaster/20 text-alabaster/45'}`}
                    >
                      {z.is_active ? 'Active' : 'Paused'}
                    </button>
                  </td>
                  <td className="p-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleSaveZone(z)}
                      disabled={savingId === z.id}
                      className="border border-alabaster/25 px-3 py-1 text-[10px] uppercase tracking-wider hover:border-terracotta hover:text-terracotta inline-flex items-center gap-1 transition-colors"
                    >
                      <Save className="w-3 h-3" />
                      <span>{savingId === z.id ? '…' : 'Save'}</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </StudioShell>
  );
}
