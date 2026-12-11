"use client";

import React, { useState } from "react";
import {
  Building2,
  CheckCircle2,
  CreditCard,
  Lock,
  QrCode,
  ShieldCheck,
  Smartphone,
  Wallet,
  X,
} from "lucide-react";
import { formatINR } from "@/lib/format";

export interface PaymentGatewayResult {
  totalBase: number;
  protectionFee: number;
  totalEscrow: number;
  summaryLabel: string;
  paymentMethod: string;
  transactionRef: string;
  usedWallet?: boolean;
}

interface PaymentGatewayModalProps {
  open: boolean;
  onClose: () => void;
  creatorName: string;
  initialPromoType: string;
  initialRate: number;
  walletBalance?: number;
  onPaymentSuccess: (result: PaymentGatewayResult) => Promise<void>;
}

const BANKS = [
  "HDFC Bank",
  "ICICI Bank",
  "State Bank of India",
  "Axis Bank",
  "Kotak Mahindra",
  "IndusInd Bank",
];

const UPI_APPS = ["GPay", "PhonePe", "Paytm", "BHIM"];

export function PaymentGatewayModal({
  open,
  onClose,
  creatorName,
  initialPromoType,
  initialRate,
  walletBalance = 0,
  onPaymentSuccess,
}: PaymentGatewayModalProps) {
  const [promoType, setPromoType] = useState(initialPromoType);
  const [promoCount, setPromoCount] = useState(1);
  const [perPromoRate, setPerPromoRate] = useState(initialRate);

  const [tab, setTab] = useState<"UPI" | "CARD" | "NETBANKING" | "WALLET">("UPI");
  const [upiMode, setUpiMode] = useState<"ID" | "QR">("ID");
  const [upiApp, setUpiApp] = useState("GPay");
  const [upiId, setUpiId] = useState("");

  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [cardName, setCardName] = useState("");

  const [selectedBank, setSelectedBank] = useState("HDFC Bank");

  const [stage, setStage] = useState<"FORM" | "PROCESSING" | "VERIFYING" | "SUCCESS">("FORM");
  const [error, setError] = useState<string | null>(null);
  const [txnRef, setTxnRef] = useState("");

  if (!open) return null;

  const safeCount = Math.max(1, promoCount);
  const safeRate = Math.max(100, perPromoRate);
  const totalBase = safeCount * safeRate;
  const protectionFee = Math.round(totalBase * 0.1);
  const totalEscrow = totalBase + protectionFee;

  function formatCardInput(raw: string): string {
    const digits = raw.replace(/\D/g, "").slice(0, 16);
    return digits.replace(/(\d{4})(?=\d)/g, "$1 ");
  }

  function formatExpiryInput(raw: string): string {
    const digits = raw.replace(/\D/g, "").slice(0, 4);
    if (digits.length <= 2) return digits;
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }

  async function handleSubmitPayment(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (tab === "UPI" && upiMode === "ID") {
      if (!/^[\w.-]+@[\w.-]+$/.test(upiId.trim())) {
        setError("Enter a valid UPI ID (e.g., name@okicici) or switch to Scan QR.");
        return;
      }
    }

    if (tab === "CARD") {
      const digits = cardNumber.replace(/\s/g, "");
      if (digits.length < 16 || cardExpiry.length < 5 || cardCvv.length < 3 || !cardName.trim()) {
        setError("Please enter valid 16-digit card number, MM/YY, CVV, and cardholder name.");
        return;
      }
    }

    if (tab === "WALLET" && walletBalance < totalEscrow) {
      setError(
        `Insufficient Kaika Wallet balance (${formatINR(walletBalance)} available, ${formatINR(totalEscrow)} required).`
      );
      return;
    }

    setStage("PROCESSING");
    try {
      const orderRes = await fetch("/api/payments/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amountInRupees: totalEscrow }),
      });

      if (!orderRes.ok) {
        const errJson = (await orderRes.json()) as { error?: string };
        setError(errJson.error || "Unable to initialize payment gateway.");
        setStage("FORM");
        return;
      }

      const orderJson = (await orderRes.json()) as { orderId: string };
      await new Promise((r) => setTimeout(r, 900));
      setStage("VERIFYING");
      await new Promise((r) => setTimeout(r, 800));

      const generatedTxn = `KAIKA_TXN_${orderJson.orderId.slice(-8)}`;
      setTxnRef(generatedTxn);
      setStage("SUCCESS");

      const methodLabel =
        tab === "WALLET"
          ? "Kaika Brand Wallet"
          : tab === "UPI"
            ? upiMode === "QR"
              ? "UPI QR"
              : `${upiApp} (${upiId.trim()})`
            : tab === "CARD"
              ? `Card •••• ${cardNumber.replace(/\s/g, "").slice(-4)}`
              : `NetBanking (${selectedBank})`;

      await new Promise((r) => setTimeout(r, 900));
      await onPaymentSuccess({
        totalBase,
        protectionFee,
        totalEscrow,
        summaryLabel: `${safeCount}x ${promoType.trim() || "Promotion"}`,
        paymentMethod: methodLabel,
        transactionRef: generatedTxn,
        usedWallet: tab === "WALLET",
      });
    } catch {
      setError("Payment gateway network error. Please try again.");
      setStage("FORM");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
      <div className="w-full max-w-2xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
        {/* Gateway Top Bar */}
        <div className="flex items-center justify-between bg-[#0F1E36] px-6 py-4 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#16A34A] text-base font-bold text-white">
              K
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold tracking-tight">
                  Kaika Business Escrow Gateway
                </span>
                <span className="rounded-full bg-[#16A34A]/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                  256-Bit SSL
                </span>
              </div>
              <p className="text-[11px] text-slate-300">
                Paying for collaboration with {creatorName}
              </p>
            </div>
          </div>
          {stage === "FORM" && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
              aria-label="Close payment gateway"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {stage !== "FORM" ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            {stage === "SUCCESS" ? (
              <>
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#16A34A]/15 text-[#16A34A]">
                  <CheckCircle2 className="h-9 w-9" />
                </div>
                <h3 className="mt-4 text-lg font-bold text-[#0F1E36]">
                  Payment Successful &amp; Held in Escrow
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  {formatINR(totalEscrow)} is now safely held by Kaika Business Admin.
                </p>
                <div className="mt-3 rounded-xl bg-[#F6F7F9] px-3 py-1.5 font-mono text-[11px] font-semibold text-[#0F1E36]">
                  Ref: {txnRef}
                </div>
              </>
            ) : (
              <>
                <div className="h-12 w-12 animate-spin rounded-full border-4 border-slate-200 border-t-[#16A34A]" />
                <h3 className="mt-4 text-base font-bold text-[#0F1E36]">
                  {stage === "PROCESSING"
                    ? "Connecting to Payment Gateway..."
                    : "Locking Funds in Kaika Escrow..."}
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Please do not refresh or close this window.
                </p>
              </>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmitPayment} className="grid md:grid-cols-12 text-xs">
            {/* Left Column: Promotion Details & Breakdown */}
            <div className="border-b border-slate-200 bg-[#F6F7F9] p-5 md:col-span-5 md:border-b-0 md:border-r space-y-4">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Promotion Details
                </div>
                <div className="mt-2 space-y-3">
                  <div>
                    <label className="mb-1 block font-semibold text-[#0F1E36]">
                      Deliverable Type
                    </label>
                    <input
                      type="text"
                      required
                      value={promoType}
                      onChange={(e) => setPromoType(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 outline-none focus:border-[#16A34A]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block font-semibold text-[#0F1E36]">
                        Promotions
                      </label>
                      <div className="flex items-center rounded-xl border border-slate-300 bg-white px-1.5 py-1">
                        <button
                          type="button"
                          onClick={() => setPromoCount((c) => Math.max(1, c - 1))}
                          className="rounded px-2 py-0.5 font-bold hover:bg-slate-100 cursor-pointer"
                        >
                          −
                        </button>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={promoCount}
                          onChange={(e) =>
                            setPromoCount(Math.max(1, Number(e.target.value) || 1))
                          }
                          className="w-full bg-transparent text-center font-bold outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setPromoCount((c) => Math.min(20, c + 1))}
                          className="rounded px-2 py-0.5 font-bold hover:bg-slate-100 cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block font-semibold text-[#0F1E36]">
                        Rate (₹)
                      </label>
                      <input
                        type="number"
                        min={100}
                        required
                        value={perPromoRate}
                        onChange={(e) =>
                          setPerPromoRate(Math.max(100, Number(e.target.value) || 100))
                        }
                        className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 font-bold outline-none focus:border-[#16A34A]"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3.5">
                <div className="flex justify-between text-slate-600">
                  <span>
                    {safeCount} × {formatINR(safeRate)}
                  </span>
                  <span className="font-semibold text-[#0F1E36]">
                    {formatINR(totalBase)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Kaika Escrow Fee (10%)</span>
                  <span className="font-semibold text-[#0F1E36]">
                    {formatINR(protectionFee)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-100 pt-2 text-sm font-bold text-[#0F1E36]">
                  <span>Total Payable</span>
                  <span className="text-[#16A34A]">{formatINR(totalEscrow)}</span>
                </div>
              </div>

              <div className="flex items-start gap-2 rounded-xl bg-emerald-500/10 p-2.5 text-[11px] text-[#16A34A]">
                <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  Amount is held safely by <strong>Kaika Business Admin</strong> until the creator submits the live post and you approve.
                </span>
              </div>
            </div>

            {/* Right Column: Payment Gateway Methods & Inputs */}
            <div className="p-5 md:col-span-7 flex flex-col justify-between space-y-4">
              <div className="space-y-4">
                {error && (
                  <div className="rounded-xl border border-[#DC2626]/30 bg-[#DC2626]/10 px-3 py-2 font-semibold text-[#DC2626]">
                    {error}
                  </div>
                )}

                <div className={`grid gap-2 ${walletBalance > 0 ? "grid-cols-4" : "grid-cols-3"}`}>
                  {(
                    [
                      ...(walletBalance > 0
                        ? [{ id: "WALLET" as const, label: "Wallet", icon: Wallet }]
                        : []),
                      { id: "UPI" as const, label: "UPI / QR", icon: Smartphone },
                      { id: "CARD" as const, label: "Card", icon: CreditCard },
                      { id: "NETBANKING" as const, label: "NetBanking", icon: Building2 },
                    ]
                  ).map((item) => {
                    const Icon = item.icon;
                    const active = tab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setError(null);
                          setTab(item.id);
                        }}
                        className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 font-semibold transition cursor-pointer ${
                          active
                            ? "border-[#16A34A] bg-[#16A34A]/10 text-[#16A34A]"
                            : "border-slate-200 bg-[#F6F7F9] text-[#0F1E36] hover:bg-slate-100"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>

                {tab === "WALLET" && (
                  <div className="space-y-3 rounded-2xl border border-slate-200 bg-[#F6F7F9] p-4">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#0F1E36]">
                        Kaika Brand Wallet Balance
                      </span>
                      <span className="text-sm font-bold text-[#16A34A]">
                        {formatINR(walletBalance)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-slate-600">
                      <span>Escrow Payable</span>
                      <span className="font-semibold text-[#0F1E36]">
                        {formatINR(totalEscrow)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between border-t border-slate-200 pt-2 font-semibold">
                      <span className="text-slate-600">Remaining Balance</span>
                      <span
                        className={
                          walletBalance >= totalEscrow
                            ? "text-[#0F1E36]"
                            : "text-[#DC2626]"
                        }
                      >
                        {walletBalance >= totalEscrow
                          ? formatINR(walletBalance - totalEscrow)
                          : "Insufficient balance"}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Includes auto-refunds from 72h delayed creator deliveries.
                    </p>
                  </div>
                )}

                {tab === "UPI" && (
                  <div className="space-y-3">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setUpiMode("ID")}
                        className={`flex-1 rounded-xl border py-2 font-semibold cursor-pointer ${
                          upiMode === "ID"
                            ? "border-[#0F1E36] bg-[#0F1E36] text-white"
                            : "border-slate-200 bg-[#F6F7F9] text-[#0F1E36]"
                        }`}
                      >
                        Pay via UPI ID
                      </button>
                      <button
                        type="button"
                        onClick={() => setUpiMode("QR")}
                        className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl border py-2 font-semibold cursor-pointer ${
                          upiMode === "QR"
                            ? "border-[#0F1E36] bg-[#0F1E36] text-white"
                            : "border-slate-200 bg-[#F6F7F9] text-[#0F1E36]"
                        }`}
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        <span>Scan UPI QR</span>
                      </button>
                    </div>

                    {upiMode === "ID" ? (
                      <>
                        <div className="flex flex-wrap gap-1.5">
                          {UPI_APPS.map((app) => (
                            <button
                              key={app}
                              type="button"
                              onClick={() => setUpiApp(app)}
                              className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                                upiApp === app
                                  ? "border-[#16A34A] bg-[#16A34A]/10 text-[#16A34A]"
                                  : "border-slate-200 bg-white text-slate-600"
                              }`}
                            >
                              {app}
                            </button>
                          ))}
                        </div>
                        <div>
                          <label className="mb-1 block font-semibold text-[#0F1E36]">
                            Enter {upiApp} / UPI ID
                          </label>
                          <input
                            type="text"
                            value={upiId}
                            onChange={(e) => setUpiId(e.target.value)}
                            placeholder="yourname@okicici"
                            className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2.5 outline-none focus:border-[#16A34A] focus:bg-white"
                          />
                        </div>
                      </>
                    ) : (
                      <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-[#F6F7F9] p-4 text-center">
                        <div className="rounded-xl bg-white p-3 shadow-xs">
                          <QrCode className="h-24 w-24 text-[#0F1E36]" />
                        </div>
                        <div className="mt-2 font-bold text-[#0F1E36]">
                          Scan with GPay, PhonePe, or Paytm
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Amount: {formatINR(totalEscrow)} • Merchant: Kaika Business Escrow
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {tab === "CARD" && (
                  <div className="space-y-3">
                    <div>
                      <label className="mb-1 block font-semibold text-[#0F1E36]">
                        Card Number
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(formatCardInput(e.target.value))}
                        placeholder="4532 •••• •••• 8910"
                        className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2.5 font-mono outline-none focus:border-[#16A34A] focus:bg-white"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1 block font-semibold text-[#0F1E36]">
                          Expiry (MM/YY)
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={cardExpiry}
                          onChange={(e) => setCardExpiry(formatExpiryInput(e.target.value))}
                          placeholder="08/28"
                          className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2.5 font-mono outline-none focus:border-[#16A34A] focus:bg-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-semibold text-[#0F1E36]">
                          CVV
                        </label>
                        <input
                          type="password"
                          inputMode="numeric"
                          maxLength={4}
                          value={cardCvv}
                          onChange={(e) =>
                            setCardCvv(e.target.value.replace(/\D/g, "").slice(0, 4))
                          }
                          placeholder="•••"
                          className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2.5 font-mono outline-none focus:border-[#16A34A] focus:bg-white"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold text-[#0F1E36]">
                        Cardholder Name
                      </label>
                      <input
                        type="text"
                        value={cardName}
                        onChange={(e) => setCardName(e.target.value)}
                        placeholder="Name on Card"
                        className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2.5 outline-none focus:border-[#16A34A] focus:bg-white"
                      />
                    </div>
                  </div>
                )}

                {tab === "NETBANKING" && (
                  <div className="space-y-2.5">
                    <label className="block font-semibold text-[#0F1E36]">
                      Select Your Bank
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {BANKS.map((bank) => (
                        <button
                          key={bank}
                          type="button"
                          onClick={() => setSelectedBank(bank)}
                          className={`rounded-xl border px-3 py-2 text-left font-semibold cursor-pointer ${
                            selectedBank === bank
                              ? "border-[#16A34A] bg-[#16A34A]/10 text-[#16A34A]"
                              : "border-slate-200 bg-[#F6F7F9] text-[#0F1E36]"
                          }`}
                        >
                          {bank}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#15803D] cursor-pointer"
                >
                  <Lock className="h-4 w-4" />
                  <span>Pay {formatINR(totalEscrow)} Now</span>
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
