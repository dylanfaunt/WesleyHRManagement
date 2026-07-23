import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth/guard";

export async function GET() {
  const session = await requireSession();
  if (!session.ok) return session.response;

  const publicKey = process.env.VAPID_PUBLIC_KEY;
  if (!publicKey) {
    return NextResponse.json({ error: "Push not configured" }, { status: 503 });
  }

  return NextResponse.json({ publicKey });
}
