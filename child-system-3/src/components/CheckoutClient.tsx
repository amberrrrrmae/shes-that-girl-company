'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Lock, Check, ShoppingBag, Loader2, Tag, Sparkles, X, Copy, Download, Upload } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { BrandLogo } from '@/components/BrandLogo';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useToast } from '@/components/Toaster';
import { PhAddressSelector } from '@/components/PhAddressSelector';
import { PsgcAddressValue, validatePsgcAddress } from '@/lib/psgc-data';
import { createOrder } from '@/lib/data';
import {
  getCoupons,
  getRedeemableProductMap,
  getShippingZones,
  getStoreSettings,
  mapProvinceToPh17Region,
} from '@/lib/admin-data';
import {
  DEFAULT_EARN_RATE_PESO,
  LS_REWARDS_LEDGER_EXTRA,
  LS_REWARDS_MAP,
  POINTS_CAP,
  REDEEM_POINTS_COST,
  buildRedemptionNoteTag,
  computeCappedEarn,
  computePurchasePoints,
  computeTier,
  isProductEligibleForRedemption,
} from '@/lib/points';
import { getCustomerRewardsData } from '@/lib/account-data';
import { CartItem, Coupon, CustomerReward, Order, PaymentMethod, RewardsLedgerEntry, ShippingZone } from '@/lib/types';
import { formatCurrency } from '@/lib/format';

