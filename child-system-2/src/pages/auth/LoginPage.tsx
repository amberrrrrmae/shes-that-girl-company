import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Eye, EyeOff, ArrowRight, ArrowLeft, ShieldAlert, Check } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { BRAND_ASSETS, HERO_MEDIA } from '../../data/allureData';

const EASE = [0.22, 0.8, 0.28, 1] as const;

interface LoginPageProps {
  initialMode?: 'signin' | 'signup';
}

export const LoginPage: React.FC<LoginPageProps> = ({ initialMode = 'signin' }) => {
  const { loginCustomer, loginWithGoogle, registerCustomer, recordLoginAttempt } = useStore();
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();

  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [googleLoading, setGoogleLoading] = useState(false);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  // Sign-In State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [lockedMsg, setLockedMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Sign-Up State (2-step with 6-digit OTP)
  const [regStep, setRegStep] = useState<1 | 2>(1);
  const [fullName, setFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [phone, setPhone] = useState('+63 ');
  const [regPassword, setRegPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [resendTimer, setResendTimer] = useState(45);
  const [otpError, setOtpError] = useState('');

  useEffect(() => {
    if (mode !== 'signup' || regStep !== 2 || resendTimer <= 0) return;
    const t = setInterval(() => setResendTimer(s => s - 1), 1000);
    return () => clearInterval(t);
  }, [mode, regStep, resendTimer]);

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLockedMsg('');
    setSubmitting(true);

    const res = loginCustomer(email, password);
    const lock = recordLoginAttempt(email, res.success);

    if (lock.locked) {
      setSubmitting(false);
      setLockedMsg(
        `Account locked for 15 minutes after 5 failed attempts.${lock.lockedUntil ? ` Retry at ${new Date(lock.lockedUntil).toLocaleTimeString('en-PH')}.` : ''}`
      );
      return;
    }

    if (!res.success) {
      setSubmitting(false);
      setError(res.message);
      return;
    }

    setTimeout(() => {
      navigate('/account');
    }, reduceMotion ? 0 : 240);
  };

  const handleRegDetails = (e: React.FormEvent) => {
    e.preventDefault();
    if (fullName.trim() && regEmail.trim() && phone.trim() && regPassword) {
      setOtpError('');
      setRegStep(2);
      setResendTimer(45);
    }
  };

  const handleOtpChange = (index: number, val: string) => {
    const clean = val.replace(/\D/g, '').slice(-1);
    const next = [...otp];
    next[index] = clean;
    setOtp(next);
    if (clean && index < 5) {
      document.getElementById(`cust-otp-${index + 1}`)?.focus();
    }
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    const code = otp.join('');
    if (code.length < 6) {
      setOtpError('Please enter all 6 digits.');
      return;
    }
    setSubmitting(true);
    const res = registerCustomer({ email: regEmail, fullName, phone });
    if (res.success) {
      setTimeout(() => {
        navigate('/account');
      }, reduceMotion ? 0 : 240);
    } else {
      setSubmitting(false);
    }
  };

  const switchMode = (next: 'signin' | 'signup') => {
    setMode(next);
    setError('');
    setLockedMsg('');
    setOtpError('');
    setRegStep(1);
    setSubmitting(false);
    setGoogleLoading(false);
  };

  const handleGoogleAuth = async () => {
    setError('');
    setLockedMsg('');
    setGoogleLoading(true);
    const res = await loginWithGoogle();
    if (!res.success) {
      setGoogleLoading(false);
      setError(res.message || 'Unable to connect with Google.');
    }
  };

  const GoogleLogo = () => (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.8-5.5 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.3 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-2H12z" />
      <path fill="#34A853" d="M3.5 7.4l3.2 2.3C7.6 7.9 9.6 6.4 12 6.4c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.3 14.6 2.4 12 2.4c-3.7 0-6.9 2.1-8.5 5z" />
      <path fill="#FBBC05" d="M12 21.6c2.6 0 4.8-.9 6.4-2.4l-3-2.4c-.8.6-1.9 1-3.4 1-2.6 0-4.8-1.7-5.6-4.1l-3.2 2.5c1.6 3.2 4.9 5.4 8.8 5.4z" />
      <path fill="#4285F4" d="M21.2 12.2c0-.6-.1-1.1-.2-2H12v3.9h5.5c-.3 1.4-1.1 2.4-2.1 3l3 2.4c1.8-1.7 2.8-4.2 2.8-7.3z" />
    </svg>
  );

  return (
    <div className="fixed inset-0 h-screen w-screen overflow-hidden bg-[#FFF7FB] text-[#702044] grid lg:grid-cols-[1.08fr_1fr] select-none">
      {/* LEFT PANEL: Seamless Brand Editorial Showcase */}
      <div className="relative hidden lg:flex flex-col justify-between bg-[#4E122D] text-[#FFF7FB] px-12 py-10 overflow-hidden">
        <motion.img
          src={HERO_MEDIA.heroSkincare}
          alt="Allure Editorial Ritual"
          initial={reduceMotion ? false : { scale: 1.06, opacity: 0.85 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 1.1, ease: EASE }}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#4E122D]/85 via-[#4E122D]/40 to-[#4E122D]/55" />

        {/* Top Brand Lockup */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE }}
          className="relative z-10 flex items-center gap-3"
        >
          <img src={BRAND_ASSETS.monogramLight} alt="Allure Monogram" className="h-9 w-9 object-contain" />
          <img src={BRAND_ASSETS.wordmarkLight} alt="ALLURE" className="h-6 object-contain" />
        </motion.div>

        {/* Center Minimalist Copy (transitions cleanly with mode) */}
        <div className="relative z-10 max-w-md">
          <AnimatePresence mode="wait">
            <motion.div
              key={mode}
              initial={reduceMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, y: -10 }}
              transition={{ duration: 0.45, ease: EASE }}
            >
              <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#FBE4EE]">
                She&apos;s That Girl Co.
              </p>
              <h1 className="mt-3 font-heading text-4xl xl:text-5xl font-medium leading-[1.06] tracking-tight text-[#FFF7FB]">
                {mode === 'signin' ? (
                  <>
                    Welcome back to your <span className="italic font-normal text-[#FBE4EE]">ritual.</span>
                  </>
                ) : (
                  <>
                    Begin your Allure <span className="italic font-normal text-[#FBE4EE]">ritual.</span>
                  </>
                )}
              </h1>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Bottom Copyright */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.7, delay: 0.25 }}
          className="relative z-10 flex items-center justify-between text-[11px] font-body text-[#FFF7FB]/70"
        >
          <span>© 2026 She&apos;s That Girl Co.</span>
          <span className="tracking-[0.18em] uppercase text-[9.5px]">Iloilo</span>
        </motion.div>
      </div>

      {/* RIGHT PANEL: Clean Minimalist Sign-In / Sign-Up Surface */}
      <div className="relative flex flex-col justify-between px-6 py-6 sm:px-12 lg:px-16 bg-[#FFF7FB] overflow-hidden">
        {/* Top Row: Mobile Logo & Back to Storefront */}
        <div className="relative z-10 flex items-center justify-between lg:justify-end">
          <Link to="/" className="flex items-center gap-2.5 lg:hidden">
            <img src={BRAND_ASSETS.monogram} alt="Allure" className="h-7 w-7 object-contain" />
            <img src={BRAND_ASSETS.wordmark} alt="ALLURE" className="h-5 object-contain" />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-[#702044]/60 hover:text-[#702044] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Storefront</span>
          </Link>
        </div>

        {/* Centered Interactive Form */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: EASE }}
          className="relative z-10 mx-auto w-full max-w-[390px]"
        >
          {/* Minimalist Interactive Pill Switcher */}
          <div className="mb-6 inline-grid grid-cols-2 w-full rounded-full border border-[#702044]/12 bg-white p-1">
            {(['signin', 'signup'] as const).map(tab => {
              const active = mode === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => switchMode(tab)}
                  className={`relative z-10 py-2 text-[11px] font-semibold uppercase tracking-[0.2em] transition-colors rounded-full ${
                    active ? 'text-[#FFF7FB]' : 'text-[#702044]/60 hover:text-[#702044]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="customer-auth-tab"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 -z-10 rounded-full bg-[#702044]"
                    />
                  )}
                  {tab === 'signin' ? 'Sign In' : 'Sign Up'}
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            {mode === 'signin' ? (
              <motion.div
                key="signin-view"
                initial={reduceMotion ? false : { opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0, x: 12 }}
                transition={{ duration: 0.28, ease: EASE }}
              >
                <span className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#E86A9B]">
                  Customer Portal
                </span>
                <h2 className="mt-1.5 font-heading text-3xl sm:text-[34px] font-medium tracking-tight text-[#702044] leading-tight">
                  Sign in
                </h2>
                <p className="mt-1 font-body text-xs sm:text-[13px] text-[#702044]/60">
                  Access orders, favorites, and your Allure Points.
                </p>

                {(lockedMsg || error) && (
                  <div className="mt-4 flex items-start gap-2 rounded-2xl border border-[#E86A9B]/35 bg-[#FBE4EE]/60 px-3.5 py-2.5 text-xs font-body text-[#702044]">
                    <ShieldAlert className="h-4 w-4 text-[#E86A9B] shrink-0 mt-0.5" />
                    <span>{lockedMsg || error}</span>
                  </div>
                )}

                <form onSubmit={handleSignIn} className="mt-5 space-y-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="cust-email"
                      className="block text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#702044]/65"
                    >
                      Email Address
                    </label>
                    <input
                      id="cust-email"
                      type="email"
                      required
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="isabel.r@example.ph"
                      className="w-full h-11 rounded-2xl border border-[#702044]/15 bg-white px-4 font-body text-sm text-[#702044] placeholder:text-[#702044]/35 outline-none transition-all duration-200 focus:border-[#E86A9B] focus:ring-2 focus:ring-[#E86A9B]/15"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="cust-password"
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
                        id="cust-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full h-11 rounded-2xl border border-[#702044]/15 bg-white pl-4 pr-11 font-body text-sm text-[#702044] placeholder:text-[#702044]/35 outline-none transition-all duration-200 focus:border-[#E86A9B] focus:ring-2 focus:ring-[#E86A9B]/15"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(p => !p)}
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
                    whileHover={reduceMotion ? undefined : { scale: 1.01 }}
                    whileTap={reduceMotion ? undefined : { scale: 0.99 }}
                    className="group mt-2 flex w-full h-12 items-center justify-center gap-2 rounded-full bg-[#702044] hover:bg-[#4E122D] text-[13px] font-semibold tracking-wide text-[#FFF7FB] shadow-soft transition-colors disabled:opacity-70"
                  >
                    <span>{submitting ? 'Signing in…' : 'Sign in to ritual'}</span>
                    <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                  </motion.button>
                </form>

                <div className="my-3.5 flex items-center gap-3 text-[10px] uppercase tracking-[0.2em] text-[#702044]/40">
                  <div className="h-px flex-1 bg-[#702044]/12" />
                  <span>or</span>
                  <div className="h-px flex-1 bg-[#702044]/12" />
                </div>

                <motion.button
                  type="button"
                  disabled={googleLoading}
                  onClick={handleGoogleAuth}
                  whileHover={reduceMotion ? undefined : { scale: 1.01 }}
                  whileTap={reduceMotion ? undefined : { scale: 0.99 }}
                  className="flex w-full h-11 items-center justify-center gap-2.5 rounded-full border border-[#702044]/15 bg-white hover:bg-[#FBE4EE]/50 text-xs font-semibold tracking-wide text-[#702044] transition-colors disabled:opacity-70"
                >
                  <GoogleLogo />
                  <span>{googleLoading ? 'Connecting Google…' : 'Sign in with Google'}</span>
                </motion.button>
              </motion.div>
            ) : regStep === 1 ? (
              <motion.div
                key="signup-step1"
                initial={reduceMotion ? false : { opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0, x: -12 }}
                transition={{ duration: 0.28, ease: EASE }}
              >
                <span className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#E86A9B]">
                  Step 1 of 2 · Membership
                </span>
                <h2 className="mt-1.5 font-heading text-3xl sm:text-[34px] font-medium tracking-tight text-[#702044] leading-tight">
                  Create account
                </h2>
                <p className="mt-1 font-body text-xs sm:text-[13px] text-[#702044]/60">
                  Receive 100 bonus Allure Points upon verification.
                </p>

                {error && (
                  <div className="mt-3 flex items-start gap-2 rounded-2xl border border-[#E86A9B]/35 bg-[#FBE4EE]/60 px-3.5 py-2 text-xs font-body text-[#702044]">
                    <ShieldAlert className="h-4 w-4 text-[#E86A9B] shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleRegDetails} className="mt-4 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#702044]/65">
                        Full Name
                      </label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={e => setFullName(e.target.value)}
                        placeholder="Isabel Rosales"
                        className="w-full h-10 rounded-2xl border border-[#702044]/15 bg-white px-3.5 font-body text-xs text-[#702044] placeholder:text-[#702044]/35 outline-none transition-all focus:border-[#E86A9B] focus:ring-2 focus:ring-[#E86A9B]/15"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#702044]/65">
                        Mobile
                      </label>
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={e => setPhone(e.target.value)}
                        placeholder="+63 917 000 0000"
                        className="w-full h-10 rounded-2xl border border-[#702044]/15 bg-white px-3.5 font-body text-xs text-[#702044] placeholder:text-[#702044]/35 outline-none transition-all focus:border-[#E86A9B] focus:ring-2 focus:ring-[#E86A9B]/15"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#702044]/65">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={regEmail}
                      onChange={e => setRegEmail(e.target.value)}
                      placeholder="isabel.r@example.ph"
                      className="w-full h-10 rounded-2xl border border-[#702044]/15 bg-white px-3.5 font-body text-xs text-[#702044] placeholder:text-[#702044]/35 outline-none transition-all focus:border-[#E86A9B] focus:ring-2 focus:ring-[#E86A9B]/15"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#702044]/65">
                      Password
                    </label>
                    <div className="relative">
                      <input
                        type={showRegPassword ? 'text' : 'password'}
                        required
                        value={regPassword}
                        onChange={e => setRegPassword(e.target.value)}
                        placeholder="Min. 8 characters"
                        className="w-full h-10 rounded-2xl border border-[#702044]/15 bg-white pl-3.5 pr-10 font-body text-xs text-[#702044] placeholder:text-[#702044]/35 outline-none transition-all focus:border-[#E86A9B] focus:ring-2 focus:ring-[#E86A9B]/15"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPassword(s => !s)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#702044]/45 hover:text-[#702044]"
                      >
                        {showRegPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </div>

                  <motion.button
                    type="submit"
                    whileHover={reduceMotion ? undefined : { scale: 1.01 }}
                    whileTap={reduceMotion ? undefined : { scale: 0.99 }}
                    className="group mt-1 flex w-full h-11 items-center justify-center gap-2 rounded-full bg-[#702044] hover:bg-[#4E122D] text-[13px] font-semibold tracking-wide text-[#FFF7FB] shadow-soft transition-colors"
                  >
                    <span>Continue to Verification</span>
                    <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                  </motion.button>
                </form>

                <div className="my-3 flex items-center gap-3 text-[10px] uppercase tracking-[0.2em] text-[#702044]/40">
                  <div className="h-px flex-1 bg-[#702044]/12" />
                  <span>or</span>
                  <div className="h-px flex-1 bg-[#702044]/12" />
                </div>

                <motion.button
                  type="button"
                  disabled={googleLoading}
                  onClick={handleGoogleAuth}
                  whileHover={reduceMotion ? undefined : { scale: 1.01 }}
                  whileTap={reduceMotion ? undefined : { scale: 0.99 }}
                  className="flex w-full h-10 items-center justify-center gap-2.5 rounded-full border border-[#702044]/15 bg-white hover:bg-[#FBE4EE]/50 text-xs font-semibold tracking-wide text-[#702044] transition-colors disabled:opacity-70"
                >
                  <GoogleLogo />
                  <span>{googleLoading ? 'Connecting Google…' : 'Connect with Google'}</span>
                </motion.button>
              </motion.div>
            ) : (
              <motion.div
                key="signup-step2"
                initial={reduceMotion ? false : { opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0, x: -12 }}
                transition={{ duration: 0.28, ease: EASE }}
              >
                <span className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#E86A9B]">
                  Step 2 of 2 · Email OTP
                </span>
                <h2 className="mt-1.5 font-heading text-3xl sm:text-[34px] font-medium tracking-tight text-[#702044] leading-tight">
                  Verify email
                </h2>
                <p className="mt-1 font-body text-xs text-[#702044]/65">
                  Enter any 6-digit verification code sent to{' '}
                  <strong className="text-[#702044]">{regEmail}</strong>.
                </p>

                {otpError && (
                  <div className="mt-3 rounded-2xl border border-[#E86A9B]/35 bg-[#FBE4EE]/60 px-3.5 py-2 text-xs text-[#702044]">
                    {otpError}
                  </div>
                )}

                <form onSubmit={handleVerifyOtp} className="mt-5 space-y-5">
                  <div className="grid grid-cols-6 gap-2">
                    {otp.map((digit, i) => (
                      <input
                        key={i}
                        id={`cust-otp-${i}`}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={e => handleOtpChange(i, e.target.value)}
                        className="h-12 w-full rounded-2xl border border-[#702044]/15 bg-white text-center font-heading text-lg font-semibold text-[#702044] outline-none transition-all focus:border-[#E86A9B] focus:ring-2 focus:ring-[#E86A9B]/15"
                      />
                    ))}
                  </div>

                  <div className="flex items-center justify-between text-[11px] font-body">
                    <button
                      type="button"
                      onClick={() => setRegStep(1)}
                      className="text-[#702044]/60 hover:text-[#702044]"
                    >
                      ← Edit details
                    </button>
                    {resendTimer > 0 ? (
                      <span className="text-[#702044]/50">Resend in {resendTimer}s</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setResendTimer(45)}
                        className="font-semibold text-[#E86A9B] hover:underline"
                      >
                        Resend code
                      </button>
                    )}
                  </div>

                  <motion.button
                    type="submit"
                    disabled={submitting}
                    whileHover={reduceMotion ? undefined : { scale: 1.01 }}
                    whileTap={reduceMotion ? undefined : { scale: 0.99 }}
                    className="flex w-full h-11 items-center justify-center gap-2 rounded-full bg-[#702044] hover:bg-[#4E122D] text-[13px] font-semibold tracking-wide text-[#FFF7FB] shadow-soft transition-colors disabled:opacity-70"
                  >
                    <Check className="h-4 w-4" />
                    <span>{submitting ? 'Creating account…' : 'Verify & Create Account'}</span>
                  </motion.button>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Minimal bottom symmetry spacer */}
        <div className="h-4" />
      </div>
    </div>
  );
};
