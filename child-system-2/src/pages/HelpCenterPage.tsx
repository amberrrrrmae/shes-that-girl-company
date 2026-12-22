import React, { useState } from 'react';
import { Search, ChevronDown, ChevronUp, Check, MessageSquare, Send, Mail, Phone, MapPin } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export const HelpCenterPage: React.FC = () => {
  const { createTicket } = useStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Form
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [orderNumber, setOrderNumber] = useState('');
  const [message, setMessage] = useState('');
  const [submittedTicket, setSubmittedTicket] = useState<any | null>(null);

  const faqs = [
    {
      q: 'Are all products at Allure authentic and authorized?',
      a: 'Yes, 100%. Every single formulation, serum, tool and pigment in our house is procured directly through authorized Philippine distributors and verified brand partners. We never trade in unverified parallel imports or grey-market stock.',
    },
    {
      q: 'How does nationwide delivery work, and how fast is dispatch?',
      a: 'We operate same-day dispatch from our central distribution hub in Metro Manila. Metro Manila deliveries arrive in 1–2 days; Luzon & Western Visayas in 2–4 days; Central Visayas & Mindanao in 3–5 days. Standard nationwide shipping is completely free for all orders over ₱1,500.',
    },
    {
      q: 'What payment methods do you accept?',
      a: 'We accept Cash on Delivery (COD), GCash, Maya, all Philippine and international Credit & Debit Cards (Visa, Mastercard, JCB, Amex), and Direct Bank Transfer via BDO, BPI, or UnionBank.',
    },
    {
      q: 'How do Allure Points and member tiers work?',
      a: 'Every customer earns 1 Allure Point for every ₱100 spent. Points can be redeemed at checkout in blocks of 100 points = ₱50 off (up to a 2,000 points balance). Tiers automatically upgrade from Blush (<₱6k) to Rose (₱6k–₱15k) and Plum (₱15k+ lifetime spend).',
    },
    {
      q: 'What is your return & exchange policy?',
      a: 'We offer a 7-day return policy for unopened items in original packaging, or any item that arrived with transit damage or manufacturer defect. Replacements or full refunds are processed within 2–3 business days.',
    },
  ];

  const handleTicketSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name && email && subject && message) {
      const ticket = createTicket(name, email, subject, message, orderNumber);
      setSubmittedTicket(ticket);
      setName('');
      setEmail('');
      setSubject('');
      setOrderNumber('');
      setMessage('');
    }
  };

  const filteredFaqs = searchQuery.trim()
    ? faqs.filter(
        f =>
          f.q.toLowerCase().includes(searchQuery.toLowerCase()) ||
          f.a.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : faqs;

  return (
    <div className="bg-[#FFF7FB] py-12 lg:py-20">
      <div className="mx-auto max-w-4xl px-5 sm:px-8">
        {/* Hero & Search Field */}
        <div className="text-center max-w-xl mx-auto">
          <span className="label-caps text-[#E86A9B]">Allure Concierge</span>
          <h1 className="mt-2 font-heading text-4xl sm:text-5xl font-medium text-[#702044]">
            How can we assist you?
          </h1>
          <p className="mt-3 font-body text-sm sm:text-base text-[#702044]/75">
            Real humans seven days a week. Search frequently asked questions or submit an inquiry directly to our team.
          </p>

          <div className="relative mt-8">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#702044]/40" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search delivery, payments, returns, points..."
              className="h-12 w-full rounded-full border border-[#702044]/15 bg-white pl-11 pr-4 font-body text-sm text-[#702044] placeholder:text-[#702044]/40 shadow-xs focus:outline-none focus:border-[#702044]"
            />
          </div>
        </div>

        {/* Category Cards */}
        <div className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-5">
          {[
            { title: 'Orders & Shipping', desc: 'Tracking, couriers, transit delays' },
            { title: 'Returns & Refunds', desc: 'Damaged parcels, 7-day exchange' },
            { title: 'Allure Points & Rewards', desc: 'Points balance, tiers, voucher codes' },
          ].map(c => (
            <div
              key={c.title}
              className="rounded-[22px] bg-white p-6 border border-[#702044]/10 shadow-xs text-center hover:border-[#702044]/30 transition-all"
            >
              <h3 className="font-heading text-lg font-semibold text-[#702044]">{c.title}</h3>
              <p className="mt-1 font-body text-xs text-[#702044]/65">{c.desc}</p>
            </div>
          ))}
        </div>

        {/* FAQ Accordion */}
        <div className="mt-16">
          <h2 className="font-heading text-2xl font-semibold text-[#702044] mb-6">
            Frequently Asked Questions
          </h2>

          <div className="divide-y divide-[#702044]/10 rounded-[26px] bg-white p-6 sm:p-8 border border-[#702044]/10 shadow-sm">
            {filteredFaqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={idx} className="py-4 first:pt-0 last:pb-0">
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between text-left font-heading text-base font-medium text-[#702044] transition-colors hover:text-[#E86A9B]"
                  >
                    <span>{faq.q}</span>
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4 shrink-0 text-[#E86A9B]" />
                    ) : (
                      <ChevronDown className="h-4 w-4 shrink-0 text-[#702044]/40" />
                    )}
                  </button>
                  {isOpen && (
                    <p className="mt-3 font-body text-sm leading-relaxed text-[#702044]/75 animate-fade-up">
                      {faq.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Support Ticket Submission Form */}
        <div id="contact" className="scroll-mt-36 mt-16 rounded-[28px] bg-white p-8 sm:p-12 border border-[#702044]/12 shadow-soft">
          <div className="max-w-xl">
            <span className="label-caps text-[#E86A9B]">Direct Assistance</span>
            <h2 className="mt-2 font-heading text-3xl font-medium text-[#702044]">
              Send a note to our concierge
            </h2>
            <p className="mt-2 font-body text-sm text-[#702044]/75">
              Fill out the form below. We typically reply within 15–30 minutes during store hours (8 AM – 8 PM PHT).
            </p>
          </div>

          {submittedTicket ? (
            <div className="mt-8 rounded-2xl bg-[#A7B897]/25 p-6 border border-[#A7B897] text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#586c47] text-white mb-3">
                <Check className="h-6 w-6 stroke-[3]" />
              </div>
              <h3 className="font-heading text-xl font-semibold text-[#3b4c2d]">
                Ticket #{submittedTicket.ticket_number} Submitted
              </h3>
              <p className="mt-2 font-body text-xs text-[#3b4c2d]/80 max-w-md mx-auto">
                Thank you! Our concierge team has received your ticket and will follow up with you at{' '}
                <strong>{submittedTicket.email}</strong> shortly.
              </p>
              <button
                onClick={() => setSubmittedTicket(null)}
                className="mt-4 rounded-full bg-[#3b4c2d] px-6 py-2 font-body text-xs font-semibold text-white hover:bg-[#2c3922]"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleTicketSubmit} className="mt-8 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="font-body text-xs font-semibold text-[#702044]/80">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Isabel Rosales"
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#702044]/20 bg-white px-3.5 font-body text-xs text-[#702044] focus:outline-none focus:border-[#702044]"
                  />
                </div>
                <div>
                  <label className="font-body text-xs font-semibold text-[#702044]/80">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="isabel@example.ph"
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#702044]/20 bg-white px-3.5 font-body text-xs text-[#702044] focus:outline-none focus:border-[#702044]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="font-body text-xs font-semibold text-[#702044]/80">
                    Subject *
                  </label>
                  <input
                    type="text"
                    required
                    value={subject}
                    onChange={e => setSubject(e.target.value)}
                    placeholder="e.g. Question regarding shipment"
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#702044]/20 bg-white px-3.5 font-body text-xs text-[#702044] focus:outline-none focus:border-[#702044]"
                  />
                </div>
                <div>
                  <label className="font-body text-xs font-semibold text-[#702044]/80">
                    Order Number (Optional)
                  </label>
                  <input
                    type="text"
                    value={orderNumber}
                    onChange={e => setOrderNumber(e.target.value)}
                    placeholder="e.g. ALR-202611-0184"
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#702044]/20 bg-white px-3.5 font-body text-xs text-[#702044] focus:outline-none focus:border-[#702044]"
                  />
                </div>
              </div>

              <div>
                <label className="font-body text-xs font-semibold text-[#702044]/80">
                  Message *
                </label>
                <textarea
                  required
                  rows={4}
                  value={message}
                  onChange={e => setMessage(e.target.value)}
                  placeholder="How can we assist you today?"
                  className="mt-1.5 w-full rounded-xl border border-[#702044]/20 bg-white p-3.5 font-body text-xs text-[#702044] focus:outline-none focus:border-[#702044]"
                />
              </div>

              <button
                type="submit"
                className="flex items-center gap-2 rounded-full bg-[#702044] px-8 py-3.5 font-body text-xs font-semibold text-[#FFF7FB] shadow-md hover:bg-[#4E122D] transition-colors"
              >
                <Send className="h-3.5 w-3.5" />
                Submit ticket
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
