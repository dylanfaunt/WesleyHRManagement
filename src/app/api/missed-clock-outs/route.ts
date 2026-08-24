import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guard";
import * as missedClockOutRepository from "@/lib/repositories/missedClockOutRepository";
import * as employeeRepository from "@/lib/repositories/employeeRepository";

export async function GET() {
  const session = await requireAdmin();
  if (!session.ok) return session.response;

  const flags = await missedClockOutRepository.findUnresolved();

  const employees = await employeeRepository.findByIds(flags.map((f) => f.employee_id));
  const nameById = new Map(employees.map((e) => [e.id, e.full_name]));

  return NextResponse.json({
    flags: flags.map((f) => ({
      id: f.id,
      employee_id: f.employee_id,
      full_name: nameById.get(f.employee_id) ?? "Unknown",
      date: f.date,
    })),
  });
}
