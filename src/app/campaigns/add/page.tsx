import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getRoleDestination, getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CampaignBuilderClient } from "@/components/CampaignBuilderClient";

function getDefaultDeadline(): string {
  return new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)
    .toISOString()
    .split("T")[0];
}

async function CampaignBuilderLoader() {
  await connection();
  const session = await getSessionUser();
  if (!session) {
    redirect("/login");
  }
  if (session.role !== "BRAND") {
    redirect(getRoleDestination(session.role));
  }

  const [user, heldDeals] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.userId },
      select: { availableBalance: true, name: true },
    }),
    prisma.deal.findMany({
      where: {
        brandId: session.userId,
        status: { in: ["FUNDED_HELD", "DRAFT_SUBMITTED", "LIVE_SUBMITTED", "DISPUTED"] },
      },
      select: { totalEscrowAmount: true },
    }),
  ]);

  const heldBalance = heldDeals.reduce((sum, d) => sum + d.totalEscrowAmount, 0);
  const defaultDeadline = getDefaultDeadline();

  return (
    <CampaignBuilderClient
      brandName={user?.name ?? session.name}
      availableBalance={user?.availableBalance ?? 0}
      heldBalance={heldBalance}
      defaultDeadline={defaultDeadline}
    />
  );
}

export default function AddCampaignPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F6F7F9]">
          <div className="h-16 bg-[#0F1E36]" />
          <div className="mx-auto max-w-7xl px-6 py-10 text-sm text-slate-500">
            Loading Campaign Builder...
          </div>
        </div>
      }
    >
      <CampaignBuilderLoader />
    </Suspense>
  );
}
