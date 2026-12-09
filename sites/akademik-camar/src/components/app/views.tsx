"use client";
import { Award, BookOpenCheck, ChevronRight, FileSpreadsheet, FileText, FileType2, GraduationCap, Plus, Printer, TrendingUp, Upload, Users } from "lucide-react";
import { motion } from "motion/react";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { arahBeza, formatUntuk, kedudukan, kiraPeperiksaan, kiraPerkembangan, kiraTP, rekodAkhirTahun, susunSubjek, namaSubjek } from "@/lib/grading";
import { fmt } from "@/lib/slip";
import { eksportSenarai, selSenarai, type FormatFail, type Senarai } from "@/lib/export";
import type { Pelajar, Peringkat, Tetapan } from "@/lib/types";
import { Item, Page } from "../v6/motion";
import { Donut, HBarList, ProgressRing, StackedBars } from "../v6/charts";
import { Btn, PageHeader, Segmented } from "../v6/Shell";
import { StatCard } from "../v6/StatCard";
import { Scramble } from "../v6/Scramble";
import { ArahBadge, Initials, inputCls, useCetak, useToast } from "./ui";

const WARNA = ["#0f9f8e", "#d0506b", "#d68a2c", "#7c5cd6", "#8e1b3a", "#5b5bd6", "#2f8f4e", "#a33ea1"];

/** Ringkasan setiap pelajar bagi tahun dipilih (dikira sekali, diguna semua skrin). */
export function useRingkasan(tahun: string) {
  const { pelajar, tetapan } = useStore();
  return useMemo(() => {
    const kk = kedudukan(pelajar, tahun, tetapan, "kelas");
    const kt = kedudukan(pelajar, tahun, tetapan, "tahap");
    return pelajar
      .map((p) => {
        const f = formatUntuk(tetapan, p, tahun);
        const kumpulan: Kumpulan = p.peringkat === "rendah" ? "rendah" : f === tetapan.menengahAtas ? "atas" : "menengah";
        const r = rekodAkhirTahun(p, tahun, tetapan);
        const exam = kiraPeperiksaan(r, f);
        const tp = kiraTP(r, f);
        const pk = kiraPerkembangan(p, tetapan);
        const i = pk.titik.findIndex((x) => x.tahun === tahun);
        const beza = i > 0 ? pk.bezaPurata[i] : null;
        return { p, f, kumpulan, r, exam, tp, beza, arah: arahBeza(beza), kKelas: kk.get(p.id), kTahap: kt.get(p.id), tahap: p.keputusan?.[tahun]?.tahap || p.tahap, kelas: p.keputusan?.[tahun]?.kelas || p.kelas, ada: !!r };
      })
      .sort((a, b) => a.p.nama.localeCompare(b.p.nama));
  }, [pelajar, tetapan, tahun]);
}
export type Ringkas = ReturnType<typeof useRingkasan>[number];
/** Kumpulan format: rendah (UASA), menengah T1-3 (UASA), menengah atas T4-5 (SPM). */
export type Kumpulan = "rendah" | "menengah" | "atas";
const formatKumpulan = (t: Tetapan, k: Kumpulan) => (k === "rendah" ? t.rendah : k === "atas" ? t.menengahAtas : t.menengah);

export function semuaTahun(pelajar: Pelajar[], t: Tetapan) {
  const s = new Set<string>([t.tahunSemasa]);
  pelajar.forEach((p) => Object.keys(p.keputusan ?? {}).forEach((y) => s.add(y)));
  return [...s].sort().reverse();
}

const salam = () => {
  const h = new Date().getHours();
  return h < 12 ? "Selamat pagi" : h < 15 ? "Selamat tengah hari" : h < 19 ? "Selamat petang" : "Selamat malam";
};

