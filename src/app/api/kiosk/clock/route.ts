import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireKioskCookie } from "@/lib/kiosk";
import { verifyPin } from "@/lib/auth/pin";
import { isLockedOut, registerFailedAttempt, clearFailedAttempts } from "@/lib/auth/rateLimit";
import * as employeeRepository from "@/lib/repositories/employeeRepository";
import * as clockEventRepository from "@/lib/repositories/clockEventRepository";
import { checkAndRecordLateArrival } from "@/lib/attendance/lateTracking";
import { notifyAdmins } from "@/lib/push/notify";

const bodySchema = z.object({
  employee_id: z.string().uuid(),
  pin: z.string(),
});

export async function POST(request: NextRequest) {
  if (!(await requireKioskCookie())) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const { employee_id, pin } = parsed.data;

  const employee = await employeeRepository.findById(employee_id);
  if (!employee || !employee.active) {
    return NextResponse.json({ error: "Employee not found" }, { status: 404 });
  }

  if (employee.pin_hash === null) {
    return NextResponse.json(
      { error: "not_set_up", message: "This employee needs to set up a PIN first" },
      { status: 400 }
    );
  }

  if (isLockedOut(employee)) {
    return NextResponse.json(
      { error: "locked", message: "Too many attempts. Try again in a few minutes." },
      { status: 423 }
    );
  }

  const validPin = await verifyPin(pin, employee.pin_hash);
  if (!validPin) {
    await registerFailedAttempt(employee);
    return NextResponse.json(
      { error: "invalid_pin", message: "Incorrect PIN" },
      { status: 401 }
    );
  }

  await clearFailedAttempts(employee.id);

  const lastEvent = await clockEventRepository.findLastForEmployee(employee.id);
  const nextType = lastEvent?.event_type === "clock_in" ? "clock_out" : "clock_in";

  const event = await clockEventRepository.insert({
    employee_id: employee.id,
    event_type: nextType,
  });

  if (nextType === "clock_in") {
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
