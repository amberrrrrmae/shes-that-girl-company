import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Search, Menu, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlternateWordmarkLogo, MonogramGLogo } from './BrandLogos';

interface NavbarProps {
  onOpenSearch: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenSearch }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const navItems = [
    { label: 'The Company', to: '/about', num: '01' },
    { label: 'The Houses', to: '/#houses', num: '02' },
    { label: 'News', to: '/news', num: '03' },
    { label: 'Inquire', to: '/contact', num: '04' },
  ];

  return (
    <>
      {/* Sticky Editorial Header */}
      <header className="sticky top-0 z-40 border-b border-[#AF1718]/15 bg-[#FFF6F2]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 h-18">
          {/* Left: Monogram G + Alternate Wordmark Logo */}
          <Link
            to="/"
            aria-label="She's That Girl Co. — home"
            className="flex items-center gap-2.5 group"
          >
            <motion.div
              whileHover={{ rotate: 6, scale: 1.06 }}
              transition={{ type: 'spring', stiffness: 320, damping: 18 }}
              className="flex items-center justify-center rounded-xl bg-[#FFDCE8]/85 p-1 border border-[#AF1718]/25 shadow-xs"
            >
              <MonogramGLogo className="w-8 h-9" />
            </motion.div>
            <AlternateWordmarkLogo className="w-40 sm:w-48 h-auto" />
          </Link>

          {/* Center Nav */}
          <nav className="hidden md:flex items-center gap-7">
            {navItems.map((item) => {
              const active =
                item.to === location.pathname ||
                (item.to === '/#houses' && location.hash === '#houses');
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`relative text-xs font-subheading tracking-[0.16em] transition-colors py-1 ${
                    active ? 'text-[#AF1718]' : 'text-[#2A1216] hover:text-[#AF1718]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <motion.span
                      layoutId="nav-underline"
                      className="absolute inset-x-0 -bottom-0.5 h-0.5 bg-[#AF1718]"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="Search the house"
              className="group flex h-10 items-center gap-2 rounded-full border border-[#AF1718]/25 px-3 text-[#AF1718] transition-all duration-500 hover:border-[#AF1718] hover:bg-[#AF1718] hover:text-[#FFF6F1] cursor-pointer"
            >
              <Search className="h-4 w-4 transition-transform duration-500 group-hover:rotate-90" />
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="md:hidden inline-flex items-center justify-center rounded-full border border-[#AF1718]/25 bg-[#FFDCE8]/60 p-2 text-[#AF1718]"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Fullscreen Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-50 flex flex-col justify-between bg-[#FFDCE8] text-[#2A1216] p-6 grain-overlay"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MonogramGLogo className="w-9 h-10" />
                <AlternateWordmarkLogo className="w-44 h-auto" />
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="rounded-full bg-[#AF1718] p-2.5 text-[#FFF6F2]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 my-auto">
              {navItems.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-baseline gap-4 border-b border-[#AF1718]/15 pb-3 font-heading text-3xl text-[#2A1216] hover:text-[#AF1718]"
                >
                  <span className="font-subheading text-xs text-[#AF1718]">{item.num}</span>
                  <span>{item.label}</span>
                </Link>
              ))}
              <div className="pt-2 flex flex-wrap gap-2">
                <Link
                  to="/poise-on-paper"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-full bg-[#B6DFF8] px-4 py-1.5 text-xs font-semibold text-[#0F2735]"
                >
                  I · Poise on Paper
                </Link>
                <Link
                  to="/allure"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-full bg-[#FFF6F2] px-4 py-1.5 text-xs font-semibold text-[#3A1220]"
                >
                  II · Allure
                </Link>
                <Link
                  to="/fitte"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-full bg-[#AF1718] px-4 py-1.5 text-xs font-semibold text-[#FFF1EC]"
                >
                  III · Fitte
                </Link>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-[#2A1216]/75">
              <span>Bacolod City · Est. 2026</span>
              <a
                href="http://localhost:3000"
                target="_blank"
                rel="noreferrer"
                className="underline font-semibold text-[#AF1718]"
              >
                Superadmin Portal
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
