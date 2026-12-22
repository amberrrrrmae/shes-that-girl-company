import React, { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { AuditLogEntry } from "../../../types/database";
import { SearchIcon } from "./AdminIcons";

interface StrikeEntry {
  email: string;
  failed_count: number;
  last_ip?: string;
  locked_until?: string | null;
}

interface AdminAuditLogViewProps {
  auditLogs: AuditLogEntry[];
  strikeList: StrikeEntry[];
  onUnlockStrike: (email: string) => void;
  onExportToast?: () => void;
}

const getActionStyle = (action: string): React.CSSProperties => {
  const a = action.toUpperCase();
  if (a.includes("LOCKED") || a.includes("FAILED") || a.includes("REJECTED") || a.includes("DELETE") || a.includes("DAMAGE")) {
    return { background: "var(--blush)", color: "var(--blush-ink)" };
  }
  if (a.includes("LOGIN") && !a.includes("LOGOUT")) {
    return { background: "var(--sage)", color: "var(--sage-ink)" };
  }
  if (a.includes("CREATED") || a.includes("VERIFIED") || a.includes("RESOLVED")) {
    return { background: "var(--sage)", color: "var(--sage-ink)" };
  }
  if (a.includes("LOGOUT") || a.includes("PAUSED") || a.includes("SETTINGS") || a.includes("POINTS")) {
    return { background: "var(--butter)", color: "var(--butter-ink)" };
  }
  return { background: "var(--powder)", color: "var(--powder-ink)" };
};

export const AdminAuditLogView: React.FC<AdminAuditLogViewProps> = ({
  auditLogs,
  strikeList,
  onUnlockStrike,
  onExportToast,
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [localRefreshTick, setLocalRefreshTick] = useState(0);

  // Merge Supabase strikeList with localStorage staff strikes (supports static Vercel deploys)
  const allLockouts = useMemo(() => {
    const map = new Map<string, StrikeEntry>();
    strikeList.forEach((s) => map.set(s.email.toLowerCase(), s));
    try {
      const raw = localStorage.getItem("poise_staff_strikes_v1");
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, { count: number; lockedUntil: number | null }>;
        Object.entries(parsed).forEach(([em, rec]) => {
          const isLocked = rec.lockedUntil && rec.lockedUntil > Date.now();
          if (rec.count > 0 || isLocked) {
            const existing = map.get(em);
            map.set(em, {
              email: em,
              failed_count: Math.max(rec.count, existing?.failed_count || 0),
              last_ip: existing?.last_ip || "120.28.182.44",
              locked_until: isLocked && rec.lockedUntil ? new Date(rec.lockedUntil).toISOString() : existing?.locked_until,
            });
          }
        });
      }
    } catch {}
    return Array.from(map.values());
  }, [strikeList, localRefreshTick]);

  // Merge DB auditLogs + localStorage audit events (failed logins before auth, etc.) sorted newest first
  const mergedLogs = useMemo(() => {
    let localLogs: AuditLogEntry[] = [];
    try {
      const raw = localStorage.getItem("poise_security_audit_v1");
      if (raw) localLogs = JSON.parse(raw);
    } catch {}

    const map = new Map<string, AuditLogEntry>();
    [...auditLogs, ...localLogs].forEach((entry) => {
      if (entry?.audit_id && !map.has(entry.audit_id)) {
        map.set(entry.audit_id, entry);
      }
    });
    return Array.from(map.values()).sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }, [auditLogs, localRefreshTick]);

  const filteredLogs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return mergedLogs.filter((log) => {
      if (categoryFilter === "auth") {
        if (!["auth", "security"].includes(log.module) && !log.action.includes("LOGIN") && !log.action.includes("LOGOUT") && !log.action.includes("LOCKED")) {
          return false;
        }
      } else if (categoryFilter !== "ALL" && log.module !== categoryFilter) {
        return false;
      }
      if (q) {
        const hit =
          log.action.toLowerCase().includes(q) ||
          log.module.toLowerCase().includes(q) ||
          log.user_name.toLowerCase().includes(q) ||
          log.user_role.toLowerCase().includes(q) ||
          log.details.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [mergedLogs, categoryFilter, searchTerm]);

  const stats = useMemo(() => {
    const authEvents = mergedLogs.filter(
      (l) => l.action.includes("LOGIN") || l.action.includes("LOGOUT")
    ).length;
    const securityAlerts = mergedLogs.filter(
      (l) =>
        l.action.includes("FAILED") ||
        l.action.includes("LOCKED") ||
        l.action.includes("BLOCKED")
    ).length;
    const mutations = mergedLogs.length - authEvents - securityAlerts;
    return {
      total: mergedLogs.length,
      authEvents,
      securityAlerts,
      mutations: Math.max(0, mutations),
    };
  }, [mergedLogs]);

  const handleUnlock = (email: string) => {
    try {
      const raw = localStorage.getItem("poise_staff_strikes_v1");
      if (raw) {
        const parsed = JSON.parse(raw);
        delete parsed[email.toLowerCase()];
        localStorage.setItem("poise_staff_strikes_v1", JSON.stringify(parsed));
      }
    } catch {}
    onUnlockStrike(email);
    setLocalRefreshTick((t) => t + 1);
  };

  const handleDownloadCsv = () => {
    const header = "Timestamp,Action,Module,Admin Account,Role,Details,IP";
    const lines = filteredLogs.map((l) =>
      [
        `"${l.timestamp}"`,
        `"${l.action}"`,
        `"${l.module}"`,
        `"${l.user_name}"`,
        `"${l.user_role}"`,
        `"${(l.details || "").replace(/"/g, '""')}"`,
        `"${l.ip_address || ""}"`,
      ].join(",")
    );
    const blob = new Blob([[header, ...lines].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `poise-audit-log-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onExportToast?.();
  };

  return (
    <div className="space-y-5 w-full">
      {/* Header */}
      <div className="head" style={{ marginTop: 12 }}>
        <div>
          <h1>
            Audit <span>Log</span>
          </h1>
          <p className="text-[13px] mt-1" style={{ color: "var(--muted)" }}>
            Live append-only record of admin logins, logouts, failed password strikes, 15-minute lockouts, and all system edits.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadCsv}
          className="h-10 px-4 rounded-full text-[12.5px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
          style={{ background: "var(--wine)", color: "var(--cream)", border: 0 }}
        >
          <Download className="w-4 h-4" />
          <span>Download CSV</span>
        </button>
      </div>

      {/* 4 Compact Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div
          className="tile t-wine"
          style={{ padding: "16px 20px", minHeight: "unset", justifyContent: "flex-start", gap: 4 }}
        >
          <div className="lbl">Total Logged Events</div>
          <div className="val num" style={{ fontSize: 26, lineHeight: 1.15, marginTop: 4 }}>
            {stats.total}
          </div>
          <div className="meta">Append-only trail</div>
        </div>

        <div
          className="tile t-sage"
          style={{ padding: "16px 20px", minHeight: "unset", justifyContent: "flex-start", gap: 4 }}
        >
          <div className="lbl">Logins &amp; Logouts</div>
          <div className="val num" style={{ fontSize: 26, lineHeight: 1.15, marginTop: 4 }}>
            {stats.authEvents}
          </div>
          <div className="meta">Session activity</div>
        </div>

        <div
          className="tile t-blush"
          style={{ padding: "16px 20px", minHeight: "unset", justifyContent: "flex-start", gap: 4 }}
        >
          <div className="lbl">Failed Logins &amp; Lockouts</div>
          <div className="val num" style={{ fontSize: 26, lineHeight: 1.15, marginTop: 4 }}>
            {stats.securityAlerts}
          </div>
          <div className="meta">5 strikes = 15m lock</div>
        </div>

        <div
          className="tile t-powder"
          style={{ padding: "16px 20px", minHeight: "unset", justifyContent: "flex-start", gap: 4 }}
        >
          <div className="lbl">Admin Changes</div>
          <div className="val num" style={{ fontSize: 26, lineHeight: 1.15, marginTop: 4 }}>
            {stats.mutations}
          </div>
          <div className="meta">Add, edit, move, delete</div>
        </div>
      </div>

      {/* Active Failed Login Strikes & 15-Minute Lockouts */}
      {allLockouts.length > 0 && (
        <div className="tile p-4 space-y-2.5">
          <div className="text-[13px] font-bold" style={{ color: "var(--blush-ink)" }}>
            Security Alerts · Failed Password Strikes &amp; 15-Minute Lockouts ({allLockouts.length})
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {allLockouts.map((st) => {
              const lockedMs = st.locked_until ? new Date(st.locked_until).getTime() - Date.now() : 0;
              const isLocked = lockedMs > 0;
              const mins = Math.max(1, Math.ceil(lockedMs / 60000));
              return (
                <div
                  key={st.email}
                  className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl text-[12px]"
                  style={{ background: "var(--blush)", border: "1px solid var(--line)" }}
                >
                  <div className="min-w-0">
                    <div className="font-bold truncate" style={{ color: "var(--ink)" }}>
                      {st.email}
                    </div>
                    <div className="text-[11px] num" style={{ color: "var(--blush-ink)" }}>
                      Strikes: {st.failed_count}/5 ·{" "}
                      {isLocked ? `Locked (${mins}m left)` : "Warning"}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleUnlock(st.email)}
                    className="h-8 px-3.5 rounded-full text-[11.5px] font-bold cursor-pointer shrink-0"
                    style={{ background: "var(--wine)", color: "var(--cream)", border: 0 }}
                  >
                    Unlock
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="catalog-search" style={{ maxWidth: 380 }}>
          <SearchIcon />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search admin account, action, details…"
            aria-label="Search audit log"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by module"
            className="h-10 px-3.5 rounded-full text-[12px] font-semibold cursor-pointer"
            style={{ background: "var(--card)", border: "1px solid var(--line)", color: "var(--ink)" }}
          >
            <option value="ALL">All Modules &amp; Events</option>
            <option value="auth">Logins, Logouts &amp; Lockouts</option>
            <option value="catalog">Products &amp; Catalog</option>
            <option value="inventory">Inventory &amp; Stock</option>
            <option value="orders">Orders &amp; Payments</option>
            <option value="vouchers">Vouchers &amp; Coupons</option>
            <option value="customers">Customers</option>
            <option value="rewards">Rewards &amp; Points</option>
            <option value="service_desk">Service Desk &amp; Returns</option>
          </select>
        </div>
      </div>

      {/* Full-Width Audit Log Table (Zero Horizontal Scroll) */}
      <div className="tile" style={{ padding: 0, overflow: "hidden" }}>
        <div className="w-full overflow-x-hidden">
          <table className="w-full table-fixed text-left border-collapse">
            <thead>
              <tr
                className="text-[10px] uppercase tracking-[0.05em] font-bold"
                style={{
                  background: "var(--bg)",
                  color: "var(--faint)",
                  borderBottom: "1px solid var(--line)",
                }}
              >
                <th className="py-2.5 pl-3.5 pr-2 w-[16%]">Timestamp</th>
                <th className="py-2.5 px-2 w-[25%]">Action</th>
                <th className="py-2.5 px-2 w-[13%]">Module</th>
                <th className="py-2.5 px-2 w-[15%]">Admin Account</th>
                <th className="py-2.5 pl-2 pr-3.5 w-[31%]">Activity Details</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.map((log) => {
                const ts = log.timestamp
                  ? new Date(log.timestamp).toLocaleString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : "—";
                return (
                  <tr
                    key={log.audit_id}
                    className="transition-colors hover:bg-[var(--bg)]/55"
                    style={{ borderBottom: "1px solid var(--line)" }}
                  >
                    <td
                      className="py-2.5 pl-3.5 pr-2 text-[11px] num leading-tight"
                      style={{ color: "var(--faint)" }}
                    >
                      {ts}
                    </td>

                    <td className="py-2.5 px-2">
                      <span
                        className="inline-block max-w-full truncate px-2 py-0.5 rounded-full text-[10px] font-bold align-middle"
                        style={getActionStyle(log.action)}
                        title={log.action}
                      >
                        {log.action}
                      </span>
                    </td>

                    <td className="py-2.5 px-2">
                      <span
                        className="inline-block max-w-full truncate px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase align-middle"
                        style={{
                          background: "var(--bg)",
                          color: "var(--muted)",
                          border: "1px solid var(--line)",
                        }}
                      >
                        {log.module}
                      </span>
                    </td>

                    <td className="py-2.5 px-2">
                      <div className="text-[11.5px] font-semibold truncate" style={{ color: "var(--ink)" }} title={log.user_name}>
                        {log.user_name}
                      </div>
                      <div className="text-[10px] uppercase font-bold truncate" style={{ color: "var(--faint)" }}>
                        {log.user_role}
                      </div>
                    </td>

                    <td className="py-2.5 pl-2 pr-3.5 text-[11.5px] break-words leading-snug" style={{ color: "var(--ink)" }}>
                      {log.details}
                    </td>
                  </tr>
                );
              })}

              {filteredLogs.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="py-10 text-center text-[13px]"
                    style={{ color: "var(--muted)" }}
                  >
                    No audit log entries match your filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
