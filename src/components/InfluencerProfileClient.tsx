"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  AtSign,
  CheckCircle2,
  ExternalLink,
  Lock,
  MessageSquare,
  Minus,
  PlayCircle,
  Plus,
  Send,
  ShieldAlert,
  ShieldCheck,
  Star,
  Video,
} from "lucide-react";
import { formatCompactCount, formatINR } from "@/lib/format";
import { ModalDrawer } from "@/components/ui/ModalDrawer";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { playMessageSentSound } from "@/lib/soundEffects";

export interface InfluencerDetailData {
  id: string;
  name: string;
  city: string;
  avatarUrl: string | null;
  isVerified: boolean;
  profile: {
    niche: string;
    languages: string[];
    followersCount: number;
    avgReach: number;
    rating: number;
    completedDealsCount: number;
    storyRate: number;
    reelRate: number;
    ambassadorMonthlyRate: number;
    referenceVideos: Array<{ title: string; thumbnail: string; url: string }>;
    instagramHandle: string | null;
    youtubeHandle: string | null;
  };
}

export interface ProfileCampaignOption {
  id: string;
  title: string;
  deliverableType: string;
}

export interface ProfileDirectThread {
  id: string;
  brandId: string;
  influencerId: string;
  status: "PENDING" | "ACCEPTED" | "DECLINED";
  introMessage: string;
  messages: Array<{
    id: string;
    senderId: string;
    content: string;
    isBlocked: boolean;
    blockReason: string | null;
    createdAt: string;
    sender: { id: string; name: string; role: string };
  }>;
}

interface CreatedDealChat {
  id: string;
  deliverableSummary: string;
  totalEscrowAmount: number;
  status: string;
  messages: Array<{
    id: string;
    senderId: string;
    content: string;
    isBlocked: boolean;
    blockReason: string | null;
    createdAt: string;
    sender: { id: string; name: string; role: string };
  }>;
}

const PLATFORM_CHARGE_RATE = 0.1;

