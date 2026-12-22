'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export function SignInDialog() {
  const { isSignInOpen, closeSignIn, signInWithPassword } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email || !password) {
      setError('Please fill in both email and password.');
      return;
    }

    setBusy(true);
    const res = await signInWithPassword(email, password, 'customer');
    setBusy(false);

    if (res.error) {
      setError(res.error);
      return;
    }

    router.push('/account');
  };

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setError('');
    const { error: oauthErr } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/account`,
      },
    });
    if (oauthErr) {
      setBusy(false);
      setError(oauthErr.message);
    }
  };

  return (
    <Dialog.Root open={isSignInOpen} onOpenChange={(open) => !open && closeSignIn()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-espresso/50 backdrop-blur-sm transition-opacity" />
        <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-[92vw] max-w-md max-h-[92vh] overflow-y-auto bg-alabaster border border-espresso/15 shadow-2xl p-5 md:p-6 focus:outline-none">
          <Dialog.Title className="sr-only">Customer Sign In</Dialog.Title>
          <Dialog.Close asChild>
            <button
              className="absolute top-3.5 right-3.5 text-espresso/45 hover:text-espresso p-1.5 transition-colors"
              aria-label="Close"
            >
              <X className="w-4 h-4" strokeWidth={1.4} />
            </button>
          </Dialog.Close>

          <div className="text-center mb-4 pt-0.5">
            <BrandLogo variant="horizontal" theme="dark" className="mb-2 mx-auto" submarkClassName="h-4 w-auto" />
            <h2 className="display text-[28px] text-espresso mb-0.5 leading-tight">Sign In</h2>
            <p className="text-[12px] text-espresso/65 max-w-xs mx-auto leading-relaxed">
              Sign in with your email and check out faster. You can also sign in with Google.
            </p>
          </div>

          {error && (
            <div role="alert" className="mb-3 p-2.5 bg-red-50 border border-red-300 text-[12px] text-red-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            <div>
              <label className="label-xs text-espresso/60 block mb-1">Email address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className="w-full h-10 border border-espresso/20 bg-transparent px-3 text-[13px] text-espresso placeholder:text-espresso/35 focus:border-espresso focus:outline-none transition-colors"
              />
            </div>

            <div>
              <label className="label-xs text-espresso/60 block mb-1">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full h-10 border border-espresso/20 bg-transparent px-3 text-[13px] text-espresso placeholder:text-espresso/35 focus:border-espresso focus:outline-none transition-colors"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full h-10 bg-terracotta text-alabaster text-[11px] uppercase tracking-[0.24em] font-medium hover:bg-espresso transition-colors disabled:opacity-50 mt-0.5"
            >
              {busy ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <div className="flex items-center justify-between mt-3 text-[11px] text-espresso/65">
            <Link
              href="/forgot-password"
              onClick={closeSignIn}
              className="hover:text-terracotta transition-colors"
            >
              Forgot password?
            </Link>
            <Link
              href="/register"
              onClick={closeSignIn}
              className="hover:text-terracotta underline transition-colors"
            >
              Create an account
            </Link>
          </div>

          <div className="relative my-4 text-center">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-espresso/15" />
            </div>
            <span className="relative bg-alabaster px-3 text-[10px] uppercase tracking-widest text-espresso/40">
              OR
            </span>
          </div>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={busy}
            className="w-full h-10 border border-espresso/25 bg-transparent text-[11px] uppercase tracking-[0.2em] text-espresso hover:bg-espresso/5 transition-colors flex items-center justify-center gap-2.5"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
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

          <p className="text-[10px] text-center text-espresso/45 mt-3 leading-normal">
            By signing in, you agree to the fitte terms of service and privacy policy.
          </p>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
