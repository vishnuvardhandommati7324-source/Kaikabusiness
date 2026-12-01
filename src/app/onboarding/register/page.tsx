import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getRoleDestination, getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ProfileRegisterClient } from "@/components/ProfileRegisterClient";

async function RegisterLoader({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  await connection();
  const [{ role }, session] = await Promise.all([searchParams, getSessionUser()]);

  if (!session) {
    redirect("/login");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      email: true,
      role: true,
      avatarUrl: true,
      isProfileComplete: true,
      influencerProfile: {
        select: {
          displayName: true,
          city: true,
          niche: true,
          languages: true,
          instagramHandle: true,
          youtubeHandle: true,
          followersCount: true,
          avgReach: true,
          storyRate: true,
          reelRate: true,
          ambassadorMonthlyRate: true,
          upiId: true,
        },
      },
      brandProfile: {
        select: {
          contactName: true,
          brandName: true,
          industryCategory: true,
          city: true,
          brandBio: true,
          socialOrWebsiteUrl: true,
          gstNumber: true,
        },
      },
    },
  });

  if (!user) {
    redirect("/login");
  }

  if (user.isProfileComplete) {
    redirect(getRoleDestination(user.role));
  }

  const roleVariant: "influencer" | "brand" =
    role === "brand" || (role !== "influencer" && user.role === "BRAND")
      ? "brand"
      : "influencer";

  return (
    <ProfileRegisterClient
      key={roleVariant}
      roleVariant={roleVariant}
      userEmail={user.email}
      initialAvatarUrl={user.avatarUrl}
      initialInfluencer={roleVariant === "influencer" ? user.influencerProfile : null}
      initialBrand={roleVariant === "brand" ? user.brandProfile : null}
    />
  );
}

export default function OnboardingRegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F6F7F9] flex items-center justify-center text-sm text-slate-500">
          Loading profile registration...
        </div>
      }
    >
      <RegisterLoader searchParams={searchParams} />
    </Suspense>
  );
}
