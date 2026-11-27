"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

interface OnboardingClientProps {
  userName: string;
  userEmail: string;
  currentRole: string;
}

export function OnboardingClient({
  userName,
  userEmail,
  currentRole,
}: OnboardingClientProps) {
  const router = useRouter();
  const [selectedRole, setSelectedRole] = useState<"INFLUENCER" | "BRAND" | null>(
    currentRole === "INFLUENCER" || currentRole === "BRAND" ? currentRole : null
  );
  const [submittingRole, setSubmittingRole] = useState<"INFLUENCER" | "BRAND" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSelectRole(role: "INFLUENCER" | "BRAND") {
    setSelectedRole(role);
    setSubmittingRole(role);
    setError(null);
    try {
      const res = await fetch("/api/onboarding/role", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save your selection.");
        setSubmittingRole(null);
        return;
      }
      router.push(data.redirectTo);
    } catch {
      setError("Network error. Please try again.");
      setSubmittingRole(null);
    }
  }

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#0F1E36] flex flex-col">
      {/* Top Navy Header */}
      <header className="bg-[#0F1E36] text-white border-b border-white/10">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#16A34A] font-bold text-white">
              K
            </div>
            <span className="text-base font-bold tracking-tight">Kaika Business</span>
          </div>
          <div className="text-xs text-slate-300">
            Signed in as <span className="font-semibold text-white">{userEmail}</span>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-6 py-12">
        <div className="mx-auto max-w-2xl text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#16A34A]/30 bg-[#16A34A]/10 px-3 py-1 text-xs font-semibold text-[#16A34A]">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Welcome, {userName}</span>
          </div>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#0F1E36] sm:text-4xl">
            Choose your path to get started
          </h1>
          <p className="mt-2.5 text-sm text-slate-600 sm:text-base">
            Tell us who you are so we can customize your Kaika Business experience.
          </p>
        </div>

        {error && (
          <div className="mx-auto mt-6 w-full max-w-2xl rounded-xl border border-[#DC2626]/30 bg-[#DC2626]/10 px-4 py-3 text-center text-xs font-semibold text-[#DC2626]">
            {error}
          </div>
        )}

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {/* Card A: Influencer */}
          <button
            type="button"
            disabled={Boolean(submittingRole)}
            onClick={() => handleSelectRole("INFLUENCER")}
            className={`group flex flex-col justify-between rounded-3xl border-2 bg-white p-8 text-left shadow-sm transition hover:border-[#16A34A] hover:shadow-lg cursor-pointer disabled:opacity-70 ${
              selectedRole === "INFLUENCER"
                ? "border-[#16A34A] ring-4 ring-[#16A34A]/10"
                : "border-slate-200"
            }`}
          >
            <div>
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#16A34A]/10 text-[#16A34A]">
                  <Sparkles className="h-6 w-6" />
                </div>
                <span className="rounded-full bg-[#F6F7F9] px-3 py-1 text-[11px] font-semibold text-slate-600">
                  Creator Studio
                </span>
              </div>

              <h2 className="mt-6 text-2xl font-bold text-[#0F1E36]">
                I&apos;m an Influencer
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Monetize your audience, pitch to brands, and manage collaborations.
              </p>

              <ul className="mt-5 space-y-2 text-xs text-slate-600">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                  <span>Escrow-guaranteed payouts via UPI or bank transfer</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                  <span>72-hour auto-release protection on live deliverables</span>
                </li>
              </ul>
            </div>

            <div className="mt-8 inline-flex items-center gap-2 rounded-xl bg-[#16A34A] px-5 py-3 text-sm font-semibold text-white transition group-hover:bg-[#15803D] w-fit">
              <span>
                {submittingRole === "INFLUENCER"
                  ? "Entering Creator Studio..."
                  : "Enter Creator Studio →"}
              </span>
              {submittingRole === "INFLUENCER" && <ArrowRight className="h-4 w-4 animate-pulse" />}
            </div>
          </button>

          {/* Card B: Business Owner */}
          <button
            type="button"
            disabled={Boolean(submittingRole)}
            onClick={() => handleSelectRole("BRAND")}
            className={`group flex flex-col justify-between rounded-3xl border-2 bg-white p-8 text-left shadow-sm transition hover:border-[#0F1E36] hover:shadow-lg cursor-pointer disabled:opacity-70 ${
              selectedRole === "BRAND"
                ? "border-[#0F1E36] ring-4 ring-[#0F1E36]/10"
                : "border-slate-200"
            }`}
          >
            <div>
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0F1E36]/10 text-[#0F1E36]">
                  <Briefcase className="h-6 w-6" />
                </div>
                <span className="rounded-full bg-[#F6F7F9] px-3 py-1 text-[11px] font-semibold text-slate-600">
                  Brand Portal
                </span>
              </div>

              <h2 className="mt-6 text-2xl font-bold text-[#0F1E36]">
                I&apos;m a Business Owner
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Find vetted creators, launch product campaigns, and track ROI.
              </p>

              <ul className="mt-5 space-y-2 text-xs text-slate-600">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                  <span>Discover verified creators with transparent ₹ rates</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                  <span>Release escrow only after reviewing live deliverables</span>
                </li>
              </ul>
            </div>

            <div className="mt-8 inline-flex items-center gap-2 rounded-xl bg-[#0F1E36] px-5 py-3 text-sm font-semibold text-white transition group-hover:bg-[#1A2F52] w-fit">
              <span>
                {submittingRole === "BRAND"
                  ? "Launching Brand Portal..."
                  : "Launch Brand Portal →"}
              </span>
              {submittingRole === "BRAND" && <ArrowRight className="h-4 w-4 animate-pulse" />}
            </div>
          </button>
        </div>
      </main>
    </div>
  );
}
