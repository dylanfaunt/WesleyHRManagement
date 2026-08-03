"use client";

import { useEffect, useState } from "react";

const DISMISSED_KEY = "wtc_push_prompt_dismissed";

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = atob(base64);
  return Uint8Array.from([...rawData].map((c) => c.charCodeAt(0)));
}

function shouldOfferPush(): boolean {
  if (typeof window === "undefined") return false;
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) return false;
  if (localStorage.getItem(DISMISSED_KEY)) return false;
  return Notification.permission === "default"; // already granted or denied — don't nag
}

export function PushNotificationPrompt() {
  const [visible, setVisible] = useState(shouldOfferPush);
  const [status, setStatus] = useState<"idle" | "subscribing">("idle");
  const [error, setError] = useState<string | null>(null);

  // Browser-level push subscriptions aren't tied to which employee is
  // logged in — if this device already granted permission (e.g. under a
  // different employee previously), the "Enable" banner never re-shows, so
  // the subscription's employee_id in our DB can silently go stale after a
  // login switch. Re-sync on every mount (login/dashboard visit) so the
  // subscription always points at whoever's currently signed in here.
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) return;
    if (Notification.permission !== "granted") return;

    navigator.serviceWorker.ready
      .then((registration) => registration.pushManager.getSubscription())
      .then((subscription) => {
        if (!subscription) return;
        return fetch("/api/push/subscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(subscription.toJSON()),
        });
      })
      .catch(() => {
        // Best-effort resync — silent failure is fine, nothing user-facing depends on it.
      });
  }, []);

  async function handleEnable() {
    setStatus("subscribing");
    setError(null);

    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setVisible(false);
        return;
      }

      const registration = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;

      const keyRes = await fetch("/api/push/vapid-public-key");
      if (!keyRes.ok) throw new Error("Push isn't configured yet");
      const { publicKey } = await keyRes.json();

      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey) as BufferSource,
      });

      await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(subscription.toJSON()),
      });

      setVisible(false);
    } catch {
      setError("Couldn't enable notifications right now.");
    } finally {
      setStatus("idle");
    }
  }

  function handleDismiss() {
    localStorage.setItem(DISMISSED_KEY, "1");
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div className="flex flex-col gap-2 rounded-lg bg-brand-muted px-4 py-3">
      <p className="text-brand-dark">Enable notifications for time-off updates?</p>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex gap-2">
        <button
          onClick={handleEnable}
          disabled={status === "subscribing"}
          className="flex-1 rounded-lg bg-brand-dark px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {status === "subscribing" ? "Enabling…" : "Enable"}
        </button>
        <button
          onClick={handleDismiss}
          className="flex-1 rounded-lg border border-brand-muted px-3 py-2 text-sm font-medium text-brand-dark"
        >
          Not now
        </button>
      </div>
    </div>
  );
}
