import { prisma } from "@/lib/prisma";
import { createNotification } from "@/lib/notifications";

/**
 * Checks for FUNDED_HELD deals where the 72-hour influencer delivery deadline has passed
 * without a deliverable submission, and automatically refunds totalEscrowAmount to the Brand's Wallet.
 */
export async function processOverdueDeals(): Promise<void> {
  const now = new Date();

  try {
    const overdueDeals = await prisma.deal.findMany({
      where: {
        status: "FUNDED_HELD",
        deliveryDeadlineAt: { lte: now },
      },
      select: {
        id: true,
        brandId: true,
        influencerId: true,
        totalEscrowAmount: true,
        deliverableSummary: true,
      },
    });

    for (const deal of overdueDeals) {
      const refundMsg = `72h Delivery Delay Refund: ₹${deal.totalEscrowAmount.toLocaleString("en-IN")} for "${deal.deliverableSummary}" has been refunded to your Brand Wallet.`;

      await prisma.$transaction([
        prisma.deal.updateMany({
          where: { id: deal.id, status: "FUNDED_HELD" },
          data: { status: "REFUNDED" },
        }),
        prisma.user.update({
          where: { id: deal.brandId },
          data: { availableBalance: { increment: deal.totalEscrowAmount } },
        }),
        prisma.directThread.updateMany({
          where: { brandId: deal.brandId, influencerId: deal.influencerId },
          data: {
            negotiationStatus: "COMPLETED",
            lastMessageAt: now,
            lastMessagePreview: refundMsg.slice(0, 100),
            brandUnreadCount: { increment: 1 },
          },
        }),
      ]);

      const thread = await prisma.directThread.findUnique({
        where: {
          brandId_influencerId: {
            brandId: deal.brandId,
            influencerId: deal.influencerId,
          },
        },
        select: { id: true },
      });
      if (thread) {
        await prisma.directMessage.create({
          data: {
            threadId: thread.id,
            senderId: deal.influencerId,
            content: refundMsg,
          },
        });
      }

      await Promise.all([
        createNotification({
          userId: deal.brandId,
          type: "DEAL_REFUNDED",
          title: "72h Auto-Refund Credited",
          body: `₹${deal.totalEscrowAmount.toLocaleString("en-IN")} for "${deal.deliverableSummary}" was refunded to your Brand Wallet due to a 72h delivery delay.`,
          linkUrl: thread ? `/messages?threadId=${thread.id}` : "/discover",
          sendEmail: true,
        }),
        createNotification({
          userId: deal.influencerId,
          type: "DEAL_REFUNDED",
          title: "Deal Auto-Refunded (72h Deadline Missed)",
          body: `The 72h delivery window for "${deal.deliverableSummary}" expired without a live link submission, so escrow was refunded to the Brand.`,
          linkUrl: thread ? `/messages?threadId=${thread.id}` : "/creator/dashboard",
          sendEmail: true,
        }),
      ]);
    }
  } catch (error) {
    console.error("processOverdueDeals error:", error);
  }
}
