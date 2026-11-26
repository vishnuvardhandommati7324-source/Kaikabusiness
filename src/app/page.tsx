import { Suspense } from "react";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { KaikaDashboard, type MarketplaceData } from "@/components/KaikaDashboard";

async function MarketplaceLoader() {
  await connection();
  const [users, campaigns, deals] = await Promise.all([
    prisma.user.findMany({
      include: { influencerProfile: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.campaign.findMany({
      include: {
        brand: {
          select: { id: true, name: true, city: true, avatarUrl: true, isVerified: true },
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
          select: { id: true, name: true, city: true, isVerified: true },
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
  ]);

  const initialData: MarketplaceData = JSON.parse(
    JSON.stringify({ users, campaigns, deals })
  );

  return <KaikaDashboard initialData={initialData} />;
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F6F7F9]">
          <div className="h-16 bg-[#0F1E36]" />
          <div className="mx-auto max-w-7xl px-6 py-10 text-sm text-slate-500">
            Loading Kaika Business marketplace...
          </div>
        </div>
      }
    >
      <MarketplaceLoader />
    </Suspense>
  );
}
