"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Clock,
  CreditCard,
  ExternalLink,
  ImagePlus,
  Lock,
  MessageSquare,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { formatINR, formatTimeRemaining } from "@/lib/format";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  playMessageReceivedSound,
  playMessageSentSound,
} from "@/lib/soundEffects";
import { detectOffPlatformContactWithHistory } from "@/lib/privacyGuard";
import {
  PaymentGatewayModal,
  type PaymentGatewayResult,
} from "@/components/PaymentGatewayModal";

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
      storyRate?: number;
      reelRate?: number;
      ambassadorMonthlyRate?: number;
      instagramHandle?: string | null;
      languages?: string[];
    } | null;
  };
  messages: Array<{
    id: string;
    senderId: string;
    content: string;
    attachmentUrl?: string | null;
    attachmentType?: string | null;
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
    deliveryDeadlineAt?: string | null;
    campaign: { id: string; title: string; deliverableType: string };
  } | null;
}

interface MessagesWorkspaceProps {
  initialThreads: DmThreadItem[];
  currentUserId: string;
  currentUserRole: string;
  initialThreadId?: string;
  initialDraftMessage?: string;
  brandWalletBalance?: number;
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
  initialDraftMessage = "",
  brandWalletBalance = 0,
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
  const [chatInput, setChatInput] = useState(initialDraftMessage);
  const [livePostUrl, setLivePostUrl] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showInfluencerProfileModal, setShowInfluencerProfileModal] = useState(false);
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);
  const [pendingMedia, setPendingMedia] = useState<{
    url: string;
    type: "image" | "video";
    name: string;
  } | null>(null);
  const mediaInputRef = useRef<HTMLInputElement | null>(null);

  const [showPayModal, setShowPayModal] = useState(false);

  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const knownMessageIdsRef = useRef<Set<string>>(
    new Set(initialThreads.flatMap((t) => t.messages.map((m) => m.id)))
  );

  const selectedThread = useMemo(
    () => threads.find((t) => t.id === selectedThreadId) ?? null,
    [threads, selectedThreadId]
  );

  const prevThreadIdRef = useRef<string | null>(selectedThreadId);
  const prevMsgCountRef = useRef<number>(selectedThread?.messages.length ?? 0);

  function scrollToBottom(behavior: ScrollBehavior = "smooth") {
    messagesEndRef.current?.scrollIntoView({ behavior, block: "end" });
  }

  function handleMessagesScroll() {
    const el = messagesContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollToBottom(distanceFromBottom > 120);
  }

  useEffect(() => {
    const currentCount = selectedThread?.messages.length ?? 0;
    const threadChanged = prevThreadIdRef.current !== selectedThreadId;
    const countIncreased = currentCount > prevMsgCountRef.current;

    prevThreadIdRef.current = selectedThreadId;
    prevMsgCountRef.current = currentCount;

    if (threadChanged) {
      const raf = requestAnimationFrame(() => {
        scrollToBottom("auto");
        setShowScrollToBottom(false);
      });
      return () => cancelAnimationFrame(raf);
    }

    if (countIncreased) {
      const el = messagesContainerRef.current;
      const distanceFromBottom = el
        ? el.scrollHeight - el.scrollTop - el.clientHeight
        : 0;
      const lastMsg = selectedThread?.messages[currentCount - 1];
      if (lastMsg?.senderId === currentUserId || distanceFromBottom < 220) {
        const raf = requestAnimationFrame(() => {
          scrollToBottom("smooth");
        });
        return () => cancelAnimationFrame(raf);
      }
    }
  }, [selectedThreadId, selectedThread?.messages, currentUserId]);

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
      const nextThreads = (data.threads ?? []) as DmThreadItem[];
      let hasNewIncoming = false;
      for (const t of nextThreads) {
        for (const m of t.messages) {
          if (!knownMessageIdsRef.current.has(m.id)) {
            knownMessageIdsRef.current.add(m.id);
            if (m.senderId !== currentUserId) {
              hasNewIncoming = true;
            }
          }
        }
      }
      if (hasNewIncoming) {
        playMessageReceivedSound();
      }
      setThreads(nextThreads);
    }
  }

  // Poll for incoming messages to play received chime & stay live
  useEffect(() => {
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        void refreshThreads();
      }
    }, 4000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUserId]);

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

  async function sendMessageText(
    text: string,
    media?: { url: string; type: "image" | "video" } | null
  ): Promise<boolean> {
    if (!selectedThread || (!text.trim() && !media)) return false;
    if (text.trim()) {
      const recentMine = selectedThread.messages
        .filter((m) => m.senderId === currentUserId && !m.isBlocked)
        .slice(-5)
        .map((m) => m.content);
      const localBlockReason = detectOffPlatformContactWithHistory(
        text.trim(),
        recentMine
      );
      if (localBlockReason) {
        setErrorMsg(localBlockReason);
        return false;
      }
    }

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
          content: text.trim(),
          attachmentUrl: media?.url ?? null,
          attachmentType: media?.type ?? null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Could not send message.");
        return false;
      }
      if (data.message?.id) {
        knownMessageIdsRef.current.add(data.message.id);
      }
      playMessageSentSound();
      return true;
    } catch {
      setErrorMsg("Network error while sending message.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  function handleMediaFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const isVideo = file.type.startsWith("video/");
    const isImage = file.type.startsWith("image/");
    if (!isImage && !isVideo) {
      setErrorMsg("Please select an image or video file.");
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setErrorMsg("Media file must be under 4 MB.");
      return;
    }

    setErrorMsg(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPendingMedia({
          url: reader.result,
          type: isVideo ? "video" : "image",
          name: file.name,
        });
      }
    };
    reader.readAsDataURL(file);
  }

  function openBrandPayModal() {
    if (!selectedThread) return;
    setShowPayModal(true);
  }

  async function handleGatewayPaymentSuccess(result: PaymentGatewayResult) {
    if (!selectedThread) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      let ok = false;
      let errMessage = "Escrow lock failed after payment. Please contact support.";
      if (
        selectedThread.latestDeal &&
        selectedThread.latestDeal.status === "NEGOTIATION"
      ) {
        const res = await fetch("/api/deals", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            dealId: selectedThread.latestDeal.id,
            status: "FUNDED_HELD",
            baseAmount: result.totalBase,
            deliverableSummary: result.summaryLabel,
            useWallet: Boolean(result.usedWallet),
            skipAutoMessage: true,
          }),
        });
        ok = res.ok;
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          if (data.error) errMessage = data.error;
        }
      } else {
        const res = await fetch("/api/deals", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            campaignId: selectedThread.campaignId || undefined,
            productName: result.summaryLabel,
            brandId: selectedThread.brandId,
            influencerId: selectedThread.influencerId,
            deliverableSummary: result.summaryLabel,
            baseAmount: result.totalBase,
            protectionFee: result.protectionFee,
            status: "FUNDED_HELD",
            useWallet: Boolean(result.usedWallet),
            skipAutoMessage: true,
          }),
        });
        ok = res.ok;
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          if (data.error) errMessage = data.error;
        }
      }

      if (!ok) {
        setErrorMsg(errMessage);
        return;
      }

      await sendMessageText(
        `Paid ${formatINR(result.totalEscrow)} via ${result.paymentMethod} (Ref: ${result.transactionRef}) for ${result.summaryLabel}. Funds are held safely by Kaika Business Admin in Escrow. ⏱️ 72h Delivery Timer started (72h remaining): Please submit your live post link within this time, otherwise the money will be refunded back to the Brand's Wallet.`
      );
      setShowPayModal(false);
      await refreshThreads();
    } finally {
      setBusy(false);
    }
  }

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!chatInput.trim() && !pendingMedia) return;
    const ok = await sendMessageText(chatInput, pendingMedia);
    if (ok) {
      setChatInput("");
      setPendingMedia(null);
      await refreshThreads();
    }
  }

  async function handleBrandInterestedReply() {
    const ok = await sendMessageText(
      "Yes, I'm interested! Let's review your profile and discuss deliverables."
    );
    if (ok) {
      await refreshThreads();
      setShowInfluencerProfileModal(true);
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
        if (status === "LIVE_SUBMITTED") {
          playMessageSentSound();
        }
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
                  className={`rounded-lg px-3 py-1.5 transition cursor-pointer ${filterTab === tab.id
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
                      setShowInfluencerProfileModal(false);
                      setChatInput("");
                      setSelectedThreadId(thread.id);
                    }}
                    className={`flex w-full items-start gap-3 p-4 text-left transition cursor-pointer ${active ? "bg-[#0F1E36]/5" : "hover:bg-[#F6F7F9]"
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

                <div className="flex items-center gap-2">
                  {currentUserRole === "BRAND" &&
                    (!selectedThread.latestDeal ||
                      selectedThread.latestDeal.status === "NEGOTIATION") && (
                      <button
                        type="button"
                        onClick={openBrandPayModal}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#16A34A] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#15803D] cursor-pointer"
                      >
                        <CreditCard className="h-3.5 w-3.5" />
                        <span>Pay</span>
                      </button>
                    )}
                  <Link
                    href={peer.profileHref}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-[#F6F7F9] px-3 py-1.5 text-xs font-semibold text-[#0F1E36] hover:bg-slate-200"
                  >
                    <span>View Profile</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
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
                        {selectedThread.latestDeal.submittedPostUrl && (
                          <>
                            {" "}
                            •{" "}
                            <a
                              href={selectedThread.latestDeal.submittedPostUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-semibold text-emerald-300 underline hover:text-emerald-200"
                            >
                              <span>View Live Post</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </>
                        )}
                      </div>
                    </div>
                    <StatusBadge status={selectedThread.latestDeal.status} />
                  </div>
                </div>
              )}

              {/* Messages Feed */}
              <div className="relative flex-1 overflow-hidden flex flex-col">
                <div
                  ref={messagesContainerRef}
                  onScroll={handleMessagesScroll}
                  className="flex-1 overflow-y-auto p-5 space-y-3"
                >
                  {selectedThread.messages.map((msg) => {
                  const isMine = msg.senderId === currentUserId;
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${isMine ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-xs shadow-xs ${msg.isBlocked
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
                          <div className="space-y-2">
                            {msg.attachmentUrl && msg.attachmentType === "video" && (
                              <video
                                src={msg.attachmentUrl}
                                controls
                                className="max-h-52 w-full rounded-xl border border-white/15 bg-black"
                              />
                            )}
                            {msg.attachmentUrl && msg.attachmentType !== "video" && (
                              <img
                                src={msg.attachmentUrl}
                                alt="Shared requirement media"
                                className="max-h-56 w-auto rounded-xl border border-white/15 object-cover"
                              />
                            )}
                            {msg.content &&
                              (msg.content.startsWith("Live Deliverable Submitted: ") ? (
                                <div className="space-y-1.5">
                                  <div className="flex items-center gap-1.5 font-bold text-emerald-400">
                                    <Sparkles className="h-3.5 w-3.5" />
                                    <span>Live Deliverable Link Submitted</span>
                                  </div>
                                  <a
                                    href={msg.content
                                      .replace("Live Deliverable Submitted: ", "")
                                      .trim()}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 font-semibold text-emerald-300 underline break-all hover:bg-emerald-500/25"
                                  >
                                    <span>
                                      {msg.content
                                        .replace("Live Deliverable Submitted: ", "")
                                        .trim()}
                                    </span>
                                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                                  </a>
                                </div>
                              ) : (
                                <p>{msg.content}</p>
                              ))}
                          </div>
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
                  <div ref={messagesEndRef} />
                </div>

                {showScrollToBottom && (
                  <button
                    type="button"
                    onClick={() => scrollToBottom("smooth")}
                    aria-label="Scroll to latest messages"
                    title="Scroll to latest messages"
                    className="absolute bottom-4 right-5 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-[#0F1E36] shadow-lg transition hover:scale-105 cursor-pointer"
                  >
                    <ChevronDown className="h-4 w-4" />
                  </button>
                )}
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
                  <div className="space-y-2.5">
                    {currentUserRole === "BRAND" &&
                      selectedThread.messages.some(
                        (m) => m.senderId === selectedThread.influencerId
                      ) &&
                      !selectedThread.messages.some(
                        (m) => m.senderId === selectedThread.brandId
                      ) && (
                        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2">
                          <span className="text-[11px] font-semibold text-[#0F1E36]">
                            Quick Reply:
                          </span>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleBrandInterestedReply()}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#16A34A] px-2.5 py-1 text-[11px] font-semibold text-white shadow-xs transition hover:bg-[#15803D] cursor-pointer disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            <span>Yes, I&apos;m interested!</span>
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              setChatInput(
                                "Thanks for pitching! Could you share your availability for this week?"
                              )
                            }
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-[#0F1E36] hover:bg-slate-50 cursor-pointer"
                          >
                            Ask availability
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              setChatInput(
                                "Thank you for reaching out! We'll keep your profile in mind for upcoming campaigns."
                              )
                            }
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                          >
                            Not this time
                          </button>
                        </div>
                      )}
                    <form onSubmit={handleSendMessage} className="space-y-2">
                      {initialDraftMessage && chatInput === initialDraftMessage && (
                        <div className="flex items-center justify-between text-[11px] text-slate-500">
                          <span className="font-semibold text-[#16A34A]">
                            Default Pitch Draft loaded — edit if needed and click Send
                          </span>
                          <button
                            type="button"
                            onClick={() => setChatInput("")}
                            className="font-semibold text-slate-500 hover:text-[#DC2626] cursor-pointer"
                          >
                            Clear
                          </button>
                        </div>
                      )}
                      {pendingMedia && (
                        <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs">
                          <div className="flex items-center gap-2 truncate">
                            {pendingMedia.type === "image" ? (
                              <img
                                src={pendingMedia.url}
                                alt={pendingMedia.name}
                                className="h-9 w-9 rounded-lg object-cover border border-slate-200"
                              />
                            ) : (
                              <span className="rounded-lg bg-[#0F1E36] px-2 py-1 text-[10px] font-bold text-white">
                                VIDEO
                              </span>
                            )}
                            <span className="truncate font-semibold text-[#0F1E36]">
                              {pendingMedia.name}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setPendingMedia(null)}
                            className="rounded-lg p-1 text-slate-500 hover:text-[#DC2626] cursor-pointer"
                            aria-label="Remove attached media"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                      <div className="flex items-end gap-2">
                        <input
                          ref={mediaInputRef}
                          type="file"
                          accept="image/*,video/*"
                          onChange={handleMediaFileChange}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => mediaInputRef.current?.click()}
                          title="Add Media (Image or Video)"
                          className="inline-flex h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 text-xs font-semibold text-[#0F1E36] transition hover:bg-slate-200 cursor-pointer"
                        >
                          <ImagePlus className="h-4 w-4 text-[#16A34A]" />
                          <span className="hidden sm:inline">Add Media</span>
                        </button>
                        <textarea
                          rows={2}
                          value={chatInput}
                          onChange={(e) => setChatInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && !e.shiftKey) {
                              e.preventDefault();
                              void handleSendMessage(e as unknown as React.FormEvent);
                            }
                          }}
                          placeholder="Write a message..."
                          className="flex-1 resize-none rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2.5 text-xs outline-none focus:border-[#16A34A] focus:bg-white"
                        />
                        <button
                          type="submit"
                          disabled={busy || (!chatInput.trim() && !pendingMedia)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#16A34A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#15803D] cursor-pointer disabled:opacity-50"
                        >
                          <Send className="h-3.5 w-3.5" />
                          <span>Send</span>
                        </button>
                      </div>
                    </form>
                  </div>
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
                      const showStageTwoPay =
                        step.key === "FUNDED_HELD" &&
                        currentUserRole === "BRAND" &&
                        selectedThread.latestDeal?.status === "NEGOTIATION";
                      return (
                        <div
                          key={step.key}
                          className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 ${active
                            ? "bg-[#16A34A]/10 font-bold text-[#16A34A]"
                            : "text-slate-500"
                            }`}
                        >
                          <div className="flex items-center gap-2">
                            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                            <span>{step.label}</span>
                          </div>
                          {showStageTwoPay && (
                            <button
                              type="button"
                              onClick={openBrandPayModal}
                              className="rounded-lg bg-[#16A34A] px-2.5 py-1 text-[10px] font-bold text-white hover:bg-[#15803D] cursor-pointer"
                            >
                              Pay
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {selectedThread.latestDeal.status === "FUNDED_HELD" &&
                    selectedThread.latestDeal.deliveryDeadlineAt && (
                      <div className="rounded-xl border border-[#D97706]/30 bg-[#D97706]/10 p-3 text-[#D97706]">
                        <div className="flex items-center justify-between gap-2 font-bold">
                          <span className="inline-flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5" />
                            Remaining Time
                          </span>
                          <span>
                            {formatTimeRemaining(selectedThread.latestDeal.deliveryDeadlineAt)}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed">
                          Submit your live link within this time or the money will be refunded back to the Brand&apos;s Wallet.
                        </p>
                      </div>
                    )}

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
                        onClick={openBrandPayModal}
                        className="w-full rounded-xl bg-[#16A34A] py-2 font-semibold text-white hover:bg-[#15803D] cursor-pointer disabled:opacity-50"
                      >
                        Pay ({formatINR(selectedThread.latestDeal.totalEscrowAmount)})
                      </button>
                    )}

                  {selectedThread.latestDeal.submittedPostUrl && (
                    <div className="space-y-1.5 border-t border-slate-100 pt-3">
                      <div className="font-bold text-[#0F1E36]">
                        Submitted Live Link
                      </div>
                      <a
                        href={selectedThread.latestDeal.submittedPostUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between gap-2 rounded-xl border border-[#16A34A]/40 bg-[#16A34A]/10 px-3 py-2 font-semibold text-[#16A34A] hover:bg-[#16A34A]/20"
                      >
                        <span className="truncate">
                          {selectedThread.latestDeal.submittedPostUrl}
                        </span>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                      </a>
                    </div>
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

      {/* Influencer Profile Preview Modal (shown when Brand clicks "Yes, I'm interested!") */}
      {showInfluencerProfileModal && selectedThread && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1E36]/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                {selectedThread.influencer.avatarUrl ? (
                  <img
                    src={selectedThread.influencer.avatarUrl}
                    alt={selectedThread.influencer.name}
                    className="h-14 w-14 rounded-full border-2 border-[#16A34A] object-cover"
                  />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#0F1E36] text-base font-bold text-white">
                    {selectedThread.influencer.name.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-base font-bold text-[#0F1E36]">
                      {selectedThread.influencer.influencerProfile?.displayName ||
                        selectedThread.influencer.name}
                    </h3>
                    {selectedThread.influencer.isVerified && (
                      <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                    )}
                  </div>
                  <p className="text-xs text-slate-500">
                    {selectedThread.influencer.influencerProfile?.niche || "Creator"} •{" "}
                    {selectedThread.influencer.city}
                  </p>
                  {selectedThread.influencer.influencerProfile?.instagramHandle && (
                    <p className="text-[11px] font-semibold text-[#16A34A]">
                      {selectedThread.influencer.influencerProfile.instagramHandle}
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowInfluencerProfileModal(false)}
                className="rounded-lg px-2 py-1 text-xs font-semibold text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-2 rounded-2xl bg-[#F6F7F9] p-3 text-center text-xs">
              <div>
                <div className="text-[10px] font-semibold uppercase text-slate-400">
                  Followers
                </div>
                <div className="mt-0.5 font-bold text-[#0F1E36]">
                  {(
                    selectedThread.influencer.influencerProfile?.followersCount ?? 0
                  ).toLocaleString("en-IN")}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-semibold uppercase text-slate-400">
                  Avg Reach
                </div>
                <div className="mt-0.5 font-bold text-[#0F1E36]">
                  {(
                    selectedThread.influencer.influencerProfile?.avgReach ?? 0
                  ).toLocaleString("en-IN")}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-semibold uppercase text-slate-400">
                  Rating
                </div>
                <div className="mt-0.5 font-bold text-[#16A34A]">
                  ★ {selectedThread.influencer.influencerProfile?.rating ?? 5.0}
                </div>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
              <div className="rounded-xl border border-slate-200 p-2.5 text-center">
                <div className="text-[10px] text-slate-500">Story Rate</div>
                <div className="font-bold text-[#0F1E36]">
                  {formatINR(selectedThread.influencer.influencerProfile?.storyRate ?? 0)}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 p-2.5 text-center">
                <div className="text-[10px] text-slate-500">Reel Rate</div>
                <div className="font-bold text-[#0F1E36]">
                  {formatINR(selectedThread.influencer.influencerProfile?.reelRate ?? 0)}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 p-2.5 text-center">
                <div className="text-[10px] text-slate-500">Ambassador</div>
                <div className="font-bold text-[#0F1E36]">
                  {formatINR(
                    selectedThread.influencer.influencerProfile?.ambassadorMonthlyRate ?? 0
                  )}
                </div>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowInfluencerProfileModal(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Back to Chat
              </button>
              <Link
                href={`/influencers/${selectedThread.influencer.id}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#16A34A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#15803D]"
              >
                <span>Open Full Profile</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Brand Escrow Payment Gateway Modal */}
      {selectedThread && (
        <PaymentGatewayModal
          key={`${selectedThread.id}-${showPayModal ? "open" : "closed"}`}
          open={showPayModal}
          onClose={() => setShowPayModal(false)}
          creatorName={
            selectedThread.influencer.influencerProfile?.displayName ||
            selectedThread.influencer.name
          }
          initialPromoType={
            selectedThread.latestDeal?.deliverableSummary ||
            "Instagram Reel Promotion"
          }
          initialRate={
            selectedThread.latestDeal?.baseAmount ??
            selectedThread.influencer.influencerProfile?.reelRate ??
            12000
          }
          walletBalance={brandWalletBalance}
          onPaymentSuccess={handleGatewayPaymentSuccess}
        />
      )}
    </div>
  );
}
