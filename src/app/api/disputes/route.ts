import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Forbidden: Admin access required." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { disputeId, resolution } = body;

    if (
      !disputeId ||
      (resolution !== "RESOLVED_RELEASED" && resolution !== "RESOLVED_REFUNDED")
    ) {
      return NextResponse.json(
        { error: "Valid disputeId and resolution are required" },
        { status: 400 }
      );
    }

    const dispute = await prisma.dispute.findUnique({
      where: { id: disputeId },
      include: { deal: true },
    });

    if (!dispute) {
      return NextResponse.json({ error: "Dispute not found" }, { status: 404 });
    }

    if (dispute.status !== "UNDER_REVIEW") {
      return NextResponse.json(
        { error: "Dispute has already been resolved." },
        { status: 400 }
      );
    }

    const nextDealStatus =
      resolution === "RESOLVED_RELEASED" ? "RELEASED" : "REFUNDED";

    const creditUserOp =
      resolution === "RESOLVED_RELEASED"
        ? prisma.user.update({
            where: { id: dispute.deal.influencerId },
            data: { availableBalance: { increment: dispute.deal.baseAmount } },
          })
        : prisma.user.update({
            where: { id: dispute.deal.brandId },
            data: { availableBalance: { increment: dispute.deal.totalEscrowAmount } },
          });

    const [updatedDispute, updatedDeal] = await prisma.$transaction([
      prisma.dispute.update({
        where: { id: disputeId },
        data: { status: resolution },
      }),
      prisma.deal.update({
        where: { id: dispute.dealId },
        data: {
          status: nextDealStatus,
          ...(resolution === "RESOLVED_RELEASED"
            ? { releasedAt: new Date(), hasInfluencerSeenRelease: false }
            : {}),
        },
      }),
      creditUserOp,
    ]);

    return NextResponse.json({ dispute: updatedDispute, deal: updatedDeal });
  } catch (error) {
    console.error("PATCH /api/disputes error:", error);
    return NextResponse.json(
      { error: "Failed to resolve dispute" },
      { status: 500 }
    );
  }
}
