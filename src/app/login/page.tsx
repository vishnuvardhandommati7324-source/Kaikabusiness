"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [step, setStep] = useState<"email" | "otp">("email");
  const [email, setEmail] = useState("");
  const [otpDigits, setOtpDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [resendSeconds, setResendSeconds] = useState(0);
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const timer = setInterval(() => {
      setResendSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendSeconds]);

  async function handleSendOtp(e?: React.FormEvent) {
    if (e) e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to send OTP.");
        return;
      }
      setEmail(data.email);
      setDevOtpHint(data.devOtp ?? null);
      setResendSeconds(30);
      setStep("otp");
    } catch {
      setError("Network error while sending OTP.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    const code = otpDigits.join("");
    if (code.length !== 6) {
      setError("Please enter the complete 6-digit OTP.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid OTP code.");
        return;
      }
      router.push(data.redirectTo || "/onboarding");
    } catch {
      setError("Network error while verifying OTP.");
    } finally {
      setLoading(false);
    }
  }

  function handleOtpChange(index: number, value: string) {
    const cleaned = value.replace(/\D/g, "");
    if (!cleaned) {
      const next = [...otpDigits];
      next[index] = "";
      setOtpDigits(next);
      return;
    }

    if (cleaned.length > 1) {
      const chars = cleaned.slice(0, 6).split("");
      const next = ["", "", "", "", "", ""];
      chars.forEach((c, i) => {
        next[i] = c;
      });
      setOtpDigits(next);
      const focusIdx = Math.min(chars.length, 5);
      document.getElementById(`otp-digit-${focusIdx}`)?.focus();
      return;
    }

    const next = [...otpDigits];
    next[index] = cleaned;
    setOtpDigits(next);
    if (index < 5) {
      document.getElementById(`otp-digit-${index + 1}`)?.focus();
    }
  }

  function handleOtpKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !otpDigits[index] && index > 0) {
      document.getElementById(`otp-digit-${index - 1}`)?.focus();
    }
  }

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[#0F1E36] text-white">
      {/* Top Bar */}
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-5">
        <Link href="/login" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#16A34A] text-lg font-bold text-white shadow-inner">
            K
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-white">
              Kaika Business
            </span>
            <span className="ml-2 rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
              kaikabusiness.com
            </span>
          </div>
        </Link>
      </header>

      {/* Main Hero + Auth Card */}
      <main className="mx-auto grid w-full max-w-7xl flex-1 items-center gap-12 px-6 py-8 lg:grid-cols-12">
        {/* Left/Top Hero */}
        <section className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#16A34A]/40 bg-[#16A34A]/15 px-3.5 py-1 text-xs font-semibold text-emerald-300">
            <ShieldCheck className="h-4 w-4" />
            <span>Verified Creator &amp; Brand Marketplace</span>
          </div>

          <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-5xl">
            Grow with Kaika Business
          </h1>

          <p className="max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
            The secure marketplace connecting brands with top social media creators.{" "}
            <span className="font-semibold text-white">
              No ghosting. No risk. Fully protected.
            </span>
          </p>
        </section>

        {/* Right Auth Card */}
        <section className="lg:col-span-5">
          <div className="rounded-3xl border border-white/10 bg-white p-7 text-[#0F1E36] shadow-2xl sm:p-8">
            <div className="mb-6">
              <h2 className="text-xl font-bold tracking-tight">
                {step === "email" ? "Sign in or Create Account" : "Verify your Email ID"}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                {step === "email"
                  ? "Access Brand Portal or Creator Studio in seconds."
                  : `We sent a 6-digit verification code to ${email}`}
              </p>
            </div>

            {error && (
              <div className="mb-4 rounded-xl border border-[#DC2626]/30 bg-[#DC2626]/10 px-3.5 py-2.5 text-xs font-medium text-[#DC2626]">
                {error}
              </div>
            )}

            {step === "email" ? (
              <form onSubmit={handleSendOtp} className="space-y-4">
                <div>
                  <label
                    htmlFor="email-input"
                    className="mb-1.5 block text-xs font-semibold text-[#0F1E36]"
                  >
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="email-input"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter your Email ID"
                      className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] py-3 pl-10 pr-4 text-sm text-[#0F1E36] placeholder:text-slate-400 outline-none transition focus:border-[#16A34A] focus:bg-white"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#15803D] cursor-pointer disabled:opacity-60"
                >
                  <span>{loading ? "Sending OTP..." : "Get OTP"}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                {devOtpHint && (
                  <div className="rounded-xl border border-[#16A34A]/30 bg-[#16A34A]/10 px-3.5 py-2 text-xs text-[#16A34A]">
                    Local Dev OTP: <span className="font-mono font-bold">{devOtpHint}</span>
                  </div>
                )}

                <div>
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#0F1E36]">Enter 6-digit OTP</span>
                    <button
                      type="button"
                      onClick={() => {
                        setStep("email");
                        setOtpDigits(["", "", "", "", "", ""]);
                        setError(null);
                      }}
                      className="font-semibold text-slate-500 hover:text-[#0F1E36] cursor-pointer"
                    >
                      Change email
                    </button>
                  </div>

                  <div className="grid grid-cols-6 gap-2">
                    {otpDigits.map((digit, idx) => (
                      <input
                        key={idx}
                        id={`otp-digit-${idx}`}
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={digit}
                        onChange={(e) => handleOtpChange(idx, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                        className="h-12 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] text-center font-mono text-lg font-bold text-[#0F1E36] outline-none transition focus:border-[#16A34A] focus:bg-white"
                      />
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#15803D] cursor-pointer disabled:opacity-60"
                >
                  <span>{loading ? "Verifying..." : "Verify & Continue"}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Didn&apos;t receive the code?</span>
                  {resendSeconds > 0 ? (
                    <span className="font-semibold text-[#D97706]">
                      Resend in {resendSeconds}s
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => handleSendOtp()}
                      className="inline-flex items-center gap-1 font-semibold text-[#16A34A] hover:underline cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Resend OTP</span>
                    </button>
                  )}
                </div>
              </form>
            )}

            {/* Divider */}
            <div className="my-6 flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-200" />
              <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Or continue with
              </span>
              <div className="h-px flex-1 bg-slate-200" />
            </div>

            {/* Continue with Google */}
            <a
              href="/api/auth/google"
              className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-[#0F1E36] transition hover:bg-[#F6F7F9]"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              <span>Continue with Google</span>
            </a>

            <p className="mt-5 flex items-center justify-center gap-1.5 text-center text-[11px] text-slate-500">
              <Lock className="h-3.5 w-3.5 text-[#16A34A] shrink-0" />
              <span>Your contact details remain 100% private. We never share your email.</span>
            </p>
          </div>
        </section>
      </main>

      {/* Live Trust Metrics Strip */}
      <footer className="border-t border-white/10 bg-white/5">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-4 px-6 py-5 sm:grid-cols-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#16A34A]/20 text-[#16A34A]">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <div className="text-base font-bold text-white">500+ Verified Creators</div>
              <div className="text-xs text-slate-300">KYC & PAN-verified Indian talent</div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D97706]/20 text-[#D97706]">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <div className="text-base font-bold text-white">120+ Active Campaigns</div>
              <div className="text-xs text-slate-300">Reels, Stories & Ambassador retainers</div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400/20 text-emerald-300">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <div className="text-base font-bold text-white">₹50L+ Handled Safely</div>
              <div className="text-xs text-slate-300">Zero off-platform payment disputes</div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
