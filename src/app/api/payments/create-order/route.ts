import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const amountInRupees = Number(body?.amountInRupees || 0);
    if (!amountInRupees || amountInRupees < 100) {
      return NextResponse.json(
        { error: "Minimum payable amount is ₹100." },
        { status: 400 }
      );
    }

    const amountPaise = Math.round(amountInRupees * 100);
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (keyId && keySecret) {
      const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
      const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Basic ${auth}`,
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: "INR",
          receipt: `kaika_${Date.now()}`,
        }),
      });

      if (rzpRes.ok) {
        const order = (await rzpRes.json()) as { id: string; amount: number };
        return NextResponse.json({
          mode: "razorpay",
          keyId,
          orderId: order.id,
          amountPaise: order.amount,
        });
      }
    }

    // Local / Sandbox Gateway Order
    return NextResponse.json({
      mode: "sandbox",
      orderId: `order_kaika_${Date.now().toString(36).toUpperCase()}`,
      amountPaise,
    });
  } catch (error) {
    console.error("POST /api/payments/create-order error:", error);
    return NextResponse.json(
      { error: "Failed to initialize payment gateway." },
      { status: 500 }
    );
  }
}
