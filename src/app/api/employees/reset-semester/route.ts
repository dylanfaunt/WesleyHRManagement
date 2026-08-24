import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/guard";
import * as employeeRepository from "@/lib/repositories/employeeRepository";

const bodySchema = z
  .object({
    lateCounts: z.boolean().default(false),
    personalDays: z.boolean().default(false),
    sickDays: z.boolean().default(false),
    noShowCounts: z.boolean().default(false),
    missedClockOutCounts: z.boolean().default(false),
  })
  .refine(
    (body) =>
      body.lateCounts ||
      body.personalDays ||
      body.sickDays ||
      body.noShowCounts ||
      body.missedClockOutCounts,
    { message: "Select at least one thing to reset" }
  );

// New semester/year — resets whichever of late-arrival counts, no-show
// counts, personal day balances, and sick day balances the admin selected,
// for every employee.
export async function POST(request: NextRequest) {
  const session = await requireAdmin();
  if (!session.ok) return session.response;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const { lateCounts, personalDays, sickDays, noShowCounts, missedClockOutCounts } = parsed.data;

  if (lateCounts) await employeeRepository.resetAllLateCounts();
  if (personalDays) await employeeRepository.resetAllPersonalBalances();
  if (sickDays) await employeeRepository.resetAllSickBalances();
  if (noShowCounts) await employeeRepository.resetAllNoShowCounts();
  if (missedClockOutCounts) await employeeRepository.resetAllMissedClockOutCounts();

  return new NextResponse(null, { status: 204 });
}
