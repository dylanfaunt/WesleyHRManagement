import "server-only";
import { getSupabaseClient } from "@/lib/supabase";
import type { MinistryAreaRow } from "@/lib/types";

export async function findAll(): Promise<MinistryAreaRow[]> {
  const { data, error } = await getSupabaseClient()
    .from("ministry_areas")
    .select("*")
    .order("name", { ascending: true });

  if (error) throw error;
  return data ?? [];
}

export async function create(name: string): Promise<MinistryAreaRow> {
  const { data, error } = await getSupabaseClient()
    .from("ministry_areas")
    .insert({ name })
    .select("*")
    .single();

  if (error) throw error;
  return data;
}

export async function rename(id: string, name: string): Promise<MinistryAreaRow> {
  const { data, error } = await getSupabaseClient()
    .from("ministry_areas")
    .update({ name })
    .eq("id", id)
    .select("*")
    .single();

  if (error) throw error;
  return data;
}

export async function remove(id: string): Promise<void> {
  const { error } = await getSupabaseClient().from("ministry_areas").delete().eq("id", id);
  if (error) throw error;
}

export async function findAreaIdsForEmployee(employeeId: string): Promise<string[]> {
  const { data, error } = await getSupabaseClient()
    .from("employee_ministry_areas")
    .select("ministry_area_id")
    .eq("employee_id", employeeId);

  if (error) throw error;
  return (data ?? []).map((row) => row.ministry_area_id);
}

/** Replace-all-on-save, matching how balances/role are saved elsewhere. */
export async function setForEmployee(employeeId: string, areaIds: string[]): Promise<void> {
  const client = getSupabaseClient();

  const { error: deleteError } = await client
    .from("employee_ministry_areas")
    .delete()
    .eq("employee_id", employeeId);
  if (deleteError) throw deleteError;

  if (areaIds.length === 0) return;

  const { error: insertError } = await client
    .from("employee_ministry_areas")
    .insert(areaIds.map((ministry_area_id) => ({ employee_id: employeeId, ministry_area_id })));
  if (insertError) throw insertError;
}

/** Active employee_ids who are members of (and, for directors, lead) any of the given areas. */
export async function findEmployeeIdsForAreas(areaIds: string[]): Promise<string[]> {
  if (areaIds.length === 0) return [];

  const { data, error } = await getSupabaseClient()
    .from("employee_ministry_areas")
    .select("employee_id")
    .in("ministry_area_id", areaIds);

  if (error) throw error;
  return [...new Set((data ?? []).map((row) => row.employee_id))];
}

/** Active directors who lead any of the given areas (i.e. are assigned to them). */
export async function findDirectorsForAreas(areaIds: string[]): Promise<string[]> {
  if (areaIds.length === 0) return [];

  const { data, error } = await getSupabaseClient()
    .from("employee_ministry_areas")
    .select("employee_id, employees!inner(role, active)")
    .in("ministry_area_id", areaIds)
    .eq("employees.role", "director")
    .eq("employees.active", true);

  if (error) throw error;
  return [...new Set((data ?? []).map((row) => row.employee_id))];
}
