"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowDownToLine,
  Building2,
  CalendarClock,
  CheckCircle2,
  ShieldCheck,
  Smartphone,
  X,
} from "lucide-react";
import { formatINR } from "@/lib/format";

interface WithdrawalRecord {
  id: string;
  amount: number;
  tdsDeducted: number;
  netAmount: number;
  method: string;
  destination: string;
  transactionRef: string;
  isAutoCredit: boolean;
  createdAt: string;
}

interface WithdrawGatewayModalProps {
  open: boolean;
  onClose: () => void;
  availableBalance: number;
  defaultUpiId?: string | null;
  defaultBankMasked?: string | null;
  onWithdrawSuccess: () => Promise<void>;
}

const AUTO_CREDIT_DAYS = [1, 5, 10, 15, 28];

export function WithdrawGatewayModal({
  open,
  onClose,
  availableBalance,
  defaultUpiId,
  defaultBankMasked,
  onWithdrawSuccess,
}: WithdrawGatewayModalProps) {
  const [activeTab, setActiveTab] = useState<"INSTANT" | "AUTO">("INSTANT");
  const [liveBalance, setLiveBalance] = useState(availableBalance);
  const [history, setHistory] = useState<WithdrawalRecord[]>([]);

  // Instant withdraw state
  const [amount, setAmount] = useState(String(Math.max(100, availableBalance)));
  const [method, setMethod] = useState<"UPI" | "BANK">("UPI");
  const [upiId, setUpiId] = useState(defaultUpiId ?? "");
  const [bankAccount, setBankAccount] = useState("");
  const [ifsc, setIfsc] = useState("");
  const [holderName, setHolderName] = useState("");
  const [stage, setStage] = useState<"FORM" | "PROCESSING" | "SUCCESS">("FORM");
  const [txnRef, setTxnRef] = useState("");

  // Monthly auto-credit state
  const [autoEnabled, setAutoEnabled] = useState(false);
  const [autoAmount, setAutoAmount] = useState(
    String(Math.min(5000, Math.max(500, availableBalance || 5000)))
  );
  const [autoDay, setAutoDay] = useState(1);
  const [autoMethod, setAutoMethod] = useState<"UPI" | "BANK">("UPI");
  const [autoSavedMsg, setAutoSavedMsg] = useState<string | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [savingAuto, setSavingAuto] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    fetch("/api/creator/withdraw", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data || cancelled) return;
        if (typeof data.availableBalance === "number") {
          setLiveBalance(data.availableBalance);
          setAmount(String(data.availableBalance > 0 ? data.availableBalance : 0));
        }
        if (data.profile) {
          if (data.profile.upiId) setUpiId(data.profile.upiId);
          setAutoEnabled(Boolean(data.profile.autoWithdrawEnabled));
          if (data.profile.autoWithdrawAmount > 0) {
            setAutoAmount(String(data.profile.autoWithdrawAmount));
          }
          if (data.profile.autoWithdrawDay) {
            setAutoDay(data.profile.autoWithdrawDay);
          }
          if (data.profile.autoWithdrawMethod === "BANK") {
            setAutoMethod("BANK");
          }
        }
        if (Array.isArray(data.withdrawals)) {
          setHistory(data.withdrawals);
        }
      })
      .catch(() => {
        // ignore transient error
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  if (!open) return null;

  const parsedAmount = Math.max(0, Math.round(Number(amount) || 0));
  const tdsAmount = Math.round(parsedAmount * 0.01);
  const netPayout = Math.max(0, parsedAmount - tdsAmount);

  async function handleInstantWithdraw(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (parsedAmount < 100) {
      setError("Minimum withdrawal amount is ₹100.");
      return;
    }
    if (parsedAmount > liveBalance) {
      setError(`Amount exceeds your available balance (${formatINR(liveBalance)}).`);
      return;
    }

    let destination = "";
    if (method === "UPI") {
      if (!/^[\w.-]+@[\w.-]+$/.test(upiId.trim())) {
        setError("Enter a valid UPI ID (e.g., name@okicici).");
        return;
      }
      destination = upiId.trim();
    } else {
      if (bankAccount.trim().length < 6 || ifsc.trim().length < 6 || !holderName.trim()) {
        setError("Enter valid Bank Account Number, IFSC Code, and Account Holder Name.");
        return;
      }
      destination = `${holderName.trim()} • A/C ••••${bankAccount.trim().slice(-4)} (${ifsc.trim().toUpperCase()})`;
    }

    setStage("PROCESSING");
    try {
      await new Promise((r) => setTimeout(r, 1100));
      const res = await fetch("/api/creator/withdraw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: parsedAmount,
          method,
          destination,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Withdrawal failed.");
        setStage("FORM");
        return;
      }

      setLiveBalance(json.availableBalance);
      setTxnRef(json.withdrawal?.transactionRef || "KAIKA_PAY");
      if (json.withdrawal) {
        setHistory((prev) => [json.withdrawal, ...prev]);
      }
      setStage("SUCCESS");
      await onWithdrawSuccess();
    } catch {
      setError("Network error during withdrawal.");
      setStage("FORM");
    }
  }

  async function handleSaveAutoCredit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setAutoSavedMsg(null);
    const parsedAuto = Math.max(0, Math.round(Number(autoAmount) || 0));
    if (autoEnabled && parsedAuto < 100) {
      setError("Minimum monthly auto-credit amount is ₹100.");
      return;
    }

    setSavingAuto(true);
    try {
      const res = await fetch("/api/creator/withdraw/auto-credit", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          autoWithdrawEnabled: autoEnabled,
          autoWithdrawAmount: parsedAuto,
          autoWithdrawDay: autoDay,
          autoWithdrawMethod: autoMethod,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Could not save monthly auto-credit.");
        return;
      }
      setAutoSavedMsg(
        autoEnabled
          ? `Monthly Auto-Credit active: ${formatINR(parsedAuto)} will credit on day ${autoDay} of every month via ${autoMethod}.`
          : "Monthly Auto-Credit turned OFF."
      );
      await onWithdrawSuccess();
    } catch {
      setError("Network error while saving auto-credit settings.");
    } finally {
      setSavingAuto(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
      <div className="w-full max-w-2xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
        {/* Gateway Header */}
        <div className="flex items-center justify-between bg-[#0F1E36] px-6 py-4 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#16A34A] text-base font-bold text-white">
              ₹
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold tracking-tight">
                  Kaika Business Payout Gateway
                </span>
                <span className="rounded-full bg-[#16A34A]/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                  IMPS / UPI Instant
                </span>
              </div>
              <p className="text-[11px] text-slate-300">
                Available Wallet Balance:{" "}
                <span className="font-bold text-emerald-300">{formatINR(liveBalance)}</span>
              </p>
            </div>
          </div>
          {stage !== "PROCESSING" && (
            <button
              type="button"
              onClick={() => {
                setStage("FORM");
                onClose();
              }}
              className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
              aria-label="Close withdraw gateway"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Mode Tabs */}
        {stage === "FORM" && (
          <div className="flex border-b border-slate-200 bg-[#F6F7F9] px-6 pt-3 gap-2 text-xs">
            <button
              type="button"
              onClick={() => {
                setError(null);
                setActiveTab("INSTANT");
              }}
              className={`inline-flex items-center gap-1.5 rounded-t-xl px-4 py-2.5 font-semibold transition cursor-pointer ${
                activeTab === "INSTANT"
                  ? "bg-white text-[#0F1E36] border border-b-0 border-slate-200"
                  : "text-slate-500 hover:text-[#0F1E36]"
              }`}
            >
              <ArrowDownToLine className="h-3.5 w-3.5 text-[#16A34A]" />
              <span>Instant Withdraw</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setError(null);
                setActiveTab("AUTO");
              }}
              className={`inline-flex items-center gap-1.5 rounded-t-xl px-4 py-2.5 font-semibold transition cursor-pointer ${
                activeTab === "AUTO"
                  ? "bg-white text-[#0F1E36] border border-b-0 border-slate-200"
                  : "text-slate-500 hover:text-[#0F1E36]"
              }`}
            >
              <CalendarClock className="h-3.5 w-3.5 text-[#16A34A]" />
              <span>Monthly Auto-Credit</span>
              {autoEnabled && (
                <span className="rounded-full bg-[#16A34A]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#16A34A]">
                  ON
                </span>
              )}
            </button>
          </div>
        )}

        <div className="max-h-[75vh] overflow-y-auto p-6 text-xs">
          {error && (
            <div className="mb-4 rounded-xl border border-[#DC2626]/30 bg-[#DC2626]/10 px-3.5 py-2.5 font-semibold text-[#DC2626]">
              {error}
            </div>
          )}

          {stage === "PROCESSING" ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="h-12 w-12 animate-spin rounded-full border-4 border-slate-200 border-t-[#16A34A]" />
              <h3 className="mt-4 text-base font-bold text-[#0F1E36]">
                Disbursing Funds via Kaika Payout Gateway...
              </h3>
              <p className="mt-1 text-slate-500">
                Verifying destination &amp; TDS compliance...
              </p>
            </div>
          ) : stage === "SUCCESS" ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#16A34A]/15 text-[#16A34A]">
                <CheckCircle2 className="h-9 w-9" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-[#0F1E36]">
                Withdrawal Initiated Successfully!
              </h3>
              <p className="mt-1 text-slate-500">
                {formatINR(netPayout)} (after 1% TDS) is on its way to your{" "}
                {method === "UPI" ? "UPI ID" : "Bank Account"}.
              </p>
              <div className="mt-3 rounded-xl bg-[#F6F7F9] px-3 py-1.5 font-mono text-[11px] font-semibold text-[#0F1E36]">
                Ref: {txnRef}
              </div>
              <button
                type="button"
                onClick={() => {
                  setStage("FORM");
                  onClose();
                }}
                className="mt-6 rounded-xl bg-[#0F1E36] px-6 py-2.5 font-semibold text-white hover:bg-[#1A2F52] cursor-pointer"
              >
                Done
              </button>
            </div>
          ) : activeTab === "INSTANT" ? (
            <form onSubmit={handleInstantWithdraw} className="space-y-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="font-semibold text-[#0F1E36]">
                    Withdrawal Amount (₹)
                  </label>
                  <div className="flex gap-1.5">
                    {[
                      { label: "25%", val: Math.floor(liveBalance * 0.25) },
                      { label: "50%", val: Math.floor(liveBalance * 0.5) },
                      { label: "Max", val: liveBalance },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setAmount(String(Math.max(0, preset.val)))}
                        className="rounded-lg border border-slate-200 bg-[#F6F7F9] px-2 py-0.5 text-[11px] font-semibold text-[#0F1E36] hover:bg-slate-200 cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="number"
                  min={100}
                  max={Math.max(100, liveBalance)}
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2.5 text-sm font-bold outline-none focus:border-[#16A34A] focus:bg-white"
                />
              </div>

              <div>
                <label className="mb-1.5 block font-semibold text-[#0F1E36]">
                  Payout Method
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setMethod("UPI")}
                    className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 font-semibold cursor-pointer ${
                      method === "UPI"
                        ? "border-[#16A34A] bg-[#16A34A]/10 text-[#16A34A]"
                        : "border-slate-200 bg-[#F6F7F9] text-[#0F1E36]"
                    }`}
                  >
                    <Smartphone className="h-4 w-4" />
                    <span>UPI Instant Transfer</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMethod("BANK")}
                    className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 font-semibold cursor-pointer ${
                      method === "BANK"
                        ? "border-[#16A34A] bg-[#16A34A]/10 text-[#16A34A]"
                        : "border-slate-200 bg-[#F6F7F9] text-[#0F1E36]"
                    }`}
                  >
                    <Building2 className="h-4 w-4" />
                    <span>Bank Account (IMPS)</span>
                  </button>
                </div>
              </div>

              {method === "UPI" ? (
                <div>
                  <label className="mb-1 block font-semibold text-[#0F1E36]">
                    Your UPI ID
                  </label>
                  <input
                    type="text"
                    required
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="yourname@okicici"
                    className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2.5 outline-none focus:border-[#16A34A] focus:bg-white"
                  />
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="sm:col-span-3">
                    <label className="mb-1 block font-semibold text-[#0F1E36]">
                      Account Holder Name
                    </label>
                    <input
                      type="text"
                      required
                      value={holderName}
                      onChange={(e) => setHolderName(e.target.value)}
                      placeholder="As per bank passbook"
                      className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 py-2 outline-none focus:border-[#16A34A] focus:bg-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block font-semibold text-[#0F1E36]">
                      Bank Account Number
                    </label>
                    <input
                      type="text"
                      required
                      value={bankAccount}
                      onChange={(e) => setBankAccount(e.target.value)}
                      placeholder={defaultBankMasked || "Enter Account Number"}
                      className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 py-2 font-mono outline-none focus:border-[#16A34A] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-[#0F1E36]">
                      IFSC Code
                    </label>
                    <input
                      type="text"
                      required
                      value={ifsc}
                      onChange={(e) => setIfsc(e.target.value.toUpperCase())}
                      placeholder="HDFC0001234"
                      className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 py-2 font-mono uppercase outline-none focus:border-[#16A34A] focus:bg-white"
                    />
                  </div>
                </div>
              )}

              <div className="rounded-2xl border border-slate-200 bg-[#F6F7F9] p-3.5 space-y-1.5">
                <div className="flex justify-between text-slate-600">
                  <span>Requested Withdrawal</span>
                  <span className="font-semibold text-[#0F1E36]">{formatINR(parsedAmount)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>TDS Deduction (1% Sec 194J)</span>
                  <span className="font-semibold text-[#DC2626]">−{formatINR(tdsAmount)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-[#0F1E36]">
                  <span>Net Credited to {method}</span>
                  <span className="text-[#16A34A]">{formatINR(netPayout)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={liveBalance < 100}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#16A34A] py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#15803D] cursor-pointer disabled:opacity-50"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>
                  {liveBalance < 100
                    ? "Minimum ₹100 Available Balance Required"
                    : `Withdraw ${formatINR(netPayout)} Now`}
                </span>
              </button>

              {history.length > 0 && (
                <div className="border-t border-slate-100 pt-3">
                  <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Recent Withdrawals
                  </div>
                  <div className="space-y-1.5">
                    {history.slice(0, 3).map((w) => (
                      <div
                        key={w.id}
                        className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-[11px]"
                      >
                        <div>
                          <span className="font-bold text-[#0F1E36]">
                            {formatINR(w.netAmount)}
                          </span>{" "}
                          <span className="text-slate-500">via {w.destination}</span>
                        </div>
                        <span className="font-mono text-[10px] text-[#16A34A]">
                          {w.transactionRef}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </form>
          ) : (
            <form onSubmit={handleSaveAutoCredit} className="space-y-4">
              {autoSavedMsg && (
                <div className="rounded-xl border border-[#16A34A]/30 bg-[#16A34A]/10 px-3.5 py-2.5 font-semibold text-[#16A34A]">
                  {autoSavedMsg}
                </div>
              )}

              <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-[#F6F7F9] p-4">
                <div>
                  <div className="font-bold text-[#0F1E36]">
                    Monthly Auto-Credit from Wallet
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Automatically transfer your chosen monthly amount from your Kaika Wallet to your UPI/Bank.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={autoEnabled}
                  onClick={() => setAutoEnabled((v) => !v)}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                    autoEnabled ? "bg-[#16A34A]" : "bg-slate-300"
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                      autoEnabled ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="font-semibold text-[#0F1E36]">
                    Monthly Auto-Credit Amount from Wallet (₹)
                  </label>
                  <div className="flex gap-1.5">
                    {[2000, 5000, 10000].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setAutoAmount(String(preset))}
                        className="rounded-lg border border-slate-200 bg-[#F6F7F9] px-2 py-0.5 text-[11px] font-semibold text-[#0F1E36] hover:bg-slate-200 cursor-pointer"
                      >
                        {formatINR(preset)}
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="number"
                  min={100}
                  required={autoEnabled}
                  value={autoAmount}
                  onChange={(e) => setAutoAmount(e.target.value)}
                  placeholder="e.g., 5000"
                  className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2.5 text-sm font-bold outline-none focus:border-[#16A34A] focus:bg-white"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block font-semibold text-[#0F1E36]">
                    Monthly Credit Date
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {AUTO_CREDIT_DAYS.map((day) => (
                      <button
                        key={day}
                        type="button"
                        onClick={() => setAutoDay(day)}
                        className={`rounded-xl border px-3 py-1.5 font-semibold cursor-pointer ${
                          autoDay === day
                            ? "border-[#16A34A] bg-[#16A34A]/10 text-[#16A34A]"
                            : "border-slate-200 bg-[#F6F7F9] text-[#0F1E36]"
                        }`}
                      >
                        {day}
                        {day === 1 ? "st" : "th"}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block font-semibold text-[#0F1E36]">
                    Credit Destination
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setAutoMethod("UPI")}
                      className={`rounded-xl border py-2 font-semibold cursor-pointer ${
                        autoMethod === "UPI"
                          ? "border-[#16A34A] bg-[#16A34A]/10 text-[#16A34A]"
                          : "border-slate-200 bg-[#F6F7F9] text-[#0F1E36]"
                      }`}
                    >
                      UPI
                    </button>
                    <button
                      type="button"
                      onClick={() => setAutoMethod("BANK")}
                      className={`rounded-xl border py-2 font-semibold cursor-pointer ${
                        autoMethod === "BANK"
                          ? "border-[#16A34A] bg-[#16A34A]/10 text-[#16A34A]"
                          : "border-slate-200 bg-[#F6F7F9] text-[#0F1E36]"
                      }`}
                    >
                      Bank A/C
                    </button>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={savingAuto}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F1E36] py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#1A2F52] cursor-pointer disabled:opacity-60"
              >
                <CalendarClock className="h-4 w-4 text-[#16A34A]" />
                <span>
                  {savingAuto ? "Saving..." : "Save Monthly Auto-Credit Settings"}
                </span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
