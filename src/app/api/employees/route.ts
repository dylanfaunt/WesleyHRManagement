import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guard";
import * as employeeRepository from "@/lib/repositories/employeeRepository";

export async function GET() {
  const session = await requireAdmin();
  if (!session.ok) return session.response;

  const employees = await employeeRepository.findAllForAdmin();
  return NextResponse.json({ employees });
}
