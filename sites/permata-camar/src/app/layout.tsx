import type { Metadata, Viewport } from "next";
import { Fira_Code, Inter, Plus_Jakarta_Sans } from "next/font/google";
import { AppProvider } from "@/components/app-provider";
import { AppShell } from "@/components/app-shell";
import { SahkanProvider } from "@/components/ui";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"], weight: ["600", "700", "800"] });
const mono = Fira_Code({ variable: "--font-mono-ui", subsets: ["latin"], weight: ["500", "600"] });

const URL_UTAMA = "https://akademik.permatacamar.org";
const TAJUK = "Sistem Pemarkahan Akademik — Permata Camar";
const KETERANGAN = "Sistem pemarkahan murid Kompleks Anak Yatim Permata Camar: gred dan Tahap Penguasaan (TP) automatik untuk Sekolah Rendah dan Menengah, slip PDF dan Excel.";

export const metadata: Metadata = {
  // Imej dihoskan di web.app (sentiasa aktif); URL kanonik tetap domain utama.
  metadataBase: new URL("https://akademik-permatacamar.web.app"),
  title: TAJUK,
  description: KETERANGAN,
  applicationName: "Akademik Permata Camar",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.ico?v=petak2", sizes: "16x16 32x32 48x48 64x64" },
      { url: "/favicon-16.png?v=petak2", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32.png?v=petak2", sizes: "32x32", type: "image/png" },
      { url: "/favicon-48.png?v=petak2", sizes: "48x48", type: "image/png" },
      { url: "/favicon-96.png?v=petak2", sizes: "96x96", type: "image/png" },
      { url: "/favicon-192.png?v=petak2", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
  appleWebApp: { capable: true, title: "Akademik PC", statusBarStyle: "default" },
  openGraph: {
    type: "website",
    locale: "ms_MY",
    url: URL_UTAMA,
    siteName: "Akademik Permata Camar",
    title: TAJUK,
    description: KETERANGAN,
    images: [{ url: "/og-akademik.jpg", width: 1200, height: 630, alt: "Sistem Pemarkahan Akademik Permata Camar" }],
  },
  twitter: { card: "summary_large_image", title: TAJUK, description: KETERANGAN, images: ["/og-akademik.jpg"] },
  robots: { index: true, follow: false },
};

export const viewport: Viewport = { themeColor: "#2563eb", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ms">
      <body className={`${inter.variable} ${jakarta.variable} ${mono.variable} antialiased`}>
        <AppProvider>
          <SahkanProvider>
            <AppShell>{children}</AppShell>
          </SahkanProvider>
        </AppProvider>
      </body>
    </html>
  );
}
