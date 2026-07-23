import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export const KIOSK_COOKIE_NAME = process.env.KIOSK_COOKIE_NAME || "wtc_kiosk";
const KIOSK_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365; // ~1 year

function getKioskSecretKey(): string {
  const secret = process.env.KIOSK_SECRET_KEY;
  if (!secret) {
    throw new Error("KIOSK_SECRET_KEY must be set (see .env.example)");
  }
  return secret;
}

function getSigningKey(): Uint8Array {
  return new TextEncoder().encode(getKioskSecretKey());
}

/** Constant-time compare of the `?key=` query param against KIOSK_SECRET_KEY. */
export function matchesKioskSecret(candidate: string | null): boolean {
  if (!candidate) return false;
  const secret = getKioskSecretKey();
  if (candidate.length !== secret.length) return false;

  let diff = 0;
  for (let i = 0; i < secret.length; i++) {
    diff |= candidate.charCodeAt(i) ^ secret.charCodeAt(i);
  }
  return diff === 0;
}

/** Signed token proving "this browser presented the kiosk key" — not the raw secret itself. */
export async function signKioskToken(): Promise<string> {
  return new SignJWT({ scope: "kiosk" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${KIOSK_COOKIE_MAX_AGE_SECONDS}s`)
    .sign(getSigningKey());
}

export async function verifyKioskToken(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, getSigningKey());
    return payload.scope === "kiosk";
  } catch {
    return false;
  }
}

/**
 * Belt-and-suspenders check called from inside each /api/kiosk/* route handler
 * itself — never trust that middleware ran/matched correctly as the only gate.
 */
export async function requireKioskCookie(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(KIOSK_COOKIE_NAME)?.value;
  return verifyKioskToken(token);
}

export const kioskCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: KIOSK_COOKIE_MAX_AGE_SECONDS,
};
