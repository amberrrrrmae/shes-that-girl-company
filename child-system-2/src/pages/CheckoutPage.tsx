import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Check,
  ChevronRight,
  ShieldCheck,
  Truck,
  CreditCard,
  MapPin,
  Sparkles,
  ArrowRight,
  ShoppingBag,
  Copy,
  Download,
  Upload,
} from 'lucide-react';
import {
  CHECKOUT_PAYMENT_METHODS,
  CheckoutPaymentMethod,
  PAYMENT_ACCOUNTS,
  encodeOrderNotesWithPayment,
  isCodPaymentMethod,
} from '../lib/paymentMeta';
import { useStore } from '../context/StoreContext';
import { formatPrice } from '../lib/formatters';
import { PH_17_REGIONS, BRAND_ASSETS } from '../data/allureData';
import { PhilippineAddressSelector } from '../components/common/PhilippineAddressSelector';
import {
  PhilippineAddressValue,
  findShippingZoneForRegion,
  loadPsgcDataset,
  resolveLegacyAddress,
  validatePhilippineAddress,
} from '../lib/psgc';

export const CheckoutPage: React.FC = () => {
  const {
    cart,
    cartSubtotal,
    cartCount,
    appliedCoupon,
    allurePointsRedeemed,
    currentUser,
    shippingZones,
    placeOrder,
  } = useStore();

  const navigate = useNavigate();

  // 4 Steps stepper
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Form Fields
  const [firstName, setFirstName] = useState(currentUser?.full_name?.split(' ')[0] || '');
  const [lastName, setLastName] = useState(currentUser?.full_name?.split(' ').slice(1).join(' ') || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [phone, setPhone] = useState(currentUser?.phone || '+63 ');
  const [geoAddr, setGeoAddr] = useState<PhilippineAddressValue>({
    region: '',
    region_code: undefined,
    province: '',
    province_code: undefined,
    city: '',
    city_code: undefined,
    barangay: '',
    barangay_code: undefined,
  });
  const [selectedSavedAddrId, setSelectedSavedAddrId] = useState<string>('');
  const [geoNeedsConfirm, setGeoNeedsConfirm] = useState(false);
  const [geoLegacyText, setGeoLegacyText] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [deliveryNotes, setDeliveryNotes] = useState('');

  const region = geoAddr.region;
  const province = geoAddr.province;
  const city = geoAddr.city;
  const barangay = geoAddr.barangay;

  const applySavedAddress = async (addr: NonNullable<typeof currentUser>['addresses'][number]) => {
    setSelectedSavedAddrId(addr.id);
    if (addr.full_name) {
      const parts = addr.full_name.trim().split(/\s+/);
      setFirstName(parts[0] || '');
      setLastName(parts.slice(1).join(' '));
    }
    if (addr.phone) setPhone(addr.phone);
    setAddressLine(addr.address_line || '');
    setPostalCode(addr.postal_code || '');
    setGeoLegacyText([addr.barangay, addr.city, addr.province, addr.region].filter(Boolean).join(', '));
    try {
      const ds = await loadPsgcDataset();
      const res = resolveLegacyAddress(ds, addr);
      setGeoAddr(res.resolved);
      setGeoNeedsConfirm(res.needsConfirmation);
    } catch {
      setGeoAddr({
        region: addr.region,
        region_code: addr.region_code,
        province: addr.province,
        province_code: addr.province_code,
        city: addr.city,
        city_code: addr.city_code,
        barangay: addr.barangay,
        barangay_code: addr.barangay_code,
      });
      setGeoNeedsConfirm(!addr.region_code || !addr.city_code || !addr.barangay_code);
    }
  };

  // Pre-fill default saved address once if customer is signed in
  React.useEffect(() => {
    if (!currentUser?.addresses?.length || selectedSavedAddrId || geoAddr.region_code) return;
    const def = currentUser.addresses.find(a => a.is_default) || currentUser.addresses[0];
    if (def) void applySavedAddress(def);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id]);

  // Shipping Method
  const [shippingMethod, setShippingMethod] = useState<'Standard' | 'Express' | 'Pick-up'>('Standard');

  // Payment Method
  const [paymentMethod, setPaymentMethod] = useState<CheckoutPaymentMethod>('MariBank QR');
  const [paymentReference, setPaymentReference] = useState('');
  const [paymentProofFile, setPaymentProofFile] = useState<File | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [paymentValidationError, setPaymentValidationError] = useState<string | null>(null);
  const [pendingOrderNumber, setPendingOrderNumber] = useState<string | null>(null);

  const selectedPayInfo = PAYMENT_ACCOUNTS[paymentMethod];

  const handleCopyAccount = async (value: string, key: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(prev => (prev === key ? null : prev)), 2000);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = value;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(prev => (prev === key ? null : prev)), 2000);
    }
  };

  // Order Confirmed State
  const [confirmedOrder, setConfirmedOrder] = useState<any | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);

  // Official PSGC region-code shipping lookup (never invent ₱0 when rate is unconfigured)
  const effectiveZones = shippingZones && shippingZones.length >= 18 ? shippingZones : PH_17_REGIONS;
  const matchedZone = geoAddr.region_code
    ? findShippingZoneForRegion(effectiveZones, geoAddr.region_code, geoAddr.region)
    : null;
  const shippingUnavailable =
    shippingMethod !== 'Pick-up' && Boolean(geoAddr.region_code) && !matchedZone;

  // Step 1 validation
  const isStep1Valid =
    firstName.trim() !== '' &&
    lastName.trim() !== '' &&
    email.includes('@') &&
    phone.trim().length >= 10 &&
    Boolean(geoAddr.region_code) &&
    Boolean(geoAddr.city_code) &&
    Boolean(geoAddr.barangay_code) &&
    addressLine.trim() !== '' &&
    !shippingUnavailable;

  // Shipping calculation from matched official zone
  let shippingFee = 0;
  if (shippingMethod === 'Pick-up') {
    shippingFee = 0;
  } else if (matchedZone) {
    shippingFee = shippingMethod === 'Express' ? matchedZone.express_fee : matchedZone.standard_fee;
  }

  if (matchedZone && (cartSubtotal >= 1500 || appliedCoupon?.type === 'free_shipping')) {
    shippingFee = 0;
  }

  // Discount calculation
  let couponDiscount = 0;
  if (appliedCoupon) {
    if (appliedCoupon.type === 'percent') {
      couponDiscount = Math.round((cartSubtotal * appliedCoupon.value) / 100);
    } else if (appliedCoupon.type === 'fixed') {
      couponDiscount = Math.min(appliedCoupon.value, cartSubtotal);
    }
  }

  const pointsDiscount = Math.round((allurePointsRedeemed / 100) * 50);
  const totalAmount = Math.max(0, cartSubtotal - couponDiscount - pointsDiscount + shippingFee);
  const pointsEarned = Math.floor(totalAmount / 100);

  const handlePlaceOrder = async () => {
    if (isSubmitting) return;
    setOrderError(null);
    const geoCheck = await validatePhilippineAddress(geoAddr);
    if (!geoCheck.valid) {
      setOrderError(geoCheck.error || 'Please confirm your Philippine delivery address.');
      return;
    }
    if (shippingUnavailable) {
      setOrderError('Shipping rate is currently unavailable for the selected region.');
      return;
    }
    if (selectedPayInfo.requiresReference && !paymentReference.trim()) {
      setOrderError('Please enter your transaction reference number in Step 3 before placing your order.');
      return;
    }
    setIsSubmitting(true);
    const fullName = `${firstName.trim()} ${lastName.trim()}`;
    const now = new Date();
    const idempotencyOrderNum =
      pendingOrderNumber ||
      `ALR-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}-${String(
        Math.floor(1000 + Math.random() * 9000)
      )}`;
    if (!pendingOrderNumber) {
      setPendingOrderNumber(idempotencyOrderNum);
    }
    const paymentState = isCodPaymentMethod(paymentMethod)
      ? 'Awaiting collection'
      : 'Pending verification';
    const encodedNotes = encodeOrderNotesWithPayment(deliveryNotes, {
      payment_state: paymentState,
      payment_reference: selectedPayInfo.requiresReference ? paymentReference.trim() : undefined,
      payment_proof_name: selectedPayInfo.requiresReference && paymentProofFile ? paymentProofFile.name : undefined,
    });

    const res = await placeOrder({
      orderNumber: idempotencyOrderNum,
      customerName: fullName,
      email,
      phone,
      addressLine,
      barangay,
      city,
      province,
      region,
      postalCode,
      shippingMethod,
      paymentMethod,
      paymentState,
      paymentReference: selectedPayInfo.requiresReference ? paymentReference.trim() : undefined,
      notes: encodedNotes,
    });

    setIsSubmitting(false);
    if (res.success && res.order) {
      setPendingOrderNumber(null);
      setConfirmedOrder({
        ...res.order,
        _displayPaymentState: paymentState,
        _displayPaymentRef: selectedPayInfo.requiresReference ? paymentReference.trim() : '',
      });
    } else {
      setOrderError(res.error || 'Could not place your order. Please review your details and retry.');
    }
  };

  // If cart is empty and no confirmed order, redirect to cart
  if (cart.length === 0 && !confirmedOrder) {
    return (
      <div className="bg-[#FFF7FB] py-20 text-center">
        <p className="font-heading text-2xl text-[#702044]">Your bag is empty.</p>
        <Link to="/shop" className="mt-4 inline-block font-body text-sm font-semibold text-[#E86A9B]">
          Return to shop →
        </Link>
      </div>
    );
  }

  // Order Confirmed View
  if (confirmedOrder) {
    return (
      <div className="bg-[#FFF7FB] py-16 lg:py-24">
        <div className="mx-auto max-w-2xl px-5 text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#702044] text-[#FFF7FB] shadow-soft mb-6">
            <Check className="h-10 w-10 stroke-[3]" />
          </div>

          <span className="label-caps text-[#E86A9B]">Thank you</span>
          <h1 className="mt-2 font-heading text-4xl sm:text-5xl font-medium text-[#702044]">
            Order confirmed
          </h1>
          <p className="mt-3 font-body text-base text-[#702044]/80">
            A confirmation receipt and tracking link have been dispatched to{' '}
            <strong className="text-[#702044]">{confirmedOrder.user_email}</strong>.
          </p>

          <div className="mt-10 rounded-[28px] bg-white p-8 border border-[#702044]/12 shadow-sm text-left space-y-4">
            <div className="flex items-center justify-between border-b border-[#702044]/10 pb-4">
              <div>
                <p className="font-body text-xs text-[#702044]/60">Order reference</p>
                <p className="font-heading text-xl font-semibold text-[#702044]">
                  {confirmedOrder.order_number}
                </p>
              </div>
              <div className="text-right">
                <p className="font-body text-xs text-[#702044]/60">
                  {confirmedOrder._displayPaymentState === 'Awaiting collection'
                    ? 'Amount due on delivery'
                    : 'Amount submitted'}
                </p>
                <p className="font-heading text-xl font-semibold text-[#702044]">
                  {formatPrice(confirmedOrder.total)}
                </p>
                <span className="mt-1 inline-flex rounded-full bg-[#FBE4EE] px-2.5 py-0.5 text-[10px] font-semibold text-[#702044]">
                  {confirmedOrder.payment_method} · {confirmedOrder._displayPaymentState || 'Pending verification'}
                </span>
              </div>
            </div>

            {confirmedOrder._displayPaymentRef && (
              <p className="text-xs font-body text-[#702044]/75">
                Transaction reference: <strong className="text-[#702044]">{confirmedOrder._displayPaymentRef}</strong>
              </p>
            )}

            <div className="grid grid-cols-2 gap-4 text-xs font-body text-[#702044]/80 py-2">
              <div>
                <p className="font-semibold text-[#702044]">Delivery to:</p>
                <p>{confirmedOrder.customer_name}</p>
                <p>{confirmedOrder.address_line}, {confirmedOrder.city}</p>
              </div>
              <div>
                <p className="font-semibold text-[#702044]">Estimated arrival:</p>
                <p className="text-[#586c47] font-semibold">{confirmedOrder.eta}</p>
                <p className="text-[#702044]/60 mt-1">
                  Allure Points earned: <strong>+{confirmedOrder.points_earned} pts</strong>
                </p>
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              to={`/track-order?ref=${confirmedOrder.order_number}&email=${encodeURIComponent(
                confirmedOrder.user_email
              )}`}
              className="rounded-full bg-[#702044] px-8 py-3.5 font-body text-sm font-semibold text-[#FFF7FB] shadow-md hover:bg-[#4E122D]"
            >
              Track my order
            </Link>
            <Link
              to="/shop"
              className="rounded-full border border-[#702044]/20 bg-white px-8 py-3.5 font-body text-sm font-semibold text-[#702044] hover:bg-[#FBE4EE]"
            >
              Continue shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#FFF7FB] py-12 lg:py-20">
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12">
        {/* Stepper Header (4 steps) */}
        <div className="mb-12">
          <div className="flex items-center justify-center gap-3 sm:gap-6 font-body text-xs sm:text-sm font-semibold">
            {[
              { num: 1, label: 'Delivery' },
              { num: 2, label: 'Shipping' },
              { num: 3, label: 'Payment' },
              { num: 4, label: 'Review' },
            ].map((s, idx) => {
              const isActive = step === s.num;
              const isDone = step > s.num;
              return (
                <div key={s.num} className="flex items-center gap-2 sm:gap-3">
                  {idx > 0 && (
                    <div
                      className={`h-[1px] w-6 sm:w-12 transition-colors ${
                        isDone ? 'bg-[#A7B897]' : 'bg-[#702044]/15'
                      }`}
                    />
                  )}
                  <div
                    onClick={() => {
                      if (isDone) setStep(s.num as any);
                    }}
                    className={`flex items-center gap-2 cursor-pointer transition-colors ${
                      isActive
                        ? 'text-[#702044]'
                        : isDone
                        ? 'text-[#586c47]'
                        : 'text-[#702044]/40'
                    }`}
                  >
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-full text-xs transition-all ${
                        isActive
                          ? 'bg-[#702044] text-[#FFF7FB] shadow-sm'
                          : isDone
                          ? 'bg-[#A7B897] text-white'
                          : 'bg-white border border-[#702044]/20 text-[#702044]/40'
                      }`}
                    >
                      {isDone ? <Check className="h-3.5 w-3.5 stroke-[3]" /> : s.num}
                    </span>
                    <span className="hidden sm:inline">{s.label}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Two Columns: Form Steps on Left, Sticky Summary on Right */}
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1.4fr_1fr] items-start">
          {/* Left Form Steps */}
          <div className="rounded-[30px] bg-white p-6 sm:p-10 border border-[#702044]/10 shadow-sm">
            {/* STEP 1: Delivery Information */}
            {step === 1 && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-heading text-2xl font-semibold text-[#702044]">
                    1. Delivery Information
                  </h2>
                  <p className="mt-1 font-body text-xs text-[#702044]/65">
                    Where should we dispatch your beautifully boxed ritual?
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="font-body text-xs font-semibold text-[#702044]/80">
                      First Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={firstName}
                      onChange={e => setFirstName(e.target.value)}
                      placeholder="e.g. Isabel"
                      className="mt-1.5 h-11 w-full rounded-xl border border-[#702044]/20 bg-white px-3.5 font-body text-xs text-[#702044] focus:outline-none focus:border-[#702044]"
                    />
                  </div>
                  <div>
                    <label className="font-body text-xs font-semibold text-[#702044]/80">
                      Last Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={lastName}
                      onChange={e => setLastName(e.target.value)}
                      placeholder="e.g. Rosales"
                      className="mt-1.5 h-11 w-full rounded-xl border border-[#702044]/20 bg-white px-3.5 font-body text-xs text-[#702044] focus:outline-none focus:border-[#702044]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="font-body text-xs font-semibold text-[#702044]/80">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="isabel@example.ph"
                      className="mt-1.5 h-11 w-full rounded-xl border border-[#702044]/20 bg-white px-3.5 font-body text-xs text-[#702044] focus:outline-none focus:border-[#702044]"
                    />
                  </div>
                  <div>
                    <label className="font-body text-xs font-semibold text-[#702044]/80">
                      Mobile Phone Number *
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={e => setPhone(e.target.value)}
                      placeholder="+63 917 123 4567"
                      className="mt-1.5 h-11 w-full rounded-xl border border-[#702044]/20 bg-white px-3.5 font-body text-xs text-[#702044] focus:outline-none focus:border-[#702044]"
                    />
                  </div>
                </div>

                {/* Saved addresses picker */}
                {currentUser?.addresses && currentUser.addresses.length > 0 && (
                  <div className="space-y-2">
                    <p className="font-body text-xs font-semibold text-[#702044]/80">
                      Saved Addresses
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {currentUser.addresses.map(addr => (
                        <button
                          key={addr.id}
                          type="button"
                          onClick={() => void applySavedAddress(addr)}
                          className={`rounded-full border px-3.5 py-1.5 font-body text-xs font-semibold transition-colors ${
                            selectedSavedAddrId === addr.id
                              ? 'border-[#702044] bg-[#702044] text-[#FFF7FB]'
                              : 'border-[#702044]/20 bg-white text-[#702044] hover:border-[#702044]'
                          }`}
                        >
                          {addr.label}
                          {addr.is_default ? ' (Default)' : ''}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSavedAddrId('');
                          setGeoNeedsConfirm(false);
                          setGeoAddr({
                            region: '',
                            region_code: undefined,
                            province: '',
                            province_code: undefined,
                            city: '',
                            city_code: undefined,
                            barangay: '',
                            barangay_code: undefined,
                          });
                          setAddressLine('');
                          setPostalCode('');
                        }}
                        className="rounded-full border border-dashed border-[#702044]/30 px-3.5 py-1.5 font-body text-xs font-semibold text-[#702044]/75 hover:border-[#702044]"
                      >
                        + New address
                      </button>
                    </div>
                  </div>
                )}

                <PhilippineAddressSelector
                  idPrefix="checkout-addr"
                  value={geoAddr}
                  needsLegacyConfirmation={geoNeedsConfirm}
                  legacyOriginalText={geoLegacyText}
                  onChange={nextGeo => {
                    setGeoAddr(nextGeo);
                    if (nextGeo.region_code && nextGeo.city_code && nextGeo.barangay_code) {
                      setGeoNeedsConfirm(false);
                    }
                  }}
                />

                {shippingUnavailable && (
                  <p className="rounded-xl border border-[#c52d5c]/35 bg-[#FBE4EE]/70 px-3.5 py-2.5 text-xs font-semibold text-[#c52d5c]">
                    Delivery rate is not yet configured for this region. Please select Store Pick-up or contact support.
                  </p>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="font-body text-xs font-semibold text-[#702044]/80">
                      Postal / ZIP Code
                    </label>
                    <input
                      type="text"
                      value={postalCode}
                      onChange={e => setPostalCode(e.target.value)}
                      placeholder="e.g. 5000"
                      className="mt-1.5 h-11 w-full rounded-xl border border-[#702044]/20 bg-white px-3.5 font-body text-xs text-[#702044] focus:outline-none focus:border-[#702044]"
                    />
                  </div>
                  <div>
                    <label className="font-body text-xs font-semibold text-[#702044]/80">
                      Matched Shipping Rate
                    </label>
                    <div className="mt-1.5 flex h-11 items-center rounded-xl border border-[#702044]/10 bg-[#FDF0F6]/70 px-3.5 font-body text-xs text-[#702044]/80">
                      {!geoAddr.region_code
                        ? 'Select a region to see rate'
                        : matchedZone
                          ? `${formatPrice(matchedZone.standard_fee)} standard · ${matchedZone.days}`
                          : 'Rate unavailable for this region'}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="font-body text-xs font-semibold text-[#702044]/80">
                    Street Address, House / Unit #, Building, Subdivision *
                  </label>
                  <input
                    type="text"
                    required
                    value={addressLine}
                    onChange={e => setAddressLine(e.target.value)}
                    placeholder="e.g. Villa Arevalo, 45 Guzman St."
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#702044]/20 bg-white px-3.5 font-body text-xs text-[#702044] focus:outline-none focus:border-[#702044]"
                  />
                </div>

                <div>
                  <label className="font-body text-xs font-semibold text-[#702044]/80">
                    Delivery Notes (Optional)
                  </label>
                  <input
                    type="text"
                    value={deliveryNotes}
                    onChange={e => setDeliveryNotes(e.target.value)}
                    placeholder="e.g. Gate code, landmark or leave at concierge"
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#702044]/20 bg-white px-3.5 font-body text-xs text-[#702044] focus:outline-none focus:border-[#702044]"
                  />
                </div>

                <div className="pt-4 flex justify-end">
                  <button
                    disabled={!isStep1Valid}
                    onClick={() => setStep(2)}
                    className="flex items-center gap-2 rounded-full bg-[#702044] px-8 py-3.5 font-body text-xs font-semibold text-[#FFF7FB] shadow-md hover:bg-[#4E122D] disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                  >
                    Continue to Shipping
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: Shipping Method */}
            {step === 2 && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-heading text-2xl font-semibold text-[#702044]">
                    2. Select Shipping Method
                  </h2>
                  <p className="mt-1 font-body text-xs text-[#702044]/65">
                    All deliveries are wrapped securely in signature plum tissue and boxes.
                  </p>
                </div>

                <div className="space-y-3.5">
                  {[
                    {
                      id: 'Standard',
                      title: 'Standard Nationwide Delivery',
                      days: matchedZone?.days || '3–5 business days',
                      fee: matchedZone?.standard_fee ?? 0,
                      unavailable: !matchedZone,
                    },
                    {
                      id: 'Express',
                      title: 'Express Priority Courier',
                      days: matchedZone ? `Express (${matchedZone.days})` : '1–2 business days',
                      fee: matchedZone?.express_fee ?? 0,
                      unavailable: !matchedZone,
                    },
                    {
                      id: 'Pick-up',
                      title: 'Store Pick-up (Iloilo City)',
                      days: 'Same-day availability at Allure Studio',
                      fee: 0,
                      unavailable: false,
                    },
                  ].map(method => {
                    const isSelected = shippingMethod === method.id;
                    const effectiveFee =
                      method.id === 'Pick-up'
                        ? 0
                        : cartSubtotal >= 1500 || appliedCoupon?.type === 'free_shipping'
                        ? 0
                        : method.fee;

                    return (
                      <div
                        key={method.id}
                        aria-disabled={method.unavailable}
                        onClick={() => {
                          if (!method.unavailable) setShippingMethod(method.id as any);
                        }}
                        className={`flex items-center justify-between p-5 rounded-[20px] border transition-all ${
                          method.unavailable
                            ? 'cursor-not-allowed opacity-50 bg-[#FDF0F6]/50 border-[#702044]/10'
                            : isSelected
                              ? 'cursor-pointer bg-[#FBE4EE]/50 border-[#702044] shadow-xs ring-1 ring-[#702044]'
                              : 'cursor-pointer bg-white border-[#702044]/15 hover:border-[#702044]/40'
                        }`}
                      >
                        <div className="flex items-center gap-3.5">
                          <span
                            className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                              isSelected
                                ? 'bg-[#702044] border-[#702044] text-white'
                                : 'border-[#702044]/30 bg-white'
                            }`}
                          >
                            {isSelected && <span className="h-2 w-2 rounded-full bg-white" />}
                          </span>
                          <div>
                            <p className="font-heading text-sm font-semibold text-[#702044]">
                              {method.title}
                            </p>
                            <p className="font-body text-xs text-[#702044]/60">{method.days}</p>
                          </div>
                        </div>

                        <span className="font-heading text-base font-semibold text-[#702044]">
                          {method.unavailable
                            ? 'Unavailable'
                            : effectiveFee === 0
                              ? 'FREE'
                              : formatPrice(effectiveFee)}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-4 flex justify-between">
                  <button
                    onClick={() => setStep(1)}
                    className="font-body text-xs font-semibold text-[#702044]/60 hover:text-[#702044]"
                  >
                    ← Back to Details
                  </button>
                  <button
                    onClick={() => setStep(3)}
                    className="flex items-center gap-2 rounded-full bg-[#702044] px-8 py-3.5 font-body text-xs font-semibold text-[#FFF7FB] shadow-md hover:bg-[#4E122D]"
                  >
                    Continue to Payment
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: Payment Method */}
            {step === 3 && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-heading text-2xl font-semibold text-[#702044]">
                    3. Payment Method
                  </h2>
                  <p className="mt-1 font-body text-xs text-[#702044]/65">
                    Select your preferred payment method. Bank and GCash transfers are verified before dispatch.
                  </p>
                </div>

                <div className="space-y-3">
                  {CHECKOUT_PAYMENT_METHODS.map(methodId => {
                    const pay = PAYMENT_ACCOUNTS[methodId];
                    const isSelected = paymentMethod === pay.id;
                    return (
                      <div key={pay.id} className="space-y-3">
                        <button
                          type="button"
                          onClick={() => {
                            setPaymentMethod(pay.id);
                            setPaymentValidationError(null);
                            setPaymentReference('');
                            setPaymentProofFile(null);
                          }}
                          className={`flex w-full items-center justify-between p-4.5 rounded-[20px] border text-left cursor-pointer transition-all ${
                            isSelected
                              ? 'bg-[#FBE4EE]/50 border-[#702044] shadow-xs ring-1 ring-[#702044]'
                              : 'bg-white border-[#702044]/15 hover:border-[#702044]/40'
                          }`}
                        >
                          <div className="flex items-center gap-3.5">
                            <span
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                                isSelected
                                  ? 'bg-[#702044] border-[#702044] text-white'
                                  : 'border-[#702044]/30 bg-white'
                              }`}
                            >
                              {isSelected && <span className="h-2 w-2 rounded-full bg-white" />}
                            </span>
                            <div>
                              <p className="font-heading text-sm font-semibold text-[#702044]">
                                {pay.title}
                              </p>
                              <p className="font-body text-[11px] text-[#702044]/60">{pay.shortNote}</p>
                            </div>
                          </div>
                        </button>

                        {isSelected && (
                          <div
                            key={`panel-${pay.id}`}
                            className="rounded-[22px] border border-[#702044]/15 bg-[#FFF7FB] p-4 sm:p-5 space-y-4"
                          >
                            {pay.id === 'Cash on Delivery' ? (
                              <div className="flex items-start gap-3">
                                <Truck className="h-5 w-5 shrink-0 text-[#702044] mt-0.5" />
                                <div>
                                  <p className="font-heading text-sm font-semibold text-[#702044]">
                                    Pay when your order arrives.
                                  </p>
                                  <p className="mt-1 font-body text-xs text-[#702044]/70">
                                    Amount due on delivery: <strong className="text-[#702044]">{formatPrice(totalAmount)}</strong>. No transaction reference or payment proof required. Saved as <strong>Awaiting collection</strong>.
                                  </p>
                                </div>
                              </div>
                            ) : (
                              <>
                                <div className="flex flex-col sm:flex-row gap-4 items-center sm:items-start">
                                  {pay.qrPath && (
                                    <div className="shrink-0 w-full max-w-[230px] rounded-2xl bg-white p-3 border border-[#702044]/12 shadow-xs text-center space-y-2.5">
                                      <p className="font-body text-[10px] font-bold uppercase tracking-[0.18em] text-[#E86A9B]">
                                        Scan to pay
                                      </p>
                                      <img
                                        src={pay.qrPath}
                                        alt={`${pay.title} QR for ${pay.recipient}`}
                                        className="w-full h-auto rounded-xl object-contain bg-white"
                                      />
                                      <a
                                        href={pay.qrPath}
                                        download={pay.qrDownloadName || `${pay.id}.jpg`}
                                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-[#702044]/20 bg-[#FFF7FB] px-3 py-2 font-body text-[11px] font-semibold text-[#702044] hover:bg-[#FBE4EE]"
                                      >
                                        <Download className="h-3.5 w-3.5" />
                                        Save QR
                                      </a>
                                    </div>
                                  )}

                                  <div className="flex-1 w-full space-y-3 text-xs font-body">
                                    <div className="rounded-2xl bg-white p-3.5 border border-[#702044]/10 space-y-1.5">
                                      <p className="text-[10px] uppercase tracking-[0.16em] text-[#E86A9B] font-semibold">
                                        {pay.qrPath ? 'Scan to pay details' : 'Transfer details'}
                                      </p>
                                      <p className="text-[#702044]/75">
                                        Recipient: <strong className="text-[#702044]">{pay.recipient}</strong>
                                      </p>
                                      <p className="text-[#702044]/75">
                                        {pay.accountLabel}: <strong className="text-[#702044] font-mono">{pay.accountValue}</strong>
                                      </p>
                                      <p className="text-[#702044]/75">
                                        Exact amount due:{' '}
                                        <strong className="font-heading text-base text-[#702044]">
                                          {formatPrice(totalAmount)}
                                        </strong>
                                      </p>

                                      {pay.copyLabel && pay.accountValue && (
                                        <button
                                          type="button"
                                          onClick={() => { void handleCopyAccount(pay.accountValue!, pay.id); }}
                                          className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#702044] px-4 py-1.5 text-[11px] font-semibold text-white hover:bg-[#4E122D]"
                                        >
                                          {copiedKey === pay.id ? (
                                            <>
                                              <Check className="h-3.5 w-3.5" /> Copied
                                            </>
                                          ) : (
                                            <>
                                              <Copy className="h-3.5 w-3.5" /> {pay.copyLabel}
                                            </>
                                          )}
                                        </button>
                                      )}
                                    </div>

                                    <div className="space-y-2.5">
                                      <div>
                                        <label
                                          htmlFor={`ref-${pay.id}`}
                                          className="block text-[11px] font-semibold text-[#702044] mb-1"
                                        >
                                          Transaction Reference Number <span className="text-[#E86A9B]">*</span>
                                        </label>
                                        <input
                                          id={`ref-${pay.id}`}
                                          type="text"
                                          value={paymentReference}
                                          onChange={e => {
                                            setPaymentReference(e.target.value);
                                            if (paymentValidationError) setPaymentValidationError(null);
                                          }}
                                          placeholder="Enter reference # from your bank/e-wallet receipt"
                                          className="h-10 w-full rounded-full border border-[#702044]/20 bg-white px-4 text-xs text-[#702044] focus:border-[#E86A9B] focus:outline-none"
                                        />
                                      </div>

                                      <div>
                                        <label
                                          htmlFor={`proof-${pay.id}`}
                                          className="block text-[11px] font-semibold text-[#702044] mb-1"
                                        >
                                          Proof of Payment (Optional · private)
                                        </label>
                                        <label
                                          htmlFor={`proof-${pay.id}`}
                                          className="flex items-center gap-2 rounded-2xl border border-dashed border-[#702044]/25 bg-white px-4 py-2.5 text-[11px] text-[#702044]/75 cursor-pointer hover:border-[#702044]/50"
                                        >
                                          <Upload className="h-3.5 w-3.5 shrink-0 text-[#E86A9B]" />
                                          <span className="truncate">
                                            {paymentProofFile ? paymentProofFile.name : 'Upload screenshot or PDF receipt (kept private)'}
                                          </span>
                                          <input
                                            id={`proof-${pay.id}`}
                                            type="file"
                                            accept="image/*,.pdf"
                                            className="sr-only"
                                            onChange={e => setPaymentProofFile(e.target.files?.[0] || null)}
                                          />
                                        </label>
                                      </div>

                                      <p className="text-[10.5px] text-[#702044]/60">
                                        Order will be saved as <strong>Pending verification</strong> until our team confirms the transfer.
                                      </p>
                                    </div>
                                  </div>
                                </div>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {paymentValidationError && (
                  <p className="rounded-2xl border border-[#E86A9B]/40 bg-[#FBE4EE]/70 px-4 py-2.5 text-xs font-semibold text-[#702044]">
                    {paymentValidationError}
                  </p>
                )}

                <div className="pt-4 flex justify-between">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="font-body text-xs font-semibold text-[#702044]/60 hover:text-[#702044]"
                  >
                    ← Back to Shipping
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (selectedPayInfo.requiresReference && !paymentReference.trim()) {
                        setPaymentValidationError('Please enter your transaction reference number after transferring before continuing.');
                        return;
                      }
                      setPaymentValidationError(null);
                      setStep(4);
                    }}
                    className="flex items-center gap-2 rounded-full bg-[#702044] px-8 py-3.5 font-body text-xs font-semibold text-[#FFF7FB] shadow-md hover:bg-[#4E122D]"
                  >
                    Review Order
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 4: Review Your Order */}
            {step === 4 && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-heading text-2xl font-semibold text-[#702044]">
                    4. Review & Confirm Order
                  </h2>
                  <p className="mt-1 font-body text-xs text-[#702044]/65">
                    Please verify your shipping destination, items, and billing totals.
                  </p>
                </div>

                {/* Summary Blocks */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 rounded-[20px] bg-[#FBE4EE]/35 p-5 border border-[#702044]/10 text-xs font-body text-[#702044]/80">
                  <div>
                    <p className="font-semibold text-[#702044]">Ship to:</p>
                    <p>{firstName} {lastName}</p>
                    <p>{addressLine}</p>
                    <p>{[barangay, city, province, region].filter(Boolean).join(', ')}{postalCode ? ` ${postalCode}` : ''}</p>
                    <p>{phone}</p>
                    <button
                      onClick={() => setStep(1)}
                      className="mt-2 text-[#E86A9B] font-semibold underline"
                    >
                      Edit details
                    </button>
                  </div>
                  <div>
                    <p className="font-semibold text-[#702044]">Method & Payment:</p>
                    <p>Shipping: {shippingMethod}</p>
                    <p>Payment: {paymentMethod}</p>
                    <p>
                      Payment status:{' '}
                      <strong>
                        {isCodPaymentMethod(paymentMethod)
                          ? 'Awaiting collection'
                          : 'Pending verification'}
                      </strong>
                    </p>
                    {selectedPayInfo.requiresReference && paymentReference.trim() && (
                      <p>Ref: {paymentReference.trim()}</p>
                    )}
                    {deliveryNotes && <p className="mt-1 italic">Note: "{deliveryNotes}"</p>}
                    <button
                      onClick={() => setStep(3)}
                      className="mt-2 text-[#E86A9B] font-semibold underline"
                    >
                      Change payment
                    </button>
                  </div>
                </div>

                {/* Item List */}
                <div className="divide-y divide-[#702044]/10">
                  {cart.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between py-3 font-body text-xs">
                      <div className="flex items-center gap-3">
                        <img
                          src={item.product.images?.[0]}
                          alt={item.product.name}
                          className="h-10 w-10 rounded-lg object-cover bg-[#FBE4EE]"
                        />
                        <div>
                          <p className="font-semibold text-[#702044]">{item.product.name}</p>
                          <p className="text-[#702044]/60">Qty: {item.quantity}</p>
                        </div>
                      </div>
                      <span className="font-heading font-semibold text-sm text-[#702044]">
                        {formatPrice(
                          (item.product.sale_price && item.product.sale_price > 0
                            ? item.product.sale_price
                            : item.product.price) * item.quantity
                        )}
                      </span>
                    </div>
                  ))}
                </div>

                {orderError && (
                  <div className="rounded-2xl border border-[#E86A9B]/40 bg-[#FBE4EE]/70 px-4 py-3 text-xs font-semibold text-[#702044]">
                    {orderError}
                  </div>
                )}

                <div className="pt-4 flex justify-between items-center">
                  <button
                    onClick={() => setStep(3)}
                    className="font-body text-xs font-semibold text-[#702044]/60 hover:text-[#702044]"
                  >
                    ← Back to Payment
                  </button>

                  <button
                    disabled={isSubmitting}
                    onClick={() => { void handlePlaceOrder(); }}
                    className="flex items-center gap-2 rounded-full bg-[#702044] px-10 py-4 font-body text-sm font-semibold text-[#FFF7FB] shadow-md hover:bg-[#4E122D] active:scale-[0.98] disabled:opacity-50"
                  >
                    {isSubmitting ? 'Placing ritual...' : `Place order · ${formatPrice(totalAmount)}`}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Sticky Order Summary */}
          <div className="lg:sticky lg:top-28">
            <div className="rounded-[28px] bg-white p-6 sm:p-8 border border-[#702044]/10 shadow-sm space-y-5">
              <h3 className="font-heading text-xl font-semibold text-[#702044]">
                Order Summary ({cartCount})
              </h3>

              <div className="space-y-3 font-body text-xs text-[#702044]/75 pb-5 border-b border-[#702044]/10">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-semibold text-[#702044]">{formatPrice(cartSubtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Shipping fee</span>
                  <span>{shippingFee === 0 ? 'FREE' : formatPrice(shippingFee)}</span>
                </div>
                {appliedCoupon && (
                  <div className="flex justify-between text-[#E86A9B] font-medium">
                    <span>Coupon ({appliedCoupon.code})</span>
                    <span>-{formatPrice(couponDiscount)}</span>
                  </div>
                )}
                {allurePointsRedeemed > 0 && (
                  <div className="flex justify-between text-[#586c47] font-medium">
                    <span>Points redeemed ({allurePointsRedeemed} pts)</span>
                    <span>-{formatPrice(pointsDiscount)}</span>
                  </div>
                )}
              </div>

              <div className="flex items-baseline justify-between pt-2">
                <span className="font-heading text-base font-semibold text-[#702044]">Total</span>
                <span className="font-heading text-2xl font-bold text-[#702044]">
                  {formatPrice(totalAmount)}
                </span>
              </div>

              <div className="rounded-xl bg-[#FBE4EE]/40 p-3 text-center">
                <p className="font-body text-xs text-[#702044]/75">
                  You will earn <strong className="font-semibold text-[#E86A9B]">+{pointsEarned} Allure Points</strong> with this order.
                </p>
              </div>

              <div className="pt-2 flex items-center justify-center gap-1.5 font-body text-[11px] text-[#702044]/60">
                <ShieldCheck className="h-4 w-4 text-[#E86A9B]" /> 256-bit encrypted checkout
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
