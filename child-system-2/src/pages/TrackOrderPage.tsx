import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Search, CheckCircle2, Clock, Truck, Package, MapPin, ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPrice, formatDateTime } from '../lib/formatters';

export const TrackOrderPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { orders } = useStore();

  const refParam = searchParams.get('ref') || '';
  const emailParam = searchParams.get('email') || '';

  const [orderNumber, setOrderNumber] = useState(refParam);
  const [email, setEmail] = useState(emailParam);
  const [foundOrder, setFoundOrder] = useState<any | null>(null);
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    if (refParam) {
      handleSearch(refParam, emailParam);
    }
  }, [refParam, emailParam]);

  const handleSearch = (num: string, mail: string) => {
    setSearched(true);
    const cleanNum = num.trim().toUpperCase();
    const cleanMail = mail.trim().toLowerCase();

    const match = orders.find(
      o =>
        o.order_number.toUpperCase() === cleanNum &&
        (!cleanMail || o.user_email.toLowerCase() === cleanMail)
    );

    setFoundOrder(match || null);
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSearch(orderNumber, email);
  };

  const steps = [
    { label: 'Placed', desc: 'Order received & confirmed' },
    { label: 'Packed', desc: 'Boxed in signature plum ribbon' },
    { label: 'Shipped', desc: 'Handed over to courier' },
    { label: 'Out for delivery', desc: 'Rider is en route' },
    { label: 'Delivered', desc: 'Successfully received' },
  ];

  const getStepIndex = (status: string) => {
    switch (status) {
      case 'Placed':
        return 0;
      case 'Packed':
        return 1;
      case 'Shipped':
        return 2;
      case 'Out for delivery':
        return 3;
      case 'Delivered':
        return 4;
      default:
        return 0;
    }
  };

  const currentStepIdx = foundOrder ? getStepIndex(foundOrder.status) : 0;

  return (
    <div className="bg-[#FFF7FB] py-12 lg:py-20">
      <div className="mx-auto max-w-4xl px-5 sm:px-8">
        <div className="text-center max-w-xl mx-auto">
          <span className="label-caps text-[#E86A9B]">Dispatch & Fulfillment</span>
          <h1 className="mt-2 font-heading text-4xl sm:text-5xl font-medium text-[#702044]">
            Track Your Ritual
          </h1>
          <p className="mt-3 font-body text-sm sm:text-base text-[#702044]/75">
            Enter your order number (e.g. ALR-202611-0184) and email address to inspect real-time courier movements.
          </p>
        </div>

        {/* Lookup Card */}
        <div className="mt-10 rounded-[28px] bg-white p-6 sm:p-10 border border-[#702044]/12 shadow-soft">
          <form onSubmit={onSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-5">
            <div className="sm:col-span-2">
              <label className="font-body text-xs font-semibold text-[#702044]/80">
                Order Number
              </label>
              <input
                type="text"
                required
                value={orderNumber}
                onChange={e => setOrderNumber(e.target.value)}
                placeholder="ALR-202611-0184"
                className="mt-1.5 h-11 w-full rounded-xl border border-[#702044]/20 bg-white px-3.5 font-body text-xs text-[#702044] focus:outline-none focus:border-[#702044]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="font-body text-xs font-semibold text-[#702044]/80">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="isabel.r@example.ph"
                className="mt-1.5 h-11 w-full rounded-xl border border-[#702044]/20 bg-white px-3.5 font-body text-xs text-[#702044] focus:outline-none focus:border-[#702044]"
              />
            </div>
            <div className="sm:col-span-1 flex items-end">
              <button
                type="submit"
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#702044] px-4 font-body text-xs font-semibold text-[#FFF7FB] shadow-md hover:bg-[#4E122D] transition-colors"
              >
                <Search className="h-4 w-4" />
                Track
              </button>
            </div>
          </form>

          {/* Result view */}
          {searched && !foundOrder && (
            <div className="mt-8 rounded-2xl bg-[#FBE4EE]/50 p-6 text-center text-xs font-body text-[#702044]/80">
              <p className="font-semibold text-[#702044] text-sm">No order found with those details.</p>
              <p className="mt-1">
                Please double check your order reference format (ALR-YYYYMM-####) or sign into your{' '}
                <Link to="/account" className="underline text-[#E86A9B]">
                  Account portal
                </Link>{' '}
                to see all orders.
              </p>
            </div>
          )}

          {foundOrder && (
            <div className="mt-10 border-t border-[#702044]/10 pt-8 space-y-8 animate-bloom">
              {/* Status Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#FBE4EE]/40 p-5 rounded-2xl border border-[#702044]/10">
                <div>
                  <span className="label-caps text-[#E86A9B]">Order Status</span>
                  <h2 className="mt-1 font-heading text-2xl font-semibold text-[#702044]">
                    {foundOrder.status}
                  </h2>
                  <p className="font-body text-xs text-[#702044]/70 mt-1">
                    Courier Tracking #{foundOrder.tracking_number || 'PH-ALR-882941'}
                  </p>
                </div>
                <div className="sm:text-right">
                  <p className="font-body text-xs font-semibold text-[#586c47]">
                    {foundOrder.eta}
                  </p>
                  <p className="font-body text-[11px] text-[#702044]/55 mt-1">
                    Placed on {formatDateTime(foundOrder.placed_at)}
                  </p>
                </div>
              </div>

              {/* Vertical Status Timeline with timestamps */}
              <div>
                <h3 className="font-heading text-lg font-semibold text-[#702044] mb-4">
                  Fulfilment Progress
                </h3>
                <div className="relative pl-8 space-y-8 border-l-2 border-[#702044]/15 ml-3">
                  {steps.map((st, i) => {
                    const isDone = i <= currentStepIdx;
                    const isCurrent = i === currentStepIdx;

                    return (
                      <div key={st.label} className="relative">
                        <span
                          className={`absolute -left-[41px] top-0 flex h-7 w-7 items-center justify-center rounded-full border-2 transition-all ${
                            isCurrent
                              ? 'bg-[#702044] border-white text-white shadow-md'
                              : isDone
                              ? 'bg-[#A7B897] border-white text-white'
                              : 'bg-white border-[#702044]/25 text-[#702044]/40'
                          }`}
                        >
                          {isDone ? <CheckCircle2 className="h-4 w-4" /> : <Clock className="h-3.5 w-3.5" />}
                        </span>
                        <div>
                          <p
                            className={`font-heading text-base font-semibold ${
                              isDone ? 'text-[#702044]' : 'text-[#702044]/45'
                            }`}
                          >
                            {st.label}
                          </p>
                          <p className="font-body text-xs text-[#702044]/65 mt-0.5">
                            {st.desc}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Items & Delivery Address */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-[#702044]/10 text-xs font-body text-[#702044]/80">
                <div>
                  <p className="font-semibold text-[#702044] mb-2">Package Items:</p>
                  <div className="space-y-2">
                    {foundOrder.items?.map((item: any, idx: number) => (
                      <div key={idx} className="flex justify-between items-center bg-[#FFF7FB] p-2 rounded-lg">
                        <span>{item.name} × {item.quantity}</span>
                        <span className="font-semibold text-[#702044]">{formatPrice(item.line_total)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="font-semibold text-[#702044] mb-2">Destination:</p>
                  <p>{foundOrder.customer_name}</p>
                  <p>{foundOrder.address_line}</p>
                  <p>{foundOrder.barangay}, {foundOrder.city}, {foundOrder.province}</p>
                  <p className="mt-2 text-[#702044]/60">Payment: {foundOrder.payment_method}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
