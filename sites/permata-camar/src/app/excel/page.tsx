"use client";

import { AlertTriangle, CheckCircle2, Download, FileSpreadsheet, FileUp, Plus, School, Upload, UserPlus, XCircle } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useMemo, useRef, useState } from "react";
import { useApp } from "@/components/app-provider";
import { KelasForm } from "@/components/kelas-form";
import { Button, Card, Field, Modal, PageHeader, Select, Spinner, cx, muatTurun, namaFail } from "@/components/ui";
import type { HasilKelas, RancanganSimpan } from "@/lib/excel/import-kelas";
import { labelTahun, peraturan } from "@/lib/grading/skala";
import { getStore, type Tulis } from "@/lib/store";
import { kategoriJenis, type Kelas, type Markah, type Pelajar, type Peringkat, type Subjek } from "@/lib/types";
import { PilihJenis } from "@/components/pilih-jenis";

type Semakan = { hasil: HasilKelas; rancangan: RancanganSimpan; kelas: Kelas; jenisNama: string; sumber: string };

const idBaru = () => `p-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

function ExcelInner() {
  const sp = useSearchParams();
  const { kelas, kelasSesi, jenis, subjek, tetapan, skala, pengguna, bolehUbahKelas, bolehUrusKelas, toast } = useApp();
  const [kelasId, setKelasId] = useState(sp.get("kelas") ?? "");
  const [jenisId, setJenisId] = useState(sp.get("jenis") ?? "UASA");
  const [subjekBebas, setSubjekBebas] = useState("");
  const [failBebas, setFailBebas] = useState<File | null>(null);
  const [sibuk, setSibuk] = useState("");
  const [semak, setSemak] = useState<Semakan | null>(null);
  const [seret, setSeret] = useState(false);
  const [form, setForm] = useState<Peringkat | null>(null);
  const [siap, setSiap] = useState<{ kelasId: string; jenisId: string; teks: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const k = kelas.find((x) => x.id === kelasId);
  const subjekKelas = useMemo(() => (k ? (k.subjekIds.map((id) => subjek.find((s) => s.id === id)).filter(Boolean) as Subjek[]) : []), [k, subjek]);

  const muatData = useCallback(async (kid: string) => {
    const st = getStore();
    const [p, m] = await Promise.all([st.list<Pelajar>("pelajar", ["kelasId", kid]), st.list<Markah>("markah", ["kelasId", kid])]);
    return { pelajar: p, markah: m };
  }, []);

  /* ---------- Muat turun ---------- */
  const muatTurunTemplate = async () => {
    if (!k) return toast("Pilih kelas dahulu.", "ralat");
    const j = jenis.find((x) => x.id === jenisId);
    if (!j) return toast("Pilih jenis penilaian.", "ralat");
    setSibuk("turun");
    try {
      const { pelajar, markah } = await muatData(k.id);
      const { janaTemplateKelas } = await import("@/lib/excel/template-kelas");
      const buf = await janaTemplateKelas({ tetapan, kelas: k, jenis: j, subjek: subjekKelas, pelajar, markah: markah.filter((m) => m.jenisId === j.id), skala });
      muatTurun(buf, namaFail("Template-Kelas", k.nama, j.id, k.sesi) + ".xlsx");
      toast("Template dimuat turun. Isi, simpan, kemudian muat naik di sini.");
    } catch (e) {
      toast("Gagal: " + (e as Error).message, "ralat");
    } finally {
      setSibuk("");
    }
  };

  /* ---------- Muat naik ---------- */
  const sediaSemakan = async (hasil: HasilKelas, kelasSasar: Kelas, sumber: string) => {
    if (!bolehUbahKelas(kelasSasar.id)) return toast(`Anda tiada kebenaran mengubah kelas ${kelasSasar.nama}.`, "ralat");
    const { pelajar, markah } = await muatData(kelasSasar.id);
    const { rancangSimpan } = await import("@/lib/excel/import-kelas");
    const rancangan = rancangSimpan(hasil, kelasSasar, pelajar, markah.filter((m) => m.jenisId === hasil.jenisId), pengguna?.nama ?? "", idBaru);
    setSemak({ hasil, rancangan, kelas: kelasSasar, jenisNama: jenis.find((x) => x.id === hasil.jenisId)?.nama ?? "", sumber });
  };

  const prosesFail = async (f: File) => {
    setSibuk("naik");
    try {
      const X = await import("@/lib/excel/import-kelas");
      const I = await import("@/lib/excel/import");
      const buf = await f.arrayBuffer();
      const buku = X.bacaBuku(buf);
      const meta = buku.meta;

      if (meta?.jenisTemplate === "kelas") {
        const kk = kelas.find((x) => x.id === meta.kelasId);
        if (!kk) return toast("Kelas dalam fail ini tidak dijumpai (mungkin telah dipadam).", "ralat");
        setKelasId(kk.id);
        setJenisId(meta.jenisId);
        const { pelajar } = await muatData(kk.id);
        const h = X.importKelas(buku, pelajar);
        if (h.ralatFail) return toast(h.ralatFail, "ralat");
        return sediaSemakan(h, kk, "Template Kelas");
      }

      if (meta?.jenisTemplate === "markah") {
        const kk = kelas.find((x) => x.id === meta.kelasId);
        const s = subjek.find((x) => x.id === meta.subjekId);
        if (!kk || !s) return toast("Kelas atau subjek dalam fail ini tidak dijumpai.", "ralat");
        const { pelajar, markah } = await muatData(kk.id);
        const doc = markah.find((m) => m.id === `${kk.id}__${meta.jenisId}__${s.id}`);
        const katM = kategoriJenis(jenis.find((x) => x.id === meta.jenisId));
        const prM = peraturan(kk.peringkat, kk.tahun, katM);
        const kertas = !prM.adaMarkah ? [] : doc?.kertas?.length ? doc.kertas : s.kertas;
        const h = I.importMarkah(I.bacaFail(buf), { kelasId: kk.id, jenisId: meta.jenisId, subjekId: s.id, kertas, tpManual: prM.tpManual, kategori: katM, pelajar });
        if (h.ralatFail) return toast(h.ralatFail, "ralat");
        return sediaSemakan(X.dariMarkah(h, kk.id, meta.jenisId, s.id, kertas.map((x) => x.nama)), kk, `Template subjek ${s.nama}`);
      }

      if (meta?.jenisTemplate === "murid") {
        const kk = kelas.find((x) => x.id === (meta.kelasId || kelasId));
        if (!kk) return toast("Pilih kelas dahulu (langkah 1), kemudian muat naik senarai murid.", "ralat");
        const r = I.importMurid(I.bacaFail(buf));
        if (r.ralatFail) return toast(r.ralatFail, "ralat");
        const { pelajar } = await muatData(kk.id);
        return sediaSemakan(X.dariMurid(r.murid, kk.id, pelajar), kk, "Senarai murid");
      }

      // Fail Excel bebas: perlukan kelas, penilaian & subjek
      setFailBebas(f);
      toast("Fail Excel biasa dikesan. Pilih kelas, penilaian dan subjek di bawah, kemudian tekan Proses.", "info");
    } catch (e) {
      toast("Fail tidak dapat dibaca: " + (e as Error).message, "ralat");
    } finally {
      setSibuk("");
    }
  };

  const prosesBebas = async () => {
    if (!failBebas || !k || !subjekBebas) return toast("Pilih kelas, penilaian dan subjek.", "ralat");
    setSibuk("bebas");
    try {
      const X = await import("@/lib/excel/import-kelas");
      const I = await import("@/lib/excel/import");
      const s = subjek.find((x) => x.id === subjekBebas)!;
      const { pelajar, markah } = await muatData(k.id);
      const doc = markah.find((m) => m.id === `${k.id}__${jenisId}__${s.id}`);
      const katB = kategoriJenis(jenis.find((x) => x.id === jenisId));
      const prB = peraturan(k.peringkat, k.tahun, katB);
      const kertas = !prB.adaMarkah ? [] : doc?.kertas?.length ? doc.kertas : s.kertas;
      const h = I.importMarkah(I.bacaFail(await failBebas.arrayBuffer()), { kelasId: k.id, jenisId, subjekId: s.id, kertas, tpManual: prB.tpManual, kategori: katB, pelajar });
      if (h.ralatFail) return toast(h.ralatFail, "ralat");
      await sediaSemakan(X.dariMarkah(h, k.id, jenisId, s.id, kertas.map((x) => x.nama)), k, `Fail ${failBebas.name}`);
      setFailBebas(null);
    } catch (e) {
      toast("Gagal: " + (e as Error).message, "ralat");
    } finally {
      setSibuk("");
    }
  };

  const simpan = async () => {
    if (!semak) return;
    setSibuk("simpan");
    try {
      const { rancangan } = semak;
      const ops: Tulis[] = [
        ...rancangan.muridBaru.map((p) => ({ col: "pelajar" as const, id: p.id, data: p })),
        ...rancangan.markah.map((m) => ({ col: "markah" as const, id: m.id, data: m })),
      ];
      await getStore().batch(ops);
      const n = rancangan.ringkasan.reduce((a, r) => a + r.dikemas, 0);
      const teks = `${rancangan.muridBaru.length} murid baharu, ${n} markah dikemas kini. Gred & TP dikira.`;
      toast(`Disimpan: ${teks}`);
      if (semak.hasil.jenisId) {
        try { localStorage.setItem("pc:jenis", semak.hasil.jenisId); } catch {}
      }
      setSiap({ kelasId: semak.kelas.id, jenisId: semak.hasil.jenisId, teks: `${semak.kelas.nama}: ${teks}` });
      setSemak(null);
    } catch (e) {
      toast("Gagal simpan: " + (e as Error).message, "ralat");
    } finally {
      setSibuk("");
    }
  };

  const ikutPeringkat = (p: Peringkat) => kelasSesi.filter((x) => x.peringkat === p);

  return (
    <div>
      <PageHeader title="Excel" sub="Isi markah satu kelas sekaligus menggunakan Excel. Gred dan TP dikira automatik semasa muat naik." />

      {/* Muat naik — paling atas, paling besar */}
      <Card
        className={cx("mb-6 border-2 border-dashed p-6 text-center transition-colors md:p-10", seret ? "border-sky-500 bg-sky-50/80" : "border-slate-300")}
        onDragOver={(e) => { e.preventDefault(); setSeret(true); }}
        onDragLeave={() => setSeret(false)}
        onDrop={(e) => { e.preventDefault(); setSeret(false); const f = e.dataTransfer.files?.[0]; if (f) prosesFail(f); }}
      >
        <div className="mx-auto mb-3 flex size-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-800">
          <FileUp className="size-7" aria-hidden />
        </div>
        <h2 className="text-lg font-bold">Muat naik fail Excel</h2>
        <p className="mx-auto mt-1 max-w-lg text-sm text-muted">
          Tarik & lepas fail di sini, atau tekan butang. Diterima: <b>.xlsx, .xls, .csv, .ods</b>. Sistem mengenal pasti sendiri Template Kelas, template satu subjek, senarai murid atau fail Excel biasa.
        </p>
        <Button className="mt-4 h-12 px-6 text-base" onClick={() => fileRef.current?.click()} loading={sibuk === "naik"}>
          <Upload className="size-5" aria-hidden /> Pilih fail Excel
        </Button>
        <input id="fail-excel" ref={fileRef} type="file" accept=".xlsx,.xls,.csv,.ods" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) prosesFail(f); e.target.value = ""; }} />
      </Card>

      {siap && (
        <Card className="mb-6 flex flex-col gap-3 border border-emerald-300 bg-emerald-50/80 p-5 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 size-6 shrink-0 text-emerald-700" aria-hidden />
            <div><p className="font-semibold text-emerald-900">Berjaya disimpan</p><p className="text-sm text-emerald-900">{siap.teks}</p></div>
          </div>
          <div className="flex flex-wrap gap-2">
            {siap.jenisId && (
              <Link href={`/keputusan/?kelas=${encodeURIComponent(siap.kelasId)}&jenis=${encodeURIComponent(siap.jenisId)}`}>
                <Button>Lihat keputusan & cetak slip</Button>
              </Link>
            )}
            <Link href={`/kelas/?id=${encodeURIComponent(siap.kelasId)}${siap.jenisId ? `&jenis=${encodeURIComponent(siap.jenisId)}` : "&tab=murid"}`}>
              <Button variant="secondary">Buka kelas</Button>
            </Link>
          </div>
        </Card>
      )}

      {failBebas && (
        <Card className="mb-6 border border-amber-300 p-5">
          <div className="mb-3 flex items-center gap-2 font-semibold"><FileSpreadsheet className="size-5 text-amber-700" aria-hidden /> {failBebas.name}: fail Excel biasa</div>
          <p className="mb-4 text-sm text-muted">Pilih ke mana markah dalam fail ini dimasukkan. Fail mesti ada lajur bertajuk “Nama” dan lajur markah bertajuk “Kertas” atau “Markah”.</p>
          <div className="grid gap-3 md:grid-cols-4">
            <Field label="Kelas"><Select id="bebas-kelas" value={kelasId} onChange={(e) => setKelasId(e.target.value)}><option value="">Pilih…</option>{kelas.map((x) => <option key={x.id} value={x.id}>{x.nama} ({labelTahun(x.peringkat, x.tahun)})</option>)}</Select></Field>
            <PilihJenis id="bebas-jenis" peringkat={k?.peringkat} value={jenisId} onChange={setJenisId} />
            <Field label="Subjek"><Select id="bebas-subjek" value={subjekBebas} onChange={(e) => setSubjekBebas(e.target.value)}><option value="">Pilih…</option>{subjekKelas.map((s) => <option key={s.id} value={s.id}>{s.nama}</option>)}</Select></Field>
            <div className="flex items-end gap-2">
              <Button onClick={prosesBebas} loading={sibuk === "bebas"} className="flex-1">Proses</Button>
              <Button variant="ghost" onClick={() => setFailBebas(null)}>Batal</Button>
            </div>
          </div>
        </Card>
      )}

      {/* Muat turun template */}
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted">Belum ada template? Muat turun dahulu</h2>
      {kelasSesi.length === 0 ? (
        <Card className="p-6">
          <div className="flex flex-col items-start gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-3">
              <School className="mt-0.5 size-6 text-muted" aria-hidden />
              <div>
                <p className="font-semibold">Belum ada kelas</p>
                <p className="text-sm text-muted">Cipta kelas dahulu. Nama murid boleh ditaip terus dalam template Excel nanti.</p>
              </div>
            </div>
            {bolehUrusKelas && (
              <div className="flex flex-wrap gap-2">
                <Button variant="rendah" onClick={() => setForm("RENDAH")}><Plus className="size-4" aria-hidden /> Kelas Rendah</Button>
                <Button variant="menengah" onClick={() => setForm("MENENGAH")}><Plus className="size-4" aria-hidden /> Kelas Menengah</Button>
              </div>
            )}
          </div>
        </Card>
      ) : (
        <Card className="p-5">
          <div className="grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
            <Field label="1. Kelas">
              <Select id="turun-kelas" value={kelasId} onChange={(e) => setKelasId(e.target.value)}>
                <option value="">Pilih kelas…</option>
                {(["RENDAH", "MENENGAH"] as const).map((p) => ikutPeringkat(p).length > 0 && (
                  <optgroup key={p} label={p === "RENDAH" ? "Sekolah Rendah" : "Sekolah Menengah"}>
                    {ikutPeringkat(p).map((x) => <option key={x.id} value={x.id}>{x.nama} ({labelTahun(x.peringkat, x.tahun)})</option>)}
                  </optgroup>
                ))}
              </Select>
            </Field>
            <PilihJenis id="turun-jenis" label="2. Penilaian (Peperiksaan → Gred, atau PBD → TP)" peringkat={k?.peringkat} value={jenisId} onChange={setJenisId} />
            <Button onClick={muatTurunTemplate} loading={sibuk === "turun"} disabled={!k} className="h-11">
              <Download className="size-4" aria-hidden /> 3. Muat turun Template Kelas
            </Button>
          </div>
          {k && (
            <p className="mt-3 text-xs text-muted">
              Satu fail <b>{kategoriJenis(jenis.find((x) => x.id === jenisId)) === "PBD" ? "PBD (TP sahaja, tiada gred)" : "Peperiksaan (gred sahaja, tiada TP)"}</b> untuk <b>{k.nama}</b>: helaian <b>Murid</b> + {subjekKelas.length} helaian subjek ({subjekKelas.map((s) => s.kod).join(", ")}). Taip nama murid sekali dalam helaian Murid; nama muncul sendiri di semua subjek.
            </p>
          )}
          {bolehUrusKelas && (
            <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4 text-sm">
              <span className="text-muted">Kelas belum ada?</span>
              <button className="cursor-pointer font-medium text-rendah hover:underline" onClick={() => setForm("RENDAH")}>+ Kelas Rendah</button>
              <button className="cursor-pointer font-medium text-menengah hover:underline" onClick={() => setForm("MENENGAH")}>+ Kelas Menengah</button>
            </div>
          )}
        </Card>
      )}

      <div className="mt-6 grid gap-3 md:grid-cols-3">
        {[
          ["1", "Muat turun", "Pilih kelas & penilaian, muat turun Template Kelas."],
          ["2", "Isi dalam Excel", "Taip nama murid (helaian Murid) dan markah (helaian setiap subjek). TH = tidak hadir."],
          ["3", "Muat naik", "Pilih fail di atas, semak ringkasan, tekan Simpan. Gred & TP dikira serta-merta."],
        ].map(([n, t, d]) => (
          <Card key={n} className="flex gap-3 p-4">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-navy font-mono text-sm font-semibold text-white">{n}</span>
            <div><p className="font-semibold">{t}</p><p className="text-sm text-muted">{d}</p></div>
          </Card>
        ))}
      </div>

      {/* Semakan sebelum simpan */}
      <Modal open={!!semak} onClose={() => setSemak(null)} title="Semak sebelum simpan" wide>
        {semak && (() => {
          const { rancangan: r, hasil: h } = semak;
          const namaSub = (id: string) => subjek.find((s) => s.id === id)?.nama ?? id;
          const jumlah = r.ringkasan.reduce((a, x) => a + x.dikemas, 0);
          return (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2 text-sm">
                <span className="rounded-lg bg-slate-100 px-3 py-1.5"><b>{semak.kelas.nama}</b> · {semak.jenisNama || "—"}</span>
                <span className="rounded-lg bg-slate-100 px-3 py-1.5">Sumber: {semak.sumber}</span>
                <span className="rounded-lg bg-emerald-50 px-3 py-1.5 text-emerald-900"><b>{jumlah}</b> markah akan disimpan</span>
                {r.muridBaru.length > 0 && <span className="rounded-lg bg-sky-50 px-3 py-1.5 text-sky-900"><UserPlus className="mr-1 inline size-4" aria-hidden /><b>{r.muridBaru.length}</b> murid baharu</span>}
              </div>
              {h.amaran.map((a) => <p key={a} className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">{a}</p>)}
              {r.muridBaru.length > 0 && (
                <details className="rounded-xl border border-line p-3 text-sm">
                  <summary className="cursor-pointer font-medium">Murid baharu ({r.muridBaru.length})</summary>
                  <ul className="mt-2 grid gap-1 sm:grid-cols-2">{r.muridBaru.map((p) => <li key={p.id}>{p.nama}{p.noId && <span className="text-muted"> · {p.noId}</span>}</li>)}</ul>
                </details>
              )}
              {r.ringkasan.length > 0 && r.ringkasan.every((x) => !x.dikemas && !x.ralat && !x.disekat) && (
                <p className="rounded-lg bg-slate-100 px-3 py-2 text-sm">Tiada markah dalam fail ini{r.muridBaru.length ? " — hanya murid baharu akan disimpan." : "."}</p>
              )}
              {r.ringkasan.some((x) => x.dikemas || x.ralat || x.disekat) && (
                <div className="overflow-x-auto rounded-xl border border-line">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 text-left text-xs uppercase text-muted"><tr><th className="px-3 py-2">Subjek</th><th className="px-3 py-2 text-center">Disimpan</th><th className="px-3 py-2 text-center">Ralat</th><th className="px-3 py-2">Status</th></tr></thead>
                    <tbody>
                      {r.ringkasan.filter((x) => x.dikemas || x.ralat || x.disekat).map((x) => {
                        const sf = h.subjek.find((s) => s.subjekId === x.subjekId);
                        const ralat = sf?.baris.filter((b) => b.ralat.length) ?? [];
                        return (
                          <tr key={x.subjekId} className="border-t border-line/70 align-top">
                            <td className="px-3 py-2 font-medium">{namaSub(x.subjekId)}</td>
                            <td className="px-3 py-2 text-center font-mono">{x.dikemas}</td>
                            <td className={cx("px-3 py-2 text-center font-mono", x.ralat > 0 && "text-red-700")}>{x.ralat}</td>
                            <td className="px-3 py-2 text-xs">
                              {x.disekat ? (
                                <span className="inline-flex items-start gap-1 text-red-800"><XCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden />Tidak disimpan: {x.disekat}</span>
                              ) : x.dikemas ? (
                                <span className="inline-flex items-center gap-1 text-emerald-800"><CheckCircle2 className="size-3.5" aria-hidden />Sedia</span>
                              ) : (
                                <span className="text-muted">Tiada markah dalam fail</span>
                              )}
                              {ralat.length > 0 && (
                                <details className="mt-1">
                                  <summary className="cursor-pointer text-amber-800"><AlertTriangle className="mr-1 inline size-3.5" aria-hidden />{ralat.length} baris dilangkau</summary>
                                  <ul className="mt-1 space-y-0.5 text-amber-900">{ralat.slice(0, 20).map((b) => <li key={b.barisExcel}>Baris {b.barisExcel}: {b.ralat.join("; ")}</li>)}</ul>
                                </details>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  {r.ringkasan.some((x) => !x.dikemas && !x.ralat && !x.disekat) && (
                    <p className="border-t border-line px-3 py-2 text-xs text-muted">
                      {r.ringkasan.filter((x) => !x.dikemas && !x.ralat && !x.disekat).length} subjek lain tiada markah dalam fail (tidak diubah):{" "}
                      {r.ringkasan.filter((x) => !x.dikemas && !x.ralat && !x.disekat).map((x) => subjek.find((s) => s.id === x.subjekId)?.kod ?? x.subjekId).join(", ")}
                    </p>
                  )}
                </div>
              )}
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <div className="flex gap-2">
                  <Button variant="ghost" onClick={() => setSemak(null)}>Batal</Button>
                  <Button onClick={simpan} loading={sibuk === "simpan"} disabled={jumlah === 0 && r.muridBaru.length === 0}>Simpan semua</Button>
                </div>
              </div>
            </div>
          );
        })()}
      </Modal>
      <KelasForm open={!!form} onClose={() => setForm(null)} peringkat={form ?? "RENDAH"} onSaved={(kb) => setKelasId(kb.id)} />
    </div>
  );
}

export default function ExcelPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <ExcelInner />
    </Suspense>
  );
}
