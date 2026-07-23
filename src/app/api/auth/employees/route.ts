import { NextResponse } from "next/server";
import * as employeeRepository from "@/lib/repositories/employeeRepository";

// Public (pre-login) — populates the name dropdown on /login, same shape as
// the kiosk equivalent. No sensitive fields (no pin_hash, no balances).
export async function GET() {
  const employees = await employeeRepository.findActiveForDropdown();
  return NextResponse.json({ employees });
}
