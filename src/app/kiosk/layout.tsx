import type { Metadata } from "next";

// Overrides the root manifest so installing to the Home Screen from /kiosk
// relaunches straight into kiosk mode (start_url: "/kiosk").
export const metadata: Metadata = {
  manifest: "/manifest-kiosk.json",
};

export default function KioskLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 py-10">
      {children}
    </div>
  );
}
