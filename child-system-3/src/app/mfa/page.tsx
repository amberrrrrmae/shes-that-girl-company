'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Shield, KeyRound, Smartphone, Loader2, Copy, Check } from 'lucide-react';
import { AuthCard } from '@/components/auth/AuthCard';
import { useAuth } from '@/context/AuthContext';

export default function MfaPage() {
  const router = useRouter();
  const { user } = useAuth();

  const [method, setMethod] = useState<'app' | 'sms'>('app');
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [rememberDevice, setRememberDevice] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const demoSecretKey = 'FITT-9X42-M7K1-99A0';

  const handleCopyKey = () => {
    navigator.clipboard.writeText(demoSecretKey);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2000);
  };

  const handleDigitChange = (index: number, val: string) => {
    if (val.length > 1) val = val.slice(-1);
    const next = [...digits];
    next[index] = val;
    setDigits(next);

    if (val && index < 5) {
      const el = document.getElementById(`mfa-setup-box-${index + 1}`);
      el?.focus();
    }
  };

  const handleDigitKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      const el = document.getElementById(`mfa-setup-box-${index - 1}`);
      el?.focus();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const code = digits.join('');

    if (code.length < 6) {
      setError('Please enter all 6 digits.');
      return;
    }

    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      setStatusMessage('Two-factor authentication successfully configured.');
      setTimeout(() => {
        router.push(user?.role === 'manager' ? '/studio' : '/account');
      }, 1000);
    }, 450);
  };

  return (
    <AuthCard
      title="Two-Factor Security"
      subtitle="Protect your atelier account with a secondary verification method."
      icon={<Shield className="w-6 h-6 text-terracotta" strokeWidth={1.4} />}
      error={error}
      footer={
        <div className="flex justify-between items-center text-[11px]">
          <Link href="/account" className="text-espresso/70 hover:text-espresso underline">
            Return to account
          </Link>
          <button
            type="button"
            onClick={() => {
              setStatusMessage('Two-factor authentication disabled.');
              setTimeout(() => setStatusMessage(null), 3000);
            }}
            className="text-red-700 hover:underline"
          >
            Disable 2FA
          </button>
        </div>
      }
    >
      {statusMessage && (
        <div className="mb-5 p-3 bg-emerald-50 border border-emerald-300 text-emerald-900 text-[12px]">
          {statusMessage}
        </div>
      )}

      {/* Switch method */}
      <div className="grid grid-cols-2 border border-espresso/20 p-1 mb-6 text-[11px] uppercase tracking-wider font-medium text-center">
        <button
          type="button"
          onClick={() => setMethod('app')}
          className={`py-2 flex items-center justify-center gap-1.5 transition-colors ${
            method === 'app'
              ? 'bg-espresso text-alabaster'
              : 'text-espresso/70 hover:text-espresso'
          }`}
        >
          <KeyRound className="w-3.5 h-3.5" />
          <span>Authenticator App</span>
        </button>
        <button
          type="button"
          onClick={() => setMethod('sms')}
          className={`py-2 flex items-center justify-center gap-1.5 transition-colors ${
            method === 'sms'
              ? 'bg-espresso text-alabaster'
              : 'text-espresso/70 hover:text-espresso'
          }`}
        >
          <Smartphone className="w-3.5 h-3.5" />
          <span>Text Message</span>
        </button>
      </div>

      {/* Container excluded from session recordings */}
      <div data-private="true" className="no-record">
        {method === 'app' ? (
          <div className="flex flex-col items-center mb-6 border border-espresso/15 p-4 bg-espresso/[0.02]">
            {/* Mock QR code container */}
            <div className="w-32 h-32 bg-white border border-espresso/20 p-2 mb-3 flex items-center justify-center">
              <div className="w-full h-full bg-espresso/90 flex flex-col items-center justify-center text-alabaster text-center p-2">
                <span className="text-[9px] uppercase tracking-wider font-mono">fitte 2FA</span>
                <span className="text-[8px] opacity-60">Scan with app</span>
              </div>
            </div>

            <span className="text-[10px] uppercase tracking-wider text-espresso/50 mb-1">
              Or enter key manually:
            </span>
            <div className="flex items-center gap-2">
              <code className="text-[12px] font-mono bg-alabaster px-2 py-1 border border-espresso/20 text-espresso select-all">
                {demoSecretKey}
              </code>
              <button
                type="button"
                onClick={handleCopyKey}
                className="p-1 text-espresso/60 hover:text-terracotta"
                title="Copy secret key"
              >
                {copiedKey ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
          </div>
        ) : (
          <div className="mb-6 p-4 border border-espresso/15 bg-espresso/[0.02] text-[13px] text-espresso/70">
            A verification code will be sent to the phone number registered on your account.
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div>
            <label className="label-xs text-espresso/60 block mb-2 text-center">
              Enter 6-digit code
            </label>
            <div className="flex justify-between gap-2">
              {digits.map((digit, idx) => (
                <input
                  key={idx}
                  id={`mfa-setup-box-${idx}`}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleDigitChange(idx, e.target.value)}
                  onKeyDown={(e) => handleDigitKeyDown(idx, e)}
                  className="w-12 h-14 border border-espresso/30 text-center text-xl font-mono text-espresso focus:outline-none focus:border-espresso bg-alabaster/60"
                />
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2 text-[12px] text-espresso/80 cursor-pointer">
            <input
              type="checkbox"
              checked={rememberDevice}
              onChange={(e) => setRememberDevice(e.target.checked)}
              className="accent-terracotta"
            />
            <span>Remember this device for 30 days</span>
          </label>

          <button
            type="submit"
            disabled={busy}
            className="w-full h-12 bg-espresso text-alabaster text-[11px] uppercase tracking-[0.24em] font-medium hover:bg-terracotta transition-colors flex items-center justify-center disabled:opacity-50"
          >
            {busy ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                <span>Configuring…</span>
              </>
            ) : (
              'Save & activate'
            )}
          </button>
        </form>
      </div>
    </AuthCard>
  );
}
