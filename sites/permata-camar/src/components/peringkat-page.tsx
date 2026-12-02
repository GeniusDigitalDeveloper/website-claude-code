"use client";

import { ChevronRight, GraduationCap, Plus, School, Users } from "lucide-react";
import Link from "next/link";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { labelTahun, peraturan } from "@/lib/grading/skala";
import { getStore } from "@/lib/store";
import type { Pelajar, Peringkat } from "@/lib/types";
import { useApp } from "./app-provider";
import { KelasForm } from "./kelas-form";
import { Button, Card, Empty, KodBadge, PageHeader, PeringkatBadge, SPRING, cx } from "./ui";

function Jalur({ bands }: { bands: { kod: string; min: number; max: number }[] }) {
  return (
    <span className="inline-flex flex-wrap gap-1.5 align-middle">
      {[...bands].reverse().map((b) => (
        <span key={b.kod} className="inline-flex items-center gap-1 text-xs"><KodBadge kod={b.kod} /><span className="text-muted">{b.min}–{b.max}</span></span>
      ))}
    </span>
  );
}

function RingkasSkala({ peringkat }: { peringkat: Peringkat }) {
  const { skala } = useApp();
  const tahunan: [number, string][] = peringkat === "RENDAH" ? [[1, "Tahun 1–3"], [4, "Tahun 4–6"]] : [[1, "Tingkatan 1–3"], [4, "Tingkatan 4–5"]];
  const pbd = peraturan(peringkat, 1, "PBD");
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="p-5">
        <div className="mb-3 flex items-center gap-2">
          <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-900">Peperiksaan → Gred</span>
          <span className="text-xs text-muted">UB, PPT, UASA, PAT{peringkat === "MENENGAH" ? ", Percubaan SPM" : ""}</span>
        </div>
        <div className="space-y-3 text-sm">
          {tahunan.map(([t, label]) => {
            const p = peraturan(peringkat, t, "PEPERIKSAAN");
            return (
              <div key={label} className="rounded-xl border border-line bg-white/70 p-3">
                <div className="mb-1.5 font-semibold">{label}</div>
                {p.skalaGred ? <Jalur bands={skala[p.skalaGred].bands} /> : <span className="text-muted">Tiada jadual gred — markah dilaporkan dalam peratus.</span>}
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-muted">Tiada TP dalam bahagian peperiksaan.</p>
      </Card>
      <Card className="p-5">
        <div className="mb-3 flex items-center gap-2">
          <span className="rounded-full bg-teal-100 px-2.5 py-0.5 text-xs font-semibold text-teal-900">PBD → Tahap Penguasaan (TP)</span>
          <span className="text-xs text-muted">Pentaksiran Bilik Darjah</span>
        </div>
        <div className="rounded-xl border border-line bg-white/70 p-3 text-sm">
          <div className="mb-1.5 font-semibold">{peringkat === "RENDAH" ? "Tahun 1–6" : "Tingkatan 1–5"}</div>
          {pbd.skalaTP ? (
            <Jalur bands={skala[pbd.skalaTP].bands} />
          ) : (
            <span>TP1–TP6 <b>dipilih oleh guru</b> berdasarkan bukti pembelajaran &amp; Standard Prestasi DSKP (markah tidak ditukar terus kepada TP).</span>
          )}
        </div>
        <p className="mt-3 text-xs text-muted">Tiada gred dalam bahagian PBD.</p>
      </Card>
      <p className="text-xs text-muted lg:col-span-2">Peratus = (Markah diperoleh ÷ Markah penuh) × 100, dibundarkan ke nombor bulat (0.5 ke atas naik) sebelum gred/TP ditentukan.</p>
    </div>
  );
}

export function PeringkatPage({ peringkat }: { peringkat: Peringkat }) {
  const { kelasSesi: kelas, bolehUrusKelas, pengguna, sesi } = useApp();
  const [bil, setBil] = useState<Record<string, number>>({});
  const [form, setForm] = useState(false);
  const r = peringkat === "RENDAH";
  const senarai = kelas.filter((k) => k.peringkat === peringkat);
  const tahunan = [...new Set(senarai.map((k) => k.tahun))].sort();

  useEffect(() => {
    getStore()
      .list<Pelajar>("pelajar")
      .then((ps) => {
        const b: Record<string, number> = {};
        for (const p of ps) b[p.kelasId] = (b[p.kelasId] ?? 0) + 1;
        setBil(b);
      })
      .catch(() => {});
  }, [kelas]);

  return (
    <div>
      <PageHeader
        eyebrow={<PeringkatBadge peringkat={peringkat} />}
        title={r ? "Sekolah Rendah" : "Sekolah Menengah"}
        sub={`${r ? "Tahun 1 hingga Tahun 6" : "Tingkatan 1 hingga Tingkatan 5"} · Sesi ${sesi}`}
        actions={bolehUrusKelas && (
          <Button variant={r ? "rendah" : "menengah"} onClick={() => setForm(true)}>
            <Plus className="size-4" aria-hidden /> Kelas baharu
          </Button>
        )}
      />

      {senarai.length === 0 ? (
        <Card>
          <Empty icon={r ? <School className="size-6" /> : <GraduationCap className="size-6" />} title="Belum ada kelas">
            {bolehUrusKelas ? "Tekan “Kelas baharu” untuk mula." : "Belum ada kelas untuk peringkat ini."}
          </Empty>
        </Card>
      ) : (
        <div className="space-y-8">
          {tahunan.map((t) => (
            <section key={t}>
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted">{labelTahun(peringkat, t)}</h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {senarai.filter((k) => k.tahun === t).map((k, ki) => {
                  const milik = pengguna?.kelasIds.includes(k.id);
                  return (
                    <motion.div key={k.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: ki * 0.04 }} whileHover={{ y: -2 }}>
                    <Link href={`/kelas/?id=${encodeURIComponent(k.id)}`} className="group block">
                      <Card className="relative flex items-center gap-4 overflow-hidden p-4 transition-shadow group-hover:shadow-[var(--shadow-lg)]">
                        <span className={cx("absolute inset-y-0 left-0 w-1", r ? "bg-rendah" : "bg-menengah")} aria-hidden />
                        <div className={cx("flex size-12 shrink-0 items-center justify-center rounded-xl font-mono text-lg font-semibold", r ? "bg-rendah-soft text-teal-900" : "bg-menengah-soft text-violet-900")}>
                          {k.tahun}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-semibold">{k.nama}</div>
                          <div className="flex items-center gap-3 text-xs text-muted">
                            <span className="inline-flex items-center gap-1"><Users className="size-3.5" aria-hidden />{bil[k.id] ?? 0} murid</span>
                            <span>{k.subjekIds.length} subjek</span>
                            <span>Sesi {k.sesi}</span>
                          </div>
                          {milik && <span className="mt-1 inline-block rounded bg-emerald-100 px-1.5 text-[11px] font-semibold text-emerald-900">Kelas anda</span>}
                        </div>
                        <ChevronRight className="size-5 text-slate-400 transition-transform group-hover:translate-x-0.5" aria-hidden />
                      </Card>
                    </Link>
                    </motion.div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      <div className="mt-10">
        <RingkasSkala peringkat={peringkat} />
      </div>
      <KelasForm open={form} onClose={() => setForm(false)} peringkat={peringkat} />
    </div>
  );
}
