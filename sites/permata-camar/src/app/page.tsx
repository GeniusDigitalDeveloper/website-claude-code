"use client";

import { ArrowRight, BookOpen, ClipboardList, ListChecks, PenLine, Sparkles, Users } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useApp } from "@/components/app-provider";
import { Button, Card, PageHeader, SPRING } from "@/components/ui";
import { isiDataContoh } from "@/lib/data/contoh";
import { SEKSYEN, type Seksyen } from "@/lib/seksyen";
import { getStore } from "@/lib/store";
import type { Pelajar } from "@/lib/types";

/** Bekas animasi berperingkat (stagger) gaya iOS. */
const bekas = { hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: 0.04 } } };
const item = { hidden: { opacity: 0, y: 16, scale: 0.98 }, show: { opacity: 1, y: 0, scale: 1, transition: SPRING } };

function Statistik({ label, nilai, sk }: { label: string; nilai: string | number; sk: Seksyen }) {
  const Ikon = sk.ikon;
  return (
    <motion.div variants={item}>
      <Card className="flex items-center gap-4 p-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl" style={{ background: sk.lembut, color: sk.warna }}>
          <Ikon className="size-5" aria-hidden />
        </span>
        <div>
          <div className="font-[family-name:var(--font-jakarta)] text-2xl font-extrabold leading-none">{nilai}</div>
          <div className="mt-1 text-xs font-medium text-muted">{label}</div>
        </div>
      </Card>
    </motion.div>
  );
}

function KadBahagian({ href, sk, tajuk, ket, butiran }: { href: string; sk: Seksyen; tajuk: string; ket: string; butiran: React.ReactNode }) {
  const Ikon = sk.ikon;
  return (
    <motion.div variants={item} whileHover={{ y: -3 }} transition={SPRING}>
      <Link href={href} className="group block h-full">
        <Card className="relative h-full overflow-hidden p-6 transition-shadow group-hover:shadow-[var(--shadow-lg)]">
          <div className="absolute inset-x-0 top-0 h-1.5" style={{ background: sk.warna }} aria-hidden />
          <div className="mb-4 flex size-12 items-center justify-center rounded-2xl text-white" style={{ background: sk.warna, boxShadow: `0 10px 22px -12px ${sk.warna}` }}>
            <Ikon className="size-6" aria-hidden />
          </div>
          <h2 className="text-lg font-bold">{tajuk}</h2>
          <p className="mt-1 text-sm text-muted">{ket}</p>
          <div className="mt-4 text-sm">{butiran}</div>
          <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold" style={{ color: sk.warna }}>
            Buka <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
          </div>
        </Card>
      </Link>
    </motion.div>
  );
}

const LANGKAH = [
  { icon: BookOpen, t: "Cipta kelas & murid", d: "Tambah kelas ikut tahun/tingkatan. Isi nama murid satu-satu atau import Excel." },
  { icon: ClipboardList, t: "Isi markah / TP", d: "Isi terus dalam sistem, atau guna Template Kelas Excel (semua subjek sekaligus)." },
  { icon: Sparkles, t: "Gred & TP dikira automatik", d: "Ikut jadual sekolah. Cetak slip PDF atau eksport keputusan ke Excel." },
];

