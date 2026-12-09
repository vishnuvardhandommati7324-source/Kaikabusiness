"use client";

import React, { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";

interface KaikaIntroOverlayProps {
  visible: boolean;
  onComplete: () => void;
}

const BRAND_LETTERS = "KAIKA BUSINESS".split("");

export function KaikaIntroOverlay({
  visible,
  onComplete,
}: KaikaIntroOverlayProps) {
  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    if (!visible) return;
    let dismissed = false;
    const finish = () => {
      if (dismissed) return;
      dismissed = true;
      onCompleteRef.current();
    };

    const timer = setTimeout(finish, 5000);

    // Brief 400ms grace period so the login click/cursor doesn't immediately dismiss at 0ms
    const armListenersTimer = setTimeout(() => {
      window.addEventListener("mousemove", finish, { once: true });
      window.addEventListener("mousedown", finish, { once: true });
      window.addEventListener("keydown", finish, { once: true });
      window.addEventListener("touchstart", finish, { once: true });
    }, 400);

    return () => {
      dismissed = true;
      clearTimeout(timer);
      clearTimeout(armListenersTimer);
      window.removeEventListener("mousemove", finish);
      window.removeEventListener("mousedown", finish);
      window.removeEventListener("keydown", finish);
      window.removeEventListener("touchstart", finish);
    };
  }, [visible]);

  const portalLabel = "CRE8VSTUDIO";

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="kaika-intro-overlay"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45, ease: "easeInOut" }}
          onClick={onComplete}
          className="fixed inset-0 z-[70] flex cursor-pointer flex-col items-center justify-center overflow-hidden bg-black px-6 text-center select-none"
        >
          {/* Subtle luxury ambient radial glow on pure black */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(22,163,74,0.18)_0%,rgba(255,255,255,0.04)_32%,rgba(0,0,0,0.96)_68%,#000000_100%)]"
          />

          <div className="relative z-10 flex flex-col items-center">
            {/* Ultra-Crisp Luxury KAIKA BUSINESS Title */}
            <h1
              aria-label="KAIKA BUSINESS"
              className="flex flex-wrap items-center justify-center gap-x-[0.06em] text-3xl font-black tracking-[0.24em] drop-shadow-[0_0_24px_rgba(255,255,255,0.18)] sm:text-5xl sm:tracking-[0.3em] md:text-6xl"
            >
              {BRAND_LETTERS.map((char, idx) =>
                char === " " ? (
                  <span key={`space-${idx}`} className="w-3 sm:w-5" />
                ) : (
                  <motion.span
                    key={`${char}-${idx}`}
                    initial={{ opacity: 0, y: 12, filter: "blur(8px)" }}
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    transition={{
                      duration: 0.65,
                      delay: 0.06 + idx * 0.04,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="bg-gradient-to-b from-white via-zinc-100 to-zinc-300 bg-clip-text text-transparent"
                  >
                    {char}
                  </motion.span>
                )
              )}
            </h1>

            {/* Expanding Emerald & Gold-Platinum Divider */}
            <motion.div
              initial={{ scaleX: 0, opacity: 0 }}
              animate={{ scaleX: 1, opacity: 1 }}
              transition={{ duration: 0.75, delay: 0.52, ease: [0.22, 1, 0.36, 1] }}
              className="mt-6 h-[2px] w-48 origin-center rounded-full bg-gradient-to-r from-transparent via-[#16A34A] to-transparent shadow-[0_0_14px_rgba(22,163,74,0.7)] sm:w-72"
            />

            {/* Crisp Luxury Subtitle: powered by CRE8VSTUDIO */}
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.8, ease: "easeOut" }}
              className="mt-5 flex flex-col items-center gap-1.5"
            >
              <span className="text-[11px] font-medium lowercase tracking-[0.42em] text-zinc-400">
                powered by
              </span>
              <span className="bg-gradient-to-r from-emerald-300 via-white to-emerald-300 bg-clip-text text-sm font-extrabold uppercase tracking-[0.42em] text-transparent drop-shadow-[0_0_16px_rgba(22,163,74,0.35)] sm:text-base">
                {portalLabel}
              </span>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
