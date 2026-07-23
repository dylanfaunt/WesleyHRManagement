import "server-only";
import { DateTime } from "luxon";
import * as clockEventRepository from "@/lib/repositories/clockEventRepository";
import * as employeeRepository from "@/lib/repositories/employeeRepository";
import * as workScheduleRepository from "@/lib/repositories/workScheduleRepository";
import * as calendarExceptionRepository from "@/lib/repositories/calendarExceptionRepository";
import { CHURCH_TIMEZONE } from "@/lib/hours/calculate";

export interface LateCheckResult {
  isLate: boolean;
  /** True only the first time this employee's count crosses the alert threshold since the last semester reset. */
  shouldAlertAdmins: boolean;
}

const NOT_LATE: LateCheckResult = { isLate: false, shouldAlertAdmins: false };

/**
 * Call after recording a clock_in. Only the employee's first arrival of the
 * calendar day (church-local) is evaluated against the weekly schedule —
 * clocking back in after a lunch break, for example, doesn't re-check.
 */
export async function checkAndRecordLateArrival(
  employeeId: string,
  occurredAtIso: string
): Promise<LateCheckResult> {
  const occurredAt = DateTime.fromISO(occurredAtIso, { zone: CHURCH_TIMEZONE });
  const startOfDay = occurredAt.startOf("day");

  const alreadyArrivedToday = await clockEventRepository.existsForEmployeeInRange(
    employeeId,
    startOfDay.toUTC().toISO() as string,
    occurredAt.toUTC().toISO() as string
  );
  if (alreadyArrivedToday) return NOT_LATE;

  const dateStr = occurredAt.toISODate();
  if (!dateStr) return NOT_LATE;

  const isNonWorkDate = await calendarExceptionRepository.isNonWorkDate(dateStr);
  if (isNonWorkDate) return NOT_LATE;

  const schedule = await workScheduleRepository.findByDayOfWeek(occurredAt.weekday);
  if (!schedule || !schedule.is_work_day || !schedule.late_threshold_time) return NOT_LATE;

  const [hour, minute, second] = schedule.late_threshold_time.split(":").map(Number);
  const threshold = startOfDay.set({ hour, minute, second: second || 0 });

  if (occurredAt <= threshold) return NOT_LATE;

  const { shouldAlert } = await employeeRepository.incrementLateCount(employeeId);
  return { isLate: true, shouldAlertAdmins: shouldAlert };
}
