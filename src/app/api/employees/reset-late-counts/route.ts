import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guard";
import * as employeeRepository from "@/lib/repositories/employeeRepository";

// Semester reset — clears every employee's late-arrival count and re-arms the alert.
export async function POST() {
  const session = await requireAdmin();
  if (!session.ok) return session.response;

  await employeeRepository.resetAllLateCounts();
  return new NextResponse(null, { status: 204 });
}
