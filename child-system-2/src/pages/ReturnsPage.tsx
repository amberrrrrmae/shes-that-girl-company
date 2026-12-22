import React from 'react';
import { Link } from 'react-router-dom';
import { RotateCcw, ShieldCheck, Clock, Check, ArrowRight } from 'lucide-react';

export const ReturnsPage: React.FC = () => {
  return (
    <div className="bg-[#FFF7FB] py-12 lg:py-20">
      <div className="mx-auto max-w-4xl px-5 sm:px-8">
        <div className="text-center max-w-xl mx-auto">
          <span className="label-caps text-[#E86A9B]">Client Guarantee</span>
          <h1 className="mt-2 font-heading text-4xl sm:text-5xl font-medium text-[#702044]">
            Returns & Refunds
          </h1>
          <p className="mt-3 font-body text-sm sm:text-base text-[#702044]/75">
            Your confidence is our standard. 7-day hassle-free returns on qualifying formulas and damaged parcels.
          </p>
        </div>

        {/* 7-day window notice */}
        <div className="mt-12 rounded-[28px] bg-white p-8 sm:p-10 border border-[#702044]/12 shadow-sm space-y-6">
          <div className="flex items-center gap-4 border-b border-[#702044]/10 pb-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FBE4EE] text-[#702044]">
              <RotateCcw className="h-6 w-6" />
            </div>
            <div>
              <h2 className="font-heading text-xl font-semibold text-[#702044]">
                7-Day Eligibility Window
              </h2>
              <p className="font-body text-xs text-[#702044]/65">
                From the moment the courier marks your package as Delivered.
              </p>
            </div>
          </div>

          {/* Condition Rules */}
          <div>
            <h3 className="font-heading text-lg font-semibold text-[#702044] mb-3">
              Qualifying Conditions
            </h3>
            <ul className="space-y-2.5 font-body text-sm text-[#702044]/80">
              <li className="flex items-start gap-2.5">
                <Check className="h-4 w-4 text-[#A7B897] shrink-0 mt-0.5" />
                <span>
                  <strong>Transit Damage:</strong> Any bottle, dropper, or compact that arrives cracked or leaked is replaced immediately or refunded in full.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="h-4 w-4 text-[#A7B897] shrink-0 mt-0.5" />
                <span>
                  <strong>Incorrect Formula / Shade:</strong> If our fulfillment team mistakenly packed an incorrect SKU, we provide free pickup and immediate dispatch of your correct formula.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="h-4 w-4 text-[#A7B897] shrink-0 mt-0.5" />
                <span>
                  <strong>Unopened & Sealed:</strong> For hygiene and safety standards, skincare and lip cosmetics returned due to change of mind must be unopened with unbroken tamper seals.
                </span>
              </li>
            </ul>
          </div>

          {/* 4 Step Process */}
          <div className="pt-4 border-t border-[#702044]/10">
            <h3 className="font-heading text-lg font-semibold text-[#702044] mb-4">
              How to Start a Return
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 font-body text-xs text-[#702044]/80">
              <div className="rounded-xl bg-[#FFF7FB] p-4 border border-[#702044]/10">
                <span className="font-heading text-base font-bold text-[#E86A9B]">01</span>
                <p className="font-semibold text-[#702044] mt-1">Submit Request</p>
                <p className="mt-1 text-[11px] text-[#702044]/60">Provide order # and photo of parcel</p>
              </div>
              <div className="rounded-xl bg-[#FFF7FB] p-4 border border-[#702044]/10">
                <span className="font-heading text-base font-bold text-[#E86A9B]">02</span>
                <p className="font-semibold text-[#702044] mt-1">Review</p>
                <p className="mt-1 text-[11px] text-[#702044]/60">Our concierge reviews within 4 hours</p>
              </div>
              <div className="rounded-xl bg-[#FFF7FB] p-4 border border-[#702044]/10">
                <span className="font-heading text-base font-bold text-[#E86A9B]">03</span>
                <p className="font-semibold text-[#702044] mt-1">Free Pickup</p>
                <p className="mt-1 text-[11px] text-[#702044]/60">Courier scheduled for parcel pickup</p>
              </div>
              <div className="rounded-xl bg-[#FFF7FB] p-4 border border-[#702044]/10">
                <span className="font-heading text-base font-bold text-[#E86A9B]">04</span>
                <p className="font-semibold text-[#702044] mt-1">Refund / Exchange</p>
                <p className="mt-1 text-[11px] text-[#702044]/60">Credited to GCash, Maya, or original card</p>
              </div>
            </div>
          </div>

          {/* Refund Timelines */}
          <div className="pt-4 border-t border-[#702044]/10 font-body text-xs text-[#702044]/75 space-y-1">
            <p><strong>GCash & Maya:</strong> 24–48 hours upon parcel arrival at our hub.</p>
            <p><strong>Credit/Debit Cards:</strong> 3–7 banking days depending on issuing bank.</p>
          </div>

          <div className="pt-2">
            <Link
              to="/help"
              className="inline-flex items-center gap-2 rounded-full bg-[#702044] px-8 py-3.5 font-body text-xs font-semibold text-[#FFF7FB] shadow-md hover:bg-[#4E122D]"
            >
              Start a return request
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
