import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/guard";
import * as employeeRepository from "@/lib/repositories/employeeRepository";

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

  return NextResponse.json({ employee });
}

const patchSchema = z.object({
  full_name: z.string().trim().min(1).optional(),
  role: z.enum(["employee", "admin"]).optional(),
  active: z.boolean().optional(),
  pto_balance_days: z.number().optional(),
  personal_balance_days: z.number().optional(),
  sick_balance_days: z.number().optional(),
  late_clock_in_count: z.number().int().min(0).optional(),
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
    pto_balance_days,
    personal_balance_days,
    sick_balance_days,
    late_clock_in_count,
    resetPin,
  } = parsed.data;

  if (full_name !== undefined || role !== undefined || active !== undefined) {
    await employeeRepository.setActiveAndRole(id, { full_name, role, active });
  }

  const balanceUpdates: Partial<{
    pto_balance_days: number;
    personal_balance_days: number;
    sick_balance_days: number;
  }> = {};
  if (pto_balance_days !== undefined) balanceUpdates.pto_balance_days = pto_balance_days;
  if (personal_balance_days !== undefined) balanceUpdates.personal_balance_days = personal_balance_days;
  if (sick_balance_days !== undefined) balanceUpdates.sick_balance_days = sick_balance_days;
  if (Object.keys(balanceUpdates).length > 0) {
    await employeeRepository.updateBalances(id, balanceUpdates);
  }

  if (late_clock_in_count !== undefined) {
    await employeeRepository.setLateCount(id, late_clock_in_count);
  }

  if (resetPin) {
    await employeeRepository.resetPin(id);
  }

  const updated = await employeeRepository.findByIdForAdmin(id);
  return NextResponse.json({ employee: updated });
}
