"use client";
import { useSibuk } from "@/lib/kemaskini";
import { motion } from "motion/react";
import { Camera, Download, FileSpreadsheet, FolderOpen, ImagePlus, Loader2, Plus, Save, Trash2, UploadCloud } from "lucide-react";
import { useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { bacaFail, bacaGambar, barisTeksKeJadual, PENANDA_HALAMAN, type HasilBaca, type Jadual } from "@/lib/import";
import { gabungImport, petaAuto, type Pemetaan, type Peranan } from "@/lib/pemetaan";
import { gabungSlip, parseSlip, type DataSlip } from "@/lib/slipImport";
import { formatUntuk, gredUntuk, parseMarkah, susunSubjek, tpSetara } from "@/lib/grading";
import { muatTurunTemplat } from "@/lib/export";
import { BULAN, TAHAP_MENENGAH, TAHAP_RENDAH, USAHA } from "@/lib/defaults";
import type { Peringkat } from "@/lib/types";
import { Item, Page } from "../v6/motion";
import { Btn, PageHeader, Segmented } from "../v6/Shell";
import { Field, inputCls, useToast } from "./ui";

const keyPeranan = (p: Peranan) => (p.jenis === "markah" || p.jenis === "tp" ? `${p.jenis}:${p.kod}` : p.jenis);
type Mod = "senarai" | "slip";

export function ImportView() {
  const { tetapan, pelajar, simpanBanyak, simpanPelajar, peranan, namaPengguna, setNamaPengguna } = useStore();
  const toast = useToast();
  const [mod, setMod] = useState<Mod>("senarai");
  const [peringkat, setPeringkat] = useState<Peringkat>("rendah");
  const [tahap, setTahap] = useState("Tahun 1");
  const [kelas, setKelas] = useState("");
  const [tahun, setTahun] = useState(tetapan.tahunSemasa);
  const [penuh, setPenuh] = useState("100");
  const [bulan, setBulan] = useState(() => new Date().getMonth() + 1);
  const [pid, setPid] = useState(tetapan.keputusanAkhir.penilaianId || tetapan.penilaian.at(-1)?.id || "uasa");
  const [baca, setBaca] = useState<HasilBaca | null>(null);
  const [helaian, setHelaian] = useState(0);
  const [peta, setPeta] = useState<Pemetaan | null>(null);
  const [slip, setSlip] = useState<DataSlip | null>(null);
  const [kemajuan, setKemajuan] = useState<{ m: string; p?: number } | null>(null);
  const [seret, setSeret] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  const [autoDisimpan, setAutoDisimpan] = useState(false);
  useSibuk(!!kemajuan || sibuk || (!!baca && !autoDisimpan));
  const refExcel = useRef<HTMLInputElement>(null);
  const refKamera = useRef<HTMLInputElement>(null);
  const refGaleri = useRef<HTMLInputElement>(null);
  const refFail = useRef<HTMLInputElement>(null);

  const f = formatUntuk(tetapan, peringkat, undefined, tahap);
  const tahapList = peringkat === "menengah" ? TAHAP_MENENGAH : TAHAP_RENDAH;

  /** Lengkapkan slip dengan semua subjek format (cikgu isi yang OCR terlepas). */
  const lengkapSlip = (d: DataSlip): DataSlip => {
    const fs = formatUntuk(tetapan, d.peringkat, undefined, d.tahap || undefined);
    const ada = new Map(d.baris.map((b) => [b.kod, b]));
    const kods = susunSubjek(fs, [...fs.subjek.map((s) => s.kod), ...ada.keys()]);
    return { ...d, baris: kods.map((k) => ada.get(k) ?? { kod: k, markah: "", tp: "", usaha: "", penyataan: "", ulasan: "" }) };
  };

  const tanpaPenanda = (j: Jadual) => j.filter((r) => !r.some((c) => c.includes(PENANDA_HALAMAN)));
  /** Penilai bacaan OCR: bahagian subjek slip yang berjaya dibaca (0 = bukan slip). */
  const nilaiSlip = (baris: string[]) => parseSlip(barisTeksKeJadual(baris), f)?.skor ?? 0;

  const bukaHelaian = (h: HasilBaca, i: number, paksa?: Mod) => {
    const j = h.helaian[i].jadual;
    let s = parseSlip(j, f);
    if (s) {
      // Baca semula dengan format sebenar slip (rendah / T1-3 / T4-5) supaya semakan gred tepat
      const fs = formatUntuk(tetapan, s.peringkat, undefined, s.tahap || undefined);
      if (fs.namaFormat !== f.namaFormat) s = parseSlip(j, fs) ?? s;
    }
    const pilihMod: Mod = paksa ?? (s && (h.sumber === "gambar" || h.sumber === "pdf" || h.sumber === "word") ? "slip" : "senarai");
    setMod(pilihMod);
    setPeta(petaAuto(tanpaPenanda(j), f));
    const d = s ?? { nama: "", jantina: "", sekolah: "", tahap, kelas, tahun, ulasanGuruKelas: "", peringkat, baris: [] };
    if (s) {
      if (s.tahap) setTahap(s.tahap);
      setPeringkat(s.peringkat);
      if (s.tahun) setTahun(s.tahun);
    }
    setSlip(lengkapSlip(d));
    setAutoDisimpan(false);
    // Gambar / kamera / PDF imbasan: jika semua markah (atau TP) dibaca & sepadan format, terus simpan
    if (s?.lengkap && pilihMod === "slip" && !paksa) {
      const th = s.tahap || tahap;
      void simpanSlip({ s: lengkapSlip(d), peringkat: s.peringkat, tahap: th, tahun: s.tahun || tahun, auto: true });
    }
  };

  const proses = async (files: FileList | File[] | null) => {
    const arr = files ? Array.from(files) : [];
    if (!arr.length) return;
    setKemajuan({ m: "Membuka fail…", p: 3 });
    try {
      const semuaGambar = arr.every((x) => x.type.startsWith("image/") || /\.(jpe?g|png|webp|heic|heif|bmp|gif)$/i.test(x.name));
      const h = semuaGambar && arr.length > 1 ? await bacaGambar(arr, (m, p) => setKemajuan({ m, p }), nilaiSlip) : await bacaFail(arr[0], (m, p) => setKemajuan({ m, p }), nilaiSlip);
      setBaca(h);
      setHelaian(0);
      bukaHelaian(h, 0);
      if (h.nota) toast(h.nota);
    } catch (e) {
      toast((e as Error).message || "Fail tidak dapat dibaca.", "ralat");
    } finally {
      setKemajuan(null);
    }
  };

  const tukarPeringkat = (pr: Peringkat) => {
    setPeringkat(pr);
    const t = pr === "menengah" ? "Tingkatan 1" : "Tahun 1";
    setTahap(t);
    if (baca && mod === "senarai") setPeta(petaAuto(tanpaPenanda(baca.helaian[helaian].jadual), formatUntuk(tetapan, pr, undefined, t)));
    if (slip) setSlip(lengkapSlip({ ...slip, peringkat: pr, tahap: t }));
  };

  const pratonton = peta ? gabungImport(peta, { peringkat, tahap, kelas, tahun, penilaianId: pid, markahPenuh: Number(penuh) || 100, bulan }, pelajar) : [];

  const pastikanNama = () => {
    if (peranan === "guru" && !namaPengguna) {
      const n = prompt("Nama guru (untuk rekod siapa yang memasukkan data):")?.trim();
      if (!n) return false;
      setNamaPengguna(n.slice(0, 60));
    }
    return true;
  };

  const simpanSenarai = async () => {
    if (!pratonton.length) return toast("Tiada baris pelajar yang sah (pastikan lajur Nama dipilih).", "ralat");
    if (!pastikanNama()) return;
    setSibuk(true);
    try {
      await simpanBanyak(pratonton.map((x) => x.pelajar), "import");
      toast(`${pratonton.length} pelajar disimpan (${pratonton.filter((x) => x.baru).length} baharu).`);
      setBaca(null);
      setPeta(null);
      setSlip(null);
    } catch (e) {
      toast(`Gagal simpan: ${(e as Error).message}`, "ralat");
    } finally {
      setSibuk(false);
    }
  };

  const simpanSlip = async (x?: { s: DataSlip; peringkat: Peringkat; tahap: string; tahun: string; auto?: boolean }) => {
    const slip0 = x?.s ?? slip;
    if (!slip0) return;
    const pr = x?.peringkat ?? peringkat;
    const th = x?.tahap ?? tahap;
    const thn = x?.tahun ?? tahun;
    const fx = formatUntuk(tetapan, pr, undefined, th || undefined);
    if (!slip0.nama.trim()) return toast("Sila isi nama pelajar.", "ralat");
    for (const b of slip0.baris) {
      if (b.markah.trim() && parseMarkah(b.markah) === null) return toast(`Markah ${b.kod} tidak sah: "${b.markah}"`, "ralat");
    }
    if (!pastikanNama()) return;
    const penuhN = Number(penuh) || 100;
    const d: DataSlip = {
      ...slip0,
      peringkat: pr,
      tahap: th || slip0.tahap,
      tahun: thn,
      baris: slip0.baris.map((b) => {
        const markah = penuhN !== 100 && /^\d+(\.\d+)?$/.test(b.markah.trim()) ? `${b.markah.trim()}/${penuhN}` : b.markah;
        const auto = tpSetara(parseMarkah(markah) ?? undefined, fx);
        return { ...b, markah, tp: b.tp || (auto ? String(auto) : "") };
      }),
    };
    const { pelajar: p, baru } = gabungSlip(d, pid, pelajar, bulan);
    setSibuk(true);
    try {
      await simpanPelajar(p, `${baru ? "tambah" : "kemas kini"} (slip${x?.auto ? ", automatik" : ""})`);
      if (x?.auto) {
        // Kekalkan paparan supaya guru boleh lihat apa yang disimpan; pembetulan → tekan Simpan semula
        setAutoDisimpan(true);
        toast(`${p.nama}: semua markah dibaca & disimpan automatik (${thn}).`);
        return;
      }
      toast(`${p.nama} disimpan${baru ? " (pelajar baharu)" : ""}.`);
      setBaca(null);
      setPeta(null);
      setSlip(null);
      setAutoDisimpan(false);
    } catch (e) {
      toast(`Gagal simpan: ${(e as Error).message}`, "ralat");
    } finally {
      setSibuk(false);
    }
  };

  const mulaKosong = () => {
    setBaca({ helaian: [{ nama: "Manual", jadual: [["Nama", "Kelas", ...f.subjek.map((s) => s.kod), ...f.subjek.map((s) => `TP ${s.kod}`)], ["", "", ...f.subjek.map(() => ""), ...f.subjek.map(() => "")]] }], sumber: "teks" });
    setHelaian(0);
    setPeta(petaAuto([["Nama", "Kelas", ...f.subjek.map((s) => s.kod), ...f.subjek.map((s) => `TP ${s.kod}`)], ["", "", ...f.subjek.map(() => ""), ...f.subjek.map(() => "")]], f));
    setSlip(lengkapSlip({ nama: "", jantina: "", sekolah: "", tahap, kelas, tahun, ulasanGuruKelas: "", peringkat, baris: [] }));
  };

  const pilihanPeranan: { v: string; label: string }[] = [
    { v: "abai", label: "— Abaikan —" },
    { v: "nama", label: "Nama" },
    { v: "kelas", label: "Kelas" },
    { v: "tahap", label: "Tahun/Tingkatan" },
    ...f.subjek.map((s) => ({ v: `markah:${s.kod}`, label: `Markah ${s.kod}` })),
    ...f.subjek.map((s) => ({ v: `tp:${s.kod}`, label: `TP ${s.kod}` })),
  ];
  (peta?.peranan ?? [])
    .filter((p) => (p.jenis === "markah" || p.jenis === "tp") && !f.subjek.some((s) => s.kod === p.kod))
    .forEach((p) => pilihanPeranan.push({ v: keyPeranan(p), label: `${p.jenis === "tp" ? "TP" : "Markah"} ${(p as { kod: string }).kod} (baharu)` }));

  const setPeranan = (c: number, v: string) => {
    if (!peta) return;
    const [jenis, kod] = v.split(":");
    const baru = [...peta.peranan];
    baru[c] = (kod ? { jenis, kod } : { jenis }) as Peranan;
    setPeta({ ...peta, peranan: baru });
  };
  const setSel = (r: number, c: number, v: string) => {
    if (!peta) return;
    const baris = peta.baris.map((x) => [...x]);
    baris[r][c] = v;
    setPeta({ ...peta, baris });
  };
  const setBarisSlip = (i: number, patch: Partial<DataSlip["baris"][number]>) => slip && setSlip({ ...slip, baris: slip.baris.map((b, j) => (j === i ? { ...b, ...patch } : b)) });

  // 4 butang input (arahan ustaz): Fail XLS · Fail dalam peranti · Gambar galeri · Kamera
  const SUMBER = [
    { icon: FileSpreadsheet, t: "Fail Excel (XLS)", d: "XLS, XLSX, CSV, ODS", ref: refExcel, accept: ".xls,.xlsx,.xlsm,.xlsb,.ods,.csv,.tsv,.txt,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv" },
    { icon: FolderOpen, t: "Fail dalam Peranti", d: "PDF, Word (DOCX), Excel, gambar", ref: refFail, accept: "" },
    { icon: ImagePlus, t: "Gambar dari Galeri", d: "Satu atau beberapa gambar slip", ref: refGaleri, accept: "image/*", multiple: true },
    { icon: Camera, t: "Ambil Gambar", d: "Kamera telefon / tablet", ref: refKamera, accept: "image/*", capture: true },
  ];

  return (
    <Page>
      <PageHeader
        title="Masukkan"
        accent="data"
        sub="Masukkan keputusan mentah daripada sekolah — sistem kira gred, gred purata, TP dan keputusan akhir secara automatik."
        actions={
          <>
            <Btn icon={Plus} onClick={mulaKosong}>Isi manual</Btn>
            <Btn icon={Download} onClick={() => muatTurunTemplat(f)}>Templat Excel</Btn>
          </>
        }
      />

      <Item className="v6-card mb-4 grid gap-3 p-4 sm:grid-cols-3 lg:grid-cols-7">
        <Field label="Peringkat">
          <select className={inputCls} value={peringkat} onChange={(e) => tukarPeringkat(e.target.value as Peringkat)}>
            <option value="rendah">Sekolah Rendah</option>
            <option value="menengah">Sekolah Menengah</option>
          </select>
        </Field>
        <Field label="Tahun / Tingkatan" hint={f.namaFormat}>
          <select className={inputCls} value={tahap} onChange={(e) => { setTahap(e.target.value); if (slip) setSlip(lengkapSlip({ ...slip, tahap: e.target.value })); }}>{tahapList.map((t) => <option key={t}>{t}</option>)}</select>
        </Field>
        <Field label="Kelas (jika tiada dalam fail)"><input className={inputCls} value={kelas} onChange={(e) => setKelas(e.target.value)} placeholder="cth: Bestari" /></Field>
        <Field label="Tahun keputusan"><input className={inputCls} inputMode="numeric" value={tahun} onChange={(e) => setTahun(e.target.value.replace(/\D/g, "").slice(0, 4))} /></Field>
        <Field label="Bulan">
          <select className={inputCls} value={bulan} onChange={(e) => setBulan(Number(e.target.value))}>{BULAN.map((b, i) => <option key={b} value={i + 1}>{b}</option>)}</select>
        </Field>
        <Field label="Penilaian">
          <select className={inputCls} value={pid} onChange={(e) => setPid(e.target.value)}>{tetapan.penilaian.map((x) => <option key={x.id} value={x.id}>{x.nama}</option>)}</select>
        </Field>
        <Field label="Markah penuh" hint="Peratus = markah ÷ penuh × 100"><input className={inputCls} inputMode="numeric" value={penuh} onChange={(e) => setPenuh(e.target.value.replace(/[^\d.]/g, "").slice(0, 5))} /></Field>
      </Item>

      <div
        onDragOver={(e) => { e.preventDefault(); setSeret(true); }}
        onDragLeave={() => setSeret(false)}
        onDrop={(e) => { e.preventDefault(); setSeret(false); proses(e.dataTransfer.files); }}
        className={`mb-2 grid grid-cols-2 gap-3 rounded-[var(--v6-radius-card)] xl:grid-cols-4 ${seret ? "outline-2 outline-crimson outline-dashed" : ""}`}
      >
        {SUMBER.map((s) => (
          <Item key={s.t} lift>
            <button onClick={() => s.ref.current?.click()} className="v6-card flex min-h-32 w-full cursor-pointer flex-col items-start gap-3 p-4 text-left sm:p-5" disabled={!!kemajuan}>
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-crimson text-white"><s.icon size={20} aria-hidden /></span>
              <span>
                <span className="block text-sm font-semibold sm:text-base">{s.t}</span>
                <span className="block text-xs text-ink-soft">{s.d}</span>
              </span>
            </button>
            <input ref={s.ref} type="file" hidden accept={s.accept || undefined} multiple={s.multiple} {...(s.capture ? { capture: "environment" as const } : {})} onChange={(e) => { proses(e.target.files); e.target.value = ""; }} />
          </Item>
        ))}
      </div>
      <p className="mb-5 flex items-center gap-2 text-xs text-ink-soft"><UploadCloud size={14} aria-hidden /> Di komputer, fail juga boleh diseret &amp; dilepas ke atas butang.</p>

      {kemajuan && (
        <div className="v6-card mb-5 flex items-center gap-3 p-4" role="status">
          <Loader2 className="animate-spin text-crimson" aria-hidden />
          <div className="flex-1">
            <p className="text-sm font-medium">{kemajuan.m}</p>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/60"><motion.div className="h-full bg-crimson" animate={{ width: `${kemajuan.p ?? 10}%` }} /></div>
          </div>
        </div>
      )}

      {baca && (peta || slip) && (
        <Item className="v6-card p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <h2 className="mr-auto text-lg font-semibold">Semak &amp; betulkan sebelum simpan</h2>
            <Segmented label="Jenis data" value={mod} onChange={(m) => { setMod(m); if (m === "slip" && slip) setSlip(lengkapSlip(slip)); }} options={[{ id: "senarai", label: "Senarai kelas" }, { id: "slip", label: "Slip seorang pelajar" }]} />
            {baca.helaian.length > 1 && (
              <select className={`${inputCls} w-auto`} value={helaian} onChange={(e) => { setHelaian(Number(e.target.value)); bukaHelaian(baca, Number(e.target.value), mod); }} aria-label="Pilih helaian">
                {baca.helaian.map((h, i) => <option key={i} value={i}>{h.nama}</option>)}
              </select>
            )}
          </div>

          {mod === "senarai" && peta && (
            <>
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <p className="mr-auto text-xs text-ink-soft">
                  Satu baris = seorang pelajar. Pilih maksud setiap lajur. Markah peperiksaan & TP disimpan berasingan.{" "}
                  <b className="text-ok">{pratonton.filter((x) => x.baru).length} baharu</b> · <b>{pratonton.filter((x) => !x.baru).length} dikemas kini</b>
                </p>
                <Btn icon={Plus} onClick={() => setPeta({ ...peta, baris: [...peta.baris, peta.pengepala.map(() => "")] })}>Tambah nama</Btn>
                <Btn tone="crimson" icon={Save} onClick={simpanSenarai} disabled={sibuk}>{sibuk ? "Menyimpan…" : `Simpan ${pratonton.length} pelajar`}</Btn>
              </div>
              <div className="v6-scroll max-h-[60dvh] overflow-auto rounded-xl border border-[rgba(90,40,45,.12)] bg-white/50">
                <table className="text-sm">
                  <thead className="sticky top-0 z-10 bg-[rgba(250,238,236,.97)]">
                    <tr>
                      <th className="px-1 py-2" />
                      {peta.peranan.map((p, c) => (
                        <th key={c} className="min-w-28 px-1 py-2 text-left font-normal">
                          <select className={`${inputCls} min-h-9 text-xs ${p.jenis === "abai" ? "opacity-60" : "border-crimson font-semibold"}`} value={keyPeranan(p)} onChange={(e) => setPeranan(c, e.target.value)} aria-label={`Maksud lajur ${c + 1}`}>
                            {pilihanPeranan.map((o) => <option key={o.v} value={o.v}>{o.label}</option>)}
                          </select>
                          {peta.pengepala[c] && <span className="mt-0.5 block truncate px-1 text-[10px] text-ink-soft">{peta.pengepala[c]}</span>}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {peta.baris.map((r, ri) => (
                      <tr key={ri} className="border-t border-[rgba(90,40,45,.08)]">
                        <td className="px-1">
                          <button aria-label={`Buang baris ${ri + 1}`} className="grid h-9 w-9 cursor-pointer place-items-center rounded-lg text-bad hover:bg-bad-bg" onClick={() => setPeta({ ...peta, baris: peta.baris.filter((_, i) => i !== ri) })}>
                            <Trash2 size={14} aria-hidden />
                          </button>
                        </td>
                        {r.map((v, c) => (
                          <td key={c} className="px-1 py-0.5">
                            <input value={v} onChange={(e) => setSel(ri, c, e.target.value)} className={`input-sm w-full min-w-24 rounded-md bg-transparent px-2 py-1.5 focus:bg-white focus:outline-1 focus:outline-crimson ${peta.peranan[c].jenis === "nama" ? "min-w-56 font-medium" : ""}`} aria-label={`Baris ${ri + 1} lajur ${c + 1}`} />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {mod === "slip" && slip && (
            <>
              <div className="mb-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="sm:col-span-2"><Field label="Nama murid"><input className={inputCls} value={slip.nama} onChange={(e) => setSlip({ ...slip, nama: e.target.value })} /></Field></div>
                <Field label="Sekolah"><input className={inputCls} value={slip.sekolah} onChange={(e) => setSlip({ ...slip, sekolah: e.target.value })} /></Field>
                <Field label="Kelas"><input className={inputCls} value={slip.kelas || kelas} onChange={(e) => setSlip({ ...slip, kelas: e.target.value })} /></Field>
                <Field label="Jantina">
                  <select className={inputCls} value={slip.jantina} onChange={(e) => setSlip({ ...slip, jantina: e.target.value })}><option value="">-</option><option>Lelaki</option><option>Perempuan</option></select>
                </Field>
                <div className="sm:col-span-2 lg:col-span-3"><Field label="Ulasan guru kelas"><input className={inputCls} value={slip.ulasanGuruKelas} onChange={(e) => setSlip({ ...slip, ulasanGuruKelas: e.target.value })} /></Field></div>
              </div>
              <div className="v6-scroll max-h-[60dvh] overflow-auto rounded-xl border border-[rgba(90,40,45,.12)] bg-white/50">
                <table className="w-full min-w-[48rem] text-sm">
                  <thead className="sticky top-0 z-10 bg-[rgba(250,238,236,.97)] text-left text-xs text-ink-soft">
                    <tr>
                      <th className="px-2 py-2">Subjek</th>
                      <th className="px-2 py-2">Markah{Number(penuh) !== 100 ? ` /${penuh}` : " %"}</th>
                      <th className="px-2 py-2">Gred</th>
                      <th className="px-2 py-2">TP (PBD)</th>
                      <th className="px-2 py-2">Usaha murid</th>
                      <th className="px-2 py-2">Penyataan TP / ulasan guru</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {slip.baris.map((b, i) => {
                      const m = parseMarkah(Number(penuh) !== 100 && /^\d+(\.\d+)?$/.test(b.markah.trim()) ? `${b.markah}/${penuh}` : b.markah);
                      const g = gredUntuk(m, f);
                      const tpAuto = tpSetara(m ?? undefined, f);
                      const tpPapar = b.tp || (tpAuto ? String(tpAuto) : "");
                      return (
                        <tr key={i} className="border-t border-[rgba(90,40,45,.08)] align-top">
                          <td className="px-2 py-1.5">
                            <input className={`${inputCls} min-h-9 w-24 font-semibold`} value={b.kod} onChange={(e) => setBarisSlip(i, { kod: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10) })} aria-label="Kod subjek" />
                            <span className="mt-0.5 block max-w-40 text-[10px] leading-tight text-ink-soft">{f.subjek.find((s) => s.kod === b.kod)?.nama ?? "Subjek lain"}</span>
                          </td>
                          <td className="px-2 py-1.5">
                            <input inputMode="decimal" className={`${inputCls} min-h-9 w-20 text-right ${!b.markah || b.nota ? "bg-warn-bg/60" : ""}`} value={b.markah} onChange={(e) => setBarisSlip(i, { markah: e.target.value, nota: undefined })} aria-label={`Markah ${b.kod}`} title={b.nota} />
                            {b.nota ? <span className="mt-0.5 block max-w-28 text-[10px] leading-tight text-warn">{b.nota}</span> : null}
                          </td>
                          <td className="px-2 py-1.5 pt-3 text-center text-xs font-bold text-crimson">{m === "TH" ? "TH" : (g?.gred ?? "")}</td>
                          <td className="px-2 py-1.5">
                            <select className={`${inputCls} min-h-9 w-20 ${!tpPapar ? "bg-warn-bg/60" : ""}`} value={tpPapar} onChange={(e) => setBarisSlip(i, { tp: e.target.value })} aria-label={`TP ${b.kod}`}>
                              <option value="">-</option>
                              {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={String(n)}>{n}</option>)}
                            </select>
                            {!b.tp && tpAuto ? <span className="mt-0.5 block text-[10px] text-ink-soft">dikira dari markah</span> : null}
                          </td>
                          <td className="px-2 py-1.5">
                            <select className={`${inputCls} min-h-9 w-36 px-2`} value={b.usaha} onChange={(e) => setBarisSlip(i, { usaha: e.target.value })} aria-label={`Usaha ${b.kod}`}>
                              <option value="">-</option>
                              {USAHA.map((u) => <option key={u}>{u}</option>)}
                            </select>
                          </td>
                          <td className="space-y-1 px-2 py-1.5">
                            <textarea rows={1} className={`${inputCls} min-h-9 py-1.5`} placeholder="Penyataan tahap penguasaan" value={b.penyataan} onChange={(e) => setBarisSlip(i, { penyataan: e.target.value })} aria-label={`Penyataan TP ${b.kod}`} />
                            <textarea rows={1} className={`${inputCls} min-h-9 py-1.5`} placeholder="Ulasan guru mata pelajaran" value={b.ulasan} onChange={(e) => setBarisSlip(i, { ulasan: e.target.value })} aria-label={`Ulasan ${b.kod}`} />
                          </td>
                          <td className="px-1 py-1.5">
                            <button aria-label={`Buang ${b.kod}`} className="grid h-9 w-9 cursor-pointer place-items-center rounded-lg text-bad hover:bg-bad-bg" onClick={() => setSlip({ ...slip, baris: slip.baris.filter((_, j) => j !== i) })}><Trash2 size={14} aria-hidden /></button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {autoDisimpan && (
                <p role="status" className="mt-3 rounded-xl bg-ok-bg px-3 py-2 text-sm text-ok">
                  <b>Disimpan automatik.</b> Semua markah dibaca dan sepadan dengan gred format. Jika ada pembetulan, ubah di atas dan tekan Simpan semula.
                </p>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                <Btn icon={Plus} onClick={() => setSlip({ ...slip, baris: [...slip.baris, { kod: "", markah: "", tp: "", usaha: "", penyataan: "", ulasan: "" }] })}>Subjek</Btn>
                <Btn tone="crimson" icon={Save} onClick={() => simpanSlip()} disabled={sibuk}>{sibuk ? "Menyimpan…" : autoDisimpan ? "Simpan semula (jika ada pembetulan)" : "Simpan pelajar ini"}</Btn>
                <p className="self-center text-[11px] text-ink-soft">Sel kuning = belum diisi. Kosongkan jika tiada (contoh: slip PBD tiada markah).</p>
              </div>
            </>
          )}
        </Item>
      )}
    </Page>
  );
}
