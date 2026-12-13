import React, { useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { motion, AnimatePresence, useScroll, useSpring } from 'framer-motion';
import type { EditObject } from './data/siteData';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { SearchDialog } from './components/SearchDialog';
import { ObjectModal } from './components/ObjectModal';
import { MonogramGLogo, AlternateWordmarkLogo } from './components/BrandLogos';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { HousePage } from './pages/HousePage';
import { ContactPage, NewsPage, SimpleInfoPage } from './pages/SecondaryPages';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';

const ScrollHandler: React.FC = () => {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [pathname, hash]);
  return null;
};

const AppShell: React.FC = () => {
  const location = useLocation();
  const isStandaloneAdmin = location.pathname.startsWith('/house-admin');

  const [searchOpen, setSearchOpen] = useState(false);
  const [selectedObject, setSelectedObject] = useState<EditObject | null>(null);
  const [showCurtain, setShowCurtain] = useState(true);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 24 });

  useEffect(() => {
    const timer = window.setTimeout(() => setShowCurtain(false), 900);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (isStandaloneAdmin) {
    return (
      <Routes>
        <Route path="/house-admin" element={<AdminLoginPage />} />
        <Route path="/house-admin/dashboard" element={<AdminDashboardPage />} />
      </Routes>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF6F2] text-[#2A1216]">
      {/* Animated Scroll Progress Hairline */}
      <motion.div
        style={{ scaleX, transformOrigin: '0%' }}
        className="fixed top-0 left-0 right-0 z-50 h-1 bg-[#AF1718]"
      />

      {/* Intro Brand Curtain with Monogram Sub-Logo & Alternate Wordmark */}
      <AnimatePresence>
        {showCurtain && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, y: -24 }}
            transition={{ duration: 0.45, ease: 'easeInOut' }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#FFDCE8] grain-overlay"
          >
            <motion.div
              initial={{ scale: 0.86, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.45 }}
              className="flex flex-col items-center gap-3"
            >
              <MonogramGLogo className="w-16 h-16" />
              <AlternateWordmarkLogo className="w-60 h-auto" />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ScrollHandler />
      <Navbar onOpenSearch={() => setSearchOpen(true)} />

      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage onSelectObject={setSelectedObject} />} />
          <Route path="/about" element={<AboutPage />} />
          <Route
            path="/poise-on-paper"
            element={<HousePage houseId="poise-on-paper" onSelectObject={setSelectedObject} />}
          />
          <Route
            path="/allure"
            element={<HousePage houseId="allure" onSelectObject={setSelectedObject} />}
          />
          <Route
            path="/fitte"
            element={<HousePage houseId="fitte" onSelectObject={setSelectedObject} />}
          />
          <Route path="/news" element={<NewsPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route
            path="/help"
            element={
              <SimpleInfoPage
                eyebrow="Care & Clarity"
                title="Questions, answered plainly"
                lead="How our three houses work without carts, accounts, or waiting lists."
                sections={[
                  {
                    heading: 'How do I inquire about a piece?',
                    body: 'Every piece across Poise on Paper, Allure, and Fitte starts with a direct note via our Contact page or email. A person from the studio replies with current batch timing and availability.',
                  },
                  {
                    heading: 'Why are there no prices listed here?',
                    body: 'This public storefront is a front door, not a till. Our small-run ateliers produce in numbered batches in Negros Occidental and quote transparently upon inquiry.',
                  },
                ]}
              />
            }
          />
          <Route
            path="/compliance"
            element={
              <SimpleInfoPage
                eyebrow="Care & Clarity"
                title="Raising a concern"
                lead="We take maker welfare, material sourcing, and customer trust seriously."
                sections={[
                  {
                    heading: 'Reporting directly',
                    body: "Write directly to she'sthatgirlco.@gmail.com with the subject line 'Compliance' and your message goes straight to the company founders.",
                  },
                ]}
              />
            }
          />
          <Route
            path="/privacy"
            element={
              <SimpleInfoPage
                eyebrow="The Fine Print"
                title="Privacy notice & cookies"
                lead="We collect only what you send us voluntarily."
                sections={[
                  {
                    heading: 'Your correspondence',
                    body: 'When you write to the house, your name and email are used solely to reply to your inquiry. We never sell or broker personal lists.',
                  },
                  {
                    id: 'cookies',
                    heading: 'Cookies',
                    body: 'This front-door site uses minimal local state only for interface navigation and search preferences.',
                  },
                ]}
              />
            }
          />
          <Route
            path="/terms"
            element={
              <SimpleInfoPage
                eyebrow="The Fine Print"
                title="Terms & conditions"
                lead="Plain terms for visiting She's That Girl Co."
                sections={[
                  {
                    heading: 'Small-batch production',
                    body: 'Pieces shown in The Edit are crafted in limited runs in Bacolod City. Specifications and batch timelines are confirmed directly prior to reservation.',
                  },
                ]}
              />
            }
          />
          <Route
            path="/about-this-site"
            element={
              <SimpleInfoPage
                eyebrow="The Fine Print"
                title="A front door, not a till"
                lead="Why She's That Girl Co. introduces three houses before a checkout."
                sections={[
                  {
                    heading: 'Built in Bacolod City',
                    body: 'Designed as a calm editorial home for Poise on Paper, Allure, and Fitte — pairing our crimson, blush, and powder-blue house palette with continuous brand reels.',
                  },
                ]}
              />
            }
          />
          <Route path="*" element={<HomePage onSelectObject={setSelectedObject} />} />
        </Routes>
      </main>

      <Footer />

      <SearchDialog
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelectObject={(obj) => setSelectedObject(obj)}
      />

      <ObjectModal item={selectedObject} onClose={() => setSelectedObject(null)} />
    </div>
  );
};

export function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  );
}

export default App;
