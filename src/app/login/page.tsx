"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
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
  const [isShaking, setIsShaking] = useState(false);
  const [whoAreYouStage, setWhoAreYouStage] = useState<0 | 1 | 2>(0);
  const [otpApproved, setOtpApproved] = useState(false);
  const wrongOtpAttemptsRef = useRef(0);
  const wrongOtpAudioRef = useRef<HTMLAudioElement | null>(null);
  const wrongOtpSecondAudioRef = useRef<HTMLAudioElement | null>(null);
  const approvedAudioRef = useRef<HTMLAudioElement | null>(null);

  function triggerShake() {
    setIsShaking(true);
    setTimeout(() => setIsShaking(false), 500);
  }

  function triggerWrongOtpEffect() {
    triggerShake();
    wrongOtpAttemptsRef.current += 1;
    const attempt = wrongOtpAttemptsRef.current;

    if (attempt === 1) {
      try {
        const audio = wrongOtpAudioRef.current ?? new Audio("/audio/wrong-email.mp3");
        audio.currentTime = 0;
        audio.volume = 0.9;
        void audio.play();
      } catch {
        // Ignore audio playback errors if blocked by browser
      }
      return;
    }

    if (attempt === 2) {
      setWhoAreYouStage(1);
      let revealedSecondPart = false;
      const revealWhoAreYou = () => {
        if (!revealedSecondPart) {
          revealedSecondPart = true;
          setWhoAreYouStage(2);
        }
      };

      const fallbackTimer = setTimeout(revealWhoAreYou, 1250);

      try {
        const audio =
          wrongOtpSecondAudioRef.current ?? new Audio("/audio/wrong-otp-second.mp3");
        audio.currentTime = 0;
        audio.volume = 0.95;
        audio.ontimeupdate = () => {
          if (audio.currentTime >= 1.2) {
            clearTimeout(fallbackTimer);
            revealWhoAreYou();
          }
        };
        void audio.play();
      } catch {
        // Fallback timer still reveals stage 2
      }
    }
  }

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

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Please enter a valid Email ID.");
      triggerShake();
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmedEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to send OTP.");
        triggerShake();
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
      triggerWrongOtpEffect();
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
        triggerWrongOtpEffect();
        return;
      }

      setWhoAreYouStage(0);
      setOtpApproved(true);
      try {
        window.sessionStorage.setItem("kaika_play_intro", "1");
      } catch {
        // ignore storage errors
      }
      try {
        const audio = approvedAudioRef.current ?? new Audio("/audio/otp-approved.mp3");
        audio.currentTime = 0;
        audio.volume = 0.95;
        void audio.play();
      } catch {
        // Ignore audio playback errors if blocked by browser
      }

      await new Promise((resolve) => setTimeout(resolve, 1350));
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
    <motion.div
      animate={isShaking ? { x: [0, -7, 7, -5, 5, -2, 2, 0] } : { x: 0 }}
      transition={{ duration: 0.45, ease: "easeInOut" }}
      className="min-h-screen flex flex-col justify-between bg-[#0F1E36] text-white"
    >
      <audio ref={wrongOtpAudioRef} src="/audio/wrong-email.mp3" preload="auto" className="hidden" />
      <audio
        ref={wrongOtpSecondAudioRef}
        src="/audio/wrong-otp-second.mp3"
        preload="auto"
        className="hidden"
      />
      <audio
        ref={approvedAudioRef}
        src="/audio/otp-approved.mp3"
        preload="auto"
        className="hidden"
      />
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

          <AnimatePresence mode="wait">
            {otpApproved ? (
              <motion.div
                key="otp-approved"
                initial={{ opacity: 0, scale: 2.1, rotate: -10 }}
                animate={{ opacity: 1, scale: [2.1, 0.93, 1], rotate: -3 }}
                transition={{ duration: 0.42, ease: "easeOut" }}
                className="max-w-md rounded-2xl border-4 border-[#16A34A] bg-[#16A34A]/20 p-5 shadow-2xl shadow-emerald-500/25 backdrop-blur-sm"
              >
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-emerald-300">
                  <ShieldCheck className="h-4 w-4 text-[#16A34A]" />
                  <span>Identity Verified</span>
                </div>
                <div className="mt-1.5 text-3xl font-black uppercase tracking-wider text-emerald-300 sm:text-4xl">
                  APPROVED!
                </div>
                <p className="mt-1 text-xs font-medium text-emerald-100/90">
                  Entering Kaika Business...
                </p>
              </motion.div>
            ) : (
              whoAreYouStage > 0 && (
              <motion.div
                key="who-are-you"
                initial={{ opacity: 0, x: -24, scale: 0.94 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.92 }}
                transition={{ duration: 0.35, ease: "easeOut" }}
                className="max-w-xl rounded-2xl border border-amber-400/40 bg-gradient-to-r from-amber-500/20 via-rose-500/15 to-transparent p-5 shadow-lg shadow-amber-500/10 backdrop-blur-sm"
              >
                <div className="flex items-center gap-2.5 text-xs font-bold uppercase tracking-widest text-amber-300">
                  <span className="inline-block h-2.5 w-2.5 animate-ping rounded-full bg-amber-400" />
                  <span>Identity Check</span>
                </div>
                <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <motion.span
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl"
                  >
                    Wait a minute...
                  </motion.span>
                  {whoAreYouStage >= 2 && (
                    <motion.span
                      initial={{ opacity: 0, scale: 1.25, y: 6 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      transition={{ type: "spring", stiffness: 320, damping: 18 }}
                      className="bg-gradient-to-r from-amber-300 via-rose-300 to-amber-200 bg-clip-text text-2xl font-black tracking-tight text-transparent sm:text-3xl"
                    >
                      Who are you?
                    </motion.span>
                  )}
                </div>
              </motion.div>
              )
            )}
          </AnimatePresence>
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

            <AnimatePresence mode="wait">
            {step === "email" ? (
              <motion.form
                key="email-step"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                onSubmit={handleSendOtp}
                noValidate
                className="space-y-4"
              >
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
                      className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] py-3 pl-10 pr-4 text-sm text-[#0F1E36] placeholder:text-slate-400 outline-none transition-all duration-200 focus:border-[#16A34A] focus:bg-white focus:ring-2 focus:ring-[#16A34A]/20"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-4 py-3 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:bg-[#15803D] active:scale-[0.985] cursor-pointer disabled:opacity-60"
                >
                  <span>{loading ? "Sending OTP..." : "Get OTP"}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </motion.form>
            ) : (
              <motion.form
                key="otp-step"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                onSubmit={handleVerifyOtp}
                className="space-y-4"
              >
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
              </motion.form>
            )}
            </AnimatePresence>

            {/* Divider */}
            <div className="my-6 flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-200" />
              <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Or continue with
              </span>
              <div className="h-px flex-1 bg-slate-200" />
            </div>

            {/* Social Sign-In */}
            <div className="space-y-2.5">
              {/* Continue with Apple */}
              <a
                href="/api/auth/apple"
                onClick={() => {
                  try {
                    window.sessionStorage.setItem("kaika_play_intro", "1");
                  } catch {
                    // ignore
                  }
                }}
                className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-black px-4 py-2.5 text-sm font-semibold text-white transition-all duration-200 hover:bg-slate-900 active:scale-[0.985]"
              >
                <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43Zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45Z" />
                </svg>
                <span>Continue with Apple</span>
              </a>

              {/* Continue with Google */}
              <a
                href="/api/auth/google"
                onClick={() => {
                  try {
                    window.sessionStorage.setItem("kaika_play_intro", "1");
                  } catch {
                    // ignore
                  }
                }}
                className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-[#0F1E36] transition-all duration-200 hover:bg-[#F6F7F9] active:scale-[0.985]"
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
            </div>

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
    </motion.div>
  );
}
