import "server-only";
import webpush from "web-push";
import * as pushSubscriptionRepository from "@/lib/repositories/pushSubscriptionRepository";
import type { PushSubscriptionRow } from "@/lib/types";

export interface PushPayload {
  title: string;
  body: string;
  url?: string;
}

let configured = false;

function ensureConfigured(): void {
  if (configured) return;

  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;

  if (!publicKey || !privateKey || !subject) {
    throw new Error(
      "VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, and VAPID_SUBJECT must be set (see .env.example)"
    );
  }

  webpush.setVapidDetails(subject, publicKey, privateKey);
  configured = true;
}

export async function sendToSubscriptions(
  subscriptions: PushSubscriptionRow[],
  payload: PushPayload
): Promise<void> {
  if (subscriptions.length === 0) return;
  ensureConfigured();

  await Promise.all(
    subscriptions.map(async (sub) => {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          JSON.stringify(payload)
        );
      } catch (err) {
        const statusCode = (err as { statusCode?: number }).statusCode;
        if (statusCode === 404 || statusCode === 410) {
          // Subscription is gone (user uninstalled, cleared data, etc.) — stop tracking it.
          await pushSubscriptionRepository.deleteByEndpoint(sub.endpoint);
        } else {
          console.error("Push send failed", err);
        }
      }
    })
  );
}
