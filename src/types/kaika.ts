export type AppMode = "BRAND" | "CREATOR" | "ADMIN";

export type UserRole = "INFLUENCER" | "BRAND" | "ADMIN" | "UNSET";

export type DeliverableType = "STORY" | "REEL" | "BRAND_AMBASSADOR";

export type CampaignStatus = "OPEN" | "IN_PROGRESS" | "COMPLETED";

export type DealStatus =
  | "NEGOTIATION"
  | "FUNDED_HELD"
  | "DRAFT_SUBMITTED"
  | "LIVE_SUBMITTED"
  | "RELEASED"
  | "DISPUTED"
  | "REFUNDED";

export type MilestoneStatus = "PAID_RELEASED" | "HELD_SAFE" | "LOCKED_UPCOMING";

export type DisputeStatus =
  | "UNDER_REVIEW"
  | "RESOLVED_RELEASED"
  | "RESOLVED_REFUNDED";

export interface WalletSummary {
  availableBalance: number;
  heldBalance: number;
}

