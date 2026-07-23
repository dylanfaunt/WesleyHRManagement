import "server-only";
import { getSupabaseClient } from "@/lib/supabase";
import type { CalendarExceptionRow } from "@/lib/types";

export async function findAll(): Promise<CalendarExceptionRow[]> {
  const { data, error } = await getSupabaseClient()
    .from("calendar_exceptions")
    .select("*")
    .order("start_date", { ascending: true });

  if (error) throw error;
  return data ?? [];
}

/** True if `date` (YYYY-MM-DD) falls within any holiday/break range. */
export async function isNonWorkDate(date: string): Promise<boolean> {
  const { data, error } = await getSupabaseClient()
    .from("calendar_exceptions")
    .select("id")
    .lte("start_date", date)
    .gte("end_date", date)
    .limit(1);

  if (error) throw error;
  return (data?.length ?? 0) > 0;
}

export async function create(input: {
  label: string;
  start_date: string;
  end_date: string;
}): Promise<CalendarExceptionRow> {
  const { data, error } = await getSupabaseClient()
    .from("calendar_exceptions")
    .insert(input)
    .select("*")
    .single();

  if (error) throw error;
  return data;
}

export async function remove(id: string): Promise<void> {
  const { error } = await getSupabaseClient().from("calendar_exceptions").delete().eq("id", id);
  if (error) throw error;
}
