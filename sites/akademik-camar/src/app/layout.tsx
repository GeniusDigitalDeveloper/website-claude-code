import type { Metadata, Viewport } from "next";
import "./globals.css";
import { PasangApp } from "@/components/app/PasangApp";
import { KemaskiniAuto } from "@/components/app/KemaskiniAuto";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const metadata: Metadata = {
  title: "Akademik Permata Camar",
  applicationName: "Akademik Permata Camar",
  manifest: `${BASE}/manifest.webmanifest`,
  description: "Sistem pemarkahan akademik Permata Camar: keputusan akhir, Tahap Penguasaan dan perkembangan pelajar.",
  robots: { index: false, follow: false },
  icons: {
    icon: [
      { url: `${BASE}/app/icon.svg`, type: "image/svg+xml" },
      { url: `${BASE}/app/favicon-32.png`, sizes: "32x32", type: "image/png" },
      { url: `${BASE}/app/icon-192.png`, sizes: "192x192", type: "image/png" },
    ],
    apple: `${BASE}/app/apple-touch-icon.png`,
  },
  appleWebApp: { capable: true, title: "Akademik", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#6d1230",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ms">
      <body>
        {children}
        <PasangApp />
        <KemaskiniAuto />
      </body>
    </html>
  );
}
