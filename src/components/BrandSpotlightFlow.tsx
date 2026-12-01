"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  Crown,
  Eye,
  Heart,
  PlayCircle,
  Star,
  Users,
} from "lucide-react";
import type { MarketplaceUser } from "@/components/KaikaDashboard";
import { formatCompactCount, formatINR } from "@/lib/format";

function useCountUp(target: number, active: boolean, durationMs = 1100, decimals = 0) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!active) return;
    let rafId = 0;
    const start = performance.now();

    const step = (now: number) => {
      const progress = Math.min((now - start) / durationMs, 1);
      // easeOutCubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = target * eased;
      setValue(decimals > 0 ? Number(current.toFixed(decimals)) : Math.round(current));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [target, active, durationMs, decimals]);

  return value;
}

interface CreatorStageProps {
  creator: MarketplaceUser;
  rank: number;
  isEven: boolean;
  onRevealed: (rank: number) => void;
  onPreviewSample: (sample: {
    creatorName: string;
    title: string;
    thumbnail: string;
    url: string;
  }) => void;
}

function CreatorSpotlightStage({
  creator,
  rank,
  isEven,
  onRevealed,
  onPreviewSample,
}: CreatorStageProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setRevealed(true);
            onRevealed(rank);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.4 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [rank, onRevealed]);

  const prof = creator.influencerProfile;
  const followers = prof?.followersCount ?? 0;
  const avgReach = prof?.avgReach ?? 0;
  const engagementRate =
    followers > 0 ? Number(((avgReach / followers) * 18.5).toFixed(1)) : 4.8;

  const animatedFollowers = useCountUp(followers, revealed, 1200, 0);
  const animatedEngagement = useCountUp(engagementRate, revealed, 1100, 1);
  const animatedViews = useCountUp(avgReach, revealed, 1250, 0);

  if (!prof) return null;

  const firstSample = prof.referenceVideos?.[0];
  const slideOrigin = isEven ? "translate-x-14" : "-translate-x-14";

  const portraitCard = (
    <div
      className={`transform transition-all duration-700 ease-out ${
        revealed
          ? "opacity-100 translate-x-0 scale-100"
          : `opacity-0 ${slideOrigin} scale-95`
      }`}
    >
      <div className="relative overflow-hidden rounded-3xl border-2 border-[#D97706]/50 bg-[#0F1E36] p-6 text-white shadow-2xl ring-4 ring-[#D97706]/10">
        {/* Subtle spotlight glow */}
        <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-[#16A34A]/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-12 -left-12 h-44 w-44 rounded-full bg-[#D97706]/20 blur-3xl" />

        <div className="relative flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D97706]/40 bg-[#D97706]/20 px-3 py-1 text-xs font-bold text-amber-300">
            <Crown className="h-3.5 w-3.5" />
            <span>#{rank} Featured Creator</span>
          </span>
          {creator.isVerified && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#16A34A]/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Verified</span>
            </span>
          )}
        </div>

        <div className="relative mt-6 flex items-center gap-4">
          {creator.avatarUrl ? (
            <img
              src={creator.avatarUrl}
              alt={creator.name}
              className="h-24 w-24 rounded-2xl border-2 border-[#D97706] object-cover shadow-lg"
            />
          ) : (
            <div className="flex h-24 w-24 items-center justify-center rounded-2xl border-2 border-[#D97706] bg-white/10 text-2xl font-bold text-white">
              {creator.name
                .split(" ")
                .map((p) => p[0])
                .join("")
                .slice(0, 2)
                .toUpperCase()}
            </div>
          )}

          <div>
            <h3 className="text-2xl font-bold tracking-tight">{creator.name}</h3>
            <p className="mt-0.5 text-sm text-emerald-300 font-medium">{prof.niche}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <span className="rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-semibold">
                {creator.city}
              </span>
              {prof.languages.map((lang) => (
                <span
                  key={lang}
                  className="rounded-md bg-white/10 px-2 py-0.5 text-[11px] text-slate-200"
                >
                  {lang}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="relative mt-6 grid grid-cols-3 gap-2 rounded-2xl border border-white/10 bg-white/5 p-3.5 text-center text-xs">
          <div>
            <div className="text-slate-300">Rating</div>
            <div className="mt-0.5 inline-flex items-center gap-1 font-bold text-amber-300">
              <span>{prof.rating.toFixed(1)}</span>
              <Star className="h-3.5 w-3.5 fill-current" />
            </div>
          </div>
          <div>
            <div className="text-slate-300">Deals Done</div>
            <div className="mt-0.5 font-bold text-white">{prof.completedDealsCount}</div>
          </div>
          <div>
            <div className="text-slate-300">Starting At</div>
            <div className="mt-0.5 font-bold text-emerald-300">
              {formatINR(Math.min(prof.storyRate, prof.reelRate))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const storyAndKpis = (
    <div className="space-y-6">
      {/* Creator Bio & Niche (150ms delay) */}
      <div
        style={{ transitionDelay: "150ms" }}
        className={`transform transition-all duration-700 ease-out ${
          revealed ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
        }`}
      >
        <div className="text-xs font-bold uppercase tracking-widest text-[#16A34A]">
          Spotlight #{rank} • {prof.niche}
        </div>
        <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#0F1E36] sm:text-3xl">
          High-converting storytelling for {creator.city} &amp; Pan-India audiences
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          {creator.name} delivers authentic short-form Reels, interactive Stories, and
          long-term brand advocacy in {prof.languages.join(", ")} with{" "}
          <span className="font-semibold text-[#0F1E36]">
            {prof.completedDealsCount} verified collaborations
          </span>{" "}
          protected by Kaika Business Escrow.
        </p>
      </div>

      {/* 3 KPI Metric Cards (300ms, 410ms, 520ms stagger) */}
      <div className="grid grid-cols-3 gap-3">
        <div
          style={{ transitionDelay: "300ms" }}
          className={`transform rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-all duration-600 ease-out ${
            revealed ? "opacity-100 translate-y-0 scale-100" : "opacity-0 translate-y-6 scale-95"
          }`}
        >
          <Users className="h-4 w-4 text-[#0F1E36]" />
          <div className="mt-2 text-xl font-bold text-[#0F1E36]">
            {formatCompactCount(animatedFollowers)}
          </div>
          <div className="text-[11px] font-medium text-slate-500">Followers</div>
        </div>

        <div
          style={{ transitionDelay: "410ms" }}
          className={`transform rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-all duration-600 ease-out ${
            revealed ? "opacity-100 translate-y-0 scale-100" : "opacity-0 translate-y-6 scale-95"
          }`}
        >
          <Heart className="h-4 w-4 text-[#16A34A]" />
          <div className="mt-2 text-xl font-bold text-[#16A34A]">
            {animatedEngagement}%
          </div>
          <div className="text-[11px] font-medium text-slate-500">Engagement Rate</div>
        </div>

        <div
          style={{ transitionDelay: "520ms" }}
          className={`transform rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-all duration-600 ease-out ${
            revealed ? "opacity-100 translate-y-0 scale-100" : "opacity-0 translate-y-6 scale-95"
          }`}
        >
          <Eye className="h-4 w-4 text-[#D97706]" />
          <div className="mt-2 text-xl font-bold text-[#0F1E36]">
            {formatCompactCount(animatedViews)}
          </div>
          <div className="text-[11px] font-medium text-slate-500">Avg. Views</div>
        </div>
      </div>

      {/* Action Buttons (600ms delay) */}
      <div
        style={{ transitionDelay: "600ms" }}
        className={`flex flex-wrap items-center gap-3 transform transition-all duration-700 ease-out ${
          revealed ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
        }`}
      >
        <Link
          href={`/influencers/${creator.id}`}
          className="inline-flex items-center gap-2 rounded-xl bg-[#16A34A] px-5 py-3 text-xs font-semibold text-white shadow-sm transition hover:bg-[#15803D]"
        >
          <span>View Rate Card &amp; Packages</span>
          <ArrowRight className="h-4 w-4" />
        </Link>

        {firstSample && (
          <button
            type="button"
            onClick={() =>
              onPreviewSample({
                creatorName: creator.name,
                title: firstSample.title,
                thumbnail: firstSample.thumbnail,
                url: firstSample.url,
              })
            }
            className="inline-flex items-center gap-2 rounded-xl border border-[#0F1E36]/20 bg-white px-5 py-3 text-xs font-semibold text-[#0F1E36] shadow-xs transition hover:bg-slate-50 cursor-pointer"
          >
            <PlayCircle className="h-4 w-4 text-[#16A34A]" />
            <span>Campaign Sample</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div
      ref={stageRef}
      className="min-h-[82vh] flex items-center py-10 border-b border-slate-200/70 last:border-b-0"
    >
      <div className="grid w-full items-center gap-10 lg:grid-cols-12">
        {isEven ? (
          <>
            <div className="lg:col-span-7">{storyAndKpis}</div>
            <div className="lg:col-span-5">{portraitCard}</div>
          </>
        ) : (
          <>
            <div className="lg:col-span-5">{portraitCard}</div>
            <div className="lg:col-span-7">{storyAndKpis}</div>
          </>
        )}
      </div>
    </div>
  );
}

export function BrandSpotlightFlow({
  topThreeCreators,
  onEnterFullDashboard,
  onPreviewSample,
}: {
  topThreeCreators: MarketplaceUser[];
  onEnterFullDashboard: () => void;
  onPreviewSample: (sample: {
    creatorName: string;
    title: string;
    thumbnail: string;
    url: string;
  }) => void;
}) {
  const [revealedRanks, setRevealedRanks] = useState<number[]>([]);
  const [moreVisible, setMoreVisible] = useState(false);

  const spotlightRef = useRef<HTMLDivElement | null>(null);
  const moreRef = useRef<HTMLDivElement | null>(null);

  const handleRevealed = React.useCallback((rank: number) => {
    setRevealedRanks((prev) => (prev.includes(rank) ? prev : [...prev, rank]));
  }, []);

  useEffect(() => {
    const el = moreRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setMoreVisible(true);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.35 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Sticky Section Header with Live Progress Indicator Pill */}
      <div
        ref={spotlightRef}
        className="sticky top-16 z-30 mb-2 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/90 px-5 py-3 backdrop-blur-md shadow-xs"
      >
        <div className="flex items-center gap-2">
          <Crown className="h-4 w-4 text-[#D97706]" />
          <span className="text-sm font-bold text-[#0F1E36]">
            Our Top Three Creators
          </span>
          <span className="hidden text-xs text-slate-500 sm:inline">
            • Scroll to reveal each spotlighted creator
          </span>
        </div>

        <div className="flex items-center gap-2">
          {[1, 2, 3].map((num) => {
            const isDone = revealedRanks.includes(num);
            return (
              <span
                key={num}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold transition ${
                  isDone
                    ? "bg-[#16A34A]/15 text-[#16A34A] border border-[#16A34A]/30"
                    : "bg-slate-100 text-slate-400 border border-slate-200"
                }`}
              >
                #{num} {isDone ? "✓" : ""}
              </span>
            );
          })}
          <ArrowDown className="ml-1 h-3.5 w-3.5 text-slate-400 animate-bounce" />
        </div>
      </div>

      {/* Zigzag Scroll-Triggered Stages */}
      <div>
        {topThreeCreators.map((creator, idx) => (
          <CreatorSpotlightStage
            key={creator.id}
            creator={creator}
            rank={idx + 1}
            isEven={idx % 2 === 1}
            onRevealed={handleRevealed}
            onPreviewSample={onPreviewSample}
          />
        ))}
      </div>

      {/* Scroll-Revealed "More Creators" Button */}
      <div
        ref={moreRef}
        className="min-h-[45vh] flex items-center justify-center py-12"
      >
        <button
          type="button"
          onClick={onEnterFullDashboard}
          className={`inline-flex items-center gap-2 rounded-2xl bg-[#16A34A] px-8 py-4 text-sm font-bold text-white shadow-lg transition-all duration-700 ease-out hover:bg-[#15803D] hover:-translate-y-0.5 cursor-pointer ${
            moreVisible
              ? "opacity-100 scale-100 translate-y-0"
              : "opacity-0 scale-95 translate-y-8"
          }`}
        >
          <span>More Creators</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
