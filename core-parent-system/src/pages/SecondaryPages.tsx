import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Send, CheckCircle2 } from 'lucide-react';
import { NEWS_ARTICLES } from '../data/siteData';
import { recordPublicInquiry } from '../data/adminStore';
import { MonogramGLogo, OrnateCornerFrame } from '../components/BrandLogos';
import { InquiryBand } from '../components/InquiryBand';

export const NewsPage: React.FC = () => (
  <div>
    <section className="relative bg-[#FFDCE8] text-[#2A1216] grain-overlay py-10 sm:py-14 border-b border-[#AF1718]/15">
      <OrnateCornerFrame />
      <div className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 space-y-2">
        <span className="font-subheading text-[11px] tracking-[0.22em] text-[#AF1718]">
          Latest news
        </span>
        <h1 className="font-heading text-4xl sm:text-5xl font-bold">
          Notes from inside the house.
        </h1>
        <p className="text-base text-[#2A1216]/80">
          Proofs, small batches, pattern tests, and opening dates from Bacolod City.
        </p>
      </div>
    </section>

    <section className="bg-[#FFF6F2] py-10 sm:py-12">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 space-y-5">
        {NEWS_ARTICLES.map((art) => (
          <article
            key={art.id}
            className="rounded-3xl border border-[#AF1718]/20 bg-[#FFFBF8] p-6 sm:p-8 shadow-xs space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <span className="font-subheading text-[11px] tracking-[0.2em] text-[#AF1718]">
                {art.house} · {art.date}
              </span>
              <MonogramGLogo className="w-5 h-5" />
            </div>
            <h2 className="font-heading text-2xl sm:text-3xl font-semibold text-[#2A1216]">
              {art.title}
            </h2>
            <p className="text-sm sm:text-base text-[#2A1216]/80 leading-relaxed">{art.excerpt}</p>
            <p className="text-sm text-[#2A1216]/75 leading-relaxed pt-1">{art.fullText}</p>
          </article>
        ))}
      </div>
    </section>
    <InquiryBand />
  </div>
);

export const ContactPage: React.FC = () => {
  const [params] = useSearchParams();
  const initialHouse = params.get('house') || 'General / All Houses';
  const initialPiece = params.get('piece') || '';
  const [sent, setSent] = useState(false);
  const [sentRef, setSentRef] = useState<{ id: string; forwarded: boolean } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sendError, setSendError] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [house, setHouse] = useState(initialHouse);
  const [note, setNote] = useState(
    initialPiece ? `I would like to inquire about ${initialPiece}.` : ''
  );

  return (
    <div>
      <section className="relative bg-[#FFDCE8] text-[#2A1216] grain-overlay py-10 sm:py-14 border-b border-[#AF1718]/15">
        <OrnateCornerFrame />
        <div className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 space-y-2">
          <span className="font-subheading text-[11px] tracking-[0.22em] text-[#AF1718]">
            Direct inquiry
          </span>
          <h1 className="font-heading text-4xl sm:text-5xl font-bold">Talk to the house.</h1>
          <p className="text-base text-[#2A1216]/80">
            No account, no cart. Write to us about a piece, a fitting, or first access in Bacolod City.
          </p>
        </div>
      </section>

      <section className="bg-[#FFF6F2] py-10 sm:py-12">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-7 rounded-3xl border border-[#AF1718]/20 bg-[#FFFBF8] p-6 sm:p-8 shadow-xs">
            {sent ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                className="py-10 text-center space-y-3"
              >
                <CheckCircle2 className="w-10 h-10 text-[#AF1718] mx-auto" />
                <h2 className="font-heading text-2xl font-semibold">Note received.</h2>
                {sentRef && (
                  <p className="font-mono text-xs text-[#AF1718]">
                    Reference: {sentRef.id}
                    {sentRef.forwarded ? ` · Routed directly to ${house}` : ' · Routed to House HQ'}
                  </p>
                )}
                <p className="text-sm text-[#2A1216]/80 max-w-md mx-auto">
                  A person from She's That Girl Co. will reply within one working day (Monday to Saturday, 9am – 6pm PHT).
                </p>
              </motion.div>
            ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setSubmitting(true);
                  setSendError('');
                  try {
                    const res = await fetch('/api/public/inquiry', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ name, email, house, piece: initialPiece || undefined, note }),
                    });
                    const data = await res.json().catch(() => ({}));
                    if (!res.ok || !data.ok) {
                      throw new Error(data.error || 'Could not send inquiry. Please try again.');
                    }
                    recordPublicInquiry({ name, email, house, note });
                    setSentRef({ id: data.id, forwarded: Boolean(data.forwardedToOrg) });
                    setSent(true);
                  } catch (err) {
                    setSendError(err instanceof Error ? err.message : 'Unable to send inquiry');
                  } finally {
                    setSubmitting(false);
                  }
                }}
                className="space-y-4"
              >
                {sendError && (
                  <div className="rounded-xl border border-[#AF1718]/30 bg-[#FFDCE8] px-3.5 py-2 text-xs font-medium text-[#AF1718]">
                    {sendError}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-subheading tracking-widest text-[#2A1216]/70 mb-1">
                      Your name
                    </label>
                    <input
                      required
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Clara"
                      className="w-full rounded-xl border border-[#AF1718]/25 bg-white px-3.5 py-2.5 text-sm focus:border-[#AF1718] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-subheading tracking-widest text-[#2A1216]/70 mb-1">
                      Email address
                    </label>
                    <input
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-xl border border-[#AF1718]/25 bg-white px-3.5 py-2.5 text-sm focus:border-[#AF1718] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-subheading tracking-widest text-[#2A1216]/70 mb-1">
                    House
                  </label>
                  <select
                    value={house}
                    onChange={(e) => setHouse(e.target.value)}
                    className="w-full rounded-xl border border-[#AF1718]/25 bg-white px-3.5 py-2.5 text-sm focus:border-[#AF1718] focus:outline-none"
                  >
                    <option>General / All Houses</option>
                    <option>Poise on Paper</option>
                    <option>Allure</option>
                    <option>Fitte</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-subheading tracking-widest text-[#2A1216]/70 mb-1">
                    Your note
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Tell us what you are looking for…"
                    className="w-full rounded-xl border border-[#AF1718]/25 bg-white px-3.5 py-2.5 text-sm focus:border-[#AF1718] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-full bg-[#AF1718] px-6 py-2.5 text-xs font-subheading tracking-widest text-[#FFF1EC] hover:bg-[#8E1213] transition cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send note to the house</span>
                </button>
              </form>
            )}
          </div>

          <div className="md:col-span-5 space-y-4">
            <div id="tell-us" className="rounded-3xl bg-[#B6DFF8] text-[#0F2735] p-6 space-y-2">
              <span className="font-subheading text-[10px] tracking-[0.2em] text-[#AF1718]">
                Tell us
              </span>
              <h2 className="font-heading text-xl font-semibold">Direct correspondence</h2>
              <p className="text-sm opacity-85">
                Email: <a href="mailto:she'sthatgirlco.@gmail.com" className="underline">she'sthatgirlco.@gmail.com</a>
                <br />
                Phone: +63 917 000 0000
              </p>
            </div>
            <div id="feedback" className="rounded-3xl bg-[#2A1216] text-[#FFF6F2] p-6 space-y-2">
              <span className="font-subheading text-[10px] tracking-[0.2em] text-[#FFDCE8]">
                Feedback
              </span>
              <h2 className="font-heading text-xl font-semibold">Studio hours</h2>
              <p className="text-sm text-[#FFF1EC]/80">
                Bacolod City, Negros Occidental
                <br />
                Monday to Saturday, 9am – 6pm (PHT)
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

interface SimpleInfoPageProps {
  eyebrow: string;
  title: string;
  lead: string;
  sections: { heading: string; body: string; id?: string }[];
}

export const SimpleInfoPage: React.FC<SimpleInfoPageProps> = ({
  eyebrow,
  title,
  lead,
  sections,
}) => (
  <div>
    <section className="relative bg-[#FFDCE8] text-[#2A1216] grain-overlay py-10 sm:py-14 border-b border-[#AF1718]/15">
      <OrnateCornerFrame />
      <div className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-2">
        <span className="font-subheading text-[11px] tracking-[0.22em] text-[#AF1718]">
          {eyebrow}
        </span>
        <h1 className="font-heading text-4xl sm:text-5xl font-bold">{title}</h1>
        <p className="text-base text-[#2A1216]/85">{lead}</p>
      </div>
    </section>

    <section className="bg-[#FFF6F2] py-10 sm:py-12">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-4">
        {sections.map((s, i) => (
          <div
            key={i}
            id={s.id}
            className="rounded-2xl border border-[#AF1718]/15 bg-[#FFFBF8] p-6 space-y-1.5"
          >
            <h2 className="font-heading text-2xl font-semibold text-[#2A1216]">{s.heading}</h2>
            <p className="text-sm sm:text-base text-[#2A1216]/80 leading-relaxed">{s.body}</p>
          </div>
        ))}
      </div>
    </section>
    <InquiryBand />
  </div>
);
