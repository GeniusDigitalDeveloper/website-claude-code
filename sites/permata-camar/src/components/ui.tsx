"use client";

import { Loader2, X } from "lucide-react";
import { motion } from "motion/react";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from "react";
import { seksyenUntuk, type Seksyen } from "@/lib/seksyen";
import type { Peringkat } from "@/lib/types";

/** Spring gaya iOS — lancar, tanpa lantunan berlebihan. */
export const SPRING = { type: "spring", stiffness: 420, damping: 36, mass: 0.8 } as const;

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

type BtnVariant = "primary" | "secondary" | "ghost" | "danger" | "rendah" | "menengah";
const btnV: Record<BtnVariant, string> = {
  primary: "bg-primary text-white hover:bg-primary-strong shadow-sm shadow-blue-600/20",
  secondary: "bg-white text-fg border border-line hover:bg-slate-50 shadow-sm",
  ghost: "text-muted hover:bg-slate-100 hover:text-fg",
  danger: "bg-red-600 text-white hover:bg-red-700 shadow-sm shadow-red-600/20",
  rendah: "bg-rendah text-white hover:bg-teal-800 shadow-sm shadow-teal-700/20",
  menengah: "bg-menengah text-white hover:bg-violet-800 shadow-sm shadow-violet-700/20",
};

export function Button({
  variant = "primary",
  size = "md",
  loading,
  className,
  children,
  ...p
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: "sm" | "md"; loading?: boolean }) {
  return (
    <button
      {...p}
      disabled={p.disabled || loading}
      className={cx(
        "inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl font-semibold transition-[background-color,box-shadow,transform] duration-150 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100",
        size === "sm" ? "h-9 px-3 text-sm" : "h-11 px-4 text-sm",
        btnV[variant],
        className,
      )}
    >
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

export function Card({ className, children, ...p }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...p} className={cx("glass", className)}>
      {children}
    </div>
  );
}

export function Field({ label, hint, children, className }: { label: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cx("block", className)}>
      <span className="mb-1.5 block text-sm font-medium text-fg">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

const inputCls =
  "h-11 w-full rounded-xl border border-line bg-white px-3 text-sm text-fg placeholder:text-slate-400 transition-shadow focus:border-primary focus:outline-none focus:ring-4 focus:ring-blue-100";

export function Input(p: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...p} className={cx(inputCls, p.className)} />;
}

export function Select({ children, ...p }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select {...p} className={cx(inputCls, "cursor-pointer pr-8", p.className)}>
      {children}
    </select>
  );
}

export function PeringkatBadge({ peringkat, className }: { peringkat: Peringkat; className?: string }) {
  return (
    <span
      className={cx(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
        peringkat === "RENDAH" ? "bg-rendah-soft text-teal-900" : "bg-menengah-soft text-violet-900",
        className,
      )}
    >
      {peringkat === "RENDAH" ? "Sekolah Rendah" : "Sekolah Menengah"}
    </span>
  );
}

const tahapWarna = (kod: string): string => {
  if (["A+", "A", "A-", "TP6", "TP5"].includes(kod)) return "bg-emerald-100 text-emerald-900 ring-emerald-200";
  if (["B+", "B", "TP4"].includes(kod)) return "bg-sky-100 text-sky-900 ring-sky-200";
  if (["C+", "C", "TP3"].includes(kod)) return "bg-amber-100 text-amber-900 ring-amber-200";
  if (["D", "E", "TP2"].includes(kod)) return "bg-orange-100 text-orange-900 ring-orange-200";
  if (["F", "G", "TP1"].includes(kod)) return "bg-red-100 text-red-900 ring-red-200";
  if (kod === "TH") return "bg-slate-200 text-slate-800 ring-slate-300";
  return "bg-slate-100 text-slate-700 ring-slate-200";
};

export function KodBadge({ kod, title }: { kod: string | null | undefined; title?: string }) {
  if (!kod) return <span className="text-slate-400">–</span>;
  return (
    <span title={title} className={cx("inline-flex min-w-9 items-center justify-center rounded-md px-1.5 py-0.5 font-mono text-xs font-semibold ring-1 ring-inset", tahapWarna(kod))}>
      {kod}
    </span>
  );
}

