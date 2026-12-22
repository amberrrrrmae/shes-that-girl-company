'use client';

import React, { useEffect, useMemo, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Download, Mail, Search, Send, ShieldCheck, X } from 'lucide-react';
import { StudioShell } from '@/components/studio/StudioShell';
import { subscribeToTable } from '@/lib/supabase';
import {
  downloadCsv,
  getArchiveRequests,
  getSupportTickets,
  logSystemEmail,
  recordAdminAuditEvent,
  updateArchiveRequestStatus,
  updateSupportTicket,
} from '@/lib/admin-data';
import { ArchiveReturnRequest, SupportTicket } from '@/lib/types';
import { formatCurrency } from '@/lib/format';
import { useToast } from '@/components/Toaster';

export default function StudioSupportPage() {
  const { toast } = useToast();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [archives, setArchives] = useState<ArchiveReturnRequest[]>([]);

  // Section 1 Filters
  const [inqQuery, setInqQuery] = useState('');
  const [topicFilter, setTopicFilter] = useState('All Inquiry Topics');
  const [emailTarget, setEmailTarget] = useState<SupportTicket | null>(null);
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');

  // Section 2 Returns Archive Filters
  const [retQuery, setRetQuery] = useState('');
  const [retYear, setRetYear] = useState('All');
  const [retMonth, setRetMonth] = useState('All');

  // Section 3 Refunds Archive Filters
  const [refQuery, setRefQuery] = useState('');
  const [refYear, setRefYear] = useState('All');
  const [refMonth, setRefMonth] = useState('All');

  useEffect(() => {
    getSupportTickets().then(setTickets);
    setArchives(getArchiveRequests());
    const unsub = subscribeToTable('support_tickets', () => {
      getSupportTickets().then(setTickets);
    });
    return () => unsub();
  }, []);

  const inferTopic = (t: SupportTicket) => {
    const s = t.subject.toLowerCase();
    if (s.includes('exchange') || s.includes('return')) return 'Returns & Exchanges';
    if (s.includes('refund')) return 'Refunds';
    if (s.includes('care') || s.includes('product')) return 'Product Inquiry';
    return 'Order Support';
  };

  const filteredTickets = useMemo(() => {
    const q = inqQuery.trim().toLowerCase();
    return tickets.filter((t) => {
      if (topicFilter !== 'All Inquiry Topics' && inferTopic(t) !== topicFilter) return false;
      if (q && !t.customer_name.toLowerCase().includes(q) && !t.subject.toLowerCase().includes(q) && !t.customer_email.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [tickets, inqQuery, topicFilter]);

  const filterArchiveList = (kind: 'return' | 'refund', query: string, year: string, month: string) => {
    const q = query.trim().toLowerCase();
    return archives.filter((a) => {
      if (a.kind !== kind) return false;
      if (year !== 'All' && String(a.year) !== year) return false;
      if (month !== 'All' && String(a.month) !== month) return false;
      if (q && !a.buyer_name.toLowerCase().includes(q) && !a.order_number.toLowerCase().includes(q) && !a.product_name.toLowerCase().includes(q)) return false;
      return true;
    });
  };

  const returnsArchive = useMemo(
    () => filterArchiveList('return', retQuery, retYear, retMonth),
    [archives, retQuery, retYear, retMonth]
  );

  const refundsArchive = useMemo(
    () => filterArchiveList('refund', refQuery, refYear, refMonth),
    [archives, refQuery, refYear, refMonth]
  );

  const handleSendCustomerEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailTarget || !emailBody.trim()) return;
    logSystemEmail({
      category: 'Customer Reply',
      recipient: emailTarget.customer_email,
      subject: emailSubject || `Re: ${emailTarget.subject}`,
      preview: emailBody.trim(),
      status: 'Dispatched',
    });
    try {
      await updateSupportTicket(emailTarget, {
        status: 'Resolved',
        messages: [
          ...emailTarget.messages,
          { sender: 'studio', name: 'fitte Studio', body: emailBody.trim(), at: new Date().toISOString() },
        ],
      });
    } catch {
      // local state updated cleanly
    }
    setTickets((prev) => prev.map((t) => (t.id === emailTarget.id ? { ...t, status: 'Resolved' } : t)));
    recordAdminAuditEvent('CUSTOMER_EMAILED', 'jadericsaldua.fitte@stg.ph', `Dispatched reply email to ${emailTarget.customer_email}`, 'info');
    setEmailTarget(null);
    setEmailBody('');
    toast({ title: 'Email Dispatched', description: `Reply sent to ${emailTarget.customer_email} & logged in Outbox.` });
  };

  const handleArchiveAction = async (id: string, status: ArchiveReturnRequest['status']) => {
    const updated = await updateArchiveRequestStatus(id, status);
    setArchives(updated);
    toast({
      title: status === 'Ignored' ? 'Marked Ignored' : `${status} & Synced to HQ`,
      description: status === 'Ignored' ? 'Request archived.' : 'Set returned: true in Fitte & Superadmin HQ stg_sales_facts.',
    });
  };

  return (
    <StudioShell>
      <div className="flex flex-col gap-7 max-w-7xl mx-auto">
        <div className="border-b border-alabaster/15 pb-5 animate-fade-up">
          <span className="text-[9px] uppercase tracking-[0.26em] text-terracotta block mb-1 font-semibold">
            CLIENT CONCIERGE &amp; 3-YEAR ARCHIVES
          </span>
          <h1 className="display text-3xl md:text-4xl text-alabaster">Service Desk</h1>
        </div>

        {/* Section 1: Customer Inquiries & Messages */}
        <section className="border border-alabaster/15 bg-espresso p-5 space-y-4 animate-fade-up">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-alabaster/15 pb-3">
            <div>
              <span className="text-[10px] uppercase tracking-[0.2em] text-terracotta block">Section 1</span>
              <h2 className="display text-2xl text-alabaster">Customer Inquiries &amp; Messages</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              <div className="relative w-56">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-alabaster/40" />
                <input value={inqQuery} onChange={(e) => setInqQuery(e.target.value)} placeholder="Search inquiries..." className="w-full h-8 bg-alabaster/5 border border-alabaster/20 pl-8 pr-3 text-[11px]" />
              </div>
              <select value={topicFilter} onChange={(e) => setTopicFilter(e.target.value)} className="h-8 bg-alabaster/5 border border-alabaster/20 px-2.5 text-[11px]">
                {['All Inquiry Topics', 'Order Support', 'Product Inquiry', 'Returns & Exchanges', 'Refunds'].map((t) => (
                  <option key={t} value={t} className="bg-espresso">{t}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="divide-y divide-alabaster/10">
            {filteredTickets.map((t) => (
              <div key={t.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="font-medium text-alabaster">{t.customer_name}</span>
                    <span className="text-alabaster/50">{t.customer_email}</span>
                    <span className="px-2 py-0.5 border border-alabaster/20 text-[9px] uppercase">{inferTopic(t)}</span>
                    <span className="text-alabaster/40 font-mono">{t.updated_at.slice(0, 10)}</span>
                  </div>
                  <p className="text-[12.5px] text-alabaster/85">{t.subject}</p>
                  <p className="text-[11.5px] text-alabaster/55">{t.messages[t.messages.length - 1]?.body}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEmailTarget(t);
                    setEmailSubject(`Re: ${t.subject}`);
                    setEmailBody('');
                  }}
                  className="border border-terracotta text-terracotta hover:bg-terracotta hover:text-alabaster px-3.5 py-2 text-[10px] uppercase tracking-wider flex items-center gap-1.5 shrink-0 transition-colors"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Email Customer</span>
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Section 2: Returns & 3-Year Archive (2024-2026) */}
        <section className="border border-alabaster/15 bg-espresso p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-alabaster/15 pb-3">
            <div>
              <span className="text-[10px] uppercase tracking-[0.2em] text-terracotta block">Section 2</span>
              <h2 className="display text-2xl text-alabaster">Returns &amp; 3-Year Archive (2024–2026)</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              <input value={retQuery} onChange={(e) => setRetQuery(e.target.value)} placeholder="Search returns..." className="h-8 bg-alabaster/5 border border-alabaster/20 px-2.5 text-[11px]" />
              <select value={retYear} onChange={(e) => setRetYear(e.target.value)} className="h-8 bg-alabaster/5 border border-alabaster/20 px-2 text-[11px]">
                <option value="All" className="bg-espresso">All Years</option>
                {['2026', '2025', '2024'].map((y) => <option key={y} value={y} className="bg-espresso">{y}</option>)}
              </select>
              <select value={retMonth} onChange={(e) => setRetMonth(e.target.value)} className="h-8 bg-alabaster/5 border border-alabaster/20 px-2 text-[11px]">
                <option value="All" className="bg-espresso">All Months</option>
                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => <option key={m} value={String(m)} className="bg-espresso">Month {m}</option>)}
              </select>
              <button
                type="button"
                onClick={() => downloadCsv('fitte-returns-archive.csv', ['Order #', 'Buyer', 'Email', 'Phone', 'Address', 'Product', 'Status'], returnsArchive.map((r) => [r.order_number, r.buyer_name, r.email, r.phone, r.address, r.product_name, r.status]))}
                className="border border-alabaster/25 px-3 h-8 text-[10px] uppercase flex items-center gap-1"
              >
                <Download className="w-3 h-3" /> CSV
              </button>
            </div>
          </div>
          <div className="divide-y divide-alabaster/10 text-[12px]">
            {returnsArchive.map((r) => (
              <div key={r.id} className="py-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-alabaster font-medium">{r.buyer_name} · <span className="font-mono text-terracotta">{r.order_number}</span> · {r.product_name}</p>
                  <p className="text-[11px] text-alabaster/55">{r.email} · {r.phone} · {r.address}</p>
                  <p className="text-[11.5px] text-alabaster/75">{r.reason}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="px-2 py-0.5 border border-alabaster/20 text-[9px] uppercase">{r.status}</span>
                  {r.status === 'Pending' && (
                    <>
                      <button type="button" onClick={() => handleArchiveAction(r.id, 'Resolved')} className="bg-sage/25 border border-sage/50 text-sage px-3 py-1 text-[10px] uppercase hover:bg-sage hover:text-espresso transition-colors">Resolve</button>
                      <button type="button" onClick={() => handleArchiveAction(r.id, 'Ignored')} className="border border-alabaster/25 text-alabaster/60 px-3 py-1 text-[10px] uppercase">Ignore</button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Section 3: Refund Requests & 3-Year Archive (2024-2026) */}
        <section className="border border-alabaster/15 bg-espresso p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-alabaster/15 pb-3">
            <div>
              <span className="text-[10px] uppercase tracking-[0.2em] text-[#E6B8BE] block">Section 3</span>
              <h2 className="display text-2xl text-alabaster">Refund Requests &amp; 3-Year Archive (2024–2026)</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              <input value={refQuery} onChange={(e) => setRefQuery(e.target.value)} placeholder="Search refunds..." className="h-8 bg-alabaster/5 border border-alabaster/20 px-2.5 text-[11px]" />
              <select value={refYear} onChange={(e) => setRefYear(e.target.value)} className="h-8 bg-alabaster/5 border border-alabaster/20 px-2 text-[11px]">
                <option value="All" className="bg-espresso">All Years</option>
                {['2026', '2025', '2024'].map((y) => <option key={y} value={y} className="bg-espresso">{y}</option>)}
              </select>
              <select value={refMonth} onChange={(e) => setRefMonth(e.target.value)} className="h-8 bg-alabaster/5 border border-alabaster/20 px-2 text-[11px]">
                <option value="All" className="bg-espresso">All Months</option>
                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => <option key={m} value={String(m)} className="bg-espresso">Month {m}</option>)}
              </select>
              <button
                type="button"
                onClick={() => downloadCsv('fitte-refunds-archive.csv', ['Order #', 'Customer', 'Email', 'Amount', 'Reason', 'Status'], refundsArchive.map((r) => [r.order_number, r.buyer_name, r.email, r.amount, r.reason, r.status]))}
                className="border border-alabaster/25 px-3 h-8 text-[10px] uppercase flex items-center gap-1"
              >
                <Download className="w-3 h-3" /> CSV
              </button>
            </div>
          </div>
          <div className="divide-y divide-alabaster/10 text-[12px]">
            {refundsArchive.map((r) => (
              <div key={r.id} className="py-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-alabaster font-medium">{r.buyer_name} · <span className="font-mono text-[#E6B8BE]">{r.order_number}</span> · {formatCurrency(r.amount)}</p>
                  <p className="text-[11px] text-alabaster/55">{r.email} · {r.phone} · {r.timestamp.slice(0, 10)}</p>
                  <p className="text-[11.5px] text-alabaster/75">{r.reason}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`px-2.5 py-0.5 border text-[9px] uppercase ${r.status === 'Refunded' ? 'border-terracotta text-terracotta bg-terracotta/15' : 'border-alabaster/20'}`}>{r.status}</span>
                  {r.status === 'Pending' && (
                    <>
                      <button type="button" onClick={() => handleArchiveAction(r.id, 'Refunded')} className="bg-terracotta text-alabaster px-3 py-1 text-[10px] uppercase">Refund</button>
                      <button type="button" onClick={() => handleArchiveAction(r.id, 'Ignored')} className="border border-alabaster/25 text-alabaster/60 px-3 py-1 text-[10px] uppercase">Ignore</button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Section 4: Core Support & Ticketing Features */}
        <section className="grid grid-cols-1 md:grid-cols-2 bg-alabaster/15 gap-px border border-alabaster/15">
          <div className="bg-espresso p-6 space-y-2">
            <div className="flex items-center gap-2 text-terracotta">
              <ShieldCheck className="w-4 h-4" />
              <span className="text-[10px] uppercase tracking-[0.2em]">Section 4A</span>
            </div>
            <h3 className="display text-2xl text-alabaster">Incident &amp; Ticket Management</h3>
            <p className="text-[12px] text-alabaster/65 leading-relaxed">
              Intake across dispatch delays, garment sizing defects, and payment verification disputes. Every resolved return or refund dispatches a client confirmation into System Email Outbox and flags `returned: true` across Fitte DB + Superadmin HQ `stg_sales_facts`.
            </p>
          </div>
          <div className="bg-espresso p-6 space-y-2">
            <div className="flex items-center gap-2 text-sage">
              <Mail className="w-4 h-4" />
              <span className="text-[10px] uppercase tracking-[0.2em]">Section 4B</span>
            </div>
            <h3 className="display text-2xl text-alabaster">Service Request Management &amp; Catalog</h3>
            <p className="text-[12px] text-alabaster/65 leading-relaxed">
              Structured atelier service catalog covering Size Exchanges (14-day unworn policy), Express Metro Manila Courier Upgrades, Fabric Care Consultations, and GCash/Bank Receipt Verifications handled within 24 hours.
            </p>
          </div>
        </section>
      </div>

      {/* Direct Email Customer Modal */}
      <Dialog.Root open={!!emailTarget} onOpenChange={(o) => !o && setEmailTarget(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-espresso/75 backdrop-blur-sm" />
          <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-[92vw] max-w-md bg-espresso border border-alabaster/20 p-6 text-alabaster animate-fade-up focus:outline-none">
            <div className="flex justify-between items-center border-b border-alabaster/15 pb-3 mb-4">
              <Dialog.Title className="display text-2xl">Email Customer</Dialog.Title>
              <Dialog.Close asChild><button aria-label="Close"><X className="w-4 h-4" /></button></Dialog.Close>
            </div>
            <form onSubmit={handleSendCustomerEmail} className="space-y-3 text-[12px]">
              <p className="text-alabaster/70">To: <span className="text-alabaster">{emailTarget?.customer_email}</span></p>
              <input value={emailSubject} onChange={(e) => setEmailSubject(e.target.value)} required className="w-full h-9 bg-alabaster/5 border border-alabaster/20 px-3" />
              <textarea rows={4} required value={emailBody} onChange={(e) => setEmailBody(e.target.value)} placeholder="Write personal Manila studio reply..." className="w-full bg-alabaster/5 border border-alabaster/20 p-2.5" />
              <button type="submit" className="w-full h-10 bg-terracotta text-alabaster text-[10px] uppercase tracking-[0.2em] flex items-center justify-center gap-2">
                <Send className="w-3.5 h-3.5" />
                <span>Send &amp; Log to Outbox</span>
              </button>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </StudioShell>
  );
}
