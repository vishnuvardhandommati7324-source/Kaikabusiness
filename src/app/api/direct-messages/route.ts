import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { detectOffPlatformContactWithHistory } from "@/lib/privacyGuard";
import { createNotification } from "@/lib/notifications";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { brandId, influencerId, senderId, content, attachmentUrl, attachmentType } = body;

    const trimmed = typeof content === "string" ? content.trim() : "";
    const cleanAttachmentUrl =
      typeof attachmentUrl === "string" && attachmentUrl.trim() ? attachmentUrl.trim() : null;
    const cleanAttachmentType =
      attachmentType === "image" || attachmentType === "video" ? attachmentType : null;

    if (!brandId || !influencerId || !senderId || (!trimmed && !cleanAttachmentUrl)) {
      return NextResponse.json(
        { error: "brandId, influencerId, senderId, and content or media are required." },
        { status: 400 }
      );
    }

    const sender = await prisma.user.findUnique({ where: { id: senderId } });

    let thread = await prisma.directThread.findUnique({
      where: {
        brandId_influencerId: { brandId, influencerId },
      },
    });

    const recentMessages = thread
      ? await prisma.directMessage.findMany({
          where: { threadId: thread.id, senderId, isBlocked: false },
          orderBy: { createdAt: "desc" },
          take: 5,
          select: { content: true },
        })
      : [];

    const blockReason =
      sender?.privacyGuardEnabled !== false
        ? detectOffPlatformContactWithHistory(
            trimmed,
            recentMessages.map((m) => m.content).reverse()
          )
        : null;

    // Rule 1: First contact from Business Owner creates a PENDING message request
    if (!thread) {
      const preview = blockReason
        ? "Message blocked by Privacy Guard"
        : trimmed
          ? trimmed.slice(0, 100)
          : cleanAttachmentType === "video"
            ? "Sent a video"
            : "Sent an image";

      thread = await prisma.directThread.create({
        data: {
          brandId,
          influencerId,
          status: "PENDING",
          negotiationStatus: "NEGOTIATING",
          introMessage: blockReason
            ? "[Message Request blocked by Privacy Guard]"
            : trimmed || preview,
          lastMessageAt: new Date(),
          lastMessagePreview: preview,
          influencerUnreadCount: senderId === brandId ? 1 : 0,
          brandUnreadCount: senderId === influencerId ? 1 : 0,
        },
      });

      const firstMessage = await prisma.directMessage.create({
        data: {
          threadId: thread.id,
          senderId,
          content: trimmed,
          attachmentUrl: blockReason ? null : cleanAttachmentUrl,
          attachmentType: blockReason ? null : cleanAttachmentType,
          isBlocked: Boolean(blockReason),
          blockReason,
        },
        include: {
          sender: { select: { id: true, name: true, role: true } },
        },
      });

      const recipientId = senderId === brandId ? influencerId : brandId;
      if (!blockReason) {
        await createNotification({
          userId: recipientId,
          type: "MESSAGE_REQUEST",
          title: `New Message Request from ${sender?.name || "a user"}`,
          body: preview,
          linkUrl: `/messages?threadId=${thread.id}`,
        });
      }

      return NextResponse.json(
        { thread, message: firstMessage, requestCreated: true },
        { status: 201 }
      );
    }

    // Rule 2: Business Owner cannot send further messages until Creator accepts
    if (thread.status === "PENDING") {
      return NextResponse.json(
        { error: "Message request is pending. You can message once the creator accepts." },
        { status: 403 }
      );
    }

    if (thread.status === "DECLINED") {
      return NextResponse.json(
        { error: "This message request was declined by the creator." },
        { status: 403 }
      );
    }

    const preview = blockReason
      ? "Message blocked by Privacy Guard"
      : trimmed
        ? trimmed.slice(0, 100)
        : cleanAttachmentType === "video"
          ? "Sent a video"
          : "Sent an image";

    const [message] = await prisma.$transaction([
      prisma.directMessage.create({
        data: {
          threadId: thread.id,
          senderId,
          content: trimmed,
          attachmentUrl: blockReason ? null : cleanAttachmentUrl,
          attachmentType: blockReason ? null : cleanAttachmentType,
          isBlocked: Boolean(blockReason),
          blockReason,
        },
        include: {
          sender: { select: { id: true, name: true, role: true } },
        },
      }),
      prisma.directThread.update({
        where: { id: thread.id },
        data: {
          lastMessageAt: new Date(),
          lastMessagePreview: preview,
          ...(senderId === brandId
            ? { influencerUnreadCount: { increment: 1 } }
            : { brandUnreadCount: { increment: 1 } }),
        },
      }),
    ]);

    const recipientId = senderId === brandId ? influencerId : brandId;
    if (!blockReason) {
      await createNotification({
        userId: recipientId,
        type: "NEW_MESSAGE",
        title: `New message from ${sender?.name || "Kaika User"}`,
        body: preview,
        linkUrl: `/messages?threadId=${thread.id}`,
      });
    }

    return NextResponse.json({ thread, message }, { status: 201 });
  } catch (error) {
    console.error("POST /api/direct-messages error:", error);
    return NextResponse.json(
      { error: "Failed to process direct message." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { threadId, status } = body;

    if (!threadId || (status !== "ACCEPTED" && status !== "DECLINED")) {
      return NextResponse.json(
        { error: "threadId and status (ACCEPTED or DECLINED) are required." },
        { status: 400 }
      );
    }

    const thread = await prisma.directThread.update({
      where: { id: threadId },
      data: { status },
    });

    return NextResponse.json({ thread });
  } catch (error) {
    console.error("PATCH /api/direct-messages error:", error);
    return NextResponse.json(
      { error: "Failed to update message request." },
      { status: 500 }
    );
  }
}
