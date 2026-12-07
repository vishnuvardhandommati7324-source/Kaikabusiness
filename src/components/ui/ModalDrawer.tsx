"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";

interface ModalDrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  variant?: "modal" | "drawer";
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export function ModalDrawer({
  open,
  onClose,
  title,
  subtitle,
  variant = "drawer",
  children,
  footer,
}: ModalDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const isDrawer = variant === "drawer";

  return (
    <div
      className="fixed inset-0 z-50 flex items-stretch justify-end bg-[#0F1E36]/60 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={
          isDrawer
            ? "kaika-theme-surface relative flex h-full w-full max-w-xl flex-col bg-white shadow-2xl border-l border-slate-200"
            : "kaika-theme-surface relative m-auto flex max-h-[90vh] w-full max-w-xl flex-col rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden"
        }
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 bg-[#0F1E36] px-6 py-4 text-white">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
            {subtitle ? (
              <p className="mt-0.5 text-xs text-slate-300">{subtitle}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white cursor-pointer"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>

        {footer ? (
          <div className="border-t border-slate-200 bg-[#F6F7F9] px-6 py-3.5 flex items-center justify-end gap-3">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}