export default function Utama() {
  const { pengguna, terbuka, tetapan, mod, isAdmin, kelas, kelasSesi, subjek, sesi, muatSemula, toast } = useApp();
  const [sibuk, setSibuk] = useState(false);
  const [bilMurid, setBilMurid] = useState<number | null>(null);

  useEffect(() => {
    const ids = new Set(kelasSesi.map((k) => k.id));
    getStore()
      .list<Pelajar>("pelajar")
      .then((p) => setBilMurid(p.filter((x) => ids.has(x.kelasId)).length))
      .catch(() => setBilMurid(null));
  }, [kelasSesi]);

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

  const rendah = kelasSesi.filter((k) => k.peringkat === "RENDAH");
  const menengah = kelasSesi.filter((k) => k.peringkat === "MENENGAH");
  const nama = terbuka ? "" : pengguna?.nama.split(" ")[0] ?? "";

  return (
    <div>
      <PageHeader title={nama ? `Assalamualaikum, ${nama}` : "Assalamualaikum"} sub={<>{tetapan.namaSekolah} · Sesi akademik {sesi}</>} />

      <motion.div variants={bekas} initial="hidden" animate="show" className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Statistik label="Kelas Sekolah Rendah" nilai={rendah.length} sk={SEKSYEN.rendah} />
        <Statistik label="Kelas Sekolah Menengah" nilai={menengah.length} sk={SEKSYEN.menengah} />
        <Statistik label={`Murid (sesi ${sesi})`} nilai={bilMurid ?? "–"} sk={{ ...SEKSYEN.pengguna, ikon: Users }} />
        <Statistik label="Subjek aktif" nilai={subjek.filter((s) => s.aktif).length} sk={SEKSYEN.utama} />
      </motion.div>

      <motion.div variants={bekas} initial="hidden" animate="show" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <KadBahagian
          href="/rendah/"
          sk={SEKSYEN.rendah}
          tajuk="Sekolah Rendah"
          ket="Tahun 1 hingga Tahun 6"
          butiran={<ul className="space-y-1 text-muted"><li><b className="text-fg">Peperiksaan:</b> peratus → gred A–F (Tahun 1–6)</li><li><b className="text-fg">PBD:</b> markah PBD → TP (asing)</li></ul>}
        />
        <KadBahagian
          href="/menengah/"
          sk={SEKSYEN.menengah}
          tajuk="Sekolah Menengah"
          ket="Tingkatan 1 hingga Tingkatan 5"
          butiran={<ul className="space-y-1 text-muted"><li><b className="text-fg">Peperiksaan:</b> gred UASA / A+–G</li><li><b className="text-fg">PBD:</b> TP dipilih guru</li></ul>}
        />
        <KadBahagian
          href="/excel/"
          sk={SEKSYEN.excel}
          tajuk="Excel (muat naik)"
          ket="Satu template untuk seluruh kelas, semua subjek"
          butiran={<span className="text-muted">Terima <b className="text-fg">.xlsx, .xls, .csv, .ods</b>. Gred &amp; TP dikira semasa muat naik.</span>}
        />
      </motion.div>

      {mod === "demo" && isAdmin && kelas.length === 0 && (
        <Card className="mt-4 flex flex-col items-start gap-3 p-5 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="font-semibold">Nak cuba dengan data contoh?</p>
            <p className="text-sm text-muted">Data contoh hanya untuk mod demo dan bukan data sebenar.</p>
          </div>
          <Button onClick={contoh} loading={sibuk} variant="secondary">
            <Sparkles className="size-4" aria-hidden /> Isi data contoh
          </Button>
        </Card>
      )}

      <div className="mt-8 grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-muted">Dua bahagian penilaian</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
              <PenLine className="mb-2 size-5 text-blue-700" aria-hidden />
              <p className="font-semibold text-blue-950">Peperiksaan → Gred</p>
              <p className="mt-1 text-xs text-blue-900">UB, PPT, UASA, PAT, Percubaan SPM. Markah, peratus dan gred.</p>
            </div>
            <div className="rounded-xl border border-teal-100 bg-teal-50 p-4">
              <ListChecks className="mb-2 size-5 text-teal-700" aria-hidden />
              <p className="font-semibold text-teal-950">PBD → Tahap Penguasaan</p>
              <p className="mt-1 text-xs text-teal-900">TP1–TP6. Dipisahkan sepenuhnya daripada gred peperiksaan.</p>
            </div>
          </div>
        </Card>
        <Card className="p-5">
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-muted">Cara guna</h2>
          <ol className="space-y-3">
            {LANGKAH.map((l, i) => (
              <li key={l.t} className="flex gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-sm font-bold text-white">{i + 1}</span>
                <div><p className="font-semibold">{l.t}</p><p className="text-sm text-muted">{l.d}</p></div>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </div>
  );
}
