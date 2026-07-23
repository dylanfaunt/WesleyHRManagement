import { NextRequest, NextResponse } from "next/server";
import { requireSession } from "@/lib/auth/guard";
import * as timeOffRequestRepository from "@/lib/repositories/timeOffRequestRepository";
import * as employeeRepository from "@/lib/repositories/employeeRepository";
import type { RequestStatus } from "@/lib/types";

const VALID_STATUSES: RequestStatus[] = ["pending", "approved", "denied"];

export async function GET(request: NextRequest) {
  const session = await requireSession();
  if (!session.ok) return session.response;

  const { searchParams } = request.nextUrl;
  const statusParam = searchParams.get("status");
  const status =
    statusParam && VALID_STATUSES.includes(statusParam as RequestStatus)
      ? (statusParam as RequestStatus)
      : undefined;
  const scope = searchParams.get("scope");

  if (scope === "all") {
    if (session.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const requests = await timeOffRequestRepository.findAll(status);
    const employeeIds = [...new Set(requests.map((r) => r.employee_id))];
    const employees = await employeeRepository.findByIds(employeeIds);
    const nameById = new Map(employees.map((e) => [e.id, e.full_name]));

    return NextResponse.json({
      requests: requests.map((r) => ({
        ...r,
        employee_name: nameById.get(r.employee_id) ?? "Unknown",
      })),
    });
  }

  const requests = await timeOffRequestRepository.findForEmployee(session.employeeId, status);
  return NextResponse.json({ requests });
}
