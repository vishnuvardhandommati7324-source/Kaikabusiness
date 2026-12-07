import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getCurrentUser, getRoleDestination } from "@/lib/auth";
import { loadMarketplaceData } from "@/lib/marketplace";
import { prisma } from "@/lib/prisma";
import { CreatorDashboardWrapper } from "@/components/creator/CreatorDashboardWrapper";

async function CreatorDashboardLoader({
  searchParams,
}: {
  searchParams: Promise<{ welcome?: string }>;
}) {
  await connection();
  const [{ welcome }, currentUser] = await Promise.all([
    searchParams,
    getCurrentUser(),
  ]);
  if (!currentUser) {
    redirect("/login");
  }
  if (currentUser.role !== "INFLUENCER") {
    redirect(getRoleDestination(currentUser.role));
  }
  if (!currentUser.isProfileComplete) {
    redirect("/onboarding/register?role=influencer");
  }

  const displayName =
    currentUser.influencerProfile?.displayName || currentUser.name;

  const [initialData, unseenDeals, unseenMilestones] = await Promise.all([
    loadMarketplaceData(),
    prisma.deal.findMany({
      where: {
        influencerId: currentUser.id,
        status: "RELEASED",
        hasInfluencerSeenRelease: false,
      },
      include: {
        brand: { select: { name: true } },
        campaign: { select: { title: true } },
      },
    }),
    prisma.ambassadorMilestone.findMany({
      where: {
        status: "PAID_RELEASED",
        hasInfluencerSeenRelease: false,
        deal: { influencerId: currentUser.id },
      },
      include: {
        deal: {
          include: {
            brand: { select: { name: true } },
          },
        },
      },
    }),
  ]);

  const totalAmount =
    unseenDeals.reduce((sum, d) => sum + d.baseAmount, 0) +
    unseenMilestones.reduce((sum, m) => sum + m.amount, 0);

  const sources = [
    ...unseenDeals.map((d) => `${d.brand.name} — ${d.campaign.title}`),
    ...unseenMilestones.map((m) => `${m.deal.brand.name} — ${m.monthLabel}`),
  ];

  return (
    <CreatorDashboardWrapper
      initialData={initialData}
      signedInUserId={currentUser.id}
      signedInUserName={displayName}
      signedInUserAvatarUrl={currentUser.avatarUrl}
      isFirstVisit={welcome === "1"}
      unseenCredits={{
        totalAmount,
        dealIds: unseenDeals.map((d) => d.id),
        milestoneIds: unseenMilestones.map((m) => m.id),
        sources,
      }}
    />
  );
}

export default function CreatorDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ welcome?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F6F7F9]">
          <div className="h-16 bg-[#0F1E36]" />
          <div className="mx-auto max-w-7xl px-6 py-10 text-sm text-slate-500">
            Loading Creator Studio...
          </div>
        </div>
      }
    >
      <CreatorDashboardLoader searchParams={searchParams} />
    </Suspense>
  );
}
