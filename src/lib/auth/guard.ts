import "server-only";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken, type SessionPayload } from "@/lib/auth/session";
import * as employeeRepository from "@/lib/repositories/employeeRepository";
import type { EmployeeRole } from "@/lib/types";

type SessionResult =
  | { ok: true; employeeId: string; role: EmployeeRole }
  | { ok: false; response: NextResponse };

/**
 * Call at the top of every protected API route handler — the only
 * enforcement boundary since there's no RLS-based auth (all DB access
 * goes through the service_role key). If `response` is present, return it
 * immediately from the route handler.
 */
export async function requireSession(): Promise<SessionResult> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const session: SessionPayload | null = await verifySessionToken(token);

  if (!session) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  return { ok: true, employeeId: session.sub, role: session.role };
}

export async function requireAdmin(): Promise<SessionResult> {
  const result = await requireSession();
  if (!result.ok) return result;

  if (result.role !== "admin") {
    return {
      ok: false,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }

  return result;
}

/** Admins, or directors flagged as a Lead Director — used for late-arrival request decisions. */
export async function requireAdminOrLeadDirector(): Promise<SessionResult> {
  const result = await requireSession();
  if (!result.ok) return result;

  if (result.role === "admin") return result;

  if (result.role === "director") {
    const employee = await employeeRepository.findById(result.employeeId);
    if (employee?.is_lead_director) return result;
  }

  return {
    ok: false,
    response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
  };
}
