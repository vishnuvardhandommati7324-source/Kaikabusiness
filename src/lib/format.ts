const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const compactInrFormatter = new Intl.NumberFormat("en-IN", {
  notation: "compact",
  maximumFractionDigits: 1,
});

export function formatINR(amount: number): string {
  return inrFormatter.format(Math.round(amount));
}

export function formatCompactCount(count: number): string {
  return compactInrFormatter.format(count);
}

export function formatTimeRemaining(targetIso: string | Date | null | undefined): string {
  if (!targetIso) return "—";
  const target = typeof targetIso === "string" ? new Date(targetIso) : targetIso;
  const diffMs = target.getTime() - Date.now();
  if (diffMs <= 0) return "Auto-release due";
  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
  return `${hours}h ${mins}m left`;
}

