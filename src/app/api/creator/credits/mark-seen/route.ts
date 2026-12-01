import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const dealIds = Array.isArray(body?.dealIds)
      ? body.dealIds.filter((id: unknown): id is string => typeof id === "string")
      : [];
    const milestoneIds = Array.isArray(body?.milestoneIds)
      ? body.milestoneIds.filter((id: unknown): id is string => typeof id === "string")
      : [];

    if (dealIds.length === 0 && milestoneIds.length === 0) {
      return NextResponse.json({ ok: true, updated: 0 });
    }

    const ops = [];
    if (dealIds.length > 0) {
      ops.push(
        prisma.deal.updateMany({
          where: {
            id: { in: dealIds },
            influencerId: session.userId,
          },
          data: { hasInfluencerSeenRelease: true },
        })
      );
    }

    if (milestoneIds.length > 0) {
      ops.push(
        prisma.ambassadorMilestone.updateMany({
          where: {
            id: { in: milestoneIds },
            deal: { influencerId: session.userId },
          },
          data: { hasInfluencerSeenRelease: true },
        })
      );
    }

    await prisma.$transaction(ops);

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("POST /api/creator/credits/mark-seen error:", error);
    return NextResponse.json(
      { error: "Failed to mark credits as seen." },
      { status: 500 }
    );
  }
}
