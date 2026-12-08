import type { Metadata, Viewport } from "next";
import "./globals.css";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const metadata: Metadata = {
  title: "Akademik Camar — Permata Camar",
  description: "Sistem pemarkahan akademik Permata Camar: keputusan akhir, Tahap Penguasaan dan perkembangan pelajar.",
  robots: { index: false, follow: false },
  icons: { icon: `${BASE}/logo-camar.png`, apple: `${BASE}/logo-camar.png` },
  appleWebApp: { capable: true, title: "Akademik Camar", statusBarStyle: "black-translucent" },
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
      <body>{children}</body>
    </html>
  );
}
