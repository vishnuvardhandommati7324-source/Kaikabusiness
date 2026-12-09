import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      campaignId,
      productName,
      brandId,
      influencerId,
      deliverableSummary,
      baseAmount,
      protectionFee: customProtectionFee,
      status: initialStatus,
    } = body;

    if (!brandId || !influencerId || !deliverableSummary || !baseAmount) {
      return NextResponse.json(
        { error: "Missing required deal fields" },
        { status: 400 }
      );
    }

    let resolvedCampaignId = campaignId;
    if (!resolvedCampaignId) {
      const cleanProductTitle =
        typeof productName === "string" && productName.trim()
          ? productName.trim()
          : String(deliverableSummary).slice(0, 80);
      const autoCampaign = await prisma.campaign.create({
        data: {
          brandId,
          title: cleanProductTitle,
          niche: "Product Promotion",
          description: `Direct product promotion offer: ${cleanProductTitle} (${deliverableSummary})`,
          deliverableType: "REEL",
          deadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
          targetAudience: "Pan-India",
          maxBudget: Number(baseAmount),
          status: "IN_PROGRESS",
        },
      });
      resolvedCampaignId = autoCampaign.id;
    }

    const parsedBase = Number(baseAmount);
    const protectionFee =
      typeof customProtectionFee === "number" && customProtectionFee >= 0
        ? Math.round(customProtectionFee)
        : Math.round(parsedBase * 0.1);
    const totalEscrowAmount = parsedBase + protectionFee;

    const deal = await prisma.deal.create({
      data: {
        campaignId: resolvedCampaignId,
        brandId,
        influencerId,
        deliverableSummary,
        baseAmount: parsedBase,
        protectionFee,
        totalEscrowAmount,
        status: initialStatus === "FUNDED_HELD" ? "FUNDED_HELD" : "NEGOTIATION",
      },
      include: {
        messages: {
          include: {
            sender: { select: { id: true, name: true, role: true } },
          },
          orderBy: { createdAt: "asc" },
        },
      },
    });

    // Ensure conversation appears in Influencer's Message Requests when a Brand drops an offer
    const offerPreview = `Campaign Offer: ${deliverableSummary} (₹${parsedBase.toLocaleString("en-IN")})`;
    const nextThreadStatus = initialStatus === "FUNDED_HELD" ? "ACCEPTED" : "PENDING";
    await prisma.directThread.upsert({
      where: { brandId_influencerId: { brandId, influencerId } },
      create: {
        brandId,
        influencerId,
        campaignId: resolvedCampaignId,
        status: nextThreadStatus,
        negotiationStatus:
          initialStatus === "FUNDED_HELD" ? "ESCROW_HELD" : "OFFER_SENT",
        introMessage: offerPreview,
        lastMessageAt: new Date(),
        lastMessagePreview: offerPreview,
        influencerUnreadCount: 1,
        messages: {
          create: {
            senderId: brandId,
            content: offerPreview,
          },
        },
      },
      update: {
        campaignId: resolvedCampaignId,
        status: nextThreadStatus,
        negotiationStatus:
          initialStatus === "FUNDED_HELD" ? "ESCROW_HELD" : "OFFER_SENT",
        introMessage: offerPreview,
        lastMessageAt: new Date(),
        lastMessagePreview: offerPreview,
        influencerUnreadCount: { increment: 1 },
        messages: {
          create: {
            senderId: brandId,
            content: offerPreview,
          },
        },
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
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { dealId, status, submittedPostUrl, disputeReason, baseAmount, deliverableSummary } = body;

    if (!dealId || !status) {
      return NextResponse.json(
        { error: "dealId and status are required" },
        { status: 400 }
      );
    }

    const existingDeal = await prisma.deal.findUnique({ where: { id: dealId } });
    if (!existingDeal) {
      return NextResponse.json({ error: "Deal not found" }, { status: 404 });
    }

    const data: Record<string, unknown> = { status };

    if (typeof baseAmount === "number" && baseAmount > 0) {
      const parsedBase = Math.round(baseAmount);
      const protectionFee = Math.round(parsedBase * 0.1);
      data.baseAmount = parsedBase;
      data.protectionFee = protectionFee;
      data.totalEscrowAmount = parsedBase + protectionFee;
    }

    if (typeof deliverableSummary === "string" && deliverableSummary.trim()) {
      data.deliverableSummary = deliverableSummary.trim();
    }

    if (submittedPostUrl) {
      data.submittedPostUrl = submittedPostUrl;
    }

    if (status === "LIVE_SUBMITTED") {
      data.autoReleaseAt = new Date(Date.now() + 72 * 60 * 60 * 1000);
    }

    if (status === "RELEASED") {
      if (
        session.role !== "ADMIN" &&
        existingDeal.brandId !== session.userId
      ) {
        return NextResponse.json(
          { error: "Only the verifying Brand or Admin can release funds." },
          { status: 403 }
        );
      }

      if (existingDeal.status === "RELEASED") {
        return NextResponse.json({ deal: existingDeal });
      }

      const [updatedDeal] = await prisma.$transaction([
        prisma.deal.update({
          where: { id: dealId },
          data: {
            ...data,
            releasedAt: new Date(),
            hasInfluencerSeenRelease: false,
          },
        }),
        prisma.user.update({
          where: { id: existingDeal.influencerId },
          data: { availableBalance: { increment: existingDeal.baseAmount } },
        }),
        prisma.directThread.updateMany({
          where: {
            brandId: existingDeal.brandId,
            influencerId: existingDeal.influencerId,
          },
          data: { negotiationStatus: "COMPLETED" },
        }),
      ]);

      return NextResponse.json({ deal: updatedDeal });
    }

    if (status === "DISPUTED") {
      const [updatedDeal] = await prisma.$transaction([
        prisma.deal.update({
          where: { id: dealId },
          data,
        }),
        prisma.dispute.create({
          data: {
            dealId,
            raisedById: session.userId,
            reason:
              typeof disputeReason === "string" && disputeReason.trim()
                ? disputeReason.trim()
                : "Brand flagged deliverable for Admin verification & misuse review.",
            status: "UNDER_REVIEW",
            evidenceArtifacts: [
              {
                title: "Escrow Freeze Requested",
                submittedBy: session.name,
                note: "Funds held in escrow pending Admin inspection.",
              },
            ],
          },
        }),
      ]);
      return NextResponse.json({ deal: updatedDeal });
    }

    const updatedDeal = await prisma.deal.update({
      where: { id: dealId },
      data,
    });

    if (
      status === "FUNDED_HELD" ||
      status === "DRAFT_SUBMITTED" ||
      status === "LIVE_SUBMITTED"
    ) {
      if (status === "LIVE_SUBMITTED" && submittedPostUrl) {
        const liveMsg = `Live Deliverable Submitted: ${String(submittedPostUrl).trim()}`;
        await prisma.directThread.upsert({
          where: {
            brandId_influencerId: {
              brandId: existingDeal.brandId,
              influencerId: existingDeal.influencerId,
            },
          },
          create: {
            brandId: existingDeal.brandId,
            influencerId: existingDeal.influencerId,
            campaignId: existingDeal.campaignId,
            status: "ACCEPTED",
            negotiationStatus: "ESCROW_HELD",
            introMessage: liveMsg,
            lastMessageAt: new Date(),
            lastMessagePreview: liveMsg.slice(0, 100),
            brandUnreadCount: 1,
            messages: {
              create: {
                senderId: existingDeal.influencerId,
                content: liveMsg,
              },
            },
          },
          update: {
            negotiationStatus: "ESCROW_HELD",
            lastMessageAt: new Date(),
            lastMessagePreview: liveMsg.slice(0, 100),
            brandUnreadCount: { increment: 1 },
            messages: {
              create: {
                senderId: existingDeal.influencerId,
                content: liveMsg,
              },
            },
          },
        });
      } else {
        await prisma.directThread.updateMany({
          where: {
            brandId: existingDeal.brandId,
            influencerId: existingDeal.influencerId,
          },
          data: { negotiationStatus: "ESCROW_HELD" },
        });
      }
    }

    return NextResponse.json({ deal: updatedDeal });
  } catch (error) {
    console.error("PATCH /api/deals error:", error);
    return NextResponse.json({ error: "Failed to update deal" }, { status: 500 });
  }
}

