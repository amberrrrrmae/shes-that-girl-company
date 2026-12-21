import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Ban,
  CheckCircle2,
  Database,
  Download,
  Eye,
  KeyRound,
  Lock,
  Plus,
  RefreshCw,
  Server,
  ShieldAlert,
  Trash2,
  Unlock,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  executeRemoteAccountAction,
  fetchExternalAccounts,
  fetchExternalLogs,
  fetchIntegrationHealth,
  fetchSystemRecords,
  type ExternalAccount,
  type ExternalLogEvent,
  type ResourceStatus,
  type SystemHealthInfo,
  type SystemId,
  type SystemRecordsPayload,
} from '../../lib/integrationApi';
import { formatPHP } from '../../data/adminStore';
import { AnimatedSearchBar } from '../../components/admin/AnimatedSearchBar';
import { SafetyPinModal } from '../../components/admin/SafetyPinModal';

export type ConnectedTabMode =
  | 'sys1'
  | 'sys2'
  | 'sys3'
  | 'ext-accounts'
  | 'ext-logs'
  | 'integrations';

interface ConnectedSystemsTabProps {
  mode: ConnectedTabMode;
  adminEmail: string;
  onSyncAll?: () => void;
  onAuditChanged?: () => void;
}

const SYSTEM_META: Record<SystemId, { code: string; name: string; domain: string }> = {
  sys1: { code: 'System 1', name: 'Poise on Paper', domain: 'Journaling & Paper Goods' },
  sys2: { code: 'System 2', name: 'Allure', domain: 'Skin Care & Beauty' },
  sys3: { code: 'System 3', name: 'Fitte', domain: 'Boutique Apparel & Accessories' },
};

