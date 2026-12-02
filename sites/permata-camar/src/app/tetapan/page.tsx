"use client";

import { ClipboardList, Layers, Pencil, Plus, RotateCcw, Ruler, School, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useApp } from "@/components/app-provider";
import { ModDaftarCard } from "@/components/mod-daftar";
import { Button, Card, Empty, Field, Input, KodBadge, Modal, PageHeader, Select, Tabs, cx, useSahkan } from "@/components/ui";
import { SKALA_DEFAULT, TP_MENENGAH_DESKRIPTOR, semakSkala, type Band, type SkalaId } from "@/lib/grading/skala";
import { getStore } from "@/lib/store";
import { resetDemo } from "@/lib/store/local";
import { kategoriJenis, type JenisPenilaian, type Peringkat, type Subjek } from "@/lib/types";

function TabSekolah() {
  const { tetapan, muatSemula, toast, mod } = useApp();
  const sahkan = useSahkan();
  const [nama, setNama] = useState(tetapan.namaSekolah);
  const [sesi, setSesi] = useState(tetapan.sesiSemasa);
  const [alamat, setAlamat] = useState(tetapan.alamat ?? "");
  const [sibuk, setSibuk] = useState(false);
  const simpan = async (e: React.FormEvent) => {
    e.preventDefault();
    setSibuk(true);
    try {
      await getStore().set("tetapan", "app", { namaSekolah: nama.trim(), sesiSemasa: sesi.trim(), alamat: alamat.trim() });
      await muatSemula();
      toast("Tetapan disimpan.");
    } catch (err) {
      toast(String(err), "ralat");
    } finally {
      setSibuk(false);
    }
  };
  return (
    <div className="space-y-4">
      <ModDaftarCard />
      <Card className="p-5">
        <form onSubmit={simpan} className="grid gap-4 md:grid-cols-2">
          <Field label="Nama sekolah / institusi" hint="Dipaparkan pada slip PDF dan fail Excel."><Input required value={nama} onChange={(e) => setNama(e.target.value)} /></Field>
          <Field label="Sesi akademik semasa" hint="Default untuk kelas baharu."><Input required value={sesi} onChange={(e) => setSesi(e.target.value)} /></Field>
          <Field label="Alamat (pilihan)" className="md:col-span-2"><Input value={alamat} onChange={(e) => setAlamat(e.target.value)} /></Field>
          <div className="md:col-span-2"><Button type="submit" loading={sibuk}>Simpan</Button></div>
        </form>
      </Card>
      {mod === "demo" && (
        <Card className="flex flex-col items-start gap-3 p-5 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="font-semibold">Set semula data demo</p>
            <p className="text-sm text-muted">Padam semua kelas, murid dan markah dalam browser ini.</p>
          </div>
          <Button variant="danger" onClick={async () => { if (await sahkan({ tajuk: "Set semula data demo?", mesej: "Semua kelas, murid dan markah dalam browser ini akan dipadam.", ya: "Padam semua", bahaya: true })) { resetDemo(); location.href = "/"; } }}>
            <RotateCcw className="size-4" aria-hidden /> Set semula
          </Button>
        </Card>
      )}
    </div>
  );
}

