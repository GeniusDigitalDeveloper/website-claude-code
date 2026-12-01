"use client";

import { ArrowRight, BookOpen, ClipboardList, FileSpreadsheet, GraduationCap, School, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { useApp } from "@/components/app-provider";
import { Button, Card, PageHeader } from "@/components/ui";
import { isiDataContoh } from "@/lib/data/contoh";
import type { Peringkat } from "@/lib/types";

function KadPeringkat({ peringkat }: { peringkat: Peringkat }) {
  const { kelas, subjek } = useApp();
  const r = peringkat === "RENDAH";
  const k = kelas.filter((x) => x.peringkat === peringkat);
  const s = subjek.filter((x) => x.peringkat === peringkat && x.aktif);
  return (
    <Link href={r ? "/rendah/" : "/menengah/"} className="group block">
      <Card className="relative h-full overflow-hidden p-6 transition-transform duration-200 group-hover:-translate-y-0.5">
        <div className={`absolute -right-10 -top-10 size-40 rounded-full blur-2xl ${r ? "bg-teal-300/40" : "bg-indigo-300/40"}`} aria-hidden />
        <div className={`relative mb-5 inline-flex size-12 items-center justify-center rounded-2xl text-white ${r ? "bg-rendah" : "bg-menengah"}`}>
          {r ? <School className="size-6" aria-hidden /> : <GraduationCap className="size-6" aria-hidden />}
        </div>
        <h2 className="relative text-xl font-bold">{r ? "Sekolah Rendah" : "Sekolah Menengah"}</h2>
        <p className="relative mt-1 text-sm text-muted">{r ? "Tahun 1 – 6 · Gred UASA (T4–6) · TP auto" : "Tingkatan 1 – 5 · Gred UASA (T1–3) · Gred A+–G (T4–5) · TP guru"}</p>
        <div className="relative mt-6 flex gap-6">
          <div>
            <div className="font-mono text-2xl font-semibold">{k.length}</div>
            <div className="text-xs text-muted">Kelas</div>
          </div>
          <div>
            <div className="font-mono text-2xl font-semibold">{s.length}</div>
            <div className="text-xs text-muted">Subjek</div>
          </div>
        </div>
        <div className={`relative mt-6 inline-flex items-center gap-1.5 text-sm font-semibold ${r ? "text-rendah" : "text-menengah"}`}>
          Buka <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
        </div>
      </Card>
    </Link>
  );
}

const LANGKAH = [
  { icon: BookOpen, t: "Cipta kelas & murid", d: "Tambah kelas ikut tahun/tingkatan. Isi nama murid satu-satu atau import Excel." },
  { icon: ClipboardList, t: "Isi markah", d: "Isi terus dalam sistem atau muat turun template Excel, isi, kemudian muat naik semula." },
  { icon: Sparkles, t: "Gred & TP dikira automatik", d: "Ikut jadual rasmi sekolah. Cetak slip PDF atau eksport keputusan ke Excel." },
];

export default function Utama() {
  const { pengguna, tetapan, mod, isAdmin, kelas, muatSemula, toast } = useApp();
  const [sibuk, setSibuk] = useState(false);

  const contoh = async () => {
    setSibuk(true);
    try {
      await isiDataContoh();
      await muatSemula();
      toast("Data contoh ditambah: 2 kelas Rendah & 2 kelas Menengah.");
    } catch (e) {
      toast(String(e), "ralat");
    } finally {
      setSibuk(false);
    }
  };

  return (
    <div>
      <PageHeader
        title={`Assalamualaikum, ${pengguna?.nama.split(" ")[0] ?? ""}`}
        sub={<>{tetapan.namaSekolah} · Sesi akademik {tetapan.sesiSemasa}</>}
      />
      <div className="grid gap-4 md:grid-cols-2">
        {(["RENDAH", "MENENGAH"] as const).map((p, i) => (
          <motion.div key={p} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08, duration: 0.35 }}>
            <KadPeringkat peringkat={p} />
          </motion.div>
        ))}
      </div>

      <Link href="/excel/" className="group mt-4 block">
        <Card className="flex flex-col gap-4 p-5 transition-shadow group-hover:shadow-lg md:flex-row md:items-center">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-800"><FileSpreadsheet className="size-6" aria-hidden /></div>
          <div className="flex-1">
            <p className="font-semibold">Isi markah dengan Excel</p>
            <p className="text-sm text-muted">Muat turun satu template untuk seluruh kelas (semua subjek), isi, kemudian muat naik. Gred &amp; TP dikira automatik.</p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-800">Buka <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden /></span>
        </Card>
      </Link>

      {mod === "demo" && isAdmin && kelas.length === 0 && (
        <Card className="mt-4 flex flex-col items-start gap-3 p-5 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="font-semibold">Nak cuba dengan data contoh?</p>
            <p className="text-sm text-muted">Tambah 4 kelas contoh lengkap dengan murid dan markah untuk lihat cara sistem mengira.</p>
          </div>
          <Button onClick={contoh} loading={sibuk} variant="secondary">
            <Sparkles className="size-4" aria-hidden /> Isi data contoh
          </Button>
        </Card>
      )}

      <h2 className="mb-3 mt-10 text-sm font-semibold uppercase tracking-wider text-muted">Cara guna</h2>
      <div className="grid gap-4 md:grid-cols-3">
        {LANGKAH.map((l, i) => (
          <Card key={l.t} className="p-5">
            <div className="mb-3 flex items-center gap-3">
              <span className="flex size-8 items-center justify-center rounded-lg bg-navy font-mono text-sm font-semibold text-white">{i + 1}</span>
              <l.icon className="size-5 text-muted" aria-hidden />
            </div>
            <p className="font-semibold">{l.t}</p>
            <p className="mt-1 text-sm text-muted">{l.d}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
