import "server-only";
import { DateTime } from "luxon";
import * as employeeRepository from "@/lib/repositories/employeeRepository";
import * as clockEventRepository from "@/lib/repositories/clockEventRepository";
import * as workScheduleRepository from "@/lib/repositories/workScheduleRepository";
import * as calendarExceptionRepository from "@/lib/repositories/calendarExceptionRepository";
import * as timeOffRequestRepository from "@/lib/repositories/timeOffRequestRepository";
import * as noShowRepository from "@/lib/repositories/noShowRepository";
import { CHURCH_TIMEZONE } from "@/lib/hours/calculate";

const CHECK_HOUR = 16; // 4pm church-local time

/**
 * Flags active employees who never clocked in on a scheduled work day and
 * have no approved personal/sick request covering it. Gated on local time
 * (not a fixed UTC cron schedule) so it behaves correctly across daylight
 * saving, and is idempotent — safe to call more than once per day since
 * no_show_flags has a unique (employee_id, date) constraint.
 */
export async function runNoShowCheck(): Promise<number> {
  const now = DateTime.now().setZone(CHURCH_TIMEZONE);
  if (now.hour < CHECK_HOUR) return 0; // too early — give employees the full day

  const dateStr = now.toISODate();
  if (!dateStr) return 0;

  if (await calendarExceptionRepository.isNonWorkDate(dateStr)) return 0;

  const schedule = await workScheduleRepository.findByDayOfWeek(now.weekday);
  if (!schedule || !schedule.is_work_day) return 0;

  const employees = await employeeRepository.findAllForAdmin(); // active only by default
  const startOfDay = now.startOf("day").toUTC().toISO() as string;
  const nowIso = now.toUTC().toISO() as string;

  let flagged = 0;

  for (const employee of employees) {
    if (employee.exempt_from_attendance) continue;

    const clockedInToday = await clockEventRepository.existsForEmployeeInRange(
      employee.id,
      startOfDay,
      nowIso
    );
    if (clockedInToday) continue;

    const excused = await timeOffRequestRepository.hasApprovedRequestCoveringDate(
      employee.id,
      dateStr
    );
    if (excused) continue;

    const isNewFlag = await noShowRepository.create(employee.id, dateStr);
    if (isNewFlag) {
      await employeeRepository.incrementNoShowCount(employee.id);
    }
    flagged++;
  }

  return flagged;
}
