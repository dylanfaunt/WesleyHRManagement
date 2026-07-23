import "server-only";
import * as employeeRepository from "@/lib/repositories/employeeRepository";
import * as pushSubscriptionRepository from "@/lib/repositories/pushSubscriptionRepository";
import { sendToSubscriptions, type PushPayload } from "@/lib/push/webpush";

export async function notifyAdmins(payload: PushPayload): Promise<void> {
  const admins = await employeeRepository.findAdmins();
  const subscriptions = await pushSubscriptionRepository.findForEmployeeIds(
    admins.map((a) => a.id)
  );
  await sendToSubscriptions(subscriptions, payload);
}

export async function notifyEmployee(employeeId: string, payload: PushPayload): Promise<void> {
  const subscriptions = await pushSubscriptionRepository.findForEmployee(employeeId);
  await sendToSubscriptions(subscriptions, payload);
}
