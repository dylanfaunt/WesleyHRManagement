import { NextRequest, NextResponse } from "next/server";
import { DateTime } from "luxon";
import * as employeeRepository from "@/lib/repositories/employeeRepository";
import * as clockEventRepository from "@/lib/repositories/clockEventRepository";
import { calculateHours, CHURCH_TIMEZONE } from "@/lib/hours/calculate";
import { notifyEmployee } from "@/lib/push/notify";
import type { ClockEventRow } from "@/lib/types";

const LOOKBACK_DAYS = 7;

function isAuthorized(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  return request.headers.get("authorization") === `Bearer ${secret}`;
}

async function runCheck(): Promise<number> {
  const thresholdHours = Number(process.env.STILL_CLOCKED_IN_THRESHOLD_HOURS ?? "12");
  const now = DateTime.now().setZone(CHURCH_TIMEZONE);
  const rangeStart = now.minus({ days: LOOKBACK_DAYS });

  const [employees, events] = await Promise.all([
    employeeRepository.findAllForAdmin(),
    clockEventRepository.listAllInRange(
      rangeStart.toUTC().toISO() as string,
      now.toUTC().toISO() as string
    ),
  ]);

  const eventsByEmployee = new Map<string, ClockEventRow[]>();
  for (const event of events) {
    const list = eventsByEmployee.get(event.employee_id);
    if (list) {
      list.push(event);
    } else {
      eventsByEmployee.set(event.employee_id, [event]);
    }
  }

  let remindersSent = 0;

  for (const employee of employees) {
    if (!employee.active || employee.last_reminder_sent_at) continue;

    const hours = calculateHours(
      eventsByEmployee.get(employee.id) ?? [],
      rangeStart.toISO() as string,
      now.toISO() as string
    );
    if (!hours.openSession) continue;

    const sinceHours = now.diff(
      DateTime.fromISO(hours.openSession.since),
      "hours"
    ).hours;
    if (sinceHours < thresholdHours) continue;

    await notifyEmployee(employee.id, {
      title: "Still clocked in?",
      body: "You clocked in a while ago and haven't clocked out yet — don't forget!",
      url: "/dashboard",
    });
    await employeeRepository.setReminderSent(employee.id);
    remindersSent++;
  }

  return remindersSent;
}

export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const remindersSent = await runCheck();
  return NextResponse.json({ remindersSent });
}

export async function POST(request: NextRequest) {
  return GET(request);
}
