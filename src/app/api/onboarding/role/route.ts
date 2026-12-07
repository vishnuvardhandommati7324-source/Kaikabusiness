import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  createSessionToken,
  getSessionUser,
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
} from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json(
        { error: "Please sign in first to select your role." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const role = body?.role;
    if (role !== "INFLUENCER" && role !== "BRAND") {
      return NextResponse.json(
        { error: "Role must be INFLUENCER or BRAND." },
        { status: 400 }
      );
    }

    const updatedUser = await prisma.user.update({
      where: { id: session.userId },
      data: { role },
    });

    if (role === "INFLUENCER") {
      const existingProfile = await prisma.influencerProfile.findUnique({
        where: { userId: updatedUser.id },
      });
      if (!existingProfile) {
        await prisma.influencerProfile.create({
          data: {
            userId: updatedUser.id,
            niche: "Lifestyle & Creators",
            languages: ["English", "Hindi"],
            followersCount: 25000,
            avgReach: 8500,
            rating: 5.0,
            completedDealsCount: 0,
            storyRate: 5000,
            reelRate: 12000,
            ambassadorMonthlyRate: 35000,
            referenceVideos: [],
          },
        });
      }
    }

    const token = createSessionToken({
      userId: updatedUser.id,
      email: updatedUser.email,
      role: updatedUser.role,
      name: updatedUser.name,
    });

    const redirectTo =
      updatedUser.role === "INFLUENCER"
        ? "/onboarding/register?role=influencer"
        : "/onboarding/register?role=brand";
    const res = NextResponse.json({
      ok: true,
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        role: updatedUser.role,
        name: updatedUser.name,
      },
      redirectTo,
    });

    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_MAX_AGE_SECONDS,
    });

    return res;
  } catch (error) {
    console.error("POST /api/onboarding/role error:", error);
    return NextResponse.json(
      { error: "Failed to save role selection." },
      { status: 500 }
    );
  }
}
