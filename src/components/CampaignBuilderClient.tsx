"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  FileText,
  Lock,
  ShieldAlert,
  ShieldCheck,
  UploadCloud,
  Wallet,
  X,
} from "lucide-react";
import { formatINR } from "@/lib/format";

const CATEGORIES = [
  "Fashion & Lifestyle",
  "Tech & Gadgets",
  "Food",
  "Fitness",
];

const DELIVERABLE_OPTIONS = [
  { id: "STORY", label: "Story", hint: "24h swipe-up sequence" },
  { id: "REEL", label: "Reel", hint: "30–60s vertical video" },
  { id: "BRAND_AMBASSADOR", label: "Brand Ambassador", hint: "Monthly recurring" },
] as const;

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function CampaignBuilderClient({
  brandName,
  availableBalance,
  heldBalance,
  defaultDeadline,
}: {
  brandName: string;
  availableBalance: number;
  heldBalance: number;
  defaultDeadline: string;
}) {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);

  const [title, setTitle] = useState("");
  const [niche, setNiche] = useState("Tech & Gadgets");
  const [description, setDescription] = useState("");

  const [deliverableType, setDeliverableType] = useState<
    "STORY" | "REEL" | "BRAND_AMBASSADOR"
  >("REEL");
  const [deadline, setDeadline] = useState(defaultDeadline);
  const [targetAudience, setTargetAudience] = useState("Metro India • Ages 21-34");
  const [maxBudget, setMaxBudget] = useState("25000");

  const [uploadedFile, setUploadedFile] = useState<{
    name: string;
    sizeLabel: string;
  } | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleFilePicked(file: File | undefined) {
    if (!file) return;
    setUploadedFile({
      name: file.name,
      sizeLabel: formatFileSize(file.size),
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      setStep(1);
      setError("Please complete Campaign Title and Product Description.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          niche,
          description,
          deliverableType,
          deadline,
          targetAudience,
          maxBudget: Number(maxBudget),
          referenceMediaUrl: uploadedFile
            ? `upload://${uploadedFile.name}`
            : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create campaign.");
        return;
      }

      const params = new URLSearchParams({
        niche,
        maxBudget: String(maxBudget),
      });
      router.push(`/discover?${params.toString()}`);
    } catch {
      setError("Network error while saving campaign.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#0F1E36]">
      {/* Header with Wallet Balance & Brand Mode Badge */}
      <header className="bg-[#0F1E36] text-white border-b border-white/10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-6 py-4">
          <div className="flex items-center gap-4">
            <Link
              href="/discover"
              className="inline-flex items-center gap-2 text-xs font-semibold text-slate-200 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Discover</span>
            </Link>
            <span className="h-4 w-px bg-white/20" />
            <span className="text-sm font-bold tracking-tight">Campaign Builder</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold">
              <Wallet className="h-3.5 w-3.5 text-[#16A34A]" />
              <span>
                Wallet: {formatINR(heldBalance)} (Held) • {formatINR(availableBalance)} Avail
              </span>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#16A34A]/40 bg-[#16A34A]/15 px-3 py-1.5 text-xs font-semibold text-emerald-300">
              <Briefcase className="h-3.5 w-3.5" />
              <span>Brand Mode • {brandName}</span>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-12">
          {/* LEFT: Multi-step Campaign Builder Form */}
          <div className="lg:col-span-8">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              {/* Stepper Header */}
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-5">
                <div>
                  <h1 className="text-2xl font-bold tracking-tight text-[#0F1E36]">
                    Create a New Campaign
                  </h1>
                  <p className="mt-1 text-xs text-slate-500">
                    Define your brief, deliverables, and budget to match with vetted creators.
                  </p>
                </div>

                <div className="flex items-center gap-2 rounded-xl bg-[#F6F7F9] p-1 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className={`rounded-lg px-3 py-1.5 transition cursor-pointer ${
                      step === 1
                        ? "bg-[#0F1E36] text-white"
                        : "text-slate-600 hover:text-[#0F1E36]"
                    }`}
                  >
                    1. Campaign Basics
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className={`rounded-lg px-3 py-1.5 transition cursor-pointer ${
                      step === 2
                        ? "bg-[#0F1E36] text-white"
                        : "text-slate-600 hover:text-[#0F1E36]"
                    }`}
                  >
                    2. Deliverables &amp; Timeline
                  </button>
                </div>
              </div>

              {error && (
                <div className="mb-5 rounded-xl border border-[#DC2626]/30 bg-[#DC2626]/10 px-4 py-3 text-xs font-semibold text-[#DC2626]">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-6 text-xs">
                {/* STEP 1: Campaign Basics */}
                <div className={step === 1 ? "space-y-5" : "hidden"}>
                  <div>
                    <label
                      htmlFor="campaign-title"
                      className="mb-1.5 block font-semibold text-[#0F1E36]"
                    >
                      Campaign Title
                    </label>
                    <input
                      id="campaign-title"
                      type="text"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g., Wireless Earbuds Launch Reel"
                      className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2.5 text-sm outline-none focus:border-[#16A34A] focus:bg-white"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="campaign-niche"
                      className="mb-1.5 block font-semibold text-[#0F1E36]"
                    >
                      Niche / Category
                    </label>
                    <select
                      id="campaign-niche"
                      value={niche}
                      onChange={(e) => setNiche(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2.5 text-sm outline-none focus:border-[#16A34A] focus:bg-white"
                    >
                      {CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="campaign-desc"
                      className="mb-1.5 block font-semibold text-[#0F1E36]"
                    >
                      Product Description
                    </label>
                    <textarea
                      id="campaign-desc"
                      rows={5}
                      required
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Describe your product, key talking points, mandatory hashtags, and brand guidelines..."
                      className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] p-3.5 text-sm outline-none focus:border-[#16A34A] focus:bg-white"
                    />
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-100 pt-5">
                    <Link
                      href="/discover"
                      className="rounded-xl border border-slate-300 px-4 py-2.5 font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Cancel
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        if (!title.trim() || !description.trim()) {
                          setError("Please fill in Campaign Title and Product Description.");
                          return;
                        }
                        setError(null);
                        setStep(2);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F1E36] px-5 py-2.5 font-semibold text-white hover:bg-[#1A2F52] cursor-pointer"
                    >
                      <span>Next: Deliverables &amp; Timeline</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* STEP 2: Deliverables & Timeline */}
                <div className={step === 2 ? "space-y-5" : "hidden"}>
                  <div>
                    <label className="mb-2 block font-semibold text-[#0F1E36]">
                      Deliverable Type
                    </label>
                    <div className="grid gap-3 sm:grid-cols-3">
                      {DELIVERABLE_OPTIONS.map((opt) => {
                        const active = deliverableType === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setDeliverableType(opt.id)}
                            className={`rounded-2xl border p-3.5 text-left transition cursor-pointer ${
                              active
                                ? "border-[#16A34A] bg-[#16A34A]/10 ring-2 ring-[#16A34A]/20"
                                : "border-slate-200 bg-[#F6F7F9] hover:border-slate-300"
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-[#0F1E36]">{opt.label}</span>
                              {active && (
                                <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                              )}
                            </div>
                            <div className="mt-1 text-[11px] text-slate-500">
                              {opt.hint}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="campaign-deadline"
                        className="mb-1.5 block font-semibold text-[#0F1E36]"
                      >
                        Expected Deadline
                      </label>
                      <input
                        id="campaign-deadline"
                        type="date"
                        required
                        value={deadline}
                        onChange={(e) => setDeadline(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2.5 outline-none focus:border-[#16A34A] focus:bg-white"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="campaign-budget"
                        className="mb-1.5 block font-semibold text-[#0F1E36]"
                      >
                        Max Budget (₹)
                      </label>
                      <input
                        id="campaign-budget"
                        type="number"
                        min={1000}
                        required
                        value={maxBudget}
                        onChange={(e) => setMaxBudget(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2.5 outline-none focus:border-[#16A34A] focus:bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="campaign-audience"
                      className="mb-1.5 block font-semibold text-[#0F1E36]"
                    >
                      Target Audience
                    </label>
                    <input
                      id="campaign-audience"
                      type="text"
                      required
                      value={targetAudience}
                      onChange={(e) => setTargetAudience(e.target.value)}
                      placeholder="e.g., Metro India • Ages 18-32 • Tech Enthusiasts"
                      className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2.5 outline-none focus:border-[#16A34A] focus:bg-white"
                    />
                  </div>

                  {/* Drag-and-Drop File Uploader */}
                  <div>
                    <label className="mb-1.5 block font-semibold text-[#0F1E36]">
                      Product Image / Reference Media
                    </label>
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDragging(true);
                      }}
                      onDragLeave={() => setIsDragging(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setIsDragging(false);
                        handleFilePicked(e.dataTransfer.files?.[0]);
                      }}
                      className={`rounded-2xl border-2 border-dashed p-6 text-center transition ${
                        isDragging
                          ? "border-[#16A34A] bg-[#16A34A]/10"
                          : "border-slate-300 bg-[#F6F7F9]"
                      }`}
                    >
                      <UploadCloud className="mx-auto h-8 w-8 text-[#16A34A]" />
                      <p className="mt-2 text-xs font-semibold text-[#0F1E36]">
                        Drag &amp; drop product specs or reference media here
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        PDF, PNG, JPG, or MP4 up to 25 MB
                      </p>
                      <label className="mt-3 inline-block rounded-xl border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0F1E36] hover:bg-slate-50 cursor-pointer">
                        <span>Browse File</span>
                        <input
                          type="file"
                          className="hidden"
                          onChange={(e) => handleFilePicked(e.target.files?.[0])}
                        />
                      </label>

                      {uploadedFile && (
                        <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[#16A34A]/30 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F1E36]">
                          <FileText className="h-4 w-4 text-[#16A34A]" />
                          <span>
                            {uploadedFile.name} ({uploadedFile.sizeLabel})
                          </span>
                          <button
                            type="button"
                            onClick={() => setUploadedFile(null)}
                            className="text-slate-400 hover:text-[#DC2626] cursor-pointer"
                            aria-label="Remove file"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Footer Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
                    <div className="flex items-center gap-2">
                      <Link
                        href="/discover"
                        className="rounded-xl border border-slate-300 px-4 py-2.5 font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Cancel
                      </Link>
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="rounded-xl border border-slate-300 px-4 py-2.5 font-semibold text-[#0F1E36] hover:bg-slate-50 cursor-pointer"
                      >
                        ← Back
                      </button>
                    </div>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#16A34A] px-5 py-2.5 font-semibold text-white shadow-sm transition hover:bg-[#15803D] cursor-pointer disabled:opacity-60"
                    >
                      <span>
                        {submitting
                          ? "Saving Campaign..."
                          : "Next: Find & Match Influencers"}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>

          {/* RIGHT: In-Platform Communication Guidelines Security Callout */}
          <aside className="lg:col-span-4 space-y-4">
            <div className="rounded-3xl border border-[#0F1E36]/15 bg-[#0F1E36] p-6 text-white shadow-sm">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#16A34A]/40 bg-[#16A34A]/15 px-3 py-1 text-xs font-semibold text-emerald-300">
                <ShieldCheck className="h-4 w-4" />
                <span>Security Callout</span>
              </div>
              <h2 className="mt-4 text-lg font-bold tracking-tight">
                In-Platform Communication Guidelines
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">
                Keep all details within the platform to maintain secure payments.
              </p>

              <ul className="mt-5 space-y-3 text-xs text-slate-200">
                <li className="flex items-start gap-2.5">
                  <Lock className="h-4 w-4 shrink-0 text-[#16A34A] mt-0.5" />
                  <span>
                    Escrow funds stay protected until the creator submits the live post URL.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <ShieldAlert className="h-4 w-4 shrink-0 text-[#D97706] mt-0.5" />
                  <span>
                    Sharing phone numbers, personal emails, or UPI IDs off-platform is
                    automatically blocked by Privacy Guard.
                  </span>
                </li>
              </ul>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