export function InfluencerProfileClient({
  influencer,
  campaigns,
  brandId,
  brandName,
  initialThread,
}: {
  influencer: InfluencerDetailData;
  campaigns: ProfileCampaignOption[];
  brandId: string;
  brandName: string;
  initialThread: ProfileDirectThread | null;
}) {
  const { profile } = influencer;

  const [storyQty, setStoryQty] = useState(1);
  const [reelQty, setReelQty] = useState(1);
  const [ambassadorQty, setAmbassadorQty] = useState(0);
  const [selectedCampaignId, setSelectedCampaignId] = useState(
    campaigns[0]?.id ?? ""
  );
  const [productName, setProductName] = useState("");

  const [previewVideo, setPreviewVideo] = useState<{
    index: number;
    title: string;
    thumbnail: string;
    url: string;
  } | null>(null);

  // Deal Chat state after "Connect & Send Offer"
  const [activeDeal, setActiveDeal] = useState<CreatedDealChat | null>(null);
  const [dealChatInput, setDealChatInput] = useState("");
  const [offerError, setOfferError] = useState<string | null>(null);

  // Direct Message Only state
  const [messageDrawerOpen, setMessageDrawerOpen] = useState(false);
  const [thread, setThread] = useState<ProfileDirectThread | null>(initialThread);
  const [directInput, setDirectInput] = useState("");
  const [directError, setDirectError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const subtotal = useMemo(() => {
    return (
      storyQty * profile.storyRate +
      reelQty * profile.reelRate +
      ambassadorQty * profile.ambassadorMonthlyRate
    );
  }, [storyQty, reelQty, ambassadorQty, profile]);

  const protectionFee = subtotal > 0 ? Math.round(subtotal * PLATFORM_CHARGE_RATE) : 0;
  const totalBill = subtotal + protectionFee;

  const deliverableSummary = useMemo(() => {
    const parts: string[] = [];
    if (storyQty > 0) parts.push(`${storyQty}x Story Promotion (24h)`);
    if (reelQty > 0) parts.push(`${reelQty}x Reels Promotion`);
    if (ambassadorQty > 0) parts.push(`${ambassadorQty}x Brand Ambassador (Monthly)`);
    return parts.join(" + ");
  }, [storyQty, reelQty, ambassadorQty]);

  async function handleConnectAndSendOffer() {
    if (subtotal <= 0) {
      setOfferError("Select at least one deliverable to send an offer.");
      return;
    }
    if (!selectedCampaignId && !productName.trim()) {
      setOfferError("Please enter the Product Name you want to promote.");
      return;
    }
    setBusy(true);
    setOfferError(null);
    try {
      const res = await fetch("/api/deals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaignId: selectedCampaignId || undefined,
          productName: productName.trim() || undefined,
          brandId,
          influencerId: influencer.id,
          deliverableSummary,
          baseAmount: subtotal,
          protectionFee,
          status: "NEGOTIATION",
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setOfferError(json.error || "Failed to send offer.");
        return;
      }
      setActiveDeal(json.deal);
    } finally {
      setBusy(false);
    }
  }

  async function handleSendDealChat(e: React.FormEvent) {
    e.preventDefault();
    if (!activeDeal || !dealChatInput.trim()) return;
    setBusy(true);
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dealId: activeDeal.id,
          senderId: brandId,
          content: dealChatInput,
        }),
      });
      const json = await res.json();
      if (res.ok && json.message) {
        playMessageSentSound();
        setActiveDeal((prev) =>
          prev
            ? { ...prev, messages: [...(prev.messages ?? []), json.message] }
            : prev
        );
        setDealChatInput("");
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleSendDirectMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!directInput.trim()) return;
    setBusy(true);
    setDirectError(null);
    try {
      const res = await fetch("/api/direct-messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brandId,
          influencerId: influencer.id,
          senderId: brandId,
          content: directInput,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setDirectError(json.error || "Could not send message.");
        return;
      }
      playMessageSentSound();
      setThread({
        ...json.thread,
        messages: [...(thread?.messages ?? []), json.message],
      });
      setDirectInput("");
    } finally {
      setBusy(false);
    }
  }

  const deliverables = [
    {
      id: "story",
      title: "Story Promotion (24h)",
      subtitle: "Swipe-up link sticker & brand mention",
      rate: profile.storyRate,
      qty: storyQty,
      setQty: setStoryQty,
    },
    {
      id: "reel",
      title: "Reels Promotion (1 video)",
      subtitle: "Dedicated 30–60s vertical video + paid partnership tag",
      rate: profile.reelRate,
      qty: reelQty,
      setQty: setReelQty,
    },
    {
      id: "ambassador",
      title: "Brand Ambassador (Monthly / 4 Posts)",
      subtitle: "Recurring monthly partnership with milestone escrow",
      rate: profile.ambassadorMonthlyRate,
      qty: ambassadorQty,
      setQty: setAmbassadorQty,
    },
  ];

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#0F1E36]">
      {/* Top Navy Header */}
      <header className="bg-[#0F1E36] text-white border-b border-white/10">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link
            href="/discover"
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-200 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Discover</span>
          </Link>
          <div className="flex items-center gap-2 text-xs">
            <span className="rounded-full border border-[#16A34A]/40 bg-[#16A34A]/15 px-3 py-1 font-semibold text-emerald-300">
              Brand Mode • {brandName}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-12">
          {/* LEFT COLUMN: Creator Header & Reference Videos */}
          <div className="lg:col-span-7 space-y-6">
            {/* Creator Header & Proof */}
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-4">
                  {influencer.avatarUrl ? (
                    <img
                      src={influencer.avatarUrl}
                      alt={influencer.name}
                      className="h-20 w-20 rounded-2xl border border-slate-200 bg-slate-100 object-cover"
                    />
                  ) : (
                    <div className="flex h-20 w-20 items-center justify-center rounded-2xl border border-slate-200 bg-[#0F1E36] text-xl font-bold text-white">
                      {influencer.name
                        .split(" ")
                        .map((p) => p[0])
                        .join("")
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                  )}

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="text-2xl font-bold tracking-tight text-[#0F1E36]">
                        {influencer.name}
                      </h1>
                      {influencer.isVerified && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#16A34A]/30 bg-[#16A34A]/10 px-2.5 py-0.5 text-xs font-semibold text-[#16A34A]">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          <span>Kaika Business Verified Profile</span>
                        </span>
                      )}
                    </div>

                    <p className="mt-1 text-sm font-medium text-slate-600">
                      {profile.niche} • {influencer.city}
                    </p>

                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-[#D97706]">
                        <Star className="h-3.5 w-3.5 fill-current" />
                        <span>
                          {profile.rating.toFixed(1)} ({profile.completedDealsCount} deals
                          completed)
                        </span>
                      </span>
                      {profile.languages.map((lang) => (
                        <span
                          key={lang}
                          className="rounded-md bg-[#F6F7F9] px-2 py-0.5 text-[11px] font-medium text-slate-600"
                        >
                          {lang}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3 rounded-2xl bg-[#F6F7F9] p-4 sm:grid-cols-4">
                <div>
                  <div className="text-[11px] text-slate-500">Followers</div>
                  <div className="text-lg font-bold text-[#0F1E36]">
                    {formatCompactCount(profile.followersCount)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">Avg. Reach</div>
                  <div className="text-lg font-bold text-[#0F1E36]">
                    {formatCompactCount(profile.avgReach)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">Instagram</div>
                  <div className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-[#0F1E36]">
                    <AtSign className="h-3.5 w-3.5 text-[#16A34A]" />
                    <span>{profile.instagramHandle ?? "Verified"}</span>
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">YouTube</div>
                  <div className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-[#0F1E36]">
                    <Video className="h-3.5 w-3.5 text-[#DC2626]" />
                    <span className="truncate">{profile.youtubeHandle ?? "—"}</span>
                  </div>
                </div>
              </div>
            </section>

            {/* Reference Videos Section */}
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold tracking-tight">Reference Videos</h2>
                  <p className="text-xs text-slate-500">
                    Click any showcase clip to preview creator production quality.
                  </p>
                </div>
                <span className="text-xs font-semibold text-slate-500">
                  {profile.referenceVideos.length} Clips
                </span>
              </div>

              {profile.referenceVideos.length === 0 ? (
                <div className="rounded-2xl bg-[#F6F7F9] p-6 text-center text-xs text-slate-500">
                  No reference videos uploaded yet.
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {profile.referenceVideos.map((vid, idx) => (
                    <button
                      key={`${vid.title}-${idx}`}
                      type="button"
                      onClick={() =>
                        setPreviewVideo({
                          index: idx + 1,
                          title: vid.title,
                          thumbnail: vid.thumbnail,
                          url: vid.url,
                        })
                      }
                      className="group overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-xs transition hover:shadow-md cursor-pointer"
                    >
                      <div className="relative h-36 w-full bg-[#0F1E36]">
                        <img
                          src={vid.thumbnail}
                          alt={vid.title}
                          className="h-full w-full object-cover transition group-hover:scale-105"
                        />
                        <div className="absolute inset-0 flex items-center justify-center bg-[#0F1E36]/35 transition group-hover:bg-[#0F1E36]/55">
                          <PlayCircle className="h-10 w-10 text-white" />
                        </div>
                        <span className="absolute left-2.5 top-2.5 rounded-full bg-[#0F1E36]/85 px-2.5 py-0.5 text-[10px] font-bold text-white">
                          #{idx + 1}
                        </span>
                      </div>
                      <div className="p-3">
                        <div className="text-xs font-bold text-[#0F1E36] line-clamp-2">
                          {idx + 1}. {vid.title}
                        </div>
                        <div className="mt-1 text-[11px] font-semibold text-[#16A34A]">
                          Play Preview →
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* RIGHT COLUMN: Interactive Rate Card & Live Bill Calculator */}
          <aside className="lg:col-span-5">
            <div className="sticky top-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7 space-y-5">
              <div>
                <h2 className="text-lg font-bold tracking-tight">
                  Transparent Pricing &amp; Bill Calculator
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Select deliverables to calculate your exact escrow-protected total.
                </p>
              </div>

              {/* Deliverable Checkboxes / Counters */}
              <div className="space-y-3">
                {deliverables.map((item) => {
                  const checked = item.qty > 0;
                  return (
                    <div
                      key={item.id}
                      className={`rounded-2xl border p-4 transition ${
                        checked
                          ? "border-[#16A34A] bg-[#16A34A]/5"
                          : "border-slate-200 bg-[#F6F7F9]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <label className="flex items-start gap-2.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => item.setQty(e.target.checked ? 1 : 0)}
                            className="mt-0.5 h-4 w-4 accent-[#16A34A] cursor-pointer"
                          />
                          <div>
                            <div className="text-xs font-bold text-[#0F1E36]">
                              {item.title}
                            </div>
                            <div className="text-[11px] text-slate-500">{item.subtitle}</div>
                          </div>
                        </label>
                        <div className="text-right">
                          <div className="text-xs font-bold text-[#0F1E36]">
                            {formatINR(item.rate)}
                          </div>
                          {checked && (
                            <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-1.5 py-0.5">
                              <button
                                type="button"
                                onClick={() => item.setQty(Math.max(0, item.qty - 1))}
                                className="p-0.5 text-slate-600 hover:text-[#0F1E36] cursor-pointer"
                                aria-label={`Decrease ${item.title}`}
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="min-w-[16px] text-center text-xs font-bold">
                                {item.qty}
                              </span>
                              <button
                                type="button"
                                onClick={() => item.setQty(item.qty + 1)}
                                className="p-0.5 text-slate-600 hover:text-[#0F1E36] cursor-pointer"
                                aria-label={`Increase ${item.title}`}
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Campaign / Product Name selector for offer */}
              <div className="space-y-3">
                {campaigns.length > 0 && (
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Select Existing Campaign (Optional)
                    </label>
                    <select
                      value={selectedCampaignId}
                      onChange={(e) => setSelectedCampaignId(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 py-2 text-xs font-medium text-[#0F1E36] outline-none focus:border-[#16A34A]"
                    >
                      <option value="">+ Enter a custom product name below</option>
                      {campaigns.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title} ({c.deliverableType})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {!selectedCampaignId && (
                  <div>
                    <label
                      htmlFor="product-name-input"
                      className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Product Name to Promote
                    </label>
                    <input
                      id="product-name-input"
                      type="text"
                      value={productName}
                      onChange={(e) => setProductName(e.target.value)}
                      placeholder="e.g., Kaika Gel Pen Pro / Cold Brew Can"
                      className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 py-2 text-xs font-medium text-[#0F1E36] outline-none focus:border-[#16A34A] focus:bg-white"
                    />
                  </div>
                )}
              </div>

              {/* Dynamic Calculation Box */}
              <div className="rounded-2xl border border-[#0F1E36]/15 bg-[#0F1E36] p-5 text-white space-y-2.5">
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span>Selected Deliverables</span>
                  <span className="font-semibold text-white">{formatINR(subtotal)}</span>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span>Kaika Business Charge (10%)</span>
                  <span className="font-semibold text-amber-300">
                    {formatINR(protectionFee)}
                  </span>
                </div>
                <div className="border-t border-white/15 pt-2.5 flex items-center justify-between">
                  <span className="text-sm font-bold">Total Bill</span>
                  <span className="text-xl font-bold text-emerald-300">
                    {formatINR(totalBill)}
                  </span>
                </div>
                <p className="flex items-start gap-1.5 pt-1 text-[11px] text-slate-300">
                  <Lock className="h-3.5 w-3.5 shrink-0 text-[#16A34A] mt-0.5" />
                  <span>
                    Paid safely to Kaika Business, money stays protected until post goes live.
                  </span>
                </p>
              </div>

              {offerError && (
                <div className="rounded-xl border border-[#DC2626]/30 bg-[#DC2626]/10 px-3.5 py-2.5 text-xs font-semibold text-[#DC2626]">
                  {offerError}
                </div>
              )}

              {/* Action CTAs */}
              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={busy || subtotal <= 0}
                  onClick={handleConnectAndSendOffer}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#16A34A] px-4 py-3 text-xs font-semibold text-white shadow-sm transition hover:bg-[#15803D] cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{busy ? "Sending..." : "Connect & Send Offer"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDirectError(null);
                    setMessageDrawerOpen(true);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#0F1E36]/25 bg-white px-4 py-3 text-xs font-semibold text-[#0F1E36] transition hover:bg-[#F6F7F9] cursor-pointer"
                >
                  <MessageSquare className="h-4 w-4" />
                  <span>Message Only</span>
                </button>
              </div>
            </div>
          </aside>
        </div>
      </main>

      {/* REFERENCE VIDEO PREVIEW MODAL */}
      <ModalDrawer
        open={Boolean(previewVideo)}
        onClose={() => setPreviewVideo(null)}
        title={previewVideo ? `${previewVideo.index}. ${previewVideo.title}` : "Video Preview"}
        subtitle={`${influencer.name} • Reference Portfolio`}
        variant="modal"
      >
        {previewVideo && (
          <div className="space-y-4">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-[#0F1E36]">
              <img
                src={previewVideo.thumbnail}
                alt={previewVideo.title}
                className="h-64 w-full object-cover"
              />
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600">
                Showcase #{previewVideo.index} by{" "}
                <span className="font-semibold text-[#0F1E36]">{influencer.name}</span>
              </span>
              <a
                href={previewVideo.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#16A34A] px-4 py-2 font-semibold text-white hover:bg-[#15803D]"
              >
                <span>Open Video Link</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        )}
      </ModalDrawer>

      {/* DEAL CHAT DRAWER (opened after Connect & Send Offer) */}
      <ModalDrawer
        open={Boolean(activeDeal)}
        onClose={() => setActiveDeal(null)}
        title={`Deal Offer Sent to ${influencer.name}`}
        subtitle={
          activeDeal
            ? `${activeDeal.deliverableSummary} • Total ${formatINR(activeDeal.totalEscrowAmount)}`
            : undefined
        }
        variant="drawer"
      >
        {activeDeal && (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-xl bg-[#F6F7F9] p-3.5 text-xs">
              <div>
                <div className="text-slate-500">Offer Status</div>
                <div className="mt-1">
                  <StatusBadge status={activeDeal.status} />
                </div>
              </div>
              <div className="text-right">
                <div className="text-slate-500">Escrow Bill</div>
                <div className="mt-0.5 text-sm font-bold text-[#0F1E36]">
                  {formatINR(activeDeal.totalEscrowAmount)}
                </div>
              </div>
            </div>

            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-[#F6F7F9] p-3.5 max-h-80 overflow-y-auto">
              {(activeDeal.messages ?? []).length === 0 ? (
                <p className="py-4 text-center text-xs text-slate-500">
                  Offer created! Send a brief message below to kick off collaboration.
                </p>
              ) : (
                activeDeal.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`rounded-xl p-3 text-xs ${
                      msg.isBlocked
                        ? "border border-[#DC2626]/30 bg-[#DC2626]/10 text-[#DC2626]"
                        : "border border-slate-200 bg-white text-[#0F1E36]"
                    }`}
                  >
                    <div className="mb-1 font-bold">{msg.sender.name}</div>
                    {msg.isBlocked ? (
                      <div className="flex items-center gap-1.5 font-semibold">
                        <ShieldAlert className="h-3.5 w-3.5" />
                        <span>{msg.blockReason}</span>
                      </div>
                    ) : (
                      <p className="text-slate-700">{msg.content}</p>
                    )}
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleSendDealChat} className="flex gap-2">
              <input
                type="text"
                value={dealChatInput}
                onChange={(e) => setDealChatInput(e.target.value)}
                placeholder="Write a message about the brief..."
                className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-[#16A34A]"
              />
              <button
                type="submit"
                disabled={busy || !dealChatInput.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#16A34A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#15803D] cursor-pointer disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Send</span>
              </button>
            </form>
          </div>
        )}
      </ModalDrawer>

      {/* MESSAGE ONLY DRAWER (Message Request Rules 1 & 2) */}
      <ModalDrawer
        open={messageDrawerOpen}
        onClose={() => setMessageDrawerOpen(false)}
        title={`Message ${influencer.name}`}
        subtitle={
          thread?.status === "ACCEPTED"
            ? "Request accepted • Privacy Guard active"
            : thread?.status === "PENDING"
              ? "Message Request Pending Creator Approval"
              : "Send a Message Request to start chatting"
        }
        variant="drawer"
      >
        <div className="space-y-4 text-xs">
          {directError && (
            <div className="rounded-xl border border-[#DC2626]/30 bg-[#DC2626]/10 p-3 font-semibold text-[#DC2626]">
              {directError}
            </div>
          )}

          {!thread ? (
            <form onSubmit={handleSendDirectMessage} className="space-y-4">
              <div className="rounded-xl border border-[#D97706]/30 bg-[#D97706]/10 p-3.5 text-[#D97706]">
                <span className="font-bold">Message Request Rule:</span> Once{" "}
                <span className="font-semibold">{influencer.name}</span> accepts your request,
                you can message freely.
              </div>
              <textarea
                rows={4}
                required
                value={directInput}
                onChange={(e) => setDirectInput(e.target.value)}
                placeholder={`Hi ${influencer.name}, we'd love to discuss a collaboration...`}
                className="w-full rounded-xl border border-slate-300 bg-white p-3 outline-none focus:border-[#16A34A]"
              />
              <button
                type="submit"
                disabled={busy || !directInput.trim()}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#16A34A] px-4 py-2.5 font-semibold text-white hover:bg-[#15803D] cursor-pointer disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Send Message Request</span>
              </button>
            </form>
          ) : thread.status === "PENDING" ? (
            <div className="space-y-3">
              <div className="rounded-xl border border-[#D97706]/30 bg-[#D97706]/10 p-4 text-[#D97706]">
                <div className="font-bold">Message Request Pending</div>
                <p className="mt-1">
                  Waiting for {influencer.name} to accept before you can send more messages.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-[#F6F7F9] p-3.5">
                <div className="text-[11px] font-semibold text-slate-500">Your Note</div>
                <p className="mt-1 text-slate-700">{thread.introMessage}</p>
              </div>
            </div>
          ) : thread.status === "DECLINED" ? (
            <div className="rounded-xl border border-[#DC2626]/30 bg-[#DC2626]/10 p-4 text-[#DC2626]">
              Message request was declined by {influencer.name}.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2.5 rounded-xl border border-slate-200 bg-[#F6F7F9] p-3.5 max-h-80 overflow-y-auto">
                {thread.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`rounded-xl p-3 ${
                      msg.isBlocked
                        ? "border border-[#DC2626]/30 bg-[#DC2626]/10 text-[#DC2626]"
                        : "border border-slate-200 bg-white text-[#0F1E36]"
                    }`}
                  >
                    <div className="mb-1 font-bold">{msg.sender.name}</div>
                    <p>{msg.isBlocked ? msg.blockReason : msg.content}</p>
                  </div>
                ))}
              </div>
              <form onSubmit={handleSendDirectMessage} className="flex gap-2">
                <input
                  type="text"
                  value={directInput}
                  onChange={(e) => setDirectInput(e.target.value)}
                  placeholder="Type message..."
                  className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 outline-none focus:border-[#0F1E36]"
                />
                <button
                  type="submit"
                  disabled={busy || !directInput.trim()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#16A34A] px-4 py-2 font-semibold text-white hover:bg-[#15803D] cursor-pointer disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Send</span>
                </button>
              </form>
            </div>
          )}
        </div>
      </ModalDrawer>
    </div>
  );
}
