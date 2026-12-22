import React, { useMemo, useState } from 'react';
import {
  UserPlus,
  KeyRound,
  PauseCircle,
  Ban,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import { AnimatedSearchBar } from '../../components/admin/AnimatedSearchBar';
import {
  appendActivity,
  formatPHP,
  type AccountStatus,
  type AdminStoreState,
  type HouseFilter,
  type OrgAccount,
  type OrgKey,
} from '../../data/adminStore';
import { SafetyPinModal } from '../../components/admin/SafetyPinModal';

interface AccountsTabProps {
  state: AdminStoreState;
  orgFilter: HouseFilter;
  actorEmail: string;
  onUpdateState: (next: AdminStoreState) => void;
  onSelectOrg: (org: HouseFilter) => void;
}

type PinAction =
  | { type: 'open_create' }
  | { type: 'open_edit_pass'; account: OrgAccount }
  | { type: 'set_status'; account: OrgAccount; status: AccountStatus }
  | { type: 'delete'; account: OrgAccount };

export const AccountsTab: React.FC<AccountsTabProps> = ({
  state,
  orgFilter,
  actorEmail,
  onUpdateState,
  onSelectOrg,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | AccountStatus>('all');
  const [search, setSearch] = useState('');
  const [pendingPinAction, setPendingPinAction] = useState<PinAction | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [editPassAccount, setEditPassAccount] = useState<OrgAccount | null>(null);

  const [cName, setCName] = useState('');
  const [cEmail, setCEmail] = useState('');
  const [cOrg, setCOrg] = useState<OrgKey>('Poise on Paper');
  const [cRole, setCRole] = useState<OrgAccount['role']>('Operations Manager');
  const [cPass, setCPass] = useState('');
  const [newPass, setNewPass] = useState('');

  const filteredAccounts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.accounts.filter((a) => {
      const orgOk = orgFilter === 'All Houses' || a.org === orgFilter;
      const stOk = statusFilter === 'all' || a.status === statusFilter;
      const qOk =
        !q ||
        a.name.toLowerCase().includes(q) ||
        a.email.toLowerCase().includes(q) ||
        a.org.toLowerCase().includes(q);
      return orgOk && stOk && qOk;
    });
  }, [state.accounts, orgFilter, statusFilter, search]);

  const orgCards = useMemo(() => {
    const houses: ('Poise on Paper' | 'Allure' | 'Fitte')[] =
      orgFilter === 'All Houses' ? ['Poise on Paper', 'Allure', 'Fitte'] : [orgFilter];
    return houses.map((h) => {
      const accs = state.accounts.filter((a) => a.org === h);
      const lockedCount = accs.filter((a) => a.status === 'locked').length;
      const rev = state.sales.filter((s) => s.org === h).reduce((acc, s) => acc + s.netRevenue, 0);
      return { house: h, totalAcc: accs.length, lockedCount, rev };
    });
  }, [state.accounts, state.sales, orgFilter]);

  const executeVerifiedPinAction = () => {
    if (!pendingPinAction) return;
    const act = pendingPinAction;
    setPendingPinAction(null);

    if (act.type === 'open_create') {
      setCreateOpen(true);
      return;
    }
    if (act.type === 'open_edit_pass') {
      setEditPassAccount(act.account);
      setNewPass('');
      return;
    }
    if (act.type === 'set_status') {
      const nextAccounts = state.accounts.map((a) =>
        a.id === act.account.id
          ? {
              ...a,
              status: act.status,
              failedAttempts: act.status === 'active' ? 0 : a.failedAttempts,
              lockedUntil: act.status === 'active' ? null : a.lockedUntil,
            }
          : a
      );
      onUpdateState(
        appendActivity(
          { ...state, accounts: nextAccounts },
          {
            actor: actorEmail,
            org: act.account.org,
            action: `Status -> ${act.status}`,
            detail: `${act.account.email}`,
            category: 'Account',
          }
        )
      );
      return;
    }
    if (act.type === 'delete') {
      const nextAccounts = state.accounts.filter((a) => a.id !== act.account.id);
      onUpdateState(
        appendActivity(
          { ...state, accounts: nextAccounts },
          {
            actor: actorEmail,
            org: act.account.org,
            action: 'Deleted Account',
            detail: `${act.account.email}`,
            category: 'Account',
          }
        )
      );
    }
  };

  const handleCreateAccount = (e: React.FormEvent) => {
    e.preventDefault();
    const created: OrgAccount = {
      id: `acc-${Date.now()}`,
      name: cName.trim(),
      email: cEmail.trim().toLowerCase(),
      org: cOrg,
      role: cRole,
      passwordHash: cPass,
      status: 'active',
      failedAttempts: 0,
      lockedUntil: null,
      lastLogin: 'Never',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    onUpdateState(
      appendActivity(
        { ...state, accounts: [created, ...state.accounts] },
        {
          actor: actorEmail,
          org: cOrg,
          action: 'Created Account',
          detail: `${created.email} (${created.role})`,
          category: 'Account',
        }
      )
    );
    setCName('');
    setCEmail('');
    setCPass('');
    setCreateOpen(false);
  };

  const handleSavePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editPassAccount) return;
    const nextAccounts = state.accounts.map((a) =>
      a.id === editPassAccount.id ? { ...a, passwordHash: newPass } : a
    );
    onUpdateState(
      appendActivity(
        { ...state, accounts: nextAccounts },
        {
          actor: actorEmail,
          org: editPassAccount.org,
          action: 'Password Updated',
          detail: `${editPassAccount.email}`,
          category: 'Account',
        }
      )
    );
    setEditPassAccount(null);
    setNewPass('');
  };

  const statusStyle = (status: AccountStatus) => {
    switch (status) {
      case 'active':
        return { dot: 'bg-emerald-500', text: 'text-emerald-700 bg-emerald-50 border-emerald-200' };
      case 'on_hold':
        return { dot: 'bg-amber-500', text: 'text-amber-700 bg-amber-50 border-amber-200' };
      case 'locked':
        return { dot: 'bg-[#AF1718]', text: 'text-[#AF1718] bg-[#FFDCE8]/60 border-[#AF1718]/25' };
      case 'banned':
        return { dot: 'bg-[#2A1216]', text: 'text-white bg-[#2A1216] border-[#2A1216]' };
    }
  };

  return (
    <div className="space-y-4">
      {/* 3 Org Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {orgCards.map((c) => (
          <button
            key={c.house}
            type="button"
            onClick={() => onSelectOrg(c.house)}
            className={`text-left rounded-xl border p-4 transition cursor-pointer ${
              orgFilter === c.house
                ? 'border-[#AF1718] bg-white ring-1 ring-[#AF1718]/20'
                : 'border-[#E7DDD9] bg-white hover:border-[#CBBDB9]'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[#2A1216]">{c.house}</span>
              <span className="text-xs text-[#6E5A5E]">{c.totalAcc} accounts</span>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-xs text-[#6E5A5E]">
              <span>3Y Sales: {formatPHP(c.rev)}</span>
              {c.lockedCount > 0 && (
                <span className="font-medium text-[#AF1718]">{c.lockedCount} locked</span>
              )}
            </div>
          </button>
        ))}
      </div>

      {/* Filter & Add Account */}
      <div className="rounded-xl border border-[#E7DDD9] bg-white p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <AnimatedSearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search accounts…"
            className="w-56"
          />
          <div className="inline-flex rounded-lg border border-[#E7DDD9] bg-[#FAF8F7] p-0.5">
            {(['all', 'active', 'on_hold', 'locked', 'banned'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize cursor-pointer ${
                  statusFilter === st ? 'bg-white text-[#2A1216] shadow-2xs' : 'text-[#6E5A5E]'
                }`}
              >
                {st.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setPendingPinAction({ type: 'open_create' })}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#AF1718] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#8E1213] cursor-pointer"
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>Add Account</span>
        </button>
      </div>

      {/* Accounts Table */}
      <div className="rounded-xl border border-[#E7DDD9] bg-white overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[#E7DDD9] bg-[#FAF8F7] text-[11px] font-medium text-[#6E5A5E]">
              <th className="py-2.5 px-4">User</th>
              <th className="py-2.5 px-3">Organization</th>
              <th className="py-2.5 px-3">Role</th>
              <th className="py-2.5 px-3">Status</th>
              <th className="py-2.5 px-3">Last Sign-in</th>
              <th className="py-2.5 px-4 text-right">Actions (PIN)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F2ECEA]">
            {filteredAccounts.map((acc) => {
              const st = statusStyle(acc.status);
              return (
                <tr key={acc.id} className="hover:bg-[#FAF8F7]">
                  <td className="py-3 px-4">
                    <div className="font-medium text-[#2A1216]">{acc.name}</div>
                    <div className="text-[11px] text-[#6E5A5E]">{acc.email}</div>
                  </td>
                  <td className="py-3 px-3 text-[#2A1216]">{acc.org}</td>
                  <td className="py-3 px-3 text-[#6E5A5E]">{acc.role}</td>
                  <td className="py-3 px-3">
                    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${st.text}`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />
                      {acc.status.replace('_', ' ')}
                    </span>
                    {acc.lockedUntil && (
                      <div className="mt-0.5 text-[10px] text-[#AF1718]">Until {acc.lockedUntil}</div>
                    )}
                  </td>
                  <td className="py-3 px-3 tabular-nums text-[#6E5A5E]">{acc.lastLogin}</td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        title="Reset Password"
                        onClick={() => setPendingPinAction({ type: 'open_edit_pass', account: acc })}
                        className="rounded-md border border-[#E7DDD9] p-1.5 text-[#6E5A5E] hover:text-[#AF1718] hover:border-[#AF1718]/40 cursor-pointer"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                      </button>
                      {acc.status !== 'active' ? (
                        <button
                          type="button"
                          title="Unlock / Activate"
                          onClick={() =>
                            setPendingPinAction({ type: 'set_status', account: acc, status: 'active' })
                          }
                          className="rounded-md border border-[#E7DDD9] p-1.5 text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                        >
                          <Unlock className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          title="Put on Hold"
                          onClick={() =>
                            setPendingPinAction({ type: 'set_status', account: acc, status: 'on_hold' })
                          }
                          className="rounded-md border border-[#E7DDD9] p-1.5 text-amber-700 hover:bg-amber-50 cursor-pointer"
                        >
                          <PauseCircle className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        title="Ban Account"
                        onClick={() =>
                          setPendingPinAction({ type: 'set_status', account: acc, status: 'banned' })
                        }
                        className="rounded-md border border-[#E7DDD9] p-1.5 text-[#6E5A5E] hover:bg-[#2A1216] hover:text-white cursor-pointer"
                      >
                        <Ban className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Delete Account"
                        onClick={() => setPendingPinAction({ type: 'delete', account: acc })}
                        className="rounded-md border border-[#E7DDD9] p-1.5 text-[#AF1718] hover:bg-[#AF1718] hover:text-white cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <SafetyPinModal
        open={Boolean(pendingPinAction)}
        actionTitle={
          pendingPinAction?.type === 'open_create'
            ? 'Create Account'
            : pendingPinAction?.type === 'open_edit_pass'
            ? `Reset Password · ${pendingPinAction.account.email}`
            : pendingPinAction?.type === 'delete'
            ? `Delete · ${pendingPinAction.account.email}`
            : 'Update Status'
        }
        actionDesc="Enter Safety PIN to authorize this account change."
        onClose={() => setPendingPinAction(null)}
        onVerified={executeVerifiedPinAction}
        onWrongPin={() => {
          onUpdateState(
            appendActivity(state, {
              actor: actorEmail,
              org: orgFilter === 'All Houses' ? "She's That Girl Co." : orgFilter,
              action: 'Failed PIN',
              detail: `Denied ${pendingPinAction?.type}`,
              category: 'Account',
            })
          );
        }}
      />

      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4" onClick={() => setCreateOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-xl border border-[#E7DDD9] bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#E7DDD9]">
              <h3 className="text-sm font-semibold">New Organization Account</h3>
              <button type="button" onClick={() => setCreateOpen(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleCreateAccount} className="mt-4 space-y-3 text-xs">
              <div>
                <label className="block font-medium text-[#6E5A5E] mb-1">Full Name</label>
                <input required value={cName} onChange={(e) => setCName(e.target.value)} className="w-full rounded-lg border border-[#E7DDD9] px-3 py-2" />
              </div>
              <div>
                <label className="block font-medium text-[#6E5A5E] mb-1">Email</label>
                <input required type="email" value={cEmail} onChange={(e) => setCEmail(e.target.value)} className="w-full rounded-lg border border-[#E7DDD9] px-3 py-2" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-[#6E5A5E] mb-1">Organization</label>
                  <select value={cOrg} onChange={(e) => setCOrg(e.target.value as OrgKey)} className="w-full rounded-lg border border-[#E7DDD9] px-3 py-2">
                    <option value="Poise on Paper">Poise on Paper</option>
                    <option value="Allure">Allure</option>
                    <option value="Fitte">Fitte</option>
                    <option value="She's That Girl Co.">She's That Girl Co.</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-[#6E5A5E] mb-1">Role</label>
                  <select value={cRole} onChange={(e) => setCRole(e.target.value as OrgAccount['role'])} className="w-full rounded-lg border border-[#E7DDD9] px-3 py-2">
                    <option>House Director</option>
                    <option>Operations Manager</option>
                    <option>Inventory Lead</option>
                    <option>Atelier Staff</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-medium text-[#6E5A5E] mb-1">Password</label>
                <input required value={cPass} onChange={(e) => setCPass(e.target.value)} className="w-full rounded-lg border border-[#E7DDD9] px-3 py-2" />
              </div>
              <button type="submit" className="w-full rounded-lg bg-[#AF1718] py-2 text-xs font-medium text-white hover:bg-[#8E1213] cursor-pointer">
                Create Account
              </button>
            </form>
          </div>
        </div>
      )}

      {editPassAccount && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4" onClick={() => setEditPassAccount(null)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-xl border border-[#E7DDD9] bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#E7DDD9]">
              <h3 className="text-sm font-semibold">Reset Password · {editPassAccount.name}</h3>
              <button type="button" onClick={() => setEditPassAccount(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleSavePassword} className="mt-4 space-y-3 text-xs">
              <p className="text-[#6E5A5E]">{editPassAccount.email} ({editPassAccount.org})</p>
              <div>
                <label className="block font-medium text-[#6E5A5E] mb-1">New Password</label>
                <input required value={newPass} onChange={(e) => setNewPass(e.target.value)} className="w-full rounded-lg border border-[#E7DDD9] px-3 py-2" />
              </div>
              <button type="submit" className="w-full rounded-lg bg-[#AF1718] py-2 text-xs font-medium text-white hover:bg-[#8E1213] cursor-pointer">
                Save Password
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
