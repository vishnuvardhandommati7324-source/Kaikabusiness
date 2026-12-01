"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Lock,
  MessageSquare,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { formatINR } from "@/lib/format";
import { StatusBadge } from "@/components/ui/StatusBadge";

export interface DmThreadItem {
  id: string;
  brandId: string;
  influencerId: string;
  campaignId: string | null;
  status: "PENDING" | "ACCEPTED" | "DECLINED";
  negotiationStatus: "NEGOTIATING" | "OFFER_SENT" | "ESCROW_HELD" | "COMPLETED";
  introMessage: string;
  lastMessageAt: string;
  lastMessagePreview: string | null;
  unreadCount: number;
  brand: {
    id: string;
    name: string;
    city: string;
    avatarUrl: string | null;
    isVerified: boolean;
    brandProfile: {
      brandName: string;
      contactName: string;
      industryCategory: string;
    } | null;
  };
  influencer: {
    id: string;
    name: string;
    city: string;
    avatarUrl: string | null;
    isVerified: boolean;
    influencerProfile: {
      displayName: string | null;
      niche: string;
      followersCount: number;
      avgReach: number;
      rating: number;
    } | null;
  };
  messages: Array<{
    id: string;
    senderId: string;
    content: string;
    isBlocked: boolean;
    blockReason: string | null;
    createdAt: string;
    sender: { id: string; name: string; role: string };
  }>;
  latestDeal: {
    id: string;
    deliverableSummary: string;
    baseAmount: number;
    protectionFee: number;
    totalEscrowAmount: number;
    status: string;
    submittedPostUrl: string | null;
    campaign: { id: string; title: string; deliverableType: string };
  } | null;
}

interface MessagesWorkspaceProps {
  initialThreads: DmThreadItem[];
  currentUserId: string;
  currentUserRole: string;
  initialThreadId?: string;
}

function getNegotiationPill(status: DmThreadItem["negotiationStatus"]) {
  switch (status) {
    case "ESCROW_HELD":
      return { label: "Escrow Held", cls: "bg-[#D97706]/10 text-[#D97706]" };
    case "OFFER_SENT":
      return { label: "Offer Sent", cls: "bg-[#16A34A]/10 text-[#16A34A]" };
    case "COMPLETED":
      return { label: "Completed", cls: "bg-[#0F1E36]/10 text-[#0F1E36]" };
    default:
      return { label: "Negotiating", cls: "bg-slate-100 text-slate-700" };
  }
}

