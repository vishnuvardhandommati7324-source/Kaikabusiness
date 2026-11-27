"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Briefcase,
  LogOut,
  Settings,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import type { AppMode, WalletSummary } from "@/types/kaika";
import { WalletPill } from "@/components/ui/WalletPill";
import { ModalDrawer } from "@/components/ui/ModalDrawer";

interface TopNavbarProps {
  mode: AppMode;
  onModeChange: (mode: AppMode) => void;
  lockMode?: boolean;
  activeNav?: "discover" | "campaigns" | "messages" | "wallet";
  onNavChange?: (nav: "discover" | "campaigns" | "messages" | "wallet") => void;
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
  lockMode = false,
  activeNav = "discover",
  onNavChange,
  activeActorName,
  activeActorSubtitle,
  wallet,
  onOpenWallet,
}: TopNavbarProps) {
  const router = useRouter();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setSettingsOpen(false);
      router.push("/login");
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <>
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

          {!lockMode ? (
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
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${active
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
          ) : mode === "BRAND" ? (
            <nav aria-label="Brand navigation" className="flex items-center gap-1 rounded-xl bg-white/10 p-1">
              {(
                [
                  { id: "discover", label: "Discover" },
                  { id: "campaigns", label: "Active Campaigns" },
                  { id: "messages", label: "Messages" },
                  { id: "wallet", label: "Wallet" },
                ] as const
              ).map((item) => {
                const isActive = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.id === "wallet") {
                        onOpenWallet();
                      } else {
                        onNavChange?.(item.id);
                      }
                    }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      isActive
                        ? "bg-white text-[#0F1E36] shadow-xs"
                        : "text-slate-200 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>
          ) : (
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white">
              {mode === "CREATOR" && <Sparkles className="h-3.5 w-3.5 text-[#16A34A]" />}
              {mode === "ADMIN" && <ShieldCheck className="h-3.5 w-3.5 text-[#16A34A]" />}
              <span>{mode === "CREATOR" ? "Creator Mode" : "Admin Mode"}</span>
            </div>
          )}

          <div className="flex items-center gap-3">
            <WalletPill
              availableBalance={wallet.availableBalance}
              heldBalance={wallet.heldBalance}
              onClick={onOpenWallet}
            />
            {lockMode && mode === "BRAND" && (
              <div className="hidden items-center gap-1.5 rounded-full border border-[#16A34A]/40 bg-[#16A34A]/15 px-3 py-1 text-xs font-semibold text-emerald-300 lg:inline-flex">
                <Briefcase className="h-3.5 w-3.5" />
                <span>Brand Mode</span>
              </div>
            )}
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
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20 cursor-pointer"
              aria-label="Settings"
            >
              <Settings className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Settings</span>
            </button>
          </div>
        </div>
      </header>

      <ModalDrawer
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title="Account & Settings"
        subtitle={`${activeActorName} • ${activeActorSubtitle}`}
        variant="modal"
      >
        <div className="space-y-5 text-xs">
          <div className="rounded-xl border border-slate-200 bg-[#F6F7F9] p-4 space-y-2">
            <div className="font-semibold text-[#0F1E36]">Active Workspace</div>
            <div className="flex items-center justify-between text-slate-600">
              <span>Profile</span>
              <span className="font-semibold text-[#0F1E36]">{activeActorName}</span>
            </div>
            <div className="flex items-center justify-between text-slate-600">
              <span>Role</span>
              <span className="font-semibold text-[#0F1E36]">{activeActorSubtitle}</span>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-200 p-4">
            <div>
              <div className="font-semibold text-[#0F1E36]">Switch Account Role</div>
              <div className="text-[11px] text-slate-500">
                Change between Influencer and Business Owner onboarding
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setSettingsOpen(false);
                router.push("/onboarding");
              }}
              className="rounded-xl border border-slate-300 px-3 py-1.5 font-semibold text-[#0F1E36] hover:bg-[#F6F7F9] cursor-pointer"
            >
              Onboarding
            </button>
          </div>

          <div className="border-t border-slate-200 pt-4 flex items-center justify-between">
            <span className="text-slate-500">
              End your current session and return to the login screen.
            </span>
            <button
              type="button"
              disabled={loggingOut}
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#DC2626] px-4 py-2 font-semibold text-white transition hover:bg-red-700 cursor-pointer disabled:opacity-60"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>{loggingOut ? "Logging out..." : "Log Out"}</span>
            </button>
          </div>
        </div>
      </ModalDrawer>
    </>
  );
}
