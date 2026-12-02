"use client";

import { AlertTriangle, Download, FileSpreadsheet, Minus, Plus, Save, Upload } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useApp } from "@/components/app-provider";
import { seksyenUntuk } from "@/lib/seksyen";
import { Button, Card, Empty, KodBadge, Modal, PageHeader, PeringkatBadge, Select, Spinner, cx, muatTurun, namaFail, useSahkan } from "@/components/ui";
import { analisisSubjek, kiraSubjek, parseNilai, type Keputusan } from "@/lib/grading/kira";
import { labelTahun, peraturan } from "@/lib/grading/skala";
import type { BarisImport, HasilImportMarkah } from "@/lib/excel/import";
import { getStore } from "@/lib/store";
import { kategoriJenis, markahId, type EntriMarkah, type KertasDef, type Markah, type Pelajar } from "@/lib/types";

type Baris = { k: string[]; tp: number | null };

const keTeks = (v: EntriMarkah["k"][number] | undefined) => (v === null || v === undefined ? "" : String(v));

function keEntri(b: Baris | undefined, n: number): EntriMarkah {
  const k = Array.from({ length: n }, (_, i) => {
    const v = parseNilai(b?.k[i] ?? "");
    return v && typeof v === "object" ? null : v;
  });
  return { k, tp: b?.tp ?? null };
}

function ralatInput(s: string, penuh: number): string | null {
  const v = parseNilai(s);
  if (v && typeof v === "object") return "Taip nombor atau TH";
  if (typeof v === "number" && (v < 0 || v > penuh)) return `Mesti 0–${penuh}`;
  return null;
}

