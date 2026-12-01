import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  BrandProfileClient,
  type BrandDetailData,
} from "@/components/BrandProfileClient";

async function BrandProfileLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const [{ id }, session] = await Promise.all([params, getSessionUser()]);
  if (!session) {
    redirect("/login");
  }

  const brandUser = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      city: true,
      avatarUrl: true,
      isVerified: true,
      role: true,
      brandProfile: {
        select: {
          brandName: true,
          contactName: true,
          industryCategory: true,
          city: true,
          brandBio: true,
          socialOrWebsiteUrl: true,
        },
      },
      campaigns: {
        select: {
          id: true,
          title: true,
          niche: true,
          description: true,
          deliverableType: true,
          deadline: true,
          maxBudget: true,
          status: true,
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!brandUser || brandUser.role !== "BRAND") {
    notFound();
  }

  const brandData: BrandDetailData = JSON.parse(JSON.stringify(brandUser));

  return <BrandProfileClient brand={brandData} viewerRole={session.role} />;
}

export default function BrandProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F6F7F9]">
          <div className="h-16 bg-[#0F1E36]" />
          <div className="mx-auto max-w-6xl px-6 py-10 text-sm text-slate-500">
            Loading brand profile...
          </div>
        </div>
      }
    >
      <BrandProfileLoader params={params} />
    </Suspense>
  );
}
