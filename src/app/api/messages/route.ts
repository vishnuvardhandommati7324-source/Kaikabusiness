import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { detectOffPlatformContact } from "@/lib/privacyGuard";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { dealId, senderId, content, attachmentUrl } = body;

    if (!dealId || !senderId || !content?.trim()) {
      return NextResponse.json(
        { error: "dealId, senderId, and content are required" },
        { status: 400 }
      );
    }

    const sender = await prisma.user.findUnique({ where: { id: senderId } });
    const blockReason =
      sender?.privacyGuardEnabled !== false
        ? detectOffPlatformContact(content)
        : null;

    const message = await prisma.message.create({
      data: {
        dealId,
        senderId,
        content: content.trim(),
        isBlocked: Boolean(blockReason),
        blockReason,
        attachmentUrl: attachmentUrl || null,
      },
      include: {
        sender: { select: { id: true, name: true, role: true } },
      },
    });

    return NextResponse.json({ message }, { status: 201 });
  } catch (error) {
    console.error("POST /api/messages error:", error);
    return NextResponse.json({ error: "Failed to send message" }, { status: 500 });
  }
}
