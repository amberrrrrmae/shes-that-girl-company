'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  Loader2,
  KeyRound,
  ArrowLeft,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo = searchParams.get('returnTo') || '/';

  const { signInWithPassword, logout } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // MFA Challenge State
  const [mfaRequired, setMfaRequired] = useState(false);
  const [mfaCode, setMfaCode] = useState(['', '', '', '', '', '']);
  const [mfaError, setMfaError] = useState<string | null>(null);

  // Validate same-origin returnTo
  const safeReturnTo =
    returnTo.startsWith('/') && !returnTo.startsWith('//') ? returnTo : '/';

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email || !password) {
      setError('Please provide your email and password.');
      return;
    }

    setBusy(true);
    const res = await signInWithPassword(email, password);
    setBusy(false);

    if (res.error) {
      setError(res.error);
      return;
    }

    if (safeReturnTo.includes('/studio') && res.user?.role !== 'manager') {
      logout();
      setError(
        "Manager access required. Set role = 'manager' in Supabase profiles table."
      );
      return;
    }

    router.push(safeReturnTo);
  };

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setError(null);
    const { error: oauthErr } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}${safeReturnTo}`,
      },
    });
    if (oauthErr) {
      setBusy(false);
      setError(oauthErr.message);
    }
  };

  const handleMfaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMfaError(null);
    const code = mfaCode.join('');

    if (code.length < 6) {
      setMfaError('Please enter all 6 digits of your authentication code.');
      return;
    }

    setBusy(true);
    const { data: factors } = await supabase.auth.mfa.listFactors();
    const totp = factors?.totp?.[0];
    if (totp) {
      const { data: challenge, error: challErr } =
        await supabase.auth.mfa.challenge({ factorId: totp.id });
      if (challErr || !challenge) {
        setBusy(false);
        setMfaError(challErr?.message || 'MFA challenge failed.');
        return;
      }
      const { error: verErr } = await supabase.auth.mfa.verify({
        factorId: totp.id,
        challengeId: challenge.id,
        code,
      });
      setBusy(false);
      if (verErr) {
        setMfaError(verErr.message);
        return;
      }
    } else {
      setBusy(false);
    }
    router.push(safeReturnTo);
  };

  const handleMfaDigitChange = (index: number, val: string) => {
    if (val.length > 1) val = val.slice(-1);
    const next = [...mfaCode];
    next[index] = val;
    setMfaCode(next);

    if (val && index < 5) {
      const el = document.getElementById(`mfa-box-${index + 1}`);
      el?.focus();
    }
  };

  const handleMfaKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === 'Backspace' && !mfaCode[index] && index > 0) {
      const el = document.getElementById(`mfa-box-${index - 1}`);
      el?.focus();
    }
  };

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden bg-alabaster text-espresso grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] select-none">
      {/* Left Editorial Imagery Panel */}
      <div className="hidden lg:flex relative flex-col justify-between p-10 bg-espresso text-alabaster overflow-hidden">
        <div className="absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/542545e388a61caaa21b0a6d883ad441_generated_831ae0f2.png"
            alt="Woman in minimalist linen dress — fitte atelier"
            className="w-full h-full object-cover object-center opacity-55 scale-[1.01]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-espresso via-espresso/35 to-espresso/60" />
        </div>

        <div className="relative z-10 flex items-center justify-between">
          <BrandLogo
            variant="horizontal"
            theme="light"
            href="/"
            submarkClassName="h-5 w-auto"
          />
          <span className="label-xs text-alabaster/55">Client Portal</span>
        </div>

        <div className="relative z-10 animate-fade-up">
          <p className="label-xs text-terracotta mb-2">Atelier Account</p>
          <h2 className="display text-4xl xl:text-5xl text-alabaster leading-[0.95] mb-3">
            Welcome back to the Atelier.
          </h2>
          <p className="text-[13px] text-alabaster/75 leading-relaxed max-w-sm mb-5">
            Access your saved wardrobe pieces, active Manila deliveries, and
            faster express checkout across devices.
          </p>
          <div className="border-t border-alabaster/15 pt-4 grid grid-cols-3 gap-4 max-w-md">
            <div>
              <p className="label-xs text-alabaster/45 mb-0.5">Saved</p>
              <p className="text-[12px] text-alabaster/85">Wishlist sync</p>
            </div>
            <div>
              <p className="label-xs text-alabaster/45 mb-0.5">₱2,500+</p>
              <p className="text-[12px] text-alabaster/85">Free shipping</p>
            </div>
            <div>
              <p className="label-xs text-alabaster/45 mb-0.5">Orders</p>
              <p className="text-[12px] text-alabaster/85">Live status</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Zero-Scroll Client Sign-In Panel */}
      <div className="flex flex-col justify-between px-6 py-5 md:px-12 lg:px-14 bg-alabaster">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 label-xs text-espresso/60 hover:text-terracotta transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.4} />
            <span>Back to store</span>
          </Link>
          <div className="lg:hidden">
            <BrandLogo
              variant="horizontal"
              theme="dark"
              href="/"
              submarkClassName="h-5 w-auto"
            />
          </div>
          <span className="hidden lg:inline label-xs text-espresso/40">
            Client sign in
          </span>
        </div>

        <div className="w-full max-w-sm mx-auto my-auto animate-fade-up">
          {mfaRequired ? (
            <>
              <div className="mb-4">
                <p className="label-xs text-terracotta mb-1.5 inline-flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>Step 2</span>
                </p>
                <h1 className="display text-3xl text-espresso leading-none mb-1.5">
                  Two-Factor Authentication
                </h1>
                <p className="text-[12.5px] text-espresso/60 leading-relaxed">
                  Enter the 6-digit code from your authenticator app for{' '}
                  <span className="text-espresso font-medium">{email}</span>.
                </p>
              </div>

              {mfaError && (
                <div
                  role="alert"
                  className="mb-3 p-2.5 bg-red-50/80 border border-red-300 text-[12px] text-red-900 leading-snug"
                >
                  {mfaError}
                </div>
              )}

              <form
                onSubmit={handleMfaSubmit}
                className="space-y-4"
                data-private="true"
              >
                <div className="grid grid-cols-6 gap-2">
                  {mfaCode.map((digit, idx) => (
                    <input
                      key={idx}
                      id={`mfa-box-${idx}`}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleMfaDigitChange(idx, e.target.value)}
                      onKeyDown={(e) => handleMfaKeyDown(idx, e)}
                      aria-label={`MFA digit ${idx + 1}`}
                      className="w-full h-11 border border-espresso/25 text-center text-lg font-mono text-espresso focus:outline-none focus:border-espresso bg-transparent transition-colors"
                    />
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full h-10 bg-espresso text-alabaster text-[10px] uppercase tracking-[0.24em] font-medium hover:bg-terracotta transition-colors flex items-center justify-center disabled:opacity-50"
                >
                  {busy ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      <span>Verifying code…</span>
                    </>
                  ) : (
                    'Verify & proceed'
                  )}
                </button>
              </form>

              <div className="mt-4 pt-3.5 border-t border-espresso/15 text-center text-[11px]">
                <button
                  type="button"
                  onClick={() => setMfaRequired(false)}
                  className="text-espresso/70 hover:text-espresso underline"
                >
                  &larr; Back to email sign in
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="mb-4">
                <p className="label-xs text-terracotta mb-1.5">Client Access</p>
                <h1 className="display text-3xl text-espresso leading-none mb-1.5">
                  Welcome back
                </h1>
                <p className="text-[12.5px] text-espresso/60 leading-relaxed">
                  Log in to your fitte account.
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mb-3 p-2.5 bg-red-50/80 border border-red-300 text-[12px] text-red-900 leading-snug"
                >
                  {error}
                </div>
              )}

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={busy}
                className="w-full h-10 border border-espresso/25 bg-alabaster text-[10px] uppercase tracking-[0.22em] text-espresso hover:bg-espresso/5 transition-colors flex items-center justify-center gap-2.5 disabled:opacity-50"
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                Sign in with Google
              </button>

              <div className="relative my-3 text-center">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-espresso/15" />
                </div>
                <span className="relative bg-alabaster px-3 text-[10px] uppercase tracking-widest text-espresso/40">
                  OR
                </span>
              </div>

              <form onSubmit={handleLoginSubmit} className="space-y-3">
                <div>
                  <label
                    htmlFor="login-email"
                    className="label-xs text-espresso/60 block mb-1"
                  >
                    Email address
                  </label>
                  <div className="relative">
                    <Mail className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-espresso/40" />
                    <input
                      id="login-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full h-10 border border-espresso/25 bg-transparent pl-9 pr-3 text-[13px] text-espresso placeholder:text-espresso/35 focus:outline-none focus:border-espresso transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label
                      htmlFor="login-password"
                      className="label-xs text-espresso/60"
                    >
                      Password
                    </label>
                    <Link
                      href="/forgot-password"
                      className="text-[11px] text-espresso/60 hover:text-terracotta underline transition-colors"
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <div className="relative">
                    <Lock className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-espresso/40" />
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full h-10 border border-espresso/25 bg-transparent pl-9 pr-10 text-[13px] text-espresso placeholder:text-espresso/35 focus:outline-none focus:border-espresso transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-espresso/40 hover:text-espresso transition-colors"
                    >
                      {showPassword ? (
                        <EyeOff className="w-3.5 h-3.5" strokeWidth={1.4} />
                      ) : (
                        <Eye className="w-3.5 h-3.5" strokeWidth={1.4} />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full h-10 bg-espresso text-alabaster text-[10px] uppercase tracking-[0.24em] font-medium hover:bg-terracotta transition-colors flex items-center justify-center disabled:opacity-50 mt-1"
                >
                  {busy ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      <span>Logging in…</span>
                    </>
                  ) : (
                    'Log in'
                  )}
                </button>
              </form>

              <div className="mt-4 pt-3.5 border-t border-espresso/15 flex items-center justify-between text-[12px] text-espresso/60">
                <span>Don&apos;t have an account?</span>
                <Link
                  href="/register"
                  className="text-terracotta font-medium hover:underline"
                >
                  Create one &rarr;
                </Link>
              </div>
            </>
          )}
        </div>

        <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-espresso/40 pt-3">
          <span>a She&apos;s That Girl Co. brand &middot; Manila</span>
          <span className="hidden sm:inline">Private client portal</span>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-alabaster" />}>
      <LoginContent />
    </Suspense>
  );
}
