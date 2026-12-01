"use client";

import { BookOpenCheck, FileSpreadsheet, GraduationCap, LayoutDashboard, LogOut, School, Settings, ShieldCheck, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useApp } from "./app-provider";
import { LoginScreen } from "./login-screen";
import { Spinner, cx } from "./ui";

const NAV = [
  { href: "/", label: "Utama", icon: LayoutDashboard, admin: false },
  { href: "/rendah/", label: "Sekolah Rendah", pendek: "Rendah", icon: School, admin: false },
  { href: "/menengah/", label: "Sekolah Menengah", pendek: "Menengah", icon: GraduationCap, admin: false },
  { href: "/excel/", label: "Excel (muat naik)", pendek: "Excel", icon: FileSpreadsheet, admin: false },
  { href: "/tetapan/", label: "Tetapan", icon: Settings, admin: true },
  { href: "/pengguna/", label: "Pengguna", icon: Users, admin: true, firebase: true },
];

function Logo() {
  return (
    <Link href="/" className="flex items-center gap-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icon.svg" alt="" className="size-10" />
      <div className="leading-tight">
        <div className="text-[15px] font-bold tracking-wide text-fg">PERMATA CAMAR</div>
        <div className="text-xs text-muted">Sistem Pemarkahan Akademik</div>
      </div>
    </Link>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { sedia, mod, pengguna, isAdmin, logKeluar, tetapan, akses, paparLoginAdmin, setPaparLoginAdmin, terbuka } = useApp();
  const path = usePathname();

  if (!sedia) return <div className="app-bg min-h-dvh"><Spinner /></div>;
  if (mod === "firebase" && (akses === "perlu-daftar" || paparLoginAdmin || !pengguna)) return <LoginScreen />;

  const nav = NAV.filter((n) => (!n.admin || isAdmin) && (!n.firebase || mod === "firebase"));
  const aktif = (href: string) => (href === "/" ? path === "/" : path.startsWith(href.replace(/\/$/, "")));
  const kelasRoute = path.startsWith("/kelas") || path.startsWith("/markah") || path.startsWith("/keputusan");

  return (
    <div className="app-bg min-h-dvh">
      <div className="grid-lines pointer-events-none fixed inset-0" aria-hidden />
      {/* Sidebar desktop */}
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-white/80 bg-white/70 px-4 py-5 backdrop-blur-xl lg:flex">
        <Logo />
        <nav className="mt-8 flex flex-1 flex-col gap-1" aria-label="Navigasi utama">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={cx(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                aktif(n.href) ? "bg-navy text-white shadow-sm" : "text-muted hover:bg-slate-100 hover:text-fg",
              )}
            >
              <n.icon className="size-[18px]" aria-hidden />
              {n.label}
            </Link>
          ))}
          {kelasRoute && (
            <div className="mt-1 flex items-center gap-3 rounded-xl bg-slate-100 px-3 py-2.5 text-sm font-medium text-fg">
              <BookOpenCheck className="size-[18px]" aria-hidden /> Kelas
            </div>
          )}
        </nav>
        <div className="rounded-xl border border-line bg-white/80 p-3">
          {terbuka ? (
            <>
              <div className="text-sm font-semibold">Mod Terbuka</div>
              <div className="text-xs text-muted">Sesiapa boleh isi markah</div>
              <button onClick={() => setPaparLoginAdmin(true)} className="mt-2 inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-sky-800 hover:underline">
                <ShieldCheck className="size-3.5" aria-hidden /> Log masuk admin
              </button>
            </>
          ) : (
            <>
              <div className="truncate text-sm font-semibold">{pengguna?.nama}</div>
              <div className="text-xs capitalize text-muted">{pengguna?.peranan}</div>
              {mod === "firebase" && (
                <button onClick={() => logKeluar()} className="mt-2 inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-red-700 hover:underline">
                  <LogOut className="size-3.5" aria-hidden /> Log keluar
                </button>
              )}
            </>
          )}
        </div>
      </aside>

      {/* Header mudah alih */}
      <header className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-white/80 bg-white/75 px-4 py-3 backdrop-blur-xl lg:hidden">
        <Logo />
        {mod === "firebase" &&
          (terbuka ? (
            <button onClick={() => setPaparLoginAdmin(true)} aria-label="Log masuk admin" className="cursor-pointer rounded-lg p-2 text-muted hover:bg-slate-100">
              <ShieldCheck className="size-5" />
            </button>
          ) : (
            <button onClick={() => logKeluar()} aria-label="Log keluar" className="cursor-pointer rounded-lg p-2 text-muted hover:bg-slate-100">
              <LogOut className="size-5" />
            </button>
          ))}
      </header>

      <main className="relative lg:pl-64">
        {mod === "demo" && (
          <div className="no-print border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-900 md:text-sm">
            Mod Demo — data disimpan dalam browser ini sahaja. Tampal config Firebase dalam <code className="font-mono">src/firebase-config.ts</code> untuk guna pangkalan data sebenar.
          </div>
        )}
        <div className="mx-auto max-w-7xl px-4 pb-28 pt-6 md:px-8 md:pt-10 lg:pb-12 min-[1800px]:max-w-[1600px]">{children}</div>
        <footer className="no-print px-4 pb-24 text-center text-xs text-muted lg:pb-6">{tetapan.namaSekolah} · Sesi {tetapan.sesiSemasa}</footer>
      </main>

      {/* Nav bawah mudah alih */}
      <nav className="no-print fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden" aria-label="Navigasi utama">
        {nav.map((n) => (
          <Link
            key={n.href}
            href={n.href}
            className={cx("flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-medium", aktif(n.href) ? "text-fg" : "text-muted")}
          >
            <n.icon className={cx("size-5", aktif(n.href) && "text-sky-700")} aria-hidden />
            {n.pendek ?? n.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
