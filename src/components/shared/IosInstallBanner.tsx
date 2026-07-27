"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";

const DISMISSED_KEY = "wtc_ios_install_dismissed";

/** iOS Safari has no `beforeinstallprompt` event, so this is a static
 * instructional banner instead. Kiosk is a shared, pre-configured device —
 * it doesn't need (or want) a repeated install nag. */
function shouldShowInstallBanner(pathname: string): boolean {
  if (typeof window === "undefined") return false;
  if (pathname.startsWith("/kiosk")) return false;
  if (localStorage.getItem(DISMISSED_KEY)) return false;

  const nav = window.navigator as Navigator & { standalone?: boolean };
  const isIosSafari = typeof nav.standalone !== "undefined";
  if (!isIosSafari) return false;
  if (nav.standalone) return false; // already installed

  return true;
}

export function IosInstallBanner() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(() => shouldShowInstallBanner(pathname));

  if (!visible) return null;

  function handleDismiss() {
    localStorage.setItem(DISMISSED_KEY, "1");
    setVisible(false);
  }

  return (
    <div className="flex items-center justify-between gap-3 bg-brand-muted px-4 py-2 text-sm text-brand-dark">
      <span>Install this app: tap Share, then &quot;Add to Home Screen&quot;.</span>
      <button onClick={handleDismiss} className="shrink-0 underline">
        Dismiss
      </button>
    </div>
  );
}
