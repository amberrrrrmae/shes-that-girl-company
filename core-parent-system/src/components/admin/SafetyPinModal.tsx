import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { KeyRound, X, ShieldCheck } from 'lucide-react';
import { SAFETY_PIN } from '../../data/adminStore';
import { MonogramGLogo } from '../BrandLogos';

interface SafetyPinModalProps {
  open: boolean;
  actionTitle: string;
  actionDesc: string;
  onClose: () => void;
  onVerified: () => void;
  onWrongPin?: () => void;
}

export const SafetyPinModal: React.FC<SafetyPinModalProps> = ({
  open,
  actionTitle,
  actionDesc,
  onClose,
  onVerified,
  onWrongPin,
}) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [shake, setShake] = useState(0);

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin === SAFETY_PIN) {
      setPin('');
      setError('');
      onVerified();
    } else {
      setShake((s) => s + 1);
      setError('Incorrect Safety PIN. Access denied.');
      onWrongPin?.();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A1216]/70 backdrop-blur-sm p-4"
          onClick={onClose}
        >
          <motion.div
            key={shake}
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={
              shake > 0
                ? { opacity: 1, scale: 1, y: 0, x: [0, -8, 8, -5, 5, 0] }
                : { opacity: 1, scale: 1, y: 0 }
            }
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ duration: 0.28 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border border-[#AF1718]/30 bg-[#FFF6F2] p-6 sm:p-7 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFDCE8] border border-[#AF1718]/25">
                  <KeyRound className="w-5 h-5 text-[#AF1718]" />
                </div>
                <div>
                  <span className="font-subheading text-[10px] tracking-[0.22em] text-[#AF1718]">
                    Restricted Authorization
                  </span>
                  <h3 className="font-heading text-xl font-bold text-[#2A1216]">{actionTitle}</h3>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full p-1.5 text-[#AF1718] hover:bg-[#FFDCE8] cursor-pointer"
                aria-label="Close PIN dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="mt-3 text-xs sm:text-sm text-[#2A1216]/80 leading-relaxed">
              {actionDesc}
            </p>

            <form onSubmit={handleConfirm} className="mt-5 space-y-4">
              <div>
                <label className="block font-subheading text-[10px] tracking-[0.2em] text-[#2A1216]/70 mb-1.5">
                  Enter 6-Digit Safety PIN
                </label>
                <input
                  autoFocus
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={pin}
                  onChange={(e) => {
                    setPin(e.target.value.replace(/\D/g, ''));
                    setError('');
                  }}
                  placeholder="••••••"
                  className="w-full rounded-xl border border-[#AF1718]/30 bg-white px-4 py-3 text-center font-heading text-2xl tracking-[0.5em] text-[#2A1216] focus:border-[#AF1718] focus:outline-none"
                />
              </div>

              {error && (
                <p className="rounded-xl bg-[#FFDCE8] px-3.5 py-2 text-xs font-medium text-[#AF1718]">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-2 text-[11px] text-[#2A1216]/55">
                  <MonogramGLogo className="w-5 h-5" />
                  <span>Audit logged</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-full border border-[#AF1718]/25 px-4 py-2 text-xs font-medium text-[#2A1216] hover:bg-[#FFDCE8]/60 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#AF1718] px-5 py-2 text-xs font-subheading tracking-widest text-[#FFF1EC] hover:bg-[#8E1213] cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Unlock</span>
                  </button>
                </div>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
