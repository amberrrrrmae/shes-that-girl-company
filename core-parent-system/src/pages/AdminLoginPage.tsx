import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock, Eye, EyeOff, ArrowRight, ArrowLeft, ShieldAlert, CheckCircle2, KeyRound } from 'lucide-react';
import {
  PrimaryCrestLogo,
  MonogramGLogo,
  OrnateCornerFrame,
} from '../components/BrandLogos';
import { SafetyPinModal } from '../components/admin/SafetyPinModal';
import { recordAuthEvent, setAdminSession } from '../data/adminStore';

const MAX_ATTEMPTS = 3;
const LOCK_DURATION_MS = 5 * 60 * 60 * 1000; // 5 hours
const ATTEMPTS_KEY = 'stg_admin_attempts_v2';
const LOCK_UNTIL_KEY = 'stg_admin_lock_until_v2';

const ADMIN_EMAIL = String(import.meta.env.VITE_SUPERADMIN_EMAIL || '').trim().toLowerCase();
const ADMIN_PASS = String(import.meta.env.VITE_SUPERADMIN_PASSWORD || '');
const SUPERADMIN_CREDENTIALS = [
  ...(ADMIN_EMAIL && ADMIN_PASS ? [{ email: ADMIN_EMAIL, pass: ADMIN_PASS }] : []),
];

function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return [hrs, mins, secs].map((n) => String(n).padStart(2, '0')).join(':');
}

