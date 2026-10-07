import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/guard";
import * as employeeRepository from "@/lib/repositories/employeeRepository";
import * as ministryAreaRepository from "@/lib/repositories/ministryAreaRepository";
import { hashPin, isPinTaken } from "@/lib/auth/pin";

export async function GET(request: NextRequest) {
  const session = await requireAdmin();
  if (!session.ok) return session.response;

  const includeInactive = request.nextUrl.searchParams.get("includeInactive") === "true";
  const employees = await employeeRepository.findAllForAdmin({ includeInactive });
  return NextResponse.json({ employees });
}

const createSchema = z.object({
  full_name: z.string().trim().min(1),
  role: z.enum(["employee", "admin", "director"]).default("employee"),
  pin: z.string().regex(/^\d{4}$/, "PIN must be exactly 4 digits"),
  ministry_area_ids: z.array(z.string().uuid()).default([]),
  exempt_from_attendance: z.boolean().default(false),
});

// Admin assigns the PIN directly at creation — communicated to the
// employee offline. No self-setup step for employees created this way.
export async function POST(request: NextRequest) {
  const session = await requireAdmin();
  if (!session.ok) return session.response;

  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const { full_name, role, pin, ministry_area_ids, exempt_from_attendance } = parsed.data;

  if (await isPinTaken(pin)) {
    return NextResponse.json({ error: "That PIN is already in use" }, { status: 409 });
  }

  const pinHash = await hashPin(pin);
  const created = await employeeRepository.createWithPin({
    full_name,
    role,
    pin_hash: pinHash,
    pin,
    exempt_from_attendance,
  });

  if (ministry_area_ids.length > 0) {
    await ministryAreaRepository.setForEmployee(created.id, ministry_area_ids);
  }

  const employee = await employeeRepository.findByIdForAdmin(created.id);
  return NextResponse.json({ employee }, { status: 201 });
}
