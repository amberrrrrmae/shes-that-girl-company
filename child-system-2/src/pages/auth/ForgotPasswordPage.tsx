import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowRight, CheckCircle2 } from 'lucide-react';
import { BRAND_ASSETS } from '../../data/allureData';
import { supabase } from '../../lib/supabase';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setErrorMsg('');
    setSending(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setSending(false);
    if (error) {
      setErrorMsg(error.message || 'Unable to dispatch recovery link. Please retry.');
      return;
    }
    setSent(true);
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center bg-[#FFF7FB] py-16 px-6">
      <div className="w-full max-w-md rounded-[32px] bg-white p-8 sm:p-12 border border-[#702044]/12 shadow-soft">
        <div className="text-center">
          <Link to="/" className="inline-flex items-center gap-2">
            <img src={BRAND_ASSETS.monogram} alt="Allure" className="h-9 w-9 object-contain" />
            <img src={BRAND_ASSETS.wordmark} alt="ALLURE" className="h-6 object-contain" />
          </Link>

          <div className="mt-6">
            <span className="label-caps text-[#E86A9B]">Password Recovery</span>
            <h1 className="mt-1 font-heading text-3xl font-medium text-[#702044]">
              Reset password
            </h1>
            <p className="mt-2 font-body text-xs text-[#702044]/70">
              Enter your registered email address and we'll send you secure instructions to reset your password.
            </p>
          </div>
        </div>

        {sent ? (
          <div className="mt-8 text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#A7B897]/25 text-[#586c47]">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <p className="font-heading text-xl text-[#702044]">Check your inbox</p>
            <p className="font-body text-xs text-[#702044]/75">
              If an account exists for <strong>{email}</strong>, a recovery link has been dispatched.
            </p>
            <Link
              to="/reset-password"
              className="inline-block mt-4 text-xs font-semibold text-[#E86A9B] hover:underline"
            >
              Have a reset token? Enter it here →
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-8 space-y-4">
            <div>
              <label className="font-body text-xs font-semibold text-[#702044]/80">
                Email address *
              </label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#702044]/40" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="isabel.r@example.ph"
                  className="h-12 w-full rounded-full border border-[#702044]/20 bg-white pl-10 pr-4 font-body text-xs text-[#702044] focus:outline-none focus:border-[#702044]"
                />
              </div>
            </div>

            {errorMsg && (
              <p className="rounded-xl bg-[#FBE4EE]/70 px-3 py-2 text-xs font-semibold text-[#702044]">
                {errorMsg}
              </p>
            )}
            <button
              type="submit"
              disabled={sending}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#702044] py-3.5 font-body text-xs font-semibold text-[#FFF7FB] shadow-md hover:bg-[#4E122D] disabled:opacity-60 transition-all"
            >
              {sending ? 'Sending…' : 'Send recovery link'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}

        <div className="mt-8 text-center font-body text-xs text-[#702044]/70 border-t border-[#702044]/10 pt-6">
          <Link to="/login" className="font-semibold text-[#E86A9B] hover:underline">
            ← Back to sign in
          </Link>
        </div>
      </div>
    </div>
  );
};
