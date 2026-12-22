'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Lock, Loader2, KeyRound } from 'lucide-react';
import { AuthCard } from '@/components/auth/AuthCard';
import { supabase } from '@/lib/supabase';

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');

  const [hasRecoverySession, setHasRecoverySession] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        setHasRecoverySession(true);
        setError(null);
      } else if (!token) {
        setError('Reset token is missing or has expired. Please request a new link.');
      }
    });
  }, [token]);

  const canReset = hasRecoverySession || Boolean(token);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!canReset) {
      setError('Invalid or expired reset token.');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('New passwords do not match.');
      return;
    }

    setBusy(true);
    const { error: updateErr } = await supabase.auth.updateUser({ password });
    setBusy(false);

    if (updateErr) {
      setError(updateErr.message);
      return;
    }

    // Hard redirect to /login on success
    router.push('/login');
  };

  return (
    <AuthCard
      title="Choose new password"
      subtitle="Create a secure new password for your fitte client account."
      icon={<KeyRound className="w-6 h-6 text-terracotta" strokeWidth={1.4} />}
      error={error}
      footer={
        <p>
          Need to request a new link?{' '}
          <Link href="/forgot-password" className="text-terracotta font-medium hover:underline">
            Forgot password
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label className="label-xs text-espresso/60 block mb-1">New Password (min. 8 characters)</label>
          <div className="relative">
            <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-espresso/40" />
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              disabled={!canReset}
              className="w-full h-12 border border-espresso/25 bg-transparent pl-10 pr-3 text-[13px] text-espresso focus:outline-none focus:border-espresso disabled:opacity-50"
            />
          </div>
        </div>

        <div>
          <label className="label-xs text-espresso/60 block mb-1">Confirm New Password</label>
          <div className="relative">
            <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-espresso/40" />
            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              disabled={!canReset}
              className="w-full h-12 border border-espresso/25 bg-transparent pl-10 pr-3 text-[13px] text-espresso focus:outline-none focus:border-espresso disabled:opacity-50"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={busy || !token}
          className="w-full h-12 bg-espresso text-alabaster text-[11px] uppercase tracking-[0.24em] font-medium hover:bg-terracotta transition-colors flex items-center justify-center disabled:opacity-50 mt-2"
        >
          {busy ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
              <span>Updating password…</span>
            </>
          ) : (
            'Save password & sign in'
          )}
        </button>
      </form>
    </AuthCard>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-alabaster" />}>
      <ResetPasswordContent />
    </Suspense>
  );
}
