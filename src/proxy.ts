import { NextRequest, NextResponse } from "next/server";
import {
  KIOSK_COOKIE_NAME,
  kioskCookieOptions,
  matchesKioskSecret,
  signKioskToken,
  verifyKioskToken,
} from "@/lib/kiosk";

export const config = {
  matcher: ["/kiosk/:path*", "/api/kiosk/:path*"],
};

export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const existingCookie = request.cookies.get(KIOSK_COOKIE_NAME)?.value;
  const keyParam = searchParams.get("key");

  if (pathname.startsWith("/api/kiosk")) {
    const valid = await verifyKioskToken(existingCookie);
    if (!valid) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return NextResponse.next();
  }

  // /kiosk page: bootstrap via ?key=, or require the existing cookie
  if (keyParam && matchesKioskSecret(keyParam)) {
    const token = await signKioskToken();
    const cleanUrl = request.nextUrl.clone();
    cleanUrl.searchParams.delete("key");
    const response = NextResponse.redirect(cleanUrl);
    response.cookies.set(KIOSK_COOKIE_NAME, token, kioskCookieOptions);
    return response;
  }

  const valid = await verifyKioskToken(existingCookie);
  if (!valid) {
    return new NextResponse("Not found.", { status: 404 });
  }

  return NextResponse.next();
}
