import "server-only";
import { DateTime } from "luxon";
import * as clockEventRepository from "@/lib/repositories/clockEventRepository";
import * as employeeRepository from "@/lib/repositories/employeeRepository";
import * as workScheduleRepository from "@/lib/repositories/workScheduleRepository";
import * as calendarExceptionRepository from "@/lib/repositories/calendarExceptionRepository";
import * as timeOffRequestRepository from "@/lib/repositories/timeOffRequestRepository";
import { CHURCH_TIMEZONE } from "@/lib/hours/calculate";
import type { EmployeeRow } from "@/lib/types";

export interface LateCheckResult {
  isLate: boolean;
  /** True only when the new count lands on one of the alert thresholds (3, 5, 7, 10) and hasn't already been notified this semester. */
  shouldAlertAdmins: boolean;
  /** The employee's updated late-arrival count. Present when isLate is true. */
  count?: number;
}

const NOT_LATE: LateCheckResult = { isLate: false, shouldAlertAdmins: false };

/**
 * Call after recording a clock_in. Only the employee's first arrival of the
 * calendar day (church-local) is evaluated against the weekly schedule —
 * clocking back in after a lunch break, for example, doesn't re-check.
 */
export async function checkAndRecordLateArrival(
  employee: EmployeeRow,
  occurredAtIso: string
): Promise<LateCheckResult> {
  if (employee.exempt_from_attendance) return NOT_LATE;

  const employeeId = employee.id;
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

  // An already-approved late-arrival request for this date excuses the ding.
  // Only catches requests approved before this clock-in — one approved
  // afterward needs a manual count adjustment by an admin.
  const excused = await timeOffRequestRepository.hasApprovedRequestCoveringDate(
    employeeId,
    dateStr,
    "late_arrival"
  );
  if (excused) return NOT_LATE;

  const { count, shouldAlert } = await employeeRepository.incrementLateCount(employeeId);
  return { isLate: true, shouldAlertAdmins: shouldAlert, count };
}
