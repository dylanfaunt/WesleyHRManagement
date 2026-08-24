import { NextRequest, NextResponse } from "next/server";
import { runNoShowCheck } from "@/lib/attendance/noShowCheck";
import { runMissedClockOutCheck } from "@/lib/attendance/missedClockOutCheck";

function isAuthorized(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  return request.headers.get("authorization") === `Bearer ${secret}`;
}

// Both checks are folded into this single daily cron (rather than adding a
// third cron entry) to stay conservative with the Vercel Hobby plan's cron
// limits — see vercel.json.
export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [flagged, missedClockOuts] = await Promise.all([
    runNoShowCheck(),
    runMissedClockOutCheck(),
  ]);
  return NextResponse.json({ flagged, missedClockOuts });
}

export async function POST(request: NextRequest) {
  return GET(request);
}
