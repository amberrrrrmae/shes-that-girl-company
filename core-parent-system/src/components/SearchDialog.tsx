import React, { useMemo, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ArrowUpRight } from 'lucide-react';
import { EDIT_OBJECTS, HOUSES, type EditObject } from '../data/siteData';
import { AlternateWordmarkLogo } from './BrandLogos';

interface SearchDialogProps {
  open: boolean;
  onClose: () => void;
  onSelectObject: (obj: EditObject) => void;
}

const COMPANY_LINKS = [
  { label: 'All about us', path: '/about' },
  { label: 'History', path: '/about#history' },
  { label: 'Business principles', path: '/about#principles' },
  { label: 'Latest news', path: '/news' },
  { label: 'Contact us', path: '/contact' },
  { label: 'Tell us', path: '/contact#tell-us' },
  { label: 'Feedback', path: '/contact#feedback' },
  { label: 'Help', path: '/help' },
  { label: 'Compliance concerns', path: '/compliance' },
  { label: 'Privacy notice', path: '/privacy' },
  { label: 'Cookies', path: '/privacy#cookies' },
  { label: 'Terms & conditions', path: '/terms' },
  { label: 'About this site', path: '/about-this-site' },
];

export const SearchDialog: React.FC<SearchDialogProps> = ({ open, onClose, onSelectObject }) => {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const { houseMatches, pieceMatches, companyMatches, totalResults } = useMemo(() => {
    const q = query.trim().toLowerCase();

    const houses = HOUSES.filter(
      (h) =>
        !q ||
        h.name.toLowerCase().includes(q) ||
        h.category.toLowerCase().includes(q) ||
        h.tagline.toLowerCase().includes(q)
    );

    const pieces = EDIT_OBJECTS.filter(
      (o) =>
        !q ||
        o.title.toLowerCase().includes(q) ||
        o.kind.toLowerCase().includes(q) ||
        o.house.toLowerCase().includes(q) ||
        o.shortDesc.toLowerCase().includes(q)
    );

    const company = COMPANY_LINKS.filter((c) => !q || c.label.toLowerCase().includes(q));

    return {
      houseMatches: houses,
      pieceMatches: pieces,
      companyMatches: company,
      totalResults: houses.length + pieces.length + company.length,
    };
  }, [query]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-label="Search She's That Girl Co."
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          className="fixed inset-0 z-50 flex flex-col bg-[#FFF6F1]"
        >
          {/* 1. TOP HEADER BAR */}
          <div className="border-b border-[#AF1718]/15">
            <div className="mx-auto flex max-w-[1200px] items-center justify-between px-5 py-4 lg:px-10">
              <div className="flex items-center gap-3">
                <AlternateWordmarkLogo className="h-9 w-auto" color="#AF1718" accentColor="#AF1718" />
                <span className="hidden font-body text-[9px] uppercase tracking-[0.4em] text-[#AF1718] sm:block">
                  Search the house
                </span>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close search"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#AF1718]/25 text-[#AF1718] transition-colors hover:bg-[#AF1718] hover:text-[#FFF6F1] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* 2. SCROLLABLE SEARCH BODY */}
          <div className="mx-auto w-full max-w-[1200px] flex-1 overflow-y-auto px-5 pb-16 lg:px-10">
            {/* 2A. INPUT + META BAR */}
            <div className="pt-8">
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="A journal, a parfum, a house, a page…"
                className="w-full border-b border-[#AF1718]/30 bg-transparent pb-4 font-heading text-2xl text-[#2A1216] outline-none placeholder:text-[#2A1216]/30 focus:border-[#AF1718] sm:text-4xl"
              />
              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 font-body text-[9px] uppercase tracking-[0.3em] text-[#2A1216]/45">
                <span>{totalResults} results</span>
                <span className="hidden h-3 w-px bg-[#AF1718]/25 sm:block" />
                <span>Try “journal”, “silk”, “parfum”</span>
                <span className="hidden h-3 w-px bg-[#AF1718]/25 sm:block" />
                <span>Esc to close</span>
              </div>
            </div>

            {/* 2B. GROUPED RESULTS */}
            <div className="mt-10 space-y-10">
              {totalResults === 0 ? (
                <div className="border border-dashed border-[#AF1718]/25 px-6 py-14 text-center">
                  <svg
                    viewBox="0 0 240 40"
                    fill="none"
                    className="mx-auto h-8 w-40 text-[#AF1718]/50"
                    aria-hidden="true"
                  >
                    <g stroke="currentColor" strokeWidth="1" strokeLinecap="round">
                      <path d="M6 20c12 0 18-11 32-11 11 0 17 5 17 11s-6 11-17 11c-14 0-20-11-32-11" />
                      <path d="M55 20h49" />
                      <path d="M136 20h49" />
                      <path d="M120 12l8 8-8 8-8-8 8-8" />
                      <g transform="translate(240 0) scale(-1 1)">
                        <path d="M6 20c12 0 18-11 32-11 11 0 17 5 17 11s-6 11-17 11c-14 0-20-11-32-11" />
                      </g>
                    </g>
                  </svg>
                  <p className="mt-5 font-heading text-2xl text-[#2A1216]">
                    Nothing under “{query.trim()}” yet.
                  </p>
                  <p className="mt-2 font-body text-sm text-[#2A1216]/55">
                    Ask us directly and we will point you to the right room.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      navigate('/contact');
                      onClose();
                    }}
                    className="mt-6 inline-flex items-center gap-2 border-b border-[#AF1718] pb-1 font-body text-[10px] uppercase tracking-[0.3em] text-[#AF1718] cursor-pointer"
                  >
                    Write to the house
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <>
                  {houseMatches.length > 0 && (
                    <section>
                      <p className="font-body text-[9px] uppercase tracking-[0.4em] text-[#AF1718]">
                        The houses
                      </p>
                      <div className="mt-4 divide-y divide-[#AF1718]/15 border-y border-[#AF1718]/15">
                        {houseMatches.map((h) => (
                          <button
                            key={h.id}
                            type="button"
                            onClick={() => {
                              navigate(h.slug);
                              onClose();
                            }}
                            className="group flex w-full items-center justify-between gap-4 py-4 text-left cursor-pointer"
                          >
                            <span className="flex items-baseline gap-4">
                              <span className="font-body text-[10px] uppercase tracking-[0.3em] text-[#AF1718]/60">
                                {h.roman}
                              </span>
                              <span>
                                <span className="block font-heading text-xl text-[#2A1216] transition-colors group-hover:text-[#AF1718]">
                                  {h.name}
                                </span>
                                <span className="mt-0.5 block font-heading text-sm italic text-[#2A1216]/55">
                                  {h.tagline}
                                </span>
                              </span>
                            </span>
                            <ArrowUpRight className="h-4 w-4 shrink-0 text-[#AF1718] transition-transform duration-500 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                          </button>
                        ))}
                      </div>
                    </section>
                  )}

                  {pieceMatches.length > 0 && (
                    <section>
                      <p className="font-body text-[9px] uppercase tracking-[0.4em] text-[#AF1718]">
                        The pieces
                      </p>
                      <div className="mt-4 grid gap-x-10 sm:grid-cols-2">
                        {pieceMatches.map((o) => (
                          <button
                            key={o.id}
                            type="button"
                            onClick={() => {
                              onSelectObject(o);
                              onClose();
                            }}
                            className="group flex w-full items-center justify-between gap-4 border-b border-[#AF1718]/12 py-3 text-left cursor-pointer"
                          >
                            <span>
                              <span className="block font-heading text-base text-[#2A1216] transition-colors group-hover:text-[#AF1718]">
                                {o.title}
                              </span>
                              <span className="mt-0.5 block font-body text-[9px] uppercase tracking-[0.28em] text-[#2A1216]/45">
                                {o.house} · {o.kind}
                              </span>
                            </span>
                          </button>
                        ))}
                      </div>
                    </section>
                  )}

                  {companyMatches.length > 0 && (
                    <section>
                      <p className="font-body text-[9px] uppercase tracking-[0.4em] text-[#AF1718]">
                        The company
                      </p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        {companyMatches.map((c) => (
                          <button
                            key={c.path + c.label}
                            type="button"
                            onClick={() => {
                              navigate(c.path);
                              onClose();
                            }}
                            className="rounded-full border border-[#AF1718]/25 px-4 py-2 font-body text-[9px] uppercase tracking-[0.26em] text-[#2A1216]/70 transition-colors hover:border-[#AF1718] hover:bg-[#AF1718] hover:text-[#FFF6F1] cursor-pointer"
                          >
                            {c.label}
                          </button>
                        ))}
                      </div>
                    </section>
                  )}
                </>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