function TabJenis() {
  const { jenis, muatSemula, toast } = useApp();
  const sahkan = useSahkan();
  const [edit, setEdit] = useState<JenisPenilaian | null>(null);
  const simpan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!edit) return;
    try {
      const id = edit.id || `J${Date.now().toString(36).toUpperCase()}`;
      await getStore().set("jenis", id, { ...edit, id, nama: edit.nama.trim() });
      await muatSemula();
      toast("Jenis penilaian disimpan.");
      setEdit(null);
    } catch (err) {
      toast(String(err), "ralat");
    }
  };
  const padam = async (j: JenisPenilaian) => {
    if (!(await sahkan({ tajuk: `Padam "${j.nama}"?`, mesej: "Markah yang sudah diisi untuk penilaian ini tidak akan dipaparkan lagi.", ya: "Padam", bahaya: true }))) return;
    await getStore().remove("jenis", j.id);
    await muatSemula();
  };
  return (
    <Card>
      <div className="flex items-center justify-between border-b border-line p-4">
        <p className="text-sm text-muted">Senarai penilaian yang boleh dipilih guru semasa mengisi markah.</p>
        <Button size="sm" onClick={() => setEdit({ id: "", nama: "", peringkat: "SEMUA", susunan: (jenis.at(-1)?.susunan ?? 0) + 1, kategori: "PEPERIKSAAN" })}><Plus className="size-4" aria-hidden /> Tambah</Button>
      </div>
      <ul>
        {jenis.map((j) => (
          <li key={j.id} className="flex items-center gap-3 border-b border-line/70 px-4 py-3 last:border-0">
            <span className="w-8 font-mono text-xs text-muted">{j.susunan}</span>
            <div className="flex-1">
              <div className="font-medium">{j.nama}</div>
              <div className="text-xs text-muted">
                <span className={cx("mr-2 rounded-full px-2 py-0.5 font-semibold", kategoriJenis(j) === "PBD" ? "bg-teal-100 text-teal-900" : "bg-indigo-100 text-indigo-900")}>
                  {kategoriJenis(j) === "PBD" ? "PBD → TP" : "Peperiksaan → Gred"}
                </span>
                {j.peringkat === "SEMUA" ? "Rendah & Menengah" : j.peringkat === "RENDAH" ? "Sekolah Rendah sahaja" : "Sekolah Menengah sahaja"}
              </div>
            </div>
            <button onClick={() => setEdit(j)} aria-label={`Ubah ${j.nama}`} className="cursor-pointer rounded-lg p-2 text-muted hover:bg-slate-100"><Pencil className="size-4" /></button>
            <button onClick={() => padam(j)} aria-label={`Padam ${j.nama}`} className="cursor-pointer rounded-lg p-2 text-muted hover:bg-red-50 hover:text-red-700"><Trash2 className="size-4" /></button>
          </li>
        ))}
      </ul>
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? "Ubah jenis penilaian" : "Jenis penilaian baharu"}>
        {edit && (
          <form onSubmit={simpan} className="space-y-4">
            <Field label="Nama"><Input required value={edit.nama} onChange={(e) => setEdit({ ...edit, nama: e.target.value })} placeholder="cth. Ujian Bulanan 3" /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Bahagian" className="col-span-2">
                <Select value={kategoriJenis(edit)} onChange={(e) => setEdit({ ...edit, kategori: e.target.value as "PEPERIKSAAN" | "PBD" })}>
                  <option value="PEPERIKSAAN">Peperiksaan → Gred (markah, peratus, gred)</option>
                  <option value="PBD">PBD → Tahap Penguasaan (TP)</option>
                </Select>
              </Field>
              <Field label="Untuk">
                <Select value={edit.peringkat} onChange={(e) => setEdit({ ...edit, peringkat: e.target.value as JenisPenilaian["peringkat"] })}>
                  <option value="SEMUA">Rendah & Menengah</option>
                  <option value="RENDAH">Sekolah Rendah</option>
                  <option value="MENENGAH">Sekolah Menengah</option>
                </Select>
              </Field>
              <Field label="Susunan"><Input type="number" value={edit.susunan} onChange={(e) => setEdit({ ...edit, susunan: Number(e.target.value) })} /></Field>
            </div>
            <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setEdit(null)}>Batal</Button><Button type="submit">Simpan</Button></div>
          </form>
        )}
      </Modal>
    </Card>
  );
}

