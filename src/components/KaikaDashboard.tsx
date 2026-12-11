"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Lock,
  MessageSquare,
  PlayCircle,
  Plus,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  Video,
} from "lucide-react";
import type { AppMode, WalletSummary } from "@/types/kaika";
import { formatCompactCount, formatINR, formatTimeRemaining } from "@/lib/format";
import { TopNavbar } from "@/components/layout/TopNavbar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ModalDrawer } from "@/components/ui/ModalDrawer";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { BrandSpotlightFlow } from "@/components/BrandSpotlightFlow";
import { KaikaIntroOverlay } from "@/components/KaikaIntroOverlay";
import {
  PaymentGatewayModal,
  type PaymentGatewayResult,
} from "@/components/PaymentGatewayModal";
import { WithdrawGatewayModal } from "@/components/WithdrawGatewayModal";
import {
  playMessageReceivedSound,
  playMessageSentSound,
} from "@/lib/soundEffects";

export interface MarketplaceUser {
  id: string;
  email: string;
  role: string;
  name: string;
  city: string;
  avatarUrl: string | null;
  isVerified: boolean;
  privacyGuardEnabled: boolean;
  availableBalance: number;
  influencerProfile: {
    id: string;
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
    upiId: string | null;
    bankAccountMasked: string | null;
    panTdsDetails: string | null;
  } | null;
}

export interface MarketplaceCampaign {
  id: string;
  brandId: string;
  title: string;
  niche: string;
  description: string;
  deliverableType: string;
  deadline: string;
  targetAudience: string;
  maxBudget: number;
  referenceMediaUrl: string | null;
  status: string;
  brand: {
    id: string;
    name: string;
    city: string;
    avatarUrl: string | null;
    isVerified: boolean;
  };
}

export interface MarketplaceDeal {
  id: string;
  campaignId: string;
  brandId: string;
  influencerId: string;
  deliverableSummary: string;
  baseAmount: number;
  protectionFee: number;
  totalEscrowAmount: number;
  status: string;
  submittedPostUrl: string | null;
  deliveryDeadlineAt?: string | null;
  autoReleaseAt: string | null;
  campaign: {
    id: string;
    title: string;
    deliverableType: string;
    niche: string;
  };
  brand: {
    id: string;
    name: string;
    city: string;
    isVerified: boolean;
    brandProfile?: { contactName: string; brandName: string } | null;
  };
  influencer: {
    id: string;
    name: string;
    city: string;
    isVerified: boolean;
  };
  milestones: Array<{
    id: string;
    monthLabel: string;
    amount: number;
    status: string;
    checklistItems: Array<{ label: string; done: boolean }>;
  }>;
  messages: Array<{
    id: string;
    dealId: string;
    senderId: string;
    content: string;
    isBlocked: boolean;
    blockReason: string | null;
    createdAt: string;
    sender: { id: string; name: string; role: string };
  }>;
  disputes: Array<{
    id: string;
    reason: string;
    status: string;
    evidenceArtifacts: Array<{ title: string; submittedBy: string; note: string }>;
    raisedBy: { id: string; name: string; role: string };
  }>;
}

export interface MarketplaceDirectThread {
  id: string;
  brandId: string;
  influencerId: string;
  status: "PENDING" | "ACCEPTED" | "DECLINED";
  introMessage: string;
  brandUnreadCount?: number;
  influencerUnreadCount?: number;
  createdAt: string;
  updatedAt: string;
  brand: { id: string; name: string; city: string; isVerified: boolean };
  influencer: { id: string; name: string; city: string; isVerified: boolean };
  messages: Array<{
    id: string;
    threadId: string;
    senderId: string;
    content: string;
    isBlocked: boolean;
    blockReason: string | null;
    createdAt: string;
    sender: { id: string; name: string; role: string };
  }>;
}

export interface MarketplaceData {
  users: MarketplaceUser[];
  campaigns: MarketplaceCampaign[];
  deals: MarketplaceDeal[];
  directThreads: MarketplaceDirectThread[];
}

const HELD_STATUSES = new Set(["FUNDED_HELD", "DRAFT_SUBMITTED", "LIVE_SUBMITTED", "DISPUTED"]);

