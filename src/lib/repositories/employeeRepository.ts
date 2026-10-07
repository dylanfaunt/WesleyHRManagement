import "server-only";
import { getSupabaseClient } from "@/lib/supabase";
import type { EmployeeListItem, EmployeeRole, EmployeeRow, TimeOffType } from "@/lib/types";

// late_arrival has no balance/budget — only personal and sick are tracked.
type BalanceTimeOffType = Extract<TimeOffType, "personal" | "sick">;

const BALANCE_COLUMN_BY_TYPE: Record<BalanceTimeOffType, keyof EmployeeRow> = {
  personal: "personal_balance_days",
  sick: "sick_balance_days",
};

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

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

/** Admin-assigned-PIN creation — sets pin_hash directly, no self-setup step for this employee. */
export async function createWithPin(input: {
  full_name: string;
  role: EmployeeRole;
  pin_hash: string;
  pin: string;
  exempt_from_attendance?: boolean;
}): Promise<EmployeeRow> {
  const { data, error } = await getSupabaseClient()
    .from("employees")
    .insert(input)
    .select("*")
    .single();

  if (error) throw error;
  return data;
}

export async function createManyWithPins(
  entries: { full_name: string; pin_hash: string; pin: string }[],
  role: EmployeeRole
): Promise<EmployeeRow[]> {
  if (entries.length === 0) return [];

  const { data, error } = await getSupabaseClient()
    .from("employees")
    .insert(entries.map((entry) => ({ ...entry, role })))
    .select("*");

  if (error) throw error;
  return data ?? [];
}

/** Sets pin_hash only if it is currently null (first-time setup). Returns false if the employee already has a PIN. */
export async function setInitialPinHash(
  employeeId: string,
  pinHash: string,
  pin: string
): Promise<boolean> {
  const { data, error } = await getSupabaseClient()
    .from("employees")
    .update({ pin_hash: pinHash, pin })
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
      pin: null,
      failed_pin_attempts: 0,
      pin_locked_until: null,
    })
    .eq("id", employeeId);

  if (error) throw error;
}

