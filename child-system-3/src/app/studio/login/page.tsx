'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Eye, EyeOff, KeyRound, Loader2, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { useAuth } from '@/context/AuthContext';

const MANAGER_SAFETY_PINS: Record<string, string> = {
  'jadericsaldua.fitte@stg.ph': '111104',
  'adericsaldua.fitte@stg.ph': '111104',
};

export default function StudioLoginPage() {
  const router = useRouter();
  const { user, isManager, isHydrated, signInWithPassword, logout } = useAuth();

  const [step, setStep] = useState<'credentials' | 'pin'>('credentials');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [verifiedEmail, setVerifiedEmail] = useState('');
  const [pinDigits, setPinDigits] = useState(['', '', '', '', '', '']);
  const [pinError, setPinError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (
      isHydrated &&
      user &&
      isManager &&
      typeof window !== 'undefined' &&
      sessionStorage.getItem('fitte:studio_pin_ok') === '1'
    ) {
      router.replace('/studio');
    }
  }, [isHydrated, user, isManager, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError('Enter your manager email and password.');
      return;
    }

    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('fitte:studio_pin_ok');
    }

    setBusy(true);
    const res = await signInWithPassword(email.trim(), password, 'manager');
    setBusy(false);

    if (res.error) {
      setError(res.error);
      return;
    }

    if (res.user?.role !== 'manager') {
      logout();
      setError('Studio access restricted to She’s That Girl Co. managers.');
      return;
    }

    setVerifiedEmail((res.user.email || email.trim()).toLowerCase());
    setPinDigits(['', '', '', '', '', '']);
    setPinError(null);
    setStep('pin');
  };

  const handlePinChange = (index: number, raw: string) => {
    const clean = raw.replace(/\D/g, '');
    if (!clean) {
      const next = [...pinDigits];
      next[index] = '';
      setPinDigits(next);
      return;
    }
    const val = clean.slice(-1);
    const next = [...pinDigits];
    next[index] = val;
    setPinDigits(next);
    setPinError(null);
    if (index < 5) {
      document.getElementById(`studio-pin-${index + 1}`)?.focus();
    }
  };

  const handlePinKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !pinDigits[index] && index > 0) {
      document.getElementById(`studio-pin-${index - 1}`)?.focus();
    }
  };

  const handlePinPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const next = ['', '', '', '', '', ''];
    for (let i = 0; i < pasted.length; i++) next[i] = pasted[i];
    setPinDigits(next);
    setPinError(null);
    document.getElementById(`studio-pin-${Math.min(5, pasted.length - 1)}`)?.focus();
  };

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPinError(null);
    const entered = pinDigits.join('');
    if (entered.length < 6) {
      setPinError('Enter all 6 digits of your safety PIN.');
      return;
    }
    const expected = MANAGER_SAFETY_PINS[verifiedEmail] || '111104';
    if (entered !== expected) {
      setPinError('Invalid 6-digit safety PIN. Please try again.');
      setPinDigits(['', '', '', '', '', '']);
      document.getElementById('studio-pin-0')?.focus();
      return;
    }
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('fitte:studio_pin_ok', '1');
    }
    router.push('/studio');
  };

  const handleBackToSignIn = () => {
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('fitte:studio_pin_ok');
    }
    logout();
    setPinDigits(['', '', '', '', '', '']);
    setPinError(null);
    setStep('credentials');
  };

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden bg-espresso text-alabaster grid grid-cols-1 lg:grid-cols-[1.1fr_1fr]">
      {/* Left Editorial Imagery Panel */}
      <div className="relative hidden lg:flex flex-col justify-between p-10 border-r border-alabaster/15 overflow-hidden bg-espresso">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/0c6e3b7423dce7dbd9e2e4168db6fca9_generated_5aa5cf7d.png"
          alt="fitte Manila atelier craft"
          className="absolute inset-0 w-full h-full object-cover opacity-55 transition-transform duration-[1600ms] ease-out hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-espresso via-espresso/55 to-espresso/30 pointer-events-none" />

        <div className="relative z-10 flex items-center justify-between animate-fade-up">
          <BrandLogo variant="horizontal" theme="light" href="/" className="h-7 w-auto" submarkClassName="h-5 w-auto" />
          <span className="text-[9px] uppercase tracking-[0.26em] text-alabaster/60 border border-alabaster/20 px-3 py-1">
            PORTAL 02 · STUDIO
          </span>
        </div>

        <div className="relative z-10 max-w-lg space-y-5 animate-fade-up">
          <span className="label-xs text-terracotta block">She&apos;s That Girl Co.</span>
          <h1 className="display text-5xl xl:text-6xl text-alabaster leading-[0.94]">
            The Atelier<br />Command Studio.
          </h1>
        </div>
      </div>

      {/* Right Minimalist Manager Sign-In Form */}
      <div className="flex flex-col justify-between px-6 py-6 md:px-14 lg:px-16 bg-espresso">
        <div className="flex items-center justify-between">
          <div className="lg:hidden">
            <BrandLogo variant="horizontal" theme="light" href="/" className="h-6 w-auto" submarkClassName="h-4 w-auto" />
          </div>
          <Link
            href="/"
            className="ml-auto text-[10px] uppercase tracking-[0.22em] text-alabaster/55 hover:text-terracotta inline-flex items-center gap-2 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.4} />
            <span>Return to storefront</span>
          </Link>
        </div>

        <div className="w-full max-w-sm mx-auto my-auto py-4 animate-fade-up">
          {step === 'pin' ? (
            <>
              <div className="mb-5">
                <div className="mb-2.5 inline-flex items-center gap-2.5">
                  <KeyRound className="w-4 h-4 text-terracotta" strokeWidth={1.5} />
                  <span className="text-[10px] uppercase tracking-[0.26em] text-terracotta font-medium">
                    Security Verification
                  </span>
                </div>
                <h2 className="display text-4xl text-alabaster mb-1.5 leading-none">
                  Safety PIN
                </h2>
                <p className="text-[13px] text-alabaster/60 font-light leading-relaxed">
                  Enter your 6-digit safety PIN to continue as{' '}
                  <span className="text-alabaster font-normal">{verifiedEmail}</span>.
                </p>
              </div>

              {pinError && (
                <div
                  role="alert"
                  className="mb-4 p-3 border border-[#E6B8BE]/45 bg-[#E6B8BE]/10 text-[12px] text-[#E6B8BE] leading-relaxed"
                >
                  {pinError}
                </div>
              )}

              <form onSubmit={handlePinSubmit} className="space-y-5" data-private="true">
                <div>
                  <span className="text-[10px] uppercase tracking-[0.24em] text-alabaster/55 block mb-2">
                    6-Digit Safety PIN
                  </span>
                  <div className="grid grid-cols-6 gap-2">
                    {pinDigits.map((digit, idx) => (
                      <input
                        key={idx}
                        id={`studio-pin-${idx}`}
                        type="password"
                        inputMode="numeric"
                        maxLength={1}
                        autoFocus={idx === 0}
                        value={digit}
                        onChange={(e) => handlePinChange(idx, e.target.value)}
                        onKeyDown={(e) => handlePinKeyDown(idx, e)}
                        onPaste={handlePinPaste}
                        aria-label={`Safety PIN digit ${idx + 1}`}
                        className="w-full h-12 bg-alabaster/[0.04] border border-alabaster/25 text-center text-lg font-mono text-alabaster focus:outline-none focus:border-terracotta focus:bg-alabaster/[0.08] transition-all duration-200"
                      />
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  className="group w-full h-11 bg-terracotta text-alabaster text-[11px] uppercase tracking-[0.26em] font-medium hover:bg-alabaster hover:text-espresso transition-all duration-300 flex items-center justify-center gap-2"
                >
                  <span>Verify PIN &amp; Enter Studio</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-1" strokeWidth={1.5} />
                </button>
              </form>

              <div className="mt-5 pt-4 border-t border-alabaster/15 flex items-center justify-between text-[11px] text-alabaster/50">
                <button
                  type="button"
                  onClick={handleBackToSignIn}
                  className="hover:text-terracotta underline transition-colors"
                >
                  &larr; Back to sign in
                </button>
                <span className="uppercase tracking-[0.18em] text-[10px] text-alabaster/40">PIN Protected</span>
              </div>
            </>
          ) : (
            <>
              <div className="mb-5">
                <div className="mb-2.5 inline-flex items-center gap-2.5">
                  <BrandLogo variant="submark" theme="terracotta" className="h-5 w-auto" />
                  <span className="text-[10px] uppercase tracking-[0.26em] text-terracotta font-medium">
                    Manager Access
                  </span>
                </div>
                <h2 className="display text-4xl text-alabaster mb-1.5 leading-none">
                  Studio Sign In
                </h2>
                <p className="text-[13px] text-alabaster/60 font-light leading-relaxed">
                  Sign in with your authorized She&apos;s That Girl Co. manager credentials.
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mb-4 p-3 border border-[#E6B8BE]/45 bg-[#E6B8BE]/10 text-[12px] text-[#E6B8BE] leading-relaxed"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="group">
                  <label htmlFor="studio-email" className="text-[10px] uppercase tracking-[0.24em] text-alabaster/55 block mb-1.5">
                    Manager Email
                  </label>
                  <input
                    id="studio-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="manager@fitte.ph"
                    className="w-full h-11 bg-alabaster/[0.04] border border-alabaster/20 px-3.5 text-[13px] text-alabaster placeholder:text-alabaster/30 focus:outline-none focus:border-terracotta focus:bg-alabaster/[0.07] transition-all duration-200"
                  />
                </div>

                <div className="group">
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="studio-password" className="text-[10px] uppercase tracking-[0.24em] text-alabaster/55">
                      Password
                    </label>
                    <Link
                      href="/forgot-password"
                      className="text-[10px] uppercase tracking-[0.18em] text-alabaster/45 hover:text-terracotta transition-colors"
                    >
                      Forgot?
                    </Link>
                  </div>
                  <div className="relative">
                    <input
                      id="studio-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full h-11 bg-alabaster/[0.04] border border-alabaster/20 pl-3.5 pr-11 text-[13px] text-alabaster placeholder:text-alabaster/30 focus:outline-none focus:border-terracotta focus:bg-alabaster/[0.07] transition-all duration-200"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-alabaster/40 hover:text-alabaster transition-colors p-1"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" strokeWidth={1.4} /> : <Eye className="w-4 h-4" strokeWidth={1.4} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="group w-full h-11 bg-terracotta text-alabaster text-[11px] uppercase tracking-[0.26em] font-medium hover:bg-alabaster hover:text-espresso transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-50 mt-1"
                >
                  {busy ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Verifying access…</span>
                    </>
                  ) : (
                    <>
                      <span>Enter Studio</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-1" strokeWidth={1.5} />
                    </>
                  )}
                </button>
              </form>

              <div className="mt-5 pt-4 border-t border-alabaster/15 flex items-center gap-2.5 text-[11px] text-alabaster/45">
                <ShieldCheck className="w-4 h-4 text-sage shrink-0" strokeWidth={1.4} />
                <span>Sessions auto-lock after 15 min idle.</span>
              </div>
            </>
          )}
        </div>

        <div className="text-[10px] uppercase tracking-[0.2em] text-alabaster/35 flex items-center justify-between border-t border-alabaster/10 pt-4">
          <span>fitte &middot; Manila</span>
          <span>She&apos;s That Girl Co.</span>
        </div>
      </div>
    </div>
  );
}
