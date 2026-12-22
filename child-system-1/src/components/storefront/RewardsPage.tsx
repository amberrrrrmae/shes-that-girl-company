import React from "react";
import { useStore } from "../../lib/store";
import { Sparkles, Gift, ShieldAlert, Award, ArrowRight } from "lucide-react";
import { FlourishSwirl } from "../brand/BrandLogo";

export const RewardsPage: React.FC<{
  onNavigateShop: () => void;
  onOpenAccount?: () => void;
}> = ({ onNavigateShop, onOpenAccount }) => {
  const { pointsSettings, currentUser, currentCustomer } = useStore();

  return (
    <div className="bg-[#FEF5EE] min-h-screen text-[#5E0A0A] font-lilex py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-12">
        <div className="text-center space-y-3">
          <span className="bg-[#C0E6FF] text-[#5E0A0A] text-xs font-bold px-3 py-1 rounded-full border border-[#5E0A0A]">
            POISE ON PAPER ATELIER REWARDS
          </span>
          <h1 className="font-heading-1 text-4xl sm:text-6xl font-bold text-[#5E0A0A]">
            Petal Points & Member Tiers
          </h1>
          <FlourishSwirl className="w-36 h-6 mx-auto" color="#5E0A0A" />
          <p className="text-lg text-[#5E0A0A]/80 max-w-2xl mx-auto">
            A little something for the pages you’ll fill next. Earn Petal Points on every published order and redeem them for eligible pieces.
          </p>
          {currentUser && (
            <div className="inline-flex flex-col items-center gap-2 bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-2xl px-6 py-3 text-sm font-bold shadow-[3px_3px_0_#5E0A0A]">
              <div className="flex flex-wrap items-center justify-center gap-2">
                <span>{currentCustomer?.points_balance ?? 0} / {pointsSettings.balance_cap || 500} points</span>
                <span>•</span>
                <span className="text-[#375AA4]">{currentCustomer?.tier || "Bronze Petal"}</span>
              </div>
              <div className="w-56 h-2.5 rounded-full bg-[#FEF5EE] border border-[#5E0A0A] overflow-hidden">
                <div
                  className="h-full bg-[#375AA4] transition-all"
                  style={{ width: `${Math.min(100, ((currentCustomer?.points_balance ?? 0) / Math.max(1, pointsSettings.balance_cap || 500)) * 100)}%` }}
                />
              </div>
              <span className="text-[11px] font-normal text-[#5E0A0A]/80">
                {(currentCustomer?.points_balance ?? 0) >= (pointsSettings.balance_cap || 500)
                  ? "Cap reached — earnings paused until you redeem 500 points."
                  : `${Math.max(0, (pointsSettings.balance_cap || 500) - (currentCustomer?.points_balance ?? 0))} points until 500-point redemption`}
              </span>
            </div>
          )}
        </div>

        {/* 4 Pillars of Rewards Policy (Per Professor's strict requirement in Part 3.7) */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-[#FFF9C7] border-3 border-[#5E0A0A] rounded-3xl p-6 shadow-[6px_6px_0_#5E0A0A] text-center space-y-2">
            <span className="text-xs font-bold text-[#375AA4] uppercase block">Earn Rate</span>
            <div className="font-yuji text-3xl font-bold text-[#5E0A0A]">10 pts</div>
            <p className="text-xs text-[#5E0A0A]/80">For every ₱399 spent across all journal collections.</p>
          </div>

          <div className="bg-[#FEF5EE] border-3 border-[#5E0A0A] rounded-3xl p-6 shadow-[6px_6px_0_#5E0A0A] text-center space-y-2">
            <span className="text-xs font-bold text-[#375AA4] uppercase block">Balance Ceiling</span>
            <div className="font-yuji text-3xl font-bold text-[#5E0A0A]">{pointsSettings.balance_cap} pts</div>
            <p className="text-xs text-[#5E0A0A]/80">Default balance limit. Meter flags "Full" when reached to nudge redemption.</p>
          </div>

          <div className="bg-[#FFF9C7] border-3 border-[#5E0A0A] rounded-3xl p-6 shadow-[6px_6px_0_#5E0A0A] text-center space-y-2">
            <span className="text-xs font-bold text-[#375AA4] uppercase block">Per-Order Cap</span>
            <div className="font-yuji text-3xl font-bold text-[#5E0A0A]">{pointsSettings.per_order_cap} pts</div>
            <p className="text-xs text-[#5E0A0A]/80">Maximum 100 points earned per individual transaction.</p>
          </div>

          <div className="bg-[#FEF5EE] border-3 border-[#5E0A0A] rounded-3xl p-6 shadow-[6px_6px_0_#5E0A0A] text-center space-y-2">
            <span className="text-xs font-bold text-[#375AA4] uppercase block">Monthly Cap</span>
            <div className="font-yuji text-3xl font-bold text-[#5E0A0A]">{pointsSettings.monthly_cap} pts</div>
            <p className="text-xs text-[#5E0A0A]/80">Maximum 200 points per calendar month. 12-month expiry.</p>
          </div>
        </div>

        {/* Member Tiers Roadmap */}
        <div className="bg-[#C0E6FF] border-3 border-[#5E0A0A] rounded-3xl p-8 shadow-[8px_8px_0_#5E0A0A] space-y-6">
          <div className="flex justify-between items-center border-b-2 border-[#5E0A0A] pb-3">
            <h2 className="font-heading-2 text-2xl font-bold text-[#5E0A0A]">
              Member Progression Tiers
            </h2>
            <Award className="w-6 h-6 text-[#375AA4]" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
            <div className="bg-[#FEF5EE] border-2 border-[#5E0A0A] rounded-2xl p-4 space-y-2 shadow-[3px_3px_0_#5E0A0A]">
              <strong className="text-sm font-bold block">1. Bronze Petal</strong>
              <p className="text-[#5E0A0A]/80">New accounts. Welcome voucher NEWBLOOM15 (15% off) and NEWFREESHIP.</p>
            </div>
            <div className="bg-[#FEF5EE] border-2 border-[#5E0A0A] rounded-2xl p-4 space-y-2 shadow-[3px_3px_0_#5E0A0A]">
              <strong className="text-sm font-bold block">2. Silver Petal</strong>
              <p className="text-[#5E0A0A]/80">2+ orders. 8% reward voucher after each delivery and early access to drops.</p>
            </div>
            <div className="bg-[#FEF5EE] border-2 border-[#5E0A0A] rounded-2xl p-4 space-y-2 shadow-[3px_3px_0_#5E0A0A]">
              <strong className="text-sm font-bold block">3. Gold Petal</strong>
              <p className="text-[#5E0A0A]/80">4+ orders. ₱60 shipping credits and complimentary bookmark charms.</p>
            </div>
            <div className="bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-2xl p-4 space-y-2 shadow-[3px_3px_0_#5E0A0A]">
              <strong className="text-sm font-bold text-[#375AA4] block">4. VIP Bloom</strong>
              <p className="text-[#5E0A0A]/80">6+ orders. VIP concierge, points-exclusive catalogue, and anniversary gifts.</p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
          <button type="button" onClick={onNavigateShop} className="btn-stamp btn-stamp-royal py-4 px-8 text-base cursor-pointer">
            <span>Explore Points-Exclusive Journals</span>
            <ArrowRight className="w-5 h-5" />
          </button>
          {onOpenAccount && (
            <button type="button" onClick={onOpenAccount} className="btn-stamp btn-stamp-secondary py-4 px-8 text-base cursor-pointer">
              <span>{currentUser ? "Open My Rewards & Offers" : "Sign In to View Balance"}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
