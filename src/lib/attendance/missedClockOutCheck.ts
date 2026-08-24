import "server-only";
import { DateTime } from "luxon";
import * as employeeRepository from "@/lib/repositories/employeeRepository";
import * as clockEventRepository from "@/lib/repositories/clockEventRepository";
import * as missedClockOutRepository from "@/lib/repositories/missedClockOutRepository";
import { calculateHours, CHURCH_TIMEZONE } from "@/lib/hours/calculate";
import type { ClockEventRow } from "@/lib/types";

const LOOKBACK_DAYS = 7;

/**
 * Flags active employees whose most recent completed day (yesterday,
 * church-local) ended with an open session — they clocked in but the
 * session was never closed by midnight. Evaluated as a snapshot as of the
 * end of that day, so a next-day catch-up clock-out doesn't erase the flag
 * (they still forgot on the night in question). Idempotent — safe to call
 * more than once, since missed_clock_out_flags has a unique
 * (employee_id, date) constraint.
 */
export async function runMissedClockOutCheck(): Promise<number> {
  const now = DateTime.now().setZone(CHURCH_TIMEZONE);
  const targetDay = now.minus({ days: 1 }).startOf("day");
  const dateStr = targetDay.toISODate();
  if (!dateStr) return 0;

  const cutoff = targetDay.endOf("day");
  const rangeStart = targetDay.minus({ days: LOOKBACK_DAYS });

  const [employees, events] = await Promise.all([
    employeeRepository.findAllForAdmin(),
    clockEventRepository.listAllInRange(
      rangeStart.toUTC().toISO() as string,
      cutoff.toUTC().toISO() as string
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

  let flagged = 0;

  for (const employee of employees) {
    if (employee.exempt_from_attendance) continue;

    const hours = calculateHours(
      eventsByEmployee.get(employee.id) ?? [],
      rangeStart.toISO() as string,
      cutoff.toISO() as string
    );
    if (!hours.openSession) continue;

    const sinceDate = DateTime.fromISO(hours.openSession.since, {
      zone: CHURCH_TIMEZONE,
    }).toISODate();
    if (sinceDate !== dateStr) continue;

    const isNewFlag = await missedClockOutRepository.create(employee.id, dateStr);
    if (isNewFlag) {
      await employeeRepository.incrementMissedClockOutCount(employee.id);
    }
    flagged++;
  }

  return flagged;
}
