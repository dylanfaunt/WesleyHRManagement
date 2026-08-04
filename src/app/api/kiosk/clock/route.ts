import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireKioskCookie } from "@/lib/kiosk";
import { verifyPin } from "@/lib/auth/pin";
import * as employeeRepository from "@/lib/repositories/employeeRepository";
import * as clockEventRepository from "@/lib/repositories/clockEventRepository";
import { checkAndRecordLateArrival } from "@/lib/attendance/lateTracking";
import { notifyAdmins } from "@/lib/push/notify";

const bodySchema = z.object({
  employee_id: z.string().uuid(),
  pin: z.string(),
  event_type: z.enum(["clock_in", "clock_out"]),
});

// The employee explicitly picks Clock In or Clock Out on the kiosk (after
// find-and-status shows their current state) — this route re-verifies the
// PIN (never trust a client-supplied employee_id without re-checking the
// credential at the point of the state-changing action) but does NOT
// validate the chosen action against their last event. Deliberately no
// rejection on a "mismatched" choice — e.g. forgetting to clock out
// yesterday and clocking in fresh today is valid, not an error.
export async function POST(request: NextRequest) {
  if (!(await requireKioskCookie())) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const { employee_id, pin, event_type } = parsed.data;

  const employee = await employeeRepository.findById(employee_id);
  if (!employee || !employee.active || !employee.pin_hash) {
    return NextResponse.json({ error: "Employee not found" }, { status: 404 });
  }

  const validPin = await verifyPin(pin, employee.pin_hash);
  if (!validPin) {
    return NextResponse.json(
      { error: "invalid_pin", message: "Incorrect PIN" },
      { status: 401 }
    );
  }

  const event = await clockEventRepository.insert({
    employee_id: employee.id,
    event_type,
  });

  if (event_type === "clock_in") {
    await employeeRepository.clearReminderFlag(employee.id);

    const { shouldAlertAdmins, count } = await checkAndRecordLateArrival(
      employee.id,
      event.occurred_at
    );
    if (shouldAlertAdmins) {
      await notifyAdmins({
        title: "Late-arrival alert",
        body: `${employee.full_name} has reached ${count} late clock-ins this semester`,
        url: `/admin/employees/${employee.id}`,
      });
    }
  }

  return NextResponse.json({
    event_type: event.event_type,
    occurred_at: event.occurred_at,
    employee_name: employee.full_name,
  });
}