function MarkahInner() {
  const sp = useSearchParams();
  const kelasId = sp.get("kelas") ?? "";
  const jenisId = sp.get("jenis") ?? "";
  const subjekId = sp.get("subjek") ?? "";
  const { kelas, subjek, jenis, skala, tetapan, pengguna, bolehUbahKelas, toast } = useApp();
  const k = kelas.find((x) => x.id === kelasId);
  const s = subjek.find((x) => x.id === subjekId);
  const j = jenis.find((x) => x.id === jenisId);
  const boleh = bolehUbahKelas(kelasId);
  const sahkan = useSahkan();

  const [pelajar, setPelajar] = useState<Pelajar[] | null>(null);
  const [kertas, setKertas] = useState<KertasDef[]>([]);
  const [data, setData] = useState<Record<string, Baris>>({});
  const [kotor, setKotor] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  const [imp, setImp] = useState<HasilImportMarkah | null>(null);
  const [kemaskini, setKemaskini] = useState<string>("");
  const fileRef = useRef<HTMLInputElement>(null);
  const docId = markahId(kelasId, jenisId, subjekId);

  const kat = kategoriJenis(j);
  const adaMarkah = k ? peraturan(k.peringkat, k.tahun, kat).adaMarkah : true;

  const muat = useCallback(async () => {
    if (!s) return;
    const st = getStore();
    const [p, m] = await Promise.all([st.list<Pelajar>("pelajar", ["kelasId", kelasId]), st.get<Markah>("markah", docId)]);
    setPelajar(p.sort((a, b) => a.nama.localeCompare(b.nama, "ms")));
    // PBD Menengah: TP sahaja → tiada kertas/markah
    const kt = !adaMarkah ? [] : m?.kertas?.length ? m.kertas : s.kertas;
    setKertas(kt);
    const d: Record<string, Baris> = {};
    for (const [pid, e] of Object.entries(m?.data ?? {})) d[pid] = { k: kt.map((_, i) => keTeks(e.k?.[i])), tp: e.tp ?? null };
    setData(d);
    setKemaskini(m ? `${new Date(m.dikemaskini).toLocaleString("ms-MY")} oleh ${m.oleh}` : "");
    setKotor(false);
  }, [kelasId, docId, s, adaMarkah]);

  useEffect(() => {
    muat().catch((e) => toast(String(e), "ralat"));
  }, [muat, toast]);

  useEffect(() => {
    const f = (e: BeforeUnloadEvent) => {
      if (kotor) e.preventDefault();
    };
    window.addEventListener("beforeunload", f);
    return () => window.removeEventListener("beforeunload", f);
  }, [kotor]);

  const p = k ? peraturan(k.peringkat, k.tahun, kat) : null;

  const keputusan = useMemo(() => {
    const out: Record<string, Keputusan> = {};
    if (!k || !pelajar) return out;
    for (const m of pelajar) {
      const e = keEntri(data[m.id], kertas.length);
      out[m.id] = kiraSubjek({ kertas: e.k, markahPenuh: kertas.map((x) => x.markahPenuh), tpGuru: e.tp }, k.peringkat, k.tahun, kat, skala);
    }
    return out;
  }, [data, kertas, pelajar, k, skala, kat]);

  const analisis = useMemo(() => analisisSubjek(Object.values(keputusan)), [keputusan]);

  if (!k || !s || !j) return <Card><Empty icon={<FileSpreadsheet className="size-6" />} title="Halaman tidak sah"><Link href="/" className="font-medium text-sky-800 underline">Kembali</Link></Empty></Card>;
  if (!pelajar || !p) return <Spinner />;

  const ubahSel = (pid: string, i: number, v: string) => {
    setData((d) => {
      const b = d[pid] ?? { k: kertas.map(() => ""), tp: null };
      const kk = [...b.k];
      kk[i] = v;
      return { ...d, [pid]: { ...b, k: kk } };
    });
    setKotor(true);
  };
  const ubahTP = (pid: string, tp: number | null) => {
    setData((d) => ({ ...d, [pid]: { ...(d[pid] ?? { k: kertas.map(() => ""), tp: null }), tp } }));
    setKotor(true);
  };
  const ubahKertas = (i: number, patch: Partial<KertasDef>) => {
    setKertas((ks) => ks.map((x, xi) => (xi === i ? { ...x, ...patch } : x)));
    setKotor(true);
  };
  const tambahKertas = () => {
    setKertas((ks) => [...ks, { nama: `Kertas ${ks.length + 1}`, markahPenuh: 100 }]);
    setData((d) => Object.fromEntries(Object.entries(d).map(([id, b]) => [id, { ...b, k: [...b.k, ""] }])));
    setKotor(true);
  };
  const buangKertas = async () => {
    if (kertas.length <= 1) return;
    const ada = Object.values(data).some((b) => (b.k[kertas.length - 1] ?? "") !== "");
    if (ada && !(await sahkan({ tajuk: `Buang ${kertas[kertas.length - 1].nama}?`, mesej: "Kertas ini sudah ada markah. Markahnya akan dibuang selepas anda tekan Simpan.", ya: "Buang", bahaya: true }))) return;
    setKertas((ks) => ks.slice(0, -1));
    setData((d) => Object.fromEntries(Object.entries(d).map(([id, b]) => [id, { ...b, k: b.k.slice(0, -1) }])));
    setKotor(true);
  };

  const ralatSel = pelajar.some((m) => (data[m.id]?.k ?? []).some((v, i) => ralatInput(v, kertas[i]?.markahPenuh ?? 0)));
  const ralatKertas = kertas.some((x) => !(x.markahPenuh > 0) || !x.nama.trim());

  const binaDoc = (d: Record<string, Baris>, kt: KertasDef[]): Markah => {
    const out: Record<string, EntriMarkah> = {};
    for (const m of pelajar) {
      const e = keEntri(d[m.id], kt.length);
      if (e.k.some((v) => v !== null) || e.tp) out[m.id] = e;
    }
    return { id: docId, kelasId, jenisId, subjekId, sesi: k.sesi, kertas: kt, data: out, dikemaskini: new Date().toISOString(), oleh: pengguna?.nama ?? "" };
  };

  const simpan = async (d = data, kt = kertas) => {
    if (ralatKertas) return toast("Semak nama dan markah penuh kertas.", "ralat");
    setSibuk(true);
    try {
      const doc = binaDoc(d, kt);
      await getStore().set("markah", docId, doc);
      setKotor(false);
      setKemaskini(`${new Date(doc.dikemaskini).toLocaleString("ms-MY")} oleh ${doc.oleh}`);
      toast("Markah disimpan.");
    } catch (e) {
      toast("Gagal simpan: " + (e as Error).message, "ralat");
    } finally {
      setSibuk(false);
    }
  };

  const template = async () => {
    const { janaTemplateMarkah } = await import("@/lib/excel/template");
    const buf = await janaTemplateMarkah({ tetapan, kelas: k, subjek: s, jenis: j, kertas, pelajar, markah: binaDoc(data, kertas), skala });
    muatTurun(buf, namaFail("Markah", k.nama, s.kod, j.id, k.sesi) + ".xlsx");
  };

  const pilihFail = async (f: File) => {
    try {
      const { bacaFail, importMarkah } = await import("@/lib/excel/import");
      const h = importMarkah(bacaFail(await f.arrayBuffer()), { kelasId, jenisId, subjekId, kertas, tpManual: p.tpManual, kategori: kat, pelajar });
      if (h.ralatFail) return toast(h.ralatFail, "ralat");
      setImp(h);
    } catch (e) {
      toast("Fail tidak dapat dibaca: " + (e as Error).message, "ralat");
    }
  };

  const terapImport = async () => {
    if (!imp) return;
    const kt = kertas.map((x, i) => ({ ...x, markahPenuh: imp.markahPenuh[i] ?? x.markahPenuh }));
    const d = { ...data };
    let n = 0;
    for (const b of imp.baris) {
      if (!b.pelajarId || b.ralat.length) continue;
      const lama = d[b.pelajarId] ?? { k: kt.map(() => ""), tp: null };
      d[b.pelajarId] = { k: b.kertas.map((v) => keTeks(v)), tp: b.tp !== null ? b.tp : lama.tp };
      n++;
    }
    setKertas(kt);
    setData(d);
    setImp(null);
    await simpan(d, kt);
    toast(`${n} murid dikemas kini daripada Excel.`, "info");
  };

  const pindah = (e: React.KeyboardEvent<HTMLInputElement>, r: number, c: number) => {
    if (e.key === "Enter" || e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const nr = e.key === "ArrowUp" ? r - 1 : r + 1;
      document.querySelector<HTMLInputElement>(`[data-sel="${nr}-${c}"]`)?.focus();
    }
  };

  // Jika markah penuh dalam fail berbeza, murid yang TIADA dalam fail tetapi sudah ada markah
  // akan dikira atas markah penuh baharu (salah). Sekat dan minta guru selaraskan.
  const konflik = (() => {
    if (!imp) return [] as string[];
    const berubah = imp.markahPenuh.some((m, i) => m !== kertas[i]?.markahPenuh);
    if (!berubah) return [];
    const dikemas = new Set(imp.baris.filter((b) => b.pelajarId && b.ralat.length === 0).map((b) => b.pelajarId));
    return pelajar.filter((m) => !dikemas.has(m.id) && (data[m.id]?.k ?? []).some((v) => v !== "")).map((m) => m.nama);
  })();
  const pbd = kat === "PBD";
  const tpAuto = (b: Baris | undefined) =>
    !pbd || p.tpManual ? null : kiraSubjek({ kertas: keEntri(b, kertas.length).k, markahPenuh: kertas.map((x) => x.markahPenuh) }, k.peringkat, k.tahun, kat, skala).tp;
  const susunGred = p.skalaGred ? skala[p.skalaGred].bands.map((b) => b.kod) : [];
  const warna = k.peringkat === "RENDAH" ? "rendah" : "menengah";

  return (
    <div className="pb-20">
      <PageHeader
        seksyen={seksyenUntuk("/kelas", k.peringkat)}
        eyebrow={
          <span className="flex flex-wrap items-center gap-2">
            <PeringkatBadge peringkat={k.peringkat} />
            <span className={cx("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold", pbd ? "bg-teal-100 text-teal-900" : "bg-blue-100 text-blue-900")}>
              {pbd ? "PBD → Tahap Penguasaan (TP)" : "Peperiksaan → Gred"}
            </span>
          </span>
        }
        title={s.nama}
        sub={<>{k.nama} · {labelTahun(k.peringkat, k.tahun)} · {j.nama} · Sesi {k.sesi}{kemaskini && <> · <span className="italic">Dikemas kini {kemaskini}</span></>}</>}
        actions={boleh && (
          <>
            <Button variant="secondary" size="sm" onClick={template}><Download className="size-4" aria-hidden /> Template Excel</Button>
            <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()}><Upload className="size-4" aria-hidden /> Muat naik Excel</Button>
            <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv,.ods" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) pilihFail(f); e.target.value = ""; }} />
          </>
        )}
      />

      {/* Ringkasan */}
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        {(adaMarkah
          ? [
              ["Diisi", `${analisis.ambil + analisis.th}/${analisis.calon}`],
              ["Purata", analisis.purata != null ? `${analisis.purata.toFixed(2)}%` : "–"],
              ["Tertinggi", analisis.tertinggi != null ? `${analisis.tertinggi.toFixed(2)}%` : "–"],
              ["Tidak hadir", String(analisis.th)],
            ]
          : [
              ["TP diisi", `${Object.values(analisis.tp).reduce((a, b) => a + b, 0)}/${analisis.calon}`],
              ["Belum diisi", String(analisis.calon - Object.values(analisis.tp).reduce((a, b) => a + b, 0))],
            ]
        ).map(([l, v]) => (
          <Card key={l} className="p-4">
            <div className="text-xs text-muted">{l}</div>
            <div className="font-mono text-xl font-semibold">{v}</div>
          </Card>
        ))}
      </div>
      {(susunGred.length > 0 || pbd) && (
        <Card className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-2 p-4 text-sm">
          {!pbd && susunGred.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-muted">Gred:</span>
              {susunGred.map((g) => <span key={g} className="inline-flex items-center gap-1"><KodBadge kod={g} /><span className="font-mono">{analisis.gred[g] ?? 0}</span></span>)}
            </div>
          )}
          {pbd && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-muted">TP:</span>
              {[6, 5, 4, 3, 2, 1].map((t) => <span key={t} className="inline-flex items-center gap-1"><KodBadge kod={`TP${t}`} /><span className="font-mono">{analisis.tp[`TP${t}`] ?? 0}</span></span>)}
            </div>
          )}
        </Card>
      )}

      {/* Kertas */}
      {!adaMarkah ? (
        <Card className="mb-4 p-4 text-sm text-muted">
          <b className="text-fg">PBD Sekolah Menengah:</b> pilih TP1–TP6 bagi setiap murid berdasarkan bukti pembelajaran dan Standard Prestasi DSKP. Tiada markah dan tiada gred dalam bahagian ini.
        </Card>
      ) : (
      <Card className="mb-4 p-4">
        <div className="flex flex-wrap items-end gap-3">
          {kertas.map((x, i) => (
            <div key={i} className="flex items-end gap-2 rounded-xl border border-line bg-white/70 p-2">
              <label className="text-xs">
                <span className="mb-1 block text-muted">Nama kertas</span>
                <input disabled={!boleh} value={x.nama} onChange={(e) => ubahKertas(i, { nama: e.target.value })} className="h-9 w-32 rounded-lg border border-line px-2 text-sm" />
              </label>
              <label className="text-xs">
                <span className="mb-1 block text-muted">Markah penuh</span>
                <input disabled={!boleh} type="number" min={1} value={x.markahPenuh} onChange={(e) => ubahKertas(i, { markahPenuh: Number(e.target.value) })} className={cx("h-9 w-24 rounded-lg border px-2 font-mono text-sm", x.markahPenuh > 0 ? "border-line" : "border-red-500 bg-red-50")} />
              </label>
            </div>
          ))}
          {boleh && (
            <div className="flex gap-1">
              <Button size="sm" variant="ghost" onClick={tambahKertas} aria-label="Tambah kertas"><Plus className="size-4" /> Kertas</Button>
              {kertas.length > 1 && <Button size="sm" variant="ghost" onClick={buangKertas} aria-label="Buang kertas terakhir"><Minus className="size-4" /></Button>}
            </div>
          )}
          <p className="w-full text-xs text-muted">
            Peratus = jumlah markah semua kertas ÷ jumlah markah penuh × 100. Taip <b>TH</b> jika tidak hadir. Tekan Enter untuk turun ke murid seterusnya.
            {pbd ? " Markah PBD ini berasingan daripada markah peperiksaan; TP dikira automatik (jadual TP Sekolah Rendah). Pilih TP lain jika perlu ganti." : p.skalaGred ? " Peratus peperiksaan → gred dikira automatik. Tiada TP di bahagian ini." : " Markah dilaporkan dalam peratus."}
          </p>
        </div>
      </Card>
      )}

      {/* Grid markah */}
      {pelajar.length === 0 ? (
        <Card><Empty icon={<FileSpreadsheet className="size-6" />} title="Belum ada murid dalam kelas ini"><Link className="font-medium text-sky-800 underline" href={`/kelas/?id=${encodeURIComponent(kelasId)}&tab=murid`}>Tambah murid</Link></Empty></Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="w-10 px-3 py-2.5 text-left">Bil</th>
                  <th className="sticky left-0 z-10 bg-slate-50 px-3 py-2.5 text-left">Nama</th>
                  {kertas.map((x, i) => <th key={i} className="px-2 py-2.5 text-center">{x.nama}<div className="font-mono normal-case">/{x.markahPenuh}</div></th>)}
                  {adaMarkah && <th className="px-2 py-2.5 text-center">%</th>}
                  {!pbd && p.skalaGred && <th className="px-2 py-2.5 text-center">Gred</th>}
                  {pbd && <th className="px-2 py-2.5 text-center">TP</th>}
                </tr>
              </thead>
              <tbody>
                {pelajar.map((m, r) => {
                  const b = data[m.id];
                  const kp = keputusan[m.id];
                  return (
                    <tr key={m.id} className="border-t border-line/70 hover:bg-sky-50/40">
                      <td className="px-3 py-1.5 text-muted">{r + 1}</td>
                      <td className="sticky left-0 z-10 max-w-[14rem] bg-white/95 px-3 py-1.5 font-medium md:max-w-none">
                        <div className="truncate">{m.nama}</div>
                        {kp.amaran.length > 0 && <div className="flex items-center gap-1 text-[11px] font-normal text-amber-800"><AlertTriangle className="size-3" aria-hidden />{kp.amaran.join("; ")}</div>}
                        {kp.status === "RALAT" && <div className="text-[11px] font-normal text-red-700">{kp.ralat}</div>}
                      </td>
                      {kertas.map((x, c) => {
                        const v = b?.k[c] ?? "";
                        const er = ralatInput(v, x.markahPenuh);
                        return (
                          <td key={c} className="px-2 py-1.5 text-center">
                            <input
                              data-sel={`${r}-${c}`}
                              disabled={!boleh}
                              inputMode="decimal"
                              value={v}
                              onChange={(e) => ubahSel(m.id, c, e.target.value)}
                              onKeyDown={(e) => pindah(e, r, c)}
                              aria-label={`${x.nama} ${m.nama}`}
                              aria-invalid={!!er}
                              title={er ?? undefined}
                              className={cx(
                                "h-9 w-20 rounded-lg border text-center font-mono text-sm focus:outline-none focus:ring-2",
                                er ? "border-red-500 bg-red-50 focus:ring-red-200" : "border-line bg-amber-50/60 focus:border-sky-500 focus:ring-sky-200",
                              )}
                            />
                          </td>
                        );
                      })}
                      {adaMarkah && <td className="px-2 py-1.5 text-center font-mono">{kp.status === "OK" && kp.peratus != null ? kp.peratus.toFixed(2) : kp.status === "TH" ? <KodBadge kod="TH" /> : "–"}</td>}
                      {!pbd && p.skalaGred && <td className="px-2 py-1.5 text-center"><KodBadge kod={kp.gred} title={kp.gredTafsiran ?? undefined} /></td>}
                      {pbd && <td className="px-2 py-1.5 text-center">
                        {boleh ? (
                          <Select
                            value={b?.tp ?? ""}
                            onChange={(e) => ubahTP(m.id, e.target.value ? Number(e.target.value) : null)}
                            aria-label={`TP ${m.nama}`}
                            className="h-9 w-28 px-2 text-xs"
                          >
                            <option value="">{p.tpManual ? "Pilih TP" : `Auto (${tpAuto(b) ? `TP${tpAuto(b)}` : "–"})`}</option>
                            {[1, 2, 3, 4, 5, 6].map((t) => <option key={t} value={t}>TP{t}</option>)}
                          </Select>
                        ) : (
                          <KodBadge kod={kp.tp ? `TP${kp.tp}` : null} title={kp.tpTafsiran ?? undefined} />
                        )}
                      </td>}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {boleh && pelajar.length > 0 && (
        <div className="no-print fixed inset-x-0 bottom-16 z-20 px-4 lg:bottom-4 lg:pl-68">
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 rounded-2xl border border-line bg-white/90 px-3 py-2 shadow-xl backdrop-blur-xl md:px-4 md:py-3">
            <span className={cx("text-xs md:text-sm", kotor ? "font-medium text-amber-800" : "text-muted")}>
              {ralatSel ? "Ada markah tidak sah (kotak merah) — tidak akan disimpan." : kotor ? "Ada perubahan belum disimpan" : "Semua perubahan disimpan"}
            </span>
            <Button variant={warna} onClick={() => simpan()} loading={sibuk} disabled={!kotor}>
              <Save className="size-4" aria-hidden /> Simpan
            </Button>
          </div>
        </div>
      )}

      <ImportModal konflik={konflik} penuhLama={kertas.map((x) => x.markahPenuh)} hasil={imp} onClose={() => setImp(null)} onTerap={terapImport} pelajar={pelajar} setHasil={setImp} kertas={kertas} kira={(b) => kiraSubjek({ kertas: b.kertas, markahPenuh: imp?.markahPenuh ?? [], tpGuru: b.tp }, k.peringkat, k.tahun, kat, skala)} adaGred={!pbd && !!p.skalaGred} adaTP={pbd} sibuk={sibuk} />
    </div>
  );
}

function ImportModal({
  konflik, penuhLama, hasil, onClose, onTerap, pelajar, setHasil, kertas, kira, adaGred, adaTP, sibuk,
}: {
  konflik: string[];
  penuhLama: number[];
  hasil: HasilImportMarkah | null;
  onClose: () => void;
  onTerap: () => void;
  pelajar: Pelajar[];
  setHasil: (h: HasilImportMarkah) => void;
  kertas: KertasDef[];
  kira: (b: BarisImport) => Keputusan;
  adaGred: boolean;
  adaTP: boolean;
  sibuk: boolean;
}) {
  if (!hasil) return null;
  const sah = hasil.baris.filter((b) => b.pelajarId && b.ralat.length === 0).length;
  const padanManual = (i: number, pid: string) => {
    const baris = hasil.baris.map((b, bi) => (bi === i ? { ...b, pelajarId: pid || null, cara: pid ? ("MANUAL" as const) : null, nota: undefined } : b));
    setHasil({ ...hasil, baris });
  };
  const guna = new Set(hasil.baris.map((b) => b.pelajarId).filter(Boolean));
  return (
    <Modal open onClose={onClose} title="Semak markah daripada Excel" wide>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 text-sm">
          <span className="rounded-lg bg-emerald-50 px-3 py-1.5 text-emerald-900"><b>{sah}</b> baris sedia diterapkan</span>
          <span className="rounded-lg bg-slate-100 px-3 py-1.5">Markah penuh: <b className="font-mono">{hasil.markahPenuh.join(" + ")}</b></span>
          <span className="rounded-lg bg-slate-100 px-3 py-1.5">{hasil.templateSistem ? "Template sistem" : "Fail Excel bebas"}</span>
        </div>
        {hasil.amaran.map((a) => <p key={a} className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">{a}</p>)}
        {konflik.length > 0 && (
          <div role="alert" className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-900">
            <b>Tidak boleh diterapkan.</b> Markah penuh dalam fail ({hasil.markahPenuh.join(" + ")}) berbeza daripada sistem ({penuhLama.join(" + ")}),
            tetapi {konflik.length} murid yang tiada dalam fail sudah ada markah atas markah penuh lama: {konflik.slice(0, 5).join(", ")}{konflik.length > 5 ? ` dan ${konflik.length - 5} lagi` : ""}.
            Masukkan semua murid dalam fail, atau tukar baris MARKAH PENUH dalam fail kepada {penuhLama.join(" + ")}.
          </div>
        )}
        <div className="max-h-[50vh] overflow-auto rounded-xl border border-line">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-slate-50 text-left text-xs uppercase text-muted">
              <tr>
                <th className="px-3 py-2">Baris</th>
                <th className="px-3 py-2">Nama dalam fail → Murid</th>
                {kertas.map((x) => <th key={x.nama} className="px-2 py-2 text-center">{x.nama}</th>)}
                {kertas.length > 0 && <th className="px-2 py-2 text-center">%</th>}
                {adaGred && <th className="px-2 py-2 text-center">Gred</th>}
                {adaTP && <th className="px-2 py-2 text-center">TP</th>}
              </tr>
            </thead>
            <tbody>
              {hasil.baris.map((b, i) => {
                const kp = kira(b);
                const bermasalah = !b.pelajarId || b.ralat.length > 0;
                return (
                  <tr key={b.baris} className={cx("border-t border-line/70", bermasalah && "bg-red-50/70")}>
                    <td className="px-3 py-2 text-muted">{b.baris}</td>
                    <td className="px-3 py-2">
                      <div className="font-medium">{b.nama || <i className="text-muted">(tiada nama)</i>}</div>
                      <select
                        value={b.pelajarId ?? ""}
                        onChange={(e) => padanManual(i, e.target.value)}
                        aria-label={`Padankan baris ${b.baris}`}
                        className={cx("mt-1 h-8 w-full max-w-xs cursor-pointer rounded-lg border px-2 text-xs", b.pelajarId ? "border-line" : "border-red-400")}
                      >
                        <option value="">— Langkau / pilih murid —</option>
                        {pelajar.map((m) => <option key={m.id} value={m.id} disabled={guna.has(m.id) && m.id !== b.pelajarId}>{m.nama}</option>)}
                      </select>
                      {b.cara && <div className="mt-0.5 text-[11px] text-emerald-800">Padan ikut {b.cara === "ID" ? "ID sistem" : b.cara === "NO_ID" ? "No. ID" : b.cara === "NAMA" ? "nama" : "pilihan manual"}</div>}
                      {b.nota && !b.pelajarId && <div className="mt-0.5 text-[11px] text-red-800">{b.nota}</div>}
                      {b.ralat.map((r) => <div key={r} className="mt-0.5 text-[11px] text-red-800">{r}</div>)}
                    </td>
                    {b.kertas.map((v, ki) => <td key={ki} className="px-2 py-2 text-center font-mono">{v ?? "–"}</td>)}
                    {kertas.length > 0 && <td className="px-2 py-2 text-center font-mono">{kp.status === "OK" && kp.peratus != null ? kp.peratus.toFixed(2) : kp.status === "TH" ? "TH" : "–"}</td>}
                    {adaGred && <td className="px-2 py-2 text-center"><KodBadge kod={kp.gred} /></td>}
                    {adaTP && <td className="px-2 py-2 text-center"><KodBadge kod={kp.tp ? `TP${kp.tp}` : null} /></td>}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={onClose}>Batal</Button>
          <Button onClick={onTerap} loading={sibuk} disabled={sah === 0 || konflik.length > 0}>Terapkan & simpan {sah} murid</Button>
        </div>
      </div>
    </Modal>
  );
}

export default function MarkahPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <MarkahInner />
    </Suspense>
  );
}
