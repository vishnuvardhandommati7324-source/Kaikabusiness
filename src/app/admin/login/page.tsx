"use client";

import React, { useState } from "react";
import { ArrowRight, Lock, ShieldCheck } from "lucide-react";

export default function AdminLoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid credentials.");
        return;
      }
      window.location.assign(data.redirectTo || "/admin");
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0F1E36] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-white p-8 shadow-2xl text-[#0F1E36]">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F1E36] text-white">
            <ShieldCheck className="h-5 w-5 text-[#16A34A]" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight">Kaika Trust &amp; Escrow</h1>
            <p className="text-[11px] font-medium text-slate-500">
              Restricted Admin Console
            </p>
          </div>
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-[#DC2626]/30 bg-[#DC2626]/10 px-3.5 py-2.5 text-xs font-semibold text-[#DC2626]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4 text-xs">
          <div>
            <label htmlFor="admin-email" className="mb-1.5 block font-semibold">
              Admin Login ID
            </label>
            <input
              id="admin-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@kaikabusiness.in"
              className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2.5 text-sm outline-none focus:border-[#0F1E36] focus:bg-white"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="mb-1.5 block font-semibold">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="admin-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] py-2.5 pl-10 pr-3.5 text-sm outline-none focus:border-[#0F1E36] focus:bg-white"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F1E36] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#1A2F52] cursor-pointer disabled:opacity-60"
          >
            <span>{loading ? "Verifying..." : "Enter Admin Desk"}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
