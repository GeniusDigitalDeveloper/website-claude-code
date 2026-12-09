"use client";
/* Kemas kini automatik: bila versi baru dideploy, aplikasi muat semula sendiri
   pada saat selamat (tiada borang/modal terbuka, tiada import sedang berjalan). */
import { useEffect } from "react";

let bilSibuk = 0;

/** Tandakan komponen sedang buat kerja yang tidak boleh diganggu (cth import/OCR belum disimpan). */
export function useSibuk(aktif: boolean) {
  useEffect(() => {
    if (!aktif) return;
    bilSibuk++;
    return () => {
      bilSibuk--;
    };
  }, [aktif]);
}

export function sedangSibuk() {
  if (bilSibuk > 0) return true;
  if (document.querySelector('[aria-modal="true"]')) return true;
  const a = document.activeElement;
  return !!a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName);
}
