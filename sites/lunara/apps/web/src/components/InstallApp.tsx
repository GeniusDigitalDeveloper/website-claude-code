"use client";
import { Check, Download, MonitorDown, Smartphone } from "lucide-react";
import { useEffect, useState } from "react";
import { APK_URL, detectPlatform, EXE_URL, promptInstall, useInstall, type Platform } from "@/lib/install";
import { toast } from "@/store/toast";
import { Btn } from "./ui";

/** "Install LUNARA" for every kind of device, with the right steps for the one in use. */
export function InstallApp() {
  const prompt = useInstall((s) => s.prompt);
  const installed = useInstall((s) => s.installed);
  const [pf, setPf] = useState<Platform>("other");
  const [appVer, setAppVer] = useState<string | null>(null);
  useEffect(() => {
    setPf(detectPlatform());
    setAppVer(/LunaraApp\/(\S+)/.exec(navigator.userAgent)?.[1] ?? null);
  }, []);

  const steps: Record<Platform, string[]> = {
    huawei: [
      "Cara 1 (disyorkan): muat turun APK di bawah, buka fail itu, dan benarkan \"Pasang dari sumber ini\" bila ditanya.",
      "Cara 2: di Huawei Browser, tekan menu (☰ atau ⋮) → \"Tambah ke skrin utama\" / \"Add to home screen\".",
    ],
    android: ["Tekan butang \"Pasang app\" di atas, atau menu ⋮ browser → \"Pasang aplikasi\" / \"Install app\".", "Atau muat turun APK di bawah dan buka fail itu."],
    ios: ["Buka laman ini dalam Safari.", "Tekan butang Kongsi (petak dengan anak panah ke atas).", "Pilih \"Tambah ke Skrin Utama\" / \"Add to Home Screen\", kemudian \"Tambah\"."],
    windows: ["Tekan butang \"Pasang app\" di atas (Chrome/Edge), atau ikon pasang di hujung kanan bar alamat.", "Atau muat turun pemasang .exe di bawah."],
    mac: ["Chrome/Edge: ikon pasang di hujung kanan bar alamat.", "Safari (macOS Sonoma ke atas): menu Fail → \"Tambah ke Dock\"."],
    other: ["Gunakan menu browser → \"Pasang aplikasi\" / \"Tambah ke skrin utama\"."],
  };

  return (
    <div className="space-y-3 py-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">Pasang LUNARA sebagai aplikasi</p>
          <p className="text-xs text-muted">Ikon sendiri pada skrin utama, buka tanpa bar browser, dan sentiasa versi terkini secara automatik.</p>
        </div>
        {installed ? (
          <span className="flex items-center gap-1.5 rounded-full bg-card px-3 py-1.5 text-xs font-semibold ring-1 ring-line">
            <Check className="h-3.5 w-3.5 text-acc" /> Sudah dipasang
          </span>
        ) : prompt ? (
          <Btn onClick={async () => toast((await promptInstall()) ? "LUNARA dipasang." : "Pemasangan dibatalkan.")}>
            <Smartphone className="h-4 w-4" /> Pasang app
          </Btn>
        ) : null}
      </div>
      {appVer && <p className="text-xs text-muted">App Android/Huawei dipasang: versi {appVer === "1.0" ? "1.0–1.3" : appVer}. Versi baharu dipasang sendiri melalui mesej &quot;Kemas kini LUNARA&quot;.</p>}
      {!installed && (
        <ol className="list-decimal space-y-1 rounded-xl bg-card p-3 pl-7 text-xs text-muted ring-1 ring-line">
          {steps[pf].map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      )}
      <div className="flex flex-wrap gap-2">
        <Btn variant="soft" href={APK_URL}>
          <Download className="h-4 w-4" /> APK Android / Huawei
        </Btn>
        <Btn variant="soft" href={EXE_URL}>
          <MonitorDown className="h-4 w-4" /> Windows .exe
        </Btn>
      </div>
    </div>
  );
}
