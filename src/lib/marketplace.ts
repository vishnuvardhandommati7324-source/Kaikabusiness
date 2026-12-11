import { prisma } from "@/lib/prisma";
import { processOverdueDeals } from "@/lib/dealTimeouts";
import type { MarketplaceData } from "@/components/KaikaDashboard";

export async function loadMarketplaceData(): Promise<MarketplaceData> {
  await processOverdueDeals();
  const [users, campaigns, deals, directThreads] = await Promise.all([
    prisma.user.findMany({
      include: { influencerProfile: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.campaign.findMany({
      include: {
        brand: {
          select: {
            id: true,
            name: true,
            city: true,
            avatarUrl: true,
            isVerified: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.deal.findMany({
      include: {
        campaign: {
          select: { id: true, title: true, deliverableType: true, niche: true },
        },
        brand: {
          select: {
            id: true,
            name: true,
            city: true,
            isVerified: true,
            brandProfile: { select: { contactName: true, brandName: true } },
          },
        },
        influencer: {
          select: { id: true, name: true, city: true, isVerified: true },
        },
        milestones: { orderBy: { createdAt: "asc" } },
        messages: {
          include: {
            sender: { select: { id: true, name: true, role: true } },
          },
          orderBy: { createdAt: "asc" },
        },
        disputes: {
          include: {
            raisedBy: { select: { id: true, name: true, role: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.directThread.findMany({
      include: {
        brand: { select: { id: true, name: true, city: true, isVerified: true } },
        influencer: { select: { id: true, name: true, city: true, isVerified: true } },
        messages: {
          include: {
            sender: { select: { id: true, name: true, role: true } },
          },
          orderBy: { createdAt: "asc" },
        },
      },
      orderBy: { updatedAt: "desc" },
    }),
  ]);

  return JSON.parse(JSON.stringify({ users, campaigns, deals, directThreads }));
}
