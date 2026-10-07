import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { DateTime } from "luxon";
import { requireSession } from "@/lib/auth/guard";
import * as timeOffRequestRepository from "@/lib/repositories/timeOffRequestRepository";
import * as employeeRepository from "@/lib/repositories/employeeRepository";
import { notifyAdmins, notifyLeadDirectors } from "@/lib/push/notify";
import { CHURCH_TIMEZONE } from "@/lib/hours/calculate";

const TYPE_LABEL = {
  personal: "personal day",
  sick: "sick day",
  late_arrival: "late arrival",
} as const;

// Personal days require 48 hours notice (sick days and late arrivals can be taken/reported day-of).
const PERSONAL_DAY_MIN_NOTICE_DAYS = 2;

function earliestPersonalDayDate(): string {
  return DateTime.now()
    .setZone(CHURCH_TIMEZONE)
    .plus({ days: PERSONAL_DAY_MIN_NOTICE_DAYS })
    .toISODate() as string;
}

const bodySchema = z
  .object({
    type: z.enum(["personal", "sick", "late_arrival"]),
    start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    notes: z.string().max(1000).optional(),
    arrival_time: z
      .string()
      .regex(/^\d{2}:\d{2}$/)
      .optional(),
  })
  .refine((body) => body.end_date >= body.start_date, {
    message: "end_date must be on or after start_date",
    path: ["end_date"],
  })
  .refine((body) => body.type !== "late_arrival" || body.start_date === body.end_date, {
    message: "Late-arrival requests must be for a single day",
    path: ["end_date"],
  })
  .refine((body) => body.type !== "late_arrival" || !!body.arrival_time, {
    message: "Time of arrival is required for a late-arrival request",
    path: ["arrival_time"],
  })
  .refine((body) => body.type !== "late_arrival" || !!body.notes?.trim(), {
    message: "An explanation is required for a late-arrival request",
    path: ["notes"],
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
  const dateRange =
    created.type === "late_arrival"
      ? `${created.start_date}${created.arrival_time ? ` at ${created.arrival_time.slice(0, 5)}` : ""}`
      : `${created.start_date} – ${created.end_date}`;
  await notifyAdmins({
    title: "New time-off request",
    body: `${employee?.full_name ?? "An employee"} requested ${TYPE_LABEL[created.type]} (${dateRange})`,
    url: "/admin/requests",
  });

  if (
    created.type !== "late_arrival" &&
    (employee?.role === "director" || employee?.role === "admin")
  ) {
    await notifyLeadDirectors(
      {
        title: "Director time-off request",
        body: `${employee?.full_name ?? "A director or admin"} requested ${TYPE_LABEL[created.type]} (${dateRange})`,
        url: "/director",
      },
      session.employeeId
    );
  }

  return NextResponse.json({ request: created }, { status: 201 });
}
