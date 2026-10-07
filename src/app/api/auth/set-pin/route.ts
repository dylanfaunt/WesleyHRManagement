import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { hashPin, isValidPinFormat } from "@/lib/auth/pin";
import { signSessionToken, sessionCookieOptions, SESSION_COOKIE_NAME } from "@/lib/auth/session";
import * as employeeRepository from "@/lib/repositories/employeeRepository";

const bodySchema = z.object({
  employee_id: z.string().uuid(),
  pin: z.string(),
  confirmPin: z.string(),
});

// Public (pre-login) — first-time PIN setup, staff equivalent of /api/kiosk/set-pin.
// On success, logs the employee in immediately (same as /api/auth/login).
export async function POST(request: NextRequest) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const { employee_id, pin, confirmPin } = parsed.data;

  if (pin !== confirmPin) {
    return NextResponse.json({ error: "PINs do not match" }, { status: 400 });
  }
  if (!isValidPinFormat(pin)) {
    return NextResponse.json(
      { error: "PIN must be exactly 4 digits" },
      { status: 400 }
    );
  }

  const employee = await employeeRepository.findById(employee_id);
  if (!employee || !employee.active) {
    return NextResponse.json({ error: "Employee not found" }, { status: 404 });
  }
  if (employee.pin_hash !== null) {
    return NextResponse.json(
      { error: "PIN already set up for this employee" },
      { status: 409 }
    );
  }

  const pinHash = await hashPin(pin);
  const applied = await employeeRepository.setInitialPinHash(employee_id, pinHash, pin);
  if (!applied) {
    return NextResponse.json(
      { error: "PIN already set up for this employee" },
      { status: 409 }
    );
  }

  const token = await signSessionToken({ sub: employee.id, role: employee.role });
  const response = NextResponse.json({
    employee: { id: employee.id, full_name: employee.full_name, role: employee.role },
  });
  response.cookies.set(SESSION_COOKIE_NAME, token, sessionCookieOptions);
  return response;
}
