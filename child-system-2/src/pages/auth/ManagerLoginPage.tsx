import React, { useState, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, useReducedMotion, AnimatePresence } from 'framer-motion';
import { Eye, EyeOff, ShieldAlert, ArrowRight, ArrowLeft, ShieldCheck } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useStore } from '../../context/StoreContext';
import { BRAND_ASSETS } from '../../data/allureData';

const EASE = [0.22, 0.8, 0.28, 1] as const;
const REQUIRED_PIN = (import.meta as any).env?.VITE_MANAGER_SAFETY_PIN || '';

export const ManagerLoginPage: React.FC = () => {
  const { loginManager, recordLoginAttempt, recordAuditEvent, addSystemEmail, loginAttempts } = useStore();
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();

  const [step, setStep] = useState<'credentials' | 'pin'>('credentials');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [pin, setPin] = useState(['', '', '', '', '', '']);
  const [error, setError] = useState('');
  const [lockedMsg, setLockedMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const pinRefs = useRef<(HTMLInputElement | null)[]>([]);

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLockedMsg('');
    const cleanEmail = email.trim().toLowerCase();

    const existing = loginAttempts[cleanEmail];
    if (existing?.locked_until && new Date(existing.locked_until) > new Date()) {
      setLockedMsg(
        `Locked for 15 minutes after 5 failed attempts. Retry at ${new Date(existing.locked_until).toLocaleTimeString('en-PH')}.`
      );
      return;
    }

    if (!cleanEmail || !password) {
      setError('Enter your staff email and password.');
      return;
    }

    setSubmitting(true);
    const { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (authErr || !authData?.user) {
      setSubmitting(false);
      const strike = recordLoginAttempt(cleanEmail, false);
      if (strike.locked) {
        addSystemEmail({
          to: cleanEmail,
          subject: 'Security Alert: 15-Minute Admin Lockout',
          category: 'Security',
          body: `5 consecutive failed sign-in attempts locked ${cleanEmail} for 15 minutes.`,
        });
        setLockedMsg('Account locked for 15 minutes due to 5 failed attempts.');
      } else {
        setError(authErr?.message || 'Invalid staff email or password.');
      }
      return;
    }

    const { data: profile } = await supabase
      .from('customers')
      .select('role')
      .eq('email', cleanEmail)
      .maybeSingle();

    const dbRole = String(profile?.role || '').toLowerCase();
    const metaRole = String(authData.user.user_metadata?.role || '').toLowerCase();
    if (dbRole !== 'admin' && dbRole !== 'manager' && metaRole !== 'admin' && metaRole !== 'manager') {
      await supabase.auth.signOut();
      setSubmitting(false);
      setError('This account does not have manager access.');
      return;
    }

    setSubmitting(false);
    setStep('pin');
    setTimeout(() => pinRefs.current[0]?.focus(), 120);
  };

  const handlePinDigit = (idx: number, val: string) => {
    const clean = val.replace(/\D/g, '').slice(-1);
    const next = [...pin];
    next[idx] = clean;
    setPin(next);
    setError('');
    if (clean && idx < 5) {
      pinRefs.current[idx + 1]?.focus();
    }
  };

  const handlePinKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !pin[idx] && idx > 0) {
      pinRefs.current[idx - 1]?.focus();
    }
  };

  const handlePinVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLockedMsg('');
    const cleanEmail = email.trim().toLowerCase();
    const entered = pin.join('');
    if (entered.length < 6) {
      setError('Enter all 6 digits of your Safety PIN.');
      return;
    }

    if (entered !== REQUIRED_PIN) {
      const strike = recordLoginAttempt(cleanEmail, false);
      setPin(['', '', '', '', '', '']);
      pinRefs.current[0]?.focus();
      if (strike.locked) {
        await supabase.auth.signOut();
        addSystemEmail({
          to: cleanEmail,
          subject: 'Security Alert: Admin Safety PIN Lockout',
          category: 'Security',
          body: `5 consecutive invalid PIN/password attempts triggered a 15-minute lockout on ${cleanEmail}.`,
        });
        setLockedMsg(
          `Locked for 15 minutes after 5 failed attempts.${strike.lockedUntil ? ` Retry at ${new Date(strike.lockedUntil).toLocaleTimeString('en-PH')}.` : ''}`
        );
      } else {
        setError('Incorrect 6-digit Safety PIN.');
      }
      return;
    }

    setSubmitting(true);
    const res = await loginManager(cleanEmail, password);
    if (!res.success) {
      setSubmitting(false);
      setError(res.message);
      return;
    }

    recordAuditEvent('Admin Sign-In Verified', `${cleanEmail} passed credentials & 6-digit Safety PIN`, 'low');
    setTimeout(() => {
      navigate('/manager');
    }, reduceMotion ? 0 : 250);
  };

  return (
    <div className="fixed inset-0 h-screen w-screen overflow-hidden bg-[#FFF7FB] text-[#702044] grid lg:grid-cols-[1.08fr_1fr] select-none">
      {/* LEFT PANEL: Seamless Brand Photo Background */}
      <div className="relative hidden lg:flex flex-col justify-between bg-[#4E122D] text-[#FFF7FB] px-12 py-10 overflow-hidden">
        <motion.img
          src="/manager-login-bg.jpg"
          alt="Allure Beauty Pouch"
          initial={reduceMotion ? false : { scale: 1.06, opacity: 0.85 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 1.1, ease: EASE }}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#4E122D]/80 via-[#4E122D]/40 to-[#4E122D]/55" />

        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE }}
          className="relative z-10 flex items-center gap-3"
        >
          <img
            src={BRAND_ASSETS.monogram}
            alt="Allure Monogram"
            className="h-9 w-9 object-contain brightness-0 invert"
          />
          <img
            src={BRAND_ASSETS.wordmark}
            alt="ALLURE"
            className="h-6 object-contain brightness-0 invert"
          />
          <span className="ml-2 border-l border-[#FFF7FB]/25 pl-3 text-[9.5px] font-semibold uppercase tracking-[0.26em] text-[#FBE4EE]">
            Manager Portal
          </span>
        </motion.div>

        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.14, ease: EASE }}
          className="relative z-10 max-w-md"
        >
          <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#FBE4EE]">
            She&apos;s That Girl Co.
          </p>
          <h1 className="mt-3 font-heading text-4xl xl:text-5xl font-medium leading-[1.06] tracking-tight text-[#FFF7FB] drop-shadow-sm">
            Quiet control over every <span className="italic font-normal text-[#FBE4EE]">ritual.</span>
          </h1>
        </motion.div>

        <motion.div
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.7, delay: 0.3 }}
          className="relative z-10 flex items-center justify-between text-[11px] font-body text-[#FFF7FB]/70"
        >
          <span>© 2026 She&apos;s That Girl Co.</span>
          <span className="tracking-[0.18em] uppercase text-[9.5px]">Iloilo</span>
        </motion.div>
      </div>

      {/* RIGHT PANEL: Clean Minimalist 2-Step Sign-In Surface */}
      <div className="relative flex flex-col justify-between px-6 py-6 sm:px-12 lg:px-16 bg-[#FFF7FB] overflow-hidden">
        <div className="relative z-10 flex items-center justify-between lg:justify-end">
          <div className="flex items-center gap-2.5 lg:hidden">
            <img src={BRAND_ASSETS.monogram} alt="Allure" className="h-7 w-7 object-contain" />
            <img src={BRAND_ASSETS.wordmark} alt="ALLURE" className="h-5 object-contain" />
          </div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-[#702044]/60 hover:text-[#702044] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Storefront</span>
          </Link>
        </div>

        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.08, ease: EASE }}
          className="relative z-10 mx-auto w-full max-w-[390px]"
        >
          <AnimatePresence mode="wait">
            {step === 'credentials' ? (
              <motion.div
                key="cred-step"
                initial={reduceMotion ? false : { opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0, x: 12 }}
                transition={{ duration: 0.25, ease: EASE }}
              >
                <span className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#E86A9B]">
                  Restricted Access
                </span>
                <h2 className="mt-2 font-heading text-3xl sm:text-[34px] font-medium tracking-tight text-[#702044] leading-tight">
                  Manager Sign In
                </h2>
                <p className="mt-1.5 font-body text-xs sm:text-[13px] text-[#702044]/60">
                  Authorized executives and store administrators only.
                </p>

                {(lockedMsg || error) && (
                  <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[#E86A9B]/35 bg-[#FBE4EE]/60 px-3.5 py-2.5 text-xs font-body text-[#702044]">
                    <ShieldAlert className="h-4 w-4 text-[#E86A9B] shrink-0 mt-0.5" />
                    <span>{lockedMsg || error}</span>
                  </div>
                )}

                <form onSubmit={handleCredentialsSubmit} className="mt-6 space-y-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="manager-email"
                      className="block text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#702044]/65"
                    >
                      Staff Email
                    </label>
                    <input
                      id="manager-email"
                      type="email"
                      required
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="name.allure@stg.ph"
                      className="w-full h-11 rounded-2xl border border-[#702044]/15 bg-white px-4 font-body text-sm text-[#702044] placeholder:text-[#702044]/35 outline-none transition-all duration-200 focus:border-[#E86A9B] focus:ring-2 focus:ring-[#E86A9B]/15"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="manager-password"
                        className="block text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#702044]/65"
                      >
                        Password
                      </label>
                      <Link
                        to="/forgot-password"
                        className="text-[11px] font-medium text-[#E86A9B] hover:text-[#702044] transition-colors"
                      >
                        Forgot password?
                      </Link>
                    </div>
                    <div className="relative">
                      <input
                        id="manager-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full h-11 rounded-2xl border border-[#702044]/15 bg-white pl-4 pr-11 font-body text-sm text-[#702044] placeholder:text-[#702044]/35 outline-none transition-all duration-200 focus:border-[#E86A9B] focus:ring-2 focus:ring-[#E86A9B]/15"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(s => !s)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-[#702044]/45 hover:text-[#702044] hover:bg-[#FBE4EE]/60 transition-colors"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <motion.button
                    type="submit"
                    disabled={submitting}
                    whileHover={reduceMotion || submitting ? undefined : { scale: 1.01 }}
                    whileTap={reduceMotion || submitting ? undefined : { scale: 0.99 }}
                    className="group mt-2 flex w-full h-12 items-center justify-center gap-2 rounded-full bg-[#702044] hover:bg-[#4E122D] disabled:opacity-60 text-[13px] font-semibold tracking-wide text-[#FFF7FB] shadow-soft transition-colors"
                  >
                    <span>{submitting ? 'Verifying Credentials…' : 'Continue to Safety PIN'}</span>
                    <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                  </motion.button>
                </form>
              </motion.div>
            ) : (
              <motion.div
                key="pin-step"
                initial={reduceMotion ? false : { opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0, x: -12 }}
                transition={{ duration: 0.25, ease: EASE }}
              >
                <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.26em] text-[#E86A9B]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Verify Identity
                </span>
                <h2 className="mt-2 font-heading text-3xl sm:text-[34px] font-medium tracking-tight text-[#702044] leading-tight">
                  Safety PIN
                </h2>
                <p className="mt-1.5 font-body text-xs sm:text-[13px] text-[#702044]/60">
                  Enter your masked 6-digit administrator Safety PIN to unlock the portal.
                </p>

                {(lockedMsg || error) && (
                  <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[#E86A9B]/35 bg-[#FBE4EE]/60 px-3.5 py-2.5 text-xs font-body text-[#702044]">
                    <ShieldAlert className="h-4 w-4 text-[#E86A9B] shrink-0 mt-0.5" />
                    <span>{lockedMsg || error}</span>
                  </div>
                )}

                <form onSubmit={handlePinVerify} className="mt-6 space-y-5">
                  <div className="grid grid-cols-6 gap-2">
                    {pin.map((digit, i) => (
                      <input
                        key={i}
                        ref={el => {
                          pinRefs.current[i] = el;
                        }}
                        type="password"
                        inputMode="numeric"
                        maxLength={1}
                        autoComplete="off"
                        value={digit}
                        onChange={e => handlePinDigit(i, e.target.value)}
                        onKeyDown={e => handlePinKeyDown(i, e)}
                        className="h-12 w-full rounded-2xl border border-[#702044]/15 bg-white text-center font-heading text-xl font-bold text-[#702044] outline-none transition-all focus:border-[#E86A9B] focus:ring-2 focus:ring-[#E86A9B]/15"
                      />
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setStep('credentials');
                      setPin(['', '', '', '', '', '']);
                      setError('');
                    }}
                    className="text-[11px] font-medium text-[#702044]/60 hover:text-[#702044] transition-colors"
                  >
                    ← Back to credentials
                  </button>

                  <motion.button
                    type="submit"
                    disabled={submitting}
                    whileHover={reduceMotion ? undefined : { scale: 1.01 }}
                    whileTap={reduceMotion ? undefined : { scale: 0.99 }}
                    className="group flex w-full h-12 items-center justify-center gap-2 rounded-full bg-[#702044] hover:bg-[#4E122D] text-[13px] font-semibold tracking-wide text-[#FFF7FB] shadow-soft transition-colors disabled:opacity-70"
                  >
                    <span>{submitting ? 'Unlocking portal…' : 'Confirm & Enter'}</span>
                    <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                  </motion.button>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        <div className="h-4" />
      </div>
    </div>
  );
};
