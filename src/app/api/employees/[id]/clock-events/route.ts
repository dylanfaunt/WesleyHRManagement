import { NextRequest, NextResponse } from "next/server";
import { DateTime } from "luxon";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/guard";
import * as clockEventRepository from "@/lib/repositories/clockEventRepository";
import * as employeeRepository from "@/lib/repositories/employeeRepository";
import { calculateHours, CHURCH_TIMEZONE } from "@/lib/hours/calculate";

const DEFAULT_RANGE_DAYS = 30;

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAdmin();
  if (!session.ok) return session.response;

  const { id } = await params;
  const employee = await employeeRepository.findById(id);
  if (!employee) {
    return NextResponse.json({ error: "Employee not found" }, { status: 404 });
  }

  const now = DateTime.now().setZone(CHURCH_TIMEZONE);
  const to = now.startOf("day");
  const from = to.minus({ days: DEFAULT_RANGE_DAYS - 1 });
  const paddedFrom = from.minus({ days: 1 }).startOf("day");
  const paddedTo = to.plus({ days: 1 }).endOf("day");

  const events = await clockEventRepository.listForEmployeeInRange(
    id,
    paddedFrom.toUTC().toISO() as string,
    paddedTo.toUTC().toISO() as string
  );

  const hours = calculateHours(events, from.toISO() as string, to.toISO() as string);

  return NextResponse.json({
    employee: { id: employee.id, full_name: employee.full_name },
    events,
    hours,
  });
}

const createSchema = z.object({
  event_type: z.enum(["clock_in", "clock_out"]),
  occurred_at: z.string().datetime({ offset: true }),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAdmin();
  if (!session.ok) return session.response;

  const { id } = await params;
  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const event = await clockEventRepository.insert({
    employee_id: id,
    event_type: parsed.data.event_type,
    occurred_at: parsed.data.occurred_at,
    source: "admin_correction",
    corrected_by: session.employeeId,
  });

  return NextResponse.json({ event }, { status: 201 });
}

const patchSchema = z.object({
  event_id: z.string().uuid(),
  occurred_at: z.string().datetime({ offset: true }),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAdmin();
  if (!session.ok) return session.response;

  const { id } = await params;
  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const existing = await clockEventRepository.findById(parsed.data.event_id);
  if (!existing || existing.employee_id !== id) {
    return NextResponse.json({ error: "Clock event not found" }, { status: 404 });
  }

  const updated = await clockEventRepository.updateOccurredAt(
    parsed.data.event_id,
    parsed.data.occurred_at,
    session.employeeId
  );

  return NextResponse.json({ event: updated });
}
