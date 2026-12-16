import React, { useMemo, useState } from 'react';
import { CheckCircle2, LogOut, ShieldCheck } from 'lucide-react';
import { appendActivity, type AdminStoreState, type HouseFilter } from '../../data/adminStore';
import { AnimatedSearchBar } from '../../components/admin/AnimatedSearchBar';
import { MonogramGLogo } from '../../components/BrandLogos';

interface SecurityTabProps {
  mode: 'audit' | 'settings';
  state: AdminStoreState;
  orgFilter: HouseFilter;
  actorEmail: string;
  sessionLoginAt: string;
  onLogout: () => void;
  onUpdateState: (next: AdminStoreState) => void;
}

export const SecurityTab: React.FC<SecurityTabProps> = ({
  mode,
  state,
  orgFilter,
  actorEmail,
  sessionLoginAt,
  onLogout,
  onUpdateState,
}) => {
  const [catFilter, setCatFilter] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [savedToast, setSavedToast] = useState(false);

  const filteredActivity = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.activityLogs.filter((l) => {
      const orgOk = orgFilter === 'All Houses' || l.org === orgFilter;
      const catOk = catFilter === 'All' || l.category === catFilter;
      const qOk =
        !q ||
        l.actor.toLowerCase().includes(q) ||
        l.action.toLowerCase().includes(q) ||
        l.detail.toLowerCase().includes(q);
      return orgOk && catOk && qOk;
    });
  }, [state.activityLogs, orgFilter, catFilter, search]);

  const filteredAuthLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.authLogs.filter((l) => {
      const orgOk = orgFilter === 'All Houses' || l.org === orgFilter;
      const qOk = !q || l.email.toLowerCase().includes(q) || l.reason.toLowerCase().includes(q);
      return orgOk && qOk;
    });
  }, [state.authLogs, orgFilter, search]);

  const saveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateState(
      appendActivity(state, {
        actor: actorEmail,
        org: "She's That Girl Co.",
        action: 'Saved Settings',
        detail: `${state.settings.maxLoginAttempts} attempts / ${state.settings.lockoutHours}h lock`,
        category: 'Settings',
      })
    );
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 2000);
  };

  if (mode === 'settings') {
    const matchedAccount = state.accounts.find(
      (a) => a.email.toLowerCase() === actorEmail.toLowerCase()
    );
    const displayName =
      matchedAccount?.name ||
      (actorEmail.includes('cindy') ? 'Cindy Mae Tabusares' : 'Angelie (Executive)');
    const initials = displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join('') || 'ST';
    return (
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* MY ACCOUNT CARD + LOGOUT (Strictly inside Settings) */}
        <div className="xl:col-span-5 rounded-xl border border-[#AF1718]/20 bg-[#FFFBF8] p-5 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#AF1718]/15 pb-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#AF1718] font-heading text-base font-bold text-white">
                  {initials}
                </div>
                <div>
                  <h2 className="font-heading text-lg font-bold text-[#2A1216]">My Account</h2>
                  <p className="text-xs text-[#6E5A5E]">Executive Superadmin Session</p>
                </div>
              </div>
              <MonogramGLogo className="w-14 h-14 shrink-0" />
            </div>

            <div className="grid grid-cols-1 gap-2.5 text-xs">
              <div className="rounded-lg bg-[#FFF6F2] border border-[#AF1718]/10 px-3.5 py-2.5 flex justify-between">
                <span className="text-[#6E5A5E]">Name</span>
                <span className="font-semibold text-[#2A1216]">{displayName}</span>
              </div>
              <div className="rounded-lg bg-[#FFF6F2] border border-[#AF1718]/10 px-3.5 py-2.5 flex justify-between">
                <span className="text-[#6E5A5E]">Email</span>
                <span className="font-semibold text-[#2A1216]">{actorEmail}</span>
              </div>
              <div className="rounded-lg bg-[#FFF6F2] border border-[#AF1718]/10 px-3.5 py-2.5 flex justify-between">
                <span className="text-[#6E5A5E]">Signed In At</span>
                <span className="font-mono text-[#2A1216]">{sessionLoginAt}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#AF1718] py-2.5 text-xs font-subheading tracking-widest text-white hover:bg-[#8E1213] transition cursor-pointer shadow-sm"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Log Out of House Administration</span>
          </button>
        </div>

        {/* Store & Security Rules */}
        <form
          onSubmit={saveSettings}
          className="xl:col-span-7 rounded-xl border border-[#AF1718]/20 bg-[#FFFBF8] p-5 space-y-4 text-xs"
        >
          <div className="flex items-center gap-2 border-b border-[#AF1718]/15 pb-3">
            <ShieldCheck className="w-4 h-4 text-[#AF1718]" />
            <h2 className="font-heading text-lg font-bold text-[#2A1216]">
              Security, Lockout Rules &amp; Store Settings
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[#6E5A5E] mb-1">Max Failed Attempts</label>
              <input
                type="number"
                min={1}
                max={10}
                value={state.settings.maxLoginAttempts}
                onChange={(e) =>
                  onUpdateState({
                    ...state,
                    settings: { ...state.settings, maxLoginAttempts: Number(e.target.value) || 3 },
                  })
                }
                className="w-full rounded-lg border border-[#AF1718]/20 bg-white px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-[#6E5A5E] mb-1">Lockout Hours</label>
              <input
                type="number"
                min={1}
                max={24}
                value={state.settings.lockoutHours}
                onChange={(e) =>
                  onUpdateState({
                    ...state,
                    settings: { ...state.settings, lockoutHours: Number(e.target.value) || 5 },
                  })
                }
                className="w-full rounded-lg border border-[#AF1718]/20 bg-white px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-[#6E5A5E] mb-1">Store Email</label>
              <input
                type="email"
                value={state.settings.houseEmail}
                onChange={(e) =>
                  onUpdateState({
                    ...state,
                    settings: { ...state.settings, houseEmail: e.target.value },
                  })
                }
                className="w-full rounded-lg border border-[#AF1718]/20 bg-white px-3 py-2"
              />
            </div>
          </div>

          <div className="space-y-2.5 pt-1">
            <label className="flex items-center gap-2 cursor-pointer text-[#2A1216]">
              <input
                type="checkbox"
                checked={state.settings.mfaRequired}
                onChange={(e) =>
                  onUpdateState({
                    ...state,
                    settings: { ...state.settings, mfaRequired: e.target.checked },
                  })
                }
                className="accent-[#AF1718]"
              />
              <span>Require Safety PIN (111805) for Account Creation, Password Reset, Ban &amp; Delete</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer text-[#2A1216]">
              <input
                type="checkbox"
                checked={state.settings.autoNightlyEtl}
                onChange={(e) =>
                  onUpdateState({
                    ...state,
                    settings: { ...state.settings, autoNightlyEtl: e.target.checked },
                  })
                }
                className="accent-[#AF1718]"
              />
              <span>Automated Hourly / Nightly ETL Data Cleaning &amp; Star-Schema Sync</span>
            </label>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-[#AF1718]/15">
            {savedToast ? (
              <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                <CheckCircle2 className="w-4 h-4" /> Settings saved
              </span>
            ) : (
              <span className="text-[#6E5A5E]">Changes logged to Audit Trail</span>
            )}
            <button
              type="submit"
              className="rounded-full bg-[#2A1216] px-5 py-2 text-xs font-subheading tracking-widest text-white hover:bg-[#AF1718] transition cursor-pointer"
            >
              Save Settings
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="font-subheading text-[9px] tracking-[0.2em] text-[#AF1718]">
              Category A · System 4 Master Audit Log
            </span>
            <h2 className="font-heading text-base font-bold text-[#2A1216]">
              Admin Activity &amp; Remote Operation Audit Log
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <AnimatedSearchBar value={search} onChange={setSearch} placeholder="Search actor or action…" />
            <div className="flex flex-wrap gap-1">
              {['All', 'Auth', 'Account', 'Order', 'Inventory', 'OLAP', 'ETL', 'Inquiry'].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCatFilter(c)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                    catFilter === c ? 'bg-[#AF1718] text-white' : 'bg-[#FFDCE8]/45 text-[#2A1216]'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="max-h-64 overflow-y-auto overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#AF1718]/15 text-[11px] font-medium text-[#6E5A5E]">
                <th className="py-2 pr-3">Timestamp</th>
                <th className="py-2 px-3">Actor</th>
                <th className="py-2 px-3">Org</th>
                <th className="py-2 px-3">Action</th>
                <th className="py-2 pl-3">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2ECEA]">
              {filteredActivity.map((log) => (
                <tr key={log.id} className="hover:bg-[#FFDCE8]/20">
                  <td className="py-2 pr-3 whitespace-nowrap font-mono text-[11px] text-[#6E5A5E]">
                    {log.date} {log.timestamp}
                  </td>
                  <td className="py-2 px-3 font-medium text-[#2A1216]">{log.actor}</td>
                  <td className="py-2 px-3 text-[#6E5A5E]">{log.org}</td>
                  <td className="py-2 px-3 font-medium text-[#AF1718]">{log.action}</td>
                  <td className="py-2 pl-3 text-[#4E3E41]">{log.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8] p-4 space-y-3">
        <h2 className="font-heading text-base font-bold text-[#2A1216]">Sign-In &amp; Lockout Log</h2>
        <div className="max-h-60 overflow-y-auto overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#AF1718]/15 text-[11px] font-medium text-[#6E5A5E]">
                <th className="py-2 pr-3">Timestamp</th>
                <th className="py-2 px-3">Email</th>
                <th className="py-2 px-3">Org</th>
                <th className="py-2 px-3">Status</th>
                <th className="py-2 pl-3">Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2ECEA]">
              {filteredAuthLogs.map((a) => (
                <tr key={a.id} className="hover:bg-[#FFDCE8]/20">
                  <td className="py-2 pr-3 whitespace-nowrap font-mono text-[11px] text-[#6E5A5E]">
                    {a.date} {a.timestamp}
                  </td>
                  <td className="py-2 px-3 font-medium text-[#2A1216]">{a.email}</td>
                  <td className="py-2 px-3 text-[#6E5A5E]">{a.org}</td>
                  <td className="py-2 px-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        a.status === 'Success'
                          ? 'bg-emerald-50 text-emerald-700'
                          : a.status === 'Logged Out'
                          ? 'bg-gray-100 text-gray-600'
                          : 'bg-[#FFDCE8] text-[#AF1718]'
                      }`}
                    >
                      {a.status}
                    </span>
                  </td>
                  <td className="py-2 pl-3 text-[#4E3E41]">{a.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
