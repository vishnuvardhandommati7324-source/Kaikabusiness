import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawEmail = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";

    if (!rawEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
      return NextResponse.json(
        { error: "Please enter a valid Email ID." },
        { status: 400 }
      );
    }

    const code = String(Math.floor(100000 + Math.random() * 900000));
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await prisma.otpCode.create({
      data: {
        email: rawEmail,
        code,
        expiresAt,
      },
    });

    console.info(`[Kaika Auth] OTP for ${rawEmail}: ${code}`);

    return NextResponse.json({
      ok: true,
      email: rawEmail,
      expiresInSeconds: 600,
      ...(process.env.NODE_ENV !== "production" ? { devOtp: code } : {}),
    });
  } catch (error) {
    console.error("POST /api/auth/otp/send error:", error);
    return NextResponse.json(
      { error: "Failed to send OTP. Please try again." },
      { status: 500 }
    );
  }
}
