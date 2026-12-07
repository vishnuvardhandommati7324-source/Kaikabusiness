import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ProfileRegisterClient } from "@/components/ProfileRegisterClient";

async function ProfileEditLoader() {
  await connection();
  const session = await getSessionUser();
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
          referenceVideos: true,
          upiId: true,
          defaultPitchEnabled: true,
          defaultPitchMessage: true,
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

  if (user.role === "UNSET") {
    redirect("/onboarding");
  }

  const roleVariant: "influencer" | "brand" =
    user.role === "BRAND" ? "brand" : "influencer";

  const parsedInfluencer = user.influencerProfile
    ? JSON.parse(JSON.stringify(user.influencerProfile))
    : null;

  return (
    <ProfileRegisterClient
      key={`edit-${roleVariant}`}
      mode="edit"
      roleVariant={roleVariant}
      userEmail={user.email}
      initialAvatarUrl={user.avatarUrl}
      initialInfluencer={roleVariant === "influencer" ? parsedInfluencer : null}
      initialBrand={roleVariant === "brand" ? user.brandProfile : null}
    />
  );
}

export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F6F7F9] flex items-center justify-center text-sm text-slate-500">
          Loading your profile...
        </div>
      }
    >
      <ProfileEditLoader />
    </Suspense>
  );
}