export const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [pinOverrideOpen, setPinOverrideOpen] = useState(false);

  // Clear legacy v1 lock key so user can sign in cleanly now
  useEffect(() => {
    localStorage.removeItem('stg_admin_attempts');
    localStorage.removeItem('stg_admin_lock_until');
  }, []);

  const [attempts, setAttempts] = useState<number>(() => {
    const saved = Number(localStorage.getItem(ATTEMPTS_KEY) || '0');
    return Number.isFinite(saved) ? saved : 0;
  });

  const [lockUntil, setLockUntil] = useState<number>(() => {
    const saved = Number(localStorage.getItem(LOCK_UNTIL_KEY) || '0');
    return Number.isFinite(saved) ? saved : 0;
  });

  const [now, setNow] = useState<number>(() => Date.now());
  const [errorMsg, setErrorMsg] = useState('');
  const [shakeKey, setShakeKey] = useState(0);
  const [unlocked, setUnlocked] = useState(false);

  const remainingMs = Math.max(0, lockUntil - now);
  const isLocked = remainingMs > 0;
  const lockProgress = isLocked ? Math.min(100, (remainingMs / LOCK_DURATION_MS) * 100) : 0;

  useEffect(() => {
    if (!lockUntil) return;
    const tick = () => {
      const current = Date.now();
      setNow(current);
      if (current >= lockUntil) {
        setLockUntil(0);
        setAttempts(0);
        localStorage.removeItem(LOCK_UNTIL_KEY);
        localStorage.removeItem(ATTEMPTS_KEY);
        setErrorMsg('');
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [lockUntil]);

  const handleOverrideUnlock = () => {
    setLockUntil(0);
    setAttempts(0);
    localStorage.removeItem(LOCK_UNTIL_KEY);
    localStorage.removeItem(ATTEMPTS_KEY);
    setErrorMsg('');
    setPinOverrideOpen(false);
    recordAuthEvent(
      {
        email: email.trim().toLowerCase() || ADMIN_EMAIL,
        org: "She's That Girl Co.",
        status: 'Success',
        reason: 'Safety PIN override unlocked terminal',
      },
      'Lockout Overridden',
      'Superadmin unlocked terminal with Safety PIN'
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isLocked || unlocked) return;

    const cleanEmail = email.trim().toLowerCase();
    const matched = SUPERADMIN_CREDENTIALS.some(
      (c) => c.email === cleanEmail && c.pass === password
    );
    if (matched) {
      localStorage.removeItem(ATTEMPTS_KEY);
      localStorage.removeItem(LOCK_UNTIL_KEY);
      setAttempts(0);
      setErrorMsg('');
      setAdminSession(cleanEmail);
      recordAuthEvent(
        {
          email: cleanEmail,
          org: "She's That Girl Co.",
          status: 'Success',
          reason: 'Executive Superadmin authenticated',
        },
        'Session Started',
        'Superadmin logged into House Administration portal'
      );
      setUnlocked(true);
      window.setTimeout(() => {
        navigate('/house-admin/dashboard');
      }, 750);
      return;
    }

    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);
    localStorage.setItem(ATTEMPTS_KEY, String(nextAttempts));
    setShakeKey((k) => k + 1);

    if (nextAttempts >= MAX_ATTEMPTS) {
      const until = Date.now() + LOCK_DURATION_MS;
      setLockUntil(until);
      setNow(Date.now());
      localStorage.setItem(LOCK_UNTIL_KEY, String(until));
      recordAuthEvent(
        {
          email: cleanEmail || 'unknown',
          org: "She's That Girl Co.",
          status: 'Locked Out',
          reason: '3 consecutive failed passkeys — 5-hour lockout triggered',
        },
        'Account Locked Out',
        `Locked ${cleanEmail || 'unknown'} for 5 hours after 3 failed attempts`
      );
      setErrorMsg('Maximum sign-in attempts reached. Access locked for 5 hours.');
    } else {
      const left = MAX_ATTEMPTS - nextAttempts;
      recordAuthEvent({
        email: cleanEmail || 'unknown',
        org: "She's That Girl Co.",
        status: 'Failed',
        reason: `Invalid passkey (attempt ${nextAttempts} of ${MAX_ATTEMPTS})`,
      });
      setErrorMsg(
        `Invalid credentials. ${left} ${left === 1 ? 'attempt' : 'attempts'} remaining before 5-hour lock.`
      );
    }
  };

  return (
    <div className="relative grid h-screen w-screen overflow-hidden grid-cols-1 lg:grid-cols-12 bg-[#FFF6F2] text-[#2A1216]">
      {/* LEFT PANEL: Deep Espresso & Crimson Crest Showcase */}
      <motion.aside
        initial={{ opacity: 0, x: -24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.65, ease: 'easeOut' }}
        className="relative hidden lg:flex lg:col-span-6 flex-col items-center justify-between bg-[#2A1216] text-[#FFF1EC] p-6 xl:p-8 overflow-hidden"
      >
        <OrnateCornerFrame color="#FFDCE8" />

        <motion.div
          animate={{ scale: [1, 1.08, 1], opacity: [0.35, 0.5, 0.35] }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-[#AF1718]/40 blur-3xl"
        />
        <motion.div
          animate={{ scale: [1.06, 0.96, 1.06], opacity: [0.18, 0.3, 0.18] }}
          transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-[#FFDCE8]/20 blur-3xl"
        />

        <div className="relative z-10 flex items-center gap-2 rounded-full border border-[#FFDCE8]/25 bg-[#38181D]/80 px-4 py-1 text-[10px] font-subheading tracking-[0.26em] text-[#FFDCE8]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#FFDCE8] animate-pulse" />
          <span>She's That Girl Co. · Internal</span>
        </div>

        <div className="relative z-10 flex items-center justify-center">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 48, repeat: Infinity, ease: 'linear' }}
            className="absolute h-[320px] w-[320px] xl:h-[360px] xl:w-[360px] rounded-full border border-dashed border-[#FFDCE8]/15"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.75, delay: 0.15 }}
          >
            <PrimaryCrestLogo
              className="w-68 xl:w-84 h-auto drop-shadow-2xl"
              color="#FFF1EC"
              accentColor="#FFDCE8"
            />
          </motion.div>
        </div>

        <div className="relative z-10 flex items-center gap-3 text-xs text-[#FFDCE8]/80">
          <MonogramGLogo className="w-5 h-5" color="#FFF1EC" accentColor="#FFDCE8" />
          <span className="font-subheading text-[10px] tracking-[0.22em]">
            Poise on Paper · Allure · Fitte
          </span>
        </div>
      </motion.aside>

      {/* RIGHT PANEL: Restricted Access Form (Zero Scroll, Fits 720p/768p cleanly) */}
      <main className="relative lg:col-span-6 flex h-full flex-col items-center justify-center bg-[#FFF6F2] grain-overlay px-5 sm:px-8 py-3">
        <OrnateCornerFrame color="#AF1718" className="lg:hidden" />

        <div className="relative z-10 w-full max-w-md space-y-2.5">
          {/* Mobile Crest Header */}
          <div className="flex lg:hidden justify-center">
            <PrimaryCrestLogo className="w-40 h-auto" />
          </div>

          {/* RESTRICTED ACCESS Top Header (Centered) */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="flex items-center justify-center border-b border-[#AF1718]/20 pb-2"
          >
            <div className="inline-flex items-center gap-2 rounded-full bg-[#AF1718] px-4 py-1 text-[10px] font-subheading tracking-[0.24em] text-[#FFF1EC] shadow-xs">
              <Lock className="w-3 h-3" />
              <span>Restricted Access</span>
            </div>
          </motion.div>

          {/* 5-HOUR LOCKOUT TIMER BANNER — Positioned Right Ahead of Login */}
          <AnimatePresence>
            {isLocked && (
              <motion.div
                initial={{ opacity: 0, y: -8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.97 }}
                transition={{ duration: 0.25 }}
                className="overflow-hidden rounded-2xl border border-[#AF1718]/40 bg-[#FFDCE8] p-3 shadow-md"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#AF1718] text-[#FFF1EC]">
                      <ShieldAlert className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="font-subheading text-[9px] tracking-[0.2em] text-[#AF1718]">
                        Terminal Locked
                      </div>
                      <p className="text-[11px] text-[#2A1216]/85">
                        Too many failed attempts. Retry in:
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-heading text-xl font-bold tabular-nums text-[#AF1718]">
                      {formatCountdown(remainingMs)}
                    </div>
                    <button
                      type="button"
                      onClick={() => setPinOverrideOpen(true)}
                      className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#AF1718] underline cursor-pointer"
                    >
                      <KeyRound className="w-2.5 h-2.5" />
                      <span>Safety PIN Override</span>
                    </button>
                  </div>
                </div>
                <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-[#AF1718]/15">
                  <div
                    className="h-full bg-[#AF1718] transition-all duration-1000"
                    style={{ width: `${lockProgress}%` }}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Main Login Card */}
          <motion.div
            key={shakeKey}
            initial={{ opacity: 0, y: 14 }}
            animate={
              shakeKey > 0
                ? { opacity: 1, y: 0, x: [0, -8, 8, -6, 6, 0] }
                : { opacity: 1, y: 0 }
            }
            transition={{ duration: shakeKey > 0 ? 0.38 : 0.45 }}
            className="rounded-3xl border border-[#AF1718]/20 bg-[#FFFBF8] p-5 sm:p-6 shadow-xl"
          >
            <div className="flex items-center gap-3.5 mb-3.5">
              <MonogramGLogo className="w-14 h-14 shrink-0" />
              <div>
                <h1 className="font-heading text-2xl sm:text-[1.65rem] font-bold leading-tight text-[#2A1216]">
                  House Administration
                </h1>
                <p className="mt-0.5 text-xs text-[#2A1216]/70 leading-snug">
                  Authorized personnel only. Sign in to access the superadmin dashboard.
                </p>
              </div>
            </div>

            {unlocked ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="py-6 text-center space-y-2"
              >
                <CheckCircle2 className="w-9 h-9 text-[#AF1718] mx-auto" />
                <p className="font-heading text-2xl font-semibold text-[#2A1216]">
                  Access granted
                </p>
                <p className="text-xs text-[#2A1216]/70">
                  Entering Executive Superadmin Portal…
                </p>
              </motion.div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3">
                <div>
                  <label
                    htmlFor="admin-email"
                    className="block font-subheading text-[10px] tracking-[0.2em] text-[#2A1216]/75 mb-1"
                  >
                    Executive Email
                  </label>
                  <input
                    id="admin-email"
                    type="email"
                    required
                    disabled={isLocked}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@shesthatgirlco.com"
                    className="w-full rounded-xl border border-[#AF1718]/25 bg-white px-3.5 py-2 text-sm text-[#2A1216] placeholder:text-[#2A1216]/35 focus:border-[#AF1718] focus:outline-none disabled:bg-[#FFDCE8]/30 disabled:cursor-not-allowed transition"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-password"
                    className="block font-subheading text-[10px] tracking-[0.2em] text-[#2A1216]/75 mb-1"
                  >
                    Passkey
                  </label>
                  <div className="relative">
                    <input
                      id="admin-password"
                      type={showPass ? 'text' : 'password'}
                      required
                      disabled={isLocked}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full rounded-xl border border-[#AF1718]/25 bg-white px-3.5 py-2 pr-10 text-sm text-[#2A1216] placeholder:text-[#2A1216]/35 focus:border-[#AF1718] focus:outline-none disabled:bg-[#FFDCE8]/30 disabled:cursor-not-allowed transition"
                    />
                    <button
                      type="button"
                      disabled={isLocked}
                      onClick={() => setShowPass((v) => !v)}
                      aria-label={showPass ? 'Hide passkey' : 'Show passkey'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#2A1216]/55 hover:text-[#AF1718] cursor-pointer disabled:opacity-40"
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-0.5">
                  <div className="flex items-center gap-1.5" aria-label="Attempts used">
                    {[0, 1, 2].map((idx) => (
                      <span
                        key={idx}
                        className={`h-1.5 w-6 rounded-full transition-colors ${
                          idx < attempts ? 'bg-[#AF1718]' : 'bg-[#FFDCE8]'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] font-medium text-[#2A1216]/65">
                    {isLocked
                      ? '0 of 3 remaining'
                      : `${MAX_ATTEMPTS - attempts} of ${MAX_ATTEMPTS} remaining`}
                  </span>
                </div>

                {errorMsg && !isLocked && (
                  <motion.p
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="rounded-xl border border-[#AF1718]/25 bg-[#FFDCE8]/65 px-3 py-1.5 text-xs font-medium text-[#AF1718]"
                  >
                    {errorMsg}
                  </motion.p>
                )}

                <motion.button
                  type="submit"
                  disabled={isLocked}
                  whileHover={!isLocked ? { scale: 1.015 } : undefined}
                  whileTap={!isLocked ? { scale: 0.985 } : undefined}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#AF1718] px-6 py-2.5 text-xs font-subheading tracking-[0.2em] text-[#FFF1EC] shadow-md hover:bg-[#8E1213] disabled:bg-[#2A1216]/30 disabled:cursor-not-allowed transition cursor-pointer"
                >
                  <span>{isLocked ? 'Locked for 5 Hours' : 'Enter Portal'}</span>
                  {!isLocked && <ArrowRight className="w-3.5 h-3.5" />}
                </motion.button>
              </form>
            )}
          </motion.div>

          {/* Footer Return Link */}
          <div className="flex items-center justify-between text-xs text-[#2A1216]/65 px-1">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 hover:text-[#AF1718] transition font-medium"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to storefront</span>
            </Link>
            <span>Bacolod City · Est. 2026</span>
          </div>
        </div>
      </main>

      <SafetyPinModal
        open={pinOverrideOpen}
        actionTitle="Override Terminal Lock"
        actionDesc="Enter your 6-digit Safety PIN to clear the 5-hour lockout immediately."
        onClose={() => setPinOverrideOpen(false)}
        onVerified={handleOverrideUnlock}
      />
    </div>
  );
};
