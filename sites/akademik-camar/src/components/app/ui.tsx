"use client";
import { hex, warnaGred, type Warna } from "@/lib/warna";
import { AnimatePresence, motion } from "motion/react";
import { ArrowDownRight, ArrowRight, ArrowUpRight, X } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { Arah } from "@/lib/grading";

export function Modal({ open, onClose, title, children, wide = false, actions }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; wide?: boolean; actions?: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", h);
    const o = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      removeEventListener("keydown", h);
      document.body.style.overflow = o;
    };
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[60] flex items-end justify-center bg-[rgba(30,10,14,.45)] sm:items-center sm:p-4 lg:p-8" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, y: 40, filter: "blur(14px)", scale: 0.98 }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)", scale: 1 }}
            exit={{ opacity: 0, y: 30, filter: "blur(10px)" }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className={`v6-window safe-b flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-t-[1.75rem] sm:rounded-[var(--v6-radius-window)] ${wide ? "max-w-6xl 2xl:max-w-[110rem]" : "max-w-2xl"}`}
            style={{ background: "rgba(246, 230, 227, 0.88)" }}
          >
            <div className="flex items-start gap-3 border-b border-[rgba(90,40,45,.1)] px-4 py-3 sm:px-6 sm:py-4">
              <div className="min-w-0 flex-1">{title}</div>
              <button onClick={onClose} aria-label="Tutup" className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full bg-white/70 hover:bg-white">
                <X size={18} aria-hidden />
              </button>
            </div>
            {actions && <div className="flex flex-wrap gap-2 border-b border-[rgba(90,40,45,.08)] px-4 py-2.5 sm:px-6">{actions}</div>}
            <div className="v6-scroll flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-xs font-semibold text-ink-soft">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-ink-soft">{hint}</span>}
    </label>
  );
}

export const inputCls = "input-sm min-h-11 w-full rounded-xl border border-[rgba(90,40,45,.18)] bg-white/80 px-3 text-ink focus:border-crimson focus:outline-none";

export function Initials({ nama, i = 0, size = 40 }: { nama: string; i?: number; size?: number }) {
  const warna = ["#0f9f8e", "#d0506b", "#d68a2c", "#7c5cd6", "#8e1b3a", "#5b5bd6", "#2f8f4e"];
  const ini = nama
    .replace(/\b(BIN|BINTI|BT|B\.|A\/L|A\/P)\b.*$/i, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return (
    <span className="grid shrink-0 place-items-center rounded-xl font-bold text-white" style={{ width: size, height: size, background: warna[i % warna.length], fontSize: size * 0.36 }} aria-hidden>
      {ini || "?"}
    </span>
  );
}

export function ArahBadge({ arah, beza, kecil = false }: { arah: Arah; beza?: number | null; kecil?: boolean }) {
  if (arah === "baru") return <span className="text-xs text-ink-soft">—</span>;
  const c = {
    naik: { cls: "bg-ok-bg text-ok", Icon: ArrowUpRight, t: "Naik" },
    turun: { cls: "bg-bad-bg text-bad", Icon: ArrowDownRight, t: "Menurun" },
    kekal: { cls: "bg-white/70 text-ink-soft", Icon: ArrowRight, t: "Kekal" },
  }[arah];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full font-semibold ${c.cls} ${kecil ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-0.5 text-[11px]"}`}>
      <c.Icon size={kecil ? 11 : 13} aria-hidden />
      {c.t}
      {beza !== undefined && beza !== null && <span className="tabular-nums">({beza > 0 ? "+" : ""}{Number(beza.toFixed(1))})</span>}
    </span>
  );
}

export function GredPill({ gred, baik }: { gred: string; baik: boolean | null }) {
  const w = warnaGred(gred, baik);
  return (
    <span className="inline-grid min-w-9 place-items-center rounded-lg px-1.5 py-0.5 text-xs font-extrabold" style={{ color: hex(w), background: hex(w, "latar") }}>
      {gred}
    </span>
  );
}

/** Lencana teks berwarna (usaha, keputusan, tafsiran…). */
export function Lencana({ w, children, besar }: { w: Warna | null; children: ReactNode; besar?: boolean }) {
  if (!w) return <span className="font-semibold">{children}</span>;
  return (
    <span className={`inline-block rounded-md px-1.5 py-0.5 font-bold ${besar ? "text-sm" : "text-xs"}`} style={{ color: hex(w), background: hex(w, "latar") }}>
      {children}
    </span>
  );
}

/* ── Toast ── */
const ToastCtx = createContext<(m: string, jenis?: "ok" | "ralat") => void>(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<{ id: number; m: string; jenis: "ok" | "ralat" }[]>([]);
  const push = useCallback((m: string, jenis: "ok" | "ralat" = "ok") => {
    const id = Date.now() + Math.random();
    setList((l) => [...l, { id, m, jenis }]);
    setTimeout(() => setList((l) => l.filter((x) => x.id !== id)), jenis === "ralat" ? 7000 : 3500);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-3 z-[90] flex flex-col items-center gap-2 px-3" aria-live="polite">
        <AnimatePresence>
          {list.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: -16, filter: "blur(8px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -10 }}
              className={`pointer-events-auto max-w-md rounded-2xl px-4 py-3 text-sm font-medium shadow-lg ${t.jenis === "ok" ? "bg-night text-white" : "bg-bad text-white"}`}
            >
              {t.m}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}

/** Portal cetak: kandungan dirender terus di bawah <body> dengan kelas .print-area, kemudian window.print(). */
export function useCetak() {
  const [isi, setIsi] = useState<ReactNode>(null);
  useEffect(() => {
    if (!isi) return;
    const t = setTimeout(() => window.print(), 250);
    const after = () => setIsi(null);
    addEventListener("afterprint", after);
    return () => {
      clearTimeout(t);
      removeEventListener("afterprint", after);
    };
  }, [isi]);
  const portal = isi && typeof document !== "undefined" ? createPortal(<div className="print-area">{isi}</div>, document.body) : null;
  return { cetak: setIsi, portal };
}
