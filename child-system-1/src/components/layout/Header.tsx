import React, { useState, useEffect } from "react";
import { AltLogo, SubmarkLogo } from "../brand/BrandLogo";
import { useStore } from "../../lib/store";
import {
  ShoppingBag,
  Heart,
  User as UserIcon,
  Search,
  Menu,
  X,
} from "lucide-react";

interface HeaderProps {
  currentView: string;
  setCurrentView: (view: string) => void;
  onOpenSearch?: () => void;
  onOpenAuthModal?: () => void;
}

const NAV_LINKS = [
  { label: "Shop", view: "/shop" },
  { label: "Rewards", view: "/rewards" },
  { label: "Help", view: "/help" },
];

export const Header: React.FC<HeaderProps> = ({
  currentView,
  setCurrentView,
  onOpenSearch,
  onOpenAuthModal,
}) => {
  const {
    cart,
    setIsCartDrawerOpen,
    currentUser,
    wishlist,
    setIsFavoritesDrawerOpen,
  } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleResize = () => setMobileOpen(false);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [mobileOpen]);

  const handleAccountClick = () => {
    if (currentUser) {
      if (currentUser.role === "manager" || currentUser.role === "admin" || currentUser.role === "staff") {
        setCurrentView("/staff/dashboard");
      } else {
        setCurrentView("/account");
      }
    } else {
      if (onOpenAuthModal) onOpenAuthModal();
      else setCurrentView("/login");
    }
  };

  const handleFavoritesClick = () => {
    setIsFavoritesDrawerOpen(true);
  };

  return (
    <header className="sticky top-0 z-40 border-b-2 border-oxblood/10 bg-cream/95 backdrop-blur supports-[backdrop-filter]:bg-cream/85">
      <div className="mx-auto flex h-[72px] max-w-[1400px] items-center gap-3 px-4 sm:px-6 lg:px-10">
        {/* Brand AltLogo & Submark */}
        <button
          type="button"
          onClick={() => setCurrentView("/")}
          aria-label="Poise on Paper home"
          className="shrink-0 flex items-center gap-2.5 group cursor-pointer"
        >
          <span className="hidden sm:inline-flex items-center gap-2.5">
            <AltLogo />
            <span className="h-6 w-[1.5px] bg-oxblood/15 inline-block" />
            <SubmarkLogo size="sm" className="opacity-80 group-hover:opacity-100 group-hover:scale-110 transition-all" />
          </span>
          <span className="inline-flex sm:hidden items-center gap-1.5">
            <AltLogo compact />
          </span>
        </button>

        {/* Desktop Nav */}
        <nav className="ml-6 hidden items-center gap-6 lg:flex" aria-label="Main">
          {NAV_LINKS.map((link) => {
            const isActive =
              (link.view === "/shop" && (currentView === "shop" || currentView === "styles")) ||
              (link.view === "/rewards" && currentView === "rewards") ||
              (link.view === "/help" && currentView === "help");
            return (
              <button
                key={link.label}
                type="button"
                onClick={() => setCurrentView(link.view)}
                aria-current={isActive ? "page" : undefined}
                className={`ink-underline font-body text-[17px] transition-colors cursor-pointer ${
                  isActive ? "text-oxblood font-bold" : "text-oxblood/85 hover:text-oxblood"
                }`}
              >
                {link.label}
              </button>
            );
          })}
        </nav>

        {/* Right Action Icons */}
        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          {/* Search Toggle */}
          <button
            type="button"
            onClick={() => onOpenSearch?.()}
            aria-label="Search products"
            title="Search products"
            className="grid h-11 w-11 place-items-center rounded-full text-oxblood transition-colors hover:bg-butter cursor-pointer"
          >
            <Search className="h-5 w-5" strokeWidth={2} />
          </button>

          {/* Favorites Heart */}
          <button
            type="button"
            onClick={handleFavoritesClick}
            aria-label={
              wishlist.length > 0
                ? `My Favorites, ${wishlist.length} saved items`
                : "My Favorites"
            }
            title="My Favorites"
            className="relative hidden h-11 w-11 place-items-center rounded-full text-oxblood transition-colors hover:bg-butter sm:grid cursor-pointer"
          >
            <Heart
              className="h-5 w-5 transition-transform hover:scale-110 active:scale-95 fill-[#5E0A0A] text-[#5E0A0A]"
              strokeWidth={2}
            />
          </button>

          {/* Account */}
          <button
            type="button"
            onClick={handleAccountClick}
            aria-label={currentUser ? `Account: ${currentUser.full_name}` : "Sign in"}
            title={currentUser ? `Account: ${currentUser.full_name}` : "Sign In / Account"}
            className="hidden h-11 w-11 place-items-center rounded-full text-oxblood transition-colors hover:bg-butter sm:grid cursor-pointer"
          >
            <UserIcon
              className="h-5 w-5 transition-transform hover:scale-110 active:scale-95 fill-[#5E0A0A] text-[#5E0A0A]"
              strokeWidth={2}
            />
          </button>

          {/* Cart Bag */}
          <button
            type="button"
            onClick={() => setIsCartDrawerOpen(true)}
            aria-label={`Cart, ${cartCount} items`}
            className="relative grid h-11 w-11 place-items-center rounded-full bg-oxblood text-cream transition-transform hover:scale-105"
          >
            <ShoppingBag className="h-5 w-5" strokeWidth={2} />
            {cartCount > 0 && (
              <span className="absolute -right-1 -top-1 grid h-6 min-w-6 place-items-center rounded-full bg-butter px-1 font-body text-xs font-semibold text-oxblood stamp-shadow-sm">
                {cartCount}
              </span>
            )}
          </button>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Menu"
            className="grid h-11 w-11 place-items-center rounded-full text-oxblood transition-colors hover:bg-butter lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      <div
        className={`overflow-hidden border-t-2 border-oxblood/10 bg-cream transition-[max-height] duration-300 motion-reduce:transition-none lg:hidden ${
          mobileOpen ? "max-h-96" : "max-h-0"
        }`}
      >
        <nav className="flex flex-col gap-1 px-4 py-4" aria-label="Mobile">
          {NAV_LINKS.map((link) => (
            <button
              key={link.label}
              type="button"
              onClick={() => {
                setCurrentView(link.view);
                setMobileOpen(false);
              }}
              className="wobbly-sm px-4 py-3 text-left font-body text-lg text-oxblood hover:bg-butter transition-colors"
            >
              {link.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              handleAccountClick();
              setMobileOpen(false);
            }}
            className="wobbly-sm px-4 py-3 text-left font-body text-lg text-oxblood hover:bg-butter transition-colors"
          >
            {currentUser ? `${currentUser.full_name.split(" ")[0]}’s Paper Trail` : "Sign in"}
          </button>
          <button
            type="button"
            onClick={() => {
              handleFavoritesClick();
              setMobileOpen(false);
            }}
            className="wobbly-sm flex items-center justify-between px-4 py-3 text-left font-body text-lg text-oxblood hover:bg-butter transition-colors"
          >
            <span>Favorites</span>
            {wishlist.length > 0 && (
              <span className="rounded-full bg-oxblood px-2 py-0.5 text-xs text-butter font-bold font-mono">
                {wishlist.length}
              </span>
            )}
          </button>
        </nav>
      </div>
    </header>
  );
};
