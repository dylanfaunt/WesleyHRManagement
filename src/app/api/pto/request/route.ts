import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { DateTime } from "luxon";
import { requireSession } from "@/lib/auth/guard";
import * as timeOffRequestRepository from "@/lib/repositories/timeOffRequestRepository";
import * as employeeRepository from "@/lib/repositories/employeeRepository";
import { notifyAdmins } from "@/lib/push/notify";
import { CHURCH_TIMEZONE } from "@/lib/hours/calculate";

const TYPE_LABEL = { personal: "personal day", sick: "sick day" } as const;

// Personal days require 48 hours notice (sick days can be taken day-of).
const PERSONAL_DAY_MIN_NOTICE_DAYS = 2;

function earliestPersonalDayDate(): string {
  return DateTime.now()
    .setZone(CHURCH_TIMEZONE)
    .plus({ days: PERSONAL_DAY_MIN_NOTICE_DAYS })
    .toISODate() as string;
}

const bodySchema = z
  .object({
    type: z.enum(["personal", "sick"]),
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

  if (parsed.data.type === "personal" && parsed.data.start_date < earliestPersonalDayDate()) {
    return NextResponse.json(
      {
        error: `Personal days require 48 hours notice — the earliest available date is ${earliestPersonalDayDate()}`,
      },
      { status: 400 }
    );
  }

  const created = await timeOffRequestRepository.create({
    employee_id: session.employeeId,
    ...parsed.data,
  });

  const employee = await employeeRepository.findById(session.employeeId);
  await notifyAdmins({
    title: "New time-off request",
    body: `${employee?.full_name ?? "An employee"} requested ${TYPE_LABEL[created.type]} (${created.start_date} – ${created.end_date})`,
    url: "/admin/requests",
  });

  return NextResponse.json({ request: created }, { status: 201 });
}
