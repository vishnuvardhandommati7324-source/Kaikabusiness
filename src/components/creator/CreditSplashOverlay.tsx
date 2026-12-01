"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, CheckCircle2, ShieldCheck, Sparkles } from "lucide-react";
import { formatINR } from "@/lib/format";

export interface UnseenCreditsPayload {
  totalAmount: number;
  dealIds: string[];
  milestoneIds: string[];
  sources: string[];
}

interface CreditSplashOverlayProps {
  credits: UnseenCreditsPayload;
  onComplete: () => void;
}

export function CreditSplashOverlay({
  credits,
  onComplete,
}: CreditSplashOverlayProps) {
  const [visible, setVisible] = useState(true);
  const [displayAmount, setDisplayAmount] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(5);
  const finishedRef = useRef(false);

  const finishAndMarkSeen = React.useCallback(async () => {
    if (finishedRef.current) return;
    finishedRef.current = true;

    try {
      await fetch("/api/creator/credits/mark-seen", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dealIds: credits.dealIds,
          milestoneIds: credits.milestoneIds,
        }),
      });
    } catch {
      // Proceed even if mark-seen request fails transiently
    }

    setVisible(false);
    setTimeout(onComplete, 350);
  }, [credits.dealIds, credits.milestoneIds, onComplete]);

  // 1.5s count-up animation
  useEffect(() => {
    let rafId = 0;
    const duration = 1500;
    const start = performance.now();

    const tick = (now: number) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplayAmount(Math.round(credits.totalAmount * eased));
      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [credits.totalAmount]);

  // 5-second countdown + auto-complete
  useEffect(() => {
    const countdown = setInterval(() => {
      setSecondsLeft((prev) => (prev > 1 ? prev - 1 : 1));
    }, 1000);

    const timer = setTimeout(() => {
      void finishAndMarkSeen();
    }, 5000);

    return () => {
      clearInterval(countdown);
      clearTimeout(timer);
    };
  }, [finishAndMarkSeen]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1E36] px-4 text-white"
        >
          {/* Celebratory radial glow */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute left-1/2 top-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#16A34A]/20 blur-[120px]" />
          </div>

          <motion.div
            initial={{ scale: 0.92, y: 20, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.96, opacity: 0 }}
            transition={{ type: "spring", stiffness: 220, damping: 22 }}
            className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-white/15 bg-white/10 p-8 text-center backdrop-blur-xl shadow-2xl"
          >
            {/* Pulsing Shield / Checkmark */}
            <div className="relative mx-auto flex h-20 w-20 items-center justify-center">
              <motion.span
                animate={{ scale: [1, 1.35, 1], opacity: [0.55, 0, 0.55] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
                className="absolute inset-0 rounded-full bg-[#16A34A]/40"
              />
              <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-[#16A34A] text-white shadow-lg">
                <ShieldCheck className="h-8 w-8" />
              </div>
            </div>

            <div className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-[#16A34A]/20 px-3 py-1 text-[11px] font-semibold text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Escrow Settlement Complete</span>
            </div>

            <h1 className="mt-3 text-2xl font-bold tracking-tight text-white">
              Payment Released from Escrow!
            </h1>

            <div className="mt-4 text-4xl font-extrabold tracking-tight text-emerald-300 sm:text-5xl">
              +{formatINR(displayAmount)}
            </div>

            <p className="mt-2 text-xs font-medium text-slate-200">
              Credited to your Available to Withdraw balance
            </p>

            {credits.sources.length > 0 && (
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {credits.sources.map((src) => (
                  <span
                    key={src}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold text-white"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" />
                    <span>{src}</span>
                  </span>
                ))}
              </div>
            )}

            {/* 5-second progress bar & skip */}
            <div className="mt-7 space-y-3">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                <motion.div
                  initial={{ width: "0%" }}
                  animate={{ width: "100%" }}
                  transition={{ duration: 5, ease: "linear" }}
                  className="h-full rounded-full bg-[#16A34A]"
                />
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-300">
                <span>Opening your Creator Dashboard in {secondsLeft}s...</span>
                <button
                  type="button"
                  onClick={() => void finishAndMarkSeen()}
                  className="inline-flex items-center gap-1 font-semibold text-emerald-300 hover:text-white cursor-pointer"
                >
                  <span>Continue now</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
