import "server-only";
import * as employeeRepository from "@/lib/repositories/employeeRepository";
import * as pushSubscriptionRepository from "@/lib/repositories/pushSubscriptionRepository";
import * as ministryAreaRepository from "@/lib/repositories/ministryAreaRepository";
import { sendToSubscriptions, type PushPayload } from "@/lib/push/webpush";

export async function notifyAdmins(payload: PushPayload): Promise<void> {
  const admins = await employeeRepository.findAdmins();
  const subscriptions = await pushSubscriptionRepository.findForEmployeeIds(
    admins.map((a) => a.id)
  );
  await sendToSubscriptions(subscriptions, payload);
}

export async function notifyLeadDirectors(
  payload: PushPayload,
  excludeEmployeeId?: string
): Promise<void> {
  const leadDirectors = await employeeRepository.findLeadDirectors();
  const recipientIds = leadDirectors
    .map((d) => d.id)
    .filter((id) => id !== excludeEmployeeId);
  const subscriptions = await pushSubscriptionRepository.findForEmployeeIds(recipientIds);
  await sendToSubscriptions(subscriptions, payload);
}

export async function notifyEmployee(employeeId: string, payload: PushPayload): Promise<void> {
  const subscriptions = await pushSubscriptionRepository.findForEmployee(employeeId);
  await sendToSubscriptions(subscriptions, payload);
}

/** Notifies directors who lead any of this employee's ministry area(s). */
export async function notifyDirectorsForEmployee(
  employeeId: string,
  payload: PushPayload
): Promise<void> {
  const areaIds = await ministryAreaRepository.findAreaIdsForEmployee(employeeId);
  if (areaIds.length === 0) return;

  const directorIds = await ministryAreaRepository.findDirectorsForAreas(areaIds);
  const subscriptions = await pushSubscriptionRepository.findForEmployeeIds(directorIds);
  await sendToSubscriptions(subscriptions, payload);
}