function StatusBadge({ status }: { status: ResourceStatus | string }) {
  const s = String(status);
  const cls =
    s === 'Connected' || s === 'Active' || s === 'Success' || s === 'SUCCESS'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : s === 'Partial' || s === 'Locked' || s === 'Pending' || s === 'Stale'
      ? 'bg-amber-50 text-amber-800 border-amber-200'
      : s === 'Unsupported'
      ? 'bg-stone-100 text-stone-600 border-stone-200'
      : 'bg-[#FFDCE8] text-[#AF1718] border-[#AF1718]/30';
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${cls}`}>
      {s}
    </span>
  );
}

export const ConnectedSystemsTab: React.FC<ConnectedSystemsTabProps> = ({
  mode,
  adminEmail,
  onSyncAll,
  onAuditChanged,
}) => {
  const [health, setHealth] = useState<SystemHealthInfo[]>([]);
  const [healthCheckedAt, setHealthCheckedAt] = useState<string>('');
  const [accounts, setAccounts] = useState<ExternalAccount[]>([]);
  const [logs, setLogs] = useState<ExternalLogEvent[]>([]);
  const [sysRecords, setSysRecords] = useState<SystemRecordsPayload | null>(null);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [toastMsg, setToastMsg] = useState('');

  // Filters & pagination
  const [search, setSearch] = useState('');
  const [sysFilter, setSysFilter] = useState<'all' | SystemId>('all');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [yearFilter, setYearFilter] = useState<'All' | number>('All');
  const [page, setPage] = useState(1);
  const pageSize = 12;

  // Sub-tab inside System 1/2/3 view
  const [sysSubTab, setSysSubTab] = useState<
    'overview' | 'customers' | 'products' | 'inventory' | 'orders' | 'coupons' | 'shipping' | 'rewards' | 'support' | 'returns' | 'restock'
  >('overview');

  // Create External Account Form
  const [createOpen, setCreateOpen] = useState(false);
  const [newSys, setNewSys] = useState<SystemId>('sys1');
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('Customer');
  const [newPass, setNewPass] = useState('');

  // Pending Remote PIN-Gated Operation
  const [pendingAction, setPendingAction] = useState<{
    title: string;
    desc: string;
    payload: Parameters<typeof executeRemoteAccountAction>[1];
  } | null>(null);

  // Reason / Password Reset Prompt Dialog
  const [actionDialog, setActionDialog] = useState<{
    account: ExternalAccount;
    action: 'lock' | 'ban' | 'delete' | 'reset_password' | 'unlock' | 'unban';
  } | null>(null);
  const [actionReason, setActionReason] = useState('');
  const [resetPassValue, setResetPassValue] = useState('');

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(''), 5000);
  };

  const refreshData = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      if (mode === 'integrations') {
        const h = await fetchIntegrationHealth(adminEmail);
        setHealth(h.systems);
        setHealthCheckedAt(h.checkedAt);
      } else if (mode === 'ext-accounts') {
        const res = await fetchExternalAccounts(adminEmail, sysFilter);
        setAccounts(res.accounts);
      } else if (mode === 'ext-logs') {
        const res = await fetchExternalLogs(adminEmail, sysFilter);
        setLogs(res.logs);
      } else if (mode === 'sys1' || mode === 'sys2' || mode === 'sys3') {
        const [h, rec] = await Promise.all([
          fetchIntegrationHealth(adminEmail),
          fetchSystemRecords(adminEmail, mode),
        ]);
        setHealth(h.systems);
        setHealthCheckedAt(h.checkedAt);
        setSysRecords(rec);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load remote integration data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPage(1);
    setSearch('');
    setStatusFilter('All');
    void refreshData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, sysFilter]);

  const executeVerifiedAction = async () => {
    if (!pendingAction) return;
    const { payload } = pendingAction;
    setPendingAction(null);
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await executeRemoteAccountAction(adminEmail, payload);
      showToast(
        `${payload.action.toUpperCase()} -> ${res.remoteResult} (${res.requestId})${
          res.targetAccount ? ` · ${res.targetAccount}` : ''
        }`
      );
      setCreateOpen(false);
      setNewEmail('');
      setNewName('');
      setNewPass('');
      onAuditChanged?.();
      await refreshData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Remote operation failed');
      onAuditChanged?.();
    } finally {
      setLoading(false);
    }
  };

  const exportCsv = (rows: Record<string, unknown>[], filename: string) => {
    if (!rows.length) return;
    const cols = Object.keys(rows[0]);
    const csv = [
      cols.join(','),
      ...rows.map((r) => cols.map((c) => `"${String(r[c] ?? '').replace(/"/g, '""')}"`).join(',')),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
  };

  // ======================== 1. INTEGRATION MONITOR & SETTINGS ========================
  if (mode === 'integrations') {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8] p-4">
          <div>
            <span className="font-subheading text-[10px] tracking-[0.2em] text-[#AF1718]">
              Server-Side API Integration Registry
            </span>
            <h2 className="font-heading text-xl font-bold text-[#2A1216]">
              Connected Systems Health &amp; Credentials
            </h2>
            <p className="text-xs text-[#6E5A5E]">
              Each connected system uses an isolated server-side adapter. Service-role keys stay strictly in server environment variables.
              {healthCheckedAt ? ` · Last probe: ${healthCheckedAt.slice(0, 19).replace('T', ' ')} UTC` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onSyncAll?.();
                void refreshData();
              }}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#AF1718] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#8E1213] disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Test &amp; Sync All Systems</span>
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="rounded-lg border border-[#AF1718]/30 bg-[#FFDCE8] px-4 py-2.5 text-xs font-medium text-[#AF1718]">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {health.map((sys) => (
            <div
              key={sys.systemId}
              className="rounded-xl border border-[#AF1718]/20 bg-[#FFFBF8] p-4 space-y-3 shadow-xs"
            >
              <div className="flex items-start justify-between gap-2 border-b border-[#AF1718]/10 pb-3">
                <div>
                  <div className="text-[10px] font-subheading tracking-[0.16em] text-[#AF1718]">
                    {SYSTEM_META[sys.systemId].code}
                  </div>
                  <h3 className="font-heading text-lg font-bold text-[#2A1216]">{sys.name}</h3>
                  <div className="text-[11px] font-mono text-[#6E5A5E]">{sys.appUrl}</div>
                </div>
                <StatusBadge status={sys.credentialsConfigured ? 'Connected' : 'Failed'} />
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#6E5A5E]">Auth Method</span>
                  <span className="font-medium text-[#2A1216]">{sys.authMethod}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6E5A5E]">Server Secret</span>
                  <span className="font-mono text-emerald-700">
                    {sys.credentialsConfigured ? 'Configured (Hidden)' : 'Missing'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6E5A5E]">History Coverage</span>
                  <span className="font-mono text-[#2A1216]">
                    {sys.yearsAvailable.length ? sys.yearsAvailable.join(', ') : 'None'}
                  </span>
                </div>
              </div>

              <div className="rounded-lg bg-[#FFF6F2] border border-[#AF1718]/10 p-2.5 space-y-1.5">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#AF1718]">
                  Resource Status Matrix
                </div>
                {(
                  [
                    ['Accounts (Auth API)', sys.resources.accounts],
                    ['Customers (Read-Only)', sys.resources.customers],
                    ['Products (Read-Only)', sys.resources.products],
                    ['Inventory (Read-Only)', sys.resources.inventory],
                    ['Activity Logs', sys.resources.activityLogs],
                    ['Historical Analytics', sys.resources.historicalData],
                  ] as const
                ).map(([label, probe]) => (
                  <div key={label} className="flex items-center justify-between text-[11px]">
                    <span className="text-[#2A1216]/85">
                      {label}
                      {probe.count !== null ? ` (${probe.count})` : ''}
                    </span>
                    <StatusBadge status={probe.status} />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ======================== 2. EXTERNAL SYSTEM ACTIVITY LOGS ========================
  if (mode === 'ext-logs') {
    const filteredLogs = logs.filter((l) => {
      if (statusFilter !== 'All' && !l.status.toLowerCase().includes(statusFilter.toLowerCase())) return false;
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        l.sourceSystemName.toLowerCase().includes(q) ||
        l.eventType.toLowerCase().includes(q) ||
        l.actor.toLowerCase().includes(q) ||
        l.detail.toLowerCase().includes(q) ||
        l.sourceEventId.toLowerCase().includes(q)
      );
    });
    const pagedLogs = filteredLogs.slice((page - 1) * pageSize, page * pageSize);
    const totalPages = Math.max(1, Math.ceil(filteredLogs.length / pageSize));

    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8] p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="font-subheading text-[10px] tracking-[0.2em] text-[#AF1718]">
              Category B · Unmodified Source Telemetry
            </span>
            <h2 className="font-heading text-xl font-bold text-[#2A1216]">
              External System Activity Logs (Systems 1, 2 &amp; 3)
            </h2>
            <p className="text-xs text-[#6E5A5E]">
              Original events preserved with source IDs &amp; timestamps. Separate from System 4&apos;s Master Audit Log.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'sys1', 'sys2', 'sys3'] as const).map((sid) => (
              <button
                key={sid}
                type="button"
                onClick={() => setSysFilter(sid)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer border ${
                  sysFilter === sid
                    ? 'bg-[#AF1718] text-white border-[#AF1718]'
                    : 'bg-[#FFF6F2] text-[#2A1216] border-[#AF1718]/20'
                }`}
              >
                {sid === 'all' ? 'All Systems' : SYSTEM_META[sid].name}
              </button>
            ))}
            <button
              type="button"
              onClick={() => exportCsv(filteredLogs as unknown as Record<string, unknown>[], 'external_activity_logs.csv')}
              className="inline-flex items-center gap-1 rounded-lg border border-[#AF1718]/25 bg-[#FFF6F2] px-3 py-1.5 text-xs font-medium text-[#AF1718] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="w-full sm:w-80">
            <AnimatedSearchBar value={search} onChange={setSearch} placeholder="Search event ID, actor, action, source..." />
          </div>
          <button
            type="button"
            onClick={() => void refreshData()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#AF1718]/20 bg-[#FFFBF8] px-3 py-2 text-xs font-medium text-[#2A1216] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh External Logs</span>
          </button>
        </div>

        {errorMsg && (
          <div className="rounded-lg border border-[#AF1718]/30 bg-[#FFDCE8] px-4 py-2 text-xs text-[#AF1718]">{errorMsg}</div>
        )}

        <div className="overflow-x-auto rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8]">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FFDCE8]/45 text-[10px] font-semibold uppercase tracking-wider text-[#2A1216]">
              <tr>
                <th className="px-3 py-2.5">Source System</th>
                <th className="px-3 py-2.5">Source Event ID</th>
                <th className="px-3 py-2.5">Date &amp; Time</th>
                <th className="px-3 py-2.5">Event Type</th>
                <th className="px-3 py-2.5">Actor</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#AF1718]/10">
              {pagedLogs.map((l) => (
                <tr key={l.id} className="hover:bg-[#FFDCE8]/20">
                  <td className="px-3 py-2 font-semibold text-[#AF1718]">{l.sourceSystemName}</td>
                  <td className="px-3 py-2 font-mono text-[11px] text-[#6E5A5E]">{l.sourceEventId}</td>
                  <td className="px-3 py-2 font-mono text-[11px]">
                    {l.date} {l.timestamp}
                  </td>
                  <td className="px-3 py-2 font-medium">{l.eventType}</td>
                  <td className="px-3 py-2">{l.actor}</td>
                  <td className="px-3 py-2">
                    <StatusBadge status={l.status} />
                  </td>
                  <td className="px-3 py-2 text-[#6E5A5E] max-w-xs truncate">{l.detail}</td>
                </tr>
              ))}
              {!pagedLogs.length && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-[#6E5A5E]">
                    {loading ? 'Loading external source logs...' : 'No external activity events matched filters.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between text-xs text-[#6E5A5E]">
          <span>
            Showing {pagedLogs.length} of {filteredLogs.length} external events
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded border border-[#AF1718]/20 px-2.5 py-1 disabled:opacity-40 cursor-pointer"
            >
              Prev
            </button>
            <span>
              Page {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded border border-[#AF1718]/20 px-2.5 py-1 disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ======================== 3. EXTERNAL USER DIRECTORY & REMOTE ADMIN ========================
  if (mode === 'ext-accounts') {
    const filteredAccounts = accounts.filter((a) => {
      if (statusFilter !== 'All' && a.status !== statusFilter) return false;
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        a.email.toLowerCase().includes(q) ||
        a.name.toLowerCase().includes(q) ||
        a.username.toLowerCase().includes(q) ||
        a.systemName.toLowerCase().includes(q) ||
        a.id.toLowerCase().includes(q)
      );
    });
    const pagedAccounts = filteredAccounts.slice((page - 1) * pageSize, page * pageSize);
    const totalPages = Math.max(1, Math.ceil(filteredAccounts.length / pageSize));

    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8] p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="font-subheading text-[10px] tracking-[0.2em] text-[#AF1718]">
              Live Remote Supabase Auth Administration (PIN 111805 Gated)
            </span>
            <h2 className="font-heading text-xl font-bold text-[#2A1216]">
              Global External User Directory
            </h2>
            <p className="text-xs text-[#6E5A5E]">
              View real accounts across Systems 1, 2 &amp; 3 and execute real verified remote Create, Password Reset, Lock, Unlock, Ban, Unban &amp; Delete operations.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'sys1', 'sys2', 'sys3'] as const).map((sid) => (
              <button
                key={sid}
                type="button"
                onClick={() => setSysFilter(sid)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer border ${
                  sysFilter === sid
                    ? 'bg-[#AF1718] text-white border-[#AF1718]'
                    : 'bg-[#FFF6F2] text-[#2A1216] border-[#AF1718]/20'
                }`}
              >
                {sid === 'all' ? 'All Systems' : SYSTEM_META[sid].name}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setCreateOpen((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg bg-[#AF1718] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#8E1213] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Remote Account</span>
            </button>
          </div>
        </div>

        {toastMsg && (
          <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{toastMsg}</span>
          </div>
        )}
        {errorMsg && (
          <div className="rounded-lg border border-[#AF1718]/30 bg-[#FFDCE8] px-4 py-2.5 text-xs font-semibold text-[#AF1718] flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {createOpen && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPendingAction({
                title: 'Create Remote Account',
                desc: `Create verified account ${newEmail} inside ${SYSTEM_META[newSys].name} (${SYSTEM_META[newSys].code}) as ${newRole}.`,
                payload: {
                  systemId: newSys,
                  action: 'create',
                  email: newEmail,
                  password: newPass,
                  fullName: newName,
                  role: newRole,
                  reason: 'Created via Superadmin Integration Hub',
                },
              });
            }}
            className="rounded-xl border border-[#AF1718]/25 bg-[#FFFBF8] p-4 grid grid-cols-1 sm:grid-cols-6 gap-3 items-end"
          >
            <div>
              <label className="block text-[10px] font-semibold uppercase text-[#6E5A5E] mb-1">Destination System</label>
              <select
                value={newSys}
                onChange={(e) => setNewSys(e.target.value as SystemId)}
                className="w-full rounded-lg border border-[#AF1718]/20 bg-[#FFF6F2] px-2.5 py-2 text-xs"
              >
                <option value="sys1">System 1 · Poise on Paper</option>
                <option value="sys2">System 2 · Allure</option>
                <option value="sys3">System 3 · Fitte</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase text-[#6E5A5E] mb-1">Full Name</label>
              <input
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Jane Doe"
                className="w-full rounded-lg border border-[#AF1718]/20 bg-[#FFF6F2] px-2.5 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase text-[#6E5A5E] mb-1">Email</label>
              <input
                required
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="user@domain.ph"
                className="w-full rounded-lg border border-[#AF1718]/20 bg-[#FFF6F2] px-2.5 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase text-[#6E5A5E] mb-1">Role</label>
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value)}
                className="w-full rounded-lg border border-[#AF1718]/20 bg-[#FFF6F2] px-2.5 py-2 text-xs"
              >
                <option value="Customer">Customer</option>
                <option value="Staff">Staff</option>
                <option value="Manager">Manager</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase text-[#6E5A5E] mb-1">Initial Password</label>
              <input
                required
                minLength={6}
                type="password"
                value={newPass}
                onChange={(e) => setNewPass(e.target.value)}
                placeholder="Min 6 characters"
                className="w-full rounded-lg border border-[#AF1718]/20 bg-[#FFF6F2] px-2.5 py-2 text-xs"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-[#AF1718] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#8E1213] cursor-pointer"
            >
              Execute Create
            </button>
          </form>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="w-full sm:w-80">
            <AnimatedSearchBar value={search} onChange={setSearch} placeholder="Search email, name, ID, system..." />
          </div>
          <div className="flex items-center gap-2">
            {['All', 'Active', 'Locked', 'Banned'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-lg px-2.5 py-1.5 text-xs border cursor-pointer ${
                  statusFilter === st ? 'bg-[#2A1216] text-white border-[#2A1216]' : 'bg-[#FFFBF8] border-[#AF1718]/15'
                }`}
              >
                {st}
              </button>
            ))}
            <button
              type="button"
              onClick={() => void refreshData()}
              className="inline-flex items-center gap-1 rounded-lg border border-[#AF1718]/20 bg-[#FFFBF8] px-3 py-1.5 text-xs cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Sync</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8]">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FFDCE8]/45 text-[10px] font-semibold uppercase tracking-wider text-[#2A1216]">
              <tr>
                <th className="px-3 py-2.5">Source System</th>
                <th className="px-3 py-2.5">Name / Username</th>
                <th className="px-3 py-2.5">Email</th>
                <th className="px-3 py-2.5">Role</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5">Registered / Last Login</th>
                <th className="px-3 py-2.5 text-right">Authorized Remote Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#AF1718]/10">
              {pagedAccounts.map((acc) => (
                <tr key={`${acc.systemId}-${acc.id}`} className="hover:bg-[#FFDCE8]/20">
                  <td className="px-3 py-2">
                    <span className="font-semibold text-[#AF1718]">{acc.systemName}</span>
                    <div className="text-[10px] font-mono text-[#6E5A5E]">{acc.id.slice(0, 12)}…</div>
                  </td>
                  <td className="px-3 py-2">
                    <div className="font-semibold text-[#2A1216]">{acc.name}</div>
                    <div className="text-[10px] text-[#6E5A5E]">@{acc.username}</div>
                  </td>
                  <td className="px-3 py-2">{acc.email}</td>
                  <td className="px-3 py-2 font-medium">{acc.role}</td>
                  <td className="px-3 py-2">
                    <StatusBadge status={acc.status} />
                  </td>
                  <td className="px-3 py-2 font-mono text-[10px] text-[#6E5A5E]">
                    <div>Reg: {acc.registeredAt.slice(0, 10)}</div>
                    <div>Last: {acc.lastLogin}</div>
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex flex-wrap justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setResetPassValue('');
                          setActionReason('Administrator password reset');
                          setActionDialog({ account: acc, action: 'reset_password' });
                        }}
                        title="Reset Password"
                        className="inline-flex items-center gap-1 rounded border border-[#AF1718]/20 bg-[#FFF6F2] px-2 py-1 text-[10px] font-medium hover:bg-[#FFDCE8] cursor-pointer"
                      >
                        <KeyRound className="w-3 h-3 text-[#AF1718]" />
                        <span>Reset</span>
                      </button>

                      {acc.status === 'Locked' ? (
                        <button
                          type="button"
                          onClick={() =>
                            setPendingAction({
                              title: 'Unlock Remote Account',
                              desc: `Unlock ${acc.email} in ${acc.systemName}?`,
                              payload: {
                                systemId: acc.systemId,
                                action: 'unlock',
                                userId: acc.id,
                                email: acc.email,
                                reason: 'Unlocked by Superadmin',
                              },
                            })
                          }
                          className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2 py-1 text-[10px] font-medium text-emerald-700 cursor-pointer"
                        >
                          <Unlock className="w-3 h-3" />
                          <span>Unlock</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setActionReason('');
                            setActionDialog({ account: acc, action: 'lock' });
                          }}
                          className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-2 py-1 text-[10px] font-medium text-amber-800 cursor-pointer"
                        >
                          <Lock className="w-3 h-3" />
                          <span>Lock</span>
                        </button>
                      )}

                      {acc.status === 'Banned' ? (
                        <button
                          type="button"
                          onClick={() =>
                            setPendingAction({
                              title: 'Unban Remote Account',
                              desc: `Reverse ban for ${acc.email} in ${acc.systemName}?`,
                              payload: {
                                systemId: acc.systemId,
                                action: 'unban',
                                userId: acc.id,
                                email: acc.email,
                                reason: 'Ban lifted by Superadmin',
                              },
                            })
                          }
                          className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2 py-1 text-[10px] font-medium text-emerald-700 cursor-pointer"
                        >
                          <UserCheck className="w-3 h-3" />
                          <span>Unban</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setActionReason('');
                            setActionDialog({ account: acc, action: 'ban' });
                          }}
                          className="inline-flex items-center gap-1 rounded border border-[#AF1718]/30 bg-[#FFDCE8]/60 px-2 py-1 text-[10px] font-medium text-[#AF1718] cursor-pointer"
                        >
                          <Ban className="w-3 h-3" />
                          <span>Ban</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setActionReason('');
                          setActionDialog({ account: acc, action: 'delete' });
                        }}
                        className="inline-flex items-center gap-1 rounded border border-red-300 bg-red-50 px-2 py-1 text-[10px] font-medium text-red-700 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!pagedAccounts.length && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-[#6E5A5E]">
                    {loading ? 'Loading remote Auth accounts...' : 'No external accounts matched filters.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between text-xs text-[#6E5A5E]">
          <span>
            {filteredAccounts.length} remote account(s) across selected system(s)
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded border border-[#AF1718]/20 px-2.5 py-1 disabled:opacity-40 cursor-pointer"
            >
              Prev
            </button>
            <span>
              Page {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded border border-[#AF1718]/20 px-2.5 py-1 disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>

        {/* Reason / Password Confirmation Modal */}
        {actionDialog && (
          <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#2A1216]/60 p-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const { account, action } = actionDialog;
                setActionDialog(null);
                setPendingAction({
                  title: `${action.replace('_', ' ').toUpperCase()} (${account.systemName})`,
                  desc: `Execute remote ${action} on ${account.email} (${account.systemName})? Logged permanently in System 4 Master Audit Log.`,
                  payload: {
                    systemId: account.systemId,
                    action,
                    userId: account.id,
                    email: account.email,
                    password: action === 'reset_password' && resetPassValue ? resetPassValue : undefined,
                    reason: actionReason || `Remote ${action} via Superadmin`,
                  },
                });
              }}
              className="w-full max-w-md rounded-2xl border border-[#AF1718]/30 bg-[#FFF6F2] p-5 space-y-4 shadow-xl"
            >
              <div className="flex items-center gap-2 text-[#AF1718]">
                <ShieldAlert className="w-5 h-5" />
                <h3 className="font-heading text-lg font-bold text-[#2A1216]">
                  Confirm Remote {actionDialog.action.replace('_', ' ')}
                </h3>
              </div>
              <p className="text-xs text-[#6E5A5E]">
                Target: <strong className="text-[#2A1216]">{actionDialog.account.email}</strong> on{' '}
                <strong className="text-[#AF1718]">{actionDialog.account.systemName}</strong>
              </p>

              {actionDialog.action === 'reset_password' && (
                <div>
                  <label className="block text-[11px] font-semibold text-[#2A1216] mb-1">
                    New Password (leave blank to generate secure recovery link)
                  </label>
                  <input
                    type="password"
                    minLength={6}
                    value={resetPassValue}
                    onChange={(e) => setResetPassValue(e.target.value)}
                    placeholder="Optional temp password (min 6 chars)"
                    className="w-full rounded-lg border border-[#AF1718]/20 bg-[#FFFBF8] px-3 py-2 text-xs"
                  />
                </div>
              )}

              <div>
                <label className="block text-[11px] font-semibold text-[#2A1216] mb-1">
                  Mandatory Audit Reason
                </label>
                <input
                  required
                  value={actionReason}
                  onChange={(e) => setActionReason(e.target.value)}
                  placeholder="Enter reason for audit log..."
                  className="w-full rounded-lg border border-[#AF1718]/20 bg-[#FFFBF8] px-3 py-2 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setActionDialog(null)}
                  className="rounded-lg border border-[#AF1718]/20 px-3 py-1.5 text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#AF1718] px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
                >
                  Verify Safety PIN &amp; Execute
                </button>
              </div>
            </form>
          </div>
        )}

        <SafetyPinModal
          open={Boolean(pendingAction)}
          actionTitle={pendingAction?.title || 'Authorize Remote Action'}
          actionDesc={pendingAction?.desc || ''}
          onClose={() => setPendingAction(null)}
          onVerified={() => void executeVerifiedAction()}
        />
      </div>
    );
  }

  // ======================== 4. INDIVIDUAL SYSTEM MANAGEMENT (sys1 / sys2 / sys3) ========================
  const activeSysId: SystemId = mode === 'sys1' || mode === 'sys2' || mode === 'sys3' ? mode : 'sys1';
  const sysInfo = health.find((h) => h.systemId === activeSysId);
  const meta = SYSTEM_META[activeSysId];

  const scopedHistory = useMemo(() => {
    const base = sysRecords?.historical || [];
    return base.filter((r) => {
      if (yearFilter !== 'All' && r.year !== yearFilter) return false;
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        r.product.toLowerCase().includes(q) ||
        r.customer.toLowerCase().includes(q) ||
        r.orderNumber.toLowerCase().includes(q) ||
        r.region.toLowerCase().includes(q)
      );
    });
  }, [sysRecords, yearFilter, search]);

  const annualSummary = useMemo(() => {
    const byY = new Map<number, { year: number; orders: Set<string>; rev: number; profit: number }>();
    (sysRecords?.historical || []).forEach((r) => {
      const cur = byY.get(r.year) || { year: r.year, orders: new Set<string>(), rev: 0, profit: 0 };
      cur.orders.add(r.orderNumber);
      cur.rev += r.netRevenue;
      cur.profit += r.profit;
      byY.set(r.year, cur);
    });
    return [...byY.values()].sort((a, b) => a.year - b.year);
  }, [sysRecords]);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#AF1718]/20 bg-[#FFFBF8] p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-subheading text-[10px] tracking-[0.2em] text-[#AF1718]">
              {meta.code} · {meta.domain}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#AF1718]/25 bg-[#FFF6F2] px-2 py-0.5 text-[10px] font-semibold text-[#AF1718]">
              <Eye className="w-3 h-3" /> Read-Only Source Data
            </span>
          </div>
          <h2 className="font-heading text-2xl font-bold text-[#2A1216]">{meta.name} Management</h2>
          <p className="text-xs text-[#6E5A5E]">
            Live read-only view from independent system database
            {sysRecords?.syncedAt ? ` · Last synced: ${sysRecords.syncedAt.slice(0, 19).replace('T', ' ')} UTC` : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void refreshData()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#AF1718] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#8E1213] cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Sync {meta.name}</span>
        </button>
        {sysRecords?.storefrontUrl && (
          <a
            href={sysRecords.storefrontUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-[#AF1718]/25 bg-[#FFF6F2] px-3 py-2 text-xs font-semibold text-[#AF1718] hover:bg-[#FFDCE8]"
          >
            <span>Open Live App</span>
          </a>
        )}
      </div>

      {sysInfo && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {(
            [
              ['Accounts', sysInfo.resources.accounts, Users],
              ['Customers', sysInfo.resources.customers, UserCheck],
              ['Products', sysInfo.resources.products, Database],
              ['Inventory', sysInfo.resources.inventory, Server],
              ['Activity Logs', sysInfo.resources.activityLogs, Activity],
              ['History Years', sysInfo.resources.historicalData, Database],
            ] as const
          ).map(([lbl, probe]) => (
            <div key={lbl} className="rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8] p-3">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-semibold uppercase text-[#6E5A5E]">{lbl}</span>
                <StatusBadge status={probe.status} />
              </div>
              <div className="mt-1 font-heading text-lg font-bold text-[#2A1216]">
                {lbl === 'History Years'
                  ? sysInfo.yearsAvailable.length
                    ? sysInfo.yearsAvailable.join('–')
                    : '—'
                  : probe.count !== null
                  ? probe.count
                  : '—'}
              </div>
            </div>
          ))}
        </div>
      )}

      {errorMsg && (
        <div className="rounded-lg border border-[#AF1718]/30 bg-[#FFDCE8] px-4 py-2 text-xs text-[#AF1718]">{errorMsg}</div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#AF1718]/15 pb-2">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['overview', 'Overview & 3-Yr History'],
              ['customers', `Customers (${sysRecords?.customers.length ?? 0})`],
              ['products', `Products (${sysRecords?.products.length ?? 0})`],
              ['inventory', `Inventory (${sysRecords?.inventory.length ?? 0})`],
              ['orders', `Orders (${sysRecords?.orders.length ?? 0})`],
              ['coupons', `Coupons (${sysRecords?.coupons?.length ?? 0})`],
              ['shipping', `Shipping (${sysRecords?.shipping?.length ?? 0})`],
              ['rewards', `Rewards (${sysRecords?.rewards?.length ?? 0})`],
              ['support', `Support (${sysRecords?.support?.length ?? 0})`],
              ['returns', `Returns (${sysRecords?.returns?.length ?? 0})`],
              ['restock', `Restock (${sysRecords?.restockRequests?.length ?? 0})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setSysSubTab(id);
                setPage(1);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                sysSubTab === id
                  ? 'bg-[#AF1718] text-white'
                  : 'bg-[#FFFBF8] text-[#2A1216] border border-[#AF1718]/15 hover:bg-[#FFDCE8]/40'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {sysSubTab === 'overview' && (
            <div className="inline-flex rounded-lg border border-[#AF1718]/20 bg-[#FFFBF8] p-0.5 text-xs">
              {(['All', 2024, 2025, 2026] as const).map((y) => (
                <button
                  key={String(y)}
                  type="button"
                  onClick={() => setYearFilter(y)}
                  className={`rounded px-2 py-1 cursor-pointer ${
                    yearFilter === y ? 'bg-[#AF1718] text-white' : 'text-[#2A1216]'
                  }`}
                >
                  {y === 'All' ? 'All Avail' : y}
                </button>
              ))}
            </div>
          )}
          <div className="w-56">
            <AnimatedSearchBar value={search} onChange={setSearch} placeholder="Search records..." />
          </div>
        </div>
      </div>

      {sysSubTab === 'overview' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {annualSummary.map((y) => (
              <div key={y.year} className="rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8] p-4">
                <div className="text-[10px] font-subheading tracking-widest text-[#AF1718]">
                  Historical Year {y.year}
                </div>
                <div className="mt-1 font-heading text-2xl font-bold text-[#2A1216]">{formatPHP(y.rev)}</div>
                <div className="mt-1 text-xs text-[#6E5A5E]">
                  {y.orders.size} distinct orders · Profit {formatPHP(y.profit)}
                </div>
              </div>
            ))}
            {!annualSummary.length && (
              <div className="md:col-span-3 rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8] p-6 text-center text-xs text-[#6E5A5E]">
                {loading ? 'Loading remote historical metrics...' : 'No historical sales rows exposed by this system.'}
              </div>
            )}
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8]">
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#AF1718]/10">
              <span className="text-xs font-semibold text-[#2A1216]">
                Historical Records ({scopedHistory.length} rows)
              </span>
              <button
                type="button"
                onClick={() => exportCsv(scopedHistory as unknown as Record<string, unknown>[], `${activeSysId}_history.csv`)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#AF1718] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Export CSV
              </button>
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FFDCE8]/45 text-[10px] font-semibold uppercase">
                <tr>
                  <th className="px-3 py-2">Date</th>
                  <th className="px-3 py-2">Order #</th>
                  <th className="px-3 py-2">Product</th>
                  <th className="px-3 py-2">Customer</th>
                  <th className="px-3 py-2">Region</th>
                  <th className="px-3 py-2">Net Rev</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#AF1718]/10">
                {scopedHistory.slice((page - 1) * pageSize, page * pageSize).map((r) => (
                  <tr key={r.id}>
                    <td className="px-3 py-2 font-mono">{r.date}</td>
                    <td className="px-3 py-2 font-mono">{r.orderNumber}</td>
                    <td className="px-3 py-2 font-medium">{r.product}</td>
                    <td className="px-3 py-2">{r.customer}</td>
                    <td className="px-3 py-2">{r.region}</td>
                    <td className="px-3 py-2 font-semibold">{formatPHP(r.netRevenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {sysSubTab === 'customers' && (
        <div className="overflow-x-auto rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8]">
          {sysRecords?.availability.customers === 'Unsupported' ? (
            <div className="p-6 text-center text-xs text-[#6E5A5E]">
              Unsupported: {meta.name} does not expose a separate `customers` table (see Auth Accounts for registered users).
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FFDCE8]/45 text-[10px] font-semibold uppercase">
                <tr>
                  <th className="px-3 py-2">Source</th>
                  <th className="px-3 py-2">Name</th>
                  <th className="px-3 py-2">Email</th>
                  <th className="px-3 py-2">Tier</th>
                  <th className="px-3 py-2">Points</th>
                  <th className="px-3 py-2">Location</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#AF1718]/10">
                {(sysRecords?.customers || [])
                  .filter((c) => !search || c.name.toLowerCase().includes(search.toLowerCase()) || c.email.toLowerCase().includes(search.toLowerCase()))
                  .map((c) => (
                    <tr key={c.id}>
                      <td className="px-3 py-2 font-semibold text-[#AF1718]">{c.sourceSystem}</td>
                      <td className="px-3 py-2 font-medium">{c.name}</td>
                      <td className="px-3 py-2">{c.email}</td>
                      <td className="px-3 py-2">{c.tier}</td>
                      <td className="px-3 py-2 font-mono">{c.points}</td>
                      <td className="px-3 py-2">{c.location}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {sysSubTab === 'products' && (
        <div className="overflow-x-auto rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8]">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FFDCE8]/45 text-[10px] font-semibold uppercase">
              <tr>
                <th className="px-3 py-2">SKU</th>
                <th className="px-3 py-2">Product Name</th>
                <th className="px-3 py-2">Category</th>
                <th className="px-3 py-2">Unit Price</th>
                <th className="px-3 py-2">Stock</th>
                <th className="px-3 py-2">Access</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#AF1718]/10">
              {(sysRecords?.products || [])
                .filter((p) => !search || p.name.toLowerCase().includes(search.toLowerCase()) || p.sku.toLowerCase().includes(search.toLowerCase()))
                .map((p) => (
                  <tr key={p.id}>
                    <td className="px-3 py-2 font-mono">{p.sku}</td>
                    <td className="px-3 py-2 font-semibold">{p.name}</td>
                    <td className="px-3 py-2">{p.category}</td>
                    <td className="px-3 py-2 font-mono">{formatPHP(p.unitPrice)}</td>
                    <td className="px-3 py-2 font-mono">{p.stock}</td>
                    <td className="px-3 py-2">
                      <span className="rounded bg-stone-100 px-2 py-0.5 text-[10px] text-stone-600">Read-Only</span>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      {sysSubTab === 'inventory' && (
        <div className="overflow-x-auto rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8]">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FFDCE8]/45 text-[10px] font-semibold uppercase">
              <tr>
                <th className="px-3 py-2">Date</th>
                <th className="px-3 py-2">Product</th>
                <th className="px-3 py-2">Delta</th>
                <th className="px-3 py-2">Reason</th>
                <th className="px-3 py-2">Reference</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#AF1718]/10">
              {(sysRecords?.inventory || [])
                .filter((m) => !search || m.product.toLowerCase().includes(search.toLowerCase()) || m.reason.toLowerCase().includes(search.toLowerCase()))
                .map((m) => (
                  <tr key={m.id}>
                    <td className="px-3 py-2 font-mono">{m.date}</td>
                    <td className="px-3 py-2 font-medium">{m.product}</td>
                    <td className={`px-3 py-2 font-mono font-semibold ${m.delta < 0 ? 'text-[#AF1718]' : 'text-emerald-700'}`}>
                      {m.delta > 0 ? `+${m.delta}` : m.delta}
                    </td>
                    <td className="px-3 py-2">{m.reason}</td>
                    <td className="px-3 py-2 font-mono text-[#6E5A5E]">{m.ref}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      {sysSubTab === 'orders' && (
        <div className="overflow-x-auto rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8]">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FFDCE8]/45 text-[10px] font-semibold uppercase">
              <tr>
                <th className="px-3 py-2">Order #</th>
                <th className="px-3 py-2">Date</th>
                <th className="px-3 py-2">Customer</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Payment</th>
                <th className="px-3 py-2">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#AF1718]/10">
              {(sysRecords?.orders || [])
                .filter((o) => !search || o.orderNumber.toLowerCase().includes(search.toLowerCase()) || o.customer.toLowerCase().includes(search.toLowerCase()))
                .map((o) => (
                  <tr key={o.id}>
                    <td className="px-3 py-2 font-mono font-semibold">{o.orderNumber}</td>
                    <td className="px-3 py-2 font-mono">{o.date}</td>
                    <td className="px-3 py-2">{o.customer}</td>
                    <td className="px-3 py-2"><StatusBadge status={o.status} /></td>
                    <td className="px-3 py-2">{o.paymentMethod}</td>
                    <td className="px-3 py-2 font-semibold">{formatPHP(o.total)}</td>
                  </tr>
                ))}
              {!(sysRecords?.orders || []).length && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-[#6E5A5E]">
                    No live orders in source `orders` table (historical orders are visible under Overview &amp; 3-Yr History).
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {sysSubTab === 'coupons' && (
        <div className="overflow-x-auto rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8]">
          {sysRecords?.availability.coupons === 'Unsupported' ? (
            <div className="p-6 text-center text-xs text-[#6E5A5E]">Unsupported in {meta.name}.</div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FFDCE8]/45 text-[10px] font-semibold uppercase">
                <tr>
                  <th className="px-3 py-2">Code</th>
                  <th className="px-3 py-2">Type</th>
                  <th className="px-3 py-2">Value</th>
                  <th className="px-3 py-2">Min Spend</th>
                  <th className="px-3 py-2">Used</th>
                  <th className="px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#AF1718]/10">
                {(sysRecords?.coupons || []).map((c) => (
                  <tr key={c.id}>
                    <td className="px-3 py-2 font-mono font-semibold text-[#AF1718]">{c.code}</td>
                    <td className="px-3 py-2">{c.type}</td>
                    <td className="px-3 py-2 font-mono">{c.value}</td>
                    <td className="px-3 py-2 font-mono">{formatPHP(c.minSpend)}</td>
                    <td className="px-3 py-2 font-mono">{c.usageCount}</td>
                    <td className="px-3 py-2"><StatusBadge status={c.active ? 'Active' : 'Disabled'} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {sysSubTab === 'shipping' && (
        <div className="overflow-x-auto rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8]">
          {sysRecords?.availability.shipping === 'Unsupported' ? (
            <div className="p-6 text-center text-xs text-[#6E5A5E]">Unsupported: {meta.name} uses flat-rate / voucher shipping rules.</div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FFDCE8]/45 text-[10px] font-semibold uppercase">
                <tr>
                  <th className="px-3 py-2">Region</th>
                  <th className="px-3 py-2">Standard Fee</th>
                  <th className="px-3 py-2">ETA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#AF1718]/10">
                {(sysRecords?.shipping || []).map((z) => (
                  <tr key={z.id}>
                    <td className="px-3 py-2 font-medium">{z.region}</td>
                    <td className="px-3 py-2 font-mono">{formatPHP(z.fee)}</td>
                    <td className="px-3 py-2">{z.eta}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {sysSubTab === 'rewards' && (
        <div className="overflow-x-auto rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8]">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FFDCE8]/45 text-[10px] font-semibold uppercase">
              <tr>
                <th className="px-3 py-2">Date</th>
                <th className="px-3 py-2">Customer</th>
                <th className="px-3 py-2">Type</th>
                <th className="px-3 py-2">Points</th>
                <th className="px-3 py-2">Balance After</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#AF1718]/10">
              {(sysRecords?.rewards || []).map((r) => (
                <tr key={r.id}>
                  <td className="px-3 py-2 font-mono">{r.date}</td>
                  <td className="px-3 py-2">{r.customer}</td>
                  <td className="px-3 py-2">{r.type}</td>
                  <td className="px-3 py-2 font-mono font-semibold">{r.points > 0 ? `+${r.points}` : r.points}</td>
                  <td className="px-3 py-2 font-mono">{r.balanceAfter ?? '—'}</td>
                </tr>
              ))}
              {!(sysRecords?.rewards || []).length && (
                <tr><td colSpan={5} className="px-4 py-6 text-center text-[#6E5A5E]">No rewards ledger entries recorded yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {sysSubTab === 'support' && (
        <div className="overflow-x-auto rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8]">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FFDCE8]/45 text-[10px] font-semibold uppercase">
              <tr>
                <th className="px-3 py-2">Date</th>
                <th className="px-3 py-2">Customer</th>
                <th className="px-3 py-2">Subject</th>
                <th className="px-3 py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#AF1718]/10">
              {(sysRecords?.support || []).map((t) => (
                <tr key={t.id}>
                  <td className="px-3 py-2 font-mono">{t.date}</td>
                  <td className="px-3 py-2">{t.customer}</td>
                  <td className="px-3 py-2 font-medium">{t.subject}</td>
                  <td className="px-3 py-2"><StatusBadge status={t.status} /></td>
                </tr>
              ))}
              {!(sysRecords?.support || []).length && (
                <tr><td colSpan={4} className="px-4 py-6 text-center text-[#6E5A5E]">No support tickets recorded.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {sysSubTab === 'returns' && (
        <div className="overflow-x-auto rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8]">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FFDCE8]/45 text-[10px] font-semibold uppercase">
              <tr>
                <th className="px-3 py-2">Date</th>
                <th className="px-3 py-2">Product</th>
                <th className="px-3 py-2">Type</th>
                <th className="px-3 py-2">Qty</th>
                <th className="px-3 py-2">Amount</th>
                <th className="px-3 py-2">Reason</th>
                <th className="px-3 py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#AF1718]/10">
              {(sysRecords?.returns || []).map((d) => (
                <tr key={d.id}>
                  <td className="px-3 py-2 font-mono">{d.date}</td>
                  <td className="px-3 py-2 font-medium">{d.product}</td>
                  <td className="px-3 py-2">{d.kind}</td>
                  <td className="px-3 py-2 font-mono">{d.qty}</td>
                  <td className="px-3 py-2 font-mono">{formatPHP(d.lossOrRefund)}</td>
                  <td className="px-3 py-2 text-[#6E5A5E]">{d.reason}</td>
                  <td className="px-3 py-2"><StatusBadge status={d.status} /></td>
                </tr>
              ))}
              {!(sysRecords?.returns || []).length && (
                <tr><td colSpan={7} className="px-4 py-6 text-center text-[#6E5A5E]">No returns or damages recorded.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {sysSubTab === 'restock' && (
        <div className="overflow-x-auto rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8]">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FFDCE8]/45 text-[10px] font-semibold uppercase">
              <tr>
                <th className="px-3 py-2">Request ID</th>
                <th className="px-3 py-2">Product</th>
                <th className="px-3 py-2">Qty</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">HQ Reply</th>
                <th className="px-3 py-2">Notified Back</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#AF1718]/10">
              {(sysRecords?.restockRequests || []).map((r) => (
                <tr key={r.id}>
                  <td className="px-3 py-2 font-mono">{r.id}</td>
                  <td className="px-3 py-2 font-medium">{r.product}</td>
                  <td className="px-3 py-2 font-mono">{r.requestedQty}</td>
                  <td className="px-3 py-2"><StatusBadge status={r.status} /></td>
                  <td className="px-3 py-2 text-[#6E5A5E]">{r.adminReply || '—'}</td>
                  <td className="px-3 py-2 font-mono">{r.notifiedBackAt || '—'}</td>
                </tr>
              ))}
              {!(sysRecords?.restockRequests || []).length && (
                <tr><td colSpan={6} className="px-4 py-6 text-center text-[#6E5A5E]">No restock requests in org database.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
