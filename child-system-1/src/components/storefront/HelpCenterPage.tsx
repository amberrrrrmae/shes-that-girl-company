import React, { useState, useEffect } from "react";
import { useStore } from "../../lib/store";
import { PH_REGIONS } from "../../data/phRegions";
import { ChevronDown, Truck, ShieldCheck, Mail, FileText, Scale, RotateCcw, ArrowRight } from "lucide-react";
import { Order } from "../../types/database";

export type HelpSection =
  | "overview"
  | "track"
  | "returns"
  | "contact"
  | "shipping-rates"
  | "delivery-times"
  | "free-shipping"
  | "privacy"
  | "terms";

interface HelpCenterPageProps {
  initialSection?: HelpSection;
  onNavigate?: (path: string) => void;
}

export const HelpCenterPage: React.FC<HelpCenterPageProps> = ({
  initialSection = "overview",
  onNavigate,
}) => {
  const { trackPublicOrder, createSupportTicket, orders, currentUser, presentationConfig } = useStore();

  const [trackOrderNum, setTrackOrderNum] = useState("");
  const [trackEmail, setTrackEmail] = useState("");
  const [trackedOrder, setTrackedOrder] = useState<Order | null | undefined>(undefined);

  const [faqCategory, setFaqCategory] = useState<"all" | "shipping" | "orders" | "returns" | "payments">("all");
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Ticket Form
  const [ticketName, setTicketName] = useState("");
  const [ticketEmail, setTicketEmail] = useState("");
  const [ticketCategory, setTicketCategory] = useState<any>("Orders & Delivery");
  const [ticketSubject, setTicketSubject] = useState("");
  const [ticketMessage, setTicketMessage] = useState("");
  const [ticketSubmitted, setTicketSubmitted] = useState(false);

  useEffect(() => {
    if (initialSection === "overview") return;
    const el = document.getElementById(initialSection);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [initialSection]);

  const savedShippingRates: Record<string, number> =
    (presentationConfig as any)?.shipping_rates ||
    (() => {
      try {
        const raw = localStorage.getItem("poise_shipping_rates_v1");
        return raw ? JSON.parse(raw) : {};
      } catch {
        return {};
      }
    })();
  const defaultShippingFee = Number((presentationConfig as any)?.default_shipping_fee ?? 120) || 120;

  const faqs = [
    {
      cat: "shipping",
      q: "What are your shipping rates and couriers within the Philippines?",
      a: "We ship nationwide via J&T Express Philippines with an insured standard rate of ₱120. Standard shipping is ₱120 on all orders unless you have a Free Shipping voucher (such as NEWFREESHIP). Orders to Metro Manila arrive in 1–2 business days; Luzon in 2–3 days; Visayas and Mindanao in 3–5 days.",
    },
    {
      cat: "returns",
      q: "What is your 7-day damage and return policy?",
      a: "Under our 7-day guarantee, if your journal arrives damaged in transit, defective, or with the wrong charm/color, you can submit a claim directly from My Paper Trail with photos. We provide immediate courier replacement, GCash refund, or store credit.",
    },
    {
      cat: "payments",
      q: "How does GCash verification work?",
      a: "Select GCash at checkout to view our verified merchant QR. After transferring the exact order total, simply attach your payment receipt or reference number. Our team verifies payments in minutes, and your order status immediately updates to Paid.",
    },
    {
      cat: "orders",
      q: "Can I cancel or modify my journal order after placing it?",
      a: "You may request modifications or cancellation as long as your order status is 'Pending' or 'Paid' before it moves to 'Packed'. Reach out via our Help Desk ticket inbox with your order number.",
    },
    {
      cat: "shipping",
      q: "How do I redeem Petal Points on points-exclusive products?",
      a: "Points-exclusive journals are unlocked using your earned Petal Points balance (e.g. 150 points). Points cover 100% of the journal price; customers only cover the standard ₱120 shipping fee (or use a free shipping voucher).",
    },
  ];

  const filteredFaqs = faqs.filter((f) => faqCategory === "all" || f.cat === faqCategory);

  const handleTrackOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = trackOrderNum.trim().toUpperCase();
    const em = trackEmail.trim().toLowerCase();
    let found = await trackPublicOrder(num, em);
    if (!found) {
      found =
        orders.find(
          (o) =>
            o.order_number.toUpperCase() === num &&
            o.customer_email.toLowerCase() === em
        ) || null;
    }
    setTrackedOrder(found);
  };

  const handleSendTicket = (e: React.FormEvent) => {
    e.preventDefault();
    createSupportTicket(
      {
        organization_id: 2,
        customer_name: ticketName,
        customer_email: ticketEmail,
        subject: ticketSubject,
        category: ticketCategory,
        status: "Open",
        priority: "Medium",
        sla_deadline: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
      },
      ticketMessage
    );
    setTicketName("");
    setTicketEmail("");
    setTicketSubject("");
    setTicketMessage("");
    setTicketSubmitted(true);
    setTimeout(() => setTicketSubmitted(false), 5000);
  };

  return (
    <div className="bg-[#FEF5EE] min-h-screen text-[#5E0A0A] font-lilex py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-12">
        <div className="text-center space-y-3">
          <span className="bg-[#FFF9C7] text-[#5E0A0A] text-xs font-bold px-3 py-1 rounded-full border border-[#5E0A0A]">
            CONCIERGE & CARE
          </span>
          <h1 className="font-heading-1 text-4xl sm:text-5xl font-bold text-[#5E0A0A]">
            {initialSection === "track"
              ? "Track an Order"
              : initialSection === "returns"
              ? "Returns & Damage Claims"
              : initialSection === "contact"
              ? "Contact Us"
              : initialSection === "shipping-rates"
              ? "Shipping Rates"
              : initialSection === "delivery-times"
              ? "Delivery Times"
              : initialSection === "free-shipping"
              ? "Free Shipping Rules"
              : initialSection === "privacy"
              ? "Privacy Policy"
              : initialSection === "terms"
              ? "Terms of Service"
              : "Help Center"}
          </h1>
          <p className="text-base text-[#5E0A0A]/80 max-w-xl mx-auto">
            A note from you is always welcome. Find tracking, returns, shipping details, policies, or write our Manila team directly.
          </p>
          {/* Quick Section Jump Links */}
          <div className="flex flex-wrap justify-center gap-2 pt-3">
            {[
              { label: "Track an order", path: "/track", id: "track" },
              { label: "Returns & damage", path: "/help/returns", id: "returns" },
              { label: "Shipping rates", path: "/help/shipping-rates", id: "shipping-rates" },
              { label: "Delivery times", path: "/help/delivery-times", id: "delivery-times" },
              { label: "Free shipping rules", path: "/help/free-shipping", id: "free-shipping" },
              { label: "Contact us", path: "/help/contact", id: "contact" },
              { label: "Privacy policy", path: "/privacy", id: "privacy" },
              { label: "Terms", path: "/terms", id: "terms" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate?.(item.path)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border-2 border-[#5E0A0A] cursor-pointer transition-colors ${
                  initialSection === item.id
                    ? "bg-[#5E0A0A] text-[#FEF5EE]"
                    : "bg-[#FFF9C7] text-[#5E0A0A] hover:bg-[#C0E6FF]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* 1. PUBLIC ORDER TRACKING BOX */}
        <div id="track" className="scroll-mt-24 bg-[#FFF9C7] border-3 border-[#5E0A0A] rounded-3xl p-6 sm:p-8 shadow-[8px_8px_0_#5E0A0A] space-y-6">
          <div className="flex items-center gap-3 border-b-2 border-[#5E0A0A] pb-3">
            <Truck className="w-6 h-6 text-[#375AA4]" />
            <h2 className="font-yuji text-2xl font-bold text-[#5E0A0A]">
              Live Public Order Tracking
            </h2>
          </div>

          <form onSubmit={handleTrackOrder} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-5">
              <label className="text-xs font-bold uppercase block mb-1">Order Number</label>
              <input
                type="text"
                required
                placeholder="e.g. ORD-2026-8942"
                value={trackOrderNum}
                onChange={(e) => setTrackOrderNum(e.target.value)}
                className="w-full bg-[#FEF5EE] border-2 border-[#5E0A0A] rounded-xl p-2.5 text-sm font-bold uppercase"
              />
            </div>
            <div className="sm:col-span-5">
              <label className="text-xs font-bold uppercase block mb-1">Customer Email</label>
              <input
                type="email"
                required
                placeholder="e.g. bea.cruz@gmail.com"
                value={trackEmail}
                onChange={(e) => setTrackEmail(e.target.value)}
                className="w-full bg-[#FEF5EE] border-2 border-[#5E0A0A] rounded-xl p-2.5 text-sm font-bold"
              />
            </div>
            <div className="sm:col-span-2 flex items-end">
              <button type="submit" className="w-full btn-stamp btn-stamp-royal text-sm py-2.5">
                Track
              </button>
            </div>
          </form>

          {/* Tracking result */}
          {trackedOrder !== undefined && (
            <div className="mt-4 pt-4 border-t-2 border-[#5E0A0A]">
              {trackedOrder ? (
                <div className="bg-[#FEF5EE] border-2 border-[#5E0A0A] rounded-2xl p-5 space-y-3">
                  <div className="flex justify-between items-center">
                    <div>
                      <span className="font-mono font-bold text-lg">{trackedOrder.order_number}</span>
                      <span className="text-xs text-[#5E0A0A]/70 block">
                        Receipt: {trackedOrder.receipt_number}
                      </span>
                    </div>
                    <span className="bg-[#375AA4] text-[#FFF9C7] text-xs font-bold px-3 py-1 rounded-full border border-[#5E0A0A]">
                      {trackedOrder.status}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-[#5E0A0A]/20">
                    <div>
                      <strong>Destination:</strong> {trackedOrder.shipping_address.city}, {trackedOrder.shipping_address.province}
                    </div>
                    <div>
                      <strong>Courier & Tracking:</strong> {trackedOrder.courier_name} • {trackedOrder.tracking_number || "Awaiting dispatch barcode"}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-xs text-[#5E0A0A] bg-[#FEF5EE] p-4 rounded-xl border border-[#5E0A0A]">
                  No order found matching "{trackOrderNum}" and "{trackEmail}". Please verify your order confirmation email.
                </div>
              )}
            </div>
          )}
        </div>

        {/* 2. SEARCHABLE FAQ ACCORDIONS */}
        <div className="bg-[#FEF5EE] border-3 border-[#5E0A0A] rounded-3xl p-6 sm:p-8 shadow-[6px_6px_0_#5E0A0A] space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-2 border-[#5E0A0A] pb-4">
            <h2 className="font-yuji text-2xl font-bold text-[#5E0A0A]">
              Frequently Answered Inquiries
            </h2>
            {/* Category tabs */}
            <div className="flex gap-2 overflow-x-auto text-xs font-bold">
              {(["all", "shipping", "returns", "payments", "orders"] as const).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setFaqCategory(cat)}
                  className={`px-3 py-1.5 rounded-xl border-2 border-[#5E0A0A] capitalize ${
                    faqCategory === cat
                      ? "bg-[#375AA4] text-[#FFF9C7]"
                      : "bg-[#FFF9C7] text-[#5E0A0A] hover:bg-[#C0E6FF]"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {filteredFaqs.map((faq, idx) => (
              <div
                key={idx}
                className="bg-[#FFF9C7]/60 border-2 border-[#5E0A0A] rounded-2xl overflow-hidden transition-all"
              >
                <button
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="w-full p-4 text-left font-bold text-sm flex items-center justify-between gap-3"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 transform transition-transform ${
                      openFaq === idx ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {openFaq === idx && (
                  <div className="px-4 pb-4 pt-1 text-xs text-[#5E0A0A]/90 leading-relaxed border-t border-[#5E0A0A]/20">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* 3. CONTACT FORM / CREATE TICKET */}
        <div id="contact" className="scroll-mt-24 bg-[#C0E6FF] border-3 border-[#5E0A0A] rounded-3xl p-6 sm:p-8 shadow-[6px_6px_0_#5E0A0A] space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#5E0A0A] pb-3">
            <div className="flex items-center gap-3">
              <Mail className="w-6 h-6 text-[#375AA4]" />
              <h2 className="font-yuji text-2xl font-bold text-[#5E0A0A]">
                Send an Atelier Inquiry
              </h2>
            </div>
            <a
              href="mailto:hello@poiseonpaper.ph"
              className="ink-underline text-xs font-bold text-[#5E0A0A]"
            >
              hello@poiseonpaper.ph
            </a>
          </div>
          {ticketSubmitted && (
            <div className="bg-[#EAF3EC] border-2 border-[#307E51] text-[#307E51] rounded-2xl p-3.5 text-xs font-bold">
              Your note reached our Service Desk. Our team will reply to your email shortly.
            </div>
          )}

          <form onSubmit={handleSendTicket} className="space-y-4 max-w-2xl">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold uppercase block mb-1">Your Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Bea Alonzo-Cruz"
                  value={ticketName}
                  onChange={(e) => setTicketName(e.target.value)}
                  className="w-full bg-[#FEF5EE] border-2 border-[#5E0A0A] rounded-xl p-3 text-sm font-bold"
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase block mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="e.g. bea.cruz@gmail.com"
                  value={ticketEmail}
                  onChange={(e) => setTicketEmail(e.target.value)}
                  className="w-full bg-[#FEF5EE] border-2 border-[#5E0A0A] rounded-xl p-3 text-sm font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold uppercase block mb-1">Inquiry Topic</label>
                <select
                  value={ticketCategory}
                  onChange={(e) => setTicketCategory(e.target.value)}
                  className="w-full bg-[#FEF5EE] border-2 border-[#5E0A0A] rounded-xl p-3 text-sm font-bold"
                >
                  <option value="Orders & Delivery">Orders & Delivery</option>
                  <option value="Returns & Exchanges">Returns & Exchanges (7 Days)</option>
                  <option value="Payments & GCash">Payments & GCash Verification</option>
                  <option value="Product Inquiry">Product & Paper Inquiries</option>
                  <option value="Rewards Points">Petal Points Rewards</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold uppercase block mb-1">Subject</label>
                <input
                  type="text"
                  required
                  placeholder="Summary of request"
                  value={ticketSubject}
                  onChange={(e) => setTicketSubject(e.target.value)}
                  className="w-full bg-[#FEF5EE] border-2 border-[#5E0A0A] rounded-xl p-3 text-sm font-bold"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold uppercase block mb-1">Message</label>
              <textarea
                rows={3}
                required
                placeholder="How may our stationery team assist you?"
                value={ticketMessage}
                onChange={(e) => setTicketMessage(e.target.value)}
                className="w-full bg-[#FEF5EE] border-2 border-[#5E0A0A] rounded-xl p-3 text-sm"
              />
            </div>

            <button type="submit" className="btn-stamp btn-stamp-oxblood text-sm py-3 px-8 cursor-pointer">
              Send Message
            </button>
          </form>
        </div>

        {/* 4. RETURNS & DAMAGE CLAIMS */}
        <div id="returns" className="scroll-mt-24 bg-[#FEF5EE] border-3 border-[#5E0A0A] rounded-3xl p-6 sm:p-8 shadow-[6px_6px_0_#5E0A0A] space-y-4">
          <div className="flex items-center gap-3 border-b-2 border-[#5E0A0A] pb-3">
            <RotateCcw className="w-6 h-6 text-[#375AA4]" />
            <h2 className="font-yuji text-2xl font-bold text-[#5E0A0A]">Returns &amp; Damage Claims</h2>
          </div>
          <p className="text-sm text-[#5E0A0A]/85 leading-relaxed">
            Report transit damage, defective binding, or wrong items within <strong>7 days of delivery</strong>. Attach clear photos of the parcel and item so our Manila team can approve a replacement, refund, or store credit.
          </p>
          <button
            type="button"
            onClick={() => onNavigate?.(currentUser ? "/account" : "/login")}
            className="btn-stamp btn-stamp-royal text-sm py-2.5 px-6 cursor-pointer"
          >
            <span>{currentUser ? "Open My Orders to File Claim" : "Sign In to File a Claim"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* 5. SHIPPING RATES */}
        <div id="shipping-rates" className="scroll-mt-24 bg-[#FFF9C7] border-3 border-[#5E0A0A] rounded-3xl p-6 sm:p-8 shadow-[6px_6px_0_#5E0A0A] space-y-4">
          <div className="flex items-center gap-3 border-b-2 border-[#5E0A0A] pb-3">
            <Truck className="w-6 h-6 text-[#375AA4]" />
            <h2 className="font-yuji text-2xl font-bold text-[#5E0A0A]">Shipping Rates</h2>
          </div>
          <p className="text-sm text-[#5E0A0A]/85">
            Standard nationwide courier shipping via <strong>J&amp;T Express Philippines</strong> is <strong>₱{defaultShippingFee}</strong> per order (matches Checkout). Regional overrides configured in Admin appear below:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
            {PH_REGIONS.map((reg) => (
              <div key={reg} className="flex items-center justify-between bg-[#FEF5EE] border border-[#5E0A0A]/40 rounded-xl px-3 py-2">
                <span className="truncate pr-2">{reg}</span>
                <strong className="font-mono shrink-0">₱{savedShippingRates[reg] ?? defaultShippingFee}</strong>
              </div>
            ))}
          </div>
        </div>

        {/* 6. DELIVERY TIMES */}
        <div id="delivery-times" className="scroll-mt-24 bg-[#FEF5EE] border-3 border-[#5E0A0A] rounded-3xl p-6 sm:p-8 shadow-[6px_6px_0_#5E0A0A] space-y-4">
          <div className="flex items-center gap-3 border-b-2 border-[#5E0A0A] pb-3">
            <ShieldCheck className="w-6 h-6 text-[#375AA4]" />
            <h2 className="font-yuji text-2xl font-bold text-[#5E0A0A]">Delivery Times</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            {[
              { area: "Metro Manila (NCR)", eta: "1–3 business days" },
              { area: "Luzon (CAR, I–V, MIMAROPA)", eta: "3–5 business days" },
              { area: "Visayas (VI–VIII)", eta: "5–7 business days" },
              { area: "Mindanao (IX–XIII, BARMM)", eta: "6–9 business days" },
            ].map((row) => (
              <div key={row.area} className="bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-2xl p-4">
                <div className="font-bold text-sm text-[#5E0A0A]">{row.area}</div>
                <div className="text-[#375AA4] font-bold mt-1">{row.eta}</div>
              </div>
            ))}
          </div>
          <p className="text-xs text-[#5E0A0A]/75">
            Orders are packed Mon–Sat, 9am–6pm PHT after payment verification (for QR/GCash transfers) or order confirmation (COD).
          </p>
        </div>

        {/* 7. FREE SHIPPING RULES */}
        <div id="free-shipping" className="scroll-mt-24 bg-[#C0E6FF] border-3 border-[#5E0A0A] rounded-3xl p-6 sm:p-8 shadow-[6px_6px_0_#5E0A0A] space-y-3">
          <h2 className="font-yuji text-2xl font-bold text-[#5E0A0A] border-b-2 border-[#5E0A0A] pb-2">
            Free Shipping Rules
          </h2>
          <p className="text-sm text-[#5E0A0A]/90 leading-relaxed">
            <strong>Standard shipping is ₱120 on every order.</strong> There is no automatic free-shipping threshold. Shipping is waived (₱0) <strong>only</strong> when you apply an active, eligible Free Shipping voucher at checkout and meet that voucher’s minimum spend.
          </p>
        </div>

        {/* 8. PRIVACY POLICY */}
        <div id="privacy" className="scroll-mt-24 bg-[#FEF5EE] border-3 border-[#5E0A0A] rounded-3xl p-6 sm:p-8 shadow-[6px_6px_0_#5E0A0A] space-y-3">
          <div className="flex items-center gap-3 border-b-2 border-[#5E0A0A] pb-2">
            <FileText className="w-5 h-5 text-[#375AA4]" />
            <h2 className="font-yuji text-2xl font-bold text-[#5E0A0A]">Privacy Policy</h2>
          </div>
          <p className="text-sm text-[#5E0A0A]/85 leading-relaxed">
            Poise on Paper collects only the contact, delivery, and order information needed to fulfill your purchase, verify manual bank/GCash transfers, manage Petal Points rewards, and answer support requests. Payment proof screenshots are stored privately and visible only to authorized Admin staff for verification.
          </p>
          <p className="text-xs text-[#5E0A0A]/70">
            For data requests, email <strong>hello@poiseonpaper.ph</strong>.
          </p>
        </div>

        {/* 9. TERMS OF SERVICE */}
        <div id="terms" className="scroll-mt-24 bg-[#FEF5EE] border-3 border-[#5E0A0A] rounded-3xl p-6 sm:p-8 shadow-[6px_6px_0_#5E0A0A] space-y-3">
          <div className="flex items-center gap-3 border-b-2 border-[#5E0A0A] pb-2">
            <Scale className="w-5 h-5 text-[#375AA4]" />
            <h2 className="font-yuji text-2xl font-bold text-[#5E0A0A]">Terms of Service</h2>
          </div>
          <p className="text-sm text-[#5E0A0A]/85 leading-relaxed">
            All prices are listed in Philippine Pesos (PHP). Standard shipping is ₱120 unless waived by a valid Free Shipping voucher. Bank QR (MariBank, LANDBANK) and GCash transfers must match the exact order total and remain <em>Pending verification</em> until confirmed by authorized Admin staff. Return and damage claims are accepted within 7 days of delivery with photo proof.
          </p>
        </div>
      </div>
    </div>
  );
};
