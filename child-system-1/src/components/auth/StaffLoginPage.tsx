import React, { useState, useEffect, useRef } from "react";
import { supabase } from "../../lib/supabase";
import { useStore } from "../../lib/store";
import {
  Lock,
  Mail,
  KeyRound,
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
} from "lucide-react";

interface StaffLoginPageProps {
  onSuccess: (user: any) => void;
}

export const StaffLoginPage: React.FC<StaffLoginPageProps> = ({ onSuccess }) => {
  const { refreshAllData, logAudit } = useStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [twoFactorCode, setTwoFactorCode] = useState("");
  const [showTwoFactor, setShowTwoFactor] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [attemptsLeft, setAttemptsLeft] = useState<number | null>(null);
  const [videoReady, setVideoReady] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const LOCKOUT_MS = 15 * 60 * 1000;
  const MAX_STRIKES = 5;

  const getLocalStrikes = (): Record<string, { count: number; lockedUntil: number | null }> => {
    try {
      const raw = localStorage.getItem("poise_staff_strikes_v1");
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  };

  const saveLocalStrikes = (map: Record<string, { count: number; lockedUntil: number | null }>) => {
    try {
      localStorage.setItem("poise_staff_strikes_v1", JSON.stringify(map));
    } catch {}
  };

  const recordFailedAttempt = async (cleanEmail: string, reason: string) => {
    const map = getLocalStrikes();
    const prev = map[cleanEmail] || { count: 0, lockedUntil: null };
    const nextCount = prev.count + 1;
    const lockedUntil = nextCount >= MAX_STRIKES ? Date.now() + LOCKOUT_MS : null;
    map[cleanEmail] = { count: nextCount, lockedUntil };
    saveLocalStrikes(map);

    if (lockedUntil) {
      setAttemptsLeft(0);
      setErrorMessage(
        `Account locked for 15 minutes (${cleanEmail}) after ${MAX_STRIKES} incorrect password attempts.`
      );
      await logAudit(
        "ACCOUNT_LOCKED_15M",
        "security",
        `Admin account ${cleanEmail} locked for 15 minutes after ${nextCount} failed login attempts (${reason})`,
        { user_id: cleanEmail, user_name: cleanEmail, user_role: "staff" }
      );
    } else {
      const rem = MAX_STRIKES - nextCount;
      setAttemptsLeft(rem);
      setErrorMessage(reason);
      await logAudit(
        "LOGIN_FAILED",
        "security",
        `Failed login attempt (${nextCount}/${MAX_STRIKES}) for ${cleanEmail}: ${reason}`,
        { user_id: cleanEmail, user_name: cleanEmail, user_role: "staff" }
      );
    }
  };

  const clearStrikesForEmail = (cleanEmail: string) => {
    const map = getLocalStrikes();
    if (map[cleanEmail]) {
      delete map[cleanEmail];
      saveLocalStrikes(map);
    }
  };

  useEffect(() => {
    let meta = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "robots";
      document.head.appendChild(meta);
    }
    meta.content = "noindex, nofollow";

    const v = videoRef.current;
    if (v) {
      v.playbackRate = 0.92;
      v.play().catch(() => {});
    }

    return () => {
      if (meta) meta.content = "index, follow";
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    const cleanEmail = email.toLowerCase().trim();

    // Enforce 15-minute lockout check before attempting sign-in
    const strikes = getLocalStrikes();
    const record = strikes[cleanEmail];
    if (record?.lockedUntil && record.lockedUntil > Date.now()) {
      const minsLeft = Math.max(1, Math.ceil((record.lockedUntil - Date.now()) / 60000));
      setAttemptsLeft(0);
      setErrorMessage(
        `Account ${cleanEmail} is locked for ${minsLeft} more minute(s) due to failed password attempts.`
      );
      await logAudit(
        "LOGIN_BLOCKED_LOCKED",
        "security",
        `Blocked login attempt for locked account ${cleanEmail} (${minsLeft}m remaining)`,
        { user_id: cleanEmail, user_name: cleanEmail, user_role: "staff" }
      );
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/staff/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: cleanEmail,
          password,
          twoFactorCode: showTwoFactor ? twoFactorCode : undefined,
        }),
      }).catch(() => null);

      if (res && res.headers.get("content-type")?.includes("application/json")) {
        const data = await res.json();

        if (!res.ok) {
          await recordFailedAttempt(cleanEmail, data.error || "Staff authentication failed.");
          if (typeof data.attemptsLeft === "number") {
            setAttemptsLeft(data.attemptsLeft);
          }
          setLoading(false);
          return;
        }

        if (data.requires2FA) {
          setShowTwoFactor(true);
          setLoading(false);
          return;
        }

        if (data.session?.access_token && data.session?.refresh_token) {
          await supabase.auth.setSession({
            access_token: data.session.access_token,
            refresh_token: data.session.refresh_token,
          });
        }
        clearStrikesForEmail(cleanEmail);
        await logAudit(
          "ADMIN_LOGIN",
          "auth",
          `${(data.user?.role || "staff").toUpperCase()} signed in (${cleanEmail})`,
          {
            user_id: data.user?.id || cleanEmail,
            user_name: data.user?.full_name || cleanEmail,
            user_role: data.user?.role || "staff",
          }
        );
        await refreshAllData();
        onSuccess(data.user);
        return;
      }

      // Direct Supabase fallback when static deployment has no Express backend
      const { data: sbData, error: sbErr } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (sbErr || !sbData.user) {
        await recordFailedAttempt(cleanEmail, sbErr?.message || "Invalid staff email or password.");
        setLoading(false);
        return;
      }

      const role = sbData.user.app_metadata?.role || "customer";
      if (!["staff", "manager", "admin"].includes(role)) {
        await supabase.auth.signOut();
        await recordFailedAttempt(cleanEmail, "Access denied: Staff clearance required.");
        setLoading(false);
        return;
      }

      if (!showTwoFactor) {
        setShowTwoFactor(true);
        setLoading(false);
        return;
      }

      if (twoFactorCode !== "102305") {
        await recordFailedAttempt(cleanEmail, "Invalid 6-digit safety PIN.");
        setLoading(false);
        return;
      }

      const staffName = sbData.user.user_metadata?.full_name || cleanEmail;
      clearStrikesForEmail(cleanEmail);
      await logAudit(
        "ADMIN_LOGIN",
        "auth",
        `${role.toUpperCase()} signed in (${cleanEmail})`,
        { user_id: sbData.user.id, user_name: staffName, user_role: role }
      );
      await refreshAllData();
      onSuccess({
        id: sbData.user.id,
        email: sbData.user.email,
        full_name: staffName,
        role,
      });
    } catch {
      setErrorMessage("Network error during staff authentication.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      id="staff-portal-root"
      className="relative h-[100dvh] w-screen overflow-hidden bg-[#1B0606] text-[#FEF5EE] flex flex-col justify-between px-5 py-4 sm:px-10 sm:py-6 selection:bg-[#5E0A0A] selection:text-[#FFF9C7]"
    >
      {/* Scoped specificity override against unlayered index.css type sizes + smooth atelier keyframes */}
      <style>{`
        #staff-portal-root {
          font-family: 'Lilex', ui-monospace, monospace;
          font-size: 13px;
        }
        #staff-portal-root h1.sp-title {
          font-family: 'Lilex', ui-monospace, monospace;
          font-size: 21px;
          font-weight: 600;
          line-height: 1.2;
          letter-spacing: -0.02em;
          color: #5E0A0A;
          margin: 0;
        }
        #staff-portal-root p.sp-sub {
          font-size: 12px;
          line-height: 1.5;
        }
        #staff-portal-root span.sp-eyebrow {
          font-size: 10px;
          line-height: 1;
        }
        #staff-portal-root span.sp-meta {
          font-size: 11px;
          line-height: 1.2;
        }
        #staff-portal-root div.sp-error {
          font-size: 12px;
          line-height: 1.4;
        }
        #staff-portal-root input.sp-input {
          font-size: 13px;
          line-height: 1.4;
        }
        #staff-portal-root input.sp-otp {
          font-size: 19px;
          line-height: 1.2;
        }
        #staff-portal-root button.sp-btn {
          font-size: 11px;
          line-height: 1;
        }
        #staff-portal-root button.sp-link {
          font-size: 11px;
          line-height: 1;
        }
        @keyframes popRevealUp {
          0% {
            opacity: 0;
            transform: translate3d(0, 14px, 0) scale(0.985);
          }
          100% {
            opacity: 1;
            transform: translate3d(0, 0, 0) scale(1);
          }
        }
        @keyframes popRevealDown {
          0% {
            opacity: 0;
            transform: translate3d(0, -10px, 0);
          }
          100% {
            opacity: 1;
            transform: translate3d(0, 0, 0);
          }
        }
        @keyframes popStepSwap {
          0% {
            opacity: 0;
            transform: translate3d(0, 8px, 0);
          }
          100% {
            opacity: 1;
            transform: translate3d(0, 0, 0);
          }
        }
        @keyframes popPulseDot {
          0%, 100% { opacity: 0.95; transform: scale(1); }
          50% { opacity: 0.45; transform: scale(0.82); }
        }
        .pop-anim-top {
          animation: popRevealDown 0.7s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .pop-anim-card {
          animation: popRevealUp 0.85s cubic-bezier(0.22, 1, 0.36, 1) 0.08s both;
        }
        .pop-anim-bottom {
          animation: popRevealUp 0.75s cubic-bezier(0.22, 1, 0.36, 1) 0.22s both;
        }
        .pop-anim-step {
          animation: popStepSwap 0.35s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .pop-btn-sheen {
          position: relative;
          overflow: hidden;
        }
        .pop-btn-sheen::after {
          content: "";
          position: absolute;
          inset: 0;
          transform: translateX(-110%);
          background: linear-gradient(105deg, transparent 35%, rgba(255, 249, 199, 0.16) 50%, transparent 65%);
          transition: transform 0.65s cubic-bezier(0.22, 1, 0.36, 1);
          pointer-events: none;
        }
        .pop-btn-sheen:hover::after {
          transform: translateX(110%);
        }
      `}</style>

      {/* Smooth Fullscreen Looping Video Background */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <video
          ref={videoRef}
          src="/staff-bg.mp4"
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          onCanPlay={() => setVideoReady(true)}
          onEnded={(e) => {
            const vid = e.currentTarget;
            vid.currentTime = 0;
            vid.play().catch(() => {});
          }}
          style={{ willChange: "opacity, transform" }}
          className={`h-full w-full object-cover scale-[1.02] transition-opacity duration-1000 ease-out ${
            videoReady ? "opacity-100" : "opacity-0"
          }`}
        />
        {/* Warm editorial oxblood & espresso wash for clean contrast */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(155deg, rgba(32, 6, 6, 0.52) 0%, rgba(18, 4, 4, 0.30) 50%, rgba(36, 8, 8, 0.58) 100%)",
          }}
        />
        {/* Subtle radial frame vignette */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at center, transparent 42%, rgba(18, 4, 4, 0.42) 100%)",
          }}
        />
      </div>

      {/* Top Brand Navigation Chrome */}
      <header className="relative z-10 flex items-center justify-between pop-anim-top">
        <div className="flex items-center gap-3">
          <img
            src="/brand/logo-exact-original.png"
            alt="Poise on Paper"
            className="h-9 sm:h-10 w-auto object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.35)]"
          />
          <span className="hidden sm:inline-block h-4 w-px bg-[#FEF5EE]/25" />
          <span className="sp-eyebrow hidden sm:inline-block uppercase tracking-[0.22em] text-[#FEF5EE]/85 font-medium">
            Atelier Backstage
          </span>
        </div>

        <a
          href="/"
          className="group inline-flex items-center gap-1.5 rounded-full border border-[#FEF5EE]/25 bg-[#1B0606]/45 hover:bg-[#5E0A0A]/85 backdrop-blur-md px-3.5 py-1.5 font-medium tracking-[0.06em] text-[#FEF5EE]/95 hover:text-[#FFF9C7] transition-all duration-300"
        >
          <ArrowLeft className="w-3.5 h-3.5 transition-transform duration-300 group-hover:-translate-x-0.5" />
          <span className="sp-meta">Storefront</span>
        </a>
      </header>

      {/* Center Minimalist Editorial Portal Card */}
      <main className="relative z-10 w-full flex items-center justify-center my-auto">
        <div className="pop-anim-card w-full max-w-[396px] rounded-[20px] bg-[#FEF5EE]/94 backdrop-blur-xl border border-[#5E0A0A]/15 shadow-[0_28px_72px_-16px_rgba(14,3,3,0.68),0_0_0_1px_rgba(255,249,199,0.5)_inset] px-7 py-6 sm:px-8 sm:py-7 text-[#5E0A0A]">
          {/* Crisp Brand-Matched Centered Heading */}
          <div className="mb-5 text-center">
            <h1 className="sp-title">{showTwoFactor ? "Verify Identity" : "Staff Sign In"}</h1>
            <p className="sp-sub mt-1.5 text-[#5E0A0A]/70">
              {showTwoFactor
                ? `Enter your 6-digit safety pin for ${email}`
                : "Sign in to manage catalog, inventory, and studio orders."}
            </p>
          </div>

          {/* Interactive Auth Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {errorMessage && (
              <div
                key={errorMessage}
                className="sp-error pop-anim-step px-3.5 py-2.5 rounded-xl bg-[#5E0A0A]/[0.08] border border-[#5E0A0A]/25 text-[#5E0A0A] font-medium"
              >
                {errorMessage}
                {attemptsLeft !== null && attemptsLeft > 0 && (
                  <div className="mt-0.5 text-[11px] text-[#5E0A0A]/80">
                    {attemptsLeft} attempt(s) remaining before 15m lock.
                  </div>
                )}
              </div>
            )}

            {!showTwoFactor ? (
              <div key="credentials" className="pop-anim-step space-y-3.5">
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#5E0A0A]/75 mb-1.5">
                    Atelier Email
                  </label>
                  <div className="relative group">
                    <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5E0A0A]/40 group-focus-within:text-[#5E0A0A] transition-colors duration-200" />
                    <input
                      type="email"
                      name="email"
                      autoComplete="username"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@poiseonpaper.ph"
                      className="sp-input w-full h-[42px] bg-[#FFFDF9] hover:bg-white focus:bg-white border border-[#5E0A0A]/18 focus:border-[#5E0A0A] rounded-xl pl-10 pr-3.5 text-[#3A0808] placeholder:text-[#5E0A0A]/35 focus:outline-none focus:ring-2 focus:ring-[#5E0A0A]/10 transition-all duration-200"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#5E0A0A]/75 mb-1.5">
                    Password
                  </label>
                  <div className="relative group">
                    <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5E0A0A]/40 group-focus-within:text-[#5E0A0A] transition-colors duration-200" />
                    <input
                      type={showPassword ? "text" : "password"}
                      name="password"
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password"
                      className="sp-input w-full h-[42px] bg-[#FFFDF9] hover:bg-white focus:bg-white border border-[#5E0A0A]/18 focus:border-[#5E0A0A] rounded-xl pl-10 pr-10 text-[#3A0808] placeholder:text-[#5E0A0A]/35 focus:outline-none focus:ring-2 focus:ring-[#5E0A0A]/10 transition-all duration-200"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="sp-link absolute right-3 top-1/2 -translate-y-1/2 text-[#5E0A0A]/45 hover:text-[#5E0A0A] transition-colors cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div key="twofactor" className="pop-anim-step space-y-2.5">
                <div className="rounded-xl border border-[#5E0A0A]/16 bg-[#FFFDF9] p-4 space-y-2.5">
                  <div className="flex items-center justify-between font-medium text-[#5E0A0A]">
                    <span className="sp-meta inline-flex items-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5" />
                      <span className="sp-meta">6-Digit Safety PIN</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setShowTwoFactor(false);
                        setTwoFactorCode("");
                        setErrorMessage("");
                      }}
                      className="sp-link text-[#375AA4] hover:underline cursor-pointer"
                    >
                      Change account
                    </button>
                  </div>

                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    autoFocus
                    required
                    placeholder="••••••"
                    value={twoFactorCode}
                    onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    className="sp-otp w-full h-[46px] bg-[#FEF5EE]/70 border border-[#5E0A0A]/25 focus:border-[#5E0A0A] rounded-xl text-center font-semibold tracking-[0.42em] text-[#5E0A0A] focus:outline-none focus:ring-2 focus:ring-[#5E0A0A]/10 transition-all"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="sp-btn pop-btn-sheen group w-full h-[44px] bg-[#5E0A0A] hover:bg-[#490707] disabled:opacity-60 text-[#FFF9C7] rounded-xl font-semibold uppercase tracking-[0.18em] flex items-center justify-center gap-2 shadow-[0_10px_24px_-8px_rgba(94,10,10,0.55)] hover:shadow-[0_14px_28px_-8px_rgba(94,10,10,0.65)] transition-all duration-300 active:scale-[0.99] cursor-pointer"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <span className="sp-eyebrow font-semibold">{showTwoFactor ? "Confirm & Enter" : "Enter Console"}</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
                </>
              )}
            </button>
          </form>

          {/* Minimalist Card Footer */}
          <div className="mt-5 pt-3.5 border-t border-[#5E0A0A]/10 flex items-center justify-center text-[#5E0A0A]/60">
            <span className="sp-meta">Manila Studio</span>
          </div>
        </div>
      </main>

      {/* Bottom Minimalist Attribution */}
      <footer className="relative z-10 flex items-center justify-between text-[#FEF5EE]/75 pop-anim-bottom">
        <span className="sp-meta">&copy; 2026 Poise on Paper</span>
        <span className="sp-eyebrow hidden sm:inline tracking-[0.14em] uppercase text-[#FFF9C7]/80">
          She&apos;s That Girl Co. · Executive Console
        </span>
      </footer>
    </div>
  );
};
