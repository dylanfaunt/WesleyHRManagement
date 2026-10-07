import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/guard";
import * as employeeRepository from "@/lib/repositories/employeeRepository";
import * as ministryAreaRepository from "@/lib/repositories/ministryAreaRepository";
import { hashPin, isPinTaken } from "@/lib/auth/pin";

const bodySchema = z.object({
  entries: z
    .array(
      z.object({
        full_name: z.string().trim().min(1),
        pin: z.string().regex(/^\d{4}$/, "PIN must be exactly 4 digits"),
      })
    )
    .min(1)
    .max(200),
  role: z.enum(["employee", "admin", "director"]).default("employee"),
  ministry_area_ids: z.array(z.string().uuid()).default([]),
});

// Admin assigns each PIN directly (communicated offline) — all-or-nothing:
// if any PIN is a duplicate (within the batch or against an existing
// employee), nothing is created.
export async function POST(request: NextRequest) {
  const session = await requireAdmin();
  if (!session.ok) return session.response;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const { entries, role, ministry_area_ids } = parsed.data;

  const pins = entries.map((e) => e.pin);
  const dupesInBatch = [...new Set(pins.filter((pin, i) => pins.indexOf(pin) !== i))];
  if (dupesInBatch.length > 0) {
    return NextResponse.json(
      { error: `Duplicate PINs in this batch: ${dupesInBatch.join(", ")}` },
      { status: 400 }
    );
  }

  for (const entry of entries) {
    if (await isPinTaken(entry.pin)) {
      return NextResponse.json(
        { error: `PIN ${entry.pin} (for ${entry.full_name}) is already in use` },
        { status: 409 }
      );
    }
  }

  const hashedEntries = await Promise.all(
    entries.map(async (entry) => ({
      full_name: entry.full_name,
      pin_hash: await hashPin(entry.pin),
      pin: entry.pin,
    }))
  );

  const created = await employeeRepository.createManyWithPins(hashedEntries, role);

  if (ministry_area_ids.length > 0) {
    await Promise.all(
      created.map((employee) => ministryAreaRepository.setForEmployee(employee.id, ministry_area_ids))
    );
  }

  return NextResponse.json({ employees: created, count: created.length }, { status: 201 });
}
