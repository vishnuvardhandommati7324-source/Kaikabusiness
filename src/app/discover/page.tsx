import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getRoleDestination, getSessionUser } from "@/lib/auth";
import { loadMarketplaceData } from "@/lib/marketplace";
import { prisma } from "@/lib/prisma";
import { KaikaDashboard } from "@/components/KaikaDashboard";

function budgetBucketFromMax(maxBudgetRaw?: string): string {
  const num = Number(maxBudgetRaw);
  if (!num || Number.isNaN(num)) return "ALL";
  if (num < 10000) return "UNDER_10K";
  if (num <= 25000) return "10K_25K";
  return "25K+";
}

async function DiscoverLoader({
  searchParams,
}: {
  searchParams: Promise<{ niche?: string; maxBudget?: string; welcome?: string }>;
}) {
  await connection();
  const [{ niche, maxBudget, welcome }, session] = await Promise.all([
    searchParams,
    getSessionUser(),
  ]);

  if (!session) {
    redirect("/login");
  }
  if (session.role !== "BRAND") {
    redirect(getRoleDestination(session.role));
  }

  const currentUser = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      isProfileComplete: true,
      name: true,
      avatarUrl: true,
      brandProfile: { select: { contactName: true, brandName: true } },
    },
  });
  if (!currentUser?.isProfileComplete) {
    redirect("/onboarding/register?role=brand");
  }

  const displayName =
    currentUser.brandProfile?.contactName || currentUser.name || session.name;

  const initialData = await loadMarketplaceData();
  return (
    <KaikaDashboard
      initialData={initialData}
      initialMode="BRAND"
      lockMode={true}
      signedInUserId={session.userId}
      signedInUserName={displayName}
      signedInUserAvatarUrl={currentUser.avatarUrl}
      isFirstVisit={welcome === "1"}
      initialNicheFilter={niche || "ALL"}
      initialBudgetFilter={budgetBucketFromMax(maxBudget)}
    />
  );
}

export default function DiscoverPage({
  searchParams,
}: {
  searchParams: Promise<{ niche?: string; maxBudget?: string; welcome?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F6F7F9]">
          <div className="h-16 bg-[#0F1E36]" />
          <div className="mx-auto max-w-7xl px-6 py-10 text-sm text-slate-500">
            Loading Brand Portal &amp; Creator Discovery...
          </div>
        </div>
      }
    >
      <DiscoverLoader searchParams={searchParams} />
    </Suspense>
  );
}
