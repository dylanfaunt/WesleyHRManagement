import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin, requireSession } from "@/lib/auth/guard";
import * as ministryAreaRepository from "@/lib/repositories/ministryAreaRepository";

// Any signed-in employee can list areas (needed for the employee-edit
// ministry-area checkboxes and the creation form) — only creating/editing
// the list itself is admin-only.
export async function GET() {
  const session = await requireSession();
  if (!session.ok) return session.response;

  const areas = await ministryAreaRepository.findAll();
  return NextResponse.json({ areas });
}

const createSchema = z.object({
  name: z.string().trim().min(1),
});

export async function POST(request: NextRequest) {
  const session = await requireAdmin();
  if (!session.ok) return session.response;

  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const area = await ministryAreaRepository.create(parsed.data.name);
  return NextResponse.json({ area }, { status: 201 });
}
