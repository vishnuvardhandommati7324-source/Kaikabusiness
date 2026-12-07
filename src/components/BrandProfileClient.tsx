"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  Calendar,
  ExternalLink,
  Globe,
  Lock,
  MapPin,
  MessageSquare,
  ShieldCheck,
} from "lucide-react";
import { formatINR } from "@/lib/format";
import { StatusBadge } from "@/components/ui/StatusBadge";

export interface BrandDetailData {
  id: string;
  name: string;
  city: string;
  avatarUrl: string | null;
  isVerified: boolean;
  brandProfile: {
    brandName: string;
    contactName: string;
    industryCategory: string;
    city: string;
    brandBio: string;
    socialOrWebsiteUrl: string;
  } | null;
  campaigns: Array<{
    id: string;
    title: string;
    niche: string;
    description: string;
    deliverableType: string;
    deadline: string;
    maxBudget: number;
    status: string;
  }>;
}

export function BrandProfileClient({
  brand,
  viewerRole,
}: {
  brand: BrandDetailData;
  viewerRole: string;
}) {
  const router = useRouter();
  const [startingChat, setStartingChat] = useState(false);

  const displayBrandName = brand.brandProfile?.brandName || brand.name;
  const industry = brand.brandProfile?.industryCategory || "D2C & Consumer Brand";
  const city = brand.brandProfile?.city || brand.city;
  const bio =
    brand.brandProfile?.brandBio ||
    "Verified brand partner collaborating with Indian creators on Kaika Business.";

  async function handleMessageBrand(campaignId?: string) {
    setStartingChat(true);
    try {
      const res = await fetch("/api/messages/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brandId: brand.id,
          campaignId,
          skipAutoSend: true,
        }),
      });
      const data = await res.json();
      if (res.ok && data.redirectTo) {
        router.push(data.redirectTo);
      }
    } finally {
      setStartingChat(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#0F1E36]">
      <header className="bg-[#0F1E36] text-white border-b border-white/10">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link
            href={viewerRole === "INFLUENCER" ? "/creator/dashboard" : "/discover"}
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-200 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Dashboard</span>
          </Link>

          <Link
            href="/messages"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-white/20"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span>Messages</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        {/* Brand Header Card */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-4">
              {brand.avatarUrl ? (
                <img
                  src={brand.avatarUrl}
                  alt={displayBrandName}
                  className="h-20 w-20 rounded-2xl border border-slate-200 bg-slate-100 object-cover"
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl border border-slate-200 bg-[#0F1E36] text-xl font-bold text-white">
                  {displayBrandName.slice(0, 2).toUpperCase()}
                </div>
              )}

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-bold tracking-tight text-[#0F1E36]">
                    {displayBrandName}
                  </h1>
                  {brand.isVerified && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#16A34A]/30 bg-[#16A34A]/10 px-2.5 py-0.5 text-xs font-semibold text-[#16A34A]">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>Verified Brand</span>
                    </span>
                  )}
                </div>

                <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1 font-medium">
                    <Building2 className="h-3.5 w-3.5 text-[#0F1E36]" />
                    {industry}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#16A34A]" />
                    {city}
                  </span>
                  {brand.brandProfile?.socialOrWebsiteUrl && (
                    <span className="inline-flex items-center gap-1 text-[#0F1E36] font-medium">
                      <Globe className="h-3.5 w-3.5 text-slate-400" />
                      {brand.brandProfile.socialOrWebsiteUrl}
                      <ExternalLink className="h-3 w-3 text-slate-400" />
                    </span>
                  )}
                </div>

                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600">
                  {bio}
                </p>
              </div>
            </div>

            <div className="flex flex-col items-end gap-2 shrink-0">
              <button
                type="button"
                disabled={startingChat}
                onClick={() => void handleMessageBrand()}
                className="inline-flex items-center gap-2 rounded-xl bg-[#16A34A] px-5 py-3 text-xs font-semibold text-white shadow-sm transition hover:bg-[#15803D] cursor-pointer disabled:opacity-60"
              >
                <MessageSquare className="h-4 w-4" />
                <span>{startingChat ? "Opening Chat..." : "Message Brand"}</span>
              </button>
              <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                <Lock className="h-3 w-3 text-[#16A34A]" />
                Direct email &amp; phone hidden by Privacy Guard
              </span>
            </div>
          </div>
        </section>

        {/* Open & Past Campaigns */}
        <section>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold tracking-tight">
                Campaigns on Kaika Business
              </h2>
              <p className="text-xs text-slate-500">
                Open and past collaborations launched by {displayBrandName}.
              </p>
            </div>
            <span className="text-xs font-semibold text-slate-500">
              {brand.campaigns.length} Campaigns
            </span>
          </div>

          {brand.campaigns.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
              No public campaigns listed yet. Click &ldquo;Message Brand&rdquo; above to pitch directly.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {brand.campaigns.map((camp) => (
                <div
                  key={camp.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          {camp.deliverableType.replace("_", " ")} • {camp.niche}
                        </span>
                        <h3 className="mt-0.5 font-bold text-[#0F1E36]">{camp.title}</h3>
                      </div>
                      <StatusBadge status={camp.status} />
                    </div>
                    <p className="mt-2 text-xs text-slate-600">{camp.description}</p>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs">
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-[#16A34A]">
                        Budget: {formatINR(camp.maxBudget)}
                      </span>
                      <span className="inline-flex items-center gap-1 text-slate-500">
                        <Calendar className="h-3.5 w-3.5" />
                        Due {new Date(camp.deadline).toLocaleDateString("en-IN")}
                      </span>
                    </div>
                    {camp.status === "OPEN" && viewerRole === "INFLUENCER" && (
                      <button
                        type="button"
                        disabled={startingChat}
                        onClick={() => void handleMessageBrand(camp.id)}
                        className="rounded-xl bg-[#0F1E36] px-3 py-1.5 font-semibold text-white hover:bg-[#1A2F52] cursor-pointer"
                      >
                        Pitch in Chat
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
