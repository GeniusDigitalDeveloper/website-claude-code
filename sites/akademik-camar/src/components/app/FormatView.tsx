"use client";
import { Lock, Plus, RotateCcw, Save, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { TETAPAN_LALAI, TP_DARI_MARKAH } from "@/lib/defaults";
import type { FormatPerkiraan, Tetapan } from "@/lib/types";
import { Item, Page } from "../v6/motion";
import { Btn, PageHeader, Segmented } from "../v6/Shell";
import { Field, inputCls, useToast } from "./ui";

export function FormatView() {
  const { tetapan, simpanTetapan, peranan } = useStore();
  const toast = useToast();
  const boleh = peranan === "admin";
  const [t, setT] = useState<Tetapan>(tetapan);
  const [pr, setPr] = useState<"rendah" | "menengah" | "menengahAtas">("rendah");
  const [sibuk, setSibuk] = useState(false);
  useEffect(() => setT(tetapan), [tetapan]);
  const f = t[pr];
  const setF = (patch: Partial<FormatPerkiraan>) => setT({ ...t, [pr]: { ...f, ...patch } });

  const simpan = async () => {
    setSibuk(true);
    try {
      await simpanTetapan(t);
      toast("Format perkiraan disimpan. Semua keputusan dikira semula.");
    } catch (e) {
      toast(`Gagal simpan: ${(e as Error).message}`, "ralat");
    } finally {
      setSibuk(false);
    }
  };
  const num = (v: string) => (v === "" ? 0 : Number(v));

  return (
    <Page>
      <PageHeader
        title="Format"
        accent="perkiraan"
        sub={boleh ? "Ubah jalur gred, mata, TP dan cara kira keputusan akhir. Semua keputusan dikira semula serta-merta." : "Format perkiraan yang digunakan (hanya admin boleh ubah)."}
        actions={boleh && (
          <>
            <Btn icon={RotateCcw} onClick={() => { if (confirm("Kembalikan format lalai?")) setT({ ...TETAPAN_LALAI, tahunSemasa: t.tahunSemasa }); }}>Lalai</Btn>
            <Btn icon={Save} tone="crimson" onClick={simpan} disabled={sibuk}>{sibuk ? "Menyimpan…" : "Simpan"}</Btn>
          </>
        )}
      />
      {!boleh && <p className="mb-4 flex items-center gap-2 rounded-2xl bg-white/60 px-4 py-2 text-xs text-ink-soft"><Lock size={14} aria-hidden /> Paparan sahaja.</p>}

      <fieldset disabled={!boleh} className="min-w-0 space-y-4">
        <Item className="v6-card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Nama sistem"><input className={inputCls} value={t.namaSistem} onChange={(e) => setT({ ...t, namaSistem: e.target.value })} /></Field>
          <Field label="Tahun semasa"><input className={inputCls} inputMode="numeric" value={t.tahunSemasa} onChange={(e) => setT({ ...t, tahunSemasa: e.target.value.replace(/\D/g, "").slice(0, 4) })} /></Field>
          <Field label="Keputusan akhir dikira daripada">
            <select className={inputCls} value={t.keputusanAkhir.kaedah} onChange={(e) => setT({ ...t, keputusanAkhir: { ...t.keputusanAkhir, kaedah: e.target.value as "pilih" | "pemberat" } })}>
              <option value="pilih">Satu penilaian terpilih</option>
              <option value="pemberat">Purata berpemberat semua penilaian</option>
            </select>
          </Field>
          {t.keputusanAkhir.kaedah === "pilih" ? (
            <Field label="Penilaian akhir">
              <select className={inputCls} value={t.keputusanAkhir.penilaianId} onChange={(e) => setT({ ...t, keputusanAkhir: { ...t.keputusanAkhir, penilaianId: e.target.value } })}>
                {t.penilaian.map((p) => <option key={p.id} value={p.id}>{p.nama}</option>)}
              </select>
            </Field>
          ) : (
            <div className="text-xs text-ink-soft">Pemberat (%) ditetapkan dalam senarai penilaian di bawah.</div>
          )}
        </Item>

        <Item className="v6-card p-4">
          <p className="mb-2 text-sm font-semibold">Penilaian (peperiksaan) dalam setahun</p>
          <div className="space-y-2">
            {t.penilaian.map((p, i) => (
              <div key={i} className="grid grid-cols-[6rem_1fr_5.5rem_auto] items-center gap-2">
                <input className={inputCls} value={p.id} aria-label="ID" onChange={(e) => { const l = [...t.penilaian]; l[i] = { ...p, id: e.target.value.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12) }; setT({ ...t, penilaian: l }); }} />
                <input className={inputCls} value={p.nama} aria-label="Nama penilaian" onChange={(e) => { const l = [...t.penilaian]; l[i] = { ...p, nama: e.target.value }; setT({ ...t, penilaian: l }); }} />
                <input className={inputCls} inputMode="numeric" value={t.keputusanAkhir.pemberat[p.id] ?? 0} aria-label="Pemberat %" onChange={(e) => setT({ ...t, keputusanAkhir: { ...t.keputusanAkhir, pemberat: { ...t.keputusanAkhir.pemberat, [p.id]: num(e.target.value) } } })} />
                <button aria-label="Buang penilaian" className="grid h-11 w-11 cursor-pointer place-items-center rounded-xl text-bad hover:bg-bad-bg" onClick={() => setT({ ...t, penilaian: t.penilaian.filter((_, j) => j !== i) })}><Trash2 size={16} aria-hidden /></button>
              </div>
            ))}
          </div>
          {boleh && <div className="mt-2"><Btn icon={Plus} onClick={() => setT({ ...t, penilaian: [...t.penilaian, { id: `p${t.penilaian.length + 1}`, nama: "Penilaian baharu" }] })}>Penilaian</Btn></div>}
        </Item>

        <Segmented label="Format peringkat" value={pr} onChange={setPr} options={[{ id: "rendah", label: "Rendah (UASA)" }, { id: "menengah", label: "Ting. 1-3 (UASA)" }, { id: "menengahAtas", label: "Ting. 4-5" }]} />

        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-2">
          <Item className="v6-card p-4">
            <p className="mb-1 text-sm font-semibold">Bahagian A — Peperiksaan</p>
            <div className="mb-3 grid gap-2 sm:grid-cols-3">
              <Field label="Nama format"><input className={inputCls} value={f.namaFormat} onChange={(e) => setF({ namaFormat: e.target.value })} /></Field>
              <Field label="Nama purata gred"><input className={inputCls} value={f.namaPurataGred} onChange={(e) => setF({ namaPurataGred: e.target.value })} /></Field>
              <Field label="Markah minimum"><input className={inputCls} inputMode="numeric" value={f.lulusMin} onChange={(e) => setF({ lulusMin: num(e.target.value) })} /></Field>
              <Field label="Label lulus"><input className={inputCls} value={f.labelLulus} onChange={(e) => setF({ labelLulus: e.target.value })} /></Field>
              <Field label="Label belum lulus"><input className={inputCls} value={f.labelGagal} onChange={(e) => setF({ labelGagal: e.target.value })} /></Field>
              <Field label="Subjek wajib lulus (kod, koma)"><input className={inputCls} value={f.subjekWajibLulus.join(", ")} placeholder="kosong = semua subjek" onChange={(e) => setF({ subjekWajibLulus: e.target.value.toUpperCase().split(/[,\s]+/).filter(Boolean) })} /></Field>
            </div>
            <div className="v6-scroll overflow-x-auto">
              <table className="w-full min-w-[28rem] text-sm">
                <thead><tr className="text-left text-xs text-ink-soft"><th className="py-1">Gred</th><th>Min</th><th>Maks</th><th>Mata</th><th>Pencapaian</th><th /></tr></thead>
                <tbody>
                  {f.gred.map((g, i) => (
                    <tr key={i}>
                      {(["gred", "min", "max", "mata", "label"] as const).map((k) => (
                        <td key={k} className="py-0.5 pr-1">
                          <input className={`${inputCls} min-h-9 ${k === "label" ? "" : "w-16"}`} value={g[k]} aria-label={k} onChange={(e) => { const l = [...f.gred]; l[i] = { ...g, [k]: k === "gred" || k === "label" ? e.target.value : num(e.target.value) }; setF({ gred: l }); }} />
                        </td>
                      ))}
                      <td><button aria-label="Buang gred" className="grid h-9 w-9 cursor-pointer place-items-center rounded-lg text-bad hover:bg-bad-bg" onClick={() => setF({ gred: f.gred.filter((_, j) => j !== i) })}><Trash2 size={14} aria-hidden /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {boleh && <div className="mt-2"><Btn icon={Plus} onClick={() => setF({ gred: [...f.gred, { gred: "?", min: 0, max: 0, mata: 0, label: "" }] })}>Gred</Btn></div>}
            <p className="mt-4 mb-1 text-xs font-semibold text-ink-soft">Tafsiran {f.namaPurataGred} (had atas → label)</p>
            <div className="grid gap-1.5 sm:grid-cols-2">
              {f.tafsiranGP.map((x, i) => (
                <div key={i} className="grid grid-cols-[5rem_1fr] gap-1.5">
                  <input className={`${inputCls} min-h-9`} inputMode="decimal" value={x.hingga} aria-label="Had" onChange={(e) => { const l = [...f.tafsiranGP]; l[i] = { ...x, hingga: num(e.target.value) }; setF({ tafsiranGP: l }); }} />
                  <input className={`${inputCls} min-h-9`} value={x.label} aria-label="Label" onChange={(e) => { const l = [...f.tafsiranGP]; l[i] = { ...x, label: e.target.value }; setF({ tafsiranGP: l }); }} />
                </div>
              ))}
            </div>
          </Item>

          <div className="space-y-4">
            <Item className="v6-card p-4">
              <p className="mb-2 text-sm font-semibold">Bahagian B — Tahap Penguasaan</p>
              <div className="space-y-1.5">
                {["1", "2", "3", "4", "5", "6"].map((n) => (
                  <label key={n} className="grid grid-cols-[3rem_1fr] items-center gap-2 text-sm">
                    <b>TP{n}</b>
                    <input className={`${inputCls} min-h-9`} value={f.tpLabel[n] ?? ""} onChange={(e) => setF({ tpLabel: { ...f.tpLabel, [n]: e.target.value } })} />
                  </label>
                ))}
              </div>
              <details className="mt-3 text-xs">
                <summary className="cursor-pointer font-semibold text-ink-soft">Penerangan setiap TP</summary>
                <div className="mt-2 space-y-1.5">
                  {["1", "2", "3", "4", "5", "6"].map((n) => (
                    <label key={n} className="grid grid-cols-[3rem_1fr] items-start gap-2">
                      <b className="pt-2">TP{n}</b>
                      <textarea rows={2} className={inputCls} value={f.tpPenerangan?.[n] ?? ""} onChange={(e) => setF({ tpPenerangan: { ...f.tpPenerangan, [n]: e.target.value } })} />
                    </label>
                  ))}
                </div>
              </details>
              <div className="mt-2 w-48"><Field label="TP minimum dikira menguasai"><input className={inputCls} inputMode="numeric" value={f.tpMinimum} onChange={(e) => setF({ tpMinimum: num(e.target.value) })} /></Field></div>
            </Item>
            {(
              <Item className="v6-card p-4">
                <p className="text-sm font-semibold">Kiraan TP daripada markah</p>
                <p className="mb-2 text-xs text-ink-soft">Jika TP subjek tidak diisi, sistem kira TP daripada markah ikut jadual ini. Lajur: markah min · markah maks · TP.</p>
                <div className="space-y-1.5">
                  {(f.tpDariMarkah.length ? f.tpDariMarkah : TP_DARI_MARKAH).map((x, i) => (
                    <div key={i} className="grid grid-cols-[1fr_1fr_1fr] gap-1.5 text-sm">
                      {(["min", "max", "tp"] as const).map((k) => (
                        <input key={k} className={`${inputCls} min-h-9`} inputMode="numeric" value={x[k]} aria-label={k} onChange={(e) => { const l = [...(f.tpDariMarkah.length ? f.tpDariMarkah : TP_DARI_MARKAH)]; l[i] = { ...x, [k]: num(e.target.value) }; setF({ tpDariMarkah: l }); }} />
                      ))}
                    </div>
                  ))}
                </div>
              </Item>
            )}
            <Item className="v6-card p-4">
              <p className="mb-2 text-sm font-semibold">Subjek (susunan paparan)</p>
              <div className="space-y-1.5">
                {f.subjek.map((s, i) => (
                  <div key={i} className="grid grid-cols-[6rem_1fr_auto] gap-1.5">
                    <input className={`${inputCls} min-h-9`} value={s.kod} aria-label="Kod" onChange={(e) => { const l = [...f.subjek]; l[i] = { ...s, kod: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10) }; setF({ subjek: l }); }} />
                    <input className={`${inputCls} min-h-9`} value={s.nama} aria-label="Nama subjek" onChange={(e) => { const l = [...f.subjek]; l[i] = { ...s, nama: e.target.value }; setF({ subjek: l }); }} />
                    <button aria-label="Buang subjek" className="grid h-9 w-9 cursor-pointer place-items-center rounded-lg text-bad hover:bg-bad-bg" onClick={() => setF({ subjek: f.subjek.filter((_, j) => j !== i) })}><Trash2 size={14} aria-hidden /></button>
                  </div>
                ))}
              </div>
              {boleh && <div className="mt-2"><Btn icon={Plus} onClick={() => setF({ subjek: [...f.subjek, { kod: "", nama: "" }] })}>Subjek</Btn></div>}
            </Item>
          </div>
        </div>
      </fieldset>
    </Page>
  );
}
