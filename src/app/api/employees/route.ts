import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/guard";
import * as employeeRepository from "@/lib/repositories/employeeRepository";

export async function GET(request: NextRequest) {
  const session = await requireAdmin();
  if (!session.ok) return session.response;

  const includeInactive = request.nextUrl.searchParams.get("includeInactive") === "true";
  const employees = await employeeRepository.findAllForAdmin({ includeInactive });
  return NextResponse.json({ employees });
}

const createSchema = z.object({
  full_name: z.string().trim().min(1),
  role: z.enum(["employee", "admin"]).default("employee"),
});

// No PIN is set here — the employee chooses their own the first time they
// select their name on the kiosk or staff login.
export async function POST(request: NextRequest) {
  const session = await requireAdmin();
  if (!session.ok) return session.response;

  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const created = await employeeRepository.create(parsed.data);
  const employee = await employeeRepository.findByIdForAdmin(created.id);

  return NextResponse.json({ employee }, { status: 201 });
}
