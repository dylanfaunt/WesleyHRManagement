"use client";

import { useEffect } from "react";

/** Registered at the root layout so both kiosk and staff routes get offline
 * fallback + push support from the same service worker at "/" scope. */
export function ServiceWorkerRegistration() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Non-critical — the app still works without a service worker, just
      // without offline fallback or push.
    });
  }, []);

  return null;
}
