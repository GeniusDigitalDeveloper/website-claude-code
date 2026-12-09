"use client";
/* Butang "Pasang Aplikasi" (PWA): Android/Chrome/Edge guna gesaan pemasangan asli;
   iPhone/iPad (Safari) tunjuk langkah "Kongsi → Tambah ke Skrin Utama". */
import { Download, Share, SquarePlus, X } from "lucide-react";
import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const KUNCI = "akademik-pasang-tutup";

export function PasangApp() {
  const [gesaan, setGesaan] = useState<BeforeInstallPromptEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [panduan, setPanduan] = useState(false);
  const [tutup, setTutup] = useState(true);

  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register(`${BASE}/sw.js`).catch(() => {});
    const dipasang = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone;
    if (dipasang) return;
    setTutup(sessionStorage.getItem(KUNCI) === "1");
    const ua = navigator.userAgent;
    setIos(/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1));
    const h = (e: Event) => {
      e.preventDefault();
      setGesaan(e as BeforeInstallPromptEvent);
    };
    const siap = () => setGesaan(null);
    window.addEventListener("beforeinstallprompt", h);
    window.addEventListener("appinstalled", siap);
    return () => {
      window.removeEventListener("beforeinstallprompt", h);
      window.removeEventListener("appinstalled", siap);
    };
  }, []);

  if (tutup || (!gesaan && !ios)) return null;

  const pasang = async () => {
    if (gesaan) {
      await gesaan.prompt();
      await gesaan.userChoice.catch(() => null);
      setGesaan(null);
    } else setPanduan(true);
  };
  const sembunyi = () => {
    sessionStorage.setItem(KUNCI, "1");
    setTutup(true);
  };

  return (
    <div className="fixed right-3 bottom-24 z-[60] lg:bottom-4 print:hidden" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
      {panduan && (
        <div className="mb-2 w-72 rounded-2xl bg-white p-4 text-sm text-ink shadow-2xl ring-1 ring-black/5">
          <p className="mb-2 font-semibold">Pasang di iPhone / iPad</p>
          <ol className="space-y-1.5 text-ink-soft">
            <li className="flex items-center gap-2">1. Tekan <Share size={16} aria-hidden className="text-crimson" /> <b className="text-ink">Kongsi</b> di Safari</li>
            <li className="flex items-center gap-2">2. Pilih <SquarePlus size={16} aria-hidden className="text-crimson" /> <b className="text-ink">Tambah ke Skrin Utama</b></li>
            <li>3. Tekan <b className="text-ink">Tambah</b></li>
          </ol>
        </div>
      )}
      <div className="flex items-center gap-1 rounded-full bg-crimson p-1 pl-1 text-white shadow-xl">
        <button onClick={pasang} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-3 text-sm font-semibold hover:bg-white/10">
          <img src={`${BASE}/app/icon-192.png`} alt="" className="h-7 w-7 rounded-lg" />
          <Download size={16} aria-hidden />
          Pasang Aplikasi
        </button>
        <button onClick={sembunyi} aria-label="Tutup" className="grid h-9 w-9 cursor-pointer place-items-center rounded-full hover:bg-white/10">
          <X size={16} aria-hidden />
        </button>
      </div>
    </div>
  );
}
