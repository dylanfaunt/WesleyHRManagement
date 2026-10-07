import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireSession } from "@/lib/auth/guard";
import * as timeOffRequestRepository from "@/lib/repositories/timeOffRequestRepository";
import * as employeeRepository from "@/lib/repositories/employeeRepository";
import { notifyEmployee, notifyDirectorsForEmployee } from "@/lib/push/notify";

const TYPE_LABEL = {
  personal: "personal day",
  sick: "sick day",
  late_arrival: "late arrival",
} as const;

const bodySchema = z.object({
  decision: z.enum(["approved", "denied"]),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireSession();
  if (!session.ok) return session.response;

  const { id } = await params;
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const target = await timeOffRequestRepository.findById(id);
  if (!target) {
    return NextResponse.json({ error: "Request not found" }, { status: 404 });
  }

  // Late-arrival decisions: admins, or directors flagged as a Lead Director
  // (org-wide, not just their own ministry area). Personal/sick decisions:
  // admins, or a Lead Director deciding for another director or admin (lead
  // or not) — everything else (e.g. a Lead Director deciding for a non-
  // director/admin) stays admin only. A Lead Director can never decide their
  // own request.
  let authorized = session.role === "admin";
  if (!authorized && session.role === "director" && target.employee_id !== session.employeeId) {
    const decider = await employeeRepository.findById(session.employeeId);
    if (decider?.is_lead_director) {
      if (target.type === "late_arrival") {
        authorized = true;
      } else {
        const requester = await employeeRepository.findById(target.employee_id);
        authorized = requester?.role === "director" || requester?.role === "admin";
      }
    }
  }
  if (!authorized) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const updated = await timeOffRequestRepository.decide(
      id,
      parsed.data.decision,
      session.employeeId
    );

    await notifyEmployee(updated.employee_id, {
      title: "Time-off request update",
      body: `Your ${TYPE_LABEL[updated.type]} request (${updated.start_date} – ${updated.end_date}) was ${updated.status}`,
      url: "/requests",
    });

    if (updated.status === "approved") {
      const employee = await employeeRepository.findById(updated.employee_id);
      await notifyDirectorsForEmployee(updated.employee_id, {
        title: "Time off approved",
        body: `${employee?.full_name ?? "An employee"}'s ${TYPE_LABEL[updated.type]} request (${updated.start_date} – ${updated.end_date}) was approved`,
        url: "/director",
      });
    }

    return NextResponse.json({ request: updated });
  } catch (err) {
    if (err instanceof timeOffRequestRepository.RequestNotFoundError) {
      return NextResponse.json({ error: "Request not found" }, { status: 404 });
    }
    if (err instanceof timeOffRequestRepository.RequestAlreadyDecidedError) {
      return NextResponse.json({ error: "Request already decided" }, { status: 409 });
    }
    throw err;
  }
}
