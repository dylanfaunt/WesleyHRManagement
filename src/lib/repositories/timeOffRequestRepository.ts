import "server-only";
import { getSupabaseClient } from "@/lib/supabase";
import * as employeeRepository from "@/lib/repositories/employeeRepository";
import type { RequestStatus, TimeOffRequestRow, TimeOffType } from "@/lib/types";

export function daysBetweenInclusive(startDate: string, endDate: string): number {
  const start = Date.parse(`${startDate}T00:00:00Z`);
  const end = Date.parse(`${endDate}T00:00:00Z`);
  return Math.round((end - start) / 86_400_000) + 1;
}

export async function create(input: {
  employee_id: string;
  type: TimeOffType;
  start_date: string;
  end_date: string;
  notes?: string;
  arrival_time?: string;
}): Promise<TimeOffRequestRow> {
  const { data, error } = await getSupabaseClient()
    .from("time_off_requests")
    .insert({
      employee_id: input.employee_id,
      type: input.type,
      start_date: input.start_date,
      end_date: input.end_date,
      notes: input.notes ?? null,
      arrival_time: input.arrival_time ?? null,
    })
    .select("*")
    .single();

  if (error) throw error;
  return data;
}

export async function findForEmployee(
  employeeId: string,
  status?: RequestStatus
): Promise<TimeOffRequestRow[]> {
  let query = getSupabaseClient()
    .from("time_off_requests")
    .select("*")
    .eq("employee_id", employeeId)
    .order("created_at", { ascending: false });

  if (status) query = query.eq("status", status);

  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function findAll(status?: RequestStatus): Promise<TimeOffRequestRow[]> {
  let query = getSupabaseClient()
    .from("time_off_requests")
    .select("*")
    .order("created_at", { ascending: false });

  if (status) query = query.eq("status", status);

  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function findById(id: string): Promise<TimeOffRequestRow | null> {
  const { data, error } = await getSupabaseClient()
    .from("time_off_requests")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function hasApprovedRequestCoveringDate(
  employeeId: string,
  date: string,
  type?: TimeOffType
): Promise<boolean> {
  let query = getSupabaseClient()
    .from("time_off_requests")
    .select("id")
    .eq("employee_id", employeeId)
    .eq("status", "approved")
    .lte("start_date", date)
    .gte("end_date", date);

  if (type) query = query.eq("type", type);

  const { data, error } = await query.limit(1);

  if (error) throw error;
  return (data?.length ?? 0) > 0;
}

export class RequestNotFoundError extends Error {}
export class RequestAlreadyDecidedError extends Error {}

/** Approving decrements the matching balance; denying does not. */
export async function decide(
  requestId: string,
  decision: Extract<RequestStatus, "approved" | "denied">,
  decidedBy: string
): Promise<TimeOffRequestRow> {
  const existing = await findById(requestId);
  if (!existing) throw new RequestNotFoundError("Request not found");
  if (existing.status !== "pending") {
    throw new RequestAlreadyDecidedError("Request has already been decided");
  }

  if (decision === "approved" && existing.type !== "late_arrival") {
    const days = daysBetweenInclusive(existing.start_date, existing.end_date);
    await employeeRepository.decrementBalance(existing.employee_id, existing.type, days);
  }

  const { data, error } = await getSupabaseClient()
    .from("time_off_requests")
    .update({
      status: decision,
      decided_by: decidedBy,
      decided_at: new Date().toISOString(),
    })
    .eq("id", requestId)
    .select("*")
    .single();

  if (error) throw error;
  return data;
}
