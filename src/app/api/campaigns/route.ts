import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session || session.role !== "BRAND") {
      return NextResponse.json(
        { error: "Only signed-in Business Owners can post campaigns." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const {
      title,
      niche,
      description,
      deliverableType,
      deadline,
      targetAudience,
      maxBudget,
      referenceMediaUrl,
    } = body;

    if (!title || !niche || !description || !deliverableType || !deadline || !targetAudience || !maxBudget) {
      return NextResponse.json(
        { error: "All campaign fields are required." },
        { status: 400 }
      );
    }

    const campaign = await prisma.campaign.create({
      data: {
        brandId: session.userId,
        title: String(title).trim(),
        niche: String(niche).trim(),
        description: String(description).trim(),
        deliverableType,
        deadline: new Date(deadline),
        targetAudience: String(targetAudience).trim(),
        maxBudget: Number(maxBudget),
        referenceMediaUrl: referenceMediaUrl ? String(referenceMediaUrl).trim() : null,
        status: "OPEN",
      },
    });

    return NextResponse.json({ campaign }, { status: 201 });
  } catch (error) {
    console.error("POST /api/campaigns error:", error);
    return NextResponse.json(
      { error: "Failed to create campaign." },
      { status: 500 }
    );
  }
}
