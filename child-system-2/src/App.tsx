import React from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { StoreProvider } from './context/StoreContext';
import { AnnouncementBar } from './components/layout/AnnouncementBar';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { CartDrawer } from './components/layout/CartDrawer';
import { SplashLoader } from './components/common/SplashLoader';
import { QuickViewModal } from './components/common/QuickViewModal';

// Pages
import { HomePage } from './pages/HomePage';
import { ShopPage } from './pages/ShopPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { TrackOrderPage } from './pages/TrackOrderPage';
import { HelpCenterPage } from './pages/HelpCenterPage';
import { ShippingPage } from './pages/ShippingPage';
import { ReturnsPage } from './pages/ReturnsPage';
import { TermsPage } from './pages/TermsPage';

// Auth
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage';
import { MfaPage } from './pages/auth/MfaPage';
import { ManagerLoginPage } from './pages/auth/ManagerLoginPage';

// Account & Manager
import { AccountLayout } from './pages/account/AccountLayout';
import { ManagerPortal } from './pages/manager/ManagerPortal';

const ScrollToTop = () => {
  const { pathname, hash } = useLocation();
  React.useEffect(() => {
    if (hash) {
      const id = hash.slice(1);
      requestAnimationFrame(() => {
        const el = document.getElementById(id);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        }
        window.scrollTo(0, 0);
      });
      return;
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
};

const AppLayout: React.FC = () => {
  const location = useLocation();
  const isManagerRoute = location.pathname.startsWith('/manager') || location.pathname.startsWith('/staff');
  const isFullscreenAuth = location.pathname === '/login' || location.pathname === '/register';
  const hideShell = isManagerRoute || isFullscreenAuth;

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF7FB] text-[#702044]">
      <ScrollToTop />
      <SplashLoader />
      <QuickViewModal />
      <CartDrawer />

      {/* Render Public Shell only on non-manager / non-fullscreen-auth routes */}
      {!hideShell && (
        <>
          <AnnouncementBar />
          <Header />
        </>
      )}

      {/* Main Content */}
      <main className="flex-1">
        <Routes>
          {/* Public Storefront */}
          <Route path="/" element={<HomePage />} />
          <Route path="/shop" element={<ShopPage />} />
          <Route path="/product/:slug" element={<ProductDetailPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/track-order" element={<TrackOrderPage />} />
          <Route path="/help" element={<HelpCenterPage />} />
          <Route path="/shipping" element={<ShippingPage />} />
          <Route path="/returns" element={<ReturnsPage />} />
          <Route path="/terms" element={<TermsPage />} />

          {/* Auth */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/mfa" element={<MfaPage />} />
          <Route path="/manager/login" element={<ManagerLoginPage />} />
          <Route path="/staff/login" element={<ManagerLoginPage />} />

          {/* Customer Account */}
          <Route path="/account" element={<AccountLayout />} />
          <Route path="/account/*" element={<AccountLayout />} />

          {/* Manager Portal */}
          <Route path="/manager" element={<ManagerPortal />} />
          <Route path="/manager/*" element={<ManagerPortal />} />

          {/* Fallback */}
          <Route path="*" element={<HomePage />} />
        </Routes>
      </main>

      {!hideShell && <Footer />}
    </div>
  );
};

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Unexpected render error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FFF7FB] px-6 text-center text-[#702044]">
          <div className="max-w-md rounded-[28px] border border-[#702044]/15 bg-white p-8 shadow-lift space-y-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#E86A9B]">
              Allure Recovery
            </p>
            <h1 className="font-heading text-2xl font-medium">
              Something needs a quick refresh.
            </h1>
            <p className="font-body text-xs text-[#702044]/65 break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => {
                try {
                  localStorage.clear();
                } catch {
                  // ignore
                }
                window.location.href = '/';
              }}
              className="inline-flex items-center justify-center rounded-full bg-[#702044] px-6 py-2.5 text-xs font-semibold text-[#FFF7FB] hover:bg-[#4E122D]"
            >
              Reset Cache &amp; Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export const App: React.FC = () => {
  return (
    <AppErrorBoundary>
      <StoreProvider>
        <BrowserRouter>
          <AppLayout />
        </BrowserRouter>
      </StoreProvider>
    </AppErrorBoundary>
  );
};

export default App;