export function KaikaDashboard({
  initialData,
  initialMode = "BRAND",
  lockMode = false,
  signedInUserId,
  signedInUserName,
  signedInUserAvatarUrl,
  isFirstVisit = false,
  initialNicheFilter = "ALL",
  initialBudgetFilter = "ALL",
}: {
  initialData: MarketplaceData;
  initialMode?: AppMode;
  lockMode?: boolean;
  signedInUserId?: string;
  signedInUserName?: string;
  signedInUserAvatarUrl?: string | null;
  isFirstVisit?: boolean;
  initialNicheFilter?: string;
  initialBudgetFilter?: string;
}) {
  const router = useRouter();
  const [data, setData] = useState<MarketplaceData>(initialData);
  const [mode, setMode] = useState<AppMode>(initialMode);
  const [showBrandIntro, setShowBrandIntro] = useState(false);

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem("kaika_play_intro") === "1") {
        const raf = requestAnimationFrame(() => {
          window.sessionStorage.removeItem("kaika_play_intro");
          setShowBrandIntro(true);
        });
        return () => cancelAnimationFrame(raf);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const brands = useMemo(() => data.users.filter((u) => u.role === "BRAND"), [data.users]);
  const creators = useMemo(() => data.users.filter((u) => u.role === "INFLUENCER"), [data.users]);
  const admin = useMemo(() => data.users.find((u) => u.role === "ADMIN"), [data.users]);

  const [selectedBrandId, setSelectedBrandId] = useState<string>(brands[0]?.id ?? "");
  const [selectedCreatorId, setSelectedCreatorId] = useState<string>(creators[0]?.id ?? "");
  const [activeNav, setActiveNav] = useState<"discover" | "campaigns" | "messages" | "wallet">("discover");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [nicheFilter, setNicheFilter] = useState<string>(initialNicheFilter);
  const [locationFilter, setLocationFilter] = useState<string>("ALL");
  const [languageFilter, setLanguageFilter] = useState<string>("ALL");
  const [followersFilter, setFollowersFilter] = useState<string>("ALL");
  const [budgetFilter, setBudgetFilter] = useState<string>(initialBudgetFilter);
  const [sortBy, setSortBy] = useState<"RATING" | "FOLLOWERS" | "RATE_ASC">("RATING");
  const [showFullDashboard, setShowFullDashboard] = useState<boolean>(
    initialNicheFilter !== "ALL" || initialBudgetFilter !== "ALL"
  );
  const [previewVideo, setPreviewVideo] = useState<{
    creatorName: string;
    title: string;
    thumbnail: string;
    url: string;
  } | null>(null);
  const [profileCreator, setProfileCreator] = useState<MarketplaceUser | null>(null);

  const [activeDealId, setActiveDealId] = useState<string | null>(null);
  const [payDealTarget, setPayDealTarget] = useState<MarketplaceDeal | null>(null);
  const [walletOpen, setWalletOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [proposeCreator, setProposeCreator] = useState<MarketplaceUser | null>(null);
  const [chatTarget, setChatTarget] = useState<{
    brandId: string;
    influencerId: string;
    peerName: string;
  } | null>(null);
  const [directMessageInput, setDirectMessageInput] = useState("");
  const [directMessageError, setDirectMessageError] = useState<string | null>(null);

  const [chatInput, setChatInput] = useState("");
  const [liveUrlInput, setLiveUrlInput] = useState("");
  const [proposalCampaignId, setProposalCampaignId] = useState<string>(
    initialData.campaigns[0]?.id ?? ""
  );
  const [proposalSummary, setProposalSummary] = useState(
    "1x Instagram Reel + 2x Story Link Stickers"
  );
  const [proposalAmount, setProposalAmount] = useState("22000");
  const [busy, setBusy] = useState(false);

  const activeActor = useMemo(() => {
    if (lockMode && signedInUserId) {
      const signedUser = data.users.find((u) => u.id === signedInUserId);
      if (signedUser) return signedUser;
    }
    if (mode === "BRAND") return brands.find((b) => b.id === selectedBrandId) ?? brands[0];
    if (mode === "CREATOR") return creators.find((c) => c.id === selectedCreatorId) ?? creators[0];
    return admin ?? data.users[0];
  }, [lockMode, signedInUserId, mode, brands, creators, admin, selectedBrandId, selectedCreatorId, data.users]);

  const wallet: WalletSummary = useMemo(() => {
    if (!activeActor) return { availableBalance: 0, heldBalance: 0 };
    const heldBalance = data.deals
      .filter((d) => {
        if (!HELD_STATUSES.has(d.status)) return false;
        if (mode === "BRAND") return d.brandId === activeActor.id;
        if (mode === "CREATOR") return d.influencerId === activeActor.id;
        return true;
      })
      .reduce((sum, d) => sum + d.totalEscrowAmount, 0);

    return {
      availableBalance: activeActor.availableBalance,
      heldBalance,
    };
  }, [activeActor, data.deals, mode]);

  const unreadMessagesCount = useMemo(() => {
    if (!activeActor || mode === "ADMIN") return 0;
    return data.directThreads.reduce((sum, t) => {
      if (mode === "BRAND" && t.brandId === activeActor.id) {
        return sum + (t.brandUnreadCount ?? 0);
      }
      if (mode === "CREATOR" && t.influencerId === activeActor.id) {
        return sum + (t.influencerUnreadCount ?? 0);
      }
      return sum;
    }, 0);
  }, [activeActor, data.directThreads, mode]);

  const [liveUnreadCount, setLiveUnreadCount] = useState(unreadMessagesCount);
  const prevUnreadRef = useRef(unreadMessagesCount);

  useEffect(() => {
    if (mode !== "BRAND" && mode !== "CREATOR") return;
    let cancelled = false;

    const syncUnread = async () => {
      try {
        const res = await fetch("/api/messages/threads", { cache: "no-store" });
        if (!res.ok || cancelled) return;
        const json = (await res.json()) as { totalUnread?: number };
        if (!cancelled && typeof json.totalUnread === "number") {
          if (json.totalUnread > prevUnreadRef.current) {
            playMessageReceivedSound();
          }
          prevUnreadRef.current = json.totalUnread;
          setLiveUnreadCount(json.totalUnread);
        }
      } catch {
        // ignore transient network errors
      }
    };

    void syncUnread();
    const poll = setInterval(() => {
      if (document.visibilityState === "visible") {
        void syncUnread();
      }
    }, 6000);
    const handleFocus = () => {
      void syncUnread();
    };
    window.addEventListener("focus", handleFocus);
    window.addEventListener("pageshow", handleFocus);
    return () => {
      cancelled = true;
      clearInterval(poll);
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("pageshow", handleFocus);
    };
  }, [mode]);

  const openMessagesThread = async (payload: {
    brandId: string;
    influencerId: string;
    campaignId?: string | null;
    introMessage?: string;
    skipAutoSend?: boolean;
  }) => {
    const existing = data.directThreads.find(
      (t) => t.brandId === payload.brandId && t.influencerId === payload.influencerId
    );
    if (existing && !payload.introMessage && !payload.campaignId) {
      router.push(`/messages?threadId=${encodeURIComponent(existing.id)}`);
      router.refresh();
      return;
    }
    try {
      const res = await fetch("/api/messages/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { ok?: boolean; redirectTo?: string };
      if (json.redirectTo) {
        router.push(json.redirectTo);
        router.refresh();
      }
    } catch (err) {
      console.error("Failed to open messages thread", err);
    }
  };

  const activeDeal = useMemo(
    () => data.deals.find((d) => d.id === activeDealId) ?? null,
    [data.deals, activeDealId]
  );

  const visibleDeals = useMemo(() => {
    if (mode === "ADMIN") return data.deals;
    if (!activeActor) return data.deals;
    return data.deals.filter((d) =>
      mode === "BRAND" ? d.brandId === activeActor.id : d.influencerId === activeActor.id
    );
  }, [data.deals, mode, activeActor]);

  const allDisputes = useMemo(
    () =>
      data.deals.flatMap((d) =>
        d.disputes.map((disp) => ({
          ...disp,
          deal: d,
        }))
      ),
    [data.deals]
  );

  const blockedMessages = useMemo(
    () =>
      data.deals.flatMap((d) =>
        d.messages
          .filter((m) => m.isBlocked)
          .map((m) => ({ ...m, dealTitle: d.campaign.title }))
      ),
    [data.deals]
  );

  const uniqueCities = useMemo(() => {
    const defaults = ["Hyderabad", "Mumbai", "Bengaluru", "Delhi"];
    const fromDb = creators.map((c) => c.city).filter(Boolean);
    return Array.from(new Set([...defaults, ...fromDb]));
  }, [creators]);

  const uniqueLanguages = useMemo(() => {
    const defaults = ["English", "Hindi", "Telugu", "Tamil", "Malayalam", "Kannada"];
    const fromDb = creators.flatMap((c) => c.influencerProfile?.languages ?? []);
    return Array.from(new Set([...defaults, ...fromDb]));
  }, [creators]);

  const hasActiveFilter = Boolean(
    searchQuery.trim() ||
    nicheFilter !== "ALL" ||
    locationFilter !== "ALL" ||
    languageFilter !== "ALL" ||
    followersFilter !== "ALL" ||
    budgetFilter !== "ALL"
  );

  const featuredTopThree = useMemo(() => {
    return creators
      .filter((c) => Boolean(c.influencerProfile))
      .sort((a, b) => (b.influencerProfile?.rating ?? 0) - (a.influencerProfile?.rating ?? 0))
      .slice(0, 3);
  }, [creators]);

  const filteredCreators = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return creators
      .filter((c) => {
        const prof = c.influencerProfile;
        if (!prof) return false;

        if (q) {
          const haystack = `${c.name} ${prof.niche} ${c.city} ${prof.instagramHandle ?? ""} ${prof.languages.join(" ")}`.toLowerCase();
          if (!haystack.includes(q)) return false;
        }

        if (nicheFilter !== "ALL") {
          const nicheLower = prof.niche.toLowerCase();
          if (nicheFilter === "Fashion & Lifestyle" && !nicheLower.includes("fashion") && !nicheLower.includes("lifestyle")) return false;
          if (nicheFilter === "Tech & Gadgets" && !nicheLower.includes("tech") && !nicheLower.includes("gadget")) return false;
          if (nicheFilter === "Food" && !nicheLower.includes("food") && !nicheLower.includes("coffee")) return false;
          if (nicheFilter === "Fitness" && !nicheLower.includes("fitness") && !nicheLower.includes("nutrition")) return false;
        }

        if (locationFilter !== "ALL" && c.city.toLowerCase() !== locationFilter.toLowerCase()) {
          return false;
        }

        if (
          languageFilter !== "ALL" &&
          !prof.languages.some((l) => l.toLowerCase() === languageFilter.toLowerCase())
        ) {
          return false;
        }

        if (followersFilter === "10K-100K" && (prof.followersCount < 10000 || prof.followersCount > 100000)) return false;
        if (followersFilter === "100K-300K" && (prof.followersCount < 100000 || prof.followersCount > 300000)) return false;
        if (followersFilter === "300K+" && prof.followersCount < 300000) return false;

        const startingRate = Math.min(prof.storyRate, prof.reelRate);
        if (budgetFilter === "UNDER_10K" && startingRate >= 10000) return false;
        if (budgetFilter === "10K_25K" && (startingRate < 10000 || startingRate > 25000)) return false;
        if (budgetFilter === "25K+" && startingRate <= 25000) return false;

        return true;
      })
      .sort((a, b) => {
        const pa = a.influencerProfile!;
        const pb = b.influencerProfile!;
        if (sortBy === "FOLLOWERS") return pb.followersCount - pa.followersCount;
        if (sortBy === "RATE_ASC") {
          return Math.min(pa.storyRate, pa.reelRate) - Math.min(pb.storyRate, pb.reelRate);
        }
        return pb.rating - pa.rating;
      });
  }, [
    creators,
    searchQuery,
    nicheFilter,
    locationFilter,
    languageFilter,
    followersFilter,
    budgetFilter,
    sortBy,
  ]);

  async function refreshMarketplace() {
    const res = await fetch("/api/marketplace", { cache: "no-store" });
    if (res.ok) {
      const next = await res.json();
      setData({
        users: next.users,
        campaigns: next.campaigns,
        deals: next.deals,
        directThreads: next.directThreads ?? [],
      });
    }
  }

  const activeDirectThread = useMemo(() => {
    if (!chatTarget) return null;
    return (
      (data.directThreads ?? []).find(
        (t) =>
          t.brandId === chatTarget.brandId &&
          t.influencerId === chatTarget.influencerId
      ) ?? null
    );
  }, [chatTarget, data.directThreads]);

  const creatorThreads = useMemo(() => {
    if (!activeActor || mode !== "CREATOR") return [];
    return (data.directThreads ?? []).filter((t) => t.influencerId === activeActor.id);
  }, [data.directThreads, activeActor, mode]);

  async function handleSendDirectMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!chatTarget || !activeActor || !directMessageInput.trim()) return;
    setBusy(true);
    setDirectMessageError(null);
    try {
      const res = await fetch("/api/direct-messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brandId: chatTarget.brandId,
          influencerId: chatTarget.influencerId,
          senderId: activeActor.id,
          content: directMessageInput,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setDirectMessageError(json.error || "Could not send message.");
        return;
      }
      playMessageSentSound();
      setDirectMessageInput("");
      await refreshMarketplace();
    } finally {
      setBusy(false);
    }
  }

  async function handleRespondMessageRequest(
    threadId: string,
    status: "ACCEPTED" | "DECLINED"
  ) {
    setBusy(true);
    try {
      const res = await fetch("/api/direct-messages", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ threadId, status }),
      });
      if (res.ok) {
        await refreshMarketplace();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleDealStatus(dealId: string, status: string, submittedPostUrl?: string) {
    setBusy(true);
    try {
      const res = await fetch("/api/deals", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dealId, status, submittedPostUrl }),
      });
      if (res.ok) {
        await refreshMarketplace();
        setLiveUrlInput("");
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!activeDeal || !activeActor || !chatInput.trim()) return;
    setBusy(true);
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dealId: activeDeal.id,
          senderId: activeActor.id,
          content: chatInput,
        }),
      });
      if (res.ok) {
        playMessageSentSound();
        setChatInput("");
        await refreshMarketplace();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateProposal(e: React.FormEvent) {
    e.preventDefault();
    if (!proposeCreator || !activeActor) return;
    setBusy(true);
    try {
      const res = await fetch("/api/deals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaignId: proposalCampaignId || data.campaigns[0]?.id,
          brandId: activeActor.id,
          influencerId: proposeCreator.id,
          deliverableSummary: proposalSummary,
          baseAmount: Number(proposalAmount),
        }),
      });
      if (res.ok) {
        setProposeCreator(null);
        await refreshMarketplace();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleResolveDispute(
    disputeId: string,
    resolution: "RESOLVED_RELEASED" | "RESOLVED_REFUNDED"
  ) {
    setBusy(true);
    try {
      const res = await fetch("/api/disputes", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ disputeId, resolution }),
      });
      if (res.ok) {
        await refreshMarketplace();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="kaika-theme-surface min-h-screen bg-[#F6F7F9] text-[#0F1E36] transition-colors duration-200">
      <KaikaIntroOverlay
        visible={showBrandIntro}
        onComplete={() => setShowBrandIntro(false)}
      />
      <TopNavbar
        mode={mode}
        onModeChange={lockMode ? () => { } : setMode}
        lockMode={lockMode}
        activeNav={activeNav}
        onNavChange={(nav) => {
          setActiveNav(nav);
          if (nav === "campaigns") {
            document.getElementById("active-campaigns")?.scrollIntoView({ behavior: "smooth" });
          } else if (nav === "messages") {
            document.getElementById("deals-section")?.scrollIntoView({ behavior: "smooth" });
          } else if (nav === "discover") {
            window.scrollTo({ top: 0, behavior: "smooth" });
          }
        }}
        activeActorName={signedInUserName ?? activeActor?.name ?? "Kaika User"}
        activeActorSubtitle={
          mode === "BRAND"
            ? `Brand • ${activeActor?.city ?? "India"}`
            : mode === "CREATOR"
              ? `Creator • ${activeActor?.city ?? "India"}`
              : "Trust & Escrow Admin"
        }
        activeActorAvatarUrl={signedInUserAvatarUrl ?? activeActor?.avatarUrl}
        wallet={wallet}
        onOpenWallet={() => setWalletOpen(true)}
        unreadMessagesCount={unreadMessagesCount}
      />

      {/* Hero Banner in Deep Navy (#0F1E36) - hidden in initial Top 3 Spotlight view */}
      {!(mode === "BRAND" && !showFullDashboard) && (
        <section className="bg-[#0F1E36] text-white border-b border-white/10">
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#16A34A]/40 bg-[#16A34A]/15 px-3 py-1 text-xs font-semibold text-emerald-300">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Escrow-Protected • 72h Auto-Release • Privacy Guard Active</span>
                </div>
                <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
                  {mode === "BRAND" &&
                    `${isFirstVisit ? "Welcome" : "Welcome back"}, ${signedInUserName ?? activeActor?.name}`}
                  {mode === "CREATOR" &&
                    `${isFirstVisit ? "Welcome" : "Welcome back"}, ${signedInUserName ?? activeActor?.name}`}
                  {mode === "ADMIN" && "Kaika Trust, Escrow & Dispute Resolution Desk"}
                </h1>
                <p className="mt-1.5 text-sm text-slate-300">
                  {mode === "BRAND" &&
                    "Discover verified Indian creators, fund milestone escrow in ₹, and review live deliverables with zero off-platform leakage."}
                  {mode === "CREATOR" &&
                    "Browse funded brand briefs, track 72-hour auto-release timers, and manage TDS-compliant UPI/bank payouts."}
                  {mode === "ADMIN" &&
                    "Audit Privacy Guard blocked messages, inspect timestamped creator evidence, and settle escrowed funds fairly."}
                </p>
              </div>

              {/* Persona / Role Status */}
              <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/15 bg-white/5 p-3">
                {lockMode ? (
                  <div className="flex flex-wrap items-center gap-3 px-2 text-xs text-slate-200">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-[#16A34A]" />
                      <span>
                        {mode === "BRAND"
                          ? `Brand Portal • ${signedInUserName ?? activeActor?.name}`
                          : mode === "CREATOR"
                            ? `Creator Studio • ${signedInUserName ?? activeActor?.name}`
                            : `Admin Desk • ${signedInUserName ?? activeActor?.name}`}
                      </span>
                    </div>
                    {mode === "BRAND" && showFullDashboard && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowFullDashboard(false);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className="rounded-lg border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-white/20 cursor-pointer"
                      >
                        ← Top 3 Spotlight
                      </button>
                    )}
                  </div>
                ) : (
                  <>
                    {mode === "BRAND" && (
                      <>
                        <span className="text-xs font-medium text-slate-300 mr-1">Active Brand:</span>
                        {brands.map((b) => (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => setSelectedBrandId(b.id)}
                            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${b.id === activeActor?.id
                              ? "bg-[#16A34A] text-white"
                              : "bg-white/10 text-slate-200 hover:bg-white/20"
                              }`}
                          >
                            {b.name}
                          </button>
                        ))}
                      </>
                    )}
                    {mode === "CREATOR" && (
                      <>
                        <span className="text-xs font-medium text-slate-300 mr-1">Active Creator:</span>
                        {creators.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => setSelectedCreatorId(c.id)}
                            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${c.id === activeActor?.id
                              ? "bg-[#16A34A] text-white"
                              : "bg-white/10 text-slate-200 hover:bg-white/20"
                              }`}
                          >
                            {c.name}
                          </button>
                        ))}
                      </>
                    )}
                    {mode === "ADMIN" && (
                      <div className="flex items-center gap-2 px-2 text-xs text-slate-200">
                        <ShieldAlert className="h-4 w-4 text-[#DC2626]" />
                        <span>
                          {allDisputes.filter((d) => d.status === "UNDER_REVIEW").length} Open Disputes •{" "}
                          {blockedMessages.length} Privacy Guard Blocks
                        </span>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
        {/* BRAND MODE: Step 1-3 Spotlight Flow OR Full Brand Dashboard */}
        {mode === "BRAND" && !showFullDashboard ? (
          <BrandSpotlightFlow
            topThreeCreators={featuredTopThree}
            onEnterFullDashboard={() => {
              setShowFullDashboard(true);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            onPreviewSample={(sample) => setPreviewVideo(sample)}
          />
        ) : mode === "BRAND" && showFullDashboard ? (
          <>
            {/* 4 KPI Summary Cards */}
            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="text-xs font-medium text-slate-500">Active Campaigns</div>
                <div className="mt-1.5 text-2xl font-bold text-[#0F1E36]">
                  {data.campaigns.filter((c) => c.status !== "COMPLETED").length}
                </div>
                <div className="mt-1 text-[11px] font-semibold text-[#16A34A]">
                  Live briefs accepting pitches
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="text-xs font-medium text-slate-500">
                  Escrow Protected Balance
                </div>
                <div className="mt-1.5 text-2xl font-bold text-[#D97706]">
                  {formatINR(wallet.heldBalance)}
                </div>
                <div className="mt-1 text-[11px] font-semibold text-slate-500">
                  Locked safely until live post
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="text-xs font-medium text-slate-500">
                  Vetted Creators Available
                </div>
                <div className="mt-1.5 text-2xl font-bold text-[#0F1E36]">
                  {creators.length}
                </div>
                <div className="mt-1 text-[11px] font-semibold text-[#16A34A]">
                  100% KYC &amp; PAN verified
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="text-xs font-medium text-slate-500">Avg. Campaign ROI</div>
                <div className="mt-1.5 text-2xl font-bold text-[#16A34A]">3.8x</div>
                <div className="mt-1 text-[11px] font-semibold text-slate-500">
                  Across Indian D2C campaigns
                </div>
              </div>
            </section>

            <section>
              {/* Premium Top-Level Search, Niche & Sorting Bar */}
              <div className="mb-8 rounded-3xl border border-[#0F1E36]/15 bg-white p-5 shadow-lg">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <Link
                      href="/campaigns/add"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#16A34A] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#15803D]"
                    >
                      <Plus className="h-4 w-4" />
                      <span>+ Post a Campaign</span>
                    </Link>
                    <div>
                      <h2 className="text-lg font-bold tracking-tight text-[#0F1E36]">
                        {hasActiveFilter
                          ? "Filtered Creator Matches"
                          : "Verified Creator Directory"}
                      </h2>
                      <p className="text-xs text-slate-500">
                        Browse all vetted Indian creators by niche, city, language, reach, and budget.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full border border-[#16A34A]/25 bg-[#16A34A]/10 px-3 py-1 text-xs font-semibold text-[#16A34A]">
                      {filteredCreators.length} Creators
                    </span>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
                  <div className="lg:col-span-2">
                    <label
                      htmlFor="creator-search"
                      className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Search Creators &amp; Niches
                    </label>
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <input
                        id="creator-search"
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search name, niche, city..."
                        className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] py-2 pl-8 pr-3 text-xs font-medium text-[#0F1E36] outline-none focus:border-[#16A34A] focus:bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="niche-filter"
                      className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Niche / Category
                    </label>
                    <select
                      id="niche-filter"
                      value={nicheFilter}
                      onChange={(e) => setNicheFilter(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 py-2 text-xs font-medium text-[#0F1E36] outline-none focus:border-[#16A34A] focus:bg-white"
                    >
                      <option value="ALL">All Categories</option>
                      <option value="Fashion & Lifestyle">Fashion &amp; Lifestyle</option>
                      <option value="Tech & Gadgets">Tech &amp; Gadgets</option>
                      <option value="Food">Food</option>
                      <option value="Fitness">Fitness</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="location-filter"
                      className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                    >
                      City
                    </label>
                    <select
                      id="location-filter"
                      value={locationFilter}
                      onChange={(e) => setLocationFilter(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 py-2 text-xs font-medium text-[#0F1E36] outline-none focus:border-[#16A34A] focus:bg-white"
                    >
                      <option value="ALL">All Cities</option>
                      {uniqueCities.map((city) => (
                        <option key={city} value={city}>
                          {city}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="language-filter"
                      className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Language
                    </label>
                    <select
                      id="language-filter"
                      value={languageFilter}
                      onChange={(e) => setLanguageFilter(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 py-2 text-xs font-medium text-[#0F1E36] outline-none focus:border-[#16A34A] focus:bg-white"
                    >
                      <option value="ALL">All Languages</option>
                      {uniqueLanguages.map((lang) => (
                        <option key={lang} value={lang}>
                          {lang}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label
                        htmlFor="followers-filter"
                        className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                      >
                        Followers
                      </label>
                      <select
                        id="followers-filter"
                        value={followersFilter}
                        onChange={(e) => setFollowersFilter(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-2 py-2 text-xs font-medium text-[#0F1E36] outline-none focus:border-[#16A34A] focus:bg-white"
                      >
                        <option value="ALL">Any</option>
                        <option value="10K-100K">10K–100K</option>
                        <option value="100K-300K">100K–300K</option>
                        <option value="300K+">300K+</option>
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="budget-filter"
                        className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                      >
                        Budget
                      </label>
                      <select
                        id="budget-filter"
                        value={budgetFilter}
                        onChange={(e) => setBudgetFilter(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-2 py-2 text-xs font-medium text-[#0F1E36] outline-none focus:border-[#16A34A] focus:bg-white"
                      >
                        <option value="ALL">Any</option>
                        <option value="UNDER_10K">&lt; ₹10K</option>
                        <option value="10K_25K">₹10K–25K</option>
                        <option value="25K+">₹25K+</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="sort-by"
                      className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Sort By
                    </label>
                    <select
                      id="sort-by"
                      value={sortBy}
                      onChange={(e) =>
                        setSortBy(e.target.value as "RATING" | "FOLLOWERS" | "RATE_ASC")
                      }
                      className="w-full rounded-xl border border-[#0F1E36]/25 bg-[#0F1E36]/5 px-2.5 py-2 text-xs font-semibold text-[#0F1E36] outline-none focus:border-[#16A34A]"
                    >
                      <option value="RATING">Top Rated</option>
                      <option value="FOLLOWERS">Highest Followers</option>
                      <option value="RATE_ASC">Lowest Rate</option>
                    </select>
                  </div>
                </div>
              </div>

              {filteredCreators.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500 space-y-3">
                  <p>No creators match your current search and filter criteria.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setNicheFilter("ALL");
                      setLocationFilter("ALL");
                      setLanguageFilter("ALL");
                      setFollowersFilter("ALL");
                      setBudgetFilter("ALL");
                    }}
                    className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-[#0F1E36] hover:bg-[#F6F7F9] cursor-pointer"
                  >
                    Reset All Filters
                  </button>
                </div>
              ) : (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {filteredCreators.map((creator, idx) => {
                    const prof = creator.influencerProfile;
                    if (!prof) return null;
                    const startingRate = Math.min(prof.storyRate, prof.reelRate);
                    const videos = (prof.referenceVideos ?? []).slice(0, 2);

                    return (
                      <ScrollReveal key={creator.id} index={idx}>
                        <div className="flex h-full flex-col justify-between overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs transition duration-300 hover:-translate-y-1 hover:shadow-md">
                          <div className="flex flex-1 flex-col justify-between p-5">
                            <div>
                              <div className="flex items-start justify-between gap-3">
                                <div className="flex items-center gap-3">
                                  {creator.avatarUrl ? (
                                    <img
                                      src={creator.avatarUrl}
                                      alt={creator.name}
                                      className="h-12 w-12 rounded-full border border-slate-200 bg-slate-100 object-cover"
                                    />
                                  ) : (
                                    <div className="flex h-12 w-12 items-center justify-center rounded-full border border-slate-200 bg-[#0F1E36] text-sm font-bold text-white">
                                      {creator.name
                                        .split(" ")
                                        .map((p) => p[0])
                                        .join("")
                                        .slice(0, 2)
                                        .toUpperCase()}
                                    </div>
                                  )}
                                  <div>
                                    <div className="flex items-center gap-1.5">
                                      <h3 className="font-bold text-[#0F1E36]">{creator.name}</h3>
                                      {creator.isVerified && (
                                        <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                                      )}
                                    </div>
                                    <p className="text-xs text-slate-500">{prof.niche}</p>
                                  </div>
                                </div>
                              </div>

                              {/* City + Language Badges */}
                              <div className="mt-3 flex flex-wrap gap-1.5">
                                <span className="rounded-md bg-[#0F1E36]/10 px-2 py-0.5 text-[11px] font-semibold text-[#0F1E36]">
                                  {creator.city}
                                </span>
                                {prof.languages.map((lang) => (
                                  <span
                                    key={lang}
                                    className="rounded-md bg-[#F6F7F9] px-2 py-0.5 text-[11px] font-medium text-slate-600"
                                  >
                                    {lang}
                                  </span>
                                ))}
                              </div>

                              {/* 3-Column Metrics Row */}
                              <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-[#F6F7F9] p-3 text-center">
                                <div>
                                  <div className="text-[11px] text-slate-500">Followers</div>
                                  <div className="text-sm font-bold">
                                    {formatCompactCount(prof.followersCount)}
                                  </div>
                                </div>
                                <div>
                                  <div className="text-[11px] text-slate-500">Avg. Reach</div>
                                  <div className="text-sm font-bold">
                                    {formatCompactCount(prof.avgReach)}
                                  </div>
                                </div>
                                <div>
                                  <div className="text-[11px] text-slate-500">Rating</div>
                                  <div className="inline-flex items-center justify-center gap-0.5 text-sm font-bold text-[#D97706]">
                                    <span>{prof.rating.toFixed(1)}</span>
                                    <Star className="h-3.5 w-3.5 fill-current" />
                                  </div>
                                </div>
                              </div>

                              {/* Transparent Starting Rate */}
                              <div className="mt-3.5 rounded-xl border border-[#16A34A]/20 bg-[#16A34A]/5 px-3 py-2 text-xs font-semibold text-[#16A34A]">
                                Transparent pricing: Starting from {formatINR(startingRate)}
                              </div>

                              {/* 2 Clickable Reference Video Thumbnails */}
                              {videos.length > 0 && (
                                <div className="mt-3.5 grid grid-cols-2 gap-2">
                                  {videos.map((vid) => (
                                    <button
                                      key={vid.title}
                                      type="button"
                                      onClick={() =>
                                        setPreviewVideo({
                                          creatorName: creator.name,
                                          title: vid.title,
                                          thumbnail: vid.thumbnail,
                                          url: vid.url,
                                        })
                                      }
                                      className="group relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100 text-left cursor-pointer"
                                    >
                                      <img
                                        src={vid.thumbnail}
                                        alt={vid.title}
                                        className="h-20 w-full object-cover transition group-hover:scale-105"
                                      />
                                      <div className="absolute inset-0 flex items-center justify-center bg-[#0F1E36]/35 transition group-hover:bg-[#0F1E36]/50">
                                        <PlayCircle className="h-6 w-6 text-white" />
                                      </div>
                                      <div className="truncate bg-white px-2 py-1 text-[10px] font-semibold text-[#0F1E36]">
                                        {vid.title}
                                      </div>
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>

                            <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-4">
                              <Link
                                href={`/influencers/${creator.id}`}
                                className="flex-1 rounded-xl border border-[#0F1E36]/20 bg-white px-3 py-2 text-center text-xs font-semibold text-[#0F1E36] shadow-xs transition hover:bg-[#F6F7F9]"
                              >
                                View Profile &amp; Rates
                              </Link>
                              <button
                                type="button"
                                onClick={() => {
                                  if (!activeActor) return;
                                  setDirectMessageError(null);
                                  setDirectMessageInput("");
                                  setChatTarget({
                                    brandId: activeActor.id,
                                    influencerId: creator.id,
                                    peerName: creator.name,
                                  });
                                }}
                                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#16A34A] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#15803D] cursor-pointer"
                              >
                                <MessageSquare className="h-3.5 w-3.5" />
                                <span>Chat</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      </ScrollReveal>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Brand's Campaigns */}
            {(!lockMode || activeNav === "campaigns" || activeNav === "discover") && (
              <section id="active-campaigns">
                <h2 className="mb-3 text-lg font-bold tracking-tight">Your Active Campaigns</h2>
                <div className="grid gap-4 md:grid-cols-2">
                  {data.campaigns
                    .filter((c) => c.brandId === activeActor?.id)
                    .map((camp) => (
                      <div
                        key={camp.id}
                        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                              {camp.deliverableType.replace("_", " ")} • {camp.niche}
                            </span>
                            <h3 className="mt-0.5 font-bold text-[#0F1E36]">{camp.title}</h3>
                          </div>
                          <StatusBadge status={camp.status} />
                        </div>
                        <p className="mt-2 text-xs text-slate-600 line-clamp-2">{camp.description}</p>
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
                          <span className="font-semibold text-[#0F1E36]">
                            Max Budget: {formatINR(camp.maxBudget)}
                          </span>
                          <span className="inline-flex items-center gap-1 text-slate-500">
                            <Calendar className="h-3.5 w-3.5" />
                            Due {new Date(camp.deadline).toLocaleDateString("en-IN")}
                          </span>
                        </div>
                      </div>
                    ))}
                </div>
              </section>
            )}
          </>
        ) : null}

        {/* CREATOR MODE: Message Requests + Open Campaigns + Creator Payout Profile */}
        {mode === "CREATOR" && activeActor?.influencerProfile && (() => {
          const pendingCreatorThreads = creatorThreads.filter(
            (t) => t.status === "PENDING"
          );
          return (
          <>
            {pendingCreatorThreads.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold tracking-tight">
                    Brand Message Requests
                  </h2>
                  <p className="text-xs text-slate-500">
                    Accept a business owner&apos;s message request before they can message you directly.
                  </p>
                </div>
                <span className="rounded-full bg-[#F6F7F9] px-3 py-1 text-xs font-semibold text-[#0F1E36]">
                  {pendingCreatorThreads.length} Pending
                </span>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                {pendingCreatorThreads.map((thread) => (
                    <div
                      key={thread.id}
                      className="flex flex-col justify-between rounded-xl border border-slate-200 bg-[#F6F7F9] p-4 text-xs"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#0F1E36]">
                            {thread.brand.name} • {thread.brand.city}
                          </span>
                          <StatusBadge
                            status={
                              thread.status === "ACCEPTED"
                                ? "RELEASED"
                                : thread.status === "DECLINED"
                                  ? "DISPUTED"
                                  : "FUNDED_HELD"
                            }
                            labelOverride={
                              thread.status === "ACCEPTED"
                                ? "Accepted"
                                : thread.status === "DECLINED"
                                  ? "Declined"
                                  : "Pending Request"
                            }
                          />
                        </div>
                        <p className="mt-2 rounded-lg bg-white p-2.5 text-slate-700 border border-slate-200">
                          {thread.introMessage}
                        </p>
                      </div>

                      <div className="mt-3 flex items-center justify-end gap-2">
                        {thread.status === "PENDING" && (
                          <>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleRespondMessageRequest(thread.id, "DECLINED")}
                              className="rounded-xl border border-[#DC2626]/30 bg-white px-3 py-1.5 font-semibold text-[#DC2626] hover:bg-[#DC2626]/10 cursor-pointer disabled:opacity-50"
                            >
                              Decline
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleRespondMessageRequest(thread.id, "ACCEPTED")}
                              className="rounded-xl bg-[#16A34A] px-3 py-1.5 font-semibold text-white hover:bg-[#15803D] cursor-pointer disabled:opacity-50"
                            >
                              Accept Request
                            </button>
                          </>
                        )}
                        {thread.status === "ACCEPTED" && (
                          <button
                            type="button"
                            onClick={() => {
                              setDirectMessageError(null);
                              setDirectMessageInput("");
                              setChatTarget({
                                brandId: thread.brandId,
                                influencerId: thread.influencerId,
                                peerName: thread.brand.name,
                              });
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F1E36] px-3 py-1.5 font-semibold text-white hover:bg-[#1A2F52] cursor-pointer"
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                            <span>Open Chat ({thread.messages.length})</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
            </section>
            )}

            <section className="grid gap-6 lg:grid-cols-3">
              <div className="lg:col-span-2 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold tracking-tight">Open Brand Briefs</h2>
                  <span className="text-xs font-medium text-slate-500">
                    Escrow-backed opportunities
                  </span>
                </div>
                <div className="grid gap-4">
                  {data.campaigns.map((camp) => (
                    <div
                      key={camp.id}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <Link
                              href={`/brands/${camp.brand.id}`}
                              className="text-xs font-bold text-[#0F1E36] hover:text-[#16A34A] hover:underline"
                            >
                              {camp.brand.name}
                            </Link>
                            {camp.brand.isVerified && (
                              <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" />
                            )}
                            <span className="text-xs text-slate-400">• {camp.brand.city}</span>
                          </div>
                          <h3 className="mt-1 text-base font-bold">{camp.title}</h3>
                        </div>
                        <StatusBadge status={camp.status} />
                      </div>
                      <p className="mt-2 text-xs text-slate-600">{camp.description}</p>
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs">
                        <div className="flex items-center gap-4">
                          <span className="font-semibold text-[#16A34A]">
                            Budget up to {formatINR(camp.maxBudget)}
                          </span>
                          <span className="text-slate-500">{camp.targetAudience}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="rounded-md bg-[#F6F7F9] px-2 py-1 font-medium text-slate-700">
                            {camp.deliverableType.replace("_", " ")}
                          </span>
                          {activeActor && (
                            <button
                              type="button"
                              onClick={() =>
                                void openMessagesThread({
                                  brandId: camp.brand.id,
                                  influencerId: activeActor.id,
                                  campaignId: camp.id,
                                  skipAutoSend: true,
                                })
                              }
                              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F1E36] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#1A2F52] cursor-pointer"
                            >
                              <MessageSquare className="h-3.5 w-3.5 text-[#16A34A]" />
                              <span>Pitch in Chat</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <aside className="space-y-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-[#0F1E36]">Payout & Tax Profile</h3>
                    <StatusBadge status="VERIFIED" labelOverride="KYC Verified" />
                  </div>
                  <div className="mt-4 space-y-2.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">UPI ID</span>
                      <span className="font-mono font-semibold">
                        {activeActor.influencerProfile.upiId}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Bank Account</span>
                      <span className="font-semibold">
                        {activeActor.influencerProfile.bankAccountMasked}
                      </span>
                    </div>
                    <div className="rounded-xl bg-[#F6F7F9] p-2.5 text-[11px] font-medium text-slate-600">
                      {activeActor.influencerProfile.panTdsDetails}
                    </div>
                    <button
                      type="button"
                      onClick={() => setWithdrawOpen(true)}
                      className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#16A34A] py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#15803D] cursor-pointer"
                    >
                      <span>Withdraw &amp; Monthly Auto-Credit</span>
                    </button>
                  </div>

                  <h4 className="mt-5 text-xs font-bold uppercase tracking-wider text-slate-400">
                    Reference Portfolio
                  </h4>
                  <div className="mt-2 space-y-2">
                    {(activeActor.influencerProfile.referenceVideos ?? []).map((vid) => (
                      <a
                        key={vid.title}
                        href={vid.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between rounded-xl border border-slate-100 p-2.5 text-xs transition hover:bg-[#F6F7F9]"
                      >
                        <span className="inline-flex items-center gap-2 font-medium text-[#0F1E36]">
                          <PlayCircle className="h-4 w-4 text-[#16A34A]" />
                          {vid.title}
                        </span>
                        <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
                      </a>
                    ))}
                  </div>

                  {activeActor.influencerProfile.youtubeHandle && (
                    <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
                      <Video className="h-4 w-4 text-[#DC2626]" />
                      <span>{activeActor.influencerProfile.youtubeHandle}</span>
                    </div>
                  )}
                </div>
              </aside>
            </section>
          </>
          );
        })()}

        {/* ADMIN MODE: Treasury KPIs + Disputes & Privacy Guard Moderation */}
        {mode === "ADMIN" && (
          <>
            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="text-xs font-medium text-slate-500">Total Escrow Held</div>
                <div className="mt-1.5 text-2xl font-bold text-[#D97706]">
                  {formatINR(
                    data.deals
                      .filter((d) => HELD_STATUSES.has(d.status))
                      .reduce((sum, d) => sum + d.totalEscrowAmount, 0)
                  )}
                </div>
                <div className="mt-1 text-[11px] font-semibold text-slate-500">
                  Protected until brand verifies
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="text-xs font-medium text-slate-500">
                  Kaika Revenue (10% Charge)
                </div>
                <div className="mt-1.5 text-2xl font-bold text-[#16A34A]">
                  {formatINR(
                    data.deals
                      .filter((d) => d.status === "RELEASED")
                      .reduce((sum, d) => sum + d.protectionFee, 0)
                  )}
                </div>
                <div className="mt-1 text-[11px] font-semibold text-[#16A34A]">
                  From settled collaborations
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="text-xs font-medium text-slate-500">Open Disputes</div>
                <div className="mt-1.5 text-2xl font-bold text-[#DC2626]">
                  {allDisputes.filter((d) => d.status === "UNDER_REVIEW").length}
                </div>
                <div className="mt-1 text-[11px] font-semibold text-slate-500">
                  Frozen pending Admin review
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="text-xs font-medium text-slate-500">Privacy Guard Blocks</div>
                <div className="mt-1.5 text-2xl font-bold text-[#0F1E36]">
                  {blockedMessages.length}
                </div>
                <div className="mt-1 text-[11px] font-semibold text-slate-500">
                  Off-platform contact attempts
                </div>
              </div>
            </section>

            <section className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-lg font-bold tracking-tight">Escrow Dispute Queue</h2>
                  <StatusBadge status="DISPUTED" labelOverride={`${allDisputes.length} Total`} />
                </div>
                <div className="space-y-4">
                  {allDisputes.map((disp) => (
                    <div
                      key={disp.id}
                      className="rounded-xl border border-slate-200 bg-[#F6F7F9] p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-bold text-[#0F1E36]">
                            {disp.deal.campaign.title}
                          </div>
                          <div className="text-xs text-slate-500">
                            {disp.deal.brand.name} vs {disp.deal.influencer.name} • Escrow{" "}
                            <span className="font-semibold text-[#0F1E36]">
                              {formatINR(disp.deal.totalEscrowAmount)}
                            </span>
                          </div>
                        </div>
                        <StatusBadge status={disp.status} />
                      </div>

                      <p className="mt-2.5 rounded-lg bg-white p-2.5 text-xs text-slate-700 border border-slate-200">
                        <span className="font-semibold text-[#DC2626]">Reason: </span>
                        {disp.reason}
                      </p>

                      <div className="mt-3 space-y-1.5">
                        {(disp.evidenceArtifacts ?? []).map((ev) => (
                          <div
                            key={ev.title}
                            className="flex items-center justify-between text-[11px] text-slate-600"
                          >
                            <span className="font-medium">
                              {ev.title} ({ev.submittedBy})
                            </span>
                            <span className="text-slate-500">{ev.note}</span>
                          </div>
                        ))}
                      </div>

                      {disp.status === "UNDER_REVIEW" && (
                        <div className="mt-4 flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleResolveDispute(disp.id, "RESOLVED_RELEASED")}
                            className="rounded-xl bg-[#16A34A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#15803D] cursor-pointer disabled:opacity-50"
                          >
                            Release to Creator
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleResolveDispute(disp.id, "RESOLVED_REFUNDED")}
                            className="rounded-xl bg-[#0F1E36] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1A2F52] cursor-pointer disabled:opacity-50"
                          >
                            Refund Brand
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-lg font-bold tracking-tight">Privacy Guard Audit Log</h2>
                  <StatusBadge status="BLOCKED" labelOverride="Auto-Blocked" />
                </div>
                <div className="space-y-3">
                  {blockedMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className="rounded-xl border border-[#DC2626]/25 bg-[#DC2626]/5 p-4"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-[#0F1E36]">
                          {msg.sender.name} ({msg.sender.role})
                        </span>
                        <span className="text-[11px] font-semibold text-[#DC2626]">
                          {msg.dealTitle}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs font-mono text-slate-700 line-through">
                        {msg.content}
                      </p>
                      <p className="mt-1.5 text-[11px] font-semibold text-[#DC2626]">
                        {msg.blockReason}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </>
        )}

        {/* SHARED SECTION: Active Deals & Escrow Pipeline (shown in Brand Mode only after See More) */}
        {(!lockMode || mode !== "BRAND" || (showFullDashboard && (activeNav === "messages" || activeNav === "discover"))) && (
          <section id="deals-section">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold tracking-tight">Deals & Escrow Tracker</h2>
                <p className="text-xs text-slate-500">
                  Click any deal to open the Escrow Room, Ambassador Milestones, and Privacy-Guarded Chat.
                </p>
              </div>
              <span className="text-xs font-semibold text-slate-500">
                {visibleDeals.length} Deals
              </span>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {visibleDeals.map((deal) => (
                <div
                  key={deal.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-slate-300 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-[11px] font-bold uppercase tracking-wider text-[#16A34A]">
                          {deal.brand.brandProfile?.brandName || deal.brand.name} →{" "}
                          {deal.influencer.name}
                        </div>
                        <h3 className="mt-0.5 text-base font-bold text-[#0F1E36]">
                          {deal.campaign.title !== deal.deliverableSummary
                            ? deal.campaign.title
                            : `${deal.brand.brandProfile?.brandName || deal.brand.name} Promotion`}
                        </h3>
                      </div>
                      <StatusBadge status={deal.status} />
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl border border-slate-100 bg-[#F6F7F9] p-3 text-xs">
                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          Brand Name
                        </div>
                        <div className="mt-0.5 font-semibold text-[#0F1E36]">
                          {deal.brand.brandProfile?.brandName || deal.brand.name}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          Person Name
                        </div>
                        <div className="mt-0.5 font-semibold text-[#0F1E36]">
                          {deal.brand.brandProfile?.contactName || deal.brand.name}
                        </div>
                      </div>
                      <div className="col-span-2 border-t border-slate-200/70 pt-2">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          Promotion Details
                        </div>
                        <div className="mt-0.5 font-medium text-slate-700">
                          {deal.deliverableSummary}
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-[#F6F7F9] p-3 text-xs">
                      <div>
                        <div className="text-[11px] text-slate-500">Creator Payout</div>
                        <div className="font-bold">{formatINR(deal.baseAmount)}</div>
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-500">Kaika Charge (10%)</div>
                        <div className="font-bold">{formatINR(deal.protectionFee)}</div>
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-500">Total Escrowed</div>
                        <div className="font-bold text-[#0F1E36]">
                          {formatINR(deal.totalEscrowAmount)}
                        </div>
                      </div>
                    </div>

                    {deal.deliveryDeadlineAt && deal.status === "FUNDED_HELD" && (
                      <div className="mt-3 flex items-center justify-between rounded-xl border border-[#D97706]/30 bg-[#D97706]/10 px-3 py-2 text-xs text-[#D97706]">
                        <span className="inline-flex items-center gap-1.5 font-semibold">
                          <Clock className="h-3.5 w-3.5" />
                          72h Delivery Deadline (Auto-Refund if delayed)
                        </span>
                        <span className="font-bold">
                          {formatTimeRemaining(deal.deliveryDeadlineAt)}
                        </span>
                      </div>
                    )}

                    {deal.autoReleaseAt && deal.status === "LIVE_SUBMITTED" && (
                      <div className="mt-3 flex items-center justify-between rounded-xl border border-[#D97706]/30 bg-[#D97706]/10 px-3 py-2 text-xs text-[#D97706]">
                        <span className="inline-flex items-center gap-1.5 font-semibold">
                          <Clock className="h-3.5 w-3.5" />
                          72h Auto-Release Timer
                        </span>
                        <span className="font-bold">{formatTimeRemaining(deal.autoReleaseAt)}</span>
                      </div>
                    )}

                    {deal.milestones.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {deal.milestones.map((ms) => (
                          <StatusBadge
                            key={ms.id}
                            status={ms.status}
                            labelOverride={`${ms.monthLabel.split("•")[0].trim()}: ${formatINR(ms.amount)}`}
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveDealId(deal.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F1E36] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#1A2F52] cursor-pointer"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        <span>Open Deal Room ({deal.messages.length})</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void openMessagesThread({
                            brandId: deal.brandId,
                            influencerId: deal.influencerId,
                            campaignId: deal.campaignId,
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#0F1E36] transition hover:bg-slate-50 cursor-pointer"
                      >
                        <MessageSquare className="h-3.5 w-3.5 text-[#16A34A]" />
                        <span>Messages</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      {mode === "BRAND" && deal.status === "NEGOTIATION" && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setPayDealTarget(deal)}
                          className="rounded-xl bg-[#16A34A] px-3 py-2 text-xs font-semibold text-white hover:bg-[#15803D] cursor-pointer disabled:opacity-50"
                        >
                          Pay ({formatINR(deal.totalEscrowAmount)})
                        </button>
                      )}
                      {mode === "BRAND" &&
                        (deal.status === "LIVE_SUBMITTED" || deal.status === "FUNDED_HELD") && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleDealStatus(deal.id, "DISPUTED")}
                            className="rounded-xl border border-[#DC2626]/30 bg-white px-3 py-2 text-xs font-semibold text-[#DC2626] hover:bg-[#DC2626]/10 cursor-pointer disabled:opacity-50"
                          >
                            Flag Misuse
                          </button>
                        )}
                      {mode === "BRAND" && deal.status === "LIVE_SUBMITTED" && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDealStatus(deal.id, "RELEASED")}
                          className="rounded-xl bg-[#16A34A] px-3 py-2 text-xs font-semibold text-white hover:bg-[#15803D] cursor-pointer disabled:opacity-50"
                        >
                          Approve &amp; Release
                        </button>
                      )}
                      {mode === "ADMIN" &&
                        deal.status !== "RELEASED" &&
                        deal.status !== "REFUNDED" && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleDealStatus(deal.id, "RELEASED")}
                            className="rounded-xl bg-[#16A34A] px-3 py-2 text-xs font-semibold text-white hover:bg-[#15803D] cursor-pointer disabled:opacity-50"
                          >
                            Release Funds
                          </button>
                        )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* DEAL ROOM DRAWER */}
      <ModalDrawer
        open={Boolean(activeDeal)}
        onClose={() => setActiveDealId(null)}
        title={activeDeal?.campaign.title ?? "Deal Room"}
        subtitle={
          activeDeal
            ? `${activeDeal.brand.name} × ${activeDeal.influencer.name} • ${formatINR(activeDeal.totalEscrowAmount)} Escrowed`
            : undefined
        }
        variant="drawer"
      >
        {activeDeal && (
          <div className="space-y-6">
            <div className="flex items-center justify-between rounded-xl bg-[#F6F7F9] p-3.5">
              <div>
                <div className="text-xs text-slate-500">Current Escrow Status</div>
                <div className="mt-1">
                  <StatusBadge status={activeDeal.status} />
                </div>
              </div>
              {activeDeal.submittedPostUrl && (
                <a
                  href={activeDeal.submittedPostUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-[#0F1E36] border border-slate-200 hover:bg-slate-50"
                >
                  <span>View Live Post</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>

            {/* Creator Live Submission Control */}
            {mode === "CREATOR" && activeDeal.status === "FUNDED_HELD" && (
              <div className="rounded-xl border border-[#16A34A]/30 bg-[#16A34A]/5 p-4 space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#16A34A]">
                  <Sparkles className="h-4 w-4" />
                  <span>Submit Live Deliverable URL (Starts 72h Auto-Release Timer)</span>
                </div>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={liveUrlInput}
                    onChange={(e) => setLiveUrlInput(e.target.value)}
                    placeholder="https://instagram.com/reel/..."
                    className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-[#16A34A]"
                  />
                  <button
                    type="button"
                    disabled={busy || !liveUrlInput.trim()}
                    onClick={() =>
                      handleDealStatus(activeDeal.id, "LIVE_SUBMITTED", liveUrlInput.trim())
                    }
                    className="rounded-xl bg-[#16A34A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#15803D] cursor-pointer disabled:opacity-50"
                  >
                    Submit Live
                  </button>
                </div>
              </div>
            )}

            {/* Ambassador Milestones */}
            {activeDeal.milestones.length > 0 && (
              <div>
                <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                  Ambassador Milestones
                </h3>
                <div className="space-y-3">
                  {activeDeal.milestones.map((ms) => (
                    <div
                      key={ms.id}
                      className="rounded-xl border border-slate-200 p-3.5 text-xs space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#0F1E36]">{ms.monthLabel}</span>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">{formatINR(ms.amount)}</span>
                          <StatusBadge status={ms.status} />
                        </div>
                      </div>
                      <ul className="space-y-1 text-slate-600">
                        {(ms.checklistItems ?? []).map((item) => (
                          <li key={item.label} className="flex items-center gap-2">
                            <CheckCircle2
                              className={`h-3.5 w-3.5 ${item.done ? "text-[#16A34A]" : "text-slate-300"
                                }`}
                            />
                            <span className={item.done ? "line-through text-slate-400" : ""}>
                              {item.label}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Privacy-Guarded Chat */}
            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Deal Chat
                </h3>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#16A34A]">
                  <Lock className="h-3 w-3" />
                  Privacy Guard On
                </span>
              </div>

              <div className="space-y-2.5 rounded-xl border border-slate-200 bg-[#F6F7F9] p-3.5 max-h-72 overflow-y-auto">
                {activeDeal.messages.length === 0 ? (
                  <p className="text-center text-xs text-slate-400 py-4">
                    No messages yet. Start the brief discussion below.
                  </p>
                ) : (
                  activeDeal.messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`rounded-xl p-3 text-xs ${msg.isBlocked
                        ? "border border-[#DC2626]/30 bg-[#DC2626]/10 text-[#DC2626]"
                        : "border border-slate-200 bg-white text-[#0F1E36]"
                        }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-bold">{msg.sender.name}</span>
                        <span className="text-[10px] opacity-70">
                          {new Date(msg.createdAt).toLocaleTimeString("en-IN", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                      {msg.isBlocked ? (
                        <div>
                          <div className="flex items-center gap-1.5 font-semibold">
                            <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                            <span>Message Blocked by Privacy Guard</span>
                          </div>
                          <p className="mt-1 text-[11px]">{msg.blockReason}</p>
                        </div>
                      ) : (
                        <p className="text-slate-700">{msg.content}</p>
                      )}
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleSendMessage} className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Write a message..."
                  className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-[#0F1E36]"
                />
                <button
                  type="submit"
                  disabled={busy || !chatInput.trim()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#16A34A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#15803D] cursor-pointer disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Send</span>
                </button>
              </form>
            </div>
          </div>
        )}
      </ModalDrawer>

      {/* PROPOSE DEAL MODAL */}
      <ModalDrawer
        open={Boolean(proposeCreator)}
        onClose={() => setProposeCreator(null)}
        title={`Propose Deal to ${proposeCreator?.name ?? ""}`}
        subtitle="Funds are locked in Kaika Escrow and released only upon deliverable approval or 72h timer."
        variant="modal"
      >
        <form onSubmit={handleCreateProposal} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-[#0F1E36] mb-1">Campaign Brief</label>
            <select
              value={proposalCampaignId}
              onChange={(e) => setProposalCampaignId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 outline-none focus:border-[#0F1E36]"
            >
              {data.campaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title} ({c.deliverableType})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-[#0F1E36] mb-1">
              Deliverable Summary
            </label>
            <input
              type="text"
              required
              value={proposalSummary}
              onChange={(e) => setProposalSummary(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 outline-none focus:border-[#0F1E36]"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#0F1E36] mb-1">
              Base Creator Payout (₹)
            </label>
            <input
              type="number"
              min={1000}
              required
              value={proposalAmount}
              onChange={(e) => setProposalAmount(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 outline-none focus:border-[#0F1E36]"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              +5% Kaika Escrow Protection Fee:{" "}
              <span className="font-semibold text-[#0F1E36]">
                {formatINR(Math.round(Number(proposalAmount || 0) * 0.05))}
              </span>{" "}
              • Total:{" "}
              <span className="font-bold text-[#16A34A]">
                {formatINR(Math.round(Number(proposalAmount || 0) * 1.05))}
              </span>
            </p>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setProposeCreator(null)}
              className="rounded-xl border border-slate-300 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl bg-[#16A34A] px-4 py-2 font-semibold text-white hover:bg-[#15803D] cursor-pointer disabled:opacity-50"
            >
              Send Proposal
            </button>
          </div>
        </form>
      </ModalDrawer>

      {/* WALLET LEDGER MODAL */}
      <ModalDrawer
        open={walletOpen}
        onClose={() => setWalletOpen(false)}
        title="Kaika Escrow & Wallet Ledger"
        subtitle={`Active Account: ${activeActor?.name ?? ""}`}
        variant="modal"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-[#16A34A]/25 bg-[#16A34A]/10 p-4">
              <div className="text-xs font-medium text-[#16A34A]">Available Balance</div>
              <div className="mt-1 text-xl font-bold text-[#0F1E36]">
                {formatINR(wallet.availableBalance)}
              </div>
            </div>
            <div className="rounded-xl border border-[#D97706]/25 bg-[#D97706]/10 p-4">
              <div className="text-xs font-medium text-[#D97706]">Held in Escrow</div>
              <div className="mt-1 text-xl font-bold text-[#0F1E36]">
                {formatINR(wallet.heldBalance)}
              </div>
            </div>
          </div>

          {mode === "CREATOR" && (
            <button
              type="button"
              onClick={() => {
                setWalletOpen(false);
                setWithdrawOpen(true);
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#16A34A] py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#15803D] cursor-pointer"
            >
              <span>Withdraw Funds / Set Monthly Auto-Credit</span>
            </button>
          )}

          <div>
            <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
              Active Escrow Commitments
            </h4>
            <div className="space-y-2">
              {visibleDeals
                .filter((d) => HELD_STATUSES.has(d.status))
                .map((d) => (
                  <div
                    key={d.id}
                    className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-[#0F1E36]">{d.campaign.title}</div>
                      <div className="text-slate-500">
                        {d.brand.name} → {d.influencer.name}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold">{formatINR(d.totalEscrowAmount)}</div>
                      <StatusBadge status={d.status} className="mt-1" />
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </ModalDrawer>

      {/* CREATOR DIRECT MESSAGE / REQUEST DRAWER */}
      <ModalDrawer
        open={Boolean(chatTarget)}
        onClose={() => setChatTarget(null)}
        title={`Message ${chatTarget?.peerName ?? ""}`}
        subtitle={
          activeDirectThread?.status === "ACCEPTED"
            ? "Request accepted • Privacy Guard active"
            : activeDirectThread?.status === "PENDING"
              ? "Message Request Pending Creator Approval"
              : activeDirectThread?.status === "DECLINED"
                ? "Message Request Declined"
                : "Send a Message Request to start chatting"
        }
        variant="drawer"
      >
        {chatTarget && (
          <div className="space-y-4">
            {directMessageError && (
              <div className="rounded-xl border border-[#DC2626]/30 bg-[#DC2626]/10 p-3 text-xs font-semibold text-[#DC2626]">
                {directMessageError}
              </div>
            )}

            {!activeDirectThread ? (
              <form onSubmit={handleSendDirectMessage} className="space-y-4 text-xs">
                <div className="rounded-xl border border-[#D97706]/30 bg-[#D97706]/10 p-3.5 text-[#D97706]">
                  <span className="font-bold">Message Request Rule:</span> Introduce your
                  brand and campaign idea. Once{" "}
                  <span className="font-semibold">{chatTarget.peerName}</span> accepts your
                  request, you can message freely.
                </div>

                <div>
                  <label className="mb-1.5 block font-semibold text-[#0F1E36]">
                    Message Request Note
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={directMessageInput}
                    onChange={(e) => setDirectMessageInput(e.target.value)}
                    placeholder={`Hi ${chatTarget.peerName}, we'd love to collaborate on an upcoming campaign...`}
                    className="w-full rounded-xl border border-slate-300 bg-white p-3 text-xs outline-none focus:border-[#16A34A]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={busy || !directMessageInput.trim()}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#16A34A] px-4 py-2.5 font-semibold text-white hover:bg-[#15803D] cursor-pointer disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Send Message Request</span>
                </button>
              </form>
            ) : activeDirectThread.status === "PENDING" ? (
              <div className="space-y-3 text-xs">
                <div className="rounded-xl border border-[#D97706]/30 bg-[#D97706]/10 p-4 text-[#D97706]">
                  <div className="font-bold">Message Request Sent (Pending Acceptance)</div>
                  <p className="mt-1">
                    You can send additional messages once {chatTarget.peerName} accepts your
                    request.
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-[#F6F7F9] p-3.5">
                  <div className="text-[11px] font-semibold text-slate-500">
                    Your Request Note
                  </div>
                  <p className="mt-1 text-slate-700">{activeDirectThread.introMessage}</p>
                </div>
              </div>
            ) : activeDirectThread.status === "DECLINED" ? (
              <div className="rounded-xl border border-[#DC2626]/30 bg-[#DC2626]/10 p-4 text-xs text-[#DC2626]">
                <div className="font-bold">Message Request Declined</div>
                <p className="mt-1">
                  {chatTarget.peerName} declined this message request.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="space-y-2.5 rounded-xl border border-slate-200 bg-[#F6F7F9] p-3.5 max-h-96 overflow-y-auto">
                  {activeDirectThread.messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`rounded-xl p-3 text-xs ${msg.isBlocked
                        ? "border border-[#DC2626]/30 bg-[#DC2626]/10 text-[#DC2626]"
                        : "border border-slate-200 bg-white text-[#0F1E36]"
                        }`}
                    >
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <span className="font-bold">{msg.sender.name}</span>
                        <span className="text-[10px] opacity-70">
                          {new Date(msg.createdAt).toLocaleTimeString("en-IN", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                      {msg.isBlocked ? (
                        <div>
                          <div className="flex items-center gap-1.5 font-semibold">
                            <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                            <span>Message Blocked by Privacy Guard</span>
                          </div>
                          <p className="mt-1 text-[11px]">{msg.blockReason}</p>
                        </div>
                      ) : (
                        <p className="text-slate-700">{msg.content}</p>
                      )}
                    </div>
                  ))}
                </div>

                <form onSubmit={handleSendDirectMessage} className="flex gap-2">
                  <input
                    type="text"
                    value={directMessageInput}
                    onChange={(e) => setDirectMessageInput(e.target.value)}
                    placeholder="Write a message..."
                    className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-[#0F1E36]"
                  />
                  <button
                    type="submit"
                    disabled={busy || !directMessageInput.trim()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#16A34A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#15803D] cursor-pointer disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Send</span>
                  </button>
                </form>
              </div>
            )}
          </div>
        )}
      </ModalDrawer>

      {/* VIDEO PREVIEW MODAL */}
      <ModalDrawer
        open={Boolean(previewVideo)}
        onClose={() => setPreviewVideo(null)}
        title={previewVideo?.title ?? "Reference Video"}
        subtitle={previewVideo ? `By ${previewVideo.creatorName}` : undefined}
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
                Reference portfolio clip for <span className="font-semibold text-[#0F1E36]">{previewVideo.creatorName}</span>
              </span>
              <a
                href={previewVideo.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#16A34A] px-4 py-2 font-semibold text-white hover:bg-[#15803D]"
              >
                <span>Open Full Video</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        )}
      </ModalDrawer>

      {/* CREATOR PROFILE & RATES MODAL */}
      <ModalDrawer
        open={Boolean(profileCreator)}
        onClose={() => setProfileCreator(null)}
        title={profileCreator?.name ?? "Creator Profile"}
        subtitle={
          profileCreator?.influencerProfile
            ? `${profileCreator.influencerProfile.niche} • ${profileCreator.city}`
            : undefined
        }
        variant="modal"
      >
        {profileCreator && profileCreator.influencerProfile && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#F6F7F9] p-3 text-center">
              <div>
                <div className="text-[11px] text-slate-500">Followers</div>
                <div className="text-sm font-bold">
                  {formatCompactCount(profileCreator.influencerProfile.followersCount)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Avg. Reach</div>
                <div className="text-sm font-bold">
                  {formatCompactCount(profileCreator.influencerProfile.avgReach)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Completed Deals</div>
                <div className="text-sm font-bold">
                  {profileCreator.influencerProfile.completedDealsCount}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 p-4 space-y-2">
              <div className="font-bold text-[#0F1E36]">Transparent Rate Card</div>
              <div className="flex justify-between text-slate-600">
                <span>Story Package</span>
                <span className="font-semibold text-[#0F1E36]">
                  {formatINR(profileCreator.influencerProfile.storyRate)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Dedicated Reel</span>
                <span className="font-semibold text-[#0F1E36]">
                  {formatINR(profileCreator.influencerProfile.reelRate)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Brand Ambassador (Monthly)</span>
                <span className="font-semibold text-[#0F1E36]">
                  {formatINR(profileCreator.influencerProfile.ambassadorMonthlyRate)}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  const target = profileCreator;
                  setProfileCreator(null);
                  setProposeCreator(target);
                  setProposalAmount(String(target.influencerProfile?.reelRate ?? 15000));
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#16A34A] px-4 py-2 font-semibold text-white hover:bg-[#15803D] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Propose Deal</span>
              </button>
            </div>
          </div>
        )}
      </ModalDrawer>

      {payDealTarget && (
        <PaymentGatewayModal
          key={payDealTarget.id}
          open={true}
          onClose={() => setPayDealTarget(null)}
          creatorName={payDealTarget.influencer.name}
          initialPromoType={payDealTarget.deliverableSummary}
          initialRate={payDealTarget.baseAmount}
          walletBalance={wallet.availableBalance}
          onPaymentSuccess={async (result: PaymentGatewayResult) => {
            const res = await fetch("/api/deals", {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                dealId: payDealTarget.id,
                status: "FUNDED_HELD",
                baseAmount: result.totalBase,
                deliverableSummary: result.summaryLabel,
                useWallet: Boolean(result.usedWallet),
              }),
            });
            if (res.ok) {
              setPayDealTarget(null);
              await refreshMarketplace();
            }
          }}
        />
      )}

      {mode === "CREATOR" && activeActor?.influencerProfile && (
        <WithdrawGatewayModal
          open={withdrawOpen}
          onClose={() => setWithdrawOpen(false)}
          availableBalance={wallet.availableBalance}
          defaultUpiId={activeActor.influencerProfile.upiId}
          defaultBankMasked={activeActor.influencerProfile.bankAccountMasked}
          onWithdrawSuccess={async () => {
            await refreshMarketplace();
          }}
        />
      )}

      {/* Fixed Bottom-Right Instagram-Style Messages Pill (Brand & Creator) */}
      {(mode === "BRAND" || mode === "CREATOR") && (
        <Link
          href="/messages"
          className="fixed bottom-6 right-6 z-40 inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-[#0F1E36] px-5 py-3 text-sm font-semibold text-white shadow-xl transition-all duration-200 hover:bg-[#1A2F52] hover:shadow-2xl active:scale-95"
        >
          <Send className="h-4 w-4 text-white" />
          <span>Messages</span>
          {liveUnreadCount > 0 && (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#16A34A] px-1.5 text-[11px] font-bold text-white">
              {liveUnreadCount > 99 ? "99+" : liveUnreadCount}
            </span>
          )}
        </Link>
      )}
    </div>
  );
}

