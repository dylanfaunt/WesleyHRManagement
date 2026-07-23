import { NextRequest, NextResponse } from "next/server";
import { runNoShowCheck } from "@/lib/attendance/noShowCheck";

function isAuthorized(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  return request.headers.get("authorization") === `Bearer ${secret}`;
}

export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const flagged = await runNoShowCheck();
  return NextResponse.json({ flagged });
}

export async function POST(request: NextRequest) {
  return GET(request);
}
