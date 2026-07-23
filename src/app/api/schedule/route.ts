import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/guard";
import * as workScheduleRepository from "@/lib/repositories/workScheduleRepository";

export async function GET() {
  const session = await requireAdmin();
  if (!session.ok) return session.response;

  const days = await workScheduleRepository.findAll();
  return NextResponse.json({ days });
}

const dayUpdateSchema = z.object({
  day_of_week: z.number().int().min(1).max(7),
  is_work_day: z.boolean(),
  late_threshold_time: z
    .string()
    .regex(/^\d{2}:\d{2}(:\d{2})?$/)
    .nullable(),
});

const bodySchema = z.object({
  days: z.array(dayUpdateSchema),
});

export async function PATCH(request: NextRequest) {
  const session = await requireAdmin();
  if (!session.ok) return session.response;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  for (const day of parsed.data.days) {
    await workScheduleRepository.updateDay(day.day_of_week, {
      is_work_day: day.is_work_day,
      late_threshold_time: day.is_work_day ? day.late_threshold_time : null,
    });
  }

  const days = await workScheduleRepository.findAll();
  return NextResponse.json({ days });
}
