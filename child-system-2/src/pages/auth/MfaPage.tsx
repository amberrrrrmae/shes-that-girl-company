import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Check, ArrowRight } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { BRAND_ASSETS } from '../../data/allureData';

export const MfaPage: React.FC = () => {
  const [code, setCode] = useState('');
  const [verified, setVerified] = useState(false);
  const navigate = useNavigate();

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length === 6) {
      setVerified(true);
      setTimeout(() => {
        navigate('/account');
      }, 1500);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center bg-[#FFF7FB] py-16 px-6">
      <div className="w-full max-w-md rounded-[32px] bg-white p-8 sm:p-12 border border-[#702044]/12 shadow-soft text-center">
        <div className="mb-6 flex justify-center">
          <div className="inline-flex items-center gap-2">
            <img src={BRAND_ASSETS.monogram} alt="Allure" className="h-9 w-9 object-contain" />
            <img src={BRAND_ASSETS.wordmark} alt="ALLURE" className="h-6 object-contain" />
          </div>
        </div>

        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#FBE4EE] text-[#702044] mb-4">
          <ShieldCheck className="h-7 w-7 text-[#E86A9B]" />
        </div>

        <span className="label-caps text-[#E86A9B]">Two-Factor Authentication</span>
        <h1 className="mt-1 font-heading text-3xl font-medium text-[#702044]">
          Security Check
        </h1>
        <p className="mt-2 font-body text-xs text-[#702044]/70">
          Enter the 6-digit authenticator code from Google Authenticator or your SMS challenge.
        </p>

        {verified ? (
          <div className="mt-8 flex items-center justify-center gap-2 text-xs font-semibold text-[#586c47]">
            <Check className="h-4 w-4" /> Two-factor verification successful.
          </div>
        ) : (
          <form onSubmit={handleVerify} className="mt-8 space-y-4">
            <input
              type="text"
              required
              maxLength={6}
              value={code}
              onChange={e => setCode(e.target.value.replace(/\D/g, ''))}
              placeholder="123456"
              className="h-12 w-full text-center font-heading text-2xl tracking-[0.3em] font-bold rounded-xl border border-[#702044]/20 bg-white text-[#702044] focus:outline-none focus:border-[#702044]"
            />

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#702044] py-3.5 font-body text-xs font-semibold text-[#FFF7FB] shadow-md hover:bg-[#4E122D] transition-all"
            >
              Verify Challenge
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
