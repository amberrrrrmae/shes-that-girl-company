import React, { useState } from "react";
import { useStore } from "../../lib/store";
import { PH_REGIONS, normalizePhRegion } from "../../data/phRegions";
import {
  PSGC_REGIONS,
  PSGC_VERSION,
  getProvincesForRegion,
  getCitiesForSelection,
  getBarangaysForSelection,
  validatePsgcChain,
} from "../../data/phPsgc";
import confetti from "canvas-confetti";
import {
  Check,
  Truck,
  QrCode,
  DollarSign,
  Tag,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Download,
  ShieldCheck,
  CheckCircle2,
  Upload,
  Copy,
  X,
  Landmark,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { Order } from "../../types/database";

type CheckoutPaymentMethod = "MariBank QR" | "LANDBANK QR" | "GCash" | "Cash on Delivery";

const PAYMENT_LABELS: Record<CheckoutPaymentMethod, { statusLabel: string; badge: string }> = {
  "MariBank QR": { statusLabel: "Pending verification", badge: "Scan to pay" },
  "LANDBANK QR": { statusLabel: "Pending verification", badge: "Scan to pay" },
  GCash: { statusLabel: "Pending verification", badge: "Mobile transfer" },
  "Cash on Delivery": { statusLabel: "Awaiting collection", badge: "COD" },
};

interface CheckoutPageProps {
  onBackToShop: () => void;
  onViewOrder: (order: Order) => void;
}

export const CheckoutPage: React.FC<CheckoutPageProps> = ({ onBackToShop, onViewOrder }) => {
  const {
    cart,
    placeOrder,
    vouchers,
    currentUser,
    currentCustomer,
    customerAddresses,
    pointsSettings,
    presentationConfig,
    addToast,
  } = useStore();

  const defaultAddr = customerAddresses.find((a) => a.is_default) || customerAddresses[0];

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);

  // Step 1: Delivery
  const [recipientName, setRecipientName] = useState(
    defaultAddr?.recipient_name || currentCustomer?.full_name || currentUser?.full_name || ""
  );
  const [recipientEmail, setRecipientEmail] = useState(currentCustomer?.email || currentUser?.email || "");
  const [recipientPhone, setRecipientPhone] = useState(
    defaultAddr?.phone || currentCustomer?.phone || currentUser?.phone || "+63 917 555 4321"
  );
  const [addressLine, setAddressLine] = useState(
    defaultAddr?.line1 || currentCustomer?.street_address || "Unit 104, Jasmine Residences, Ayala Avenue"
  );
  const [city, setCity] = useState(defaultAddr?.city || currentCustomer?.city || "Makati City");
  const [province, setProvince] = useState(defaultAddr?.province || currentCustomer?.province || "Metro Manila");
  const [region, setRegion] = useState<string>(
    normalizePhRegion(currentCustomer?.region, defaultAddr?.province || currentCustomer?.province || "Metro Manila")
  );
  const [barangay, setBarangay] = useState<string>("");
  const [postalCode, setPostalCode] = useState(defaultAddr?.postal_code || "1226");
  const provinceOptions = getProvincesForRegion(region);
  const cityOptions = getCitiesForSelection(region, province);
  const barangayOptions = getBarangaysForSelection(region, province, city);
  const selectedRegionObj = PSGC_REGIONS.find((r) => r.name === region);
  const [deliveryNotes, setDeliveryNotes] = useState(
    defaultAddr?.delivery_notes || "Leave with front desk concierge if not home."
  );

  // Step 2: Shipping Method
  const [shippingMethod, setShippingMethod] = useState<"standard">("standard");

  // Step 3: Vouchers & Points
  const [appliedVoucherCode, setAppliedVoucherCode] = useState<string>("");
  const [voucherError, setVoucherError] = useState("");
  const [redeemPoints, setRedeemPoints] = useState(0);

  // Step 4: Payment Method
  const [paymentMethod, setPaymentMethod] = useState<CheckoutPaymentMethod>("MariBank QR");
  const [paymentReference, setPaymentReference] = useState("");
  const [proofDataUrl, setProofDataUrl] = useState<string>("");
  const [proofFileName, setProofFileName] = useState<string>("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string>("");

  const handleCopyText = async (value: string, key: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      addToast({ type: "success", title: "Copied", message: `${label} copied to clipboard.` });
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      addToast({ type: "info", title: label, message: value });
    }
  };

  const handleProofUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      addToast({ type: "danger", title: "File Too Large", message: "Please upload an image under 4 MB." });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setProofDataUrl(reader.result);
        setProofFileName(file.name);
      }
    };
    reader.readAsDataURL(file);
  };

  // Placed Order Result
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);

  const rawSubtotal = cart.reduce(
    (sum, item) => sum + (item.is_points_redemption ? 0 : item.product.price * item.quantity),
    0
  );

  // Voucher discount calculation
  let voucherDiscount = 0;
  let isShippingWaived = false;

  const currentVoucher = vouchers.find(
    (v) => v.code === appliedVoucherCode && (v.status === "Active" || v.status === "Draft")
  );

  if (currentVoucher && rawSubtotal >= currentVoucher.min_spend) {
    if (currentVoucher.type === "percentage") {
      voucherDiscount = Math.round((rawSubtotal * currentVoucher.discount_value) / 100);
      if (currentVoucher.max_discount_cap) {
        voucherDiscount = Math.min(voucherDiscount, currentVoucher.max_discount_cap);
      }
    } else if (currentVoucher.type === "fixed") {
      voucherDiscount = currentVoucher.discount_value;
    } else if (currentVoucher.type === "free_shipping") {
      isShippingWaived = true;
    }
  }

  const liveShippingRates: Record<string, number> =
    (presentationConfig as any)?.shipping_rates ||
    (() => {
      try {
        const raw = localStorage.getItem("poise_shipping_rates_v1");
        return raw ? JSON.parse(raw) : {};
      } catch {
        return {};
      }
    })();
  const configuredDefaultFee = Number((presentationConfig as any)?.default_shipping_fee ?? 120) || 120;
  const shippingFee = isShippingWaived ? 0 : Number(liveShippingRates[region] ?? configuredDefaultFee);
  const hasPointsRedemptionItem = cart.some((i) => i.is_points_redemption);
  const effectivePointsRedeemed = hasPointsRedemptionItem ? 500 : redeemPoints;
  const pointsDiscount = hasPointsRedemptionItem ? 0 : Math.floor(redeemPoints / 10) * 10;
  const finalTotal = Math.max(0, rawSubtotal - voucherDiscount - pointsDiscount) + shippingFee;
  const pointsCap = pointsSettings.balance_cap || 500;
  const currentBal = currentCustomer?.points_balance ?? 0;
  const rawEarned = Math.floor(rawSubtotal / pointsSettings.earn_rate_php) * pointsSettings.earn_points;
  // Cap earnings at 500/500 balance ceiling; free/redeemed items earn 0 points (already excluded from rawSubtotal)
  const pointsEarned = currentBal >= pointsCap ? 0 : Math.min(rawEarned, pointsCap - currentBal);

  const handleApplyVoucher = (code: string) => {
    setVoucherError("");
    const v = vouchers.find((item) => item.code === code.trim().toUpperCase());
    if (!v) {
      setVoucherError("Coupon code is not valid.");
      return;
    }
    if (rawSubtotal < v.min_spend) {
      setVoucherError(`Minimum spend of ₱${v.min_spend} required.`);
      return;
    }
    setAppliedVoucherCode(v.code);
    addToast({
      type: "success",
      title: "Voucher Applied",
      message: `${v.code} discount activated.`,
    });
  };

  const handleFinalPlaceOrder = async () => {
    if (isSubmitting) return;
    setSubmitError("");
    setIsSubmitting(true);

    try {
      const orderItems = cart.map((item, idx) => ({
        order_item_id: `itm_${Date.now()}_${idx}`,
        order_id: "",
        organization_id: 2,
        product_id: item.product.product_id,
        product_name: item.product.name,
        sku: item.product.sku,
        unit_price: item.product.price,
        quantity: item.quantity,
        total_price: item.is_points_redemption ? 0 : item.product.price * item.quantity,
        selected_color: item.selected_color,
        selected_charm: item.selected_charm,
        image_url: item.product.image_primary,
        is_points_redemption: !!item.is_points_redemption,
        points_paid: item.is_points_redemption ? 500 : 0,
      }));

      const isTransfer = paymentMethod !== "Cash on Delivery";
      const newOrder = await placeOrder({
        customer_name: recipientName,
        customer_email: recipientEmail,
        customer_phone: recipientPhone,
        shipping_address: {
          line1: addressLine,
          city,
          province: selectedRegionObj?.hasProvinces ? province : "NCR (No Provincial Parent)",
          region,
          barangay: barangay || undefined,
          postal_code: postalCode,
          delivery_notes: deliveryNotes,
        } as any,
        subtotal: rawSubtotal,
        discount_amount: voucherDiscount + pointsDiscount,
        voucher_code: appliedVoucherCode || undefined,
        shipping_fee: shippingFee,
        total_amount: finalTotal,
        payment_method: paymentMethod,
        payment_reference: isTransfer ? paymentReference.trim() || undefined : undefined,
        payment_proof_name: isTransfer ? proofFileName || undefined : undefined,
        gcash_screenshot_url: isTransfer && proofDataUrl ? proofDataUrl : undefined,
        items: orderItems,
        points_earned: pointsEarned,
        points_redeemed: effectivePointsRedeemed,
      });

      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ["#375AA4", "#5E0A0A", "#FFF9C7", "#C0E6FF"],
      });

      setPlacedOrder(newOrder);
    } catch (err: any) {
      const msg = err?.message || "Could not save your order. Please retry.";
      setSubmitError(msg);
      addToast({ type: "danger", title: "Order Failed", message: msg });
    } finally {
      setIsSubmitting(false);
    }
  };

  // If order is placed, show confirmation screen with printable receipt
  if (placedOrder) {
    return (
      <div className="bg-[#FEF5EE] min-h-screen text-[#5E0A0A] font-lilex py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto bg-[#FEF5EE] border-3 border-[#5E0A0A] rounded-3xl p-8 sm:p-12 shadow-[8px_8px_0_#5E0A0A] text-center space-y-6 relative">
          <div className="washi-tape -top-3 left-10" />
          <div className="w-20 h-20 bg-[#FFF9C7] border-3 border-[#5E0A0A] rounded-full mx-auto flex items-center justify-center text-4xl shadow-[4px_4px_0_#5E0A0A]">
            🌸
          </div>

          <div>
            <span className="bg-[#C0E6FF] text-[#5E0A0A] text-xs font-bold px-3 py-1 rounded-full border border-[#5E0A0A]">
              ORDER CONFIRMED & SEALED
            </span>
            <h1 className="font-heading-2 text-3xl sm:text-4xl font-bold text-[#5E0A0A] mt-3">
              Thank You for Writing with Us
            </h1>
            <p className="text-sm text-[#5E0A0A]/80 mt-2">
              Your journals have been entered into our Manila fulfillment queue. A digital confirmation and receipt have been dispatched to <strong>{placedOrder.customer_email}</strong>.
            </p>
          </div>

          {/* Printable Receipt Card (RCPT-STG-xxxx) */}
          <div className="bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-2xl p-6 text-left space-y-3 font-mono text-xs shadow-[4px_4px_0_#5E0A0A]">
            <div className="flex justify-between border-b border-[#5E0A0A]/30 pb-2">
              <span>RECEIPT NUMBER:</span>
              <strong className="text-[#375AA4]">{placedOrder.receipt_number}</strong>
            </div>
            <div className="flex justify-between border-b border-[#5E0A0A]/30 pb-2">
              <span>ORDER REFERENCE:</span>
              <strong>{placedOrder.order_number}</strong>
            </div>
            <div className="flex justify-between border-b border-[#5E0A0A]/30 pb-2">
              <span>PAYMENT METHOD:</span>
              <strong>{placedOrder.payment_method}</strong>
            </div>
            <div className="flex justify-between border-b border-[#5E0A0A]/30 pb-2">
              <span>PAYMENT STATUS:</span>
              <strong className="text-[#375AA4]">
                {placedOrder.payment_method === "Cash on Delivery"
                  ? "Awaiting collection"
                  : placedOrder.payment_status === "Verified"
                  ? "Paid"
                  : placedOrder.payment_status === "Failed"
                  ? "Rejected"
                  : "Pending verification"}
              </strong>
            </div>
            {placedOrder.payment_reference && (
              <div className="flex justify-between border-b border-[#5E0A0A]/30 pb-2">
                <span>REFERENCE #:</span>
                <strong>{placedOrder.payment_reference}</strong>
              </div>
            )}
            <div className="flex justify-between border-b border-[#5E0A0A]/30 pb-2">
              <span>AMOUNT DUE:</span>
              <strong className="text-sm">₱{placedOrder.total_amount.toLocaleString()}</strong>
            </div>
            <div className="flex justify-between text-[#375AA4] font-bold pt-1">
              <span>PETAL POINTS EARNED:</span>
              <span>+{placedOrder.points_earned} PTS (Balance Updated)</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 pt-4">
            <button
              onClick={() => window.print()}
              className="btn-stamp bg-[#FFF9C7] text-[#5E0A0A] hover:bg-[#FEF5EE] border-2 border-[#5E0A0A] text-sm flex-1 flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              <span>Download Digital Receipt</span>
            </button>
            <button
              onClick={() => onViewOrder(placedOrder)}
              className="btn-stamp btn-stamp-royal text-sm flex-1 flex items-center justify-center gap-2"
            >
              <span>View in My Paper Trail</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#FEF5EE] min-h-screen text-[#5E0A0A] font-lilex py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Stepper with animated progress bar */}
        <div className="border-b-2 border-[#5E0A0A] pb-6">
          <button
            onClick={onBackToShop}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#375AA4] mb-3 hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Catalog</span>
          </button>
          <h1 className="font-heading-2 text-3xl sm:text-4xl font-bold text-[#5E0A0A]">
            Checkout & Dispatch
          </h1>

          {/* Stepper Tabs */}
          <div className="grid grid-cols-5 gap-2 sm:gap-4 mt-6">
            {[
              { num: 1, label: "Delivery" },
              { num: 2, label: "Shipping" },
              { num: 3, label: "Vouchers" },
              { num: 4, label: "Payment" },
              { num: 5, label: "Review" },
            ].map((s) => (
              <div
                key={s.num}
                onClick={() => setStep(s.num as any)}
                className={`cursor-pointer p-2.5 rounded-xl border-2 text-center transition-all ${
                  step === s.num
                    ? "bg-[#375AA4] text-[#FFF9C7] border-[#5E0A0A] shadow-[3px_3px_0_#5E0A0A] font-bold"
                    : step > s.num
                    ? "bg-[#C0E6FF] text-[#5E0A0A] border-[#5E0A0A] font-bold"
                    : "bg-[#FEF5EE] text-[#5E0A0A]/50 border-[#5E0A0A]/30"
                }`}
              >
                <div className="text-xs uppercase tracking-wider hidden sm:block">Step {s.num}</div>
                <div className="text-sm font-bold truncate">{s.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Main 2-column layout: Left Stepper Forms, Right Sticky Order Summary */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Form Area */}
          <div className="lg:col-span-7 bg-[#FEF5EE] border-3 border-[#5E0A0A] rounded-3xl p-6 sm:p-8 shadow-[6px_6px_0_#5E0A0A] space-y-6">
            {/* STEP 1: DELIVERY */}
            {step === 1 && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 border-b-2 border-[#5E0A0A] pb-3">
                  <span className="w-8 h-8 rounded-full bg-[#FFF9C7] border-2 border-[#5E0A0A] flex items-center justify-center font-bold">
                    1
                  </span>
                  <h2 className="font-yuji text-2xl font-bold text-[#5E0A0A]">
                    Delivery Address & Contact
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold uppercase block mb-1">Full Name</label>
                    <input
                      type="text"
                      value={recipientName}
                      onChange={(e) => setRecipientName(e.target.value)}
                      className="w-full bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-xl px-3.5 py-2.5 text-sm font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase block mb-1">Mobile Phone (+63)</label>
                    <input
                      type="tel"
                      value={recipientPhone}
                      onChange={(e) => setRecipientPhone(e.target.value)}
                      className="w-full bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-xl px-3.5 py-2.5 text-sm font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold uppercase block mb-1">Email (For Receipt & Tracking)</label>
                  <input
                    type="email"
                    value={recipientEmail}
                    onChange={(e) => setRecipientEmail(e.target.value)}
                    className="w-full bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-xl px-3.5 py-2.5 text-sm font-bold"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold uppercase block mb-1">Street Address, Unit / Building</label>
                  <input
                    type="text"
                    value={addressLine}
                    onChange={(e) => setAddressLine(e.target.value)}
                    className="w-full bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-xl px-3.5 py-2.5 text-sm font-bold"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold uppercase block mb-1">Region (PSGC {PSGC_VERSION})</label>
                    <select
                      value={region}
                      onChange={(e) => {
                        const nextReg = e.target.value;
                        setRegion(nextReg);
                        setProvince("");
                        setCity("");
                        setBarangay("");
                      }}
                      className="w-full bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-xl px-3 py-2 text-sm font-bold"
                    >
                      {PSGC_REGIONS.map((reg) => (
                        <option key={reg.code} value={reg.name}>
                          {reg.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold uppercase block mb-1">Province</label>
                    {selectedRegionObj?.hasProvinces ? (
                      <select
                        value={province}
                        onChange={(e) => {
                          setProvince(e.target.value);
                          setCity("");
                          setBarangay("");
                        }}
                        className="w-full bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-xl px-3 py-2 text-sm font-bold"
                      >
                        <option value="">Select province...</option>
                        {provinceOptions.map((prov) => (
                          <option key={prov.code} value={prov.name}>
                            {prov.name}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        readOnly
                        value="No provincial parent (NCR)"
                        className="w-full bg-[#FEF5EE] border-2 border-[#5E0A0A]/40 rounded-xl px-3 py-2 text-xs font-semibold text-[#5E0A0A]/70"
                      />
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-bold uppercase block mb-1">City / Municipality</label>
                    <select
                      value={cityOptions.some((c) => c.name === city) ? city : ""}
                      onChange={(e) => {
                        const nextCity = e.target.value;
                        setCity(nextCity);
                        setBarangay("");
                        const match = cityOptions.find((c) => c.name === nextCity);
                        if (match?.zip) setPostalCode(match.zip);
                      }}
                      className="w-full bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-xl px-3 py-2 text-sm font-bold"
                    >
                      <option value="">Select city...</option>
                      {cityOptions.map((c) => (
                        <option key={c.code} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold uppercase block mb-1">Barangay</label>
                    <select
                      value={barangay}
                      onChange={(e) => setBarangay(e.target.value)}
                      className="w-full bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-xl px-3 py-2 text-sm font-bold"
                    >
                      <option value="">Select barangay...</option>
                      {barangayOptions.map((b) => (
                        <option key={b.code} value={b.name}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold uppercase block mb-1">Postal Code</label>
                    <input
                      type="text"
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      className="w-full bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-xl px-3 py-2 text-sm font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold uppercase block mb-1">Delivery Notes (Optional)</label>
                  <textarea
                    rows={2}
                    value={deliveryNotes}
                    onChange={(e) => setDeliveryNotes(e.target.value)}
                    className="w-full bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-xl p-3 text-sm"
                  />
                </div>

                <button
                  onClick={() => setStep(2)}
                  className="w-full btn-stamp btn-stamp-royal py-3.5 text-base flex items-center justify-center gap-2 mt-4"
                >
                  <span>Continue to Shipping Method</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* STEP 2: SHIPPING */}
            {step === 2 && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 border-b-2 border-[#5E0A0A] pb-3">
                  <span className="w-8 h-8 rounded-full bg-[#FFF9C7] border-2 border-[#5E0A0A] flex items-center justify-center font-bold">
                    2
                  </span>
                  <h2 className="font-yuji text-2xl font-bold text-[#5E0A0A]">
                    Select Shipping Option
                  </h2>
                </div>

                <div
                  onClick={() => setShippingMethod("standard")}
                  className="bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-2xl p-5 shadow-[4px_4px_0_#5E0A0A] cursor-pointer flex items-center justify-between"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-[#375AA4] text-[#FFF9C7] rounded-xl flex items-center justify-center">
                      <Truck className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-base">Standard Nationwide Courier (J&T Express)</h4>
                      <p className="text-xs text-[#5E0A0A]/80">
                        Estimated delivery across all 17 Philippine regions: 2–5 business days (NCR: 1–2 days)
                      </p>
                    </div>
                  </div>
                  <div className="font-yuji text-xl font-bold text-[#5E0A0A]">
                    {shippingFee === 0 ? <span className="text-[#375AA4]">FREE (Voucher)</span> : "₱120"}
                  </div>
                </div>

                <div className="flex gap-3 mt-6">
                  <button onClick={() => setStep(1)} className="btn-stamp btn-stamp-secondary text-sm">
                    Back
                  </button>
                  <button
                    onClick={() => setStep(3)}
                    className="flex-1 btn-stamp btn-stamp-royal py-3.5 text-base flex items-center justify-center gap-2"
                  >
                    <span>Continue to Vouchers & Points</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: VOUCHERS & POINTS */}
            {step === 3 && (
              <div className="space-y-6">
                <div className="flex items-center gap-2 border-b-2 border-[#5E0A0A] pb-3">
                  <span className="w-8 h-8 rounded-full bg-[#FFF9C7] border-2 border-[#5E0A0A] flex items-center justify-center font-bold">
                    3
                  </span>
                  <h2 className="font-yuji text-2xl font-bold text-[#5E0A0A]">
                    Apply Vouchers & Petal Points
                  </h2>
                </div>

                {/* Voucher code selector */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold uppercase tracking-wider block">
                      Available Member Coupon Codes
                    </label>
                    {appliedVoucherCode && (
                      <button
                        type="button"
                        onClick={() => {
                          setAppliedVoucherCode("");
                          addToast({
                            type: "info",
                            title: "Voucher Removed",
                            message: "Voucher code has been removed.",
                          });
                        }}
                        className="text-xs font-bold text-[#5E0A0A] underline hover:text-[#375AA4] cursor-pointer"
                      >
                        Remove Voucher
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                      { code: "NEWFREESHIP", desc: "Free Shipping Voucher (Waives ₱120 fee)" },
                      { code: "NEWBLOOM15", desc: "15% off first order (min ₱1,000)" },
                      { code: "WRITE10", desc: "10% off for stationery lovers" },
                    ].map((v) => (
                      <div
                        key={v.code}
                        onClick={() => {
                          if (appliedVoucherCode === v.code) {
                            setAppliedVoucherCode("");
                            addToast({
                              type: "info",
                              title: "Voucher Removed",
                              message: `${v.code} voucher removed.`,
                            });
                          } else {
                            handleApplyVoucher(v.code);
                          }
                        }}
                        className={`p-3.5 border-2 rounded-2xl cursor-pointer transition-all ${
                          appliedVoucherCode === v.code
                            ? "bg-[#C0E6FF] border-[#5E0A0A] shadow-[3px_3px_0_#5E0A0A] font-bold"
                            : "bg-[#FFF9C7] border-[#5E0A0A]/50 hover:border-[#5E0A0A]"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-bold text-sm text-[#5E0A0A]">{v.code}</span>
                          {appliedVoucherCode === v.code && <Check className="w-4 h-4 text-[#375AA4]" />}
                        </div>
                        <p className="text-xs text-[#5E0A0A]/80 mt-1">{v.desc}</p>
                      </div>
                    ))}
                  </div>
                  {voucherError && <p className="text-xs text-[#5E0A0A] font-bold">{voucherError}</p>}
                </div>

                {/* Petal Points Balance */}
                <div className="bg-[#C0E6FF]/50 border-2 border-[#5E0A0A] rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-[#375AA4]" />
                      Petal Points Balance
                    </span>
                    <span className="bg-[#FFF9C7] text-[#5E0A0A] text-xs font-bold px-2.5 py-0.5 rounded-full border border-[#5E0A0A]">
                      {currentCustomer?.points_balance ?? 0} Points Available
                    </span>
                  </div>
                  <p className="text-xs text-[#5E0A0A]/80">
                    Redeem up to {Math.min(pointsSettings.per_order_cap, currentCustomer?.points_balance ?? 0)} points per order. (Max balance limit: {pointsSettings.balance_cap} points).
                  </p>
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min="0"
                      max={Math.min(pointsSettings.per_order_cap, currentCustomer?.points_balance ?? 0)}
                      step="10"
                      value={redeemPoints}
                      onChange={(e) => setRedeemPoints(Number(e.target.value))}
                      className="flex-1 accent-[#375AA4]"
                    />
                    <span className="font-bold text-sm font-mono">{redeemPoints} pts</span>
                  </div>
                </div>

                <div className="flex gap-3 mt-6">
                  <button onClick={() => setStep(2)} className="btn-stamp btn-stamp-secondary text-sm">
                    Back
                  </button>
                  <button
                    onClick={() => setStep(4)}
                    className="flex-1 btn-stamp btn-stamp-royal py-3.5 text-base flex items-center justify-center gap-2"
                  >
                    <span>Proceed to Payment</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 4: PAYMENT */}
            {step === 4 && (
              <div className="space-y-6">
                <div className="flex items-center gap-2 border-b-2 border-[#5E0A0A] pb-3">
                  <span className="w-8 h-8 rounded-full bg-[#FFF9C7] border-2 border-[#5E0A0A] flex items-center justify-center font-bold">
                    4
                  </span>
                  <h2 className="font-yuji text-2xl font-bold text-[#5E0A0A]">
                    Select Payment Method
                  </h2>
                </div>

                {finalTotal === 0 ? (
                  <div className="bg-[#EAF3EC] border-2 border-[#307E51] rounded-2xl p-5 space-y-2 text-sm text-[#307E51]">
                    <div className="font-bold text-base">₱0.00 Due — Fully Covered</div>
                    <p className="text-xs leading-relaxed">
                      Your <strong>500 Petal Points</strong> redemption{isShippingWaived ? " and Free Shipping voucher" : ""} cover the entire order total. No QR transfer, payment reference, screenshot, or COD payment is required.
                    </p>
                  </div>
                ) : (
                <div className="space-y-3">
                  {/* Option 1: MariBank QR */}
                  <div
                    onClick={() => setPaymentMethod("MariBank QR")}
                    className={`border-2 rounded-2xl p-5 cursor-pointer transition-all ${
                      paymentMethod === "MariBank QR"
                        ? "bg-[#C0E6FF] border-[#5E0A0A] shadow-[4px_4px_0_#5E0A0A]"
                        : "bg-[#FEF5EE] border-[#5E0A0A]/50 hover:bg-[#FFF9C7]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <QrCode className="w-6 h-6 text-[#375AA4] shrink-0" />
                        <span className="font-bold text-base">MariBank QR</span>
                      </div>
                      <span className="text-xs bg-[#FFF9C7] text-[#5E0A0A] px-2.5 py-0.5 rounded-full font-bold border border-[#5E0A0A] whitespace-nowrap">
                        Scan to pay
                      </span>
                    </div>

                    {paymentMethod === "MariBank QR" && (
                      <div
                        className="mt-4 pt-4 border-t border-[#5E0A0A]/30 space-y-4 text-xs"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="bg-[#FEF5EE] border-2 border-[#5E0A0A] rounded-2xl p-4 flex flex-col sm:flex-row items-center gap-5">
                          <div className="flex flex-col items-center gap-2 shrink-0">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[#375AA4]">
                              Scan to pay
                            </span>
                            <img
                              src="/payments/maribank-qr.jpg"
                              alt="MariBank QR for Cindy Mae Tabusares ending in 6571"
                              className="w-48 sm:w-52 rounded-xl border-2 border-[#5E0A0A] bg-white object-contain"
                            />
                            <a
                              href="/payments/maribank-qr.jpg"
                              download="Poise-on-Paper-MariBank-QR.jpg"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#375AA4] text-[#FFF9C7] font-bold border border-[#5E0A0A] hover:opacity-90"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Save QR</span>
                            </a>
                          </div>
                          <div className="space-y-2.5 text-left w-full">
                            <div>
                              <span className="text-[10px] font-bold uppercase text-[#5E0A0A]/60 block">Recipient Name</span>
                              <strong className="text-sm text-[#5E0A0A]">Cindy Mae Tabusares</strong>
                            </div>
                            <div>
                              <span className="text-[10px] font-bold uppercase text-[#5E0A0A]/60 block">Bank Account</span>
                              <strong className="text-sm font-mono text-[#5E0A0A]">MariBank (****6571)</strong>
                            </div>
                            <div>
                              <span className="text-[10px] font-bold uppercase text-[#5E0A0A]/60 block">Exact Order Total</span>
                              <strong className="text-lg font-mono text-[#375AA4]">₱{finalTotal.toLocaleString()}</strong>
                            </div>
                            <p className="text-[11px] text-[#5E0A0A]/75 leading-relaxed">
                              Scan or save the QR code, pay the exact total via InstaPay / MariBank, then enter your transaction reference below.
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Option 2: LANDBANK QR */}
                  <div
                    onClick={() => setPaymentMethod("LANDBANK QR")}
                    className={`border-2 rounded-2xl p-5 cursor-pointer transition-all ${
                      paymentMethod === "LANDBANK QR"
                        ? "bg-[#C0E6FF] border-[#5E0A0A] shadow-[4px_4px_0_#5E0A0A]"
                        : "bg-[#FEF5EE] border-[#5E0A0A]/50 hover:bg-[#FFF9C7]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <Landmark className="w-6 h-6 text-[#375AA4] shrink-0" />
                        <span className="font-bold text-base">LANDBANK QR</span>
                      </div>
                      <span className="text-xs bg-[#FFF9C7] text-[#5E0A0A] px-2.5 py-0.5 rounded-full font-bold border border-[#5E0A0A] whitespace-nowrap">
                        Scan to pay
                      </span>
                    </div>

                    {paymentMethod === "LANDBANK QR" && (
                      <div
                        className="mt-4 pt-4 border-t border-[#5E0A0A]/30 space-y-4 text-xs"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="bg-[#FEF5EE] border-2 border-[#5E0A0A] rounded-2xl p-4 flex flex-col sm:flex-row items-center gap-5">
                          <div className="flex flex-col items-center gap-2 shrink-0">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[#375AA4]">
                              Scan to pay
                            </span>
                            <img
                              src="/payments/landbank-qr.jpg"
                              alt="LANDBANK QR for Cindy Mae Tabusares account 3496132296"
                              className="w-48 sm:w-52 rounded-xl border-2 border-[#5E0A0A] bg-white object-contain"
                            />
                            <a
                              href="/payments/landbank-qr.jpg"
                              download="Poise-on-Paper-LANDBANK-QR.jpg"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#375AA4] text-[#FFF9C7] font-bold border border-[#5E0A0A] hover:opacity-90"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Save QR</span>
                            </a>
                          </div>
                          <div className="space-y-2.5 text-left w-full">
                            <div>
                              <span className="text-[10px] font-bold uppercase text-[#5E0A0A]/60 block">Account Name</span>
                              <strong className="text-sm text-[#5E0A0A]">Cindy Mae Tabusares</strong>
                            </div>
                            <div>
                              <span className="text-[10px] font-bold uppercase text-[#5E0A0A]/60 block">Account Number</span>
                              <div className="flex flex-wrap items-center gap-2 mt-0.5">
                                <strong className="text-sm font-mono text-[#5E0A0A]">3496132296</strong>
                                <button
                                  type="button"
                                  onClick={() => handleCopyText("3496132296", "landbank", "Account number")}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFF9C7] text-[#5E0A0A] text-[11px] font-bold border border-[#5E0A0A] cursor-pointer hover:bg-[#C0E6FF]"
                                >
                                  <Copy className="w-3 h-3" />
                                  <span>{copiedKey === "landbank" ? "Copied!" : "Copy Account Number"}</span>
                                </button>
                              </div>
                            </div>
                            <div>
                              <span className="text-[10px] font-bold uppercase text-[#5E0A0A]/60 block">Exact Order Total</span>
                              <strong className="text-lg font-mono text-[#375AA4]">₱{finalTotal.toLocaleString()}</strong>
                            </div>
                            <p className="text-[11px] text-[#5E0A0A]/75 leading-relaxed">
                              Scan or save the QR code, or transfer directly to account number 3496132296. Enter your reference below after paying.
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Option 3: GCash (number only until matching QR supplied) */}
                  <div
                    onClick={() => setPaymentMethod("GCash")}
                    className={`border-2 rounded-2xl p-5 cursor-pointer transition-all ${
                      paymentMethod === "GCash"
                        ? "bg-[#C0E6FF] border-[#5E0A0A] shadow-[4px_4px_0_#5E0A0A]"
                        : "bg-[#FEF5EE] border-[#5E0A0A]/50 hover:bg-[#FFF9C7]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <QrCode className="w-6 h-6 text-[#375AA4] shrink-0" />
                        <span className="font-bold text-base">GCash</span>
                      </div>
                      <span className="text-xs bg-[#FFF9C7] text-[#5E0A0A] px-2.5 py-0.5 rounded-full font-bold border border-[#5E0A0A] whitespace-nowrap">
                        Pending verification
                      </span>
                    </div>

                    {paymentMethod === "GCash" && (
                      <div
                        className="mt-4 pt-4 border-t border-[#5E0A0A]/30 space-y-3 text-xs"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="bg-[#FEF5EE] border-2 border-[#5E0A0A] rounded-2xl p-4 space-y-2.5">
                          <div>
                            <span className="text-[10px] font-bold uppercase text-[#5E0A0A]/60 block">Recipient Label</span>
                            <strong className="text-sm text-[#5E0A0A]">CT</strong>
                          </div>
                          <div>
                            <span className="text-[10px] font-bold uppercase text-[#5E0A0A]/60 block">GCash Mobile Number</span>
                            <div className="flex flex-wrap items-center gap-2 mt-0.5">
                              <strong className="text-base font-mono text-[#5E0A0A]">09291269736</strong>
                              <button
                                type="button"
                                onClick={() => handleCopyText("09291269736", "gcash", "GCash number")}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFF9C7] text-[#5E0A0A] text-[11px] font-bold border border-[#5E0A0A] cursor-pointer hover:bg-[#C0E6FF]"
                              >
                                <Copy className="w-3 h-3" />
                                <span>{copiedKey === "gcash" ? "Copied!" : "Copy Number"}</span>
                              </button>
                            </div>
                          </div>
                          <div>
                            <span className="text-[10px] font-bold uppercase text-[#5E0A0A]/60 block">Exact Order Total</span>
                            <strong className="text-lg font-mono text-[#375AA4]">₱{finalTotal.toLocaleString()}</strong>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Option 4: Cash on Delivery */}
                  <div
                    onClick={() => setPaymentMethod("Cash on Delivery")}
                    className={`border-2 rounded-2xl p-5 cursor-pointer transition-all ${
                      paymentMethod === "Cash on Delivery"
                        ? "bg-[#FFF9C7] border-[#5E0A0A] shadow-[4px_4px_0_#5E0A0A]"
                        : "bg-[#FEF5EE] border-[#5E0A0A]/50 hover:bg-[#FFF9C7]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <DollarSign className="w-6 h-6 text-[#5E0A0A] shrink-0" />
                        <span className="font-bold text-base">Cash on Delivery</span>
                      </div>
                      <span className="text-xs text-[#5E0A0A]/75 font-semibold whitespace-nowrap">
                        Awaiting collection
                      </span>
                    </div>
                    {paymentMethod === "Cash on Delivery" && (
                      <p className="mt-3 pt-3 border-t border-[#5E0A0A]/25 text-xs font-semibold text-[#5E0A0A]">
                        Pay when your order arrives. No transaction reference or screenshot needed.
                      </p>
                    )}
                  </div>
                </div>
                )}

                {/* Reference + Private Proof Upload for MariBank / LANDBANK / GCash */}
                {finalTotal > 0 && paymentMethod !== "Cash on Delivery" && (
                  <div className="bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-2xl p-4 sm:p-5 space-y-3 text-xs">
                    <div className="font-bold text-sm text-[#5E0A0A]">
                      Payment Reference &amp; Optional Proof ({paymentMethod})
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase mb-1">
                        Transaction Reference Number
                      </label>
                      <input
                        type="text"
                        value={paymentReference}
                        onChange={(e) => setPaymentReference(e.target.value)}
                        placeholder="Enter InstaPay / GCash / bank reference #"
                        className="w-full bg-[#FEF5EE] border-2 border-[#5E0A0A] rounded-xl px-3.5 py-2.5 text-sm font-mono font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase mb-1">
                        Upload Proof Screenshot (Optional · Private)
                      </label>
                      {proofFileName ? (
                        <div className="bg-[#FEF5EE] border-2 border-[#5E0A0A] rounded-xl p-3 flex items-center justify-between gap-2">
                          <span className="text-[#375AA4] font-bold flex items-center gap-1.5 truncate">
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                            <span className="truncate">{proofFileName}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setProofDataUrl("");
                              setProofFileName("");
                            }}
                            className="p-1 rounded-full hover:bg-[#5E0A0A]/10 cursor-pointer"
                            aria-label="Remove proof screenshot"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <label className="bg-[#FEF5EE] border-2 border-dashed border-[#5E0A0A]/60 rounded-xl p-3 flex items-center justify-center gap-2 cursor-pointer hover:bg-[#C0E6FF]/40 font-bold text-[#5E0A0A]">
                          <Upload className="w-4 h-4" />
                          <span>Choose screenshot (PNG / JPG, max 4 MB)</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleProofUpload}
                            className="hidden"
                          />
                        </label>
                      )}
                      <p className="text-[11px] text-[#5E0A0A]/70 mt-1.5">
                        Saved privately for authorized Admin staff verification only. Order saves as <strong>Pending verification</strong>.
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex gap-3 mt-6">
                  <button onClick={() => setStep(3)} className="btn-stamp btn-stamp-secondary text-sm">
                    Back
                  </button>
                  <button
                    onClick={() => setStep(5)}
                    className="flex-1 btn-stamp btn-stamp-royal py-3.5 text-base flex items-center justify-center gap-2"
                  >
                    <span>Review Order</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 5: REVIEW & PLACE ORDER */}
            {step === 5 && (
              <div className="space-y-6">
                <div className="flex items-center gap-2 border-b-2 border-[#5E0A0A] pb-3">
                  <span className="w-8 h-8 rounded-full bg-[#FFF9C7] border-2 border-[#5E0A0A] flex items-center justify-center font-bold">
                    5
                  </span>
                  <h2 className="font-yuji text-2xl font-bold text-[#5E0A0A]">
                    Review & Confirm Dispatch
                  </h2>
                </div>

                <div className="bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-2xl p-5 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#5E0A0A]/70">RECIPIENT:</span>
                    <strong className="text-sm">{recipientName} ({recipientPhone})</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5E0A0A]/70">ADDRESS:</span>
                    <span>{addressLine}, {city}, {province} ({region})</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5E0A0A]/70">PAYMENT:</span>
                    <strong>{paymentMethod}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5E0A0A]/70">PAYMENT STATUS:</span>
                    <strong className="text-[#375AA4]">{PAYMENT_LABELS[paymentMethod].statusLabel}</strong>
                  </div>
                  {paymentMethod !== "Cash on Delivery" && paymentReference.trim() && (
                    <div className="flex justify-between">
                      <span className="text-[#5E0A0A]/70">REFERENCE #:</span>
                      <strong className="font-mono">{paymentReference.trim()}</strong>
                    </div>
                  )}
                  <div className="flex justify-between text-[#375AA4] font-bold">
                    <span>EARNINGS:</span>
                    <span>+{pointsEarned} Petal Points</span>
                  </div>
                </div>

                {submitError && (
                  <div className="bg-[#5E0A0A]/10 border-2 border-[#5E0A0A] rounded-2xl p-3.5 text-xs font-bold text-[#5E0A0A] flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <div>Could not save order: {submitError}</div>
                      <div className="font-normal mt-0.5">Your details are still saved below. Click Place Order to retry.</div>
                    </div>
                  </div>
                )}

                <div className="flex gap-3">
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => setStep(4)}
                    className="btn-stamp btn-stamp-secondary text-sm disabled:opacity-50"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={isSubmitting || cart.length === 0}
                    onClick={handleFinalPlaceOrder}
                    className="flex-1 btn-stamp btn-stamp-royal py-4 text-lg flex items-center justify-center gap-2 shadow-[6px_6px_0_#5E0A0A] disabled:opacity-60"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span>Saving Order...</span>
                      </>
                    ) : (
                      <>
                        <span>{submitError ? "Retry Place Order" : "Place Order"} (₱{finalTotal.toLocaleString()})</span>
                        <ShieldCheck className="w-5 h-5" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right Sticky Order Summary */}
          <div className="lg:col-span-5 sticky top-28 space-y-4">
            <div className="bg-[#FFF9C7] border-3 border-[#5E0A0A] rounded-3xl p-6 shadow-[6px_6px_0_#5E0A0A] space-y-4">
              <h3 className="font-yuji text-2xl font-bold text-[#5E0A0A] border-b-2 border-[#5E0A0A] pb-2">
                Order Summary
              </h3>

              {/* Items preview list */}
              <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                {cart.map((item) => (
                  <div key={item.cart_item_id} className="flex items-center gap-3 text-xs">
                    <img
                      src={item.product.image_primary}
                      alt={item.product.name}
                      className="w-12 h-14 object-contain bg-[#FEF5EE] border border-[#5E0A0A]/40 rounded-lg p-1"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="font-bold truncate">{item.product.name}</div>
                      <div className="text-[#5E0A0A]/70">
                        {item.selected_color} • {item.selected_charm}
                      </div>
                      <div className="text-[#5E0A0A]/70">Qty: {item.quantity}</div>
                    </div>
                    <div className="font-bold font-mono text-right">
                      {item.is_points_redemption ? (
                        <span className="text-[#375AA4]">₱0<br /><span className="text-[10px]">(500 pts)</span></span>
                      ) : (
                        `₱${(item.product.price * item.quantity).toLocaleString()}`
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Price Breakdown */}
              <div className="space-y-2 pt-4 border-t-2 border-[#5E0A0A] text-sm">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-bold">₱{rawSubtotal.toLocaleString()}</span>
                </div>
                {voucherDiscount > 0 && (
                  <div className="flex justify-between text-[#375AA4] font-bold">
                    <span>Coupon ({appliedVoucherCode})</span>
                    <span>-₱{voucherDiscount.toLocaleString()}</span>
                  </div>
                )}
                {pointsDiscount > 0 && (
                  <div className="flex justify-between text-[#375AA4] font-bold">
                    <span>Points Offset</span>
                    <span>-₱{pointsDiscount.toLocaleString()}</span>
                  </div>
                )}
                {effectivePointsRedeemed > 0 && (
                  <div className="flex justify-between text-[#375AA4] font-bold">
                    <span>Points Redeemed</span>
                    <span>{effectivePointsRedeemed} pts</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Standard Shipping</span>
                  <span className="font-bold">
                    {shippingFee === 0 ? <span className="text-[#375AA4]">FREE</span> : `₱${shippingFee}`}
                  </span>
                </div>
                <div className="flex justify-between text-xl font-bold font-yuji pt-3 border-t-2 border-[#5E0A0A]">
                  <span>Total (PHP)</span>
                  <span>₱{finalTotal.toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
