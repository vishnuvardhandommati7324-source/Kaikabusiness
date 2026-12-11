import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { processOverdueDeals } from "@/lib/dealTimeouts";

export async function GET() {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await processOverdueDeals();

    const [threads, deals] = await Promise.all([
      prisma.directThread.findMany({
        where: {
          OR: [{ brandId: session.userId }, { influencerId: session.userId }],
        },
        include: {
          brand: {
            select: {
              id: true,
              name: true,
              city: true,
              avatarUrl: true,
              isVerified: true,
              brandProfile: {
                select: {
                  brandName: true,
                  contactName: true,
                  industryCategory: true,
                },
              },
            },
          },
          influencer: {
            select: {
              id: true,
              name: true,
              city: true,
              avatarUrl: true,
              isVerified: true,
              influencerProfile: {
                select: {
                  displayName: true,
                  niche: true,
                  followersCount: true,
                  avgReach: true,
                  rating: true,
                  storyRate: true,
                  reelRate: true,
                  ambassadorMonthlyRate: true,
                  instagramHandle: true,
                  languages: true,
                },
              },
            },
          },
          messages: {
            include: {
              sender: { select: { id: true, name: true, role: true } },
            },
            orderBy: { createdAt: "asc" },
          },
        },
        orderBy: { lastMessageAt: "desc" },
      }),
      prisma.deal.findMany({
        where: {
          OR: [{ brandId: session.userId }, { influencerId: session.userId }],
        },
        include: {
          campaign: {
            select: { id: true, title: true, deliverableType: true },
          },
        },
        orderBy: { updatedAt: "desc" },
      }),
    ]);

    const enriched = threads.map((t) => {
      const latestDeal =
        deals.find(
          (d) => d.brandId === t.brandId && d.influencerId === t.influencerId
        ) ?? null;

      const unreadCount =
        t.brandId === session.userId
          ? t.brandUnreadCount
          : t.influencerUnreadCount;

      return {
        ...t,
        unreadCount,
        latestDeal,
      };
    });

    const totalUnread = enriched.reduce((sum, t) => sum + t.unreadCount, 0);

    return NextResponse.json({ threads: enriched, totalUnread });
  } catch (error) {
    console.error("GET /api/messages/threads error:", error);
    return NextResponse.json(
      { error: "Failed to load message threads." },
      { status: 500 }
    );
  }
}
