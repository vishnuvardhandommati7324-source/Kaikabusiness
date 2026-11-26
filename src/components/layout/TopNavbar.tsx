"use client";

import React from "react";
import { Briefcase, ShieldCheck, Sparkles, UserCheck } from "lucide-react";
import type { AppMode, WalletSummary } from "@/types/kaika";
import { WalletPill } from "@/components/ui/WalletPill";

interface TopNavbarProps {
  mode: AppMode;
  onModeChange: (mode: AppMode) => void;
  activeActorName: string;
  activeActorSubtitle: string;
  wallet: WalletSummary;
  onOpenWallet: () => void;
}

const MODE_TABS: {
  id: AppMode;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "BRAND", label: "Brand Mode", icon: Briefcase },
  { id: "CREATOR", label: "Creator Mode", icon: Sparkles },
  { id: "ADMIN", label: "Admin Mode", icon: ShieldCheck },
];

export function TopNavbar({
  mode,
  onModeChange,
  activeActorName,
  activeActorSubtitle,
  wallet,
  onOpenWallet,
}: TopNavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0F1E36] text-white shadow-sm">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#16A34A] font-bold text-white shadow-inner">
            K
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-bold tracking-tight">
                Kaika Business
              </span>
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                Escrow Marketplace
              </span>
            </div>
            <p className="text-[11px] text-slate-300">
              Verified Indian Creator-Brand Collaborations
            </p>
          </div>
        </div>

        <nav
          aria-label="Workspace mode switcher"
          className="flex items-center rounded-xl bg-white/10 p-1"
        >
          {MODE_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onModeChange(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? "bg-white text-[#0F1E36] shadow-xs"
                    : "text-slate-200 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          <WalletPill
            availableBalance={wallet.availableBalance}
            heldBalance={wallet.heldBalance}
            onClick={onOpenWallet}
          />
          <div className="hidden items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 md:flex">
            <UserCheck className="h-4 w-4 text-[#16A34A]" />
            <div className="leading-tight">
              <div className="text-xs font-semibold text-white">
                {activeActorName}
              </div>
              <div className="text-[10px] text-slate-300">
                {activeActorSubtitle}
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

