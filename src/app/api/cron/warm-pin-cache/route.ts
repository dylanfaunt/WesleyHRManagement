import { NextRequest, NextResponse } from "next/server";
import * as employeeRepository from "@/lib/repositories/employeeRepository";
import { getRedisClient } from "@/lib/redis";

const PIN_CACHE_KEY = "kiosk:pins";
// Runs ~7:30am church time; kiosk clock-ins are only ever morning/evening,
// so this just needs to outlive the day without living forever. Tomorrow's
// run replaces it regardless.
const PIN_CACHE_TTL_SECONDS = 12 * 60 * 60;

function isAuthorized(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  return request.headers.get("authorization") === `Bearer ${secret}`;
}

async function warmCache(): Promise<number> {
  const employees = await employeeRepository.findForPinCache();
  const redis = getRedisClient();

  await redis.del(PIN_CACHE_KEY);
  if (employees.length === 0) return 0;

  const fields = Object.fromEntries(
    employees.map((e) => [e.pin as string, { id: e.id, full_name: e.full_name }])
  );
  await redis.hset(PIN_CACHE_KEY, fields);
  await redis.expire(PIN_CACHE_KEY, PIN_CACHE_TTL_SECONDS);

  return employees.length;
}

export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const cached = await warmCache();
  return NextResponse.json({ cached });
}

export async function POST(request: NextRequest) {
  return GET(request);
}
