import { DateTime } from "luxon";
import type { ClockEventRow } from "@/lib/types";

export const CHURCH_TIMEZONE = "America/New_York";

export interface DaySummary {
  date: string; // YYYY-MM-DD, in CHURCH_TIMEZONE
  hoursWorked: number;
}

export interface CompletedSession {
  start: string; // ISO
  end: string; // ISO
  hours: number;
}

export interface HoursResult {
  days: DaySummary[];
  totalHours: number;
  /** Last event was clock_in with no clock_out after it — employee is still clocked in. */
  openSession: { since: string } | null;
  /** A clock_in immediately followed by another clock_in — needs an admin correction. */
  orphanedSessions: { start: string }[];
  /** A clock_out with no preceding open clock_in — data anomaly, ignored in totals. */
  strayClockOuts: { at: string }[];
}

/**
 * Pairs clock_in/clock_out events into sessions and buckets their duration
 * into calendar days in CHURCH_TIMEZONE (America/New_York — Georgia is US
 * Eastern), splitting sessions that cross local midnight. Pure function:
 * caller is responsible for fetching `events` (padded ±1 day around the
 * requested range so cross-midnight sessions at the boundary aren't cut off)
 * and passing the exact rangeStart/rangeEnd to bucket into.
 */
export function calculateHours(
  events: ClockEventRow[],
  rangeStartIso: string,
  rangeEndIso: string
): HoursResult {
  const sorted = [...events].sort(
    (a, b) => new Date(a.occurred_at).getTime() - new Date(b.occurred_at).getTime()
  );

  const sessions: CompletedSession[] = [];
  const orphanedSessions: { start: string }[] = [];
  const strayClockOuts: { at: string }[] = [];
  let pendingClockIn: ClockEventRow | null = null;

  for (const event of sorted) {
    if (event.event_type === "clock_in") {
      if (pendingClockIn) {
        orphanedSessions.push({ start: pendingClockIn.occurred_at });
      }
      pendingClockIn = event;
    } else {
      if (pendingClockIn) {
        const startMs = new Date(pendingClockIn.occurred_at).getTime();
        const endMs = new Date(event.occurred_at).getTime();
        sessions.push({
          start: pendingClockIn.occurred_at,
          end: event.occurred_at,
          hours: (endMs - startMs) / 3_600_000,
        });
        pendingClockIn = null;
      } else {
        strayClockOuts.push({ at: event.occurred_at });
      }
    }
  }

  const openSession = pendingClockIn ? { since: pendingClockIn.occurred_at } : null;

  const dayTotals = new Map<string, number>();
  for (const session of sessions) {
    accumulateSessionByDay(session, dayTotals);
  }

  const rangeStart = DateTime.fromISO(rangeStartIso, { zone: CHURCH_TIMEZONE }).startOf("day");
  const rangeEnd = DateTime.fromISO(rangeEndIso, { zone: CHURCH_TIMEZONE }).startOf("day");

  const days: DaySummary[] = [];
  let totalHours = 0;
  for (let d = rangeStart; d <= rangeEnd; d = d.plus({ days: 1 })) {
    const key = d.toISODate();
    if (!key) continue;
    const hours = round2(dayTotals.get(key) ?? 0);
    days.push({ date: key, hoursWorked: hours });
    totalHours += hours;
  }

  return {
    days,
    totalHours: round2(totalHours),
    openSession,
    orphanedSessions,
    strayClockOuts,
  };
}

function accumulateSessionByDay(
  session: CompletedSession,
  dayTotals: Map<string, number>
): void {
  let cursor = DateTime.fromISO(session.start, { zone: CHURCH_TIMEZONE });
  const end = DateTime.fromISO(session.end, { zone: CHURCH_TIMEZONE });

  while (cursor < end) {
    const nextMidnight = cursor.plus({ days: 1 }).startOf("day");
    const segmentEnd = end < nextMidnight ? end : nextMidnight;
    const hours = segmentEnd.diff(cursor, "hours").hours;
    const key = cursor.toISODate();
    if (key) {
      dayTotals.set(key, (dayTotals.get(key) ?? 0) + hours);
    }
    cursor = segmentEnd;
  }
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
