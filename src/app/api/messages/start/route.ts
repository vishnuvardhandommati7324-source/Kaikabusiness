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
    const brandId =
      session.role === "BRAND" ? session.userId : String(body?.brandId || "");
    const influencerId =
      session.role === "INFLUENCER"
        ? session.userId
        : String(body?.influencerId || "");
    const campaignId =
      typeof body?.campaignId === "string" && body.campaignId
        ? body.campaignId
        : null;
    const skipAutoSend = Boolean(body?.skipAutoSend);
    const introMessage =
      typeof body?.introMessage === "string" && body.introMessage.trim()
        ? body.introMessage.trim()
        : session.role === "INFLUENCER"
          ? "Hi! I'd love to pitch for your campaign."
          : "Hi! We'd love to collaborate with you on Kaika Business.";

    if (!brandId || !influencerId) {
      return NextResponse.json(
        { error: "brandId and influencerId are required." },
        { status: 400 }
      );
    }

    const existing = await prisma.directThread.findUnique({
      where: { brandId_influencerId: { brandId, influencerId } },
    });

    if (existing) {
      if (campaignId && existing.campaignId !== campaignId) {
        await prisma.directThread.update({
          where: { id: existing.id },
          data: { campaignId },
        });
      }
      const query = campaignId
        ? `threadId=${existing.id}&campaignId=${encodeURIComponent(campaignId)}`
        : `threadId=${existing.id}`;
      return NextResponse.json({
        ok: true,
        threadId: existing.id,
        redirectTo: `/messages?${query}`,
      });
    }

    // If an Influencer pitches a Brand campaign, allow immediate chat;
    // if a Brand initiates, start as PENDING message request unless explicitly accepted.
    const initialStatus = session.role === "INFLUENCER" ? "ACCEPTED" : "PENDING";

    const thread = await prisma.directThread.create({
      data: {
        brandId,
        influencerId,
        campaignId,
        status: initialStatus,
        negotiationStatus: "NEGOTIATING",
        introMessage: skipAutoSend ? "" : introMessage,
        lastMessageAt: new Date(),
        lastMessagePreview: skipAutoSend
          ? "Drafting pitch..."
          : introMessage.slice(0, 100),
        brandUnreadCount: skipAutoSend ? 0 : session.role === "INFLUENCER" ? 1 : 0,
        influencerUnreadCount: skipAutoSend ? 0 : session.role === "BRAND" ? 1 : 0,
        ...(skipAutoSend
          ? {}
          : {
              messages: {
                create: {
                  senderId: session.userId,
                  content: introMessage,
                },
              },
            }),
      },
    });

    const query = campaignId
      ? `threadId=${thread.id}&campaignId=${encodeURIComponent(campaignId)}`
      : `threadId=${thread.id}`;

    return NextResponse.json(
      {
        ok: true,
        threadId: thread.id,
        redirectTo: `/messages?${query}`,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/messages/start error:", error);
    return NextResponse.json(
      { error: "Failed to start conversation." },
      { status: 500 }
    );
  }
}
