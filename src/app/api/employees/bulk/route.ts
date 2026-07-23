import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/guard";
import * as employeeRepository from "@/lib/repositories/employeeRepository";

const bodySchema = z.object({
  full_names: z.array(z.string().trim().min(1)).min(1).max(200),
  role: z.enum(["employee", "admin"]).default("employee"),
});

// No PINs are set here — each employee chooses their own the first time
// they select their name on the kiosk or staff login.
export async function POST(request: NextRequest) {
  const session = await requireAdmin();
  if (!session.ok) return session.response;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const created = await employeeRepository.createMany(
    parsed.data.full_names,
    parsed.data.role
  );

  return NextResponse.json({ employees: created, count: created.length }, { status: 201 });
}
