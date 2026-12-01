import type { Metadata, Viewport } from "next";
import { Fira_Code, Fira_Sans } from "next/font/google";
import { AppProvider } from "@/components/app-provider";
import { AppShell } from "@/components/app-shell";
import "./globals.css";

const firaSans = Fira_Sans({ variable: "--font-fira-sans", subsets: ["latin"], weight: ["400", "500", "600", "700"] });
const firaCode = Fira_Code({ variable: "--font-fira-code", subsets: ["latin"], weight: ["500", "600"] });

export const metadata: Metadata = {
  title: "Permata Camar — Sistem Pemarkahan Murid",
  description: "Sistem pemarkahan, gred dan Tahap Penguasaan (TP) untuk Sekolah Rendah dan Menengah.",
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = { themeColor: "#1e293b", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ms">
      <body className={`${firaSans.variable} ${firaCode.variable} antialiased`}>
        <AppProvider>
          <AppShell>{children}</AppShell>
        </AppProvider>
      </body>
    </html>
  );
}
