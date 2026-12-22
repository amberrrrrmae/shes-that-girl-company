import React, { useState, useEffect } from "react";
import { useStore } from "./lib/store";
import { Header } from "./components/layout/Header";
import { SiteFooter } from "./components/layout/SiteFooter";
import { LandingPage } from "./components/storefront/LandingPage";
import { ShopPage } from "./components/storefront/ShopPage";
import { ProductDetailPage } from "./components/storefront/ProductDetailPage";
import { RewardsPage } from "./components/storefront/RewardsPage";
import { HelpCenterPage, HelpSection } from "./components/storefront/HelpCenterPage";
import { CheckoutPage } from "./components/checkout/CheckoutPage";
import { MiniCartDrawer } from "./components/cart/MiniCartDrawer";
import { FavoritesDrawer } from "./components/favorites/FavoritesDrawer";
import { SearchModal } from "./components/search/SearchModal";
import { CustomerDashboard } from "./components/customer/CustomerDashboard";
import { ManagerConsole } from "./components/admin/ManagerConsole";
import { CustomerLoginPage } from "./components/auth/CustomerLoginPage";
import { StaffLoginPage } from "./components/auth/StaffLoginPage";
import { StaffInviteSetupPage } from "./components/auth/StaffInviteSetupPage";
import { ProtectedRoute } from "./components/auth/ProtectedRoute";
import { MobileBottomNav } from "./components/layout/MobileBottomNav";
import { CustomizerPage } from "./components/customizer/CustomizerPage";
import { Product, ProductType, Order } from "./types/database";
import { X } from "lucide-react";

function resolveRoute(pathname: string, search: string): {
  view: string;
  collectionMode: "all" | "styles" | "points" | "sale" | "collection";
  collectionSlug: string | null;
  shopType: ProductType | null;
  helpSection: HelpSection;
  productId: string | null;
} {
  const clean = (pathname || "/").replace(/\/+$/, "") || "/";
  const params = new URLSearchParams(search || "");
  const styleParam = (params.get("style") as ProductType) || null;

  if (clean.startsWith("/shop/collections/")) {
    const slug = decodeURIComponent(clean.slice("/shop/collections/".length));
    return { view: "shop", collectionMode: "collection", collectionSlug: slug, shopType: null, helpSection: "overview", productId: null };
  }
  if (clean === "/shop/styles") {
    return { view: "shop", collectionMode: "styles", collectionSlug: null, shopType: styleParam, helpSection: "overview", productId: null };
  }
  if (clean === "/shop/points-exclusive") {
    return { view: "shop", collectionMode: "points", collectionSlug: null, shopType: null, helpSection: "overview", productId: null };
  }
  if (clean === "/shop/sale") {
    return { view: "shop", collectionMode: "sale", collectionSlug: null, shopType: null, helpSection: "overview", productId: null };
  }
  if (clean === "/shop") {
    return { view: "shop", collectionMode: "all", collectionSlug: null, shopType: styleParam, helpSection: "overview", productId: null };
  }
  if (clean.startsWith("/product/")) {
    return { view: "product-detail", collectionMode: "all", collectionSlug: null, shopType: null, helpSection: "overview", productId: decodeURIComponent(clean.slice("/product/".length)) };
  }
  if (clean === "/rewards") {
    return { view: "rewards", collectionMode: "all", collectionSlug: null, shopType: null, helpSection: "overview", productId: null };
  }
  if (clean === "/track") {
    return { view: "help", collectionMode: "all", collectionSlug: null, shopType: null, helpSection: "track", productId: null };
  }
  if (clean === "/help/returns") {
    return { view: "help", collectionMode: "all", collectionSlug: null, shopType: null, helpSection: "returns", productId: null };
  }
  if (clean === "/help/contact") {
    return { view: "help", collectionMode: "all", collectionSlug: null, shopType: null, helpSection: "contact", productId: null };
  }
  if (clean === "/help/shipping-rates") {
    return { view: "help", collectionMode: "all", collectionSlug: null, shopType: null, helpSection: "shipping-rates", productId: null };
  }
  if (clean === "/help/delivery-times") {
    return { view: "help", collectionMode: "all", collectionSlug: null, shopType: null, helpSection: "delivery-times", productId: null };
  }
  if (clean === "/help/free-shipping") {
    return { view: "help", collectionMode: "all", collectionSlug: null, shopType: null, helpSection: "free-shipping", productId: null };
  }
  if (clean === "/privacy") {
    return { view: "help", collectionMode: "all", collectionSlug: null, shopType: null, helpSection: "privacy", productId: null };
  }
  if (clean === "/terms") {
    return { view: "help", collectionMode: "all", collectionSlug: null, shopType: null, helpSection: "terms", productId: null };
  }
  if (clean === "/help") {
    return { view: "help", collectionMode: "all", collectionSlug: null, shopType: null, helpSection: "overview", productId: null };
  }
  if (clean === "/checkout") {
    return { view: "checkout", collectionMode: "all", collectionSlug: null, shopType: null, helpSection: "overview", productId: null };
  }
  if (clean === "/customise") {
    return { view: "customise", collectionMode: "all", collectionSlug: null, shopType: null, helpSection: "overview", productId: null };
  }
  return { view: "home", collectionMode: "all", collectionSlug: null, shopType: null, helpSection: "overview", productId: null };
}

