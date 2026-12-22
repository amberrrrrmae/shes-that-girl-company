import React, { useState } from "react";
import { useStore } from "../../lib/store";
import { Mail, X, CheckCircle2, Clock, Send } from "lucide-react";
import { EmailLog } from "../../types/database";

export const EmailOutboxModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({
  isOpen,
  onClose,
}) => {
  const { emailLogs } = useStore();
  const [selectedEmail, setSelectedEmail] = useState<EmailLog | null>(emailLogs[0] || null);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto p-4 sm:p-6 md:p-12 flex justify-center items-center">
      <div className="fixed inset-0 bg-[#5E0A0A]/40 backdrop-blur-sm" onClick={onClose} />

      <div className="relative bg-[#FEF5EE] border-3 border-[#5E0A0A] rounded-3xl shadow-[8px_8px_0_#5E0A0A] max-w-4xl w-full h-[80vh] flex flex-col z-10 font-lilex text-[#5E0A0A] overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b-2 border-[#5E0A0A] bg-[#FFF9C7] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Mail className="w-6 h-6 text-[#375AA4]" />
            <h2 className="font-yuji text-2xl font-bold text-[#5E0A0A]">
              System Email Outbox Dispatcher ({emailLogs.length})
            </h2>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-[#FEF5EE] rounded-full">
            <X className="w-5 h-5 text-[#5E0A0A]" />
          </button>
        </div>

        {/* 2-Column Viewer: Left email list, Right branded email preview */}
        <div className="flex-1 grid grid-cols-1 md:grid-cols-12 overflow-hidden">
          {/* Left Email Queue */}
          <div className="md:col-span-5 border-r-2 border-[#5E0A0A] overflow-y-auto p-3 space-y-2 bg-[#FEF5EE]">
            {emailLogs.length === 0 ? (
              <div className="text-center py-12 text-xs text-[#5E0A0A]/70">
                No outbound transactional emails dispatched yet.
              </div>
            ) : (
              emailLogs.map((log) => (
                <div
                  key={log.email_id}
                  onClick={() => setSelectedEmail(log)}
                  className={`p-3 rounded-2xl border-2 cursor-pointer transition-all ${
                    selectedEmail?.email_id === log.email_id
                      ? "bg-[#FFF9C7] border-[#5E0A0A] shadow-[2px_2px_0_#5E0A0A]"
                      : "bg-[#FEF5EE] border-[#5E0A0A]/30 hover:bg-[#FFF9C7]/50"
                  }`}
                >
                  <div className="flex justify-between items-center text-[11px] mb-1">
                    <span className="font-bold text-[#375AA4]">{log.template_type}</span>
                    <span className="text-[#5E0A0A]/60">{new Date(log.sent_at).toLocaleTimeString()}</span>
                  </div>
                  <strong className="text-xs block truncate">{log.subject}</strong>
                  <div className="text-[11px] text-[#5E0A0A]/70 truncate">To: {log.recipient_email}</div>
                </div>
              ))
            )}
          </div>

          {/* Right Live HTML Preview */}
          <div className="md:col-span-7 p-6 overflow-y-auto bg-[#FEF5EE] flex flex-col justify-between">
            {selectedEmail ? (
              <div className="space-y-4">
                <div className="bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-2xl p-4 text-xs space-y-1">
                  <div><strong>Subject:</strong> {selectedEmail.subject}</div>
                  <div><strong>Recipient:</strong> {selectedEmail.recipient_name} &lt;{selectedEmail.recipient_email}&gt;</div>
                  <div><strong>Dispatched:</strong> {new Date(selectedEmail.sent_at).toLocaleString()} (SPF/DKIM Signed)</div>
                </div>

                {/* Branded Email Body */}
                <div
                  className="bg-[#FEF5EE] border-2 border-[#5E0A0A] rounded-2xl p-6 shadow-sm"
                  dangerouslySetInnerHTML={{ __html: selectedEmail.body_html }}
                />
              </div>
            ) : (
              <div className="text-center py-24 text-sm text-[#5E0A0A]/70">
                Select an email from the left to view rendered layout.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
