import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session || session.role !== "INFLUENCER") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const enabled = Boolean(body?.autoWithdrawEnabled);
    const amount = Math.max(0, Math.round(Number(body?.autoWithdrawAmount || 0)));
    const day = Math.min(28, Math.max(1, Math.round(Number(body?.autoWithdrawDay || 1))));
    const method = body?.autoWithdrawMethod === "BANK" ? "BANK" : "UPI";

    if (enabled && amount < 100) {
      return NextResponse.json(
        { error: "Minimum monthly auto-credit amount is ₹100." },
        { status: 400 }
      );
    }

    const updated = await prisma.influencerProfile.update({
      where: { userId: session.userId },
      data: {
        autoWithdrawEnabled: enabled,
        autoWithdrawAmount: amount,
        autoWithdrawDay: day,
        autoWithdrawMethod: method,
      },
      select: {
        autoWithdrawEnabled: true,
        autoWithdrawAmount: true,
        autoWithdrawDay: true,
        autoWithdrawMethod: true,
      },
    });

    return NextResponse.json({ ok: true, autoCredit: updated });
  } catch (error) {
    console.error("PATCH /api/creator/withdraw/auto-credit error:", error);
    return NextResponse.json(
      { error: "Failed to save monthly auto-credit settings." },
      { status: 500 }
    );
  }
}
