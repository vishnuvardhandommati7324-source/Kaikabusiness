"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Lock,
  LogOut,
  Plus,
  ShieldCheck,
  Trash2,
  UploadCloud,
} from "lucide-react";

const INFLUENCER_NICHES = [
  "Fashion & Lifestyle",
  "Tech & Gadgets",
  "Food",
  "Fitness",
  "Travel",
  "Beauty",
  "Finance",
];

const BRAND_CATEGORIES = [
  "Food & Cafe",
  "Fashion & Apparel",
  "Fitness & Health",
  "Tech & Gadgets",
  "Beauty & Skincare",
  "Local Retail",
];

const INDIAN_CITIES = [
  "Hyderabad",
  "Mumbai",
  "Bengaluru",
  "Delhi",
  "Chennai",
  "Pune",
  "Kolkata",
  "Kochi",
];

const LANGUAGE_OPTIONS = [
  "Telugu",
  "Hindi",
  "English",
  "Tamil",
  "Malayalam",
  "Kannada",
  "Marathi",
];

interface ProfileRegisterProps {
  mode?: "onboarding" | "edit";
  roleVariant: "influencer" | "brand";
  userEmail: string;
  initialAvatarUrl?: string | null;
  initialInfluencer: {
    displayName: string | null;
    city: string | null;
    niche: string;
    languages: string[];
    instagramHandle: string | null;
    youtubeHandle: string | null;
    followersCount: number;
    avgReach: number;
    storyRate: number;
    reelRate: number;
    ambassadorMonthlyRate: number;
    referenceVideos?: Array<{ title: string; url: string }>;
    upiId: string | null;
    defaultPitchEnabled?: boolean;
    defaultPitchMessage?: string | null;
  } | null;
  initialBrand: {
    contactName: string;
    brandName: string;
    industryCategory: string;
    city: string;
    brandBio: string;
    socialOrWebsiteUrl: string;
    gstNumber: string | null;
  } | null;
}

