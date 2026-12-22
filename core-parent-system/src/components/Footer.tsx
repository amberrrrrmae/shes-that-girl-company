import React from 'react';
import { Link } from 'react-router-dom';
import { AlternateWordmarkLogo, MonogramGLogo } from './BrandLogos';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-[#AF1718] text-[#FFF1EC] grain-light border-t border-[#8E1213]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-9">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start pb-7 border-b border-[#FFF1EC]/20">
          {/* Brand Column: Transparent Logos Blended on Crimson */}
          <div className="lg:col-span-5 space-y-3.5">
            <Link to="/" className="flex w-full items-center gap-4 group">
              <MonogramGLogo
                className="w-20 h-22 shrink-0 transition-transform group-hover:scale-105"
                color="#FFF1EC"
                accentColor="#FFDCE8"
              />
              <AlternateWordmarkLogo
                className="flex-1 max-w-[340px] h-auto"
                color="#FFF1EC"
                accentColor="#FFDCE8"
              />
            </Link>

            <div className="space-y-1.5">
              <p className="font-heading text-lg font-semibold text-white">
                Little luxuries, made properly.
              </p>
              <p className="text-xs sm:text-sm text-[#FFF1EC]/85 leading-relaxed max-w-md">
                A Bacolod-born company of three houses — journal, beauty and fashion essentials, made in small runs for women of every age.
              </p>
            </div>

            <div className="pt-1 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#FFF1EC]/90 border-t border-[#FFF1EC]/15">
              <a
                href="mailto:she'sthatgirlco.@gmail.com"
                className="hover:text-[#FFDCE8] underline underline-offset-4"
              >
                she'sthatgirlco.@gmail.com
              </a>
              <a href="tel:+639170000000" className="hover:text-[#FFDCE8]">
                +63 917 000 0000
              </a>
              <span className="text-[#FFDCE8]/85">Mon – Sat, 9am – 6pm (PHT)</span>
            </div>

            <div className="flex items-center gap-5 text-[11px] font-subheading tracking-[0.18em]">
              <a
                href="https://instagram.com/shesthatgirlco"
                target="_blank"
                rel="noreferrer"
                className="text-[#FFDCE8] hover:text-white underline underline-offset-4 transition"
              >
                Instagram
              </a>
              <a
                href="https://facebook.com/shesthatgirlco"
                target="_blank"
                rel="noreferrer"
                className="text-[#FFDCE8] hover:text-white underline underline-offset-4 transition"
              >
                Facebook
              </a>
              <a
                href="https://tiktok.com/@shesthatgirlco"
                target="_blank"
                rel="noreferrer"
                className="text-[#FFDCE8] hover:text-white underline underline-offset-4 transition"
              >
                TikTok
              </a>
            </div>
          </div>

          {/* Balanced 4 Navigation Columns */}
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-8 lg:pt-3 text-sm sm:text-base">
            <div>
              <h4 className="font-subheading text-xs sm:text-[13px] tracking-[0.2em] text-[#FFDCE8] pb-2.5 mb-3.5 border-b border-[#FFF1EC]/20">
                The Company
              </h4>
              <ul className="space-y-3 text-[#FFF1EC]/90">
                <li><Link to="/about" className="hover:text-white transition">All about us</Link></li>
                <li><Link to="/about#history" className="hover:text-white transition">History</Link></li>
                <li><Link to="/about#strategy" className="hover:text-white transition">Strategy</Link></li>
                <li><Link to="/about#principles" className="hover:text-white transition">Business principles</Link></li>
                <li><Link to="/news" className="hover:text-white transition">Latest news</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="font-subheading text-xs sm:text-[13px] tracking-[0.2em] text-[#FFDCE8] pb-2.5 mb-3.5 border-b border-[#FFF1EC]/20">
                Care &amp; Clarity
              </h4>
              <ul className="space-y-3 text-[#FFF1EC]/90">
                <li><Link to="/help" className="hover:text-white transition">Help</Link></li>
                <li><Link to="/contact" className="hover:text-white transition">Ask She's That Girl Co.</Link></li>
                <li><Link to="/contact#tell-us" className="hover:text-white transition">Tell us</Link></li>
                <li><Link to="/contact#feedback" className="hover:text-white transition">Feedback</Link></li>
                <li><Link to="/compliance" className="hover:text-white transition">Compliance concerns</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="font-subheading text-xs sm:text-[13px] tracking-[0.2em] text-[#FFDCE8] pb-2.5 mb-3.5 border-b border-[#FFF1EC]/20">
                The Fine Print
              </h4>
              <ul className="space-y-3 text-[#FFF1EC]/90">
                <li><Link to="/privacy" className="hover:text-white transition">Privacy notice</Link></li>
                <li><Link to="/privacy#cookies" className="hover:text-white transition">Cookies</Link></li>
                <li><Link to="/terms" className="hover:text-white transition">Terms &amp; conditions</Link></li>
                <li><Link to="/about-this-site" className="hover:text-white transition">About this site</Link></li>
                <li><Link to="/contact" className="hover:text-white transition">Contact us</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="font-subheading text-xs sm:text-[13px] tracking-[0.2em] text-[#FFDCE8] pb-2.5 mb-3.5 border-b border-[#FFF1EC]/20">
                The Houses
              </h4>
              <ul className="space-y-3 text-[#FFF1EC]/90">
                <li><Link to="/poise-on-paper" className="hover:text-white transition">Poise on Paper</Link></li>
                <li><Link to="/allure" className="hover:text-white transition">Allure</Link></li>
                <li><Link to="/fitte" className="hover:text-white transition">Fitte</Link></li>
              </ul>
            </div>
          </div>
        </div>

        <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#FFF1EC]/80">
          <span>© 2026 She's That Girl Co. · Bacolod City, Negros Occidental, Philippines</span>
          <div className="flex items-center gap-5">
            <Link to="/privacy" className="hover:text-white transition">Privacy</Link>
            <Link to="/terms" className="hover:text-white transition">Terms</Link>
            <Link to="/contact" className="hover:text-white transition">Contact</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
