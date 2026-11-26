import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(req: NextRequest) {
  try {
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
    });

    if (!dispute) {
      return NextResponse.json({ error: "Dispute not found" }, { status: 404 });
    }

    const nextDealStatus =
      resolution === "RESOLVED_RELEASED" ? "RELEASED" : "REFUNDED";

    const [updatedDispute, updatedDeal] = await prisma.$transaction([
      prisma.dispute.update({
        where: { id: disputeId },
        data: { status: resolution },
      }),
      prisma.deal.update({
        where: { id: dispute.dealId },
        data: { status: nextDealStatus },
      }),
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

