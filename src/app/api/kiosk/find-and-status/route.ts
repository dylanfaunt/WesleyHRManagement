import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireKioskCookie } from "@/lib/kiosk";
import { findEmployeeByPin } from "@/lib/auth/pin";
import * as clockEventRepository from "@/lib/repositories/clockEventRepository";

const bodySchema = z.object({
  pin: z.string(),
});

// PIN-first kiosk lookup: given just a PIN, find which active employee it
// belongs to (bcrypt-compares against everyone with a PIN set — no reverse
// index is possible on a salted hash) and report their current clocked
// in/out status so the kiosk can show it before they pick an action.
export async function POST(request: NextRequest) {
  if (!(await requireKioskCookie())) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const employee = await findEmployeeByPin(parsed.data.pin);
  if (!employee) {
    return NextResponse.json(
      { error: "not_found", message: "PIN not recognized" },
      { status: 404 }
    );
  }

  const lastEvent = await clockEventRepository.findLastForEmployee(employee.id);

  return NextResponse.json({
    employee_id: employee.id,
    full_name: employee.full_name,
    status: lastEvent?.event_type === "clock_in" ? "clocked_in" : "clocked_out",
    since: lastEvent?.occurred_at ?? null,
  });
}
