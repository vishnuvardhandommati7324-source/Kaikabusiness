import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  createSessionToken,
  getRoleDestination,
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
} from "@/lib/auth";

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const code = req.nextUrl.searchParams.get("code");
  const isDemo = req.nextUrl.searchParams.get("demo") === "1";

  try {
    let email = "google.creator@kaikabusiness.com";
    let name = "Aarav Kapoor";
    let avatarUrl = "https://api.dicebear.com/9.x/avataaars/svg?seed=AaravKapoor";

    if (code && process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
      const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code,
          client_id: process.env.GOOGLE_CLIENT_ID,
          client_secret: process.env.GOOGLE_CLIENT_SECRET,
          redirect_uri: `${origin}/api/auth/google/callback`,
          grant_type: "authorization_code",
        }),
      });

      if (!tokenRes.ok) {
        return NextResponse.redirect(new URL("/login?error=google_oauth_failed", origin));
      }

      const tokenJson = (await tokenRes.json()) as { access_token?: string };
      const profileRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
        headers: { Authorization: `Bearer ${tokenJson.access_token}` },
      });

      if (!profileRes.ok) {
        return NextResponse.redirect(new URL("/login?error=google_profile_failed", origin));
      }

      const profile = (await profileRes.json()) as {
        email?: string;
        name?: string;
        picture?: string;
      };
      if (profile.email) email = profile.email.toLowerCase();
      if (profile.name) name = profile.name;
      if (profile.picture) avatarUrl = profile.picture;
    } else if (!isDemo) {
      return NextResponse.redirect(new URL("/login?error=missing_oauth_code", origin));
    }

    let user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      user = await prisma.user.create({
        data: {
          email,
          role: "UNSET",
          name,
          city: "Bengaluru",
          avatarUrl,
          isVerified: true,
          privacyGuardEnabled: true,
        },
      });
    }

    const token = createSessionToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    });

    const destination = user.isProfileComplete
      ? getRoleDestination(user.role)
      : user.role === "BRAND"
        ? "/onboarding/register?role=brand"
        : user.role === "INFLUENCER"
          ? "/onboarding/register?role=influencer"
          : "/onboarding";
    const res = NextResponse.redirect(new URL(destination, origin));
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_MAX_AGE_SECONDS,
    });
    return res;
  } catch (error) {
    console.error("GET /api/auth/google/callback error:", error);
    return NextResponse.redirect(new URL("/login?error=oauth_error", origin));
  }
}
