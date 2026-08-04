import "server-only";
import { getSupabaseClient } from "@/lib/supabase";
import type { NoShowFlagRow } from "@/lib/types";

export async function findForDate(date: string): Promise<NoShowFlagRow[]> {
  const { data, error } = await getSupabaseClient()
    .from("no_show_flags")
    .select("*")
    .eq("date", date);

  if (error) throw error;
  return data ?? [];
}

/** Every flag not yet acknowledged, oldest first — accumulates across days if an admin doesn't check in for a while. */
export async function findUnresolved(): Promise<NoShowFlagRow[]> {
  const { data, error } = await getSupabaseClient()
    .from("no_show_flags")
    .select("*")
    .is("dismissed_at", null)
    .order("date", { ascending: true });

  if (error) throw error;
  return data ?? [];
}

export async function dismiss(flagId: string, dismissedBy: string): Promise<NoShowFlagRow> {
  const { data, error } = await getSupabaseClient()
    .from("no_show_flags")
    .update({ dismissed_at: new Date().toISOString(), dismissed_by: dismissedBy })
    .eq("id", flagId)
    .select("*")
    .single();

  if (error) throw error;
  return data;
}

/** No-op if this employee is already flagged for this date (unique constraint). Returns true only if a new row was actually inserted, so callers can avoid double-counting on a re-run. */
export async function create(employeeId: string, date: string): Promise<boolean> {
  const { data, error } = await getSupabaseClient()
    .from("no_show_flags")
    .upsert(
      { employee_id: employeeId, date },
      { onConflict: "employee_id,date", ignoreDuplicates: true }
    )
    .select("id");

  if (error) throw error;
  return (data?.length ?? 0) > 0;
}
