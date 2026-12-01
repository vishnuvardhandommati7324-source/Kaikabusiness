import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  MessagesWorkspaceClient,
  type DmThreadItem,
} from "@/components/MessagesWorkspaceClient";

async function MessagesLoader({
  searchParams,
}: {
  searchParams: Promise<{ threadId?: string }>;
}) {
  await connection();
  const [{ threadId }, session] = await Promise.all([
    searchParams,
    getSessionUser(),
  ]);

  if (!session) {
    redirect("/login");
  }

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
      initialThreads={enriched}
      currentUserId={session.userId}
      currentUserRole={session.role}
      initialThreadId={threadId}
    />
  );
}

export default function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ threadId?: string }>;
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
