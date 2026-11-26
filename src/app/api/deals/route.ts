import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { campaignId, brandId, influencerId, deliverableSummary, baseAmount } = body;

    if (!campaignId || !brandId || !influencerId || !deliverableSummary || !baseAmount) {
      return NextResponse.json(
        { error: "Missing required deal fields" },
        { status: 400 }
      );
    }

    const parsedBase = Number(baseAmount);
    const protectionFee = Math.round(parsedBase * 0.05);
    const totalEscrowAmount = parsedBase + protectionFee;

    const deal = await prisma.deal.create({
      data: {
        campaignId,
        brandId,
        influencerId,
        deliverableSummary,
        baseAmount: parsedBase,
        protectionFee,
        totalEscrowAmount,
        status: "NEGOTIATION",
      },
    });

    return NextResponse.json({ deal }, { status: 201 });
  } catch (error) {
    console.error("POST /api/deals error:", error);
    return NextResponse.json({ error: "Failed to create deal" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { dealId, status, submittedPostUrl } = body;

    if (!dealId || !status) {
      return NextResponse.json(
        { error: "dealId and status are required" },
        { status: 400 }
      );
    }

    const data: Record<string, unknown> = { status };

    if (submittedPostUrl) {
      data.submittedPostUrl = submittedPostUrl;
    }

    if (status === "LIVE_SUBMITTED") {
      data.autoReleaseAt = new Date(Date.now() + 72 * 60 * 60 * 1000);
    }

    const updatedDeal = await prisma.deal.update({
      where: { id: dealId },
      data,
    });

    return NextResponse.json({ deal: updatedDeal });
  } catch (error) {
    console.error("PATCH /api/deals error:", error);
    return NextResponse.json({ error: "Failed to update deal" }, { status: 500 });
  }
}

