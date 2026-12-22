import React from "react";
import { WordmarkLogo, SubmarkLogo } from "../brand/BrandLogo";
import {
  Music2,
  Mail,
  MapPin,
} from "lucide-react";

const InstagramIcon: React.FC<{ className?: string }> = ({ className = "h-5 w-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
);

const FacebookIcon: React.FC<{ className?: string }> = ({ className = "h-5 w-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
  </svg>
);

interface SiteFooterProps {
  onNavigate?: (view: string) => void;
}

const FOOTER_COLUMNS = [
  {
    title: "Shop",
    links: [
      { label: "All journals", view: "/shop" },
      { label: "Journals by style", view: "/shop/styles" },
      { label: "Points-exclusive", view: "/shop/points-exclusive" },
      { label: "On sale", view: "/shop/sale" },
    ],
  },
  {
    title: "Customer service",
    links: [
      { label: "Help center", view: "/help" },
      { label: "Track an order", view: "/track" },
      { label: "Returns & damage claims", view: "/help/returns" },
      { label: "Contact us", view: "/help/contact" },
    ],
  },
  {
    title: "Shipping",
    links: [
      { label: "Shipping rates", view: "/help/shipping-rates" },
      { label: "Delivery times", view: "/help/delivery-times" },
      { label: "Free shipping rules", view: "/help/free-shipping" },
      { label: "Privacy policy", view: "/privacy" },
    ],
  },
];

export const SiteFooter: React.FC<SiteFooterProps> = ({ onNavigate }) => {
  const handleNav = (view: string) => {
    if (onNavigate) onNavigate(view);
  };

  return (
    <footer className="bg-oxblood text-cream">
      <div className="mx-auto max-w-[1400px] px-4 py-14 sm:px-6 lg:px-10">
        <div className="grid gap-10 lg:grid-cols-[1.3fr_2fr]">
          {/* Brand Col */}
          <div>
            <div className="flex items-center gap-3">
              <img
                src="/brand/alt-logo-card.png"
                alt="Poise on Paper"
                className="h-12 w-auto object-contain drop-shadow"
              />
              <span className="h-8 w-[1.5px] bg-cream/20 inline-block" />
              <SubmarkLogo tone="light" size="lg" />
            </div>
            <p className="mt-4 max-w-[34ch] font-body text-base text-cream/80">
              Journals, planners and paper goods made in the Philippines for
              people who like to write things down. A She's That Girl Co. house
              of brands.
            </p>
            <div className="mt-6 flex items-center gap-3">
              {[
                { icon: InstagramIcon, label: "Instagram", href: "https://instagram.com" },
                { icon: FacebookIcon, label: "Facebook", href: "https://facebook.com" },
                { icon: Music2, label: "TikTok", href: "https://tiktok.com" },
                { icon: Mail, label: "Email", href: "mailto:hello@poiseonpaper.ph" },
              ].map(({ icon: Icon, label, href }) => (
                <a
                  key={label}
                  href={href}
                  target={label === "Email" ? undefined : "_blank"}
                  rel="noreferrer"
                  aria-label={label}
                  className="grid h-11 w-11 place-items-center rounded-full border-2 border-cream/30 text-cream transition-colors hover:border-butter hover:text-butter"
                >
                  <Icon className="h-5 w-5" strokeWidth={2} />
                </a>
              ))}
            </div>
            <p className="mt-6 flex items-start gap-2 font-body text-sm text-cream/65">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
              Manila, Philippines · Mon–Sat, 9am–6pm PHT
            </p>
          </div>

          {/* Links 3 Columns */}
          <div className="grid gap-8 sm:grid-cols-3">
            {FOOTER_COLUMNS.map((col) => (
              <div key={col.title}>
                <h3 className="font-heading text-xl text-butter">{col.title}</h3>
                <ul className="mt-3 space-y-2">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      <button
                        type="button"
                        onClick={() => handleNav(link.view)}
                        className="ink-underline font-body text-base text-cream/80 transition-colors hover:text-butter text-left cursor-pointer"
                      >
                        {link.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 flex flex-col gap-4 border-t-2 border-cream/20 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-body text-sm text-cream/65">
            © {new Date().getFullYear()} Poise on Paper · She’s That Girl Co.
            All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-4 font-body text-sm text-cream/65">
            <button
              type="button"
              onClick={() => handleNav("/privacy")}
              className="ink-underline hover:text-butter cursor-pointer"
            >
              Privacy
            </button>
            <button
              type="button"
              onClick={() => handleNav("/terms")}
              className="ink-underline hover:text-butter cursor-pointer"
            >
              Terms
            </button>

            <span className="flex items-center gap-2">
              <SubmarkLogo tone="light" className="h-7 w-7 text-sm" /> Made for
              writers
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};