export function CheckoutClient() {
  const searchParams = useSearchParams();
  const isBuyNow = searchParams.get('mode') === 'buy_now';
  const { user } = useAuth();
  const { items: bagItems, subtotal: bagSubtotal, clearCart } = useCart();
  const { toast } = useToast();

  // Buy Now isolated single-item state (preserves shopping bag)
  const [buyNowItem, setBuyNowItem] = useState<CartItem | null>(null);
  const [buyNowReady, setBuyNowReady] = useState(!isBuyNow);

  useEffect(() => {
    if (!isBuyNow) {
      setBuyNowItem(null);
      setBuyNowReady(true);
      return;
    }
    try {
      const raw = sessionStorage.getItem('fitte:buy_now');
      if (raw) {
        const parsed = JSON.parse(raw) as CartItem;
        if (parsed?.product?.slug) setBuyNowItem(parsed);
      }
    } catch {
      setBuyNowItem(null);
    } finally {
      setBuyNowReady(true);
    }
  }, [isBuyNow]);

  const items = useMemo(
    () => (isBuyNow ? (buyNowItem ? [buyNowItem] : []) : bagItems),
    [isBuyNow, buyNowItem, bagItems]
  );
  const subtotal = useMemo(
    () =>
      isBuyNow
        ? buyNowItem
          ? buyNowItem.product.price * buyNowItem.quantity
          : 0
        : bagSubtotal,
    [isBuyNow, buyNowItem, bagSubtotal]
  );

  // Live Studio config (shipping_zones, coupons, customer rewards)
  const [zones, setZones] = useState<ShippingZone[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [reward, setReward] = useState<CustomerReward | null>(null);

  // Coupon & Rewards UI state
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [redeemPoints, setRedeemPoints] = useState(false);
  const [redeemItemId, setRedeemItemId] = useState<string>('');
  const [redeemableMap, setRedeemableMap] = useState<Record<string, boolean>>({});
  const [earnRatePeso, setEarnRatePeso] = useState<number>(DEFAULT_EARN_RATE_PESO);
  const [emailStatusMsg, setEmailStatusMsg] = useState<string | null>(null);
  const checkoutAttemptKeyRef = useRef<string>(`chk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);

  // Form State
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [psgc, setPsgc] = useState<PsgcAddressValue>({
    region: 'NCR (Metro Manila)',
    province: '',
    city: 'City of Makati',
    barangay: 'Legaspi Village (San Lorenzo)',
    postalCode: '1229',
  });
  const [postalCode, setPostalCode] = useState('1229');
  const [notes, setNotes] = useState('');
  type CheckoutPayChoice = 'maribank_qr' | 'landbank_qr' | 'gcash' | 'cod';
  const [payChoice, setPayChoice] = useState<CheckoutPayChoice>('maribank_qr');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bank_transfer');
  const [paymentRef, setPaymentRef] = useState('');
  const [proofFileName, setProofFileName] = useState<string>('');
  const [proofError, setProofError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const selectPayChoice = (choice: CheckoutPayChoice) => {
    setPayChoice(choice);
    setPaymentMethod(
      choice === 'cod'
        ? 'cash_on_delivery'
        : choice === 'gcash'
        ? 'e_wallet'
        : 'bank_transfer'
    );
    setPaymentRef('');
    setProofFileName('');
    setProofError(null);
    setErrors((prev) => {
      const next = { ...prev };
      delete next.paymentRef;
      return next;
    });
  };

  const handleCopyText = async (value: string, key: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      toast({ title: 'Copied', description: `${label} copied to clipboard.` });
      setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 2000);
    } catch {
      toast({ title: 'Copy failed', description: value });
    }
  };

  const handleProofUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    setProofError(null);
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setProofError('Upload a PNG, JPG, or WEBP screenshot.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setProofError('Screenshot must be 5MB or smaller.');
      return;
    }
    setProofFileName(file.name);
  };

  // Inline Validation Errors
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const submittingRef = useRef(false);
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);

  useEffect(() => {
    setRedeemableMap(getRedeemableProductMap());
    Promise.all([getShippingZones(), getCoupons(), getStoreSettings()])
      .then(([z, c, s]) => {
        setZones(z);
        setCoupons(c);
        if (s?.earn_rate_peso) setEarnRatePeso(s.earn_rate_peso);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!user?.email) {
      setReward(null);
      setRedeemPoints(false);
      return;
    }
    if (!fullName && user.name) setFullName(user.name);
    if (!email) setEmail(user.email);
    getCustomerRewardsData(user.email)
      .then((res) => setReward(res.reward))
      .catch(() => setReward(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.email]);

  // Match active shipping zone from PSGC region
  const matchedZone = useMemo(() => {
    const key = psgc.region || mapProvinceToPh17Region(psgc.province || psgc.city);
    return (
      zones.find((z) => z.is_active && z.region === key) ||
      zones.find((z) => z.is_active && z.region.toLowerCase().includes(key.split(' ')[0].toLowerCase())) ||
      null
    );
  }, [zones, psgc.region, psgc.province, psgc.city]);

  const baseShippingFee = matchedZone ? matchedZone.standard_fee : 150;
  const freeShipByThreshold = subtotal >= 2500;
  const freeShipByCoupon = appliedCoupon?.type === 'free_shipping';
  const liveShipping = freeShipByThreshold || freeShipByCoupon ? 0 : baseShippingFee;

  const couponDiscount = useMemo(() => {
    if (!appliedCoupon || appliedCoupon.type === 'free_shipping') return 0;
    if (appliedCoupon.type === 'percent') {
      return Math.min(subtotal, Math.round((subtotal * appliedCoupon.value) / 100));
    }
    return Math.min(subtotal, appliedCoupon.value);
  }, [appliedCoupon, subtotal]);

  // Eligible items in the current order for 500-point redemption (1 unit max per order)
  const eligibleItems = useMemo(
    () => items.filter((it) => isProductEligibleForRedemption(it.product, redeemableMap)),
    [items, redeemableMap]
  );

  useEffect(() => {
    if (eligibleItems.length > 0 && !eligibleItems.some((it) => it.id === redeemItemId)) {
      setRedeemItemId(eligibleItems[0].id);
    }
    if (eligibleItems.length === 0 && redeemPoints) {
      setRedeemPoints(false);
    }
  }, [eligibleItems, redeemItemId, redeemPoints]);

  const selectedRedeemItem = useMemo(
    () => eligibleItems.find((it) => it.id === redeemItemId) || eligibleItems[0] || null,
    [eligibleItems, redeemItemId]
  );

  const canRedeem500 = Boolean(reward && reward.points >= REDEEM_POINTS_COST && selectedRedeemItem);
  const pointsUsed = redeemPoints && canRedeem500 ? REDEEM_POINTS_COST : 0;
  const pointsDiscount = redeemPoints && canRedeem500 && selectedRedeemItem
    ? selectedRedeemItem.product.price // Strictly ONE eligible unit free per order
    : 0;
  const remainingPointsBalance = reward ? Math.max(0, reward.points - pointsUsed) : 0;

  const totalDiscount = couponDiscount + pointsDiscount;
  const liveTotal = Math.max(0, subtotal - totalDiscount) + liveShipping;
  const isZeroTotal = liveTotal === 0 && pointsUsed >= REDEEM_POINTS_COST;

  const handleApplyCoupon = () => {
    setCouponError(null);
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      setCouponError('Enter a voucher code.');
      return;
    }
    const found = coupons.find((c) => c.code.toUpperCase() === code);
    if (!found) {
      setCouponError('Voucher code not found.');
      return;
    }
    if (found.status !== 'Active') {
      setCouponError(`Voucher is ${found.status.toLowerCase()}.`);
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    if (found.expiry_date && found.expiry_date < today) {
      setCouponError('This voucher has expired.');
      return;
    }
    if (found.usage_limit > 0 && found.used_count >= found.usage_limit) {
      setCouponError('This voucher has reached its usage limit.');
      return;
    }
    if (subtotal < found.min_spend) {
      setCouponError(`Minimum spend of ${formatCurrency(found.min_spend)} required.`);
      return;
    }
    setAppliedCoupon(found);
    setCouponInput('');
    toast({ title: 'Voucher applied', description: `${found.code} applied to your order.` });
  };

  const validate = (): boolean => {
    const errs: Record<string, string> = {};

    // name 2–120
    if (fullName.trim().length < 2 || fullName.trim().length > 120) {
      errs.fullName = 'Full name must be between 2 and 120 characters.';
    }

    // valid email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      errs.email = 'Please provide a valid email address.';
    }

    // phone 6–30
    if (phone.trim().length < 6 || phone.trim().length > 30) {
      errs.phone = 'Mobile number must be between 6 and 30 characters.';
    }

    // address 4–240
    if (address.trim().length < 4 || address.trim().length > 240) {
      errs.address = 'Street address must be between 4 and 240 characters.';
    }

    // PSGC address validation (NCR allows empty province)
    const psgcErr = validatePsgcAddress(psgc);
    if (psgcErr) {
      errs.psgc = psgcErr;
    }

    // postal 3–12
    if (postalCode.trim().length < 3 || postalCode.trim().length > 12) {
      errs.postalCode = 'Postal code must be between 3 and 12 characters.';
    }

    // Require manual payment reference for MariBank QR, LANDBANK QR & GCash ONLY when an amount is still due
    if (!isZeroTotal && (payChoice === 'maribank_qr' || payChoice === 'landbank_qr' || payChoice === 'gcash')) {
      if (paymentRef.trim().length < 4) {
        const label =
          payChoice === 'maribank_qr'
            ? 'MariBank'
            : payChoice === 'landbank_qr'
            ? 'LANDBANK'
            : 'GCash';
        errs.paymentRef = `Enter your ${label} transaction reference number (min 4 characters).`;
      }
    }

    // notes <= 400
    if (notes.length > 400) {
      errs.notes = 'Order notes cannot exceed 400 characters.';
    }

    // 1–20 line items
    if (items.length < 1 || items.length > 20) {
      errs.general = 'Your bag must contain between 1 and 20 line items.';
    }

    // quantity 1–10 per line
    for (const item of items) {
      if (item.quantity < 1 || item.quantity > 10) {
        errs.general = `Item "${item.product.name}" quantity must be between 1 and 10.`;
        break;
      }
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current || busy) return;

    if (!validate()) {
      return;
    }

    submittingRef.current = true;
    setBusy(true);

    try {
      const composedAddress = psgc.barangay
        ? `${address.trim()}, Brgy. ${psgc.barangay}`
        : address.trim();
      const storedProvince = psgc.province || 'Metro Manila';

      const methodTag = isZeroTotal
        ? 'Method: 500 Atelier Points (₱0 due)'
        : payChoice === 'maribank_qr'
        ? 'Method: MariBank QR'
        : payChoice === 'landbank_qr'
        ? 'Method: LANDBANK QR'
        : payChoice === 'gcash'
        ? 'Method: GCash'
        : 'Method: Cash on Delivery';

      const redemptionTag =
        pointsUsed >= REDEEM_POINTS_COST && selectedRedeemItem
          ? buildRedemptionNoteTag(
              selectedRedeemItem.product.name,
              selectedRedeemItem.color,
              selectedRedeemItem.size,
              selectedRedeemItem.product.price
            )
          : '';

      const promoTags = [
        methodTag,
        !isZeroTotal && payChoice !== 'cod' && paymentRef.trim() ? `Ref: ${paymentRef.trim()}` : '',
        !isZeroTotal && payChoice !== 'cod' && proofFileName ? `Proof: ${proofFileName}` : '',
        appliedCoupon ? `Voucher: ${appliedCoupon.code} (-${formatCurrency(couponDiscount)})` : '',
        redemptionTag,
        matchedZone ? `Zone: ${matchedZone.region} (${matchedZone.eta_days})` : '',
      ]
        .filter(Boolean)
        .join(' | ');
      const mergedNotes = [notes.trim(), promoTags].filter(Boolean).join(' · ').slice(0, 400);

      // Re-validate redemption via backend BEFORE marking points deducted, only after order saves
      const order = await createOrder({
        customer_name: fullName.trim(),
        customer_email: email.trim(),
        customer_phone: phone.trim(),
        address: composedAddress,
        city: psgc.city.trim(),
        province: storedProvince,
        postal_code: postalCode.trim(),
        notes: mergedNotes,
        payment_method: isZeroTotal ? 'cash_on_delivery' : paymentMethod,
        channel: 'web',
        status: isZeroTotal ? 'paid' : 'pending',
        item_count: items.reduce((acc, i) => acc + i.quantity, 0),
        items: items.map((i) => ({
          product_slug: i.product.slug,
          size: i.size,
          color: i.color,
          quantity: i.quantity
        }))
      });

      // Deduct 500 points + award capped earn points ONLY after order saved successfully
      const acctEmail = (user?.email || email.trim()).toLowerCase();
      const acctName = user?.name || fullName.trim();
      const persistLocalPoints = (rewRow: CustomerReward, ledRow: RewardsLedgerEntry) => {
        try {
          const map = JSON.parse(localStorage.getItem(LS_REWARDS_MAP) || '{}') as Record<string, CustomerReward>;
          map[acctEmail] = rewRow;
          localStorage.setItem(LS_REWARDS_MAP, JSON.stringify(map));
          const list = JSON.parse(localStorage.getItem(LS_REWARDS_LEDGER_EXTRA) || '[]') as RewardsLedgerEntry[];
          if (!list.some((x) => x.id === ledRow.id)) {
            localStorage.setItem(LS_REWARDS_LEDGER_EXTRA, JSON.stringify([ledRow, ...list]));
          }
        } catch {
          // ignore
        }
      };

      let workingBalance = reward?.points ?? 0;

      if (pointsUsed >= REDEEM_POINTS_COST && selectedRedeemItem && user?.email) {
        const redeemKey = `redeem-${checkoutAttemptKeyRef.current}-${order.order_number}`;
        try {
          const rRes = await fetch('/api/points', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'redeem',
              email: acctEmail,
              name: acctName,
              currentPoints: workingBalance,
              productSlug: selectedRedeemItem.product.slug,
              productName: selectedRedeemItem.product.name,
              orderNumber: order.order_number,
              idempotencyKey: redeemKey,
            }),
          }).then((r) => r.json());
          if (rRes?.ok) {
            workingBalance = rRes.nextBalance;
            persistLocalPoints(rRes.reward, rRes.ledgerEntry);
          }
        } catch {
          const nextBal = Math.max(0, workingBalance - REDEEM_POINTS_COST);
          workingBalance = nextBal;
          persistLocalPoints(
            { email: acctEmail, name: acctName, tier: computeTier(nextBal), points: nextBal, updated_at: new Date().toISOString() },
            {
              id: `rl-idem-${redeemKey}`,
              customer_email: acctEmail,
              delta: -REDEEM_POINTS_COST,
              balance_after: nextBal,
              reason: `Redeemed 500 Atelier Points on ${order.order_number} (1x ${selectedRedeemItem.product.name})`,
              created_by: acctEmail,
              created_at: new Date().toISOString(),
            }
          );
        }
      }

      // Earn new points strictly on the non-redeemed paid subtotal (excludes redeemed unit!)
      const earnableSubtotal = Math.max(0, subtotal - pointsDiscount - couponDiscount);
      const rawEarn = computePurchasePoints(earnableSubtotal, earnRatePeso);
      if (user?.email && rawEarn > 0) {
        const earnKey = `earn-${order.order_number}`;
        try {
          const eRes = await fetch('/api/points', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'earn',
              email: acctEmail,
              name: acctName,
              currentPoints: workingBalance,
              earnableAmount: earnableSubtotal,
              earnRatePeso,
              orderNumber: order.order_number,
              idempotencyKey: earnKey,
            }),
          }).then((r) => r.json());
          if (eRes?.ok && !eRes.duplicate) {
            persistLocalPoints(eRes.reward, eRes.ledgerEntry);
          }
        } catch {
          const capped = computeCappedEarn(workingBalance, rawEarn, POINTS_CAP);
          if (capped.credited > 0) {
            persistLocalPoints(
              { email: acctEmail, name: acctName, tier: computeTier(capped.nextBalance), points: capped.nextBalance, updated_at: new Date().toISOString() },
              {
                id: `rl-idem-${earnKey}`,
                customer_email: acctEmail,
                delta: capped.credited,
                balance_after: capped.nextBalance,
                reason: capped.capped ? `Earned on ${order.order_number} (capped at 500 / 500 points)` : `Earned on ${order.order_number}`,
                created_by: 'system',
                created_at: new Date().toISOString(),
              }
            );
          }
        }
      }

      // Non-blocking Resend order confirmation email
      fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'order_confirmation',
          to: email.trim(),
          customerName: fullName.trim(),
          orderNumber: order.order_number,
          items: order.items,
          subtotal,
          discount: totalDiscount,
          shipping: liveShipping,
          total: liveTotal,
          address: `${composedAddress}, ${psgc.city}, ${storedProvince} ${postalCode.trim()}`,
        }),
      })
        .then((r) => r.json())
        .then((j) => {
          if (j?.ok) setEmailStatusMsg(`Confirmation email sent to ${email.trim()}.`);
          else if (j?.configured === false) setEmailStatusMsg('Email API pending RESEND_API_KEY in Vercel.');
        })
        .catch(() => {});

      setPlacedOrder({
        ...order,
        shipping: liveShipping,
        total: liveTotal,
        points_redeemed: pointsUsed,
        points_discount: pointsDiscount,
        redeemed_item_name: selectedRedeemItem?.product.name || null,
      });
      if (isBuyNow) {
        try {
          sessionStorage.removeItem('fitte:buy_now');
        } catch {
          // ignore
        }
      } else {
        clearCart();
      }
      toast({
        title: 'Order confirmed',
        description: `Thank you! Order ${order.order_number} has been placed.`
      });
    } catch (err: any) {
      setErrors({ general: err?.message || 'Failed to place order. Please try again.' });
    } finally {
      submittingRef.current = false;
      setBusy(false);
    }
  };

  // 1) Success State
  if (placedOrder) {
    const firstName = placedOrder.customer_name.split(' ')[0] || placedOrder.customer_name;
    return (
      <div className="min-h-screen flex flex-col bg-alabaster">
        <Header />
        <main className="flex-1 max-w-3xl mx-auto px-5 py-16 md:py-24">
          <div className="mb-6">
            <BrandLogo variant="horizontal" theme="dark" className="h-7 w-auto mb-3" submarkClassName="h-6 w-auto" />
            <div className="flex items-center gap-2 text-terracotta">
              <Check className="w-5 h-5" strokeWidth={1.4} />
              <span className="label-xs text-terracotta">Order received</span>
            </div>
          </div>

          <h1 className="display text-4xl md:text-5xl text-espresso mb-4">
            Thank you, {firstName}.
          </h1>

          <p className="text-[14px] text-espresso/70 mb-8 leading-relaxed">
            Your order <strong className="text-espresso font-medium">{placedOrder.order_number}</strong> is with the studio. {emailStatusMsg || `We'll email ${placedOrder.customer_email} with payment and dispatch details.`}
          </p>

          {/* Item List */}
          <div className="border-t border-espresso/15 pt-6 pb-6 divide-y divide-espresso/10">
            {placedOrder.items.map((item, idx) => (
              <div key={idx} className="py-3 flex justify-between items-center text-[13px]">
                <div>
                  <span className="font-medium text-espresso block">{item.name}</span>
                  <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
                    {item.size} &middot; {item.color} &middot; &times;{item.quantity}
                  </span>
                </div>
                <span className="font-medium text-espresso">
                  {formatCurrency(item.line_total)}
                </span>
              </div>
            ))}
          </div>

          {/* Totals */}
          <div className="border-t border-espresso/15 pt-4 pb-8 flex flex-col gap-2 text-[13px]">
            <div className="flex justify-between text-espresso/70">
              <span>Subtotal</span>
              <span>{formatCurrency(placedOrder.subtotal)}</span>
            </div>
            {(placedOrder.points_discount ?? 0) > 0 && (
              <div className="flex justify-between text-terracotta">
                <span>500 Atelier Points (1 unit free)</span>
                <span>−{formatCurrency(placedOrder.points_discount ?? 0)}</span>
              </div>
            )}
            <div className="flex justify-between text-espresso/70">
              <span>Shipping</span>
              <span>{placedOrder.shipping === 0 ? 'Complimentary' : formatCurrency(placedOrder.shipping)}</span>
            </div>
            <div className="flex justify-between font-medium text-[16px] text-espresso border-t border-espresso/15 pt-3">
              <span>Total</span>
              <span>{formatCurrency(placedOrder.total)}</span>
            </div>
          </div>

          {/* Buttons */}
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <Link
              href="/shop"
              className="w-full sm:w-auto h-12 bg-espresso text-alabaster px-8 text-[10px] uppercase tracking-[0.24em] font-medium flex items-center justify-center hover:bg-terracotta transition-colors"
            >
              Continue shopping
            </Link>
            <Link
              href="/account"
              className="w-full sm:w-auto h-12 border border-espresso/30 text-espresso px-8 text-[10px] uppercase tracking-[0.24em] font-medium flex items-center justify-center hover:bg-espresso/5 transition-colors"
            >
              View my orders
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  // Wait for Buy Now session hydration before showing empty state
  if (isBuyNow && !buyNowReady) {
    return (
      <div className="min-h-screen flex flex-col bg-alabaster">
        <Header />
        <main className="flex-1 flex items-center justify-center px-5 py-20 text-[12px] uppercase tracking-[0.2em] text-espresso/55">
          Loading express checkout...
        </main>
        <Footer />
      </div>
    );
  }

  // 2) Empty Bag State
  if (items.length === 0) {
    return (
      <div className="min-h-screen flex flex-col bg-alabaster">
        <Header />
        <main className="flex-1 px-5 py-24 text-center max-w-md mx-auto flex flex-col items-center justify-center">
          <BrandLogo variant="submark" theme="terracotta" className="h-14 w-auto mb-4" />
          <h1 className="display text-4xl text-espresso mb-3">Your bag is empty</h1>
          <p className="text-[13px] text-espresso/60 mb-8 leading-relaxed">
            Add a piece or two and we&apos;ll hold them for you.
          </p>
          <Link
            href="/shop"
            className="border border-espresso/40 px-8 py-3 text-[10px] uppercase tracking-[0.24em] text-espresso hover:bg-espresso hover:text-alabaster transition-colors"
          >
            Shop the collection
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  // 3) Checkout Form
  return (
    <div className="min-h-screen flex flex-col bg-alabaster">
      <Header />

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] border-b border-espresso/15">
        {/* Left Form */}
        <div className="px-5 py-10 md:px-8 md:py-14 lg:border-r border-espresso/15">
          <span className="label-xs text-terracotta block mb-2">Checkout</span>
          <h1 className="display text-4xl md:text-5xl text-espresso mb-8">
            Where should it go?
          </h1>

          {errors.general && (
            <div role="alert" className="mb-6 p-4 bg-red-50 border border-red-200 text-red-800 text-[13px]">
              {errors.general}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-10">
            {/* 1. Contact Section */}
            <div>
              <h2 className="label-sm text-espresso pb-2 mb-4 border-b border-espresso/15">
                Contact information
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="label-xs text-espresso/60 block mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      if (errors.fullName) setErrors({ ...errors, fullName: '' });
                    }}
                    placeholder="Mikaela Santos"
                    className="w-full h-11 border border-espresso/25 bg-transparent px-3 text-[13px] text-espresso focus:outline-none focus:border-espresso"
                  />
                  {errors.fullName && (
                    <p role="alert" className="text-red-700 text-[11px] mt-1">{errors.fullName}</p>
                  )}
                </div>

                <div>
                  <label className="label-xs text-espresso/60 block mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errors.email) setErrors({ ...errors, email: '' });
                    }}
                    placeholder="mikaela@example.com"
                    className="w-full h-11 border border-espresso/25 bg-transparent px-3 text-[13px] text-espresso focus:outline-none focus:border-espresso"
                  />
                  {errors.email && (
                    <p role="alert" className="text-red-700 text-[11px] mt-1">{errors.email}</p>
                  )}
                </div>

                <div>
                  <label className="label-xs text-espresso/60 block mb-1">Mobile Number</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (errors.phone) setErrors({ ...errors, phone: '' });
                    }}
                    placeholder="+63 917 000 0000"
                    className="w-full h-11 border border-espresso/25 bg-transparent px-3 text-[13px] text-espresso focus:outline-none focus:border-espresso"
                  />
                  {errors.phone && (
                    <p role="alert" className="text-red-700 text-[11px] mt-1">{errors.phone}</p>
                  )}
                </div>
              </div>
            </div>

            {/* 2. Shipping Address */}
            <div>
              <h2 className="label-sm text-espresso pb-2 mb-4 border-b border-espresso/15">
                Shipping address
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="label-xs text-espresso/60 block mb-1">Street Address</label>
                  <input
                    type="text"
                    required
                    value={address}
                    onChange={(e) => {
                      setAddress(e.target.value);
                      if (errors.address) setErrors({ ...errors, address: '' });
                    }}
                    placeholder="Apartment, suite, street address"
                    className="w-full h-11 border border-espresso/25 bg-transparent px-3 text-[13px] text-espresso focus:outline-none focus:border-espresso"
                  />
                  {errors.address && (
                    <p role="alert" className="text-red-700 text-[11px] mt-1">{errors.address}</p>
                  )}
                </div>

                <div className="md:col-span-2">
                  <PhAddressSelector
                    value={psgc}
                    onChange={(next) => {
                      setPsgc(next);
                      if (next.postalCode) setPostalCode(next.postalCode);
                      if (errors.psgc) setErrors({ ...errors, psgc: '' });
                    }}
                  />
                  {errors.psgc && (
                    <p role="alert" className="text-red-700 text-[11px] mt-1">{errors.psgc}</p>
                  )}
                </div>

                <div>
                  <label className="label-xs text-espresso/60 block mb-1">Postal Code</label>
                  <input
                    type="text"
                    required
                    value={postalCode}
                    onChange={(e) => {
                      setPostalCode(e.target.value);
                      if (errors.postalCode) setErrors({ ...errors, postalCode: '' });
                    }}
                    placeholder="1229"
                    className="w-full h-11 border border-espresso/25 bg-transparent px-3 text-[13px] text-espresso focus:outline-none focus:border-espresso"
                  />
                  {errors.postalCode && (
                    <p role="alert" className="text-red-700 text-[11px] mt-1">{errors.postalCode}</p>
                  )}
                </div>

                <div>
                  <label className="label-xs text-espresso/60 block mb-1">Order Notes (Optional, max 400 chars)</label>
                  <input
                    type="text"
                    maxLength={400}
                    value={notes}
                    onChange={(e) => {
                      setNotes(e.target.value);
                      if (errors.notes) setErrors({ ...errors, notes: '' });
                    }}
                    placeholder="Gate code, delivery landmarks"
                    className="w-full h-11 border border-espresso/25 bg-transparent px-3 text-[13px] text-espresso focus:outline-none focus:border-espresso"
                  />
                  {errors.notes && (
                    <p role="alert" className="text-red-700 text-[11px] mt-1">{errors.notes}</p>
                  )}
                </div>
              </div>
            </div>

            {/* 3. Payment Method (hidden/bypassed when 500 Atelier Points covers ₱0 total) */}
            <div className="space-y-3">
              <h2 className="label-sm text-espresso pb-2 border-b border-espresso/15">
                Payment method
              </h2>

              {isZeroTotal ? (
                <div className="border border-sage/50 bg-sage/10 p-4 text-[12.5px] text-espresso space-y-1">
                  <p className="font-medium inline-flex items-center gap-1.5 text-[#4F5D4B]">
                    <Sparkles className="w-4 h-4 text-terracotta" strokeWidth={1.5} />
                    Total due: ₱0 — Covered by 500 Atelier Points
                  </p>
                  <p className="text-[11.5px] text-espresso/70">
                    No payment method or transfer proof is needed. Click <strong>Place order</strong> to confirm and deduct 500 Atelier Points (remaining balance: {remainingPointsBalance} pts).
                  </p>
                </div>
              ) : (
              <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  { id: 'maribank_qr' as const, title: 'MariBank QR', sub: 'Scan to pay · InstaPay' },
                  { id: 'landbank_qr' as const, title: 'LANDBANK QR', sub: 'Scan to pay · InstaPay' },
                  { id: 'gcash' as const, title: 'GCash', sub: 'Send to mobile number' },
                  { id: 'cod' as const, title: 'Cash on Delivery', sub: 'Pay when your order arrives.' },
                ].map((opt) => {
                  const selected = payChoice === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => selectPayChoice(opt.id)}
                      aria-pressed={selected}
                      className={`text-left border p-3.5 transition-colors flex items-start gap-2.5 ${
                        selected
                          ? 'border-espresso bg-espresso/[0.04]'
                          : 'border-espresso/20 hover:border-espresso/45 bg-transparent'
                      }`}
                    >
                      <span
                        className={`mt-0.5 w-3.5 h-3.5 rounded-full border shrink-0 flex items-center justify-center ${
                          selected ? 'border-espresso' : 'border-espresso/35'
                        }`}
                      >
                        {selected && <span className="w-2 h-2 rounded-full bg-espresso" />}
                      </span>
                      <span className="min-w-0">
                        <span className="text-[13px] font-medium text-espresso block leading-snug">
                          {opt.title}
                        </span>
                        <span className="text-[11px] text-espresso/60 block">{opt.sub}</span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Active Payment Instructions Panel (swaps immediately when choice changes) */}
              {payChoice === 'cod' ? (
                <div className="border border-espresso/15 bg-espresso/[0.02] p-4 text-[12.5px] text-espresso/75 space-y-1">
                  <p className="font-medium text-espresso">Pay when your order arrives.</p>
                  <p className="text-[11.5px] text-espresso/60">
                    No reference or screenshot needed. Your order is saved as <strong>Awaiting collection</strong> until cash is received by the courier.
                  </p>
                </div>
              ) : (
                <div className="border border-espresso/20 bg-[#F4EFE8] p-4 sm:p-5 space-y-4">
                  {/* Amount Due Bar */}
                  <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-espresso/12">
                    <span className="label-xs text-terracotta">
                      {payChoice === 'gcash' ? 'Send Exact Amount' : 'Scan to pay'}
                    </span>
                    <span className="display text-2xl text-espresso tabular-nums leading-none">
                      {formatCurrency(liveTotal)}
                    </span>
                  </div>

                  {/* MariBank QR Panel */}
                  {payChoice === 'maribank_qr' && (
                    <div className="grid grid-cols-1 sm:grid-cols-[190px_1fr] gap-4 items-center">
                      <div className="bg-alabaster border border-espresso/15 p-2 mx-auto sm:mx-0 w-full max-w-[200px]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src="/assets/qr/maribank-qr.jpg"
                          alt="MariBank QR code for Cindy Mae Tabusares account ending in 6571"
                          className="w-full h-auto object-contain"
                        />
                      </div>
                      <div className="space-y-2 text-[12.5px]">
                        <p className="label-xs text-espresso/55">MariBank QR · InstaPay</p>
                        <p className="font-medium text-espresso text-[14px]">Cindy Mae Tabusares</p>
                        <p className="text-espresso/70">Account ending in <strong>6571</strong></p>
                        <a
                          href="/assets/qr/maribank-qr.jpg"
                          download="fitte-maribank-qr.jpg"
                          className="inline-flex h-9 px-3.5 border border-espresso/30 bg-alabaster text-[10px] uppercase tracking-[0.18em] text-espresso hover:bg-espresso hover:text-alabaster items-center gap-1.5 transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" strokeWidth={1.5} />
                          <span>Save QR</span>
                        </a>
                      </div>
                    </div>
                  )}

                  {/* LANDBANK QR Panel */}
                  {payChoice === 'landbank_qr' && (
                    <div className="grid grid-cols-1 sm:grid-cols-[190px_1fr] gap-4 items-center">
                      <div className="bg-alabaster border border-espresso/15 p-2 mx-auto sm:mx-0 w-full max-w-[200px]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src="/assets/qr/landbank-qr.jpg"
                          alt="LANDBANK QR code for Cindy Mae Tabusares account number 3496132296"
                          className="w-full h-auto object-contain"
                        />
                      </div>
                      <div className="space-y-2 text-[12.5px]">
                        <p className="label-xs text-espresso/55">LANDBANK QR · InstaPay</p>
                        <p className="font-medium text-espresso text-[14px]">Cindy Mae Tabusares</p>
                        <p className="text-espresso/75 font-mono text-[13px]">3496132296</p>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleCopyText('3496132296', 'landbank', 'LANDBANK account number')}
                            className="inline-flex h-9 px-3.5 border border-espresso bg-espresso text-alabaster text-[10px] uppercase tracking-[0.16em] hover:bg-terracotta hover:border-terracotta items-center gap-1.5 transition-colors"
                          >
                            <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                            <span>{copiedKey === 'landbank' ? 'Copied' : 'Copy Account Number'}</span>
                          </button>
                          <a
                            href="/assets/qr/landbank-qr.jpg"
                            download="fitte-landbank-qr.jpg"
                            className="inline-flex h-9 px-3.5 border border-espresso/30 bg-alabaster text-[10px] uppercase tracking-[0.16em] text-espresso hover:bg-espresso hover:text-alabaster items-center gap-1.5 transition-colors"
                          >
                            <Download className="w-3.5 h-3.5" strokeWidth={1.5} />
                            <span>Save QR</span>
                          </a>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* GCash Number-Only Panel (no QR until matching GCash QR is provided) */}
                  {payChoice === 'gcash' && (
                    <div className="space-y-2 text-[12.5px]">
                      <p className="label-xs text-espresso/55">GCash Transfer</p>
                      <p className="text-espresso">
                        Recipient label: <strong className="font-medium">CT</strong>
                      </p>
                      <p className="text-espresso/85 font-mono text-[15px] font-medium">09291269736</p>
                      <button
                        type="button"
                        onClick={() => handleCopyText('09291269736', 'gcash', 'GCash number')}
                        className="inline-flex h-9 px-3.5 border border-espresso bg-espresso text-alabaster text-[10px] uppercase tracking-[0.16em] hover:bg-terracotta hover:border-terracotta items-center gap-1.5 transition-colors"
                      >
                        <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                        <span>{copiedKey === 'gcash' ? 'Copied' : 'Copy Number'}</span>
                      </button>
                    </div>
                  )}

                  {/* Reference # + Optional Proof Upload */}
                  <div className="pt-3 border-t border-espresso/12 space-y-2.5 text-[12px]">
                    <div>
                      <label htmlFor="payment-ref" className="label-xs text-espresso/65 block mb-1">
                        Transaction Reference Number *
                      </label>
                      <input
                        id="payment-ref"
                        type="text"
                        value={paymentRef}
                        onChange={(e) => {
                          setPaymentRef(e.target.value);
                          if (errors.paymentRef) setErrors({ ...errors, paymentRef: '' });
                        }}
                        placeholder={
                          payChoice === 'gcash'
                            ? 'Enter GCash reference #'
                            : payChoice === 'landbank_qr'
                            ? 'Enter LANDBANK / InstaPay reference #'
                            : 'Enter MariBank / InstaPay reference #'
                        }
                        className="w-full h-10 border border-espresso/25 bg-alabaster px-3 text-[12.5px] focus:outline-none focus:border-espresso"
                      />
                      {errors.paymentRef && (
                        <p role="alert" className="text-red-700 text-[11px] mt-1">{errors.paymentRef}</p>
                      )}
                    </div>

                    <div>
                      <label className="label-xs text-espresso/65 block mb-1">
                        Proof of Payment (Optional · private screenshot)
                      </label>
                      <label className="w-full min-h-[40px] border border-dashed border-espresso/30 bg-alabaster hover:border-terracotta px-3 py-2 flex items-center gap-2 cursor-pointer text-[11.5px] text-espresso/75 transition-colors">
                        <Upload className="w-3.5 h-3.5 text-terracotta shrink-0" strokeWidth={1.5} />
                        <span className="truncate">
                          {proofFileName ? `Attached: ${proofFileName}` : 'Attach transfer screenshot (PNG, JPG, WEBP · max 5MB)'}
                        </span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={handleProofUpload}
                          className="hidden"
                        />
                      </label>
                      {proofError && (
                        <p role="alert" className="text-red-700 text-[11px] mt-1">{proofError}</p>
                      )}
                    </div>

                    <p className="text-[11px] text-espresso/60">
                      Orders stay <strong>Pending verification</strong> until Studio confirms the actual transfer. A reference or screenshot alone never marks an order Paid.
                    </p>
                  </div>
                </div>
              )}
              </>
              )}
            </div>

            {/* Inline error summary right above Place Order */}
            {Object.keys(errors).length > 0 && (
              <div role="alert" className="p-3.5 bg-red-50 border border-red-200 text-red-800 text-[12.5px] space-y-1">
                {errors.general ? (
                  <p>{errors.general}</p>
                ) : (
                  <p>Please check the highlighted fields above before placing your order:</p>
                )}
                {!errors.general && (
                  <ul className="list-disc pl-5 text-[11.5px]">
                    {Object.entries(errors)
                      .filter(([, v]) => Boolean(v))
                      .map(([k, v]) => (
                        <li key={k}>{v}</li>
                      ))}
                  </ul>
                )}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={busy}
              className="w-full h-13 bg-espresso text-alabaster text-[11px] uppercase tracking-[0.24em] font-medium hover:bg-terracotta transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {busy ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Placing order…</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" strokeWidth={1.4} />
                  <span>Place order &middot; {formatCurrency(liveTotal)}</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Right Aside (bg espresso/3%) */}
        <aside className="bg-espresso/[0.03] px-5 py-10 md:px-8 md:py-14 flex flex-col justify-between">
          <div>
            <span className="label-sm text-espresso block pb-3 border-b border-espresso/15 mb-6">
              Your order
            </span>

            {/* Line Items */}
            <div className="divide-y divide-espresso/10 mb-6">
              {items.map((item) => (
                <div key={item.id} className="py-4 first:pt-0 flex gap-4">
                  {/* 80x96 image */}
                  <div className="w-20 h-24 bg-muted shrink-0 overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.product.images[0] || '/assets/3e16ff8dea6796e9d9ce5ba607a11905_generated_3baffef2.png'}
                      alt={item.product.name}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <h4 className="text-[13px] font-medium text-espresso line-clamp-1">
                        {item.product.name}
                      </h4>
                      <p className="text-[11px] uppercase tracking-wider text-muted-foreground mt-0.5">
                        {item.size} &middot; {item.color} &middot; &times;{item.quantity}
                      </p>
                    </div>
                    <span className="text-[13px] font-medium text-espresso">
                      {formatCurrency(item.product.price * item.quantity)}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Voucher / Coupon Code */}
            <div className="border-t border-espresso/15 pt-4 mb-4 space-y-2">
              <label htmlFor="checkout-coupon" className="label-xs text-espresso/60 flex items-center gap-1.5">
                <Tag className="w-3 h-3 text-terracotta" strokeWidth={1.5} />
                <span>Voucher / Coupon</span>
              </label>
              {appliedCoupon ? (
                <div className="flex items-center justify-between gap-2 border border-terracotta/45 bg-terracotta/10 px-3 py-2 text-[12px]">
                  <div>
                    <span className="font-mono font-medium text-espresso">{appliedCoupon.code}</span>
                    <span className="text-espresso/70 ml-2">
                      {appliedCoupon.type === 'free_shipping'
                        ? 'Free shipping'
                        : appliedCoupon.type === 'percent'
                        ? `${appliedCoupon.value}% off`
                        : `−${formatCurrency(appliedCoupon.value)}`}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAppliedCoupon(null)}
                    aria-label="Remove voucher"
                    className="text-espresso/60 hover:text-terracotta"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    id="checkout-coupon"
                    type="text"
                    value={couponInput}
                    onChange={(e) => {
                      setCouponInput(e.target.value);
                      if (couponError) setCouponError(null);
                    }}
                    placeholder="e.g. CITYEDIT10"
                    className="flex-1 h-9 border border-espresso/25 bg-alabaster px-2.5 text-[12px] uppercase tracking-wider focus:outline-none focus:border-espresso"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    className="h-9 px-4 border border-espresso bg-espresso text-alabaster text-[10px] uppercase tracking-[0.18em] hover:bg-terracotta hover:border-terracotta transition-colors"
                  >
                    Apply
                  </button>
                </div>
              )}
              {couponError && (
                <p role="alert" className="text-[11px] text-red-700">{couponError}</p>
              )}
            </div>

            {/* 500 Atelier Points Redemption (1 eligible unit free per order) */}
            {eligibleItems.length > 0 && (
              <div className="border border-espresso/15 bg-alabaster px-3.5 py-3 mb-4 space-y-2.5 text-[12px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-espresso inline-flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-terracotta" strokeWidth={1.5} />
                    Atelier Points Reward
                  </span>
                  <span className="font-mono text-[11px] text-espresso/65">
                    {reward ? (reward.points > POINTS_CAP ? `${reward.points} pts` : `${reward.points} / ${POINTS_CAP} pts`) : '0 / 500 pts'}
                  </span>
                </div>

                {!user ? (
                  <p className="text-[11px] text-espresso/60">
                    Sign in to check your balance and redeem <strong>500 Atelier Points</strong> for 1 free eligible unit.
                  </p>
                ) : canRedeem500 ? (
                  <>
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={redeemPoints}
                        onChange={(e) => setRedeemPoints(e.target.checked)}
                        className="mt-0.5 accent-terracotta"
                      />
                      <div className="min-w-0 flex-1">
                        <span className="font-medium text-espresso block">
                          Use 500 Atelier Points (1 eligible unit free)
                        </span>
                        <span className="text-[11px] text-espresso/60 block">
                          Remaining balance after order: <strong>{redeemPoints ? remainingPointsBalance : Math.max(0, (reward?.points ?? 0) - 500)} pts</strong>
                        </span>
                      </div>
                    </label>
                    {redeemPoints && eligibleItems.length > 1 && (
                      <select
                        value={redeemItemId}
                        onChange={(e) => setRedeemItemId(e.target.value)}
                        className="w-full h-9 border border-espresso/25 bg-[#F8F5F0] px-2.5 text-[11.5px]"
                      >
                        {eligibleItems.map((it) => (
                          <option key={it.id} value={it.id}>
                            1× {it.product.name} ({it.color} / {it.size}) — FREE (−{formatCurrency(it.product.price)})
                          </option>
                        ))}
                      </select>
                    )}
                    {redeemPoints && selectedRedeemItem && (
                      <p className="text-[11px] text-terracotta font-medium">
                        Making 1× {selectedRedeemItem.product.name} ({selectedRedeemItem.color} / {selectedRedeemItem.size}) free (−{formatCurrency(selectedRedeemItem.product.price)}).
                      </p>
                    )}
                  </>
                ) : (
                  <p className="text-[11px] text-espresso/60">
                    Redeem 500 points for 1 free eligible unit. You have <strong>{reward?.points ?? 0} / {POINTS_CAP} points</strong> ({Math.max(0, REDEEM_POINTS_COST - (reward?.points ?? 0))} more needed).
                  </p>
                )}
              </div>
            )}

            {/* Totals */}
            <div className="border-t border-espresso/15 pt-4 flex flex-col gap-2.5 text-[13px]">
              <div className="flex justify-between text-espresso/70">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatCurrency(subtotal)}</span>
              </div>
              {couponDiscount > 0 && (
                <div className="flex justify-between text-terracotta">
                  <span>Voucher ({appliedCoupon?.code})</span>
                  <span className="tabular-nums">−{formatCurrency(couponDiscount)}</span>
                </div>
              )}
              {pointsDiscount > 0 && (
                <div className="flex justify-between text-terracotta">
                  <span>500 Atelier Points (1 unit free)</span>
                  <span className="tabular-nums">−{formatCurrency(pointsDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-espresso/70 gap-2">
                <span>
                  Shipping
                  {matchedZone && (
                    <span className="block text-[10.5px] text-espresso/50">
                      {matchedZone.region} · ETA {matchedZone.eta_days}
                    </span>
                  )}
                </span>
                <span className="tabular-nums shrink-0">
                  {liveShipping === 0 ? 'Complimentary' : formatCurrency(liveShipping)}
                </span>
              </div>
              <div className="flex justify-between font-medium text-[16px] text-espresso border-t border-espresso/15 pt-3">
                <span>Total</span>
                <span className="tabular-nums">{formatCurrency(liveTotal)}</span>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-espresso/50 leading-relaxed border-t border-espresso/15 pt-6 mt-8">
            Ships from Manila in 1–2 business days. 14-day returns on unworn pieces. Prices include VAT.
          </p>
        </aside>
      </main>

      <Footer />
    </div>
  );
}
