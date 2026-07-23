import { NextRequest, NextResponse } from "next/server";
import { DateTime } from "luxon";
import { requireAdmin } from "@/lib/auth/guard";
import * as employeeRepository from "@/lib/repositories/employeeRepository";
import * as clockEventRepository from "@/lib/repositories/clockEventRepository";
import { calculateHours, CHURCH_TIMEZONE } from "@/lib/hours/calculate";
import type { ClockEventRow } from "@/lib/types";

const DEFAULT_RANGE_DAYS = 14;

export async function GET(request: NextRequest) {
  const session = await requireAdmin();
  if (!session.ok) return session.response;

  const { searchParams } = request.nextUrl;
  const now = DateTime.now().setZone(CHURCH_TIMEZONE);

  const toParam = searchParams.get("to");
  const fromParam = searchParams.get("from");

  const to = toParam
    ? DateTime.fromISO(toParam, { zone: CHURCH_TIMEZONE }).startOf("day")
    : now.startOf("day");
  const from = fromParam
    ? DateTime.fromISO(fromParam, { zone: CHURCH_TIMEZONE }).startOf("day")
    : to.minus({ days: DEFAULT_RANGE_DAYS - 1 });

  if (!to.isValid || !from.isValid) {
    return NextResponse.json({ error: "Invalid from/to date" }, { status: 400 });
  }

  const paddedFrom = from.minus({ days: 1 }).startOf("day");
  const paddedTo = to.plus({ days: 1 }).endOf("day");

  const [employees, events] = await Promise.all([
    employeeRepository.findAllForAdmin(),
    clockEventRepository.listAllInRange(
      paddedFrom.toUTC().toISO() as string,
      paddedTo.toUTC().toISO() as string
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

  const rows = employees
    .filter((employee) => employee.active)
    .map((employee) => {
      const hours = calculateHours(
        eventsByEmployee.get(employee.id) ?? [],
        from.toISO() as string,
        to.toISO() as string
      );

      return {
        employee_id: employee.id,
        full_name: employee.full_name,
        totalHours: hours.totalHours,
        openSession: hours.openSession,
        hasAnomalies: hours.orphanedSessions.length > 0 || hours.strayClockOuts.length > 0,
      };
    });

  return NextResponse.json({ employees: rows, from: from.toISODate(), to: to.toISODate() });
}
