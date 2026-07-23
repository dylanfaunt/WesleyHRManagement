import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { verifyPin } from "@/lib/auth/pin";
import { isLockedOut, registerFailedAttempt, clearFailedAttempts } from "@/lib/auth/rateLimit";
import { signSessionToken, sessionCookieOptions, SESSION_COOKIE_NAME } from "@/lib/auth/session";
import * as employeeRepository from "@/lib/repositories/employeeRepository";

const bodySchema = z.object({
  employee_id: z.string().uuid(),
  pin: z.string(),
});

export async function POST(request: NextRequest) {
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

  const token = await signSessionToken({ sub: employee.id, role: employee.role });
  const response = NextResponse.json({
    employee: { id: employee.id, full_name: employee.full_name, role: employee.role },
  });
  response.cookies.set(SESSION_COOKIE_NAME, token, sessionCookieOptions);
  return response;
}
