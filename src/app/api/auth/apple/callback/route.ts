import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  createSessionToken,
  getRoleDestination,
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
} from "@/lib/auth";

function decodeJwtPayload(token: string): { email?: string; sub?: string } | null {
  try {
    const parts = token.split(".");
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = Buffer.from(base64, "base64").toString("utf8");
    return JSON.parse(json) as { email?: string; sub?: string };
  } catch {
    return null;
  }
}

async function completeAppleSignIn(
  origin: string,
  email: string,
  name: string
): Promise<NextResponse> {
  const avatarUrl = `https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(name.replace(/\s+/g, ""))}`;

  let user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    user = await prisma.user.create({
      data: {
        email,
        role: "UNSET",
        name,
        city: "Mumbai",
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

  const res = NextResponse.redirect(new URL(destination, origin), 303);
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  return res;
}

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const isDemo = req.nextUrl.searchParams.get("demo") === "1";

  if (!isDemo) {
    return NextResponse.redirect(new URL("/login?error=missing_apple_code", origin));
  }

  try {
    return await completeAppleSignIn(
      origin,
      "apple.creator@kaikabusiness.com",
      "Ananya Nair"
    );
  } catch (error) {
    console.error("GET /api/auth/apple/callback error:", error);
    return NextResponse.redirect(new URL("/login?error=apple_oauth_error", origin));
  }
}

export async function POST(req: NextRequest) {
  const origin = req.nextUrl.origin;

  try {
    const formData = await req.formData();
    const code = String(formData.get("code") || "");
    const rawUser = formData.get("user");

    if (!code || !process.env.APPLE_CLIENT_ID || !process.env.APPLE_CLIENT_SECRET) {
      return NextResponse.redirect(new URL("/login?error=apple_oauth_failed", origin), 303);
    }

    const tokenRes = await fetch("https://appleid.apple.com/auth/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: process.env.APPLE_CLIENT_ID,
        client_secret: process.env.APPLE_CLIENT_SECRET,
        code,
        grant_type: "authorization_code",
        redirect_uri: `${origin}/api/auth/apple/callback`,
      }),
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(new URL("/login?error=apple_token_failed", origin), 303);
    }

    const tokenJson = (await tokenRes.json()) as { id_token?: string };
    const claims = tokenJson.id_token ? decodeJwtPayload(tokenJson.id_token) : null;

    let email = claims?.email?.toLowerCase() ?? "";
    let name = "Apple User";

    if (typeof rawUser === "string" && rawUser) {
      try {
        const parsed = JSON.parse(rawUser) as {
          email?: string;
          name?: { firstName?: string; lastName?: string };
        };
        if (!email && parsed.email) {
          email = parsed.email.toLowerCase();
        }
        const fullName = [parsed.name?.firstName, parsed.name?.lastName]
          .filter(Boolean)
          .join(" ")
          .trim();
        if (fullName) name = fullName;
      } catch {
        // ignore malformed user JSON
      }
    }

    if (!email && claims?.sub) {
      email = `${claims.sub}@privaterelay.appleid.com`;
    }
    if (!email) {
      return NextResponse.redirect(new URL("/login?error=apple_email_missing", origin), 303);
    }

    return await completeAppleSignIn(origin, email, name);
  } catch (error) {
    console.error("POST /api/auth/apple/callback error:", error);
    return NextResponse.redirect(new URL("/login?error=apple_oauth_error", origin), 303);
  }
}
