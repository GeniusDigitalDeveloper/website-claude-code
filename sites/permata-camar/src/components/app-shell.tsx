"use client";

import { CalendarDays, ChevronRight, LogOut, PanelLeftClose, PanelLeftOpen, ShieldCheck } from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { SEKSYEN, seksyenUntuk, type Seksyen } from "@/lib/seksyen";
import { useApp } from "./app-provider";
import { LoginScreen } from "./login-screen";
import { SPRING, Spinner, cx } from "./ui";

type ItemNav = { href: string; label: string; pendek?: string; sk: Seksyen; admin?: boolean; firebase?: boolean };
const NAV: ItemNav[] = [
  { href: "/", label: "Utama", sk: SEKSYEN.utama },
  { href: "/rendah/", label: "Sekolah Rendah", pendek: "Rendah", sk: SEKSYEN.rendah },
  { href: "/menengah/", label: "Sekolah Menengah", pendek: "Menengah", sk: SEKSYEN.menengah },
  { href: "/excel/", label: "Excel (muat naik)", pendek: "Excel", sk: SEKSYEN.excel },
  { href: "/tetapan/", label: "Tetapan", sk: SEKSYEN.tetapan, admin: true },
  { href: "/pengguna/", label: "Pengguna", sk: SEKSYEN.pengguna, admin: true, firebase: true },
];

function Logo({ kecil }: { kecil?: boolean }) {
  return (
    <Link href="/" className="flex min-w-0 items-center gap-3" aria-label="Utama — Pemarkahan Akademik">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/logo-128.png" alt="" className="size-10 shrink-0 object-contain" />
      {!kecil && (
        <div className="min-w-0 leading-tight">
          <div className="truncate font-[family-name:var(--font-jakarta)] text-[15px] font-extrabold tracking-tight text-fg">Pemarkahan Akademik</div>
          <div className="truncate text-xs text-muted">Permata Camar</div>
        </div>
      )}
    </Link>
  );
}