export async function updateBalances(
  employeeId: string,
  balances: Partial<{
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
  updates: Partial<{
    active: boolean;
    role: EmployeeRole;
    full_name: string;
    exempt_from_attendance: boolean;
    is_lead_director: boolean;
  }>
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

export async function setReminderSent(employeeId: string): Promise<void> {
  const { error } = await getSupabaseClient()
    .from("employees")
    .update({ last_reminder_sent_at: new Date().toISOString() })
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

export async function findByIds(ids: string[]): Promise<EmployeeRow[]> {
  if (ids.length === 0) return [];

  const { data, error } = await getSupabaseClient()
    .from("employees")
    .select("*")
    .in("id", ids);

  if (error) throw error;
  return data ?? [];
}

/** Admin-facing list — omits pin_hash and pin, which must never leave the server. Excludes deactivated employees unless includeInactive is set. */
export async function findAllForAdmin(
  options: { includeInactive?: boolean } = {}
): Promise<Omit<EmployeeRow, "pin_hash" | "pin">[]> {
  let query = getSupabaseClient()
    .from("employees")
    .select(
      "id, full_name, role, active, personal_balance_days, sick_balance_days, failed_pin_attempts, pin_locked_until, last_reminder_sent_at, late_clock_in_count, late_alert_threshold_reached, no_show_count, missed_clock_out_count, exempt_from_attendance, is_lead_director, created_at, updated_at"
    )
    .order("full_name", { ascending: true });

  if (!options.includeInactive) {
    query = query.eq("active", true);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function findByIdForAdmin(
  id: string
): Promise<Omit<EmployeeRow, "pin_hash" | "pin"> | null> {
  const { data, error } = await getSupabaseClient()
    .from("employees")
    .select(
      "id, full_name, role, active, personal_balance_days, sick_balance_days, failed_pin_attempts, pin_locked_until, last_reminder_sent_at, late_clock_in_count, late_alert_threshold_reached, no_show_count, missed_clock_out_count, exempt_from_attendance, is_lead_director, created_at, updated_at"
    )
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  return data;
}

/** Read-then-write balance decrement. Approvals are low-frequency/admin-driven, so this is fine without a DB-level transaction. */
export async function decrementBalance(
  employeeId: string,
  type: BalanceTimeOffType,
  days: number
): Promise<void> {
  const employee = await findById(employeeId);
  if (!employee) throw new Error("Employee not found");

  const column = BALANCE_COLUMN_BY_TYPE[type];
  const current = employee[column] as number;

  const { error } = await getSupabaseClient()
    .from("employees")
    .update({ [column]: round2(current - days) })
    .eq("id", employeeId);

  if (error) throw error;
}

// Notify admins at each of these late-arrival counts, then stay quiet for the rest of the semester.
const LATE_ALERT_THRESHOLDS = [3, 5, 7, 10];

/** Increments an employee's late-arrival count. Returns shouldAlert=true only when the new count is one of LATE_ALERT_THRESHOLDS and hasn't already been notified. */
export async function incrementLateCount(
  employeeId: string
): Promise<{ count: number; shouldAlert: boolean }> {
  const employee = await findById(employeeId);
  if (!employee) throw new Error("Employee not found");

  const count = employee.late_clock_in_count + 1;
  const shouldAlert =
    LATE_ALERT_THRESHOLDS.includes(count) && count > employee.late_alert_threshold_reached;

  const { error } = await getSupabaseClient()
    .from("employees")
    .update({
      late_clock_in_count: count,
      ...(shouldAlert ? { late_alert_threshold_reached: count } : {}),
    })
    .eq("id", employeeId);

  if (error) throw error;
  return { count, shouldAlert };
}

export async function setLateCount(employeeId: string, count: number): Promise<void> {
  const { error } = await getSupabaseClient()
    .from("employees")
    .update({ late_clock_in_count: count })
    .eq("id", employeeId);

  if (error) throw error;
}

/** Semester reset — clears every employee's late count and re-arms all alert thresholds. */
export async function resetAllLateCounts(): Promise<void> {
  const { error } = await getSupabaseClient()
    .from("employees")
    .update({ late_clock_in_count: 0, late_alert_threshold_reached: 0 })
    .not("id", "is", null);

  if (error) throw error;
}

// Matches the starting balances new employees get (see migration 0004_remove_pto.sql).
const DEFAULT_PERSONAL_BALANCE_DAYS = 4;
const DEFAULT_SICK_BALANCE_DAYS = 6;

export async function resetAllPersonalBalances(): Promise<void> {
  const { error } = await getSupabaseClient()
    .from("employees")
    .update({ personal_balance_days: DEFAULT_PERSONAL_BALANCE_DAYS })
    .not("id", "is", null);

  if (error) throw error;
}

export async function resetAllSickBalances(): Promise<void> {
  const { error } = await getSupabaseClient()
    .from("employees")
    .update({ sick_balance_days: DEFAULT_SICK_BALANCE_DAYS })
    .not("id", "is", null);

  if (error) throw error;
}

/** Direct kiosk lookup by plaintext PIN — the Redis-cache miss fallback. */
export async function findActiveByPin(pin: string): Promise<EmployeeRow | null> {
  const { data, error } = await getSupabaseClient()
    .from("employees")
    .select("*")
    .eq("active", true)
    .eq("pin", pin)
    .maybeSingle();

  if (error) throw error;
  return data;
}

/** Active employees with a kiosk PIN set — what the daily cache-warm cron loads into Redis. */
export async function findForPinCache(): Promise<
  Pick<EmployeeRow, "id" | "full_name" | "pin">[]
> {
  const { data, error } = await getSupabaseClient()
    .from("employees")
    .select("id, full_name, pin")
    .eq("active", true)
    .not("pin", "is", null);

  if (error) throw error;
  return data ?? [];
}

/** Admin-assigned PIN — sets it directly (creation, or "Set new PIN" on reset), clearing any lockout state. */
export async function setPinDirectly(
  employeeId: string,
  pinHash: string,
  pin: string
): Promise<void> {
  const { error } = await getSupabaseClient()
    .from("employees")
    .update({ pin_hash: pinHash, pin, failed_pin_attempts: 0, pin_locked_until: null })
    .eq("id", employeeId);

  if (error) throw error;
}

export async function incrementNoShowCount(employeeId: string): Promise<void> {
  const employee = await findById(employeeId);
  if (!employee) throw new Error("Employee not found");

  const { error } = await getSupabaseClient()
    .from("employees")
    .update({ no_show_count: employee.no_show_count + 1 })
    .eq("id", employeeId);

  if (error) throw error;
}

export async function setNoShowCount(employeeId: string, count: number): Promise<void> {
  const { error } = await getSupabaseClient()
    .from("employees")
    .update({ no_show_count: count })
    .eq("id", employeeId);

  if (error) throw error;
}

export async function resetAllNoShowCounts(): Promise<void> {
  const { error } = await getSupabaseClient()
    .from("employees")
    .update({ no_show_count: 0 })
    .not("id", "is", null);

  if (error) throw error;
}

export async function incrementMissedClockOutCount(employeeId: string): Promise<void> {
  const employee = await findById(employeeId);
  if (!employee) throw new Error("Employee not found");

  const { error } = await getSupabaseClient()
    .from("employees")
    .update({ missed_clock_out_count: employee.missed_clock_out_count + 1 })
    .eq("id", employeeId);

  if (error) throw error;
}

export async function setMissedClockOutCount(employeeId: string, count: number): Promise<void> {
  const { error } = await getSupabaseClient()
    .from("employees")
    .update({ missed_clock_out_count: count })
    .eq("id", employeeId);

  if (error) throw error;
}

export async function resetAllMissedClockOutCounts(): Promise<void> {
  const { error } = await getSupabaseClient()
    .from("employees")
    .update({ missed_clock_out_count: 0 })
    .not("id", "is", null);

  if (error) throw error;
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

export async function findLeadDirectors(): Promise<EmployeeRow[]> {
  const { data, error } = await getSupabaseClient()
    .from("employees")
    .select("*")
    .eq("role", "director")
    .eq("is_lead_director", true)
    .eq("active", true);

  if (error) throw error;
  return data ?? [];
}