export function App() {
  const { toasts, removeToast, currentUser, cart, products } = useStore();

  const initialRoute = resolveRoute(window.location.pathname, window.location.search);
  const [path, setPath] = useState<string>(() => window.location.pathname || "/");
  const [searchStr, setSearchStr] = useState<string>(() => window.location.search || "");
  const [currentView, setCurrentView] = useState<string>(initialRoute.view);
  const [shopCollectionMode, setShopCollectionMode] = useState<"all" | "styles" | "points" | "sale" | "collection">(initialRoute.collectionMode);
  const [shopCollectionSlug, setShopCollectionSlug] = useState<string | null>(initialRoute.collectionSlug);
  const [helpSection, setHelpSection] = useState<HelpSection>(initialRoute.helpSection);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [pendingProductId, setPendingProductId] = useState<string | null>(initialRoute.productId);
  const [shopFilterType, setShopFilterType] = useState<ProductType | null>(initialRoute.shopType);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // Sync route changes with browser history
  const navigate = (newFullPath: string) => {
    window.history.pushState(null, "", newFullPath);
    const url = new URL(newFullPath, window.location.origin);
    setPath(url.pathname);
    setSearchStr(url.search);
    const next = resolveRoute(url.pathname, url.search);
    setCurrentView(next.view);
    setShopCollectionMode(next.collectionMode);
    setShopCollectionSlug(next.collectionSlug);
    setShopFilterType(next.shopType);
    setHelpSection(next.helpSection);
    if (next.productId) setPendingProductId(next.productId);
    if (next.helpSection === "overview") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  useEffect(() => {
    if (!pendingProductId || products.length === 0) return;
    const found = products.find(
      (p) => p.product_id === pendingProductId || p.sku === pendingProductId
    );
    if (found) {
      setSelectedProduct(found);
      setPendingProductId(null);
    }
  }, [pendingProductId, products]);

  const handleProceedToCheckout = () => {
    if (currentUser) {
      navigate("/checkout");
    } else {
      navigate("/login");
    }
  };

  useEffect(() => {
    const handlePopState = () => {
      const p = window.location.pathname || "/";
      const s = window.location.search || "";
      setPath(p);
      setSearchStr(s);
      const next = resolveRoute(p, s);
      setCurrentView(next.view);
      setShopCollectionMode(next.collectionMode);
      setShopCollectionSlug(next.collectionSlug);
      setShopFilterType(next.shopType);
      setHelpSection(next.helpSection);
      if (next.productId) setPendingProductId(next.productId);
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  // Determine current context
  const isStaffRoute = path.startsWith("/staff");
  const isCustomerAuthRoute = path === "/login" || path === "/register" || path === "/forgot-password";
  const isCustomerAccountRoute = path.startsWith("/account");

  const handleSelectProduct = (product: Product) => {
    setSelectedProduct(product);
    navigate(`/product/${encodeURIComponent(product.product_id)}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleNavigateShop = (type?: ProductType | string) => {
    if (type) {
      navigate(`/shop/styles?style=${encodeURIComponent(type)}`);
    } else {
      navigate("/shop");
    }
  };

  return (
    <div className="min-h-screen bg-[#FEF5EE] text-[#5E0A0A] font-lilex flex flex-col selection:bg-[#FFF9C7] selection:text-[#5E0A0A]">
      {/* Global Header (shown ONLY on public customer storefront) */}
      {!isStaffRoute && !isCustomerAuthRoute && (
        <Header
          currentView={currentView}
          setCurrentView={(v) => {
            if (v.startsWith("/")) {
              navigate(v);
            } else if (v === "login") {
              navigate("/login");
            } else if (v === "manager") {
              navigate("/staff/dashboard");
            } else if (v === "account" || v === "account_favorites") {
              navigate("/account");
            } else if (v === "home") {
              navigate("/");
            } else {
              navigate(`/${v}`);
            }
          }}
          onOpenSearch={() => setIsSearchOpen(true)}
        />
      )}

      {/* Main View Router */}
      <main key={`${path}${searchStr}`} className="flex-1 pop-page-enter">
        {/* --- STAFF ROUTES (Separated & unlinked from storefront) --- */}
        {path === "/staff/login" && (
          <StaffLoginPage
            onSuccess={() => navigate("/staff/dashboard")}
          />
        )}

        {path === "/staff/setup-password" && (
          <StaffInviteSetupPage
            onSuccess={() => navigate("/staff/login")}
          />
        )}

        {(path === "/staff/dashboard" || path.startsWith("/staff/admin")) && (
          <ProtectedRoute
            allowedRoles={["staff", "manager", "admin"]}
            audience="staff"
            redirectTo="/staff/login"
            onUnauthorized={() => {
              // Unknown or unauthorized access redirects to customer home
              navigate("/");
            }}
          >
            <ManagerConsole isOwnerView={currentUser?.role === "admin"} />
          </ProtectedRoute>
        )}

        {/* Any unknown /staff/* path redirects to home */}
        {isStaffRoute && path !== "/staff/login" && path !== "/staff/setup-password" && path !== "/staff/dashboard" && !path.startsWith("/staff/admin") && (
          <div className="min-h-[50vh] flex flex-col items-center justify-center p-8 text-center">
            <p className="text-sm font-bold text-[#5E0A0A]/70 mb-4">Page not found.</p>
            <button
              onClick={() => navigate("/")}
              className="bg-[#5E0A0A] text-[#FEF5EE] px-4 py-2 rounded-xl text-xs font-bold"
            >
              Return Home
            </button>
          </div>
        )}

        {/* --- CUSTOMER AUTH ROUTES (Clean & isolated) --- */}
        {path === "/login" && (
          <CustomerLoginPage
            initialTab="login"
            onSuccess={() => {
              if (cart.length > 0) {
                navigate("/");
                setCurrentView("checkout");
              } else {
                navigate("/account");
              }
            }}
            onNavigateHome={() => navigate("/")}
          />
        )}

        {path === "/register" && (
          <CustomerLoginPage
            initialTab="signup"
            onSuccess={() => {
              if (cart.length > 0) {
                navigate("/");
                setCurrentView("checkout");
              } else {
                navigate("/account");
              }
            }}
            onNavigateHome={() => navigate("/")}
          />
        )}

        {path === "/forgot-password" && (
          <CustomerLoginPage
            initialTab="forgot"
            onSuccess={() => navigate("/login")}
            onNavigateHome={() => navigate("/")}
          />
        )}

        {/* --- CUSTOMER PROTECTED ACCOUNT --- */}
        {isCustomerAccountRoute && (
          <ProtectedRoute
            allowedRoles={["customer"]}
            audience="customer"
            redirectTo="/login"
          >
            <CustomerDashboard />
          </ProtectedRoute>
        )}

        {/* --- PUBLIC STOREFRONT VIEWS --- */}
        {!isStaffRoute && !isCustomerAuthRoute && !isCustomerAccountRoute && (
          <>
            {currentView === "home" && (
              <LandingPage
                onNavigateShop={handleNavigateShop}
                onNavigateCollection={(slug) => navigate(`/shop/collections/${encodeURIComponent(slug)}`)}
                onSelectProduct={handleSelectProduct}
                onNavigateRewards={() => navigate("/rewards")}
                onNavigateHelp={() => navigate("/help")}
                onNavigateCustomise={() => navigate("/customise")}
              />
            )}

            {currentView === "customise" && (
              <CustomizerPage
                onBackToShop={() => navigate("/shop")}
                onProceedToCheckout={handleProceedToCheckout}
              />
            )}

            {currentView === "shop" && (
              <ShopPage
                initialType={shopFilterType}
                collectionMode={shopCollectionMode}
                collectionSlug={shopCollectionSlug}
                onChangeCollection={(nextPath) => navigate(nextPath)}
                onSelectProduct={handleSelectProduct}
                onNavigateCustomise={() => navigate("/customise")}
                onOpenAccount={() => navigate(currentUser ? "/account" : "/login")}
              />
            )}

            {currentView === "styles" && (
              <ShopPage
                initialType="Bullet"
                collectionMode="styles"
                onChangeCollection={(nextPath) => navigate(nextPath)}
                onSelectProduct={handleSelectProduct}
                onOpenAccount={() => navigate(currentUser ? "/account" : "/login")}
              />
            )}

            {currentView === "product-detail" && selectedProduct && (
              <ProductDetailPage
                product={selectedProduct}
                onBack={() => navigate("/shop")}
                onSelectProduct={handleSelectProduct}
                onProceedToCheckout={handleProceedToCheckout}
              />
            )}

            {currentView === "rewards" && (
              <RewardsPage
                onNavigateShop={() => navigate("/shop/points-exclusive")}
                onOpenAccount={() => navigate(currentUser ? "/account" : "/login")}
              />
            )}

            {currentView === "help" && (
              <HelpCenterPage
                initialSection={helpSection}
                onNavigate={(nextPath) => navigate(nextPath)}
              />
            )}

            {currentView === "checkout" && (
              <CheckoutPage
                onBackToShop={() => navigate("/shop")}
                onViewOrder={(_order: Order) => navigate("/account")}
              />
            )}
          </>
        )}
      </main>

      {/* Global Site Footer on Public Storefront */}
      {!isStaffRoute && !isCustomerAuthRoute && (
        <SiteFooter onNavigate={(nextPath) => navigate(nextPath)} />
      )}

      {/* Global Modals & Drawers */}
      <MiniCartDrawer
        onProceedToCheckout={handleProceedToCheckout}
        onNavigateLogin={() => navigate("/login")}
        onNavigateShop={() => {
          setCurrentView("shop");
          if (path !== "/") navigate("/");
        }}
      />
      <FavoritesDrawer
        onNavigateShop={() => {
          setCurrentView("shop");
          if (path !== "/") navigate("/");
        }}
        onSelectProduct={handleSelectProduct}
        onFilterShop={(medium) => {
          if (medium.includes("Journal")) {
            setShopFilterType("Reflective/diary");
          } else if (medium.includes("Scribe")) {
            setShopFilterType("Fountain Pen");
          } else {
            setShopFilterType(null);
          }
          setCurrentView("shop");
          if (path !== "/") navigate("/");
        }}
      />
      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onSelectProduct={handleSelectProduct}
      />


      {/* Mobile Bottom Navigation Bar (Hidden on Staff & Auth views) */}
      {!isStaffRoute && !isCustomerAuthRoute && (
        <MobileBottomNav
          currentView={currentView}
          setCurrentView={(v) => {
            if (path !== "/") navigate("/");
            setCurrentView(v);
          }}
        />
      )}

      {/* Toast Notification Stack */}
      <div className="fixed bottom-6 left-6 z-50 space-y-2.5 max-w-sm pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto p-4 rounded-2xl border-2 border-[#5E0A0A] shadow-[4px_4px_0_#5E0A0A] font-lilex text-xs space-y-1 transition-all ${
              toast.type === "success"
                ? "bg-[#C0E6FF] text-[#5E0A0A]"
                : toast.type === "warning"
                ? "bg-[#FFF9C7] text-[#5E0A0A]"
                : toast.type === "danger"
                ? "bg-[#5E0A0A] text-[#FEF5EE]"
                : "bg-[#FEF5EE] text-[#5E0A0A]"
            }`}
          >
            <div className="flex items-center justify-between font-bold">
              <span className="text-sm">{toast.title}</span>
              <button
                onClick={() => removeToast(toast.id)}
                className="p-1 hover:opacity-70"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="leading-snug opacity-90">{toast.message}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;
