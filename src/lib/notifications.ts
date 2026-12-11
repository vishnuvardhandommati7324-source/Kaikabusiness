import { prisma } from "@/lib/prisma";

export type NotificationType =
  | "DEAL_FUNDED"
  | "LIVE_SUBMITTED"
  | "DEAL_RELEASED"
  | "DEAL_REFUNDED"
  | "DEAL_DISPUTED"
  | "NEW_OFFER"
  | "NEW_MESSAGE"
  | "MESSAGE_REQUEST";

interface CreateNotificationInput {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  linkUrl?: string;
  sendEmail?: boolean;
}

async function sendNotificationEmail(toEmail: string, title: string, body: string) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.info(`[Kaika Notify Email -> ${toEmail}] ${title}: ${body}`);
    return;
  }

  const fromAddress = process.env.RESEND_FROM_EMAIL || "Kaika Business <notifications@kaikabusiness.com>";
  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [toEmail],
        subject: `Kaika Business: ${title}`,
        html: `<div style="font-family:sans-serif;max-width:520px;margin:0 auto;padding:20px;border:1px solid #e2e8f0;border-radius:12px;">
          <h2 style="color:#0F1E36;margin:0 0 8px;">${title}</h2>
          <p style="color:#334155;font-size:14px;line-height:1.5;">${body}</p>
          <p style="color:#64748b;font-size:12px;margin-top:16px;">Kaika Business Escrow &amp; Creator Marketplace</p>
        </div>`,
      }),
    });
  } catch (err) {
    console.error("Failed to send notification email:", err);
  }
}

export async function createNotification({
  userId,
  type,
  title,
  body,
  linkUrl,
  sendEmail = false,
}: CreateNotificationInput) {
  try {
    const notification = await prisma.notification.create({
      data: {
        userId,
        type,
        title,
        body,
        linkUrl: linkUrl ?? null,
      },
    });

    if (sendEmail) {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { email: true },
      });
      if (user?.email) {
        await sendNotificationEmail(user.email, title, body);
      }
    }

    return notification;
  } catch (error) {
    console.error("createNotification error:", error);
    return null;
  }
}
