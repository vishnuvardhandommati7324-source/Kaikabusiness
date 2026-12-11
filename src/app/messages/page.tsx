import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { processOverdueDeals } from "@/lib/dealTimeouts";
import { prisma } from "@/lib/prisma";
import {
  MessagesWorkspaceClient,
  type DmThreadItem,
} from "@/components/MessagesWorkspaceClient";

async function MessagesLoader({
  searchParams,
}: {
  searchParams: Promise<{ threadId?: string; campaignId?: string }>;
}) {
  await connection();
  const [{ threadId, campaignId }, session] = await Promise.all([
    searchParams,
    getSessionUser(),
  ]);

  if (!session) {
    redirect("/login");
  }

  await processOverdueDeals();

  const [threads, deals, currentUser, targetCampaign, brandBalanceRow] = await Promise.all([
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
    session.role === "INFLUENCER"
      ? prisma.user.findUnique({
        where: { id: session.userId },
        select: {
          name: true,
          city: true,
          influencerProfile: {
            select: {
              displayName: true,
              city: true,
              niche: true,
              followersCount: true,
              storyRate: true,
              reelRate: true,
              defaultPitchEnabled: true,
              defaultPitchMessage: true,
            },
          },
        },
      })
      : Promise.resolve(null),
    campaignId
      ? prisma.campaign.findUnique({
        where: { id: campaignId },
        select: {
          id: true,
          title: true,
          deliverableType: true,
          brand: { select: { name: true, brandProfile: { select: { brandName: true } } } },
        },
      })
      : Promise.resolve(null),
    session.role === "BRAND"
      ? prisma.user.findUnique({
          where: { id: session.userId },
          select: { availableBalance: true },
        })
      : Promise.resolve(null),
  ]);

  const targetThread = threadId
    ? threads.find((t) => t.id === threadId)
    : undefined;
  const hasAlreadyMessagedInThread = Boolean(
    targetThread?.messages.some((m) => m.senderId === session.userId)
  );

  let initialDraftMessage = "";
  if (
    session.role === "INFLUENCER" &&
    campaignId &&
    !hasAlreadyMessagedInThread &&
    currentUser?.influencerProfile?.defaultPitchEnabled !== false
  ) {
    const prof = currentUser?.influencerProfile;
    const savedCustom = prof?.defaultPitchMessage?.trim();
    if (savedCustom) {
      initialDraftMessage = savedCustom;
    } else if (prof) {
      const creatorName = prof.displayName || currentUser?.name || session.name;
      const creatorCity = prof.city || currentUser?.city || "India";
      const brandName =
        targetCampaign?.brand?.brandProfile?.brandName ||
        targetCampaign?.brand?.name ||
        "there";
      const campaignTitle = targetCampaign?.title || "your upcoming campaign";
      const deliverable = (targetCampaign?.deliverableType || "REEL")
        .replace(/_/g, " ")
        .toLowerCase();
      initialDraftMessage = `Hi ${brandName}! I am ${creatorName}, a ${prof.niche} creator from ${creatorCity}. I can promote "${campaignTitle}" with a ${deliverable} — my charges are ₹${prof.reelRate.toLocaleString("en-IN")} for a Reel and ₹${prof.storyRate.toLocaleString("en-IN")} for a Story. Let me know if you'd like to collaborate!`;
    }
  }

  const enriched: DmThreadItem[] = JSON.parse(
    JSON.stringify(
      threads.map((t) => ({
        ...t,
        unreadCount:
          t.brandId === session.userId
            ? t.brandUnreadCount
            : t.influencerUnreadCount,
        latestDeal:
          deals.find(
            (d) => d.brandId === t.brandId && d.influencerId === t.influencerId
          ) ?? null,
      }))
    )
  );

  return (
    <MessagesWorkspaceClient
      key={`${threadId ?? "default"}-${campaignId ?? "none"}`}
      initialThreads={enriched}
      currentUserId={session.userId}
      currentUserRole={session.role}
      initialThreadId={threadId}
      initialDraftMessage={initialDraftMessage}
      brandWalletBalance={brandBalanceRow?.availableBalance ?? 0}
    />
  );
}

export default function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ threadId?: string; campaignId?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F6F7F9]">
          <div className="h-14 bg-[#0F1E36]" />
          <div className="mx-auto max-w-7xl px-6 py-10 text-sm text-slate-500">
            Loading Messages...
          </div>
        </div>
      }
    >
      <MessagesLoader searchParams={searchParams} />
    </Suspense>
  );
}
