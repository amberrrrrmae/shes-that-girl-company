import React, { useState } from "react";
import { BrandSubmark } from "../brand/BrandLogo";
import { Lock, ArrowRight, ShieldCheck, CheckCircle2 } from "lucide-react";

interface StaffInviteSetupPageProps {
  token?: string;
  onSuccess: () => void;
}

export const StaffInviteSetupPage: React.FC<StaffInviteSetupPageProps> = ({ token: tokenProp, onSuccess }) => {
  const token = tokenProp || new URLSearchParams(window.location.search).get("token") || "";
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isDone, setIsDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    if (password.length < 12) {
      setErrorMessage("Staff passwords must be at least 12 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/staff/auth/accept-invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || "Failed to setup staff account.");
        setLoading(false);
        return;
      }

      setIsDone(true);
    } catch {
      setErrorMessage("Network error during password setup.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#2A211F] text-[#FEF5EE] flex flex-col justify-between py-12 px-4 font-lilex">
      <div className="max-w-md mx-auto w-full text-center mb-6">
        <div className="flex justify-center mb-3">
          <BrandSubmark theme="cream" size={48} />
        </div>
        <h1 className="font-heading text-3xl text-[#FEF5EE]">
          Staff Account Setup
        </h1>
        <p className="text-xs text-[#FEF5EE]/70 font-sans mt-1">
          Set your personal credentials to activate your Poise on Paper atelier account.
        </p>
      </div>

      <div className="max-w-md mx-auto w-full bg-[#3D312E] border-2 border-[#5E0A0A] rounded-3xl p-7 shadow-xl">
        {isDone ? (
          <div className="text-center space-y-4 py-4">
            <CheckCircle2 className="w-12 h-12 text-[#C0E6FF] mx-auto" />
            <h2 className="font-heading text-2xl text-[#FFF9C7]">Account Activated</h2>
            <p className="text-xs text-[#FEF5EE]/80 font-sans">
              Your staff credentials have been securely stored. You may now authenticate into the backstage console.
            </p>
            <button
              onClick={onSuccess}
              className="w-full bg-[#5E0A0A] hover:bg-[#7A1010] text-[#FFF9C7] py-3 rounded-xl font-bold uppercase text-xs"
            >
              Proceed to Staff Login →
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {errorMessage && (
              <div className="p-3 bg-[#5E0A0A] text-[#FFF9C7] rounded-xl text-xs font-bold border border-[#FFF9C7]/30">
                {errorMessage}
              </div>
            )}

            <div>
              <label className="text-xs font-bold uppercase tracking-wider block mb-1 text-[#FFF9C7]">
                New Password (Minimum 12 Characters)
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-3.5 text-[#FEF5EE]/50" />
                <input
                  type="password"
                  required
                  minLength={12}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••••••"
                  className="w-full bg-[#2A211F] border border-[#FEF5EE]/20 rounded-xl pl-9 pr-3 py-2.5 text-sm font-bold text-[#FEF5EE] focus:outline-none focus:ring-2 focus:ring-[#FFF9C7]"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider block mb-1 text-[#FFF9C7]">
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-3.5 text-[#FEF5EE]/50" />
                <input
                  type="password"
                  required
                  minLength={12}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••••••••••"
                  className="w-full bg-[#2A211F] border border-[#FEF5EE]/20 rounded-xl pl-9 pr-3 py-2.5 text-sm font-bold text-[#FEF5EE] focus:outline-none focus:ring-2 focus:ring-[#FFF9C7]"
                />
              </div>
            </div>

            <div className="text-[11px] text-[#FEF5EE]/60 font-sans flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#FFF9C7]" />
              <span>Passwords are hashed server-side with Argon2id / Bcrypt (Cost 12+).</span>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#5E0A0A] hover:bg-[#7A1010] text-[#FFF9C7] py-3.5 rounded-2xl text-sm font-bold uppercase tracking-wider flex items-center justify-center gap-2"
            >
              <span>{loading ? "Activating..." : "Set Password & Activate"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}
      </div>

      <div className="text-center text-[11px] text-[#FEF5EE]/40">
        Poise on Paper Atelier · Secure Staff Provisioning
      </div>
    </div>
  );
};
