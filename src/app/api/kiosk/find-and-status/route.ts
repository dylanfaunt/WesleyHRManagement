import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireKioskCookie } from "@/lib/kiosk";
import * as employeeRepository from "@/lib/repositories/employeeRepository";
import * as clockEventRepository from "@/lib/repositories/clockEventRepository";
import { getRedisClient } from "@/lib/redis";

const bodySchema = z.object({
  pin: z.string(),
});

const PIN_CACHE_KEY = "kiosk:pins";
// Bounds how long a cache-aside write (below) can live if it lands outside
// the cron's own window — the daily warm-pin-cache cron overwrites this
// every morning regardless, so this is just a safety net.
const PIN_CACHE_TTL_SECONDS = 12 * 60 * 60;

interface CachedPinEntry {
  id: string;
  full_name: string;
}

// PIN-first kiosk lookup: given just a PIN, find which active employee it
// belongs to, and report their current clocked in/out status so the kiosk
// can show it before they pick an action. Identification is a Redis hash
// lookup (warmed daily by a cron, see /api/cron/warm-pin-cache) backed by a
// direct DB lookup on cache miss — no bcrypt on this path anymore; pin_hash
// stays in place for dashboard login.
export async function POST(request: NextRequest) {
  if (!(await requireKioskCookie())) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const { pin } = parsed.data;
  const redis = getRedisClient();

  let identity: CachedPinEntry | null = await redis.hget<CachedPinEntry>(PIN_CACHE_KEY, pin);

  if (!identity) {
    const fromDb = await employeeRepository.findActiveByPin(pin);
    if (fromDb) {
      identity = { id: fromDb.id, full_name: fromDb.full_name };
      await redis.hset(PIN_CACHE_KEY, { [pin]: identity });
      await redis.expire(PIN_CACHE_KEY, PIN_CACHE_TTL_SECONDS);
    }
  }

  if (!identity) {
    return NextResponse.json(
      { error: "not_found", message: "PIN not recognized" },
      { status: 404 }
    );
  }

  const lastEvent = await clockEventRepository.findLastForEmployee(identity.id);

  return NextResponse.json({
    employee_id: identity.id,
    full_name: identity.full_name,
    status: lastEvent?.event_type === "clock_in" ? "clocked_in" : "clocked_out",
    since: lastEvent?.occurred_at ?? null,
  });
}
