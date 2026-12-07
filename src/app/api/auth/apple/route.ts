import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const clientId = process.env.APPLE_CLIENT_ID;
  const origin = req.nextUrl.origin;

  if (clientId) {
    const redirectUri = `${origin}/api/auth/apple/callback`;
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      response_mode: "form_post",
      scope: "name email",
    });
    return NextResponse.redirect(
      `https://appleid.apple.com/auth/authorize?${params.toString()}`
    );
  }

  // Local dev fallback when Apple OAuth credentials are not configured
  return NextResponse.redirect(new URL("/api/auth/apple/callback?demo=1", origin));
}
