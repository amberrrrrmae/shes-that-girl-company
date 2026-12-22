import React from 'react';
import { Truck, ShieldCheck, Clock, MapPin, Package } from 'lucide-react';
import { SHIPPING_ZONES } from '../data/allureData';
import { formatPrice } from '../lib/formatters';

export const ShippingPage: React.FC = () => {
  return (
    <div className="bg-[#FFF7FB] py-12 lg:py-20">
      <div className="mx-auto max-w-4xl px-5 sm:px-8">
        <div className="text-center max-w-xl mx-auto">
          <span className="label-caps text-[#E86A9B]">Nationwide Delivery</span>
          <h1 className="mt-2 font-heading text-4xl sm:text-5xl font-medium text-[#702044]">
            Shipping & Dispatch
          </h1>
          <p className="mt-3 font-body text-sm sm:text-base text-[#702044]/75">
            Same-day dispatch from Metro Manila. Free standard delivery on all orders over ₱1,500.
          </p>
        </div>

        {/* Zones Table */}
        <div className="mt-12 overflow-hidden rounded-[26px] bg-white border border-[#702044]/12 shadow-sm">
          <div className="p-6 sm:p-8 border-b border-[#702044]/10">
            <h2 className="font-heading text-2xl font-semibold text-[#702044]">
              Regional Shipping Zones & Rates
            </h2>
            <p className="mt-1 font-body text-xs text-[#702044]/65">
              Rates apply to parcels up to 3 kg. Orders over ₱1,500 automatically receive 100% free standard delivery.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left font-body text-xs sm:text-sm text-[#702044]">
              <thead className="bg-[#FBE4EE]/50 text-[#702044]/70 uppercase tracking-wider text-[11px] font-semibold border-b border-[#702044]/10">
                <tr>
                  <th className="py-4 px-6">Destination Region</th>
                  <th className="py-4 px-6">Major Cities Served</th>
                  <th className="py-4 px-6">Standard (3–5 Days)</th>
                  <th className="py-4 px-6">Express (1–2 Days)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#702044]/10">
                {SHIPPING_ZONES.map(z => (
                  <tr key={z.id} className="hover:bg-[#FFF7FB]">
                    <td className="py-4 px-6 font-semibold text-[#702044]">{z.name}</td>
                    <td className="py-4 px-6 text-[#702044]/75 text-xs">{z.cities.join(', ')}</td>
                    <td className="py-4 px-6 font-medium">{formatPrice(z.standard_fee)}</td>
                    <td className="py-4 px-6 font-medium text-[#E86A9B]">{formatPrice(z.express_fee)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Packaging note */}
        <div className="mt-10 rounded-[26px] bg-[#FBE4EE]/40 p-8 border border-[#702044]/10">
          <div className="flex items-start gap-4">
            <Package className="h-6 w-6 text-[#E86A9B] shrink-0 mt-1" />
            <div>
              <h3 className="font-heading text-xl font-medium text-[#702044]">
                The Allure Signature Unboxing
              </h3>
              <p className="mt-2 font-body text-sm text-[#702044]/75 leading-relaxed">
                Every bottle, jar and compact is cradled in recyclable blush honeycomb wrap, layered with scented plum tissue, and hand-tied with our grosgrain ribbon. We ensure fragile glass dropper bottles and soft pigments remain pristine throughout nationwide transit.
              </p>
            </div>
          </div>
        </div>

        {/* Delivery FAQs */}
        <div className="mt-12 space-y-4">
          <h3 className="font-heading text-2xl font-semibold text-[#702044]">
            Delivery Windows & FAQ
          </h3>
          <div className="space-y-3 font-body text-sm text-[#702044]/80">
            <p>
              <strong>Same-Day Dispatch:</strong> Orders placed before 2:00 PM PHT Monday through Saturday are packed and handed over to our verified courier partners that afternoon.
            </p>
            <p>
              <strong>Cash on Delivery (COD):</strong> Please prepare the exact cash amount when the rider arrives. You will receive an SMS alert on the morning of scheduled delivery.
            </p>
            <p>
              <strong>Tracking:</strong> You can track your parcel live anytime using our{' '}
              <a href="/track-order" className="underline font-semibold text-[#E86A9B]">
                Track Order
              </a>{' '}
              tool.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
