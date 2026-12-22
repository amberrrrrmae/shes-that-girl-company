import React from "react";
import { useStore } from "../../lib/store";
import { Home, Sparkles, BookOpen, ShoppingBag, User } from "lucide-react";

interface MobileBottomNavProps {
  currentView: string;
  setCurrentView: (view: string) => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({ currentView, setCurrentView }) => {
  const { cart, setIsCartDrawerOpen } = useStore();

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FEF5EE] border-t-2 border-[#5E0A0A] shadow-[0_-4px_0_rgba(94,10,10,0.06)] px-2 py-2 flex items-center justify-around font-lilex text-[#5E0A0A]">
      <button
        onClick={() => setCurrentView("home")}
        className={`flex flex-col items-center gap-0.5 p-1 rounded-xl transition-colors ${
          currentView === "home" ? "text-[#375AA4] font-bold" : "text-[#5E0A0A]/70"
        }`}
      >
        <Home className="w-5 h-5" />
        <span className="text-[10px]">Home</span>
      </button>

      {/* Ana-Tomy Inspired Primary Mobile Customiser Tab */}
      <button
        onClick={() => setCurrentView("customise")}
        className={`flex flex-col items-center gap-0.5 p-1 rounded-xl transition-colors ${
          currentView === "customise" ? "text-[#375AA4] font-bold" : "text-[#5E0A0A]/70"
        }`}
      >
        <Sparkles className="w-5 h-5 text-[#375AA4]" />
        <span className="text-[10px] font-bold text-[#375AA4]">Customise</span>
      </button>

      <button
        onClick={() => setCurrentView("shop")}
        className={`flex flex-col items-center gap-0.5 p-1 rounded-xl transition-colors ${
          currentView === "shop" || currentView === "styles"
            ? "text-[#375AA4] font-bold"
            : "text-[#5E0A0A]/70"
        }`}
      >
        <BookOpen className="w-5 h-5" />
        <span className="text-[10px]">Shop</span>
      </button>

      {/* Cart Icon with Live Badge */}
      <button
        onClick={() => setIsCartDrawerOpen(true)}
        className="relative flex flex-col items-center gap-0.5 p-1 rounded-xl transition-colors text-[#5E0A0A]"
      >
        <div className="relative">
          <ShoppingBag className="w-5 h-5" />
          {cartCount > 0 && (
            <span className="absolute -top-1.5 -right-2 bg-[#375AA4] text-[#FFF9C7] text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center border border-[#5E0A0A]">
              {cartCount}
            </span>
          )}
        </div>
        <span className="text-[10px]">Bag</span>
      </button>

      {/* Account / Paper Trail */}
      <button
        onClick={() => setCurrentView("account")}
        className={`flex flex-col items-center gap-0.5 p-1 rounded-xl transition-colors ${
          currentView === "account" || currentView === "account-favorites" ? "text-[#375AA4] font-bold" : "text-[#5E0A0A]/70"
        }`}
      >
        <User className="w-5 h-5 fill-current" />
        <span className="text-[10px]">Account</span>
      </button>
    </div>
  );
};
