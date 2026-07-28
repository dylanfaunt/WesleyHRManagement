import type { Metadata, Viewport } from "next";
import { Lato } from "next/font/google";
import { ServiceWorkerRegistration } from "@/components/shared/ServiceWorkerRegistration";
import { IosInstallBanner } from "@/components/shared/IosInstallBanner";
import "./globals.css";

const lato = Lato({
  variable: "--font-lato",
  subsets: ["latin"],
  weight: ["400", "700", "900"],
});

export const metadata: Metadata = {
  title: "Wesley Employee HR Page",
  description: "Employee time clock and time-off requests for UGA Wesley Foundation",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Wesley HR",
  },
};

export const viewport: Viewport = {
  themeColor: "#34495e",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${lato.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <ServiceWorkerRegistration />
        <IosInstallBanner />
        {children}
      </body>
    </html>
  );
}
