import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  createSessionToken,
  getRoleDestination,
  getSessionUser,
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
} from "@/lib/auth";

const referenceVideoSchema = z.object({
  title: z.string().trim().min(1, "Video title is required"),
  url: z.string().trim().url("Enter a valid video URL (https://...)"),
});

const influencerPayloadSchema = z.object({
  role: z.literal("INFLUENCER"),
  displayName: z.string().trim().min(2, "Creator name must be at least 2 characters"),
  city: z.string().trim().min(2, "City is required"),
  phone: z.string().trim().optional(),
  avatarUrl: z.string().trim().optional(),
  niche: z.string().trim().min(2, "Primary niche is required"),
  languages: z.array(z.string().trim().min(1)).min(1, "Select at least one language"),
  instagramHandle: z.string().trim().min(2, "Instagram handle is required"),
  youtubeHandle: z.string().trim().optional(),
  followersCount: z.coerce.number().int().min(100, "Followers count must be at least 100"),
  avgReach: z.coerce.number().int().min(50, "Average reach must be at least 50"),
  storyRate: z.coerce.number().int().min(100, "Story rate must be at least ₹100"),
  reelRate: z.coerce.number().int().min(100, "Reel rate must be at least ₹100"),
  ambassadorMonthlyRate: z.coerce
    .number()
    .int()
    .min(500, "Ambassador monthly rate must be at least ₹500"),
  referenceVideos: z.array(referenceVideoSchema).max(3).default([]),
  upiId: z.string().trim().optional(),
  defaultPitchEnabled: z.boolean().default(true),
  defaultPitchMessage: z.string().trim().max(1000).optional(),
});

const brandPayloadSchema = z.object({
  role: z.literal("BRAND"),
  contactName: z.string().trim().min(2, "Your full name is required"),
  brandName: z.string().trim().min(2, "Brand / business name is required"),
  industryCategory: z.string().trim().min(2, "Industry category is required"),
  city: z.string().trim().min(2, "City is required"),
  phone: z.string().trim().optional(),
  avatarUrl: z.string().trim().optional(),
  brandBio: z
    .string()
    .trim()
    .min(10, "Please enter a short brand description (at least 10 characters)"),
  socialOrWebsiteUrl: z
    .string()
    .trim()
    .min(3, "Instagram handle or website URL is required"),
  gstNumber: z.string().trim().optional(),
});

const completeSchema = z.discriminatedUnion("role", [
  influencerPayloadSchema,
  brandPayloadSchema,
]);

export async function POST(req: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json(
        { error: "Please sign in first to complete your profile." },
        { status: 401 }
      );
    }

    const rawBody = await req.json();
    const parsed = completeSchema.safeParse(rawBody);

    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join(".") || "form";
        if (!fieldErrors[key]) {
          fieldErrors[key] = issue.message;
        }
      }
      return NextResponse.json(
        { error: "Please fix the highlighted fields.", fieldErrors },
        { status: 400 }
      );
    }

    const data = parsed.data;

    let updatedUser;
    if (data.role === "INFLUENCER") {
      const videosWithThumbnails = data.referenceVideos.map((v) => ({
        title: v.title,
        url: v.url,
        thumbnail:
          "https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=400",
      }));

      const [user] = await prisma.$transaction([
        prisma.user.update({
          where: { id: session.userId },
          data: {
            name: data.displayName,
            city: data.city,
            phone: data.phone || null,
            ...(data.avatarUrl ? { avatarUrl: data.avatarUrl } : {}),
            role: "INFLUENCER",
            isProfileComplete: true,
          },
        }),
        prisma.influencerProfile.upsert({
          where: { userId: session.userId },
          create: {
            userId: session.userId,
            displayName: data.displayName,
            city: data.city,
            niche: data.niche,
            languages: data.languages,
            instagramHandle: data.instagramHandle,
            youtubeHandle: data.youtubeHandle || null,
            followersCount: data.followersCount,
            avgReach: data.avgReach,
            storyRate: data.storyRate,
            reelRate: data.reelRate,
            ambassadorMonthlyRate: data.ambassadorMonthlyRate,
            referenceVideos: videosWithThumbnails,
            upiId: data.upiId || null,
            defaultPitchEnabled: data.defaultPitchEnabled,
            defaultPitchMessage: data.defaultPitchMessage || null,
          },
          update: {
            displayName: data.displayName,
            city: data.city,
            niche: data.niche,
            languages: data.languages,
            instagramHandle: data.instagramHandle,
            youtubeHandle: data.youtubeHandle || null,
            followersCount: data.followersCount,
            avgReach: data.avgReach,
            storyRate: data.storyRate,
            reelRate: data.reelRate,
            ambassadorMonthlyRate: data.ambassadorMonthlyRate,
            referenceVideos: videosWithThumbnails,
            upiId: data.upiId || null,
            defaultPitchEnabled: data.defaultPitchEnabled,
            defaultPitchMessage: data.defaultPitchMessage || null,
          },
        }),
      ]);
      updatedUser = user;
    } else {
      const [user] = await prisma.$transaction([
        prisma.user.update({
          where: { id: session.userId },
          data: {
            name: data.brandName,
            city: data.city,
            phone: data.phone || null,
            ...(data.avatarUrl ? { avatarUrl: data.avatarUrl } : {}),
            role: "BRAND",
            isProfileComplete: true,
          },
        }),
        prisma.brandProfile.upsert({
          where: { userId: session.userId },
          create: {
            userId: session.userId,
            contactName: data.contactName,
            brandName: data.brandName,
            industryCategory: data.industryCategory,
            city: data.city,
            brandBio: data.brandBio,
            socialOrWebsiteUrl: data.socialOrWebsiteUrl,
            gstNumber: data.gstNumber || null,
          },
          update: {
            contactName: data.contactName,
            brandName: data.brandName,
            industryCategory: data.industryCategory,
            city: data.city,
            brandBio: data.brandBio,
            socialOrWebsiteUrl: data.socialOrWebsiteUrl,
            gstNumber: data.gstNumber || null,
          },
        }),
      ]);
      updatedUser = user;
    }

    const token = createSessionToken({
      userId: updatedUser.id,
      email: updatedUser.email,
      role: updatedUser.role,
      name: updatedUser.name,
    });

    const redirectTo = `${getRoleDestination(updatedUser.role)}?welcome=1`;
    const res = NextResponse.json({
      ok: true,
      redirectTo,
      user: {
        id: updatedUser.id,
        name: updatedUser.name,
        role: updatedUser.role,
        isProfileComplete: updatedUser.isProfileComplete,
      },
    });

    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_MAX_AGE_SECONDS,
    });

    return res;
  } catch (error) {
    console.error("POST /api/onboarding/complete error:", error);
    return NextResponse.json(
      { error: "Failed to save profile. Please try again." },
      { status: 500 }
    );
  }
}
