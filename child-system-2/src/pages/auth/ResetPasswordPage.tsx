import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, ArrowRight, Check } from 'lucide-react';
import { BRAND_ASSETS } from '../../data/allureData';

export const ResetPasswordPage: React.FC = () => {
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    setSuccess(true);
    setTimeout(() => {
      navigate('/login');
    }, 2000);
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
            <span className="label-caps text-[#E86A9B]">Security</span>
            <h1 className="mt-1 font-heading text-3xl font-medium text-[#702044]">
              Choose new password
            </h1>
          </div>
        </div>

        {success ? (
          <div className="mt-8 text-center space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#A7B897]/25 text-[#586c47]">
              <Check className="h-6 w-6 stroke-[3]" />
            </div>
            <p className="font-heading text-xl text-[#702044]">Password Updated</p>
            <p className="font-body text-xs text-[#702044]/75">
              Redirecting you to sign in...
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-8 space-y-4">
            {error && (
              <p className="text-xs text-[#E86A9B] text-center font-body">{error}</p>
            )}

            <div>
              <label className="font-body text-xs font-semibold text-[#702044]/80">
                Verification Token / Code
              </label>
              <input
                type="text"
                required
                value={token}
                onChange={e => setToken(e.target.value)}
                placeholder="Paste code from email"
                className="mt-1.5 h-11 w-full rounded-full border border-[#702044]/20 bg-white px-4 font-body text-xs text-[#702044] focus:outline-none focus:border-[#702044]"
              />
            </div>

            <div>
              <label className="font-body text-xs font-semibold text-[#702044]/80">
                New Password
              </label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="mt-1.5 h-11 w-full rounded-full border border-[#702044]/20 bg-white px-4 font-body text-xs text-[#702044] focus:outline-none focus:border-[#702044]"
              />
            </div>

            <div>
              <label className="font-body text-xs font-semibold text-[#702044]/80">
                Confirm New Password
              </label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                placeholder="Re-type new password"
                className="mt-1.5 h-11 w-full rounded-full border border-[#702044]/20 bg-white px-4 font-body text-xs text-[#702044] focus:outline-none focus:border-[#702044]"
              />
            </div>

            <button
              type="submit"
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#702044] py-3.5 font-body text-xs font-semibold text-[#FFF7FB] shadow-md hover:bg-[#4E122D] transition-all"
            >
              Update Password
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
