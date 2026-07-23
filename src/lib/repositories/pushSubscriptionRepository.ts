import "server-only";
import { getSupabaseClient } from "@/lib/supabase";
import type { PushSubscriptionRow } from "@/lib/types";

export async function upsertByEndpoint(input: {
  employee_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}): Promise<PushSubscriptionRow> {
  const { data, error } = await getSupabaseClient()
    .from("push_subscriptions")
    .upsert(input, { onConflict: "endpoint" })
    .select("*")
    .single();

  if (error) throw error;
  return data;
}

export async function findForEmployee(employeeId: string): Promise<PushSubscriptionRow[]> {
  const { data, error } = await getSupabaseClient()
    .from("push_subscriptions")
    .select("*")
    .eq("employee_id", employeeId);

  if (error) throw error;
  return data ?? [];
}

export async function findForEmployeeIds(
  employeeIds: string[]
): Promise<PushSubscriptionRow[]> {
  if (employeeIds.length === 0) return [];

  const { data, error } = await getSupabaseClient()
    .from("push_subscriptions")
    .select("*")
    .in("employee_id", employeeIds);

  if (error) throw error;
  return data ?? [];
}

export async function deleteByEndpoint(endpoint: string): Promise<void> {
  const { error } = await getSupabaseClient()
    .from("push_subscriptions")
    .delete()
    .eq("endpoint", endpoint);

  if (error) throw error;
}