/* ═══════════════ UTAMA (Dashboard) ═══════════════ */
export function Utama({ tahun, onBuka, onPergi }: { tahun: string; onBuka: (p: Pelajar) => void; onPergi: (v: string) => void }) {
  const { peranan, kemasKini, tetapan } = useStore();
  const data = useRingkasan(tahun);
  const ada = data.filter((d) => d.exam.purata !== null);
  const purata = ada.length ? ada.reduce((s, d) => s + d.exam.purata!, 0) / ada.length : 0;
  const lulus = ada.filter((d) => d.exam.status.lulus).length;
  const pctLulus = ada.length ? Math.round((lulus / ada.length) * 100) : 0;
  const adaTP = data.filter((d) => d.tp.purata !== null);
  const tpPurata = adaTP.length ? adaTP.reduce((s, d) => s + d.tp.purata!, 0) / adaTP.length : 0;
  const naik = data.filter((d) => d.arah === "naik").length;
  const turun = data.filter((d) => d.arah === "turun").length;
  const terbaik = [...ada].sort((a, b) => (a.exam.gp ?? 9) - (b.exam.gp ?? 9) || (b.exam.purata ?? 0) - (a.exam.purata ?? 0)).slice(0, 5);
  const rendah = data.filter((d) => d.p.peringkat === "rendah").length;

  return (
    <Page>
      <PageHeader
        title={`${salam()},`}
        accent={peranan === "admin" ? "Admin" : "Cikgu"}
        sub={`${tetapan.namaSistem} · Tahun ${tahun}${kemasKini ? ` · Dikemas kini ${new Date(kemasKini).toLocaleString("ms-MY", { dateStyle: "medium", timeStyle: "short" })}` : ""}`}
        actions={
          <>
            <Btn icon={Users} onClick={() => onPergi("pelajar")}>Senarai pelajar</Btn>
            <Btn icon={Upload} tone="dark" onClick={() => onPergi("import")}>Masukkan data</Btn>
          </>
        }
      />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-[minmax(0,1fr)_22rem] 2xl:grid-cols-[minmax(0,1fr)_26rem]">
        {/* Kad hero merah delima */}
        <Item className="v6-crimson relative overflow-hidden rounded-[var(--v6-radius-card)] p-5 sm:p-7">
          <div className="grid items-center gap-6 md:grid-cols-[minmax(0,1fr)_auto]">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold">
                <GraduationCap size={13} aria-hidden /> {data.length} pelajar · {rendah} rendah · {data.length - rendah} menengah
              </span>
              <h2 className="mt-3 text-[1.7rem] leading-tight font-semibold tracking-tight sm:text-4xl">
                Keputusan <em className="font-serif font-normal">akhir</em> tahun {tahun}
              </h2>
              <p className="mt-2 max-w-lg text-sm text-white/80">
                {pctLulus}% pelajar lulus atau mencapai tahap minimum. {naik} pelajar meningkat dan {turun} menurun berbanding tahun lepas.
              </p>
              <div className="mt-5 grid max-w-md grid-cols-3 gap-3 border-t border-white/15 pt-4">
                <Mini k="Purata" v={`${fmt(purata, 1)}%`} />
                <Mini k="Lulus / capai minimum" v={String(lulus)} />
                <Mini k="Purata TP" v={fmt(tpPurata, 1)} />
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                <button onClick={() => onPergi("pelajar")} className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full bg-white px-4 text-sm font-semibold text-crimson">
                  Lihat keputusan <ChevronRight size={15} aria-hidden />
                </button>
                <button onClick={() => onPergi("analisis")} className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border border-white/40 px-4 text-sm font-semibold">
                  <TrendingUp size={15} aria-hidden /> Analisis
                </button>
              </div>
            </div>
            <div className="mx-auto">
              <ProgressRing
                value={pctLulus}
                size={168}
                label={<Scramble value={`${pctLulus}%`} />}
                sub="lulus / capai minimum"
                orbit={terbaik.map((d, i) => (
                  <span key={d.p.id} className="block rounded-xl ring-2 ring-white/80"><Initials nama={d.p.nama} i={i} size={34} /></span>
                ))}
              />
            </div>
          </div>
        </Item>

        {/* Pelajar terbaik (ganti kad kalendar dalam video) */}
        <Item className="v6-card p-5">
          <div className="flex items-baseline gap-3">
            <span className="text-5xl font-semibold text-crimson tabular-nums"><Scramble value={String(terbaik.length).padStart(2, "0")} /></span>
            <div>
              <p className="font-semibold">Pelajar terbaik</p>
              <p className="text-xs text-ink-soft">{[...new Set([tetapan.rendah.namaPurataGred, tetapan.menengah.namaPurataGred, tetapan.menengahAtas.namaPurataGred])].join("/")} terendah · {tahun}</p>
            </div>
          </div>
          <ul className="mt-4 space-y-2">
            {terbaik.map((d, i) => (
              <li key={d.p.id}>
                <button onClick={() => onBuka(d.p)} className="flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-2xl bg-white/60 px-3 py-2 text-left hover:bg-white/85">
                  <span className="w-5 text-xs font-bold text-ink-soft">{i + 1}</span>
                  <span className="h-7 w-1 rounded-full" style={{ background: WARNA[i] }} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{d.p.nama}</span>
                    <span className="block truncate text-[11px] text-ink-soft">{d.tahap} · {d.kelas}</span>
                  </span>
                  <span className="text-right text-xs">
                    <b className="block tabular-nums">{fmt(d.exam.gp)}</b>
                    <span className="text-ink-soft">{d.f.namaPurataGred}</span>
                  </span>
                </button>
              </li>
            ))}
            {!terbaik.length && <li className="py-6 text-center text-sm text-ink-soft">Belum ada keputusan untuk {tahun}.</li>}
          </ul>
        </Item>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard icon={Users} title="Jumlah pelajar" value={data.length} sub={`${ada.length} ada keputusan ${tahun}`} change={null} spark={[2, 3, 3, 5, 6, 8].map((x) => x * Math.max(1, data.length))} onClick={() => onPergi("pelajar")} />
        <StatCard icon={Award} title="Lulus / capai tahap minimum" value={lulus} sub={`${pctLulus}% daripada ${ada.length}`} change={{ text: `${pctLulus}%`, good: pctLulus >= 50 }} spark={[40, 55, 48, 62, 58, pctLulus]} />
        <StatCard icon={TrendingUp} title="Purata peperiksaan" value={`${fmt(purata, 1)}%`} sub="Bahagian A" highlight change={{ text: naik >= turun ? `▲ ${naik}` : `▼ ${turun}`, good: naik >= turun }} spark={ada.slice(0, 8).map((d) => d.exam.purata ?? 0)} />
        <StatCard icon={BookOpenCheck} title="Purata TP" value={fmt(tpPurata, 1)} sub="Bahagian B (1-6)" change={{ text: `TP${Math.round(tpPurata) || "-"}`, good: tpPurata >= 3 }} spark={adaTP.slice(0, 8).map((d) => d.tp.purata ?? 0)} />
      </div>
      {peranan === "admin" && !data.length && (
        <p className="mt-4 text-center text-sm text-ink-soft">Tiada data lagi. Mula dengan “Masukkan data”.</p>
      )}
    </Page>
  );
}
const Mini = ({ k, v }: { k: string; v: string }) => (
  <div>
    <p className="text-xl font-semibold tabular-nums"><Scramble value={v} /></p>
    <p className="text-[11px] text-white/70">{k}</p>
  </div>
);

