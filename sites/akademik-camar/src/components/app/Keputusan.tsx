"use client";
import { motion } from "motion/react";
import { Award, BookOpenCheck, FileSpreadsheet, FileText, FileType2, GraduationCap, Pencil, Printer, TrendingDown, TrendingUp } from "lucide-react";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { useStore } from "@/lib/store";
import { binaSlip, fmt, tanda, type Slip } from "@/lib/slip";
import { arahBeza, senaraiTahun } from "@/lib/grading";
import { eksportSlip, type FormatFail } from "@/lib/export";
import type { Pelajar } from "@/lib/types";
import { LineChart, ProgressRing } from "../v6/charts";
import { Scramble } from "../v6/Scramble";
import { Btn, Segmented } from "../v6/Shell";
import { ArahBadge, GredPill, Initials, Lencana, Modal, useCetak, useToast } from "./ui";
import { muatKamus, pbdCetak, type HasilSemak, type Kamus } from "@/lib/ejaan";
import { analisisGred, cemerlang, hex, TAJUK_DOKUMEN, warnaArah, warnaGred, warnaPeratus, warnaStatus, warnaTafsiran, warnaTP, warnaUsaha, type Warna } from "@/lib/warna";

const WARNA_GARIS = ["#8e1b3a", "#0f9f8e", "#d68a2c", "#7c5cd6", "#2f6fd6", "#d0506b", "#2f8f4e", "#6b4f2a", "#a33ea1", "#3a8fb7"];

export function ModalKeputusan({ pelajar, onClose, onEdit }: { pelajar: Pelajar | null; onClose: () => void; onEdit: (p: Pelajar) => void }) {
  const { tetapan, pelajar: semua } = useStore();
  const toast = useToast();
  const { cetak, portal } = useCetak();
  const tahunList = pelajar ? senaraiTahun(pelajar) : [];
  const [tahun, setTahun] = useState<string | undefined>(undefined);
  const [sibuk, setSibuk] = useState<FormatFail | null>(null);
  const slip = useMemo(() => (pelajar ? binaSlip(pelajar, tahun, tetapan, semua) : null), [pelajar, tahun, tetapan, semua]);
  const kamus = useKamus(!!pelajar);

  const eksport = async (j: FormatFail) => {
    if (!slip) return;
    setSibuk(j);
    try {
      await eksportSlip(slip, j);
      toast(`Fail ${j.toUpperCase()} dijana.`);
    } catch (e) {
      toast(`Gagal jana fail: ${(e as Error).message}`, "ralat");
    } finally {
      setSibuk(null);
    }
  };

  return (
    <>
      <Modal
        open={!!pelajar}
        onClose={() => {
          setTahun(undefined);
          onClose();
        }}
        wide
        title={
          slip && (
            <div className="flex items-center gap-3">
              <Initials nama={slip.pelajar.nama} i={slip.pelajar.nama.length} size={44} />
              <div className="min-w-0">
                <p className="text-[11px] font-semibold tracking-[0.14em] text-crimson uppercase">Keputusan Akhir</p>
                <h2 className="truncate text-lg font-semibold sm:text-xl">{slip.pelajar.nama}</h2>
                <p className="truncate text-xs text-ink-soft">
                  {slip.tahap} · {slip.kelas || "-"}{slip.sekolah ? ` · ${slip.sekolah}` : ""} · {slip.namaFormat}
                </p>
              </div>
            </div>
          )
        }
        actions={
          slip && (
            <>
              {tahunList.length > 1 && (
                <Segmented label="Tahun" value={slip.tahun} options={tahunList.map((t) => ({ id: t, label: t }))} onChange={setTahun} />
              )}
              <div className="ml-auto flex flex-wrap gap-2">
                <Btn icon={Printer} onClick={() => cetak(<CetakSlip slip={slip} kamus={kamus} />)}>Cetak</Btn>
                <Btn icon={FileText} onClick={() => eksport("pdf")} disabled={!!sibuk}>{sibuk === "pdf" ? "…" : "PDF"}</Btn>
                <Btn icon={FileSpreadsheet} onClick={() => eksport("excel")} disabled={!!sibuk}>{sibuk === "excel" ? "…" : "Excel"}</Btn>
                <Btn icon={FileType2} onClick={() => eksport("word")} disabled={!!sibuk}>{sibuk === "word" ? "…" : "Word"}</Btn>
                <Btn icon={Pencil} tone="dark" onClick={() => pelajar && onEdit(pelajar)}>Edit</Btn>
              </div>
            </>
          )
        }
      >
        {slip && <IsiKeputusan slip={slip} kamus={kamus} />}
      </Modal>
      {portal}
    </>
  );
}

