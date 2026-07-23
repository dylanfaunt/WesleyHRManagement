import "server-only";
import { getSupabaseClient } from "@/lib/supabase";
import type { EmployeeListItem, EmployeeRole, EmployeeRow } from "@/lib/types";

export async function findActiveForDropdown(): Promise<EmployeeListItem[]> {
  const { data, error } = await getSupabaseClient()
    .from("employees")
    .select("id, full_name, pin_hash")
    .eq("active", true)
    .order("full_name", { ascending: true });

  if (error) throw error;

  return (data ?? []).map((row) => ({
    id: row.id,
    full_name: row.full_name,
    needsSetup: row.pin_hash === null,
  }));
}

export async function findById(id: string): Promise<EmployeeRow | null> {
  const { data, error } = await getSupabaseClient()
    .from("employees")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function create(input: {
  full_name: string;
  role: EmployeeRole;
}): Promise<EmployeeRow> {
  const { data, error } = await getSupabaseClient()
    .from("employees")
    .insert({ full_name: input.full_name, role: input.role })
    .select("*")
    .single();

  if (error) throw error;
  return data;
}

/** Sets pin_hash only if it is currently null (first-time setup). Returns false if the employee already has a PIN. */
export async function setInitialPinHash(
  employeeId: string,
  pinHash: string
): Promise<boolean> {
  const { data, error } = await getSupabaseClient()
    .from("employees")
    .update({ pin_hash: pinHash })
    .eq("id", employeeId)
    .is("pin_hash", null)
    .select("id")
    .maybeSingle();

  if (error) throw error;
  return data !== null;
}

export async function recordFailedPinAttempt(
  employeeId: string,
  attempts: number,
  lockedUntil: string | null
): Promise<void> {
  const { error } = await getSupabaseClient()
    .from("employees")
    .update({ failed_pin_attempts: attempts, pin_locked_until: lockedUntil })
    .eq("id", employeeId);

  if (error) throw error;
}

export async function resetFailedPinAttempts(employeeId: string): Promise<void> {
  const { error } = await getSupabaseClient()
    .from("employees")
    .update({ failed_pin_attempts: 0, pin_locked_until: null })
    .eq("id", employeeId);

  if (error) throw error;
}

export async function resetPin(employeeId: string): Promise<void> {
  const { error } = await getSupabaseClient()
    .from("employees")
    .update({
      pin_hash: null,
      failed_pin_attempts: 0,
      pin_locked_until: null,
    })
    .eq("id", employeeId);

  if (error) throw error;
}

export async function updateBalances(
  employeeId: string,
  balances: Partial<{
    pto_balance_days: number;
    personal_balance_days: number;
    sick_balance_days: number;
  }>
): Promise<void> {
  const { error } = await getSupabaseClient()
    .from("employees")
    .update(balances)
    .eq("id", employeeId);

  if (error) throw error;
}

export async function setActiveAndRole(
  employeeId: string,
  updates: Partial<{ active: boolean; role: EmployeeRole; full_name: string }>
): Promise<void> {
  const { error } = await getSupabaseClient()
    .from("employees")
    .update(updates)
    .eq("id", employeeId);

  if (error) throw error;
}

export async function clearReminderFlag(employeeId: string): Promise<void> {
  const { error } = await getSupabaseClient()
    .from("employees")
    .update({ last_reminder_sent_at: null })
    .eq("id", employeeId);

  if (error) throw error;
}

export async function findAll(): Promise<EmployeeRow[]> {
  const { data, error } = await getSupabaseClient()
    .from("employees")
    .select("*")
    .order("full_name", { ascending: true });

  if (error) throw error;
  return data ?? [];
}

export async function findAdmins(): Promise<EmployeeRow[]> {
  const { data, error } = await getSupabaseClient()
    .from("employees")
    .select("*")
    .eq("role", "admin")
    .eq("active", true);

  if (error) throw error;
  return data ?? [];
}
