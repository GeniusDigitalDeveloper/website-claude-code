"use client";

import { ArrowLeft, FileDown, FileSpreadsheet, FileText, Trophy } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useApp } from "@/components/app-provider";
import { Button, Card, Empty, KodBadge, PageHeader, PeringkatBadge, Spinner, Tabs, cx, muatTurun, namaFail } from "@/components/ui";
import { teksKiraanGred, teksTaburanTP } from "@/lib/grading/kira";
import { labelTahun, peraturan } from "@/lib/grading/skala";
import { PilihJenis } from "@/components/pilih-jenis";
import { binaKeputusanKelas, type BarisKeputusan } from "@/lib/keputusan";
import { getStore } from "@/lib/store";
import { kategoriJenis, type Markah, type Pelajar, type Subjek } from "@/lib/types";

function KeputusanInner() {
  const sp = useSearchParams();
  const kelasId = sp.get("kelas") ?? "";
  const { kelas, subjek, jenis, skala, tetapan, toast } = useApp();
  const k = kelas.find((x) => x.id === kelasId);
  const [jenisId, setJenisId] = useState(sp.get("jenis") ?? "");
  const [pelajar, setPelajar] = useState<Pelajar[] | null>(null);
  const [markah, setMarkah] = useState<Markah[]>([]);
  const [susun, setSusun] = useState<"nama" | "kedudukan">("nama");
  const [tab, setTab] = useState<"murid" | "analisis">("murid");
  const [sibuk, setSibuk] = useState("");

  useEffect(() => {
    if (!kelasId) return;
    const st = getStore();
    Promise.all([st.list<Pelajar>("pelajar", ["kelasId", kelasId]), st.list<Markah>("markah", ["kelasId", kelasId])])
      .then(([p, m]) => {
        setPelajar(p);
        setMarkah(m);
      })
      .catch((e) => toast(String(e), "ralat"));
  }, [kelasId, toast]);

  const subs = useMemo(() => (k ? (k.subjekIds.map((id) => subjek.find((s) => s.id === id)).filter(Boolean) as Subjek[]) : []), [k, subjek]);
  const j = jenis.find((x) => x.id === jenisId);
  const kat = kategoriJenis(j);
  const pbd = kat === "PBD";
  const kk = useMemo(
    () => (k && pelajar ? binaKeputusanKelas(k, subs, pelajar, markah.filter((m) => m.jenisId === jenisId), kat, skala) : null),
    [k, pelajar, subs, markah, jenisId, skala, kat],
  );

  if (!k) return <Card><Empty icon={<FileText className="size-6" />} title="Kelas tidak dijumpai"><Link href="/" className="font-medium text-sky-800 underline">Kembali</Link></Empty></Card>;
  if (!kk || !pelajar) return <Spinner />;
  const p = peraturan(k.peringkat, k.tahun, kat);
  const adaGred = !pbd && !!p.skalaGred;
  const adaMarkah = p.adaMarkah;
  const baris = pbd || susun === "nama" ? kk.baris : [...kk.baris].sort((a, b) => (a.kedudukan ?? 1e9) - (b.kedudukan ?? 1e9));
  const dinilai = (b: BarisKeputusan) => Object.values(b.subjek).filter((x) => x.tp != null).length;
  const taburanKelas = (() => {
    const t: Record<string, number> = {};
    for (const b of kk.baris) for (const [kod, n] of Object.entries(b.ringkasan.kiraanTP)) t[kod] = (t[kod] ?? 0) + n;
    return teksTaburanTP(t) || "–";
  })();
  const fname = (jenis: string) => namaFail(jenis, k.nama, j?.id ?? "", k.sesi);

  const jalan = async (kod: string, f: () => Promise<void>) => {
    setSibuk(kod);
    try {
      await f();
    } catch (e) {
      toast("Gagal: " + (e as Error).message, "ralat");
    } finally {
      setSibuk("");
    }
  };

  const excel = () => jalan("xlsx", async () => {
    const { eksportKeputusan } = await import("@/lib/excel/eksport");
    muatTurun(await eksportKeputusan(tetapan, k, j!, kk, skala), fname("Keputusan") + ".xlsx");
  });
  const laporan = () => jalan("laporan", async () => {
    const { pdfLaporanKelas } = await import("@/lib/pdf");
    pdfLaporanKelas(tetapan, k, j!, kk).save(fname("Laporan") + ".pdf");
  });
  const slip = (murid: BarisKeputusan[], nama: string) => jalan(nama, async () => {
    const { pdfSlip } = await import("@/lib/pdf");
    pdfSlip(tetapan, k, j!, kk, murid, skala).save(namaFail("Slip", murid.length === 1 ? murid[0].pelajar.nama : k.nama, j?.id ?? "", k.sesi) + ".pdf");
  });

  const purataKelas = (() => {
    const ps = kk.baris.map((b) => b.ringkasan.purata).filter((x): x is number => x != null);
    return ps.length ? (ps.reduce((a, b) => a + b, 0) / ps.length).toFixed(2) : "–";
  })();

  return (
    <div>
      <Link href={`/kelas/?id=${encodeURIComponent(kelasId)}&jenis=${encodeURIComponent(jenisId)}`} className="mb-2 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-muted hover:text-fg">
        <ArrowLeft className="size-4" aria-hidden /> {k.nama}
      </Link>
      <PageHeader
        eyebrow={
          <span className="flex flex-wrap items-center gap-2">
            <PeringkatBadge peringkat={k.peringkat} />
            <span className={cx("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold", pbd ? "bg-teal-100 text-teal-900" : "bg-indigo-100 text-indigo-900")}>
              {pbd ? "PBD → Tahap Penguasaan (TP)" : "Peperiksaan → Gred"}
            </span>
          </span>
        }
        title={pbd ? `Tahap Penguasaan ${k.nama}` : `Keputusan Peperiksaan ${k.nama}`}
        sub={<>{labelTahun(k.peringkat, k.tahun)} · Sesi {k.sesi} · {pelajar.length} murid · {subs.length} subjek</>}
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={excel} loading={sibuk === "xlsx"} disabled={!j}><FileSpreadsheet className="size-4" aria-hidden /> Excel</Button>
            <Button variant="secondary" size="sm" onClick={laporan} loading={sibuk === "laporan"} disabled={!j}><FileDown className="size-4" aria-hidden /> Laporan PDF</Button>
            <Button variant={k.peringkat === "RENDAH" ? "rendah" : "menengah"} size="sm" onClick={() => slip(kk.baris, "semua")} loading={sibuk === "semua"} disabled={!j || kk.baris.length === 0}><FileText className="size-4" aria-hidden /> {pbd ? "Laporan TP semua murid" : "Slip semua murid"}</Button>
          </>
        }
      />

      <div className="mb-4 grid gap-3 md:grid-cols-[minmax(0,20rem)_1fr]">
        <Card className="p-4">
          <PilihJenis id="keputusan-jenis" peringkat={k.peringkat} value={jenisId} onChange={setJenisId} />
        </Card>
        {pbd ? (
          <div className="grid grid-cols-2 gap-3">
            <Card className="p-4"><div className="text-xs text-muted">Murid dinilai</div><div className="font-mono text-xl font-semibold">{kk.baris.filter((b) => dinilai(b) > 0).length}/{kk.baris.length}</div></Card>
            <Card className="p-4"><div className="text-xs text-muted">Taburan TP kelas</div><div className="font-mono text-sm font-semibold">{taburanKelas}</div></Card>
          </div>
        ) : (
        <div className="grid grid-cols-3 gap-3">
          <Card className="p-4"><div className="text-xs text-muted">Purata kelas</div><div className="font-mono text-xl font-semibold">{purataKelas}{purataKelas !== "–" && "%"}</div></Card>
          <Card className="p-4"><div className="text-xs text-muted">Murid ada keputusan</div><div className="font-mono text-xl font-semibold">{kk.baris.filter((b) => b.ringkasan.bilSubjek > 0).length}/{kk.baris.length}</div></Card>
          <Card className="p-4">
            <div className="flex items-center gap-1 text-xs text-muted"><Trophy className="size-3.5" aria-hidden /> Terbaik</div>
            <div className="truncate text-sm font-semibold">{kk.baris.find((b) => b.kedudukan === 1)?.pelajar.nama ?? "–"}</div>
          </Card>
        </div>
        )}
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Tabs value={tab} onChange={setTab} items={[{ id: "murid", label: pbd ? "TP murid" : "Keputusan murid" }, { id: "analisis", label: pbd ? "Analisis TP" : "Analisis gred" }]} />
        {tab === "murid" && !pbd && (
          <Tabs value={susun} onChange={setSusun} items={[{ id: "nama", label: "Ikut nama" }, { id: "kedudukan", label: "Ikut kedudukan" }]} />
        )}
      </div>

      {kk.baris.length === 0 ? (
        <Card><Empty icon={<FileText className="size-6" />} title="Belum ada murid" /></Card>
      ) : tab === "murid" ? (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs text-muted">
                <tr>
                  {!pbd && <th className="px-3 py-2.5 text-left">Ked.</th>}
                  <th className="sticky left-0 z-10 bg-slate-50 px-3 py-2.5 text-left">Nama</th>
                  {subs.map((s) => <th key={s.id} className="px-2 py-2.5 text-center font-mono" title={s.nama}>{s.kod}</th>)}
                  {!pbd && <th className="px-2 py-2.5 text-center">Purata</th>}
                  {adaGred && <th className="px-2 py-2.5 text-center">Gred</th>}
                  {pbd && <th className="px-2 py-2.5 text-center">Taburan TP</th>}
                  <th className="px-2 py-2.5"><span className="sr-only">Slip</span></th>
                </tr>
              </thead>
              <tbody>
                {baris.map((b) => (
                  <tr key={b.pelajar.id} className="border-t border-line/70">
                    {!pbd && <td className="px-3 py-2 font-mono text-muted">{b.kedudukan ?? "–"}</td>}
                    <td className="sticky left-0 z-10 max-w-[13rem] truncate bg-white/95 px-3 py-2 font-medium md:max-w-none">{b.pelajar.nama}</td>
                    {subs.map((s) => {
                      const x = b.subjek[s.id];
                      return (
                        <td key={s.id} className="px-2 py-2 text-center">
                          {pbd ? (
                            x.tp ? (
                              <div className="flex flex-col items-center gap-0.5">
                                {adaMarkah && x.peratus != null && <span className="font-mono text-xs">{x.peratus.toFixed(0)}</span>}
                                <KodBadge kod={`TP${x.tp}`} title={x.tpTafsiran ?? undefined} />
                              </div>
                            ) : x.status === "TH" ? <KodBadge kod="TH" /> : <span className="text-slate-400">–</span>
                          ) : x.status === "OK" && x.peratus != null ? (
                            <div className="flex flex-col items-center gap-0.5">
                              <span className="font-mono text-xs">{x.peratus.toFixed(0)}</span>
                              {adaGred && <KodBadge kod={x.gred} title={x.gredTafsiran ?? undefined} />}
                            </div>
                          ) : x.status === "TH" ? <KodBadge kod="TH" /> : <span className="text-slate-400">–</span>}
                        </td>
                      );
                    })}
                    {!pbd && <td className="px-2 py-2 text-center font-mono font-semibold">{b.ringkasan.purata?.toFixed(2) ?? "–"}</td>}
                    {pbd && <td className="whitespace-nowrap px-2 py-2 text-center font-mono text-xs">{teksTaburanTP(b.ringkasan.kiraanTP) || "–"}</td>}
                    {adaGred && <td className="whitespace-nowrap px-2 py-2 text-center font-mono text-xs">{teksKiraanGred(b.ringkasan.kiraanGred, kk.susunanGred) || "–"}</td>}
                    <td className="px-2 py-2 text-right">
                      <button
                        onClick={() => slip([b], b.pelajar.id)}
                        disabled={!j || sibuk === b.pelajar.id}
                        aria-label={`${pbd ? "Laporan TP" : "Slip"} PDF ${b.pelajar.nama}`}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-sky-800 hover:bg-sky-50 disabled:opacity-50"
                      >
                        <FileText className="size-4" aria-hidden /> {pbd ? "Laporan" : "Slip"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs text-muted">
                <tr>
                  <th className="px-3 py-2.5 text-left">Subjek</th>
                  {adaMarkah && <th className="px-2 py-2.5 text-center">{pbd ? "Dinilai" : "Ambil"}</th>}
                  {adaMarkah && <th className="px-2 py-2.5 text-center">TH</th>}
                  {adaMarkah && <th className="px-2 py-2.5 text-center">Purata %</th>}
                  {!adaMarkah && <th className="px-2 py-2.5 text-center">Dinilai</th>}
                  {(pbd ? kk.susunanTP : kk.susunanGred).map((g) => <th key={g} className="px-2 py-2.5 text-center"><KodBadge kod={g} /></th>)}
                </tr>
              </thead>
              <tbody>
                {subs.map((s) => {
                  const a = kk.analisis[s.id];
                  const kod = pbd ? kk.susunanTP : kk.susunanGred;
                  const max = Math.max(1, ...kod.map((g) => (pbd ? a.tp[g] : a.gred[g]) ?? 0));
                  return (
                    <tr key={s.id} className="border-t border-line/70">
                      <td className="px-3 py-2 font-medium">{s.nama}</td>
                      {adaMarkah && <td className="px-2 py-2 text-center font-mono">{a.ambil}/{a.calon}</td>}
                      {adaMarkah && <td className="px-2 py-2 text-center font-mono">{a.th}</td>}
                      {adaMarkah && <td className="px-2 py-2 text-center font-mono font-semibold">{a.purata?.toFixed(2) ?? "–"}</td>}
                      {!adaMarkah && <td className="px-2 py-2 text-center font-mono">{Object.values(a.tp).reduce((x, y) => x + y, 0)}/{a.calon}</td>}
                      {kod.map((g) => {
                        const n = (pbd ? a.tp[g] : a.gred[g]) ?? 0;
                        return (
                          <td key={g} className="px-2 py-2 text-center">
                            <div className="mx-auto flex w-10 flex-col items-center gap-1">
                              <span className={cx("font-mono", n === 0 && "text-slate-400")}>{n}</span>
                              <span className="h-1 w-full overflow-hidden rounded bg-slate-200"><span className="block h-full bg-sky-500" style={{ width: `${(n / max) * 100}%` }} /></span>
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}

export default function KeputusanPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <KeputusanInner />
    </Suspense>
  );
}
