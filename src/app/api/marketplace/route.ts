import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const [users, campaigns, deals, disputes, directThreads] = await Promise.all([
      prisma.user.findMany({
        include: { influencerProfile: true },
        orderBy: { createdAt: "asc" },
      }),
      prisma.campaign.findMany({
        include: {
          brand: {
            select: {
              id: true,
              name: true,
              city: true,
              avatarUrl: true,
              isVerified: true,
              brandProfile: { select: { contactName: true, brandName: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.deal.findMany({
        include: {
          campaign: true,
          brand: {
            select: {
              id: true,
              name: true,
              city: true,
              avatarUrl: true,
              isVerified: true,
              brandProfile: { select: { contactName: true, brandName: true } },
            },
          },
          influencer: {
            select: { id: true, name: true, city: true, avatarUrl: true, isVerified: true },
          },
          milestones: { orderBy: { createdAt: "asc" } },
          messages: {
            include: {
              sender: { select: { id: true, name: true, role: true } },
            },
            orderBy: { createdAt: "asc" },
          },
          disputes: {
            include: {
              raisedBy: { select: { id: true, name: true, role: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.dispute.findMany({
        include: {
          deal: {
            include: {
              campaign: true,
              brand: { select: { id: true, name: true } },
              influencer: { select: { id: true, name: true } },
            },
          },
          raisedBy: { select: { id: true, name: true, role: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.directThread.findMany({
        include: {
          brand: { select: { id: true, name: true, city: true, isVerified: true } },
          influencer: { select: { id: true, name: true, city: true, isVerified: true } },
          messages: {
            include: {
              sender: { select: { id: true, name: true, role: true } },
            },
            orderBy: { createdAt: "asc" },
          },
        },
        orderBy: { updatedAt: "desc" },
      }),
    ]);

    return NextResponse.json({ users, campaigns, deals, disputes, directThreads });
  } catch (error) {
    console.error("GET /api/marketplace error:", error);
    return NextResponse.json(
      { error: "Failed to load marketplace data" },
      { status: 500 }
    );
  }
}

