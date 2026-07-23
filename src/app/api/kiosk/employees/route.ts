import { NextResponse } from "next/server";
import { requireKioskCookie } from "@/lib/kiosk";
import * as employeeRepository from "@/lib/repositories/employeeRepository";

export async function GET() {
  if (!(await requireKioskCookie())) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const employees = await employeeRepository.findActiveForDropdown();
  return NextResponse.json({ employees });
}