export function ProfileRegisterClient({
  mode = "onboarding",
  roleVariant,
  userEmail,
  initialAvatarUrl,
  initialInfluencer,
  initialBrand,
}: ProfileRegisterProps) {
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [avatarUrl, setAvatarUrl] = useState(initialAvatarUrl ?? "");

  // Influencer state (isolated to InfluencerProfile only)
  const [displayName, setDisplayName] = useState(initialInfluencer?.displayName ?? "");
  const [infCity, setInfCity] = useState(initialInfluencer?.city ?? "Hyderabad");
  const [niche, setNiche] = useState(initialInfluencer?.niche ?? "Fashion & Lifestyle");
  const [languages, setLanguages] = useState<string[]>(
    initialInfluencer?.languages?.length
      ? initialInfluencer.languages
      : ["English", "Hindi"]
  );
  const [instagramHandle, setInstagramHandle] = useState(
    initialInfluencer?.instagramHandle ?? ""
  );
  const [youtubeHandle, setYoutubeHandle] = useState(
    initialInfluencer?.youtubeHandle ?? ""
  );
  const [followersCount, setFollowersCount] = useState(
    String(initialInfluencer?.followersCount ?? 25000)
  );
  const [avgReach, setAvgReach] = useState(String(initialInfluencer?.avgReach ?? 8500));
  const [storyRate, setStoryRate] = useState(
    String(initialInfluencer?.storyRate ?? 3000)
  );
  const [reelRate, setReelRate] = useState(String(initialInfluencer?.reelRate ?? 8500));
  const [ambassadorMonthlyRate, setAmbassadorMonthlyRate] = useState(
    String(initialInfluencer?.ambassadorMonthlyRate ?? 25000)
  );
  const [upiId, setUpiId] = useState(initialInfluencer?.upiId ?? "");
  const [defaultPitchEnabled, setDefaultPitchEnabled] = useState(
    initialInfluencer?.defaultPitchEnabled ?? true
  );
  const [defaultPitchMessage, setDefaultPitchMessage] = useState(
    initialInfluencer?.defaultPitchMessage ?? ""
  );
  const [referenceVideos, setReferenceVideos] = useState<
    Array<{ title: string; url: string }>
  >(
    initialInfluencer?.referenceVideos?.length
      ? initialInfluencer.referenceVideos.map((v) => ({ title: v.title, url: v.url }))
      : [{ title: "", url: "" }]
  );

  // Brand state (isolated to BrandProfile only)
  const [contactName, setContactName] = useState(initialBrand?.contactName ?? "");
  const [brandName, setBrandName] = useState(initialBrand?.brandName ?? "");
  const [industryCategory, setIndustryCategory] = useState(
    initialBrand?.industryCategory ?? "Food & Cafe"
  );
  const [brandCity, setBrandCity] = useState(initialBrand?.city ?? "Bengaluru");
  const [brandBio, setBrandBio] = useState(initialBrand?.brandBio ?? "");
  const [socialOrWebsiteUrl, setSocialOrWebsiteUrl] = useState(
    initialBrand?.socialOrWebsiteUrl ?? ""
  );
  const [gstNumber, setGstNumber] = useState(initialBrand?.gstNumber ?? "");

  function toggleLanguage(lang: string) {
    setLanguages((prev) =>
      prev.includes(lang) ? prev.filter((l) => l !== lang) : [...prev, lang]
    );
  }

  function handleAvatarUpload(file: File | undefined) {
    if (!file) return;
    if (file.size > 1024 * 1024) {
      setFormError("Profile picture must be under 1 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAvatarUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    setFieldErrors({});

    const payload =
      roleVariant === "influencer"
        ? {
            role: "INFLUENCER" as const,
            displayName,
            city: infCity,
            avatarUrl: avatarUrl || undefined,
            niche,
            languages,
            instagramHandle,
            youtubeHandle,
            followersCount: Number(followersCount),
            avgReach: Number(avgReach),
            storyRate: Number(storyRate),
            reelRate: Number(reelRate),
            ambassadorMonthlyRate: Number(ambassadorMonthlyRate),
            referenceVideos: referenceVideos.filter(
              (v) => v.title.trim() && v.url.trim()
            ),
            upiId,
            defaultPitchEnabled,
            defaultPitchMessage,
          }
        : {
            role: "BRAND" as const,
            contactName,
            brandName,
            industryCategory,
            city: brandCity,
            avatarUrl: avatarUrl || undefined,
            brandBio,
            socialOrWebsiteUrl,
            gstNumber,
          };

    try {
      const res = await fetch("/api/onboarding/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();

      if (!res.ok) {
        setFormError(json.error || "Please check your details and try again.");
        setFieldErrors(json.fieldErrors ?? {});
        return;
      }

      setToast("Profile saved! Welcome to Kaika Business");
      setTimeout(() => {
        window.location.assign(json.redirectTo);
      }, 650);
    } catch {
      setFormError("Network error while saving profile.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#0F1E36] pb-16">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed right-6 top-6 z-50 flex items-center gap-2 rounded-2xl bg-[#16A34A] px-5 py-3 text-xs font-bold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4" />
          <span>{toast}</span>
        </div>
      )}

      {/* Top Header */}
      <header className="bg-[#0F1E36] text-white border-b border-white/10">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-6 py-4">
          <Link
            href={
              mode === "edit"
                ? roleVariant === "brand"
                  ? "/discover"
                  : "/creator/dashboard"
                : "/onboarding"
            }
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-200 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{mode === "edit" ? "Back to Dashboard" : "Change Role"}</span>
          </Link>

          <div className="text-xs font-semibold text-emerald-300">
            {mode === "edit"
              ? "Edit Your Profile"
              : "Step 2 of 2: Complete Your Profile"}
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#16A34A]/40 bg-[#16A34A]/15 px-3 py-1 text-[11px] font-semibold text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Privacy Guard Protected</span>
            </div>
            {mode === "edit" && (
              <button
                type="button"
                onClick={async () => {
                  await fetch("/api/auth/logout", { method: "POST" });
                  window.location.assign("/login");
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#DC2626] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Log Out</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 pt-8 sm:px-6">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6 flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-5">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#16A34A]">
                {roleVariant === "influencer"
                  ? "Creator Studio Registration"
                  : "Business Owner Registration"}
              </span>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0F1E36]">
                {roleVariant === "influencer"
                  ? "Build Your Creator Rate Card & Profile"
                  : "Set Up Your Brand Profile"}
              </h1>
              <p className="mt-1 text-xs text-slate-500">
                Signed in as <span className="font-semibold text-[#0F1E36]">{userEmail}</span>
              </p>
            </div>

            <div className="flex items-center gap-1.5 rounded-xl bg-[#F6F7F9] px-3 py-2 text-[11px] text-slate-600">
              <Lock className="h-3.5 w-3.5 text-[#16A34A] shrink-0" />
              <span>Direct contact info stays hidden from public listings.</span>
            </div>
          </div>

          {formError && (
            <div className="mb-5 rounded-xl border border-[#DC2626]/30 bg-[#DC2626]/10 px-4 py-3 text-xs font-semibold text-[#DC2626]">
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6 text-xs">
            {/* Profile Picture Uploader */}
            <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-slate-200 bg-[#F6F7F9] p-4">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt="Profile preview"
                  className="h-16 w-16 rounded-full border-2 border-[#16A34A] object-cover bg-white"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-full border border-slate-300 bg-[#0F1E36] text-base font-bold text-white">
                  {(roleVariant === "influencer" ? displayName : brandName || contactName || "K")
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
              )}

              <div className="flex-1 min-w-[200px] space-y-2">
                <div className="font-semibold text-[#0F1E36]">
                  Profile Picture / Logo
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-semibold text-[#0F1E36] hover:bg-slate-50 cursor-pointer">
                    <UploadCloud className="h-3.5 w-3.5 text-[#16A34A]" />
                    <span>Upload Photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleAvatarUpload(e.target.files?.[0])}
                    />
                  </label>
                  <input
                    type="url"
                    value={avatarUrl.startsWith("data:") ? "" : avatarUrl}
                    onChange={(e) => setAvatarUrl(e.target.value)}
                    placeholder="Or paste image URL (https://...)"
                    className="flex-1 min-w-[160px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 outline-none focus:border-[#16A34A]"
                  />
                </div>
              </div>
            </div>

            {roleVariant === "influencer" ? (
              <>
                {/* Basic Identity */}
                <div className="space-y-4">
                  <h2 className="text-sm font-bold text-[#0F1E36]">1. Basic Identity</h2>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-semibold">
                        Full Name / Creator Name
                      </label>
                      <input
                        type="text"
                        required
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2.5 outline-none focus:border-[#16A34A] focus:bg-white"
                      />
                      {fieldErrors.displayName && (
                        <p className="mt-1 text-[11px] text-[#DC2626]">
                          {fieldErrors.displayName}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="mb-1 block font-semibold">City</label>
                      <input
                        list="indian-cities-list"
                        required
                        value={infCity}
                        onChange={(e) => setInfCity(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2.5 outline-none focus:border-[#16A34A] focus:bg-white"
                      />
                      <datalist id="indian-cities-list">
                        {INDIAN_CITIES.map((c) => (
                          <option key={c} value={c} />
                        ))}
                      </datalist>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block font-semibold">Primary Niche</label>
                    <select
                      value={niche}
                      onChange={(e) => setNiche(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2.5 outline-none focus:border-[#16A34A] focus:bg-white"
                    >
                      {INFLUENCER_NICHES.map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block font-semibold">Languages Spoken</label>
                    <div className="flex flex-wrap gap-2">
                      {LANGUAGE_OPTIONS.map((lang) => {
                        const active = languages.includes(lang);
                        return (
                          <button
                            key={lang}
                            type="button"
                            onClick={() => toggleLanguage(lang)}
                            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                              active
                                ? "bg-[#0F1E36] text-white"
                                : "border border-slate-300 bg-[#F6F7F9] text-slate-600 hover:bg-slate-200"
                            }`}
                          >
                            {lang}
                          </button>
                        );
                      })}
                    </div>
                    {fieldErrors.languages && (
                      <p className="mt-1 text-[11px] text-[#DC2626]">
                        {fieldErrors.languages}
                      </p>
                    )}
                  </div>
                </div>

                {/* Social & Reach Metrics */}
                <div className="space-y-4 border-t border-slate-100 pt-5">
                  <h2 className="text-sm font-bold text-[#0F1E36]">
                    2. Social &amp; Reach Metrics
                  </h2>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-semibold">Instagram Handle</label>
                      <input
                        type="text"
                        required
                        value={instagramHandle}
                        onChange={(e) => setInstagramHandle(e.target.value)}
                        placeholder="@username"
                        className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2.5 outline-none focus:border-[#16A34A] focus:bg-white"
                      />
                      {fieldErrors.instagramHandle && (
                        <p className="mt-1 text-[11px] text-[#DC2626]">
                          {fieldErrors.instagramHandle}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="mb-1 block font-semibold">
                        YouTube Channel Handle (Optional)
                      </label>
                      <input
                        type="text"
                        value={youtubeHandle}
                        onChange={(e) => setYoutubeHandle(e.target.value)}
                        placeholder="Channel Name"
                        className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2.5 outline-none focus:border-[#16A34A] focus:bg-white"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block font-semibold">Total Followers Count</label>
                      <input
                        type="number"
                        min={100}
                        required
                        value={followersCount}
                        onChange={(e) => setFollowersCount(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2.5 outline-none focus:border-[#16A34A] focus:bg-white"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block font-semibold">
                        Average Post/Reel Reach
                      </label>
                      <input
                        type="number"
                        min={50}
                        required
                        value={avgReach}
                        onChange={(e) => setAvgReach(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2.5 outline-none focus:border-[#16A34A] focus:bg-white"
                      />
                    </div>
                  </div>
                </div>

                {/* Transparent Ad Rate Card */}
                <div className="space-y-4 border-t border-slate-100 pt-5">
                  <h2 className="text-sm font-bold text-[#0F1E36]">
                    3. Transparent Ad Rate Card (₹)
                  </h2>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block font-semibold">
                        Story Promotion (24h) (₹)
                      </label>
                      <input
                        type="number"
                        min={100}
                        required
                        value={storyRate}
                        onChange={(e) => setStoryRate(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2.5 outline-none focus:border-[#16A34A] focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold">
                        Reels Promotion (1 Video) (₹)
                      </label>
                      <input
                        type="number"
                        min={100}
                        required
                        value={reelRate}
                        onChange={(e) => setReelRate(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2.5 outline-none focus:border-[#16A34A] focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold">
                        Brand Ambassador (Monthly) (₹)
                      </label>
                      <input
                        type="number"
                        min={500}
                        required
                        value={ambassadorMonthlyRate}
                        onChange={(e) => setAmbassadorMonthlyRate(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2.5 outline-none focus:border-[#16A34A] focus:bg-white"
                      />
                    </div>
                  </div>
                </div>

                {/* Portfolio & Payouts */}
                <div className="space-y-4 border-t border-slate-100 pt-5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-[#0F1E36]">
                      4. Portfolio &amp; Payouts
                    </h2>
                    {referenceVideos.length < 3 && (
                      <button
                        type="button"
                        onClick={() =>
                          setReferenceVideos((prev) => [...prev, { title: "", url: "" }])
                        }
                        className="inline-flex items-center gap-1 font-semibold text-[#16A34A] hover:underline cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Add Video ({referenceVideos.length}/3)</span>
                      </button>
                    )}
                  </div>

                  <div className="space-y-2.5">
                    {referenceVideos.map((vid, idx) => (
                      <div key={idx} className="grid gap-2 sm:grid-cols-12 items-center">
                        <input
                          type="text"
                          value={vid.title}
                          onChange={(e) => {
                            const next = [...referenceVideos];
                            next[idx].title = e.target.value;
                            setReferenceVideos(next);
                          }}
                          placeholder={`Video #${idx + 1} Title (e.g., Traditional Wear Haul)`}
                          className="sm:col-span-5 rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 py-2 outline-none focus:border-[#16A34A] focus:bg-white"
                        />
                        <input
                          type="url"
                          value={vid.url}
                          onChange={(e) => {
                            const next = [...referenceVideos];
                            next[idx].url = e.target.value;
                            setReferenceVideos(next);
                          }}
                          placeholder="https://instagram.com/reel/..."
                          className="sm:col-span-6 rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 py-2 outline-none focus:border-[#16A34A] focus:bg-white"
                        />
                        {referenceVideos.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setReferenceVideos((prev) =>
                                prev.filter((_, i) => i !== idx)
                              )
                            }
                            className="sm:col-span-1 flex justify-center text-slate-400 hover:text-[#DC2626] cursor-pointer"
                            aria-label="Remove video"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  <div>
                    <label className="mb-1 block font-semibold">
                      UPI ID for Escrow Withdrawals (Optional)
                    </label>
                    <input
                      type="text"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="name@okhdfc"
                      className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2.5 outline-none focus:border-[#16A34A] focus:bg-white"
                    />
                  </div>

                  {/* Default Pitch Message Settings */}
                  <div className="rounded-2xl border border-slate-200 bg-[#F6F7F9] p-4 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="font-semibold text-[#0F1E36]">
                          Default Pitch Message (Pitch in Chat)
                        </div>
                        <p className="text-[11px] text-slate-500">
                          Pre-fills your intro, promotion offer, and rates in chat without auto-sending.
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={defaultPitchEnabled}
                        onClick={() => setDefaultPitchEnabled((v) => !v)}
                        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                          defaultPitchEnabled ? "bg-[#16A34A]" : "bg-slate-300"
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                            defaultPitchEnabled ? "translate-x-6" : "translate-x-1"
                          }`}
                        />
                      </button>
                    </div>

                    {defaultPitchEnabled && (
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-[#0F1E36]">
                          Custom Default Message (leave blank to auto-generate from your profile &amp; rates)
                        </label>
                        <textarea
                          rows={3}
                          value={defaultPitchMessage}
                          onChange={(e) => setDefaultPitchMessage(e.target.value)}
                          placeholder={`Hi! I am ${displayName || "a creator"}, a ${niche} creator from ${infCity}. I can promote your campaign with a Reel (₹${reelRate || "8500"}) or Story (₹${storyRate || "3000"}). Let's collaborate!`}
                          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-[#16A34A]"
                        />
                      </div>
                    )}
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-5 flex justify-end">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#16A34A] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#15803D] cursor-pointer disabled:opacity-60"
                  >
                    <span>
                      {submitting
                        ? "Saving Profile..."
                        : "Save Profile & Enter Creator Studio →"}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </>
            ) : (
              <>
                {/* Brand & Contact Details */}
                <div className="space-y-4">
                  <h2 className="text-sm font-bold text-[#0F1E36]">
                    1. Brand &amp; Contact Details
                  </h2>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-semibold">Your Full Name</label>
                      <input
                        type="text"
                        required
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2.5 outline-none focus:border-[#16A34A] focus:bg-white"
                      />
                      {fieldErrors.contactName && (
                        <p className="mt-1 text-[11px] text-[#DC2626]">
                          {fieldErrors.contactName}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="mb-1 block font-semibold">
                        Brand / Business Name
                      </label>
                      <input
                        type="text"
                        required
                        value={brandName}
                        onChange={(e) => setBrandName(e.target.value)}
                        placeholder="e.g., Aroma Blends Cafe"
                        className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2.5 outline-none focus:border-[#16A34A] focus:bg-white"
                      />
                      {fieldErrors.brandName && (
                        <p className="mt-1 text-[11px] text-[#DC2626]">
                          {fieldErrors.brandName}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="mb-1 block font-semibold">
                        Industry Category
                      </label>
                      <select
                        value={industryCategory}
                        onChange={(e) => setIndustryCategory(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2.5 outline-none focus:border-[#16A34A] focus:bg-white"
                      >
                        {BRAND_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block font-semibold">City</label>
                      <input
                        list="brand-cities-list"
                        required
                        value={brandCity}
                        onChange={(e) => setBrandCity(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2.5 outline-none focus:border-[#16A34A] focus:bg-white"
                      />
                      <datalist id="brand-cities-list">
                        {INDIAN_CITIES.map((c) => (
                          <option key={c} value={c} />
                        ))}
                      </datalist>
                    </div>
                  </div>
                </div>

                {/* Brand Overview */}
                <div className="space-y-4 border-t border-slate-100 pt-5">
                  <h2 className="text-sm font-bold text-[#0F1E36]">2. Brand Overview</h2>
                  <div>
                    <label className="mb-1 block font-semibold">
                      Short Brand Description / What You Sell
                    </label>
                    <textarea
                      rows={4}
                      required
                      value={brandBio}
                      onChange={(e) => setBrandBio(e.target.value)}
                      placeholder="Describe your products, target customers, and typical campaign goals..."
                      className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] p-3.5 outline-none focus:border-[#16A34A] focus:bg-white"
                    />
                    {fieldErrors.brandBio && (
                      <p className="mt-1 text-[11px] text-[#DC2626]">
                        {fieldErrors.brandBio}
                      </p>
                    )}
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-semibold">
                        Primary Instagram Handle or Website URL
                      </label>
                      <input
                        type="text"
                        required
                        value={socialOrWebsiteUrl}
                        onChange={(e) => setSocialOrWebsiteUrl(e.target.value)}
                        placeholder="https://yourbrand.in or @brand"
                        className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2.5 outline-none focus:border-[#16A34A] focus:bg-white"
                      />
                      {fieldErrors.socialOrWebsiteUrl && (
                        <p className="mt-1 text-[11px] text-[#DC2626]">
                          {fieldErrors.socialOrWebsiteUrl}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="mb-1 block font-semibold">
                        GSTIN (Optional, for tax invoices)
                      </label>
                      <input
                        type="text"
                        value={gstNumber}
                        onChange={(e) => setGstNumber(e.target.value)}
                        placeholder="29ABCDE1234F1Z5"
                        className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2.5 outline-none focus:border-[#16A34A] focus:bg-white"
                      />
                    </div>
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-5 flex justify-end">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#16A34A] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#15803D] cursor-pointer disabled:opacity-60"
                  >
                    <span>
                      {submitting
                        ? "Saving Brand Profile..."
                        : "Save Brand Profile & Launch Portal →"}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </>
            )}
          </form>
        </div>
      </main>
    </div>
  );
}