/** Kamus ejaan (dimuat sekali bila keputusan dibuka). */
function useKamus(aktif: boolean) {
  const [k, setK] = useState<Kamus | null>(null);
  useEffect(() => {
    if (!aktif || k) return;
    let hidup = true;
    muatKamus().then((x) => hidup && setK(x)).catch(() => {});
    return () => {
      hidup = false;
    };
  }, [aktif, k]);
  return k;
}

/** Teks imbasan dengan perkataan diragui ditanda (tag) merah. */
function TeksBertanda({ s }: { s: HasilSemak }) {
  return (
    <span>
      {s.segmen.map((x, i) => (x.ragu ? <mark key={i} className="rounded bg-bad-bg px-0.5 font-semibold text-bad underline decoration-wavy">{x.t}</mark> : <span key={i}>{x.t}</span>))}
    </span>
  );
}

const gaya = (w: Warna | null, bold = true) => (w ? { color: hex(w), fontWeight: bold ? 700 : undefined } : undefined);

function IsiKeputusan({ slip, kamus }: { slip: Slip; kamus: Kamus | null }) {
  const { exam, tp } = slip;
  const lulusPct = exam.bilSubjek ? Math.round(((exam.bilSubjek - exam.bilGagal) / exam.bilSubjek) * 100) : 0;
  const adaSetara = Object.values(slip.tpSetara).some((x) => x !== null);
  return (
    <div className="space-y-5">
      <p className="text-xs text-ink-soft">
        Tahun <b className="text-ink">{slip.tahun}</b>{slip.bulan ? <> · Bulan <b className="text-ink">{slip.bulan}</b></> : null} · {slip.namaPenilaian}
      </p>

      {/* ═════ BAHAGIAN A: PEPERIKSAAN ═════ */}
      <motion.section initial={{ opacity: 0, y: 12, filter: "blur(8px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 0.5 }} className="space-y-3">
        <TajukSeksyen icon={GraduationCap} huruf="A" tajuk="Peperiksaan" sub="Markah → gred → mata gred" />
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_19rem]">
          <div className="v6-card overflow-hidden p-0">
            <div className="v6-scroll overflow-x-auto">
              <table className="w-full min-w-[30rem] text-sm">
                <thead>
                  <tr className="text-left text-xs text-ink-soft">
                    <th className="px-4 py-3 font-semibold">Subjek</th>
                    <th className="px-2 py-3 text-right font-semibold">Markah</th>
                    <th className="px-2 py-3 text-center font-semibold">Gred</th>
                    <th className="px-2 py-3 text-center font-semibold">Mata</th>
                    <th className="px-4 py-3 font-semibold">Pencapaian</th>
                    {adaSetara && <th className="px-3 py-3 text-center font-semibold" title="Pemetaan cadangan markah → TP untuk analisis dalaman sekolah, bukan TP rasmi">TP setara*</th>}
                  </tr>
                </thead>
                <tbody>
                  {exam.baris.map((b, i) => (
                    <motion.tr key={b.kod} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.04 }} className="border-t border-[rgba(90,40,45,.08)]">
                      <td className="px-4 py-2.5 font-medium">{b.nama}</td>
                      <td className={`px-2 py-2.5 text-right tabular-nums ${cemerlang(b.gred) || b.lulus === false ? "font-extrabold" : "font-semibold"}`} style={cemerlang(b.gred) || b.lulus === false ? { color: hex(warnaGred(b.gred, b.lulus)) } : undefined}>{typeof b.markah === "number" ? fmt(b.markah, 1) : b.markah}</td>
                      <td className="px-2 py-2.5 text-center"><GredPill gred={b.gred} baik={b.lulus} /></td>
                      <td className="px-2 py-2.5 text-center tabular-nums">{b.mata ?? "-"}</td>
                      <td className="px-4 py-2.5 text-xs font-semibold" style={{ color: hex(warnaGred(b.gred, b.lulus)) }}>{b.label}</td>
                      {adaSetara && <td className="px-3 py-2.5 text-center text-xs tabular-nums">{slip.tpSetara[b.kod] ? `TP${slip.tpSetara[b.kod]}` : "-"}</td>}
                    </motion.tr>
                  ))}
                  {!exam.baris.length && (
                    <tr><td colSpan={6} className="px-4 py-8 text-center text-ink-soft">Tiada markah peperiksaan untuk tahun ini.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            {adaSetara && <p className="border-t border-[rgba(90,40,45,.08)] px-4 py-2 text-[10px] text-ink-soft">* TP setara = pemetaan cadangan markah → TP (analisis dalaman sekolah, bukan TP rasmi). TP rasmi di Bahagian B.</p>}
          </div>
          <div className="v6-crimson flex flex-col gap-4 rounded-[var(--v6-radius-card)] p-5">
            <div className="flex items-center gap-4">
              <ProgressRing value={exam.purata ?? 0} size={112} stroke={8} label={<Scramble value={exam.purata === null ? "-" : `${fmt(exam.purata, 1)}%`} />} sub="purata" />
              <div className="min-w-0">
                <p className="text-xs text-white/75">{slip.namaGP}</p>
                <p className="text-3xl font-semibold tabular-nums"><Scramble value={fmt(exam.gp)} /></p>
                <p className="mt-0.5"><Lencana w={warnaTafsiran(exam.tafsiranGP)}>{exam.tafsiranGP}</Lencana></p>
              </div>
            </div>
            <dl className="grid grid-cols-2 gap-2 text-xs">
              <Info k="Jumlah markah" v={fmt(exam.jumlah, 1)} />
              <Info k={`Subjek ≥ ${slip.lulusMin}`} v={`${exam.bilSubjek - exam.bilGagal}/${exam.bilSubjek} (${lulusPct}%)`} />
              <Info k="Kedudukan kelas" v={slip.kedudukanKelas ? `${slip.kedudukanKelas.kedudukan} / ${slip.kedudukanKelas.daripada}` : "-"} />
              <Info k="Kedudukan tahap" v={slip.kedudukanTahap ? `${slip.kedudukanTahap.kedudukan} / ${slip.kedudukanTahap.daripada}` : "-"} />
            </dl>
            <div className="flex flex-wrap gap-1.5">
              {analisisGred(exam.bilGred, slip.jadualGred, slip.lulusMin).map((a) => (
                <span key={a.gred} className="rounded-full px-2.5 py-1 text-xs font-extrabold" style={{ color: hex(a.warna), background: hex(a.warna, "latar") }}>{a.teks}</span>
              ))}
              {exam.bilTH > 0 && <span className="rounded-full bg-white px-2.5 py-1 text-xs font-extrabold text-ink-soft">{exam.bilTH}[TH]</span>}
            </div>
            <div className="rounded-xl px-3 py-2 text-center" style={{ background: hex(exam.bilSubjek ? warnaStatus(exam.status.lulus) : null, "latar") ?? "#fff", color: hex(exam.bilSubjek ? warnaStatus(exam.status.lulus) : null) ?? "#8e1b3a" }}>
              <p className="text-[10px] font-semibold tracking-wider text-ink-soft uppercase">Keputusan</p>
              <p className="text-base font-extrabold">{exam.bilSubjek ? exam.status.label : "TIADA DATA"}</p>
              {exam.status.gagalWajib.length > 0 && <p className="text-[11px] text-bad">Belum capai: {exam.status.gagalWajib.join(", ")}</p>}
            </div>
          </div>
        </div>
      </motion.section>

      {/* ═════ BAHAGIAN B: TAHAP PENGUASAAN ═════ */}
      <motion.section initial={{ opacity: 0, y: 12, filter: "blur(8px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 0.5, delay: 0.12 }} className="space-y-3">
        <TajukSeksyen icon={BookOpenCheck} huruf="B" tajuk="Tahap Penguasaan (TP)" sub="Pentaksiran bilik darjah — dikira berasingan daripada peperiksaan" />
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_19rem]">
          <div className="v6-card overflow-hidden p-0">
            <div className="v6-scroll overflow-x-auto">
              <table className="w-full min-w-[40rem] text-sm">
                <thead>
                  <tr className="text-left text-xs text-ink-soft">
                    <th className="px-4 py-3 font-semibold">Subjek</th>
                    <th className="px-2 py-3 text-center font-semibold">TP</th>
                    <th className="px-4 py-3 font-semibold">Penyataan tahap penguasaan</th>
                    <th className="px-3 py-3 font-semibold">Usaha murid</th>
                  </tr>
                </thead>
                <tbody>
                  {tp.baris.map((b, i) => {
                    const p = pbdCetak(kamus, slip.pbd.penyataan[b.kod], slip.pbd.ulasan[b.kod], slip.tpPenerangan[String(b.tp)] ?? "");
                    const wTP = warnaTP(b.tp, slip.tpMinimum);
                    return (
                    <motion.tr key={b.kod} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.04 }} className="border-t border-[rgba(90,40,45,.08)]">
                      <td className="px-4 py-2.5 font-medium">{b.nama}</td>
                      <td className="px-2 py-2.5 text-center">
                        <span className="inline-flex items-center gap-1">
                          {[1, 2, 3, 4, 5, 6].map((n) => (
                            <i key={n} className={`h-2 w-2 rounded-full ${n <= b.tp ? (b.capai ? "bg-crimson" : "bg-amber-500") : "bg-[rgba(90,40,45,.15)]"}`} />
                          ))}
                          <b className="ml-1 tabular-nums" style={{ color: hex(wTP) }}>TP{b.tp}</b>
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-xs">
                        <span className="font-bold" style={{ color: hex(wTP) }}>{b.label}</span>
                        <span className="mt-0.5 block text-ink-soft">{p.penyataan}</span>
                        {p.rasmi && p.semakP && !p.semakP.sah && (
                          <span className="mt-1 block text-[11px] text-ink-soft">
                            <b className="text-bad">Teks imbasan diragui</b> (penyataan rasmi digunakan): <TeksBertanda s={p.semakP} />
                          </span>
                        )}
                        {p.ulasan && <span className="mt-1 block text-ink-soft italic">“{p.ulasan}”</span>}
                        {p.semakU && !p.semakU.sah && (
                          <span className="mt-1 block text-[11px] text-ink-soft">
                            <b className="text-bad">Ulasan imbasan perlu semakan</b> (tidak dicetak): <TeksBertanda s={p.semakU} />
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap"><Lencana w={warnaUsaha(slip.pbd.usaha[b.kod])}>{slip.pbd.usaha[b.kod] || "-"}</Lencana></td>
                    </motion.tr>
                    );
                  })}
                  {!tp.baris.length && (
                    <tr><td colSpan={4} className="px-4 py-8 text-center text-ink-soft">Tiada rekod Tahap Penguasaan untuk tahun ini.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
          <div className="v6-card flex flex-col gap-3 p-5">
            <div className="flex items-baseline justify-between">
              <p className="text-xs text-ink-soft">TP Keseluruhan</p>
              <p className="text-4xl font-bold tabular-nums" style={{ color: hex(warnaTP(tp.tpKeseluruhan, slip.tpMinimum)) }}>{tp.tpKeseluruhan ? <>TP<Scramble value={tp.tpKeseluruhan} /></> : "-"}</p>
            </div>
            <p className="text-xs font-bold" style={{ color: hex(warnaTP(tp.tpKeseluruhan, slip.tpMinimum)) }}>{tp.labelKeseluruhan}</p>
            <dl className="grid grid-cols-2 gap-2 text-xs">
              <InfoTerang k="Purata TP" v={fmt(tp.purata)} tebal />
              <InfoTerang k={`Capai TP${slip.tpMinimum}+`} v={`${tp.bilCapai}/${tp.baris.length}`} />
            </dl>
            <div>
              <p className="mb-1.5 text-[11px] font-semibold text-ink-soft">Taburan TP</p>
              <div className="flex h-24 items-end gap-1.5">
                {[1, 2, 3, 4, 5, 6].map((n, i) => {
                  const max = Math.max(1, ...Object.values(tp.taburan));
                  return (
                    <div key={n} className="flex flex-1 flex-col items-center gap-1">
                      <span className="text-[10px] font-semibold tabular-nums">{tp.taburan[n] || ""}</span>
                      <motion.div
                        className={`w-full origin-bottom rounded-md ${n >= slip.tpMinimum ? "v6-hatch" : "bg-night"}`}
                        style={{ height: `${Math.max(4, (tp.taburan[n] / max) * 64)}px` }}
                        initial={{ scaleY: 0 }}
                        animate={{ scaleY: 1 }}
                        transition={{ delay: 0.3 + i * 0.06, duration: 0.6 }}
                      />
                      <span className="text-[10px] text-ink-soft">TP{n}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      {slip.ulasanGuruKelas && (
        <div className="v6-card px-5 py-4 text-sm">
          <span className="text-xs font-semibold text-ink-soft">Ulasan guru kelas: </span>
          {slip.ulasanGuruKelas}
        </div>
      )}

      {/* ═════ BAHAGIAN C: PERKEMBANGAN TAHUN KE TAHUN ═════ */}
      <Perkembangan slip={slip} />
    </div>
  );
}

function Perkembangan({ slip }: { slip: Slip }) {
  const pk = slip.perkembangan;
  const [pilih, setPilih] = useState<string[]>([]);
  const labels = pk.titik.map((t) => t.tahun);
  const series = [
    { name: "Purata keseluruhan", color: "#1d1214", width: 4, data: pk.titik.map((t) => t.purata) },
    ...pilih.map((k) => ({
      name: slip.namaSubjek[k] ?? k,
      color: WARNA_GARIS[(pk.subjek.indexOf(k) + 1) % WARNA_GARIS.length],
      width: 2.5,
      dashed: false,
      data: pk.titik.map((t) => t.subjek[k] ?? null),
    })),
  ];
  const togol = (k: string) => setPilih((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]));
  const bezaAkhir = pk.bezaPurata.at(-1) ?? null;

  return (
    <motion.section initial={{ opacity: 0, y: 12, filter: "blur(8px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 0.5, delay: 0.22 }} className="space-y-3">
      <TajukSeksyen icon={pk.arahKeseluruhan === "turun" ? TrendingDown : TrendingUp} huruf="C" tajuk="Perkembangan Tahun ke Tahun" sub="Perbezaan keputusan akhir setiap tahun" />
      {pk.titik.length < 2 ? (
        <div className="v6-card p-6 text-center text-sm text-ink-soft">
          Graf perkembangan akan muncul bila ada keputusan sekurang-kurangnya <b>2 tahun</b> untuk pelajar ini
          {pk.titik.length === 1 ? ` (kini ada ${pk.titik[0].tahun} sahaja).` : "."}
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className={`${pk.arahKeseluruhan === "turun" ? "bg-bad-bg" : pk.arahKeseluruhan === "naik" ? "bg-ok-bg" : "v6-card"} rounded-[var(--v6-radius-card)] p-4`}>
              <p className="text-xs text-ink-soft">{labels.at(-2)} → {labels.at(-1)}</p>
              <p className={`mt-1 flex items-center gap-2 text-2xl font-semibold ${pk.arahKeseluruhan === "turun" ? "text-bad" : pk.arahKeseluruhan === "naik" ? "text-ok" : ""}`}>
                {pk.arahKeseluruhan === "turun" ? <TrendingDown aria-hidden /> : <TrendingUp aria-hidden />}
                {pk.arahKeseluruhan === "naik" ? "MENINGKAT" : pk.arahKeseluruhan === "turun" ? "MENURUN" : "KEKAL"}
              </p>
              <p className="text-sm font-medium tabular-nums">Purata {tanda(bezaAkhir)} mata peratus</p>
            </div>
            <div className="v6-card p-4">
              <p className="text-xs text-ink-soft">Paling meningkat</p>
              {pk.subjekNaikTerbanyak ? (
                <p className="mt-1 text-lg font-semibold">{slip.namaSubjek[pk.subjekNaikTerbanyak.kod]} <span className="text-ok">{tanda(pk.subjekNaikTerbanyak.beza)}</span></p>
              ) : <p className="mt-1 text-sm text-ink-soft">Tiada subjek naik</p>}
            </div>
            <div className="v6-card p-4">
              <p className="text-xs text-ink-soft">Paling menurun</p>
              {pk.subjekTurunTerbanyak ? (
                <p className="mt-1 text-lg font-semibold">{slip.namaSubjek[pk.subjekTurunTerbanyak.kod]} <span className="text-bad">{tanda(pk.subjekTurunTerbanyak.beza)}</span></p>
              ) : <p className="mt-1 text-sm text-ink-soft">Tiada subjek menurun</p>}
            </div>
          </div>

          <div className="v6-card p-4 sm:p-5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold">Graf peratus markah mengikut tahun</p>
              <p className="text-[11px] text-ink-soft">Ketik subjek untuk tambah garis</p>
            </div>
            <div className="mb-3 flex flex-wrap gap-1.5">
              {pk.subjek.map((k) => {
                const on = pilih.includes(k);
                const c = WARNA_GARIS[(pk.subjek.indexOf(k) + 1) % WARNA_GARIS.length];
                return (
                  <button key={k} onClick={() => togol(k)} aria-pressed={on} className={`min-h-9 cursor-pointer rounded-full border px-3 text-xs font-semibold transition-colors ${on ? "text-white" : "bg-white/60 text-ink"}`} style={{ borderColor: c, background: on ? c : undefined }}>
                    {slip.namaSubjek[k] ?? k}
                  </button>
                );
              })}
            </div>
            <LineChart labels={labels} series={series} />
            <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-ink-soft">
              {series.map((s) => (
                <span key={s.name} className="flex items-center gap-1.5"><i className="inline-block h-1 w-4 rounded" style={{ background: s.color }} />{s.name}</span>
              ))}
            </div>
          </div>

          <div className="v6-card overflow-hidden p-0">
            <div className="v6-scroll overflow-x-auto">
              <table className="w-full min-w-[32rem] text-sm">
                <thead>
                  <tr className="text-left text-xs text-ink-soft">
                    <th className="sticky left-0 bg-[rgba(250,240,238,.95)] px-4 py-3 font-semibold">Subjek</th>
                    {pk.titik.map((t) => (
                      <th key={t.tahun} className="px-3 py-3 text-right font-semibold">{t.tahun}<span className="block text-[10px] font-normal">{t.tahap}</span></th>
                    ))}
                    <th className="px-3 py-3 text-right font-semibold">Beza</th>
                    <th className="px-4 py-3 font-semibold">Arah</th>
                  </tr>
                </thead>
                <tbody>
                  {pk.subjek.map((k) => {
                    const n = pk.titik.map((t) => t.subjek[k] ?? null);
                    const a = n.at(-2);
                    const b = n.at(-1);
                    const d = typeof a === "number" && typeof b === "number" ? b - a : null;
                    return (
                      <tr key={k} className="border-t border-[rgba(90,40,45,.08)]">
                        <td className="sticky left-0 bg-[rgba(250,240,238,.95)] px-4 py-2.5 font-medium">{slip.namaSubjek[k] ?? k}</td>
                        {n.map((v, i) => {
                          const sebelum = i > 0 ? n[i - 1] : null;
                          const ar = typeof v === "number" && typeof sebelum === "number" ? arahBeza(v - sebelum) : "baru";
                          return (
                            <td key={i} className={`px-3 py-2.5 text-right tabular-nums ${ar === "naik" ? "text-ok" : ar === "turun" ? "text-bad" : ""}`}>
                              {v === null ? "-" : fmt(v, 1)}
                              {ar === "naik" ? " ▲" : ar === "turun" ? " ▼" : ""}
                            </td>
                          );
                        })}
                        <td className="px-3 py-2.5 text-right font-bold tabular-nums" style={gaya(warnaArah(arahBeza(d)))}>{tanda(d)}</td>
                        <td className="px-4 py-2.5"><ArahBadge arah={arahBeza(d)} kecil /></td>
                      </tr>
                    );
                  })}
                  <tr className="border-t-2 border-[rgba(90,40,45,.2)] font-semibold">
                    <td className="sticky left-0 bg-[rgba(250,240,238,.95)] px-4 py-3 font-extrabold">Purata keseluruhan</td>
                    {pk.titik.map((t) => <td key={t.tahun} className="px-3 py-3 text-right font-extrabold tabular-nums" style={gaya(warnaPeratus(t.purata, slip.jadualGred, slip.lulusMin))}>{t.purata === null ? "-" : `${fmt(t.purata, 1)}%`}</td>)}
                    <td className="px-3 py-3 text-right font-extrabold tabular-nums" style={gaya(warnaArah(pk.arahKeseluruhan))}>{tanda(bezaAkhir)}</td>
                    <td className="px-4 py-3"><ArahBadge arah={pk.arahKeseluruhan} kecil /></td>
                  </tr>
                  <tr className="border-t border-[rgba(90,40,45,.08)] text-ink-soft">
                    <td className="sticky left-0 bg-[rgba(250,240,238,.95)] px-4 py-2.5">{slip.namaGP}</td>
                    {pk.titik.map((t) => <td key={t.tahun} className="px-3 py-2.5 text-right tabular-nums">{fmt(t.gp)}</td>)}
                    <td colSpan={2} className="px-4 py-2.5 text-[11px]">lebih kecil = lebih baik</td>
                  </tr>
                  <tr className="border-t border-[rgba(90,40,45,.08)] text-ink-soft">
                    <td className="sticky left-0 bg-[rgba(250,240,238,.95)] px-4 py-2.5 font-bold text-black">Purata TP</td>
                    {pk.titik.map((t) => <td key={t.tahun} className="px-3 py-2.5 text-right font-extrabold text-black tabular-nums">{fmt(t.tpPurata)}</td>)}
                    <td colSpan={2} />
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </motion.section>
  );
}

function TajukSeksyen({ icon: Icon, huruf, tajuk, sub }: { icon: typeof Award; huruf: string; tajuk: string; sub: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-night text-white"><Icon size={18} aria-hidden /></span>
      <div>
        <h3 className="text-base font-semibold sm:text-lg">Bahagian {huruf}: {tajuk}</h3>
        <p className="text-xs text-ink-soft">{sub}</p>
      </div>
    </div>
  );
}

const Info = ({ k, v }: { k: string; v: string }) => (
  <div className="rounded-xl bg-white/12 px-2.5 py-2">
    <dt className="text-white/70">{k}</dt>
    <dd className="text-sm font-semibold tabular-nums">{v}</dd>
  </div>
);
const InfoTerang = ({ k, v, tebal }: { k: string; v: string; tebal?: boolean }) => (
  <div className="rounded-xl bg-white/60 px-2.5 py-2">
    <dt className={tebal ? "font-bold text-black" : "text-ink-soft"}>{k}</dt>
    <dd className={tebal ? "text-lg font-extrabold text-black tabular-nums" : "text-sm font-semibold tabular-nums"}>{v}</dd>
  </div>
);

/* ───── Versi cetak (A4, berwarna) ───── */
const sel = (w: Warna | null, latar = false): CSSProperties | undefined =>
  w ? { color: hex(w), fontWeight: 700, ...(latar ? { background: hex(w, "latar") } : {}) } : undefined;

export function CetakSlip({ slip, kamus }: { slip: Slip; kamus?: Kamus | null }) {
  const pk = slip.perkembangan;
  const wStatus = warnaStatus(slip.exam.status.lulus);
  const wPurata = warnaPeratus(slip.exam.purata, slip.jadualGred, slip.lulusMin);
  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 12, background: "#8e1b3a", color: "#fff", padding: "8px 12px", borderRadius: 6 }}>
        <img src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/logo-camar.png`} alt="" style={{ width: 46, height: 46, background: "#fff", borderRadius: 8, padding: 3 }} />
        <div>
          <div style={{ fontSize: "15pt", fontWeight: 800 }}>{TAJUK_DOKUMEN}</div>
          <div style={{ fontSize: "9pt", opacity: 0.9 }}>Slip keputusan pelajar · {slip.namaPenilaian}{slip.bulan ? ` · ${slip.bulan} ${slip.tahun}` : ` · ${slip.tahun}`}</div>
        </div>
      </div>
      <table>
        <tbody>
          <tr><th>Nama</th><td colSpan={3} style={{ fontWeight: 700 }}>{slip.pelajar.nama}</td></tr>
          <tr><th>Tahap / Kelas</th><td>{slip.tahap} / {slip.kelas || "-"}</td><th>Tahun</th><td>{slip.tahun}</td></tr>
          <tr><th>Sekolah</th><td>{slip.sekolah || "-"}</td><th>Jantina</th><td>{slip.jantina || "-"}</td></tr>
          <tr><th>Peringkat</th><td>{slip.namaFormat}</td><th>Penilaian</th><td>{slip.namaPenilaian}{slip.bulan ? ` (${slip.bulan} ${slip.tahun})` : ""}</td></tr>
        </tbody>
      </table>
      <section>
        <h2>BAHAGIAN A: PEPERIKSAAN</h2>
        <table>
          <thead><tr><th>Bil</th><th>Subjek</th><th>Markah</th><th>Gred</th><th>Mata</th><th>Pencapaian</th></tr></thead>
          <tbody>
            {slip.exam.baris.map((b, i) => {
              const w = warnaGred(b.gred, b.lulus);
              return (
                <tr key={b.kod}>
                  <td>{i + 1}</td>
                  <td>{b.nama}</td>
                  <td style={cemerlang(b.gred) || b.lulus === false ? sel(w) : undefined}>{typeof b.markah === "number" ? fmt(b.markah, 1) : b.markah}</td>
                  <td style={{ ...sel(w, true), textAlign: "center" }}>{b.gred}</td>
                  <td style={{ textAlign: "center" }}>{b.mata ?? "-"}</td>
                  <td style={sel(w)}>{b.label}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <table>
          <tbody>
            <tr><th>Jumlah</th><td style={{ fontWeight: 700 }}>{fmt(slip.exam.jumlah, 1)}</td><th>Purata</th><td style={sel(wPurata)}>{slip.exam.purata === null ? "-" : `${fmt(slip.exam.purata)}%`}</td></tr>
            <tr>
              <th>{slip.namaGP}</th><td style={sel(warnaTafsiran(slip.exam.tafsiranGP))}>{fmt(slip.exam.gp)} ({slip.exam.tafsiranGP})</td>
              <th>Keputusan</th><td style={{ ...sel(wStatus, true), fontSize: "11.5pt" }}>{slip.exam.status.label}{slip.exam.status.gagalWajib.length ? ` — belum capai: ${slip.exam.status.gagalWajib.join(", ")}` : ""}</td>
            </tr>
            <tr>
              <th>Analisis</th>
              <td colSpan={3}>
                {analisisGred(slip.exam.bilGred, slip.jadualGred, slip.lulusMin).map((a) => (
                  <span key={a.gred} style={{ ...sel(a.warna, true), padding: "1px 6px", borderRadius: 4, marginRight: 6, display: "inline-block" }}>{a.teks}</span>
                ))}
                {slip.exam.bilTH > 0 && <b>{slip.exam.bilTH}[TH]</b>}
              </td>
            </tr>
            <tr><th>Kedudukan kelas</th><td style={{ fontWeight: 700 }}>{slip.kedudukanKelas ? `${slip.kedudukanKelas.kedudukan}/${slip.kedudukanKelas.daripada}` : "-"}</td><th>Kedudukan tahap</th><td style={{ fontWeight: 700 }}>{slip.kedudukanTahap ? `${slip.kedudukanTahap.kedudukan}/${slip.kedudukanTahap.daripada}` : "-"}</td></tr>
          </tbody>
        </table>
      </section>
      <section>
        <h2>BAHAGIAN B: TAHAP PENGUASAAN (TP)</h2>
        <table>
          <thead><tr><th>Bil</th><th>Subjek</th><th>TP</th><th>Penyataan tahap penguasaan</th><th>Ulasan guru</th><th>Usaha murid</th></tr></thead>
          <tbody>
            {slip.tp.baris.map((b, i) => {
              const p = pbdCetak(kamus ?? null, slip.pbd.penyataan[b.kod], slip.pbd.ulasan[b.kod], slip.tpPenerangan[String(b.tp)] ?? "");
              const w = warnaTP(b.tp, slip.tpMinimum);
              return (
                <tr key={b.kod}>
                  <td>{i + 1}</td>
                  <td>{b.nama}</td>
                  <td style={{ ...sel(w, true), textAlign: "center" }}>TP{b.tp}</td>
                  <td><b style={{ color: hex(w) }}>{b.label}.</b> {p.penyataan}</td>
                  <td>{p.ulasan || "-"}</td>
                  <td style={sel(warnaUsaha(slip.pbd.usaha[b.kod]), true)}>{slip.pbd.usaha[b.kod] || "-"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <table>
          <tbody>
            <tr>
              <th>Purata TP</th><td style={{ fontWeight: 800, color: "#000", fontSize: "11.5pt" }}>{fmt(slip.tp.purata)}</td>
              <th>TP Keseluruhan</th><td style={sel(warnaTP(slip.tp.tpKeseluruhan, slip.tpMinimum), true)}>{slip.tp.tpKeseluruhan ? `TP${slip.tp.tpKeseluruhan} — ${slip.tp.labelKeseluruhan}` : "-"}</td>
            </tr>
            <tr><th>Capai TP{slip.tpMinimum}+</th><td colSpan={3} style={{ fontWeight: 700 }}>{slip.tp.bilCapai}/{slip.tp.baris.length} subjek</td></tr>
            {slip.ulasanGuruKelas && <tr><th>Ulasan guru kelas</th><td colSpan={3}>{slip.ulasanGuruKelas}</td></tr>}
          </tbody>
        </table>
      </section>
      {pk.titik.length >= 2 && (
        <section>
          <h2>PERKEMBANGAN TAHUN KE TAHUN</h2>
          <LineChart labels={pk.titik.map((t) => t.tahun)} series={[{ name: "Purata", color: "#8e1b3a", data: pk.titik.map((t) => t.purata) }]} height={200} />
          <table>
            <thead><tr><th>Subjek</th>{pk.titik.map((t) => <th key={t.tahun}>{t.tahun}</th>)}<th>Beza</th><th>Arah</th></tr></thead>
            <tbody>
              {pk.subjek.map((k) => {
                const n = pk.titik.map((t) => t.subjek[k] ?? null);
                const a = n.at(-2);
                const b = n.at(-1);
                const d = typeof a === "number" && typeof b === "number" ? b - a : null;
                const ar = arahBeza(d);
                const wA = warnaArah(ar);
                return (
                  <tr key={k}>
                    <td>{slip.namaSubjek[k] ?? k}</td>
                    {n.map((v, i) => <td key={i} style={sel(typeof v === "number" ? warnaPeratus(v, slip.jadualGred, slip.lulusMin) : null)}>{v === null ? "-" : fmt(v, 1)}</td>)}
                    <td style={sel(wA)}>{tanda(d)}</td>
                    <td style={sel(wA, true)}>{ar === "naik" ? "Naik" : ar === "turun" ? "Menurun" : ar === "kekal" ? "Kekal" : "-"}</td>
                  </tr>
                );
              })}
              <tr>
                <th>Purata keseluruhan</th>
                {pk.titik.map((t) => <td key={t.tahun} style={sel(warnaPeratus(t.purata, slip.jadualGred, slip.lulusMin), true)}>{t.purata === null ? "-" : `${fmt(t.purata, 1)}%`}</td>)}
                <td style={sel(warnaArah(pk.arahKeseluruhan))}>{tanda(pk.bezaPurata.at(-1) ?? null)}</td>
                <td style={sel(warnaArah(pk.arahKeseluruhan), true)}>{pk.arahKeseluruhan === "naik" ? "Naik" : pk.arahKeseluruhan === "turun" ? "Menurun" : "Kekal"}</td>
              </tr>
              <tr><th>Purata TP</th>{pk.titik.map((t) => <td key={t.tahun} style={{ fontWeight: 800, color: "#000" }}>{fmt(t.tpPurata)}</td>)}<td colSpan={2} /></tr>
            </tbody>
          </table>
        </section>
      )}
      <p style={{ fontSize: "8pt", color: "#666", marginTop: 8 }}>Dicetak {new Date().toLocaleString("ms-MY")}</p>
    </div>
  );
}