function TabSubjek() {
  const { subjek, muatSemula, toast } = useApp();
  const [peringkat, setPeringkat] = useState<Peringkat>("RENDAH");
  const [edit, setEdit] = useState<Subjek | null>(null);
  const [tahunTeks, setTahunTeks] = useState("");
  const [kertasTeks, setKertasTeks] = useState("");
  const senarai = subjek.filter((s) => s.peringkat === peringkat).sort((a, b) => a.nama.localeCompare(b.nama, "ms"));
  const maxT = peringkat === "RENDAH" ? 6 : 5;

  const buka = (s: Subjek) => {
    setEdit(s);
    setTahunTeks(s.tahun.join(","));
    setKertasTeks(s.kertas.map((k) => k.markahPenuh).join(","));
  };
  const simpan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!edit) return;
    const tahun = [...new Set(tahunTeks.split(/[,\s]+/).map(Number).filter((n) => Number.isInteger(n) && n >= 1 && n <= maxT))].sort();
    const penuh = kertasTeks.split(/[,\s]+/).map(Number).filter((n) => n > 0);
    if (!tahun.length) return toast(`Isi ${peringkat === "RENDAH" ? "tahun" : "tingkatan"} 1–${maxT}.`, "ralat");
    if (!penuh.length) return toast("Isi markah penuh sekurang-kurangnya satu kertas.", "ralat");
    const kod = edit.kod.trim().toUpperCase();
    const id = edit.id || `${peringkat === "RENDAH" ? "R" : "M"}-${kod}`;
    if (!edit.id && subjek.some((s) => s.id === id)) return toast("Kod subjek sudah wujud.", "ralat");
    try {
      await getStore().set("subjek", id, { ...edit, id, kod, nama: edit.nama.trim(), tahun, kertas: penuh.map((m, i) => ({ nama: `Kertas ${i + 1}`, markahPenuh: m })) });
      await muatSemula();
      toast("Subjek disimpan.");
      setEdit(null);
    } catch (err) {
      toast(String(err), "ralat");
    }
  };
  const togol = async (s: Subjek) => {
    await getStore().set("subjek", s.id, { ...s, aktif: !s.aktif });
    await muatSemula();
  };

  return (
    <Card>
      <div className="flex flex-col gap-3 border-b border-line p-4 md:flex-row md:items-center md:justify-between">
        <Tabs value={peringkat} onChange={setPeringkat} items={[{ id: "RENDAH", label: "Sekolah Rendah" }, { id: "MENENGAH", label: "Sekolah Menengah" }]} />
        <Button size="sm" onClick={() => buka({ id: "", kod: "", nama: "", peringkat, tahun: Array.from({ length: maxT }, (_, i) => i + 1), kertas: [{ nama: "Kertas 1", markahPenuh: 100 }], aktif: true })}>
          <Plus className="size-4" aria-hidden /> Subjek baharu
        </Button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase text-muted">
            <tr><th className="px-4 py-2.5">Kod</th><th className="px-4 py-2.5">Subjek</th><th className="px-4 py-2.5">{peringkat === "RENDAH" ? "Tahun" : "Tingkatan"}</th><th className="px-4 py-2.5">Markah penuh default</th><th className="px-4 py-2.5">Aktif</th><th /></tr>
          </thead>
          <tbody>
            {senarai.map((s) => (
              <tr key={s.id} className={cx("border-t border-line/70", !s.aktif && "opacity-60")}>
                <td className="px-4 py-2 font-mono text-xs">{s.kod}</td>
                <td className="px-4 py-2 font-medium">{s.nama}</td>
                <td className="px-4 py-2 font-mono text-xs">{s.tahun.join(", ")}</td>
                <td className="px-4 py-2 font-mono text-xs">{s.kertas.map((k) => k.markahPenuh).join(" + ")}</td>
                <td className="px-4 py-2"><input type="checkbox" className="size-4 cursor-pointer accent-slate-800" checked={s.aktif} onChange={() => togol(s)} aria-label={`Aktifkan ${s.nama}`} /></td>
                <td className="px-4 py-1 text-right"><button onClick={() => buka(s)} aria-label={`Ubah ${s.nama}`} className="cursor-pointer rounded-lg p-2 text-muted hover:bg-slate-100"><Pencil className="size-4" /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? "Ubah subjek" : "Subjek baharu"}>
        {edit && (
          <form onSubmit={simpan} className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <Field label="Kod"><Input required disabled={!!edit.id} value={edit.kod} onChange={(e) => setEdit({ ...edit, kod: e.target.value })} maxLength={8} /></Field>
              <Field label="Nama subjek" className="col-span-2"><Input required value={edit.nama} onChange={(e) => setEdit({ ...edit, nama: e.target.value })} /></Field>
            </div>
            <Field label={peringkat === "RENDAH" ? "Tahun (pisahkan dengan koma)" : "Tingkatan (pisahkan dengan koma)"} hint={`cth. 1,2,3,4,5${peringkat === "RENDAH" ? ",6" : ""}`}><Input required value={tahunTeks} onChange={(e) => setTahunTeks(e.target.value)} /></Field>
            <Field label="Markah penuh setiap kertas (pisahkan dengan koma)" hint="cth. 100 untuk satu kertas, atau 40,60 untuk dua kertas. Guru boleh ubah bagi setiap penilaian."><Input required value={kertasTeks} onChange={(e) => setKertasTeks(e.target.value)} /></Field>
            <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setEdit(null)}>Batal</Button><Button type="submit">Simpan</Button></div>
          </form>
        )}
      </Modal>
    </Card>
  );
}

