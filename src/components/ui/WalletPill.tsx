"use client";

import React from "react";
import { Lock, Wallet } from "lucide-react";
import { formatINR } from "@/lib/format";

interface WalletPillProps {
  availableBalance: number;
  heldBalance: number;
  onClick?: () => void;
}

export function WalletPill({
  availableBalance,
  heldBalance,
  onClick,
}: WalletPillProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-sm transition hover:bg-white/15 cursor-pointer"
      title="View Escrow & Wallet Ledger"
    >
      <span className="inline-flex items-center gap-1.5 text-[#16A34A] bg-[#16A34A]/15 border border-[#16A34A]/30 rounded-full px-2 py-0.5 font-semibold">
        <Wallet className="h-3.5 w-3.5" />
        <span>Avail {formatINR(availableBalance)}</span>
      </span>
      <span className="h-3.5 w-px bg-white/20" />
      <span className="inline-flex items-center gap-1.5 text-amber-300 font-semibold">
        <Lock className="h-3.5 w-3.5 text-[#D97706]" />
        <span>Held {formatINR(heldBalance)}</span>
      </span>
    </button>
  );
}

