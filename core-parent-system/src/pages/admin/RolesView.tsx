import React from 'react';
import { Check, Minus } from 'lucide-react';

const ROLES = [
  {
    role: 'Superadmin',
    scope: "She's That Girl Co. (All)",
    perms: [true, true, true, true, true, true],
  },
  {
    role: 'House Director',
    scope: 'Assigned House',
    perms: [true, true, true, false, true, true],
  },
  {
    role: 'Operations Manager',
    scope: 'Assigned House',
    perms: [true, true, true, false, true, false],
  },
  {
    role: 'Inventory Lead',
    scope: 'Assigned House',
    perms: [false, true, true, false, false, false],
  },
  {
    role: 'Atelier Staff',
    scope: 'Assigned House',
    perms: [false, true, false, false, false, false],
  },
];

const COLS = [
  'Executive Overview',
  'OLTP Orders',
  'Inventory CRUD',
  'Account PIN (111805)',
  'OLAP Cube',
  'ETL & Governance',
];

export const RolesView: React.FC = () => {
  return (
    <div className="rounded-xl border border-[#EAE4E2] bg-white overflow-x-auto">
      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="border-b border-[#EAE4E2] bg-[#F8F8FA] text-[11px] font-medium text-[#6E5A5E]">
            <th className="py-2.5 px-4">Role</th>
            <th className="py-2.5 px-3">Scope</th>
            {COLS.map((c) => (
              <th key={c} className="py-2.5 px-3 text-center">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F2ECEA]">
          {ROLES.map((r) => (
            <tr key={r.role} className="hover:bg-[#F8F8FA]">
              <td className="py-3 px-4 font-semibold text-[#1F1618]">{r.role}</td>
              <td className="py-3 px-3 text-[#6E5A5E]">{r.scope}</td>
              {r.perms.map((ok, i) => (
                <td key={i} className="py-3 px-3 text-center">
                  {ok ? (
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  ) : (
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#F8F8FA] text-[#B8A9AC]">
                      <Minus className="w-3 h-3" />
                    </span>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