function EditorSkala({ id }: { id: SkalaId }) {
  const { skala, muatSemula, toast } = useApp();
  const sahkan = useSahkan();
  const s = skala[id];
  const [bands, setBands] = useState<Band[]>(s.bands);
  const [ubah, setUbah] = useState(false);
  useEffect(() => setBands(s.bands), [s.bands]);
  const ralat = semakSkala(bands);
  const simpan = async () => {
    try {
      await getStore().set("skala", id, { id, bands });
      await muatSemula();
      toast("Skala disimpan.");
      setUbah(false);
    } catch (err) {
      toast(String(err), "ralat");
    }
  };
  const asal = async () => {
    if (!(await sahkan({ tajuk: "Kembalikan skala asal?", mesej: "Skala ini akan dikembalikan kepada jadual asal (PDF sekolah).", ya: "Kembalikan" }))) return;
    await getStore().remove("skala", id);
    await muatSemula();
    setUbah(false);
    toast("Skala dikembalikan kepada asal.");
  };
  const berubah = JSON.stringify(s.bands) !== JSON.stringify(SKALA_DEFAULT[id].bands);
  return (
    <Card className="p-5">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold">{s.nama}</h3>
          <p className="text-xs text-muted">Sumber: {s.sumber}{berubah && <span className="ml-2 rounded bg-amber-100 px-1.5 font-semibold text-amber-900">Diubah</span>}</p>
        </div>
        <div className="flex gap-2">
          {berubah && <Button size="sm" variant="ghost" onClick={asal}><RotateCcw className="size-4" aria-hidden /> Asal</Button>}
          {!ubah && <Button size="sm" variant="secondary" onClick={() => setUbah(true)}><Pencil className="size-4" aria-hidden /> Ubah</Button>}
        </div>
      </div>
      <table className="w-full text-sm">
        <thead className="text-left text-xs uppercase text-muted"><tr><th className="py-1.5">Markah (%)</th><th className="py-1.5">Kod</th><th className="py-1.5">Tafsiran</th></tr></thead>
        <tbody>
          {bands.map((b, i) => (
            <tr key={i} className="border-t border-line/70">
              <td className="py-1.5 font-mono">
                {ubah ? (
                  <span className="flex items-center gap-1">
                    <input type="number" aria-label="Minimum" className="h-8 w-16 rounded-md border border-line px-1.5" value={b.min} onChange={(e) => setBands(bands.map((x, xi) => (xi === i ? { ...x, min: Number(e.target.value) } : x)))} />–
                    <input type="number" aria-label="Maksimum" className="h-8 w-16 rounded-md border border-line px-1.5" value={b.max} onChange={(e) => setBands(bands.map((x, xi) => (xi === i ? { ...x, max: Number(e.target.value) } : x)))} />
                  </span>
                ) : `${b.min}–${b.max}`}
              </td>
              <td className="py-1.5"><KodBadge kod={b.kod} /></td>
              <td className="py-1.5">{ubah ? <input aria-label="Tafsiran" className="h-8 w-full rounded-md border border-line px-2" value={b.tafsiran} onChange={(e) => setBands(bands.map((x, xi) => (xi === i ? { ...x, tafsiran: e.target.value } : x)))} /> : b.tafsiran}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-muted">{s.nota}</p>
      {ubah && (
        <div className="mt-3 space-y-2">
          {ralat.map((r) => <p key={r} className="rounded bg-red-50 px-2 py-1 text-xs text-red-800">{r}</p>)}
          <div className="flex gap-2">
            <Button size="sm" onClick={simpan} disabled={ralat.length > 0}>Simpan skala</Button>
            <Button size="sm" variant="ghost" onClick={() => { setBands(s.bands); setUbah(false); }}>Batal</Button>
          </div>
        </div>
      )}
    </Card>
  );
}

function TabSkala() {
  return (
    <div className="space-y-6">
      <p className="rounded-xl bg-sky-50 px-4 py-3 text-sm text-sky-900">
        Skala di bawah disalin daripada jadual PDF sekolah. Jika KPM atau sekolah menukar julat bagi sesi baharu, ubah di sini. Semua kiraan dan template Excel baharu akan mengikut skala terkini.
      </p>
      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-rendah">Sekolah Rendah</h2>
        <div className="grid gap-4 lg:grid-cols-2"><EditorSkala id="TP_RENDAH" /><EditorSkala id="GRED_UASA_RENDAH" /></div>
      </section>
      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-menengah">Sekolah Menengah</h2>
        <div className="grid gap-4 lg:grid-cols-2">
          <EditorSkala id="GRED_UASA_MR" />
          <EditorSkala id="GRED_MA" />
          <Card className="p-5 lg:col-span-2">
            <h3 className="font-semibold">Tahap Penguasaan Menengah (Tingkatan 1–5)</h3>
            <p className="mb-3 text-xs text-muted">Diisi oleh guru. Markah peperiksaan tidak ditukar terus kepada TP.</p>
            <div className="grid gap-2 md:grid-cols-2">
              {Object.entries(TP_MENENGAH_DESKRIPTOR).map(([tp, d]) => (
                <div key={tp} className="flex gap-3 rounded-xl border border-line bg-white/70 p-3">
                  <KodBadge kod={`TP${tp}`} />
                  <div className="text-sm"><div className="font-medium">{d.tafsiran}</div><div className="text-xs text-muted">{d.penerangan}</div></div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </section>
    </div>
  );
}

export default function TetapanPage() {
  const { isAdmin } = useApp();
  const [tab, setTab] = useState<"sekolah" | "jenis" | "subjek" | "skala">("sekolah");
  if (!isAdmin) return <Card><Empty icon={<School className="size-6" />} title="Untuk admin sahaja" /></Card>;
  return (
    <div>
      <PageHeader title="Tetapan" sub="Maklumat sekolah, jenis penilaian, subjek dan skala gred/TP." />
      <div className="mb-4">
        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { id: "sekolah", label: "Sekolah", icon: <School className="size-4" aria-hidden /> },
            { id: "jenis", label: "Penilaian", icon: <ClipboardList className="size-4" aria-hidden /> },
            { id: "subjek", label: "Subjek", icon: <Layers className="size-4" aria-hidden /> },
            { id: "skala", label: "Skala", icon: <Ruler className="size-4" aria-hidden /> },
          ]}
        />
      </div>
      {tab === "sekolah" && <TabSekolah />}
      {tab === "jenis" && <TabJenis />}
      {tab === "subjek" && <TabSubjek />}
      {tab === "skala" && <TabSkala />}
    </div>
  );
}
