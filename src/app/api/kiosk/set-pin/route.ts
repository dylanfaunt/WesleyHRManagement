import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireKioskCookie } from "@/lib/kiosk";
import { hashPin, isValidPinFormat } from "@/lib/auth/pin";
import * as employeeRepository from "@/lib/repositories/employeeRepository";

const bodySchema = z.object({
  employee_id: z.string().uuid(),
  pin: z.string(),
  confirmPin: z.string(),
});

export async function POST(request: NextRequest) {
  if (!(await requireKioskCookie())) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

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
  const applied = await employeeRepository.setInitialPinHash(employee_id, pinHash);
  if (!applied) {
    return NextResponse.json(
      { error: "PIN already set up for this employee" },
      { status: 409 }
    );
  }

  return NextResponse.json({ success: true, full_name: employee.full_name });
}
