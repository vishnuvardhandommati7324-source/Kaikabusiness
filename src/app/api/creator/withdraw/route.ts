import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  try {
    const session = await getSessionUser();
    if (!session || session.role !== "INFLUENCER") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [user, withdrawals] = await Promise.all([
      prisma.user.findUnique({
        where: { id: session.userId },
        select: {
          availableBalance: true,
          influencerProfile: {
            select: {
              upiId: true,
              bankAccountMasked: true,
              autoWithdrawEnabled: true,
              autoWithdrawAmount: true,
              autoWithdrawDay: true,
              autoWithdrawMethod: true,
            },
          },
        },
      }),
      prisma.withdrawal.findMany({
        where: { userId: session.userId },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
    ]);

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({
      availableBalance: user.availableBalance,
      profile: user.influencerProfile,
      withdrawals,
    });
  } catch (error) {
    console.error("GET /api/creator/withdraw error:", error);
    return NextResponse.json(
      { error: "Failed to load withdrawal details." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session || session.role !== "INFLUENCER") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const amount = Math.round(Number(body?.amount || 0));
    const method = body?.method === "BANK" ? "BANK" : "UPI";
    const destination =
      typeof body?.destination === "string" ? body.destination.trim() : "";

    if (!amount || amount < 100) {
      return NextResponse.json(
        { error: "Minimum withdrawal amount is ₹100." },
        { status: 400 }
      );
    }

    if (!destination) {
      return NextResponse.json(
        { error: "Please enter your UPI ID or Bank Account details." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { availableBalance: true },
    });

    if (!user || user.availableBalance < amount) {
      return NextResponse.json(
        { error: "Insufficient available wallet balance for this withdrawal." },
        { status: 400 }
      );
    }

    const tdsDeducted = Math.round(amount * 0.01);
    const netAmount = amount - tdsDeducted;
    const transactionRef = `KAIKA_PAY_${Date.now().toString(36).toUpperCase()}`;

    const [updatedUser, withdrawal] = await prisma.$transaction([
      prisma.user.update({
        where: { id: session.userId },
        data: { availableBalance: { decrement: amount } },
        select: { availableBalance: true },
      }),
      prisma.withdrawal.create({
        data: {
          userId: session.userId,
          amount,
          tdsDeducted,
          netAmount,
          method,
          destination,
          status: "COMPLETED",
          transactionRef,
          isAutoCredit: false,
        },
      }),
    ]);

    return NextResponse.json(
      {
        ok: true,
        availableBalance: updatedUser.availableBalance,
        withdrawal,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/creator/withdraw error:", error);
    return NextResponse.json(
      { error: "Withdrawal failed. Please try again." },
      { status: 500 }
    );
  }
}
