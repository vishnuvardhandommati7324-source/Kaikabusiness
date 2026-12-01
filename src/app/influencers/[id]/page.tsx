import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  InfluencerProfileClient,
  type InfluencerDetailData,
  type ProfileCampaignOption,
  type ProfileDirectThread,
} from "@/components/InfluencerProfileClient";

async function InfluencerProfileLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const [{ id }, session] = await Promise.all([params, getSessionUser()]);
  if (!session) {
    redirect("/login");
  }

  const [user, campaigns, thread] = await Promise.all([
    prisma.user.findUnique({
      where: { id },
      include: { influencerProfile: true },
    }),
    prisma.campaign.findMany({
      where: { brandId: session.userId },
      select: { id: true, title: true, deliverableType: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.directThread.findUnique({
      where: {
        brandId_influencerId: {
          brandId: session.userId,
          influencerId: id,
        },
      },
      include: {
        messages: {
          include: {
            sender: { select: { id: true, name: true, role: true } },
          },
          orderBy: { createdAt: "asc" },
        },
      },
    }),
  ]);

  if (!user || !user.influencerProfile) {
    notFound();
  }

  const influencer: InfluencerDetailData = JSON.parse(
    JSON.stringify({
      id: user.id,
      name: user.name,
      city: user.city,
      avatarUrl: user.avatarUrl,
      isVerified: user.isVerified,
      profile: {
        niche: user.influencerProfile.niche,
        languages: user.influencerProfile.languages,
        followersCount: user.influencerProfile.followersCount,
        avgReach: user.influencerProfile.avgReach,
        rating: user.influencerProfile.rating,
        completedDealsCount: user.influencerProfile.completedDealsCount,
        storyRate: user.influencerProfile.storyRate,
        reelRate: user.influencerProfile.reelRate,
        ambassadorMonthlyRate: user.influencerProfile.ambassadorMonthlyRate,
        referenceVideos: user.influencerProfile.referenceVideos,
        instagramHandle: user.influencerProfile.instagramHandle,
        youtubeHandle: user.influencerProfile.youtubeHandle,
      },
    })
  );

  const campaignOptions: ProfileCampaignOption[] = JSON.parse(
    JSON.stringify(campaigns)
  );
  const initialThread: ProfileDirectThread | null = thread
    ? JSON.parse(JSON.stringify(thread))
    : null;

  return (
    <InfluencerProfileClient
      influencer={influencer}
      campaigns={campaignOptions}
      brandId={session.userId}
      brandName={session.name}
      initialThread={initialThread}
    />
  );
}

export default function InfluencerProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F6F7F9]">
          <div className="h-16 bg-[#0F1E36]" />
          <div className="mx-auto max-w-7xl px-6 py-10 text-sm text-slate-500">
            Loading creator profile...
          </div>
        </div>
      }
    >
      <InfluencerProfileLoader params={params} />
    </Suspense>
  );
}