/* ---------- Breadcrumb ---------- */
function Breadcrumb() {
  const path = usePathname();
  const q = useSearchParams();
  const { kelas, subjek } = useApp();
  const p = path.replace(/\/+$/, "") || "/";
  const k = kelas.find((x) => x.id === (q.get("id") ?? q.get("kelas")));
  const peringkatCrumb = k ? { href: k.peringkat === "RENDAH" ? "/rendah/" : "/menengah/", label: k.peringkat === "RENDAH" ? "Sekolah Rendah" : "Sekolah Menengah" } : null;
  const kelasCrumb = k ? { href: `/kelas/?id=${encodeURIComponent(k.id)}`, label: k.nama } : null;
  const crumbs: { href?: string; label: string }[] = [{ href: "/", label: "Utama" }];
  if (p.startsWith("/rendah")) crumbs.push({ label: "Sekolah Rendah" });
  else if (p.startsWith("/menengah")) crumbs.push({ label: "Sekolah Menengah" });
  else if (p.startsWith("/excel")) crumbs.push({ label: "Excel" });
  else if (p.startsWith("/tetapan")) crumbs.push({ label: "Tetapan" });
  else if (p.startsWith("/pengguna")) crumbs.push({ label: "Pengguna" });
  else if (p.startsWith("/kelas")) crumbs.push(...[peringkatCrumb, k && { label: k.nama }].filter(Boolean) as { href?: string; label: string }[]);
  else if (p.startsWith("/markah")) crumbs.push(...[peringkatCrumb, kelasCrumb, { label: subjek.find((s) => s.id === q.get("subjek"))?.nama ?? "Markah" }].filter(Boolean) as { href?: string; label: string }[]);
  else if (p.startsWith("/keputusan")) crumbs.push(...[peringkatCrumb, kelasCrumb, { label: "Keputusan & Laporan" }].filter(Boolean) as { href?: string; label: string }[]);
  if (crumbs.length < 2) return null;
  return (
    <nav aria-label="Breadcrumb" className="no-print mb-4 flex min-w-0 flex-wrap items-center gap-1 text-sm text-muted">
      {crumbs.map((c, i) => (
        <span key={i} className="inline-flex min-w-0 items-center gap-1">
          {i > 0 && <ChevronRight className="size-3.5 shrink-0 text-slate-400" aria-hidden />}
          {c.href && i < crumbs.length - 1 ? (
            <Link href={c.href} className="inline-flex min-h-8 items-center truncate rounded-md px-1 hover:text-fg hover:underline">{c.label}</Link>
          ) : (
            <span className="truncate px-1 font-semibold text-fg" aria-current="page">{c.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

/* ---------- Pemilih sesi akademik ---------- */
function PilihSesi() {
  const { sesi, setSesi, senaraiSesi } = useApp();
  return (
    <label className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-white px-3 text-sm shadow-sm">
      <CalendarDays className="size-4 text-primary" aria-hidden />
      <span className="hidden text-muted sm:inline">Sesi</span>
      <select aria-label="Sesi akademik" value={sesi} onChange={(e) => setSesi(e.target.value)} className="cursor-pointer bg-transparent font-semibold text-fg focus:outline-none">
        {senaraiSesi.map((s) => <option key={s} value={s}>{s}</option>)}
      </select>
    </label>
  );
}

function ProfilMenu() {
  const { pengguna, terbuka, mod, logKeluar, setPaparLoginAdmin } = useApp();
  if (terbuka) {
    return (
      <button onClick={() => setPaparLoginAdmin(true)} className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-line bg-white px-3 text-sm font-semibold text-fg shadow-sm hover:bg-slate-50">
        <ShieldCheck className="size-4 text-primary" aria-hidden /> <span className="hidden sm:inline">Log masuk admin</span>
      </button>
    );
  }
  const inisial = (pengguna?.nama ?? "?").replace(/[^\p{L}\s]/gu, "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";
  return (
    <div className="flex items-center gap-2">
      <div className="hidden text-right leading-tight md:block">
        <div className="max-w-40 truncate text-sm font-semibold">{pengguna?.nama}</div>
        <div className="text-xs capitalize text-muted">{pengguna?.peranan}</div>
      </div>
      <span className="flex size-10 items-center justify-center rounded-full bg-primary font-bold text-white" aria-hidden>{inisial}</span>
      {mod === "firebase" && (
        <button onClick={() => logKeluar()} aria-label="Log keluar" className="cursor-pointer rounded-xl p-2 text-muted hover:bg-red-50 hover:text-red-700">
          <LogOut className="size-5" />
        </button>
      )}
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { sedia, mod, pengguna, isAdmin, tetapan, akses, paparLoginAdmin, terbuka } = useApp();
  const path = usePathname();
  const [kecil, setKecil] = useState(false);

  useEffect(() => {
    try { setKecil(localStorage.getItem("pc:sidebar") === "kecil"); } catch {}
  }, []);
  const togolSidebar = () => {
    setKecil((v) => {
      try { localStorage.setItem("pc:sidebar", v ? "besar" : "kecil"); } catch {}
      return !v;
    });
  };

  if (!sedia) return <div className="app-bg grid min-h-dvh place-items-center"><Spinner /></div>;
  if (mod === "firebase" && (akses === "perlu-daftar" || paparLoginAdmin || !pengguna)) return <LoginScreen />;

  const nav = NAV.filter((n) => (!n.admin || isAdmin) && (!n.firebase || mod === "firebase"));
  const aktif = (href: string) => (href === "/" ? path === "/" : path.startsWith(href.replace(/\/$/, "")));
  const skSemasa = seksyenUntuk(path);
  const lebarSidebar = kecil ? "lg:pl-[84px]" : "lg:pl-64";

  return (
    <MotionConfig reducedMotion="user">
      <div className="app-bg min-h-dvh">
        {/* ---------- Sidebar desktop (boleh dikecilkan) ---------- */}
        <motion.aside
          animate={{ width: kecil ? 84 : 256 }}
          transition={SPRING}
          className="no-print fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-line bg-white lg:flex"
        >
          <div className={cx("flex h-16 items-center border-b border-line", kecil ? "justify-center px-2" : "px-4")}>
            <Logo kecil={kecil} />
          </div>
          <nav className="flex flex-1 flex-col gap-1 overflow-y-auto p-3" aria-label="Navigasi utama">
            {nav.map((n) => {
              const on = aktif(n.href);
              const Ikon = n.sk.ikon;
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  title={kecil ? n.label : undefined}
                  className={cx("group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors", kecil && "justify-center", on ? "text-fg" : "text-muted hover:bg-slate-50 hover:text-fg")}
                >
                  {on && <motion.span layoutId="nav-aktif" transition={SPRING} className="absolute inset-0 rounded-xl" style={{ background: n.sk.lembut }} aria-hidden />}
                  {on && <motion.span layoutId="nav-garis" transition={SPRING} className="absolute inset-y-2 left-0 w-1 rounded-full" style={{ background: n.sk.warna }} aria-hidden />}
                  <span
                    className="relative flex size-8 shrink-0 items-center justify-center rounded-lg transition-transform group-hover:scale-105"
                    style={on ? { background: n.sk.warna, color: "#fff" } : { color: n.sk.warna }}
                  >
                    <Ikon className="size-[18px]" aria-hidden />
                  </span>
                  {!kecil && <span className="relative truncate">{n.label}</span>}
                </Link>
              );
            })}
          </nav>
          <div className="border-t border-line p-3">
            <button onClick={togolSidebar} className={cx("flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted hover:bg-slate-50 hover:text-fg", kecil && "justify-center")} aria-label={kecil ? "Besarkan menu" : "Kecilkan menu"}>
              {kecil ? <PanelLeftOpen className="size-5" aria-hidden /> : <PanelLeftClose className="size-5" aria-hidden />}
              {!kecil && "Kecilkan menu"}
            </button>
          </div>
        </motion.aside>

        <div className={cx("transition-[padding] duration-300", lebarSidebar)}>
          {/* ---------- Header atas ---------- */}
          <header className="no-print sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur-md">
            <div className="h-1 w-full transition-colors duration-500" style={{ background: skSemasa.warna }} aria-hidden />
            <div className="flex h-15 items-center justify-between gap-3 px-4 py-2 md:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <div className="lg:hidden"><Logo kecil /></div>
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-fg sm:text-base">{tetapan.namaSekolah}</div>
                  <div className="hidden truncate text-xs text-muted sm:block">Sistem Pengurusan dan Analisis Prestasi Akademik</div>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <PilihSesi />
                <ProfilMenu />
              </div>
            </div>
          </header>

          {mod === "demo" && (
            <div className="no-print border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-900 md:text-sm">
              Mod Demo — data disimpan dalam browser ini sahaja.
            </div>
          )}
          {terbuka && (
            <div className="no-print border-b border-blue-100 bg-blue-50 px-4 py-1.5 text-center text-xs font-medium text-blue-900">
              Mod Terbuka — sesiapa yang membuka laman ini boleh mengisi markah.
            </div>
          )}

          {/* ---------- Kandungan dengan animasi masuk gaya iOS ---------- */}
          <main className="relative mx-auto max-w-7xl px-4 pb-28 pt-5 md:px-6 md:pt-7 lg:pb-12 min-[1800px]:max-w-[1600px]">
            <Suspense fallback={null}><Breadcrumb /></Suspense>
            <motion.div key={path} initial={{ opacity: 0, y: 18, scale: 0.992 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={SPRING}>
              {children}
            </motion.div>
          </main>
          <footer className="no-print border-t border-line px-4 py-5 pb-24 text-center text-xs text-muted lg:pb-5">
            Pemarkahan Akademik · {tetapan.namaSekolah} · Sesi {tetapan.sesiSemasa}
          </footer>
        </div>

        {/* ---------- Bar bawah telefon/tablet ---------- */}
        <nav className="no-print fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden" aria-label="Navigasi utama">
          {nav.map((n) => {
            const on = aktif(n.href);
            const Ikon = n.sk.ikon;
            return (
              <Link key={n.href} href={n.href} className="relative flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-semibold" style={{ color: on ? n.sk.warna : "var(--muted)" }}>
                {on && <motion.span layoutId="bawah-aktif" transition={SPRING} className="absolute inset-x-3 top-0 h-0.5 rounded-full" style={{ background: n.sk.warna }} aria-hidden />}
                <motion.span animate={{ scale: on ? 1.12 : 1, y: on ? -1 : 0 }} transition={SPRING}>
                  <Ikon className="size-5" aria-hidden />
                </motion.span>
                {n.pendek ?? n.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </MotionConfig>
  );
}
