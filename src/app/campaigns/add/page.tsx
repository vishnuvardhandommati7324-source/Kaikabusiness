"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Plus, ShieldCheck } from "lucide-react";

const CATEGORIES = [
  "Fashion & Lifestyle",
  "Tech & Gadgets",
  "Food",
  "Fitness",
];

export default function AddCampaignPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [niche, setNiche] = useState("Fitness");
  const [deliverableType, setDeliverableType] = useState<"REEL" | "STORY" | "BRAND_AMBASSADOR">("REEL");
  const [maxBudget, setMaxBudget] = useState("25000");
  const [deadline, setDeadline] = useState("");

  useEffect(() => {
    const d = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
    setDeadline(d.toISOString().split("T")[0]);
  }, []);
  const [targetAudience, setTargetAudience] = useState("Metro India • Ages 21-34");
  const [description, setDescription] = useState("");
  const [referenceMediaUrl, setReferenceMediaUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          niche,
          deliverableType,
          maxBudget: Number(maxBudget),
          deadline,
          targetAudience,
          description,
          referenceMediaUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create campaign.");
        return;
      }
      router.push("/discover");
    } catch {
      setError("Network error while creating campaign.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#0F1E36]">
      <header className="bg-[#0F1E36] text-white border-b border-white/10">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <Link
            href="/discover"
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-200 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Discover</span>
          </Link>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
            <ShieldCheck className="h-4 w-4" />
            <span>Escrow-Protected Brief</span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-10">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          <h1 className="text-2xl font-bold tracking-tight">Post a New Campaign</h1>
          <p className="mt-1 text-xs text-slate-500">
            Publish your campaign brief to verified Indian creators on Kaika Business.
          </p>

          {error && (
            <div className="mt-4 rounded-xl border border-[#DC2626]/30 bg-[#DC2626]/10 px-4 py-3 text-xs font-semibold text-[#DC2626]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5 text-xs">
            <div>
              <label className="mb-1.5 block font-semibold">Campaign Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Monsoon Cold Brew Launch Reel"
                className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2.5 outline-none focus:border-[#16A34A] focus:bg-white"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block font-semibold">Category</label>
                <select
                  value={niche}
                  onChange={(e) => setNiche(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2.5 outline-none focus:border-[#16A34A] focus:bg-white"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block font-semibold">Deliverable Type</label>
                <select
                  value={deliverableType}
                  onChange={(e) =>
                    setDeliverableType(
                      e.target.value as "REEL" | "STORY" | "BRAND_AMBASSADOR"
                    )
                  }
                  className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2.5 outline-none focus:border-[#16A34A] focus:bg-white"
                >
                  <option value="REEL">Dedicated Reel</option>
                  <option value="STORY">Story Sequence</option>
                  <option value="BRAND_AMBASSADOR">Brand Ambassador</option>
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block font-semibold">Max Budget (₹)</label>
                <input
                  type="number"
                  min={1000}
                  required
                  value={maxBudget}
                  onChange={(e) => setMaxBudget(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2.5 outline-none focus:border-[#16A34A] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1.5 block font-semibold">Submission Deadline</label>
                <input
                  type="date"
                  required
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2.5 outline-none focus:border-[#16A34A] focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block font-semibold">Target Audience</label>
              <input
                type="text"
                required
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2.5 outline-none focus:border-[#16A34A] focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block font-semibold">Brief Description</label>
              <textarea
                rows={4}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe key talking points, brand tags, and deliverables..."
                className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] p-3.5 outline-none focus:border-[#16A34A] focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block font-semibold">
                Reference Media URL (Optional)
              </label>
              <input
                type="url"
                value={referenceMediaUrl}
                onChange={(e) => setReferenceMediaUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2.5 outline-none focus:border-[#16A34A] focus:bg-white"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <Link
                href="/discover"
                className="rounded-xl border border-slate-300 px-4 py-2.5 font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#16A34A] px-5 py-2.5 font-semibold text-white hover:bg-[#15803D] cursor-pointer disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />
                <span>{submitting ? "Publishing..." : "Publish Campaign"}</span>
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
