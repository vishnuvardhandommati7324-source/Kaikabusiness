import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function detectOffPlatformContact(text: string): string | null {
  const phoneRegex = /(\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}/;
  const upiRegex = /\b[\w.-]+@(okhdfcbank|okaxis|okicici|oksbi|ybl|upi|paytm|ibl)\b/i;
  const emailRegex = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;

  if (phoneRegex.test(text)) {
    return "Privacy Guard: Phone number sharing is blocked to keep your collaboration covered by Kaika Escrow.";
  }
  if (upiRegex.test(text)) {
    return "Privacy Guard: Direct UPI ID sharing is blocked. All payouts settle through Kaika Escrow.";
  }
  if (emailRegex.test(text)) {
    return "Privacy Guard: Off-platform email sharing is blocked during active negotiation.";
  }
  return null;
}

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

