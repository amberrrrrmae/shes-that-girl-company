'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Mail, CheckCircle2, Loader2, KeyRound } from 'lucide-react';
import { AuthCard } from '@/components/auth/AuthCard';
import { supabase } from '@/lib/supabase';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);

    await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });

    setBusy(false);
    // ALWAYS shows the same generic success message regardless of whether the address exists
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <AuthCard
        title="Check your inbox"
        subtitle="If an account exists with that address, we have sent instructions to reset your password."
        icon={<CheckCircle2 className="w-6 h-6 text-terracotta" strokeWidth={1.4} />}
        footer={
          <p>
            Remember your password?{' '}
            <Link href="/login" className="text-terracotta font-medium hover:underline">
              Sign in
            </Link>
          </p>
        }
      >
        <div className="text-[13px] text-espresso/70 leading-relaxed mb-6">
          <p className="mb-3">
            Please allow a few minutes for the email to arrive. Be sure to check your spam or promotional folders as well.
          </p>
          <p className="text-[11px] text-espresso/50">
            For demo testing, you can use the token reset route directly:{' '}
            <Link href="/reset-password?token=demo-token" className="text-terracotta underline">
              /reset-password?token=demo-token
            </Link>
          </p>
        </div>

        <Link
          href="/login"
          className="w-full h-12 border border-espresso/30 text-espresso text-[11px] uppercase tracking-[0.24em] font-medium flex items-center justify-center hover:bg-espresso hover:text-alabaster transition-colors"
        >
          Return to sign in
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Reset password"
      subtitle="Enter the email associated with your account and we'll send a link to choose a new password."
      icon={<KeyRound className="w-6 h-6 text-terracotta" strokeWidth={1.4} />}
      footer={
        <p>
          Remembered your password?{' '}
          <Link href="/login" className="text-terracotta font-medium hover:underline">
            Sign in
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label className="label-xs text-espresso/60 block mb-1">Email address</label>
          <div className="relative">
            <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-espresso/40" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full h-12 border border-espresso/25 bg-transparent pl-10 pr-3 text-[13px] text-espresso focus:outline-none focus:border-espresso"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={busy}
          className="w-full h-12 bg-espresso text-alabaster text-[11px] uppercase tracking-[0.24em] font-medium hover:bg-terracotta transition-colors flex items-center justify-center disabled:opacity-50 mt-2"
        >
          {busy ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
              <span>Sending instructions…</span>
            </>
          ) : (
            'Send reset instructions'
          )}
        </button>
      </form>
    </AuthCard>
  );
}
