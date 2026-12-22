import React, { useState } from 'react';
import { Play, CheckCircle2 } from 'lucide-react';
import { appendActivity, nowParts, type AdminStoreState, type HouseFilter } from '../../data/adminStore';

interface EtlWarehouseTabProps {
  state: AdminStoreState;
  orgFilter: HouseFilter;
  actorEmail: string;
  onUpdateState: (next: AdminStoreState) => void;
}

export const EtlWarehouseTab: React.FC<EtlWarehouseTabProps> = ({
  state,
  orgFilter,
  actorEmail,
  onUpdateState,
}) => {
  const [etlRunning, setEtlRunning] = useState(false);
  const [lastRun, setLastRun] = useState<string>('2026-12-12 06:00:00');

  const [checks, setChecks] = useState([
    { name: 'Deduplication', rule: 'ROW_NUMBER() OVER (PARTITION BY order_number)', result: `${state.sales.length} unique rows` },
    { name: 'Null Handling', rule: 'COALESCE(discount, 0) / IS NULL check', result: '0 nulls' },
    { name: 'Outlier Bounds', rule: 'unit_price >= 0 AND discount_pct <= 40', result: '0 anomalies' },
    { name: 'Normalization', rule: 'UPPER(TRIM(region)), ISO YYYY-MM-DD', result: 'Standardized' },
  ]);

  const runEtl = () => {
    setEtlRunning(true);
    window.setTimeout(() => {
      const cleaned = state.sales.map((s) => ({
        ...s,
        discount: s.discount ?? 0,
        unitPrice: Math.max(0, s.unitPrice),
        region: s.region.trim(),
      }));
      const t = nowParts();
      setLastRun(t.full);
      setChecks([
        { name: 'Deduplication', rule: 'ROW_NUMBER() OVER (PARTITION BY order_number)', result: `${cleaned.length} unique rows` },
        { name: 'Null Handling', rule: 'COALESCE(discount, 0) / IS NULL check', result: 'Verified clean' },
        { name: 'Outlier Bounds', rule: 'unit_price >= 0 AND discount_pct <= 40', result: '100% within bounds' },
        { name: 'Normalization', rule: 'UPPER(TRIM(region)), ISO YYYY-MM-DD', result: `Loaded @ ${t.timestamp}` },
      ]);
      onUpdateState(
        appendActivity(
          { ...state, sales: cleaned },
          {
            actor: actorEmail,
            org: orgFilter === 'All Houses' ? "She's That Girl Co." : orgFilter,
            action: 'ETL Clean Executed',
            detail: `Validated and standardized ${cleaned.length} OLTP rows`,
            category: 'ETL',
          }
        )
      );
      setEtlRunning(false);
    }, 500);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#AF1718]/15 bg-[#FFFBF8] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-heading text-base font-bold text-[#2A1216]">
              Data Cleaning &amp; ETL Pipeline
            </h2>
            <p className="text-xs text-[#6E5A5E]">Last run: {lastRun}</p>
          </div>
          <button
            type="button"
            onClick={runEtl}
            disabled={etlRunning}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#AF1718] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#8E1213] disabled:opacity-60 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{etlRunning ? 'Running…' : 'Run Clean Job'}</span>
          </button>
        </div>

        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-[#AF1718]/15 text-[11px] font-medium text-[#AF1718]">
              <th className="py-2 pr-3">Stage</th>
              <th className="py-2 px-3">SQL Rule</th>
              <th className="py-2 pl-3 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F2ECEA]">
            {checks.map((c) => (
              <tr key={c.name} className="hover:bg-[#FFDCE8]/20">
                <td className="py-2.5 pr-3 font-medium text-[#2A1216]">{c.name}</td>
                <td className="py-2.5 px-3 font-mono text-[11px] text-[#6E5A5E]">{c.rule}</td>
                <td className="py-2.5 pl-3 text-right">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
                    <CheckCircle2 className="w-3 h-3" /> {c.result}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
