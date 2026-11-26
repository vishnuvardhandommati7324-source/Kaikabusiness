import React from "react";
import {
  CheckCircle2,
  Clock,
  ShieldAlert,
  ShieldCheck,
  Lock,
  AlertTriangle,
  Sparkles,
  RotateCcw,
} from "lucide-react";

type BadgeTone = "emerald" | "amber" | "crimson" | "navy" | "slate";

interface StatusMeta {
  label: string;
  tone: BadgeTone;
  icon: React.ComponentType<{ className?: string }>;
}

const STATUS_MAP: Record<string, StatusMeta> = {
  // Deal statuses
  NEGOTIATION: { label: "Negotiation", tone: "slate", icon: Clock },
  FUNDED_HELD: { label: "Escrow Held", tone: "amber", icon: Lock },
  DRAFT_SUBMITTED: { label: "Draft Review", tone: "amber", icon: Clock },
  LIVE_SUBMITTED: { label: "Live • 72h Timer", tone: "amber", icon: Sparkles },
  RELEASED: { label: "Released", tone: "emerald", icon: CheckCircle2 },
  DISPUTED: { label: "Disputed", tone: "crimson", icon: AlertTriangle },
  REFUNDED: { label: "Refunded", tone: "slate", icon: RotateCcw },

  // Campaign statuses
  OPEN: { label: "Open", tone: "emerald", icon: Sparkles },
  IN_PROGRESS: { label: "In Progress", tone: "amber", icon: Clock },
  COMPLETED: { label: "Completed", tone: "navy", icon: CheckCircle2 },

  // Milestone statuses
  PAID_RELEASED: { label: "Paid & Released", tone: "emerald", icon: CheckCircle2 },
  HELD_SAFE: { label: "Held in Escrow", tone: "amber", icon: Lock },
  LOCKED_UPCOMING: { label: "Locked Upcoming", tone: "slate", icon: Clock },

  // Dispute statuses
  UNDER_REVIEW: { label: "Under Review", tone: "crimson", icon: ShieldAlert },
  RESOLVED_RELEASED: { label: "Resolved • Released", tone: "emerald", icon: CheckCircle2 },
  RESOLVED_REFUNDED: { label: "Resolved • Refunded", tone: "navy", icon: RotateCcw },

  // Trust & Verification
  VERIFIED: { label: "Verified", tone: "emerald", icon: ShieldCheck },
  BLOCKED: { label: "Blocked", tone: "crimson", icon: ShieldAlert },
};

const TONE_CLASSES: Record<BadgeTone, string> = {
  emerald: "bg-[#16A34A]/10 text-[#16A34A] border-[#16A34A]/25",
  amber: "bg-[#D97706]/10 text-[#D97706] border-[#D97706]/25",
  crimson: "bg-[#DC2626]/10 text-[#DC2626] border-[#DC2626]/25",
  navy: "bg-[#0F1E36]/10 text-[#0F1E36] border-[#0F1E36]/20",
  slate: "bg-slate-100 text-slate-700 border-slate-200",
};

interface StatusBadgeProps {
  status: string;
  labelOverride?: string;
  className?: string;
}

export function StatusBadge({ status, labelOverride, className = "" }: StatusBadgeProps) {
  const meta = STATUS_MAP[status] ?? {
    label: status.replace(/_/g, " "),
    tone: "slate" as BadgeTone,
    icon: Clock,
  };
  const Icon = meta.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-tight ${TONE_CLASSES[meta.tone]} ${className}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span>{labelOverride ?? meta.label}</span>
    </span>
  );
}

