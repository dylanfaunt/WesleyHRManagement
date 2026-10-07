import { NextResponse } from "next/server";
import { DateTime } from "luxon";
import { requireSession } from "@/lib/auth/guard";
import * as ministryAreaRepository from "@/lib/repositories/ministryAreaRepository";
import * as employeeRepository from "@/lib/repositories/employeeRepository";
import * as clockEventRepository from "@/lib/repositories/clockEventRepository";
import * as timeOffRequestRepository from "@/lib/repositories/timeOffRequestRepository";
import { calculateHours, CHURCH_TIMEZONE } from "@/lib/hours/calculate";
import type { ClockEventRow } from "@/lib/types";

const DEFAULT_RANGE_DAYS = 14;

// Directors see approved time-off + a team-status view scoped to whichever
// ministry area(s) they lead. Admins hitting this same route see everyone
// (no area scoping) — this is deliberately the same page admin uses to
// satisfy "admin can see all of director's stuff too."
export async function GET() {
  const session = await requireSession();
  if (!session.ok) return session.response;
  if (session.role !== "director" && session.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let scopedEmployeeIds: Set<string> | null = null;
  let isLeadDirector = session.role === "admin";
  if (session.role === "director") {
    const areaIds = await ministryAreaRepository.findAreaIdsForEmployee(session.employeeId);
    scopedEmployeeIds = new Set(await ministryAreaRepository.findEmployeeIdsForAreas(areaIds));

    const self = await employeeRepository.findById(session.employeeId);
    isLeadDirector = self?.is_lead_director ?? false;
  }

  const allEmployees = await employeeRepository.findAllForAdmin();
  const employees = scopedEmployeeIds
    ? allEmployees.filter((e) => scopedEmployeeIds!.has(e.id))
    : allEmployees;
  const employeeIdSet = new Set(employees.map((e) => e.id));
  const nameById = new Map(employees.map((e) => [e.id, e.full_name]));

  const now = DateTime.now().setZone(CHURCH_TIMEZONE);
  const todayISODate = now.toISODate() as string;

  const allApproved = await timeOffRequestRepository.findAll("approved");
  const approvedRequests = allApproved
    .filter((r) => employeeIdSet.has(r.employee_id) && r.end_date >= todayISODate)
    .sort((a, b) => a.start_date.localeCompare(b.start_date))
    .slice(0, 50)
    .map((r) => ({ ...r, employee_name: nameById.get(r.employee_id) ?? "Unknown" }));

  const to = now.startOf("day");
  const from = to.minus({ days: DEFAULT_RANGE_DAYS - 1 });
  const paddedFrom = from.minus({ days: 1 }).startOf("day");
  const paddedTo = to.plus({ days: 1 }).endOf("day");

  const events = await clockEventRepository.listAllInRange(
    paddedFrom.toUTC().toISO() as string,
    paddedTo.toUTC().toISO() as string
  );
  const eventsByEmployee = new Map<string, ClockEventRow[]>();
  for (const event of events) {
    if (!employeeIdSet.has(event.employee_id)) continue;
    const list = eventsByEmployee.get(event.employee_id);
    if (list) {
      list.push(event);
    } else {
      eventsByEmployee.set(event.employee_id, [event]);
    }
  }

  const teamStatus = employees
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

  let pendingLateArrivalRequests: ReturnType<typeof toNamedRequest>[] = [];
  let pendingDirectorRequests: ReturnType<typeof toNamedRequest>[] = [];
  if (isLeadDirector) {
    const pending = await timeOffRequestRepository.findAll("pending");
    const requesterIds = [...new Set(pending.map((r) => r.employee_id))];
    const requesters = await employeeRepository.findByIds(requesterIds);
    const requesterNameById = new Map(requesters.map((e) => [e.id, e.full_name]));
    const requesterRoleById = new Map(requesters.map((e) => [e.id, e.role]));

    pendingLateArrivalRequests = pending
      .filter((r) => r.type === "late_arrival")
      .map((r) => toNamedRequest(r, requesterNameById));

    // Personal/sick requests from other directors (lead or not) or admins —
    // org-wide, same as late-arrival decisions, since a Lead Director can
    // decide these too.
    pendingDirectorRequests = pending
      .filter((r) => {
        if (r.type === "late_arrival") return false;
        const requesterRole = requesterRoleById.get(r.employee_id);
        return requesterRole === "director" || requesterRole === "admin";
      })
      .map((r) => toNamedRequest(r, requesterNameById));
  }

  return NextResponse.json({
    scope: session.role,
    isLeadDirector,
    approvedRequests,
    pendingLateArrivalRequests,
    pendingDirectorRequests,
    teamStatus,
  });
}

function toNamedRequest(
  request: Awaited<ReturnType<typeof timeOffRequestRepository.findAll>>[number],
  nameById: Map<string, string>
) {
  return { ...request, employee_name: nameById.get(request.employee_id) ?? "Unknown" };
}
