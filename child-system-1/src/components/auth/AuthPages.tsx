import React, { useState } from "react";
import { useStore } from "../../lib/store";
import { BrandSubmark } from "../brand/BrandLogo";
import {
  Lock,
  Mail,
  Key,
  ShieldCheck,
  AlertTriangle,
  Eye,
  EyeOff,
  ArrowRight,
  Shield,
  UserCheck,
} from "lucide-react";

interface AuthPagesProps {
  portal: "customer" | "manager";
  onSuccess: () => void;
  onSwitchPortal: (portal: "customer" | "manager") => void;
  returnUrl?: string;
}

export const AuthPages: React.FC<AuthPagesProps> = ({
  portal,
  onSuccess,
  onSwitchPortal,
  returnUrl = "/account",
}) => {
  const {
    login,
    recordLoginAttempt,
    triggerPasswordReset,
    verifyPasswordReset,
    addToast,
  } = useStore();

  const [tab, setTab] = useState<"login" | "signup" | "forgot">("login");
  const [email, setEmail] = useState(
    portal === "manager"
      ? "earl.rojas@poiseonpaper.ph"
      : "bea.cruz@gmail.com"
  );
  const [password, setPassword] = useState("Password123!@#");
  const [showPassword, setShowPassword] = useState(false);
  const [firstName, setFirstName] = useState("Bea");
  const [lastName, setLastName] = useState("Alonzo-Cruz");
  const [phone, setPhone] = useState("+63 917 555 4321");
  const [twoFactorCode, setTwoFactorCode] = useState("");
  const [showTwoFactor, setShowTwoFactor] = useState(false);

  // Security strikes & lockout
  const [errorMessage, setErrorMessage] = useState("");
  const [captchaRequired, setCaptchaRequired] = useState(false);
  const [captchaSolved, setCaptchaSolved] = useState(false);
  const [isLocked, setIsLocked] = useState(false);

  // Forgot password flow
  const [resetTokenInput, setResetTokenInput] = useState("");
  const [newPasswordInput, setNewPasswordInput] = useState("");
  const [resetSubmitted, setResetSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    if (captchaRequired && !captchaSolved) {
      setErrorMessage("Please complete the Cloudflare Turnstile verification.");
      return;
    }

    if (tab === "signup") {
      if (password.length < 8) {
        setErrorMessage("Password must be at least 8 characters.");
        return;
      }
      const newCustUser = {
        user_id: `usr_cust_${Date.now()}`,
        organization_id: 2 as const,
        email,
        full_name: `${firstName} ${lastName}`,
        phone,
        role: "customer" as const,
        is_active: true,
        is_banned: false,
        email_verified: true,
        two_factor_enabled: false,
        password_hash: "argon2id_hash",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      login(newCustUser);
      addToast({
        type: "success",
        title: "Account Created",
        message: "Welcome to Poise on Paper! 50 Petal Points awarded.",
      });
      onSuccess();
      return;
    }

    // Login validation
    const isMockValid = password.length >= 8;

    if (!isMockValid) {
      const strike = recordLoginAttempt(email, false);
      if (strike.locked) {
        setIsLocked(true);
        setErrorMessage("Account temporarily locked for 15 minutes due to repeated failed attempts.");
      } else {
        setCaptchaRequired(strike.requiresCaptcha);
        setErrorMessage(`Invalid credentials. ${strike.attemptsLeft} attempts remaining before temporary lockout.`);
      }
      return;
    }

    // Manager Safety PIN enforcement
    if (portal === "manager" && !showTwoFactor) {
      setShowTwoFactor(true);
      addToast({
        type: "info",
        title: "Verify Identity",
        message: "Enter your 6-digit safety PIN to access the console.",
      });
      return;
    }

    if (showTwoFactor && twoFactorCode !== "102305") {
      setErrorMessage("Invalid 6-digit safety PIN.");
      return;
    }

    recordLoginAttempt(email, true);

    const userObj = {
      user_id: portal === "manager" ? "usr_mgr_2" : "usr_cust_1",
      organization_id: 2 as const,
      email,
      full_name: portal === "manager" ? "Earl Ritche Rojas" : "Bea Alonzo-Cruz",
      role: portal === "manager" ? ("manager" as const) : ("customer" as const),
      is_active: true,
      is_banned: false,
      email_verified: true,
      two_factor_enabled: portal === "manager",
      password_hash: "argon2id_hash",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    login(userObj);
    addToast({
      type: "success",
      title: "Authenticated",
      message: portal === "manager" ? "Welcome back, Manager Earl Ritche Rojas." : "Signed in securely to your Paper Trail.",
    });
    onSuccess();
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = triggerPasswordReset(email);
    setResetSubmitted(true);
    if (res.token) {
      setResetTokenInput(res.token);
    }
  };

  const handleApplyReset = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPasswordInput.length < 8) {
      setErrorMessage("Password must be at least 8 characters.");
      return;
    }
    const ok = verifyPasswordReset(resetTokenInput, newPasswordInput);
    if (ok) {
      setTab("login");
      setResetSubmitted(false);
      setPassword(newPasswordInput);
      addToast({
        type: "success",
        title: "Password Updated",
        message: "Your password has been successfully reset. Please sign in.",
      });
    } else {
      setErrorMessage("Invalid or expired reset token.");
    }
  };

  const isBackstage = portal === "manager";

  return (
    <div className="min-h-screen bg-[#FEF5EE] flex flex-col justify-between py-10 px-4 font-lilex text-[#5E0A0A]">
      {/* Top Banner */}
      <div className="max-w-md mx-auto w-full text-center mb-6">
        <div className="inline-flex items-center gap-2 bg-[#FFF9C7] text-[#5E0A0A] border border-[#5E0A0A] rounded-full px-4 py-1 text-xs font-bold tracking-wider uppercase mb-4">
          <Shield className="w-3.5 h-3.5 text-[#375AA4]" />
          <span>256-Bit SSL Encrypted Atelier</span>
        </div>
        <div className="flex justify-center mb-2">
          <BrandSubmark size={44} />
        </div>
      </div>

      {/* Main Container styled like ana-tomy.ph customer login */}
      <div className="max-w-lg mx-auto w-full bg-[#FEF5EE] border-3 border-[#5E0A0A] rounded-3xl p-7 sm:p-9 shadow-[8px_8px_0_#5E0A0A] relative">
        <div className="text-center space-y-2 mb-6">
          <h1 className="font-heading text-2xl sm:text-3xl text-[#5E0A0A] tracking-wider leading-none">
            {isBackstage
              ? "Manager Console"
              : tab === "signup"
              ? "Create Account"
              : tab === "forgot"
              ? "Reset Password"
              : "Customer Login"}
          </h1>
          <p className="text-xs sm:text-sm text-[#5E0A0A]/80 font-sans">
            {isBackstage
              ? "Staff & Atelier Backstage Console"
              : tab === "signup"
              ? "Join Poise on Paper to earn Petal Points and track custom orders."
              : tab === "forgot"
              ? "Enter your email to receive a secure 15-minute reset token."
              : "Please enter your e-mail and password to access your Paper Trail:"}
          </p>
        </div>

        {/* FORGOT PASSWORD FORM */}
        {tab === "forgot" ? (
          <div className="space-y-4 text-xs">
            {!resetSubmitted ? (
              <form onSubmit={handleForgotSubmit} className="space-y-4">
                <div>
                  <label className="text-xs font-bold uppercase block mb-1">Account Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-xl p-3 text-sm font-bold text-[#5E0A0A] focus:outline-none focus:ring-2 focus:ring-[#375AA4]"
                  />
                </div>
                <button type="submit" className="w-full btn-stamp btn-stamp-royal py-3.5 text-sm">
                  Send Reset Link
                </button>
                <button
                  type="button"
                  onClick={() => setTab("login")}
                  className="w-full text-center text-[#375AA4] font-bold hover:underline block pt-2"
                >
                  ← Return to Sign In
                </button>
              </form>
            ) : (
              <form onSubmit={handleApplyReset} className="space-y-4">
                <div className="bg-[#C0E6FF] p-3 rounded-xl border border-[#5E0A0A] text-[#5E0A0A]">
                  ✓ Single-use token generated: <strong>{resetTokenInput}</strong> (Outbox Dispatched)
                </div>
                <div>
                  <label className="font-bold block mb-1">Reset Token</label>
                  <input
                    type="text"
                    required
                    value={resetTokenInput}
                    onChange={(e) => setResetTokenInput(e.target.value)}
                    className="w-full bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-xl p-3 text-sm font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">New Password</label>
                  <input
                    type="password"
                    required
                    placeholder="Enter 8+ character password"
                    value={newPasswordInput}
                    onChange={(e) => setNewPasswordInput(e.target.value)}
                    className="w-full bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-xl p-3 text-sm font-bold"
                  />
                </div>
                {errorMessage && <p className="text-xs text-[#5E0A0A] font-bold">{errorMessage}</p>}
                <button type="submit" className="w-full btn-stamp btn-stamp-oxblood py-3.5 text-sm">
                  Save New Password
                </button>
              </form>
            )}
          </div>
        ) : (
          /* LOGIN OR REGISTER FORM */
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            {errorMessage && (
              <div className="bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-xl p-3 text-xs text-[#5E0A0A] font-bold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 flex-shrink-0 text-[#5E0A0A]" />
                <span>{errorMessage}</span>
              </div>
            )}

            {tab === "signup" && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold uppercase block mb-1">First Name</label>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-xl p-3 text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase block mb-1">Last Name</label>
                  <input
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-xl p-3 text-sm font-bold"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="text-xs font-bold uppercase block mb-1">E-mail</label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3 top-3.5 text-[#5E0A0A]/60" />
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-xl pl-9 pr-3 py-2.5 text-sm font-bold text-[#5E0A0A] focus:outline-none focus:ring-2 focus:ring-[#375AA4]"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-bold uppercase">Password</label>
                {tab === "login" && (
                  <button
                    type="button"
                    onClick={() => setTab("forgot")}
                    className="text-xs text-[#375AA4] font-bold hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-3.5 text-[#5E0A0A]/60" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-xl pl-9 pr-10 py-2.5 text-sm font-bold text-[#5E0A0A] focus:outline-none focus:ring-2 focus:ring-[#375AA4]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3.5 text-[#5E0A0A]/60 hover:text-[#5E0A0A]"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Cloudflare Turnstile if triggered */}
            {captchaRequired && (
              <div className="bg-[#C0E6FF] border-2 border-[#5E0A0A] rounded-xl p-3 text-xs space-y-2">
                <div className="flex items-center justify-between font-bold">
                  <span>Security Check</span>
                  <ShieldCheck className="w-4 h-4 text-[#375AA4]" />
                </div>
                <label className="flex items-center gap-2 cursor-pointer font-bold">
                  <input
                    type="checkbox"
                    checked={captchaSolved}
                    onChange={(e) => setCaptchaSolved(e.target.checked)}
                    className="accent-[#375AA4] w-4 h-4"
                  />
                  <span>Verify you are human</span>
                </label>
              </div>
            )}

            {/* 2FA for Manager */}
            {showTwoFactor && (
              <div className="bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-xl p-3.5 space-y-2 text-xs">
                <div className="flex items-center gap-2 font-bold text-[#375AA4]">
                  <Key className="w-4 h-4" />
                  <span>6-Digit Safety PIN</span>
                </div>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="••••••"
                  value={twoFactorCode}
                  onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  className="w-full bg-[#FEF5EE] border-2 border-[#5E0A0A] rounded-xl p-2.5 text-center font-mono font-bold text-lg tracking-widest text-[#5E0A0A]"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={isLocked}
              className="w-full btn-stamp btn-stamp-oxblood py-3.5 text-sm font-bold flex items-center justify-center gap-2 uppercase tracking-wider"
            >
              <span>
                {showTwoFactor
                  ? "Confirm & Enter"
                  : tab === "signup"
                  ? "Create Account"
                  : "Sign In"}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {/* Toggle Login / Register */}
            <div className="text-center pt-3 border-t border-[#5E0A0A]/20">
              {tab === "login" ? (
                <p className="text-xs text-[#5E0A0A]/80 font-sans">
                  Don't have an account?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setTab("signup");
                      setErrorMessage("");
                    }}
                    className="text-[#375AA4] font-bold hover:underline"
                  >
                    Create one
                  </button>
                </p>
              ) : (
                <p className="text-xs text-[#5E0A0A]/80 font-sans">
                  Already have an account?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setTab("login");
                      setErrorMessage("");
                    }}
                    className="text-[#375AA4] font-bold hover:underline"
                  >
                    Sign in
                  </button>
                </p>
              )}
            </div>
          </form>
        )}

        {/* Discreet Switcher between Customer Store and Manager Earl */}
        <div className="mt-6 pt-4 border-t border-dashed border-[#5E0A0A]/30 text-center text-[11px]">
          {isBackstage ? (
            <button
              onClick={() => {
                onSwitchPortal("customer");
                setEmail("bea.cruz@gmail.com");
                setErrorMessage("");
                setShowTwoFactor(false);
              }}
              className="text-[#375AA4] font-bold hover:underline"
            >
              ← Return to Customer Storefront Login
            </button>
          ) : (
            null
          )}
        </div>
      </div>

      {/* Footer Info */}
      <div className="text-center text-xs text-[#5E0A0A]/60 mt-6 font-sans">
        Poise on Paper · Journaling Essentials · Manila Studio
      </div>
    </div>
  );
};
