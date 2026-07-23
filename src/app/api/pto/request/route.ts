import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireSession } from "@/lib/auth/guard";
import * as timeOffRequestRepository from "@/lib/repositories/timeOffRequestRepository";

const bodySchema = z
  .object({
    type: z.enum(["pto", "personal", "sick"]),
    start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    notes: z.string().max(1000).optional(),
  })
  .refine((body) => body.end_date >= body.start_date, {
    message: "end_date must be on or after start_date",
    path: ["end_date"],
  });

export async function POST(request: NextRequest) {
  const session = await requireSession();
  if (!session.ok) return session.response;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const created = await timeOffRequestRepository.create({
    employee_id: session.employeeId,
    ...parsed.data,
  });

  // TODO(milestone 5): notify admins via web push once VAPID is wired up.

  return NextResponse.json({ request: created }, { status: 201 });
}
