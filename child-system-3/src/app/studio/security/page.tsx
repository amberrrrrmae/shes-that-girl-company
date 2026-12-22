'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Download,
  Lock,
  Search,
  ShieldAlert,
  Unlock,
} from 'lucide-react';
import { StudioShell } from '@/components/studio/StudioShell';
import {
  DEFAULT_STORE_SETTINGS,
  downloadCsv,
  getLoginAttempts,
  getSecurityLogs,
  getStoreSettings,
  saveStoreSettings,
  unlockEmailLockout,
} from '@/lib/admin-data';
import { LoginAttempt, SecurityLog, StoreSettings } from '@/lib/types';
import { useToast } from '@/components/Toaster';

export default function StudioSecuritySettingsPage() {
  const { toast } = useToast();
  const [attempts, setAttempts] = useState<LoginAttempt[]>([]);
  const [logs, setLogs] = useState<SecurityLog[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [searchQuery, setSearchQuery] = useState('');
  const [eventFilter, setEventFilter] = useState('All');
  const [saving, setSaving] = useState(false);

  const loadAll = async () => {
    const [a, s, cfg] = await Promise.all([
      getLoginAttempts(),
      getSecurityLogs(),
      getStoreSettings(),
    ]);
    setAttempts(a);
    setLogs(s);
    setSettings(cfg);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter((l) => {
      if (eventFilter !== 'All' && l.event !== eventFilter) return false;
      if (q && !l.event.toLowerCase().includes(q) && !l.detail.toLowerCase().includes(q) && !l.actor_email.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [logs, searchQuery, eventFilter]);

  const totalEvents = logs.length + attempts.length;
  const authEventsCount = useMemo(
    () => logs.filter((l) => l.event.includes('AUTH') || l.event.includes('SIGN')).length + attempts.filter((a) => a.success).length,
    [logs, attempts]
  );
  const failedAndLockoutCount = useMemo(
    () => attempts.filter((a) => !a.success).length + logs.filter((l) => l.event.includes('LOCKOUT')).length,
    [attempts, logs]
  );
  const adminChangesCount = useMemo(
    () => logs.filter((l) => !l.event.includes('AUTH') && !l.event.includes('LOCKOUT')).length,
    [logs]
  );

  const uniqueEvents = useMemo(() => Array.from(new Set(logs.map((l) => l.event))), [logs]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveStoreSettings(settings);
      await loadAll();
      toast({ title: 'Settings saved', description: 'Storefront control & 5-strike security parameters updated.' });
    } finally {
      setSaving(false);
    }
  };

  const handleUnlock = async (email: string) => {
    await unlockEmailLockout(email);
    await loadAll();
    toast({ title: 'Unlocked', description: `Cleared lockout strikes for ${email}.` });
  };

  return (
    <StudioShell>
      <div className="flex flex-col gap-6 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-alabaster/15 pb-5 animate-fade-up">
          <div>
            <span className="text-[9px] uppercase tracking-[0.26em] text-terracotta block mb-1 font-semibold">
              APPEND-ONLY LIVE TRAIL &amp; STOREFRONT CONTROL
            </span>
            <h1 className="display text-3xl md:text-4xl text-alabaster">Settings &amp; Admin Audit Log</h1>
          </div>
          <button
            type="button"
            onClick={() =>
              downloadCsv(
                `fitte-audit-log-${new Date().toISOString().slice(0, 10)}.csv`,
                ['Timestamp', 'Event', 'Severity', 'Actor', 'Detail'],
                filteredLogs.map((l) => [l.created_at, l.event, l.severity, l.actor_email, l.detail])
              )
            }
            className="border border-alabaster/25 px-4 h-9 text-[10px] uppercase tracking-wider text-alabaster/80 hover:border-terracotta flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> Download CSV
          </button>
        </div>

        {/* 4 Audit KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 bg-alabaster/15 gap-px border border-alabaster/15 animate-fade-up">
          <div className="bg-espresso p-5">
            <span className="text-[9px] uppercase tracking-[0.2em] text-alabaster/45 block mb-2">Total Logged Events</span>
            <span className="display text-3xl text-alabaster">{totalEvents}</span>
          </div>
          <div className="bg-espresso p-5">
            <span className="text-[9px] uppercase tracking-[0.2em] text-alabaster/45 block mb-2">Logins &amp; Logouts</span>
            <span className="display text-3xl text-sage">{authEventsCount}</span>
          </div>
          <div className="bg-espresso p-5">
            <span className="text-[9px] uppercase tracking-[0.2em] text-alabaster/45 block mb-2">Failed Logins &amp; Lockouts</span>
            <span className="display text-3xl text-[#E6B8BE]">{failedAndLockoutCount}</span>
          </div>
          <div className="bg-espresso p-5">
            <span className="text-[9px] uppercase tracking-[0.2em] text-alabaster/45 block mb-2">Admin Changes</span>
            <span className="display text-3xl text-terracotta">{adminChangesCount}</span>
          </div>
        </div>

        {/* Audit Log Table */}
        <div className="border border-alabaster/15 bg-espresso">
          <div className="p-4 border-b border-alabaster/15 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-alabaster/40" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search actor email, event, details..."
                className="w-full h-9 bg-alabaster/5 border border-alabaster/15 pl-8 pr-3 text-[11px]"
              />
            </div>
            <select value={eventFilter} onChange={(e) => setEventFilter(e.target.value)} className="h-9 bg-alabaster/5 border border-alabaster/15 px-3 text-[11px] uppercase">
              <option value="All" className="bg-espresso">All Modules / Events</option>
              {uniqueEvents.map((ev) => (
                <option key={ev} value={ev} className="bg-espresso">{ev}</option>
              ))}
            </select>
          </div>
          <div className="max-h-72 overflow-y-auto divide-y divide-alabaster/10 text-[12px]">
            {filteredLogs.map((l) => (
              <div key={l.id} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-alabaster/[0.03] transition-colors">
                <div>
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className={`px-2 py-0.5 border text-[9px] uppercase ${l.severity === 'critical' ? 'border-red-400/50 text-red-300' : l.severity === 'warning' ? 'border-terracotta/50 text-terracotta' : 'border-sage/50 text-sage'}`}>
                      {l.event}
                    </span>
                    <span className="text-[11px] text-alabaster/75 font-medium">{l.actor_email}</span>
                  </div>
                  <p className="text-alabaster/65 text-[11.5px]">{l.detail}</p>
                </div>
                <span className="font-mono text-[10px] text-alabaster/45 shrink-0">{l.created_at.replace('T', ' ').slice(0, 19)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom 2 Panels: 5-Strike Lockouts + Storefront Control */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="border border-alabaster/15 bg-espresso p-5 space-y-3">
            <div className="flex items-center gap-2 text-[#E6B8BE] border-b border-alabaster/15 pb-3">
              <ShieldAlert className="w-4 h-4" />
              <span className="text-[10px] uppercase tracking-[0.2em]">5-Strike Sign-In Attempt Monitor</span>
            </div>
            <div className="divide-y divide-alabaster/10 max-h-56 overflow-y-auto text-[12px]">
              {attempts.map((a) => (
                <div key={a.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-medium text-alabaster">{a.email}</p>
                    <p className="text-[10.5px] text-alabaster/50">{a.reason} · {a.created_at.replace('T', ' ').slice(0, 16)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 border text-[9px] uppercase ${a.success ? 'border-sage/50 text-sage' : 'border-red-400/50 text-red-300'}`}>
                      {a.success ? 'OK' : 'Strike'}
                    </span>
                    {!a.success && (
                      <button type="button" onClick={() => handleUnlock(a.email)} className="border border-alabaster/25 px-2 py-0.5 text-[9px] uppercase hover:border-terracotta flex items-center gap-1">
                        <Unlock className="w-2.5 h-2.5" /> Clear
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <form onSubmit={handleSaveSettings} className="border border-alabaster/15 bg-espresso p-5 space-y-3 text-[12px]">
            <div className="flex items-center gap-2 text-terracotta border-b border-alabaster/15 pb-3">
              <Lock className="w-4 h-4" />
              <span className="text-[10px] uppercase tracking-[0.2em]">Storefront &amp; Lockout Controls</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] uppercase text-alabaster/55 block mb-1">Store Name</label>
                <input value={settings.store_name} onChange={(e) => setSettings({ ...settings, store_name: e.target.value })} className="w-full h-9 bg-alabaster/5 border border-alabaster/20 px-3" />
              </div>
              <div>
                <label className="text-[10px] uppercase text-alabaster/55 block mb-1">Support Email</label>
                <input value={settings.support_email} onChange={(e) => setSettings({ ...settings, support_email: e.target.value })} className="w-full h-9 bg-alabaster/5 border border-alabaster/20 px-3" />
              </div>
              <div>
                <label className="text-[10px] uppercase text-alabaster/55 block mb-1">5-Strike Max Fails</label>
                <input type="number" value={settings.lockout_max_attempts} onChange={(e) => setSettings({ ...settings, lockout_max_attempts: Number(e.target.value) })} className="w-full h-9 bg-alabaster/5 border border-alabaster/20 px-3" />
              </div>
              <div>
                <label className="text-[10px] uppercase text-alabaster/55 block mb-1">Lockout Minutes</label>
                <input type="number" value={settings.lockout_minutes} onChange={(e) => setSettings({ ...settings, lockout_minutes: Number(e.target.value) })} className="w-full h-9 bg-alabaster/5 border border-alabaster/20 px-3" />
              </div>
            </div>
            <button type="submit" disabled={saving} className="w-full h-10 bg-terracotta text-alabaster text-[10px] uppercase tracking-[0.2em] flex items-center justify-center gap-2">
              <Check className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving…' : 'Save Storefront Controls'}</span>
            </button>
          </form>
        </div>
      </div>
    </StudioShell>
  );
}
