import React, { useMemo, useState } from 'react';
import { CheckCircle2, Archive, Trash2 } from 'lucide-react';
import {
  appendActivity,
  type AdminStoreState,
  type DirectInquiry,
  type HouseFilter,
} from '../../data/adminStore';

interface InquiriesTabProps {
  state: AdminStoreState;
  orgFilter: HouseFilter;
  actorEmail: string;
  onUpdateState: (next: AdminStoreState) => void;
  onSelectOrg: (org: HouseFilter) => void;
}

export const InquiriesTab: React.FC<InquiriesTabProps> = ({
  state,
  orgFilter,
  actorEmail,
  onUpdateState,
  onSelectOrg,
}) => {
  const [statusFilter, setStatusFilter] = useState<'All' | DirectInquiry['status']>('All');

  const items = useMemo(() => {
    return state.inquiries.filter((inq) => {
      const orgOk = orgFilter === 'All Houses' || inq.house === orgFilter;
      const stOk = statusFilter === 'All' || inq.status === statusFilter;
      return orgOk && stOk;
    });
  }, [state.inquiries, orgFilter, statusFilter]);

  const setStatus = (inq: DirectInquiry, status: DirectInquiry['status']) => {
    const nextList = state.inquiries.map((i) => (i.id === inq.id ? { ...i, status } : i));
    onUpdateState(
      appendActivity(
        { ...state, inquiries: nextList },
        {
          actor: actorEmail,
          org: inq.house === 'All Houses' ? "She's That Girl Co." : inq.house,
          action: `Inquiry ${status}`,
          detail: `${inq.name} (${inq.email})`,
          category: 'Inquiry',
        }
      )
    );
  };

  const deleteInquiry = (inq: DirectInquiry) => {
    const nextList = state.inquiries.filter((i) => i.id !== inq.id);
    onUpdateState(
      appendActivity(
        { ...state, inquiries: nextList },
        {
          actor: actorEmail,
          org: inq.house === 'All Houses' ? "She's That Girl Co." : inq.house,
          action: 'Deleted Inquiry',
          detail: `${inq.email}`,
          category: 'Inquiry',
        }
      )
    );
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#E7DDD9] bg-white p-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-lg border border-[#E7DDD9] bg-[#FAF8F7] p-0.5">
          {(['All Houses', 'Poise on Paper', 'Allure', 'Fitte'] as const).map((h) => (
            <button
              key={h}
              type="button"
              onClick={() => onSelectOrg(h)}
              className={`rounded-md px-3 py-1 text-xs font-medium cursor-pointer ${
                orgFilter === h ? 'bg-white text-[#AF1718] shadow-2xs' : 'text-[#6E5A5E]'
              }`}
            >
              {h}
            </button>
          ))}
        </div>

        <div className="inline-flex rounded-lg border border-[#E7DDD9] bg-[#FAF8F7] p-0.5">
          {(['All', 'New', 'Replied', 'Archived'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-md px-3 py-1 text-xs font-medium cursor-pointer ${
                statusFilter === st ? 'bg-[#2A1216] text-white' : 'text-[#6E5A5E]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-[#E7DDD9] bg-white overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[#E7DDD9] bg-[#FAF8F7] text-[11px] font-medium text-[#6E5A5E]">
              <th className="py-2.5 px-4">Sender</th>
              <th className="py-2.5 px-3">House / Piece</th>
              <th className="py-2.5 px-3">Message</th>
              <th className="py-2.5 px-3">Timestamp</th>
              <th className="py-2.5 px-3">Status</th>
              <th className="py-2.5 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F2ECEA]">
            {items.map((inq) => (
              <tr key={inq.id} className="hover:bg-[#FAF8F7] align-top">
                <td className="py-3 px-4 whitespace-nowrap">
                  <div className="font-medium text-[#2A1216]">{inq.name}</div>
                  <a href={`mailto:${inq.email}`} className="text-[11px] text-[#AF1718] hover:underline">
                    {inq.email}
                  </a>
                </td>
                <td className="py-3 px-3 whitespace-nowrap">
                  <div className="font-medium text-[#2A1216]">{inq.house}</div>
                  {inq.piece && <div className="text-[11px] text-[#6E5A5E]">{inq.piece}</div>}
                </td>
                <td className="py-3 px-3 max-w-md text-[#2A1216]/85 leading-relaxed">{inq.note}</td>
                <td className="py-3 px-3 whitespace-nowrap tabular-nums text-[#6E5A5E]">
                  {inq.date} {inq.timestamp}
                </td>
                <td className="py-3 px-3 whitespace-nowrap">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      inq.status === 'New'
                        ? 'bg-[#AF1718] text-white'
                        : inq.status === 'Replied'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {inq.status}
                  </span>
                </td>
                <td className="py-3 px-4 whitespace-nowrap">
                  <div className="flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => setStatus(inq, 'Replied')}
                      title="Mark Replied"
                      className="rounded-md border border-[#E7DDD9] p-1.5 text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setStatus(inq, 'Archived')}
                      title="Archive"
                      className="rounded-md border border-[#E7DDD9] p-1.5 text-amber-700 hover:bg-amber-50 cursor-pointer"
                    >
                      <Archive className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteInquiry(inq)}
                      title="Delete"
                      className="rounded-md border border-[#E7DDD9] p-1.5 text-[#AF1718] hover:bg-[#AF1718] hover:text-white cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
