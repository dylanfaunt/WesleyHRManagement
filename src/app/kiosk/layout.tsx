import type { Metadata } from "next";

// Overrides the root manifest/title so installing to the Home Screen from
// /kiosk relaunches straight into kiosk mode (start_url: "/kiosk") with its
// own name, distinct from the staff-facing app.
export const metadata: Metadata = {
  title: "Clock In/Out",
  manifest: "/manifest-kiosk.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Clock In/Out",
  },
};

export default function KioskLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 py-10">
      {children}
    </div>
  );
}