export function MessagesWorkspaceClient({
  initialThreads,
  currentUserId,
  currentUserRole,
  initialThreadId,
}: MessagesWorkspaceProps) {
  const router = useRouter();
  const [threads, setThreads] = useState<DmThreadItem[]>(initialThreads);
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(
    initialThreadId && initialThreads.some((t) => t.id === initialThreadId)
      ? initialThreadId
      : initialThreads[0]?.id ?? null
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [filterTab, setFilterTab] = useState<"ALL" | "NEGOTIATING" | "ESCROW">("ALL");
  const [chatInput, setChatInput] = useState("");
  const [livePostUrl, setLivePostUrl] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const selectedThread = useMemo(
    () => threads.find((t) => t.id === selectedThreadId) ?? null,
    [threads, selectedThreadId]
  );

  // Mark thread as read whenever opened
  useEffect(() => {
    if (!selectedThreadId) return;
    const current = threads.find((t) => t.id === selectedThreadId);
    if (!current || current.unreadCount <= 0) return;

    let cancelled = false;
    fetch(`/api/messages/${selectedThreadId}/read`, { method: "POST" })
      .then((res) => {
        if (!res.ok || cancelled) return;
        setThreads((prev) =>
          prev.map((t) => (t.id === selectedThreadId ? { ...t, unreadCount: 0 } : t))
        );
        router.refresh();
      })
      .catch(() => {
        // ignore transient read-receipt error
      });

    return () => {
      cancelled = true;
    };
  }, [selectedThreadId, threads, router]);

  async function refreshThreads() {
    const res = await fetch("/api/messages/threads", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setThreads(data.threads ?? []);
    }
  }

  const visibleThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return threads.filter((t) => {
      if (
        filterTab === "NEGOTIATING" &&
        t.negotiationStatus !== "NEGOTIATING" &&
        t.negotiationStatus !== "OFFER_SENT"
      ) {
        return false;
      }
      if (filterTab === "ESCROW" && t.negotiationStatus !== "ESCROW_HELD") {
        return false;
      }
      if (q) {
        const brandName = t.brand.brandProfile?.brandName || t.brand.name;
        const infName = t.influencer.influencerProfile?.displayName || t.influencer.name;
        const dealTitle = t.latestDeal?.campaign.title ?? "";
        const hay = `${brandName} ${infName} ${dealTitle}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [threads, filterTab, searchQuery]);

  function getPeerInfo(thread: DmThreadItem) {
    const isBrandViewer = thread.brandId === currentUserId;
    if (isBrandViewer) {
      return {
        id: thread.influencer.id,
        name: thread.influencer.influencerProfile?.displayName || thread.influencer.name,
        subtitle: thread.influencer.influencerProfile?.niche || "Creator",
        avatarUrl: thread.influencer.avatarUrl,
        isVerified: thread.influencer.isVerified,
        profileHref: `/influencers/${thread.influencer.id}`,
      };
    }
    return {
      id: thread.brand.id,
      name: thread.brand.brandProfile?.brandName || thread.brand.name,
      subtitle: thread.brand.brandProfile?.industryCategory || "Brand Partner",
      avatarUrl: thread.brand.avatarUrl,
      isVerified: thread.brand.isVerified,
      profileHref: `/brands/${thread.brand.id}`,
    };
  }

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedThread || !chatInput.trim()) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/direct-messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brandId: selectedThread.brandId,
          influencerId: selectedThread.influencerId,
          senderId: currentUserId,
          content: chatInput,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Could not send message.");
        return;
      }
      setChatInput("");
      await refreshThreads();
    } finally {
      setBusy(false);
    }
  }

  async function handleRespondRequest(status: "ACCEPTED" | "DECLINED") {
    if (!selectedThread) return;
    setBusy(true);
    try {
      await fetch("/api/direct-messages", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ threadId: selectedThread.id, status }),
      });
      await refreshThreads();
    } finally {
      setBusy(false);
    }
  }

  async function handleDealAction(status: string, submittedPostUrl?: string) {
    if (!selectedThread?.latestDeal) return;
    setBusy(true);
    try {
      const res = await fetch("/api/deals", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dealId: selectedThread.latestDeal.id,
          status,
          submittedPostUrl,
        }),
      });
      if (res.ok) {
        setLivePostUrl("");
        await refreshThreads();
      }
    } finally {
      setBusy(false);
    }
  }

  const peer = selectedThread ? getPeerInfo(selectedThread) : null;
  const dashboardHref =
    currentUserRole === "BRAND" ? "/discover" : "/creator/dashboard";

  return (
    <div className="flex h-screen flex-col bg-[#F6F7F9] text-[#0F1E36]">
      {/* Top Bar */}
      <header className="flex items-center justify-between border-b border-white/10 bg-[#0F1E36] px-5 py-3 text-white">
        <div className="flex items-center gap-4">
          <Link
            href={dashboardHref}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-200 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Dashboard</span>
          </Link>
          <span className="h-4 w-px bg-white/20" />
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-[#16A34A]" />
            <span className="text-sm font-bold tracking-tight">Kaika Messages</span>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#16A34A]/40 bg-[#16A34A]/15 px-3 py-1 text-[11px] font-semibold text-emerald-300">
          <Lock className="h-3 w-3" />
          Privacy Guard Active
        </span>
      </header>

      {/* 3-Column Instagram DM Workspace */}
      <div className="mx-auto grid w-full max-w-7xl flex-1 overflow-hidden lg:grid-cols-12">
        {/* LEFT SIDEBAR: Inbox List */}
        <aside className="flex flex-col border-r border-slate-200 bg-white lg:col-span-4 overflow-hidden">
          <div className="border-b border-slate-100 p-4 space-y-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search profiles or deals..."
                className="w-full rounded-xl border border-slate-200 bg-[#F6F7F9] py-2 pl-9 pr-3 text-xs outline-none focus:border-[#16A34A] focus:bg-white"
              />
            </div>

            <div className="flex items-center gap-1.5 text-[11px] font-semibold">
              {(
                [
                  { id: "ALL", label: "All" },
                  { id: "NEGOTIATING", label: "Negotiating" },
                  { id: "ESCROW", label: "Active Escrow" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterTab(tab.id)}
                  className={`rounded-lg px-3 py-1.5 transition cursor-pointer ${
                    filterTab === tab.id
                      ? "bg-[#0F1E36] text-white"
                      : "bg-[#F6F7F9] text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {visibleThreads.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No conversations yet. Start a chat from Discover or your Creator briefs.
              </div>
            ) : (
              visibleThreads.map((thread) => {
                const info = getPeerInfo(thread);
                const pill = getNegotiationPill(thread.negotiationStatus);
                const active = thread.id === selectedThreadId;

                return (
                  <button
                    key={thread.id}
                    type="button"
                    onClick={() => {
                      setErrorMsg(null);
                      setSelectedThreadId(thread.id);
                    }}
                    className={`flex w-full items-start gap-3 p-4 text-left transition cursor-pointer ${
                      active ? "bg-[#0F1E36]/5" : "hover:bg-[#F6F7F9]"
                    }`}
                  >
                    {info.avatarUrl ? (
                      <img
                        src={info.avatarUrl}
                        alt={info.name}
                        className="h-11 w-11 shrink-0 rounded-full border border-slate-200 object-cover"
                      />
                    ) : (
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0F1E36] text-xs font-bold text-white">
                        {info.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1 truncate">
                          <span className="truncate text-xs font-bold text-[#0F1E36]">
                            {info.name}
                          </span>
                          {info.isVerified && (
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#16A34A]" />
                          )}
                        </div>
                        <span className="text-[10px] text-slate-400 shrink-0">
                          {new Date(thread.lastMessageAt).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                          })}
                        </span>
                      </div>

                      <div className="mt-0.5 flex items-center justify-between gap-2">
                        <span className="truncate text-[11px] text-slate-500">
                          {info.subtitle}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${pill.cls}`}
                        >
                          {pill.label}
                        </span>
                      </div>

                      <div className="mt-1 flex items-center justify-between gap-2">
                        <p className="truncate text-[11px] text-slate-600">
                          {thread.lastMessagePreview || thread.introMessage}
                        </p>
                        {thread.unreadCount > 0 && (
                          <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#16A34A] px-1 text-[10px] font-bold text-white">
                            {thread.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* CENTER COLUMN: Chat Thread */}
        <section className="flex flex-col bg-[#F6F7F9] lg:col-span-5 overflow-hidden border-r border-slate-200">
          {!selectedThread || !peer ? (
            <div className="m-auto text-center text-xs text-slate-500 p-8">
              Select a conversation from the left to start messaging.
            </div>
          ) : (
            <>
              {/* Clickable Chat Header */}
              <div className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-3.5">
                <Link href={peer.profileHref} className="flex items-center gap-3 group">
                  {peer.avatarUrl ? (
                    <img
                      src={peer.avatarUrl}
                      alt={peer.name}
                      className="h-10 w-10 rounded-full border border-slate-200 object-cover"
                    />
                  ) : (
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0F1E36] text-xs font-bold text-white">
                      {peer.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-bold text-[#0F1E36] group-hover:underline">
                        {peer.name}
                      </span>
                      {peer.isVerified && (
                        <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500">{peer.subtitle}</div>
                  </div>
                </Link>

                <Link
                  href={peer.profileHref}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-[#F6F7F9] px-3 py-1.5 text-xs font-semibold text-[#0F1E36] hover:bg-slate-200"
                >
                  <span>View Profile</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {/* Pinned Secure Deal / Negotiation Card */}
              {selectedThread.latestDeal && (
                <div className="border-b border-slate-200 bg-[#0F1E36] px-5 py-3 text-white">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-bold text-emerald-300">
                        {selectedThread.latestDeal.campaign.title}
                      </div>
                      <div className="text-[11px] text-slate-300">
                        {selectedThread.latestDeal.deliverableSummary} •{" "}
                        <span className="font-semibold text-white">
                          {formatINR(selectedThread.latestDeal.baseAmount)}
                        </span>
                      </div>
                    </div>
                    <StatusBadge status={selectedThread.latestDeal.status} />
                  </div>
                </div>
              )}

              {/* Messages Feed */}
              <div className="flex-1 overflow-y-auto p-5 space-y-3">
                {selectedThread.messages.map((msg) => {
                  const isMine = msg.senderId === currentUserId;
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${isMine ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-xs shadow-xs ${
                          msg.isBlocked
                            ? "border border-[#DC2626]/30 bg-[#DC2626]/10 text-[#DC2626]"
                            : isMine
                              ? "bg-[#0F1E36] text-white"
                              : "border border-slate-200 bg-white text-[#0F1E36]"
                        }`}
                      >
                        {msg.isBlocked ? (
                          <div>
                            <div className="flex items-center gap-1.5 font-bold">
                              <ShieldAlert className="h-3.5 w-3.5" />
                              <span>Blocked by Privacy Guard</span>
                            </div>
                            <p className="mt-1 text-[11px]">{msg.blockReason}</p>
                          </div>
                        ) : (
                          <p>{msg.content}</p>
                        )}
                        <div className="mt-1 text-[10px] opacity-65 text-right">
                          {new Date(msg.createdAt).toLocaleTimeString("en-IN", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Message Request Actions OR Chat Input */}
              <div className="border-t border-slate-200 bg-white p-4">
                {errorMsg && (
                  <div className="mb-2.5 rounded-xl border border-[#DC2626]/30 bg-[#DC2626]/10 px-3 py-2 text-xs font-semibold text-[#DC2626]">
                    {errorMsg}
                  </div>
                )}

                {selectedThread.status === "PENDING" &&
                currentUserId === selectedThread.influencerId ? (
                  <div className="flex items-center justify-between gap-3 rounded-xl bg-[#F6F7F9] p-3 text-xs">
                    <span className="font-semibold text-[#0F1E36]">
                      Accept this message request to chat freely?
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleRespondRequest("DECLINED")}
                        className="rounded-xl border border-[#DC2626]/30 bg-white px-3 py-1.5 font-semibold text-[#DC2626] cursor-pointer"
                      >
                        Decline
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleRespondRequest("ACCEPTED")}
                        className="rounded-xl bg-[#16A34A] px-3 py-1.5 font-semibold text-white cursor-pointer"
                      >
                        Accept
                      </button>
                    </div>
                  </div>
                ) : selectedThread.status === "PENDING" ? (
                  <div className="rounded-xl border border-[#D97706]/30 bg-[#D97706]/10 p-3 text-center text-xs font-semibold text-[#D97706]">
                    Message request pending approval from {peer.name}.
                  </div>
                ) : selectedThread.status === "DECLINED" ? (
                  <div className="rounded-xl border border-[#DC2626]/30 bg-[#DC2626]/10 p-3 text-center text-xs font-semibold text-[#DC2626]">
                    This message request was declined.
                  </div>
                ) : (
                  <form onSubmit={handleSendMessage} className="flex gap-2">
                    <input
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="Write a message (off-platform contact info is blocked)..."
                      className="flex-1 rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2.5 text-xs outline-none focus:border-[#16A34A] focus:bg-white"
                    />
                    <button
                      type="submit"
                      disabled={busy || !chatInput.trim()}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#16A34A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#15803D] cursor-pointer disabled:opacity-50"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>Send</span>
                    </button>
                  </form>
                )}
              </div>
            </>
          )}
        </section>

        {/* RIGHT COLUMN: Info & Quick Actions */}
        <aside className="hidden lg:flex flex-col bg-white lg:col-span-3 p-5 space-y-5 overflow-y-auto">
          {selectedThread && peer ? (
            <>
              <Link
                href={peer.profileHref}
                className="rounded-2xl border border-slate-200 bg-[#F6F7F9] p-4 transition hover:border-[#0F1E36]/30 block"
              >
                <div className="flex items-center gap-3">
                  {peer.avatarUrl ? (
                    <img
                      src={peer.avatarUrl}
                      alt={peer.name}
                      className="h-12 w-12 rounded-full border border-slate-200 object-cover"
                    />
                  ) : (
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#0F1E36] text-sm font-bold text-white">
                      {peer.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <div className="font-bold text-sm text-[#0F1E36]">{peer.name}</div>
                    <div className="text-xs text-slate-500">{peer.subtitle}</div>
                  </div>
                </div>
                <div className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#16A34A]">
                  <span>Open Full Profile</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </div>
              </Link>

              {selectedThread.latestDeal && (
                <div className="space-y-4 rounded-2xl border border-slate-200 p-4 text-xs">
                  <div className="font-bold text-[#0F1E36]">Campaign Progress</div>
                  <div className="space-y-2 text-[11px]">
                    {[
                      { key: "NEGOTIATION", label: "1. Offer & Negotiation" },
                      { key: "FUNDED_HELD", label: "2. Escrow Funded & Held" },
                      { key: "LIVE_SUBMITTED", label: "3. Live Post Submitted" },
                      { key: "RELEASED", label: "4. Verified & Released" },
                    ].map((step) => {
                      const active = selectedThread.latestDeal?.status === step.key;
                      return (
                        <div
                          key={step.key}
                          className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 ${
                            active
                              ? "bg-[#16A34A]/10 font-bold text-[#16A34A]"
                              : "text-slate-500"
                          }`}
                        >
                          <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                          <span>{step.label}</span>
                        </div>
                      );
                    })}
                  </div>

                  {currentUserRole === "INFLUENCER" &&
                    selectedThread.latestDeal.status === "FUNDED_HELD" && (
                      <div className="space-y-2 border-t border-slate-100 pt-3">
                        <div className="flex items-center gap-1 font-bold text-[#16A34A]">
                          <Sparkles className="h-3.5 w-3.5" />
                          <span>Submit Live Post Link</span>
                        </div>
                        <input
                          type="url"
                          value={livePostUrl}
                          onChange={(e) => setLivePostUrl(e.target.value)}
                          placeholder="https://instagram.com/reel/..."
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-[#16A34A]"
                        />
                        <button
                          type="button"
                          disabled={busy || !livePostUrl.trim()}
                          onClick={() =>
                            void handleDealAction("LIVE_SUBMITTED", livePostUrl.trim())
                          }
                          className="w-full rounded-xl bg-[#16A34A] py-2 font-semibold text-white hover:bg-[#15803D] cursor-pointer disabled:opacity-50"
                        >
                          Submit Live Link
                        </button>
                      </div>
                    )}

                  {currentUserRole === "BRAND" &&
                    selectedThread.latestDeal.status === "NEGOTIATION" && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleDealAction("FUNDED_HELD")}
                        className="w-full rounded-xl bg-[#16A34A] py-2 font-semibold text-white hover:bg-[#15803D] cursor-pointer disabled:opacity-50"
                      >
                        Fund Escrow ({formatINR(selectedThread.latestDeal.totalEscrowAmount)})
                      </button>
                    )}

                  {currentUserRole === "BRAND" &&
                    selectedThread.latestDeal.status === "LIVE_SUBMITTED" && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleDealAction("RELEASED")}
                        className="w-full rounded-xl bg-[#16A34A] py-2 font-semibold text-white hover:bg-[#15803D] cursor-pointer disabled:opacity-50"
                      >
                        Approve &amp; Release Payout
                      </button>
                    )}
                </div>
              )}
            </>
          ) : (
            <div className="text-xs text-slate-400">
              Thread details will appear here.
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