/* ═══════════════ SENARAI PELAJAR ═══════════════ */
export function SenaraiPelajar({ tahun, cari, onBuka, onTambah, tetapPeringkat }: { tahun: string; cari: string; onBuka: (p: Pelajar) => void; onTambah: () => void; tetapPeringkat?: Peringkat }) {
  const { tetapan } = useStore();
  const toast = useToast();
  const { cetak, portal } = useCetak();
  const data = useRingkasan(tahun);
  const [peringkat, setPeringkat] = useState<"semua" | Peringkat>(tetapPeringkat ?? "semua");
  const [tahap, setTahap] = useState("");
  const [kelas, setKelas] = useState("");
  const [susun, setSusun] = useState<"nama" | "kedudukan">("nama");
  const [sibuk, setSibuk] = useState<FormatFail | null>(null);

  const pr = tetapPeringkat ?? peringkat;
  const tapis = data.filter(
    (d) =>
      (pr === "semua" || d.p.peringkat === pr) &&
      (!tahap || d.tahap === tahap) &&
      (!kelas || d.kelas === kelas) &&
      (!cari || d.p.nama.toLowerCase().includes(cari.toLowerCase()) || d.kelas.toLowerCase().includes(cari.toLowerCase())),
  );
  if (susun === "kedudukan") tapis.sort((a, b) => (a.exam.gp ?? 99) - (b.exam.gp ?? 99) || (b.exam.purata ?? 0) - (a.exam.purata ?? 0));
  const tahapAda = [...new Set(data.filter((d) => pr === "semua" || d.p.peringkat === pr).map((d) => d.tahap))].sort();
  const kelasAda = [...new Set(data.filter((d) => (pr === "semua" || d.p.peringkat === pr) && (!tahap || d.tahap === tahap)).map((d) => d.kelas).filter(Boolean))].sort();

  const binaSenarai = (): Senarai => {
    const f = tapis[0]?.f ?? (pr === "menengah" ? tetapan.menengah : tetapan.rendah);
    const kods = susunSubjek(f, tapis.flatMap((d) => Object.keys(d.r?.markah ?? {})));
    const sama = tapis.every((d) => d.f.namaPurataGred === f.namaPurataGred);
    const gp = sama ? f.namaPurataGred : "Purata Gred";
    return {
      tajuk: `Keputusan Akhir ${tahun}${tahap ? ` - ${tahap}` : ""}${kelas ? ` ${kelas}` : ""}${pr !== "semua" ? ` (Sekolah ${pr === "rendah" ? "Rendah" : "Menengah"})` : ""}`,
      pengepala: ["Bil", "Nama", "Tahap", "Kelas", ...kods.map((k) => k), "Jumlah", "Purata %", gp, "Kdk Kelas", "Purata TP", "TP Kes.", "Keputusan", "Arah"],
      baris: tapis.map((d, i) => {
        const g = (k: string) => {
          const b = d.exam.baris.find((x) => x.kod === k);
          return b ? (typeof b.markah === "number" ? `${fmt(b.markah, 0)} ${b.gred}` : String(b.markah)) : "-";
        };
        return [
          String(i + 1), d.p.nama, d.tahap, d.kelas || "-", ...kods.map(g), fmt(d.exam.jumlah, 1), fmt(d.exam.purata, 1), fmt(d.exam.gp),
          d.kKelas ? `${d.kKelas.kedudukan}/${d.kKelas.daripada}` : "-", fmt(d.tp.purata, 1), d.tp.tpKeseluruhan ? `TP${d.tp.tpKeseluruhan}` : "-",
          d.exam.bilSubjek ? d.exam.status.label : "-",
          d.arah === "naik" ? "Naik" : d.arah === "turun" ? "Menurun" : d.arah === "kekal" ? "Kekal" : "-",
        ];
      }),
    };
  };
  const eksport = async (j: FormatFail) => {
    setSibuk(j);
    try {
      await eksportSenarai(binaSenarai(), j);
      toast(`Senarai ${j.toUpperCase()} dijana.`);
    } catch (e) {
      toast(`Gagal: ${(e as Error).message}`, "ralat");
    } finally {
      setSibuk(null);
    }
  };
  const cetakSenarai = () => {
    const s = binaSenarai();
    cetak(
      <div>
        <h2 style={{ fontSize: "14pt" }}>Akademik Permata Camar — {s.tajuk}</h2>
        <table style={{ fontSize: "8pt" }}>
          <thead><tr>{s.pengepala.map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>
            {s.baris.map((r, i) => (
              <tr key={i}>
                {r.map((c, j) => {
                  const x = j === 1 ? null : selSenarai(c);
                  return <td key={j} style={x?.w ? { color: `#${x.w.teks}`, fontWeight: 700, background: x.latar ? `#${x.w.latar}` : undefined } : j === 1 ? { fontWeight: 600 } : undefined}>{c}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>,
    );
  };

  const judul = tetapPeringkat === "rendah" ? "Sekolah" : tetapPeringkat === "menengah" ? "Sekolah" : "Senarai";
  const aksen = tetapPeringkat === "rendah" ? "rendah" : tetapPeringkat === "menengah" ? "menengah" : "pelajar";

  return (
    <Page>
      <PageHeader
        title={judul}
        accent={aksen}
        sub={`${tapis.length} pelajar · klik nama untuk lihat keputusan akhir, TP & perkembangan`}
        actions={
          <>
            <Btn icon={Printer} onClick={cetakSenarai}>Cetak</Btn>
            <Btn icon={FileText} onClick={() => eksport("pdf")} disabled={!!sibuk}>PDF</Btn>
            <Btn icon={FileSpreadsheet} onClick={() => eksport("excel")} disabled={!!sibuk}>Excel</Btn>
            <Btn icon={FileType2} onClick={() => eksport("word")} disabled={!!sibuk}>Word</Btn>
            <Btn icon={Plus} tone="dark" onClick={onTambah}>Pelajar</Btn>
          </>
        }
      />
      <Item className="mb-4 flex flex-wrap items-center gap-2">
        {!tetapPeringkat && (
          <Segmented label="Peringkat" value={peringkat} onChange={(v) => { setPeringkat(v); setTahap(""); setKelas(""); }} options={[{ id: "semua", label: "Semua" }, { id: "rendah", label: "Rendah" }, { id: "menengah", label: "Menengah" }]} />
        )}
        <select className={`${inputCls} w-auto min-w-36`} value={tahap} onChange={(e) => { setTahap(e.target.value); setKelas(""); }} aria-label="Tapis tahap">
          <option value="">Semua tahap</option>
          {tahapAda.map((t) => <option key={t}>{t}</option>)}
        </select>
        <select className={`${inputCls} w-auto min-w-32`} value={kelas} onChange={(e) => setKelas(e.target.value)} aria-label="Tapis kelas">
          <option value="">Semua kelas</option>
          {kelasAda.map((t) => <option key={t}>{t}</option>)}
        </select>
        <Segmented label="Susun" value={susun} onChange={setSusun} options={[{ id: "nama", label: "Nama" }, { id: "kedudukan", label: "Kedudukan" }]} />
      </Item>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {tapis.map((d, i) => (
          <Item key={d.p.id} lift>
            <button onClick={() => onBuka(d.p)} className="v6-card flex h-full w-full cursor-pointer flex-col gap-3 p-4 text-left">
              <div className="flex items-start gap-3">
                <Initials nama={d.p.nama} i={i} size={42} />
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-sm leading-snug font-semibold">{d.p.nama}</p>
                  <p className="truncate text-[11px] text-ink-soft">{d.tahap} · {d.kelas || "-"}</p>
                </div>
                <ArahBadge arah={d.arah} kecil />
              </div>
              <div className="mt-auto grid grid-cols-3 gap-1.5 text-center">
                <Kotak k="Purata" v={d.exam.purata === null ? "-" : `${fmt(d.exam.purata, 1)}%`} />
                <Kotak k={d.f.namaPurataGred} v={fmt(d.exam.gp)} />
                <Kotak k="TP" v={d.tp.tpKeseluruhan ? `TP${d.tp.tpKeseluruhan}` : "-"} />
              </div>
              <p className="text-[11px] text-ink-soft">
                {d.ada ? (
                  <>
                    {d.exam.bilSubjek ? <b className={d.exam.status.lulus ? "text-ok" : "text-bad"}>{d.exam.status.label}</b> : "—"}
                    {d.kKelas && <> · Kedudukan {d.kKelas.kedudukan}/{d.kKelas.daripada}</>}
                  </>
                ) : (
                  <>Tiada keputusan {tahun}</>
                )}
              </p>
            </button>
          </Item>
        ))}
      </div>
      {!tapis.length && <p className="v6-card mt-2 p-8 text-center text-sm text-ink-soft">Tiada pelajar sepadan.</p>}
      {portal}
    </Page>
  );
}
const Kotak = ({ k, v }: { k: string; v: string }) => (
  <div className="rounded-xl bg-white/60 px-1 py-1.5">
    <p className="text-sm font-semibold tabular-nums">{v}</p>
    <p className="text-[10px] text-ink-soft">{k}</p>
  </div>
);

/* ═══════════════ ANALISIS ═══════════════ */
export function Analisis({ tahun }: { tahun: string }) {
  const { tetapan } = useStore();
  const data = useRingkasan(tahun);
  const [pr, setPr] = useState<Kumpulan>("rendah");
  const [tahap, setTahap] = useState("");
  const f = formatKumpulan(tetapan, pr);
  const set = data.filter((d) => d.kumpulan === pr && (!tahap || d.tahap === tahap) && d.ada);
  const tahapAda = [...new Set(data.filter((d) => d.kumpulan === pr).map((d) => d.tahap))].sort();
  const kods = susunSubjek(f, set.flatMap((d) => d.exam.baris.map((b) => b.kod)));
  const perSubjek = kods.map((k) => {
    const b = set.map((d) => d.exam.baris.find((x) => x.kod === k)).filter((x) => x && typeof x.markah === "number");
    const lulus = b.filter((x) => x!.lulus).length;
    const purata = b.length ? b.reduce((s, x) => s + (x!.markah as number), 0) / b.length : 0;
    return { k, nama: namaSubjek(f, k), lulus, gagal: b.length - lulus, purata };
  });
  const taburanGred = f.gred.map((g, i) => ({ label: g.gred, value: set.reduce((s, d) => s + (d.exam.bilGred[g.gred] ?? 0), 0), color: ["#0f9f8e", "#2f8f4e", "#7c5cd6", "#5b5bd6", "#d68a2c", "#e0a040", "#d0506b", "#b0304f", "#8e1b3a", "#4a1020"][i % 10] }));
  const taburanTP = [1, 2, 3, 4, 5, 6].map((n, i) => ({ label: `TP${n}`, value: set.reduce((s, d) => s + (d.tp.taburan[n] ?? 0), 0), color: ["#8e1b3a", "#d0506b", "#d68a2c", "#7c5cd6", "#0f9f8e", "#2f8f4e"][i] }));
  const jumGred = taburanGred.reduce((s, x) => s + x.value, 0);
  const jumTP = taburanTP.reduce((s, x) => s + x.value, 0);

  return (
    <Page>
      <PageHeader title="Analisis" accent={pr === "rendah" ? "rendah" : "menengah"} sub={`${set.length} pelajar · ${tahun} · ${f.namaFormat}${tahap ? ` · ${tahap}` : ""}`} />
      <Item className="mb-4 flex flex-wrap gap-2">
        <Segmented label="Peringkat analisis" value={pr} onChange={(v) => { setPr(v); setTahap(""); }} options={[{ id: "rendah", label: "Rendah" }, { id: "menengah", label: "Ting. 1-3" }, { id: "atas", label: "Ting. 4-5" }]} />
        <select className={`${inputCls} w-auto min-w-36`} value={tahap} onChange={(e) => setTahap(e.target.value)} aria-label="Tapis tahap">
          <option value="">Semua tahap</option>
          {tahapAda.map((t) => <option key={t}>{t}</option>)}
        </select>
      </Item>

      <Item className="v6-card mb-4 p-5">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="font-semibold">Lulus / gagal mengikut subjek</p>
            <p className="text-xs text-ink-soft">Bahagian A — peperiksaan (lulus ≥ {f.lulusMin})</p>
          </div>
        </div>
        {perSubjek.length ? (
          <StackedBars legend={["Gagal", "Lulus"]} data={perSubjek.map((s) => ({ label: s.k, atas: s.gagal, bawah: s.lulus, tip: `${s.nama}: ${s.lulus} lulus, ${s.gagal} gagal` }))} />
        ) : (
          <p className="py-10 text-center text-sm text-ink-soft">Tiada data.</p>
        )}
      </Item>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] 2xl:grid-cols-[minmax(0,1fr)_24rem]">
        <Item className="v6-card p-5">
          <p className="font-semibold">Purata markah setiap subjek</p>
          <p className="mb-4 text-xs text-ink-soft">Peratus purata</p>
          <HBarList max={100} format={(n) => fmt(n, 1)} data={perSubjek.map((s, i) => ({ label: s.nama, value: s.purata, color: WARNA[i % WARNA.length], badge: <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-[9px] font-bold text-white" style={{ background: WARNA[i % WARNA.length] }}>{s.k.slice(0, 3)}</span> }))} />
        </Item>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
          <Item className="v6-card p-5">
            <p className="font-semibold">Taburan gred</p>
            <div className="mt-3 flex flex-col items-center gap-4">
              <Donut data={taburanGred} center={<div><p className="text-2xl font-semibold"><Scramble value={jumGred} /></p><p className="text-[11px] text-ink-soft">gred</p></div>} />
              <ul className="grid w-full grid-cols-3 gap-x-3 gap-y-1 text-xs">
                {taburanGred.map((g) => <li key={g.label} className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full" style={{ background: g.color }} />{g.label} <b className="ml-auto tabular-nums">{g.value}</b></li>)}
              </ul>
            </div>
          </Item>
          <Item className="v6-card p-5">
            <p className="font-semibold">Taburan Tahap Penguasaan</p>
            <div className="mt-3 flex flex-col items-center gap-4">
              <Donut data={taburanTP} center={<div><p className="text-2xl font-semibold"><Scramble value={jumTP} /></p><p className="text-[11px] text-ink-soft">rekod TP</p></div>} />
              <ul className="grid w-full grid-cols-3 gap-x-3 gap-y-1 text-xs">
                {taburanTP.map((g) => <li key={g.label} className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full" style={{ background: g.color }} />{g.label} <b className="ml-auto tabular-nums">{g.value}</b></li>)}
              </ul>
            </div>
          </Item>
        </div>
      </div>
      <motion.p className="mt-4 text-center text-[11px] text-ink-soft">Peperiksaan dan Tahap Penguasaan dianalisis berasingan.</motion.p>
    </Page>
  );
}
