import "server-only";
import { getSupabaseClient } from "@/lib/supabase";
import type { WorkScheduleDayRow } from "@/lib/types";

export async function findAll(): Promise<WorkScheduleDayRow[]> {
  const { data, error } = await getSupabaseClient()
    .from("work_schedule_days")
    .select("*")
    .order("day_of_week", { ascending: true });

  if (error) throw error;
  return data ?? [];
}

export async function findByDayOfWeek(dayOfWeek: number): Promise<WorkScheduleDayRow | null> {
  const { data, error } = await getSupabaseClient()
    .from("work_schedule_days")
    .select("*")
    .eq("day_of_week", dayOfWeek)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function updateDay(
  dayOfWeek: number,
  updates: Partial<{ is_work_day: boolean; late_threshold_time: string | null }>
): Promise<WorkScheduleDayRow> {
  const { data, error } = await getSupabaseClient()
    .from("work_schedule_days")
    .update(updates)
    .eq("day_of_week", dayOfWeek)
    .select("*")
    .single();

  if (error) throw error;
  return data;
}
