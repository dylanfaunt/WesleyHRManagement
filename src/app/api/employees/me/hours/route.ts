import { NextRequest, NextResponse } from "next/server";
import { DateTime } from "luxon";
import { requireSession } from "@/lib/auth/guard";
import * as employeeRepository from "@/lib/repositories/employeeRepository";
import * as clockEventRepository from "@/lib/repositories/clockEventRepository";
import { calculateHours, CHURCH_TIMEZONE } from "@/lib/hours/calculate";

const DEFAULT_RANGE_DAYS = 14;

export async function GET(request: NextRequest) {
  const session = await requireSession();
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

  const [employee, events] = await Promise.all([
    employeeRepository.findById(session.employeeId),
    clockEventRepository.listForEmployeeInRange(
      session.employeeId,
      paddedFrom.toUTC().toISO() as string,
      paddedTo.toUTC().toISO() as string
    ),
  ]);

  if (!employee) {
    return NextResponse.json({ error: "Employee not found" }, { status: 404 });
  }

  const hours = calculateHours(events, from.toISO() as string, to.toISO() as string);

  return NextResponse.json({
    employee: {
      full_name: employee.full_name,
      role: employee.role,
      pto_balance_days: employee.pto_balance_days,
      personal_balance_days: employee.personal_balance_days,
      sick_balance_days: employee.sick_balance_days,
    },
    hours,
  });
}
