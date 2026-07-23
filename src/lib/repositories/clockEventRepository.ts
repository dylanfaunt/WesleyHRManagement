import "server-only";
import { getSupabaseClient } from "@/lib/supabase";
import type { ClockEventRow, ClockEventType } from "@/lib/types";

export async function findLastForEmployee(
  employeeId: string
): Promise<ClockEventRow | null> {
  const { data, error } = await getSupabaseClient()
    .from("clock_events")
    .select("*")
    .eq("employee_id", employeeId)
    .order("occurred_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function insert(input: {
  employee_id: string;
  event_type: ClockEventType;
  source?: string;
  occurred_at?: string;
  corrected_by?: string;
}): Promise<ClockEventRow> {
  const { data, error } = await getSupabaseClient()
    .from("clock_events")
    .insert({
      employee_id: input.employee_id,
      event_type: input.event_type,
      source: input.source ?? "kiosk",
      ...(input.occurred_at ? { occurred_at: input.occurred_at } : {}),
      ...(input.corrected_by ? { corrected_by: input.corrected_by } : {}),
    })
    .select("*")
    .single();

  if (error) throw error;
  return data;
}

export async function findById(eventId: string): Promise<ClockEventRow | null> {
  const { data, error } = await getSupabaseClient()
    .from("clock_events")
    .select("*")
    .eq("id", eventId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function existsForEmployeeInRange(
  employeeId: string,
  fromIso: string,
  toIsoExclusive: string
): Promise<boolean> {
  const { data, error } = await getSupabaseClient()
    .from("clock_events")
    .select("id")
    .eq("employee_id", employeeId)
    .gte("occurred_at", fromIso)
    .lt("occurred_at", toIsoExclusive)
    .limit(1);

  if (error) throw error;
  return (data?.length ?? 0) > 0;
}

export async function listForEmployeeInRange(
  employeeId: string,
  fromIso: string,
  toIso: string
): Promise<ClockEventRow[]> {
  const { data, error } = await getSupabaseClient()
    .from("clock_events")
    .select("*")
    .eq("employee_id", employeeId)
    .gte("occurred_at", fromIso)
    .lte("occurred_at", toIso)
    .order("occurred_at", { ascending: true });

  if (error) throw error;
  return data ?? [];
}

export async function listAllInRange(
  fromIso: string,
  toIso: string
): Promise<ClockEventRow[]> {
  const { data, error } = await getSupabaseClient()
    .from("clock_events")
    .select("*")
    .gte("occurred_at", fromIso)
    .lte("occurred_at", toIso)
    .order("employee_id", { ascending: true })
    .order("occurred_at", { ascending: true });

  if (error) throw error;
  return data ?? [];
}

export async function updateOccurredAt(
  eventId: string,
  occurredAt: string,
  correctedBy: string
): Promise<ClockEventRow> {
  const { data, error } = await getSupabaseClient()
    .from("clock_events")
    .update({ occurred_at: occurredAt, corrected_by: correctedBy })
    .eq("id", eventId)
    .select("*")
    .single();

  if (error) throw error;
  return data;
}
