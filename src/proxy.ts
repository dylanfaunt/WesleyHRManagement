import { NextRequest, NextResponse } from "next/server";
import {
  KIOSK_COOKIE_NAME,
  kioskCookieOptions,
  matchesKioskSecret,
  signKioskToken,
  verifyKioskToken,
} from "@/lib/kiosk";
import {
  SESSION_COOKIE_NAME,
  sessionCookieOptions,
  signSessionToken,
  verifySessionToken,
} from "@/lib/auth/session";

export const config = {
  matcher: ["/kiosk/:path*", "/api/kiosk/:path*", "/dashboard/:path*"],
};

export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  if (pathname.startsWith("/api/kiosk")) {
    const valid = await verifyKioskToken(request.cookies.get(KIOSK_COOKIE_NAME)?.value);
    if (!valid) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return NextResponse.next();
  }

  if (pathname.startsWith("/kiosk")) {
    const keyParam = searchParams.get("key");

    // /kiosk page: bootstrap via ?key=, or require the existing cookie
    if (keyParam && matchesKioskSecret(keyParam)) {
      const token = await signKioskToken();
      const cleanUrl = request.nextUrl.clone();
      cleanUrl.searchParams.delete("key");
      const response = NextResponse.redirect(cleanUrl);
      response.cookies.set(KIOSK_COOKIE_NAME, token, kioskCookieOptions);
      return response;
    }

    const valid = await verifyKioskToken(request.cookies.get(KIOSK_COOKIE_NAME)?.value);
    if (!valid) {
      return new NextResponse("Not found.", { status: 404 });
    }

    return NextResponse.next();
  }

  if (pathname.startsWith("/dashboard")) {
    const session = await verifySessionToken(request.cookies.get(SESSION_COOKIE_NAME)?.value);
    if (!session) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.search = "";
      return NextResponse.redirect(loginUrl);
    }

    // Sliding expiry: re-issue a fresh-expiry cookie on every authenticated page visit.
    const response = NextResponse.next();
    const refreshed = await signSessionToken({ sub: session.sub, role: session.role });
    response.cookies.set(SESSION_COOKIE_NAME, refreshed, sessionCookieOptions);
    return response;
  }

  return NextResponse.next();
}
