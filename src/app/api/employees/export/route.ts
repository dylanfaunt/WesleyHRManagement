import { NextResponse } from "next/server";
import { DateTime } from "luxon";
import { requireAdmin } from "@/lib/auth/guard";
import * as employeeRepository from "@/lib/repositories/employeeRepository";
import { CHURCH_TIMEZONE } from "@/lib/hours/calculate";

const COLUMNS = [
  "Full name",
  "Role",
  "Active",
  "Lead Director",
  "Personal days remaining",
  "Sick days remaining",
  "Late clock-ins",
  "Missed clock-outs",
  "No-shows",
] as const;

function csvEscape(value: string | number | boolean): string {
  const str = String(value);
  return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

// One row per employee (active and deactivated, so anyone who left mid-year
// still shows up in the annual record) — the same stat counters visible on
// each employee's admin profile, exported for spreadsheet review.
export async function GET() {
  const session = await requireAdmin();
  if (!session.ok) return session.response;

  const employees = await employeeRepository.findAllForAdmin({ includeInactive: true });

  const rows = employees.map((e) => [
    e.full_name,
    e.role,
    e.active ? "Yes" : "No",
    e.is_lead_director ? "Yes" : "No",
    e.personal_balance_days,
    e.sick_balance_days,
    e.late_clock_in_count,
    e.missed_clock_out_count,
    e.no_show_count,
  ]);

  const csv = [COLUMNS, ...rows]
    .map((row) => row.map(csvEscape).join(","))
    .join("\r\n");

  const filename = `wesley-hr-export-${DateTime.now().setZone(CHURCH_TIMEZONE).toISODate()}.csv`;

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
