"use client";
/* Semak versi setiap 30 saat & bila aplikasi dibuka semula. Versi baru → muat semula automatik (tanpa butang). */
import { useEffect } from "react";
import { sedangSibuk } from "@/lib/kemaskini";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const VERSI = process.env.NEXT_PUBLIC_BUILD_ID ?? "";
const SELA = 30_000;

export function KemaskiniAuto() {
  useEffect(() => {
    if (!VERSI) return;
    let baru: string | null = null;
    let tamat = false;

    const muatSemula = async () => {
      if (!baru || tamat) return;
      if (!document.hidden && sedangSibuk()) return; // cuba lagi pada semakan seterusnya
      const kunci = `akademik-cuba-${baru}`;
      const cuba = Number(sessionStorage.getItem(kunci) ?? 0);
      if (cuba >= 3) return; // elak gelung jika CDN belum siap
      sessionStorage.setItem(kunci, String(cuba + 1));
      tamat = true;
      try {
        const r = await navigator.serviceWorker?.getRegistration();
        await r?.update();
      } catch {}
      location.reload();
    };

    const semak = async () => {
      if (tamat || !navigator.onLine) return;
      try {
        const r = await fetch(`${BASE}/version.json?t=${Date.now()}`, { cache: "no-store" });
        if (!r.ok) return;
        const { id } = (await r.json()) as { id?: string };
        if (id && id !== VERSI) baru = id;
      } catch {
        return;
      }
      muatSemula();
    };

    const bilaNampak = () => {
      if (document.visibilityState === "visible") semak();
      else muatSemula(); // aplikasi ke latar: masa paling selamat untuk muat semula
    };
    const t = setInterval(semak, SELA);
    const s = setInterval(muatSemula, 4000);
    document.addEventListener("visibilitychange", bilaNampak);
    window.addEventListener("focus", semak);
    window.addEventListener("online", semak);
    semak();
    return () => {
      clearInterval(t);
      clearInterval(s);
      document.removeEventListener("visibilitychange", bilaNampak);
      window.removeEventListener("focus", semak);
      window.removeEventListener("online", semak);
    };
  }, []);
  return null;
}
