"use client";

import { ChevronRight, GraduationCap, Plus, School, Users } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { SKALA_DEFAULT, labelTahun, peraturan } from "@/lib/grading/skala";
import { getStore } from "@/lib/store";
import type { Pelajar, Peringkat } from "@/lib/types";
import { useApp } from "./app-provider";
import { KelasForm } from "./kelas-form";
import { Button, Card, Empty, KodBadge, PageHeader, PeringkatBadge, cx } from "./ui";

function RingkasSkala({ peringkat }: { peringkat: Peringkat }) {
  const { skala } = useApp();
  const tahunan = peringkat === "RENDAH" ? [[1, "Tahun 1–3"], [4, "Tahun 4–6"]] : [[1, "Tingkatan 1–3"], [4, "Tingkatan 4–5"]];
  return (
    <Card className="p-5">
      <h2 className="mb-3 text-sm font-semibold">Peraturan kiraan</h2>
      <div className="grid gap-4 md:grid-cols-2">
        {tahunan.map(([t, label]) => {
          const p = peraturan(peringkat, t as number);
          const g = p.skalaGred ? skala[p.skalaGred] : null;
          const tp = p.skalaTP ? skala[p.skalaTP] : null;
          return (
            <div key={label} className="rounded-xl border border-line bg-white/70 p-4">
              <div className="mb-2 font-semibold">{label}</div>
              <div className="space-y-2 text-sm">
                <div>
                  <span className="text-muted">Gred: </span>
                  {g ? (
                    <span className="inline-flex flex-wrap gap-1 align-middle">
                      {[...g.bands].reverse().map((b) => (
                        <span key={b.kod} className="inline-flex items-center gap-1 text-xs"><KodBadge kod={b.kod} /><span className="text-muted">{b.min}–{b.max}</span></span>
                      ))}
                    </span>
                  ) : (
                    <span className="font-medium">Tiada gred</span>
                  )}
                </div>
                <div>
                  <span className="text-muted">TP: </span>
                  {tp ? (
                    <span className="inline-flex flex-wrap gap-1 align-middle">
                      {[...tp.bands].reverse().map((b) => (
                        <span key={b.kod} className="inline-flex items-center gap-1 text-xs"><KodBadge kod={b.kod} /><span className="text-muted">{b.min}–{b.max}</span></span>
                      ))}
                    </span>
                  ) : (
                    <span className="font-medium">Diisi oleh guru (TP1–TP6) ikut bukti pembelajaran & DSKP</span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-muted">Peratus = (Markah diperoleh ÷ Markah penuh) × 100, dibundarkan ke nombor bulat (0.5 ke atas naik) sebelum gred/TP ditentukan. {SKALA_DEFAULT.GRED_UASA_RENDAH.nota}</p>
    </Card>
  );
}

export function PeringkatPage({ peringkat }: { peringkat: Peringkat }) {
  const { kelas, bolehUrusKelas, pengguna } = useApp();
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
        sub={r ? "Tahun 1 hingga Tahun 6" : "Tingkatan 1 hingga Tingkatan 5"}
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
                {senarai.filter((k) => k.tahun === t).map((k) => {
                  const milik = pengguna?.kelasIds.includes(k.id);
                  return (
                    <Link key={k.id} href={`/kelas/?id=${encodeURIComponent(k.id)}`} className="group">
                      <Card className="flex items-center gap-4 p-4 transition-shadow group-hover:shadow-lg">
                        <div className={cx("flex size-12 shrink-0 items-center justify-center rounded-xl font-mono text-lg font-semibold", r ? "bg-rendah-soft text-teal-900" : "bg-menengah-soft text-indigo-900")}>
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
