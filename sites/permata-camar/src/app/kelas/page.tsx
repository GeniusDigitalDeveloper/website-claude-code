"use client";

import { CheckCircle2, ChevronRight, CircleDashed, ClipboardList, Download, FileSpreadsheet, ListChecks, PenLine, Pencil, Plus, Printer, Trash2, Upload, Users } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useApp } from "@/components/app-provider";
import { seksyenUntuk } from "@/lib/seksyen";
import { KelasForm } from "@/components/kelas-form";
import { Button, Card, Empty, Field, Input, Modal, PageHeader, PeringkatBadge, Spinner, Tabs, cx, muatTurun, namaFail, useSahkan } from "@/components/ui";
import type { MuridImport } from "@/lib/excel/import";
import { normalNama } from "@/lib/nama";
import { labelTahun, peraturan, type Kategori } from "@/lib/grading/skala";
import { PilihJenis } from "@/components/pilih-jenis";
import { getStore, type Tulis } from "@/lib/store";
import { kategoriJenis, type Markah, type Pelajar } from "@/lib/types";

function TabMurid({ kelasId, pelajar, boleh, muat }: { kelasId: string; pelajar: Pelajar[]; boleh: boolean; muat: () => Promise<void> }) {
  const { toast, tetapan, kelas } = useApp();
  const sahkan = useSahkan();
  const k = kelas.find((x) => x.id === kelasId)!;
  const [edit, setEdit] = useState<Pelajar | null | "baru">(null);
  const [nama, setNama] = useState("");
  const [noId, setNoId] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [imp, setImp] = useState<MuridImport[] | null>(null);
  const [cari, setCari] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const buka = (p: Pelajar | "baru") => {
    setEdit(p);
    setNama(p === "baru" ? "" : p.nama);
    setNoId(p === "baru" ? "" : p.noId);
  };

  const simpan = async (e: React.FormEvent) => {
    e.preventDefault();
    setSibuk(true);
    try {
      const id = edit && edit !== "baru" ? edit.id : `p-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
      await getStore().set("pelajar", id, { id, nama: nama.trim().replace(/\s+/g, " ").toUpperCase(), noId: noId.trim(), kelasId });
      await muat();
      toast("Murid disimpan.");
      setEdit(null);
    } catch (err) {
      toast("Gagal simpan: " + (err as Error).message, "ralat");
    } finally {
      setSibuk(false);
    }
  };

  const padam = async (p: Pelajar) => {
    if (!(await sahkan({ tajuk: `Padam ${p.nama}?`, mesej: "Markah murid ini tidak akan dipaparkan lagi.", ya: "Padam murid", bahaya: true }))) return;
    try {
      await getStore().remove("pelajar", p.id);
      await muat();
      toast("Murid dipadam.");
    } catch (err) {
      toast("Gagal padam: " + (err as Error).message, "ralat");
    }
  };

  const pilihFail = async (f: File) => {
    try {
      const { bacaFail, importMurid } = await import("@/lib/excel/import");
      const r = importMurid(bacaFail(await f.arrayBuffer()));
      if (r.ralatFail) return toast(r.ralatFail, "ralat");
      const ada = new Set(pelajar.map((p) => normalNama(p.nama)));
      setImp(r.murid.map((m) => (ada.has(normalNama(m.nama)) && !m.ralat ? { ...m, ralat: "Sudah ada dalam kelas" } : m)));
    } catch (err) {
      toast("Fail tidak dapat dibaca: " + (err as Error).message, "ralat");
    }
  };

  const sahImport = async () => {
    if (!imp) return;
    const baru = imp.filter((m) => !m.ralat);
    setSibuk(true);
    try {
      const t = Date.now().toString(36);
      const ops: Tulis[] = baru.map((m, i) => {
        const id = `p-${t}${i.toString(36)}${Math.random().toString(36).slice(2, 5)}`;
        return { col: "pelajar", id, data: { id, nama: m.nama, noId: m.noId, kelasId } };
      });
      await getStore().batch(ops);
      await muat();
      toast(`${baru.length} murid ditambah.`);
      setImp(null);
    } catch (err) {
      toast("Gagal import: " + (err as Error).message, "ralat");
    } finally {
      setSibuk(false);
    }
  };

  const tapis = pelajar.filter((p) => !cari || normalNama(p.nama).includes(normalNama(cari)) || p.noId.includes(cari));

  return (
    <Card>
      <div className="flex flex-col gap-3 border-b border-line p-4 md:flex-row md:items-center md:justify-between">
        <Input placeholder="Cari nama / No. ID" value={cari} onChange={(e) => setCari(e.target.value)} className="md:max-w-xs" aria-label="Cari murid" />
        {boleh && (
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={async () => muatTurun(await (await import("@/lib/excel/template")).janaTemplateMurid(tetapan, k), namaFail("Template-Murid", k.nama) + ".xlsx")}>
              <Download className="size-4" aria-hidden /> Template murid
            </Button>
            <Button size="sm" variant="secondary" onClick={() => fileRef.current?.click()}>
              <Upload className="size-4" aria-hidden /> Import Excel
            </Button>
            <Button size="sm" onClick={() => buka("baru")}>
              <Plus className="size-4" aria-hidden /> Tambah murid
            </Button>
            <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv,.ods" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) pilihFail(f); e.target.value = ""; }} />
          </div>
        )}
      </div>
      {pelajar.length === 0 ? (
        <Empty icon={<Users className="size-6" />} title="Belum ada murid">Tambah murid satu-satu atau import daripada Excel menggunakan template murid.</Empty>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="w-12 px-4 py-2.5">Bil</th>
                <th className="px-4 py-2.5">Nama</th>
                <th className="px-4 py-2.5">No. ID</th>
                {boleh && <th className="w-24 px-4 py-2.5"><span className="sr-only">Tindakan</span></th>}
              </tr>
            </thead>
            <tbody>
              {tapis.map((p, i) => (
                <tr key={p.id} className="border-t border-line/70">
                  <td className="px-4 py-2.5 text-muted">{i + 1}</td>
                  <td className="px-4 py-2.5 font-medium">{p.nama}</td>
                  <td className="px-4 py-2.5 font-mono text-xs text-muted">{p.noId || "–"}</td>
                  {boleh && (
                    <td className="px-4 py-1.5 text-right">
                      <button onClick={() => buka(p)} aria-label={`Ubah ${p.nama}`} className="cursor-pointer rounded-lg p-2 text-muted hover:bg-slate-100 hover:text-fg"><Pencil className="size-4" /></button>
                      <button onClick={() => padam(p)} aria-label={`Padam ${p.nama}`} className="cursor-pointer rounded-lg p-2 text-muted hover:bg-red-50 hover:text-red-700"><Trash2 className="size-4" /></button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={edit !== null} onClose={() => setEdit(null)} title={edit === "baru" ? "Tambah murid" : "Ubah murid"}>
        <form onSubmit={simpan} className="space-y-4">
          <Field label="Nama penuh"><Input required value={nama} onChange={(e) => setNama(e.target.value)} /></Field>
          <Field label="No. ID / MyKid / No. KP (pilihan)" hint="Membantu padanan tepat semasa import markah daripada Excel."><Input value={noId} onChange={(e) => setNoId(e.target.value)} /></Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setEdit(null)}>Batal</Button>
            <Button type="submit" loading={sibuk}>Simpan</Button>
          </div>
        </form>
      </Modal>

      <Modal open={imp !== null} onClose={() => setImp(null)} title="Semak import murid" wide>
        {imp && (
          <div className="space-y-4">
            <p className="text-sm text-muted">
              <b className="text-fg">{imp.filter((m) => !m.ralat).length}</b> murid akan ditambah. Baris bertanda merah akan dilangkau.
            </p>
            <div className="max-h-96 overflow-auto rounded-xl border border-line">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-slate-50 text-left text-xs uppercase text-muted">
                  <tr><th className="px-3 py-2">Baris</th><th className="px-3 py-2">Nama</th><th className="px-3 py-2">No. ID</th><th className="px-3 py-2">Status</th></tr>
                </thead>
                <tbody>
                  {imp.map((m) => (
                    <tr key={m.baris} className={cx("border-t border-line/70", m.ralat && "bg-red-50")}>
                      <td className="px-3 py-2 text-muted">{m.baris}</td>
                      <td className="px-3 py-2 font-medium">{m.nama}</td>
                      <td className="px-3 py-2 font-mono text-xs">{m.noId || "–"}</td>
                      <td className="px-3 py-2 text-xs">{m.ralat ? <span className="text-red-800">{m.ralat}</span> : <span className="text-emerald-800">Baharu</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setImp(null)}>Batal</Button>
              <Button onClick={sahImport} loading={sibuk} disabled={!imp.some((m) => !m.ralat)}>Tambah murid</Button>
            </div>
          </div>
        )}
      </Modal>
    </Card>
  );
}

function TabMarkah({ kelasId, jenisId, setJenisId, markah, bilMurid }: { kelasId: string; jenisId: string; setJenisId: (j: string) => void; markah: Markah[]; bilMurid: number }) {
  const { kelas, subjek, jenis, skala } = useApp();
  const k = kelas.find((x) => x.id === kelasId)!;
  const jenisSesuai = jenis.filter((j) => j.peringkat === "SEMUA" || j.peringkat === k.peringkat);
  const kat: Kategori = kategoriJenis(jenis.find((j) => j.id === jenisId));
  const pbd = kat === "PBD";
  const pr = peraturan(k.peringkat, k.tahun, kat);
  const tukarKategori = (c: Kategori) => {
    if (c === kat) return;
    const pertama = jenisSesuai.find((j) => kategoriJenis(j) === c);
    if (pertama) setJenisId(pertama.id);
  };
  const terang = pbd
    ? pr.adaMarkah
      ? `Isi markah pentaksiran PBD (berasingan daripada markah peperiksaan) → TP dikira automatik (${skala.TP_RENDAH.nama}). Tiada gred di bahagian ini.`
      : "Pilih TP1–TP6 bagi setiap murid (bukti pembelajaran / DSKP). Tiada markah dan tiada gred di bahagian ini."
    : pr.skalaGred
      ? `Isi markah peperiksaan → gred dikira automatik (${skala[pr.skalaGred].nama}). Tiada TP di bahagian ini.`
      : "Isi markah peperiksaan → peratus → gred. Tiada TP di bahagian ini.";
  const subs = k.subjekIds.map((id) => subjek.find((s) => s.id === id)).filter(Boolean) as typeof subjek;
  const bySub = new Map(markah.filter((m) => m.jenisId === jenisId).map((m) => [m.subjekId, m]));
  const q = (sid: string) => `kelas=${encodeURIComponent(kelasId)}&jenis=${encodeURIComponent(jenisId)}&subjek=${encodeURIComponent(sid)}`;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2" role="tablist" aria-label="Bahagian penilaian">
        {(["PEPERIKSAAN", "PBD"] as const).map((c) => {
          const aktif = kat === c;
          return (
            <button
              key={c}
              role="tab"
              aria-selected={aktif}
              onClick={() => tukarKategori(c)}
              className={cx(
                "flex cursor-pointer items-center gap-3 rounded-2xl border-2 p-4 text-left transition-colors",
                aktif ? (c === "PBD" ? "border-teal-600 bg-teal-50" : "border-blue-600 bg-blue-50") : "border-line bg-white/70 hover:bg-white",
              )}
            >
              <span className={cx("flex size-10 shrink-0 items-center justify-center rounded-xl text-white", c === "PBD" ? "bg-teal-700" : "bg-blue-600")}>
                {c === "PBD" ? <ListChecks className="size-5" aria-hidden /> : <PenLine className="size-5" aria-hidden />}
              </span>
              <span>
                <span className="block font-semibold">{c === "PBD" ? "PBD → Tahap Penguasaan (TP)" : "Peperiksaan → Gred"}</span>
                <span className="block text-xs text-muted">{c === "PBD" ? "Pentaksiran Bilik Darjah" : "Ujian & peperiksaan bertulis"}</span>
              </span>
            </button>
          );
        })}
      </div>
      <Card className="flex flex-col gap-3 p-4 md:flex-row md:items-end md:justify-between">
        <div className="md:w-96">
          <PilihJenis id="kelas-jenis" peringkat={k.peringkat} value={jenisId} onChange={setJenisId} />
          <p className="mt-2 text-xs text-muted">{terang}</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
        <Link href={`/excel/?kelas=${encodeURIComponent(kelasId)}&jenis=${encodeURIComponent(jenisId)}`}>
          <Button variant="secondary" className="w-full md:w-auto">
            <FileSpreadsheet className="size-4" aria-hidden /> Excel (semua subjek)
          </Button>
        </Link>
        <Link href={`/keputusan/?kelas=${encodeURIComponent(kelasId)}&jenis=${encodeURIComponent(jenisId)}`}>
          <Button variant={k.peringkat === "RENDAH" ? "rendah" : "menengah"} className="w-full md:w-auto">
            <Printer className="size-4" aria-hidden /> {pbd ? "Laporan TP, PDF & Excel" : "Keputusan, PDF & Excel"}
          </Button>
        </Link>
        </div>
      </Card>
      {subs.length === 0 ? (
        <Card><Empty icon={<ClipboardList className="size-6" />} title="Tiada subjek">Ubah kelas untuk memilih subjek.</Empty></Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {subs.map((s) => {
            const m = bySub.get(s.id);
            const diisi = m ? Object.values(m.data).filter((e) => e.k.some((v) => v !== null) || e.tp).length : 0;
            const penuh = bilMurid > 0 && diisi >= bilMurid;
            return (
              <Link key={s.id} href={`/markah/?${q(s.id)}`} className="group">
                <Card className="flex items-center gap-3 p-4 transition-shadow group-hover:shadow-lg">
                  {penuh ? <CheckCircle2 className="size-6 shrink-0 text-emerald-600" aria-label="Lengkap" /> : <CircleDashed className="size-6 shrink-0 text-slate-400" aria-label="Belum lengkap" />}
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold">{s.nama}</div>
                    <div className="text-xs text-muted">
                      <span className="font-mono">{s.kod}</span> · {diisi}/{bilMurid} murid diisi
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
                      <div className={cx("h-full rounded-full", penuh ? "bg-emerald-500" : "bg-sky-500")} style={{ width: `${bilMurid ? Math.min(100, (diisi / bilMurid) * 100) : 0}%` }} />
                    </div>
                  </div>
                  <ChevronRight className="size-5 text-slate-400" aria-hidden />
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

function KelasInner() {
  const sp = useSearchParams();
  const router = useRouter();
  const id = sp.get("id") ?? "";
  const { kelas, jenis, isAdmin, bolehUrusKelas, bolehUbahKelas, toast, muatSemula } = useApp();
  const sahkan = useSahkan();
  const k = kelas.find((x) => x.id === id);
  const [tab, setTab] = useState<"markah" | "murid">((sp.get("tab") as "murid") ?? "markah");
  const [pelajar, setPelajar] = useState<Pelajar[] | null>(null);
  const [markah, setMarkah] = useState<Markah[]>([]);
  const [jenisId, setJenisIdState] = useState(sp.get("jenis") ?? "");
  const [form, setForm] = useState(false);

  const setJenisId = (j: string) => {
    setJenisIdState(j);
    try { localStorage.setItem("pc:jenis", j); } catch {}
  };

  useEffect(() => {
    if (jenisId || !k) return;
    const sesuai = jenis.filter((j) => j.peringkat === "SEMUA" || j.peringkat === k.peringkat);
    let simpan = "";
    try { simpan = localStorage.getItem("pc:jenis") ?? ""; } catch {}
    setJenisIdState(sesuai.find((j) => j.id === simpan)?.id ?? sesuai[0]?.id ?? "");
  }, [jenis, jenisId, k]);

  const muat = useCallback(async () => {
    const st = getStore();
    const [p, m] = await Promise.all([st.list<Pelajar>("pelajar", ["kelasId", id]), st.list<Markah>("markah", ["kelasId", id])]);
    setPelajar(p.sort((a, b) => a.nama.localeCompare(b.nama, "ms")));
    setMarkah(m);
  }, [id]);

  useEffect(() => {
    if (id) muat().catch((e) => toast(String(e), "ralat"));
  }, [id, muat, toast]);

  const boleh = useMemo(() => bolehUbahKelas(id), [bolehUbahKelas, id]);

  if (!k) return <Card><Empty icon={<FileSpreadsheet className="size-6" />} title="Kelas tidak dijumpai"><Link className="font-medium text-sky-800 underline" href="/">Kembali ke utama</Link></Empty></Card>;

  const padamKelas = async () => {
    if (!pelajar) return;
    if (!(await sahkan({ tajuk: `Padam kelas ${k.nama}?`, mesej: `Kelas ini beserta ${pelajar.length} murid dan semua markahnya akan dipadam. Tindakan ini tidak boleh dibatalkan.`, ya: "Padam kelas", bahaya: true }))) return;
    try {
      const ops: Tulis[] = [
        ...pelajar.map((p) => ({ col: "pelajar" as const, id: p.id, data: null })),
        ...markah.map((m) => ({ col: "markah" as const, id: m.id, data: null })),
        { col: "kelas", id: k.id, data: null },
      ];
      await getStore().batch(ops);
      await muatSemula();
      toast("Kelas dipadam.");
      router.push(k.peringkat === "RENDAH" ? "/rendah/" : "/menengah/");
    } catch (e) {
      toast("Gagal padam: " + (e as Error).message, "ralat");
    }
  };

  return (
    <div>
      <PageHeader
        seksyen={seksyenUntuk("/kelas", k.peringkat)}
        eyebrow={<PeringkatBadge peringkat={k.peringkat} />}
        title={k.nama}
        sub={<>{labelTahun(k.peringkat, k.tahun)} · Sesi {k.sesi}{k.guruKelas ? ` · Guru kelas: ${k.guruKelas}` : ""}</>}
        actions={bolehUrusKelas && (
          <>
            <Button variant="secondary" size="sm" onClick={() => setForm(true)}><Pencil className="size-4" aria-hidden /> Ubah kelas</Button>
            {isAdmin && <Button variant="ghost" size="sm" onClick={padamKelas} className="text-red-700 hover:bg-red-50 hover:text-red-800"><Trash2 className="size-4" aria-hidden /> Padam</Button>}
          </>
        )}
      />
      {!boleh && <p className="mb-4 rounded-xl bg-sky-50 px-4 py-2.5 text-sm text-sky-900">Anda boleh melihat kelas ini. Hanya admin atau guru/warden yang ditugaskan boleh mengubah markah.</p>}
      <div className="mb-4">
        <Tabs value={tab} onChange={setTab} items={[{ id: "markah", label: "Markah", icon: <ClipboardList className="size-4" aria-hidden /> }, { id: "murid", label: `Murid (${pelajar?.length ?? 0})`, icon: <Users className="size-4" aria-hidden /> }]} />
      </div>
      {pelajar === null ? <Spinner /> : tab === "murid" ? (
        <TabMurid kelasId={id} pelajar={pelajar} boleh={boleh} muat={muat} />
      ) : (
        <TabMarkah kelasId={id} jenisId={jenisId} setJenisId={setJenisId} markah={markah} bilMurid={pelajar.length} />
      )}
      <KelasForm open={form} onClose={() => setForm(false)} peringkat={k.peringkat} kelas={k} />
    </div>
  );
}

export default function KelasPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <KelasInner />
    </Suspense>
  );
}