/** Kepala halaman dengan identiti warna bahagian (ikut laluan, atau diberi melalui `seksyen`). */
export function PageHeader({ title, sub, actions, eyebrow, seksyen }: { title: string; sub?: React.ReactNode; actions?: React.ReactNode; eyebrow?: React.ReactNode; seksyen?: Seksyen }) {
  const path = usePathname();
  const sk = seksyen ?? seksyenUntuk(path);
  const Ikon = sk.ikon;
  return (
    <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="flex min-w-0 items-start gap-4">
        <motion.div
          initial={{ scale: 0.6, opacity: 0, rotate: -8 }}
          animate={{ scale: 1, opacity: 1, rotate: 0 }}
          transition={SPRING}
          className="hidden size-12 shrink-0 items-center justify-center rounded-2xl text-white shadow-lg sm:flex"
          style={{ background: sk.warna, boxShadow: `0 10px 24px -10px ${sk.warna}` }}
          aria-hidden
        >
          <Ikon className="size-6" />
        </motion.div>
        <div className="min-w-0">
          {eyebrow && <div className="mb-2">{eyebrow}</div>}
          <h1 className="text-2xl font-extrabold tracking-tight text-fg md:text-3xl">{title}</h1>
          {sub && <div className="mt-1 text-sm text-muted">{sub}</div>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Empty({ icon, title, children }: { icon: React.ReactNode; title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-3 flex size-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 ring-1 ring-inset ring-slate-200">{icon}</div>
      <p className="font-semibold text-fg">{title}</p>
      {children && <div className="mt-1 max-w-sm text-sm text-muted">{children}</div>}
    </div>
  );
}

export function Spinner({ label = "Memuatkan…" }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted" role="status">
      <Loader2 className="size-5 animate-spin" aria-hidden /> {label}
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  // Segerakan setiap render: elakkan dialog tertutup secara native sedangkan state masih "open".
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  });
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClose={() => open && onClose()}
      onClick={(e) => e.target === ref.current && onClose()}
      className={cx("helaian m-auto w-[calc(100%-2rem)] overflow-hidden rounded-2xl bg-transparent p-0 text-fg", wide ? "max-w-5xl" : "max-w-lg")}
    >
      {open && (
        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={SPRING}
          className="flex max-h-[88dvh] flex-col rounded-[inherit] bg-white shadow-2xl"
        >
          <div className="mx-auto mt-2 h-1.5 w-10 rounded-full bg-slate-300 sm:hidden" aria-hidden />
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 className="text-lg font-bold">{title}</h2>
            <button onClick={onClose} aria-label="Tutup" className="cursor-pointer rounded-full p-2 text-muted transition-colors hover:bg-slate-100">
              <X className="size-5" />
            </button>
          </div>
          <div className="overflow-y-auto px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{children}</div>
        </motion.div>
      )}
    </dialog>
  );
}

export function Tabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: { id: T; label: string; icon?: React.ReactNode }[] }) {
  const kumpulan = useId();
  return (
    <div role="tablist" className="inline-flex max-w-full gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1 ring-1 ring-inset ring-slate-200">
      {items.map((it) => {
        const aktif = value === it.id;
        return (
          <button
            key={it.id}
            role="tab"
            aria-selected={aktif}
            onClick={() => onChange(it.id)}
            className={cx("relative inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors", aktif ? "text-fg" : "text-muted hover:text-fg")}
          >
            {aktif && <motion.span layoutId={`tab-${kumpulan}`} transition={SPRING} className="absolute inset-0 rounded-lg bg-white shadow-sm ring-1 ring-slate-200" aria-hidden />}
            <span className="relative inline-flex items-center gap-2">
              {it.icon}
              {it.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/* ---------- Dialog pengesahan (ganti window.confirm) ---------- */

type Sahkan = { tajuk: string; mesej: React.ReactNode; ya?: string; bahaya?: boolean };
const SahkanCtx = createContext<(o: Sahkan) => Promise<boolean>>(async () => false);

/** Gunakan: `const sahkan = useSahkan(); if (!(await sahkan({ tajuk, mesej, bahaya: true }))) return;` */
export const useSahkan = () => useContext(SahkanCtx);

export function SahkanProvider({ children }: { children: React.ReactNode }) {
  const [o, setO] = useState<(Sahkan & { selesai: (v: boolean) => void }) | null>(null);
  const sahkan = useCallback((opt: Sahkan) => new Promise<boolean>((selesai) => setO({ ...opt, selesai })), []);
  const tutup = (v: boolean) => {
    o?.selesai(v);
    setO(null);
  };
  return (
    <SahkanCtx.Provider value={sahkan}>
      {children}
      <Modal open={!!o} onClose={() => tutup(false)} title={o?.tajuk ?? ""}>
        {o && (
          <div className="space-y-5">
            <div className="text-sm leading-relaxed text-muted">{o.mesej}</div>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="ghost" onClick={() => tutup(false)}>Batal</Button>
              <Button variant={o.bahaya ? "danger" : "primary"} onClick={() => tutup(true)} autoFocus>{o.ya ?? "Teruskan"}</Button>
            </div>
          </div>
        )}
      </Modal>
    </SahkanCtx.Provider>
  );
}

/** Muat turun ArrayBuffer/Blob sebagai fail */
export function muatTurun(data: ArrayBuffer | Blob, nama: string, mime = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet") {
  const blob = data instanceof Blob ? data : new Blob([data], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nama;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export const namaFail = (...bahagian: string[]) =>
  bahagian
    .join("_")
    .replace(/[^A-Za-z0-9_\- ]/g, "")
    .trim()
    .replace(/\s+/g, "-");
