import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ threadId: string }> }
) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { threadId } = await params;
    const thread = await prisma.directThread.findUnique({
      where: { id: threadId },
      select: { id: true, brandId: true, influencerId: true },
    });

    if (!thread) {
      return NextResponse.json({ error: "Thread not found" }, { status: 404 });
    }

    if (thread.brandId === session.userId) {
      await prisma.directThread.update({
        where: { id: threadId },
        data: { brandUnreadCount: 0 },
      });
    } else if (thread.influencerId === session.userId) {
      await prisma.directThread.update({
        where: { id: threadId },
        data: { influencerUnreadCount: 0 },
      });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("POST /api/messages/[threadId]/read error:", error);
    return NextResponse.json(
      { error: "Failed to mark thread as read." },
      { status: 500 }
    );
  }
}
