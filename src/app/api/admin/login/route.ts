import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSessionToken, SESSION_COOKIE_NAME } from "@/lib/auth";

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    const expectedEmail = (
      process.env.ADMIN_EMAIL || "admin@kaikabusiness.in"
    ).toLowerCase();
    const expectedPassword = process.env.ADMIN_PASSWORD || "KaikaAdmin#2026";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Admin ID and password are required." },
        { status: 400 }
      );
    }

    if (!safeEqual(email, expectedEmail) || !safeEqual(password, expectedPassword)) {
      return NextResponse.json(
        { error: "Invalid Admin credentials." },
        { status: 401 }
      );
    }

    let adminUser = await prisma.user.findUnique({ where: { email: expectedEmail } });
    if (!adminUser) {
      adminUser = await prisma.user.create({
        data: {
          email: expectedEmail,
          role: "ADMIN",
          name: "Manohar Thaneeru",
          city: "Mumbai",
          isVerified: true,
          isProfileComplete: true,
          privacyGuardEnabled: true,
        },
      });
    } else if (adminUser.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Account is not authorized for Admin access." },
        { status: 403 }
      );
    }

    const token = createSessionToken({
      userId: adminUser.id,
      email: adminUser.email,
      role: "ADMIN",
      name: adminUser.name,
    });

    const res = NextResponse.json({
      ok: true,
      redirectTo: "/admin",
    });

    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "strict",
      path: "/",
      maxAge: 4 * 60 * 60,
    });

    return res;
  } catch (error) {
    console.error("POST /api/admin/login error:", error);
    return NextResponse.json(
      { error: "Admin sign-in failed." },
      { status: 500 }
    );
  }
}
