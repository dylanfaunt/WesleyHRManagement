import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/guard";
import * as employeeRepository from "@/lib/repositories/employeeRepository";
import * as ministryAreaRepository from "@/lib/repositories/ministryAreaRepository";
import { hashPin, isPinTaken } from "@/lib/auth/pin";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAdmin();
  if (!session.ok) return session.response;

  const { id } = await params;
  const employee = await employeeRepository.findByIdForAdmin(id);
  if (!employee) {
    return NextResponse.json({ error: "Employee not found" }, { status: 404 });
  }

  const ministryAreaIds = await ministryAreaRepository.findAreaIdsForEmployee(id);
  return NextResponse.json({ employee: { ...employee, ministry_area_ids: ministryAreaIds } });
}

const patchSchema = z.object({
  full_name: z.string().trim().min(1).optional(),
  role: z.enum(["employee", "admin", "director"]).optional(),
  active: z.boolean().optional(),
  exempt_from_attendance: z.boolean().optional(),
  is_lead_director: z.boolean().optional(),
  personal_balance_days: z.number().optional(),
  sick_balance_days: z.number().optional(),
  late_clock_in_count: z.number().int().min(0).optional(),
  no_show_count: z.number().int().min(0).optional(),
  missed_clock_out_count: z.number().int().min(0).optional(),
  ministry_area_ids: z.array(z.string().uuid()).optional(),
  newPin: z.string().regex(/^\d{4}$/, "PIN must be exactly 4 digits").optional(),
  resetPin: z.literal(true).optional(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAdmin();
  if (!session.ok) return session.response;

  const { id } = await params;
  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const existing = await employeeRepository.findById(id);
  if (!existing) {
    return NextResponse.json({ error: "Employee not found" }, { status: 404 });
  }

  const {
    full_name,
    role,
    active,
    exempt_from_attendance,
    is_lead_director,
    personal_balance_days,
    sick_balance_days,
    late_clock_in_count,
    no_show_count,
    missed_clock_out_count,
    ministry_area_ids,
    newPin,
    resetPin,
  } = parsed.data;

  if (newPin) {
    if (await isPinTaken(newPin, id)) {
      return NextResponse.json({ error: "That PIN is already in use" }, { status: 409 });
    }
    await employeeRepository.setPinDirectly(id, await hashPin(newPin), newPin);
  } else if (resetPin) {
    await employeeRepository.resetPin(id);
  }

  if (
    full_name !== undefined ||
    role !== undefined ||
    active !== undefined ||
    exempt_from_attendance !== undefined ||
    is_lead_director !== undefined
  ) {
    await employeeRepository.setActiveAndRole(id, {
      full_name,
      role,
      active,
      exempt_from_attendance,
      is_lead_director,
    });
  }

  const balanceUpdates: Partial<{
    personal_balance_days: number;
    sick_balance_days: number;
  }> = {};
  if (personal_balance_days !== undefined) balanceUpdates.personal_balance_days = personal_balance_days;
  if (sick_balance_days !== undefined) balanceUpdates.sick_balance_days = sick_balance_days;
  if (Object.keys(balanceUpdates).length > 0) {
    await employeeRepository.updateBalances(id, balanceUpdates);
  }

  if (late_clock_in_count !== undefined) {
    await employeeRepository.setLateCount(id, late_clock_in_count);
  }

  if (no_show_count !== undefined) {
    await employeeRepository.setNoShowCount(id, no_show_count);
  }

  if (missed_clock_out_count !== undefined) {
    await employeeRepository.setMissedClockOutCount(id, missed_clock_out_count);
  }

  if (ministry_area_ids !== undefined) {
    await ministryAreaRepository.setForEmployee(id, ministry_area_ids);
  }

  const updated = await employeeRepository.findByIdForAdmin(id);
  const updatedMinistryAreaIds = await ministryAreaRepository.findAreaIdsForEmployee(id);
  return NextResponse.json({ employee: { ...updated, ministry_area_ids: updatedMinistryAreaIds } });
}
