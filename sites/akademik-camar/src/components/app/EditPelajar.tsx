"use client";
import { Plus, Save, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { formatUntuk, gredUntuk, parseMarkah, parseTP, susunSubjek, tpSetara } from "@/lib/grading";
import { BULAN, TAHAP_MENENGAH, TAHAP_RENDAH, USAHA } from "@/lib/defaults";
import type { Pelajar, Peringkat, Usaha } from "@/lib/types";
import { Btn } from "../v6/Shell";
import { Field, Modal, inputCls, useToast } from "./ui";

const kosong = (tahun: string): Pelajar => ({ id: "", nama: "", peringkat: "rendah", tahap: "Tahun 1", kelas: "", keputusan: { [tahun]: { penilaian: {} } } });

export function ModalEdit({ pelajar, onClose }: { pelajar: Pelajar | "baru" | null; onClose: () => void }) {
  const { tetapan, simpanPelajar, padamPelajar, peranan, namaPengguna, setNamaPengguna } = useStore();
  const toast = useToast();
  const [p, setP] = useState<Pelajar | null>(null);
  const [tahun, setTahun] = useState(tetapan.tahunSemasa);
  const [pid, setPid] = useState(tetapan.penilaian.at(-1)?.id ?? "uasa");
  const [teks, setTeks] = useState<Record<string, { m: string; tp: string; py: string; ul: string; us: string }>>({});
  const [ulasanKelas, setUlasanKelas] = useState("");
  const [bulan, setBulan] = useState(() => new Date().getMonth() + 1);
  const [subjekBaru, setSubjekBaru] = useState("");
  const [sibuk, setSibuk] = useState(false);

  useEffect(() => {
    if (!pelajar) return setP(null);
    const x: Pelajar = pelajar === "baru" ? kosong(tetapan.tahunSemasa) : JSON.parse(JSON.stringify(pelajar));
    setP(x);
    const tahunAda = Object.keys(x.keputusan ?? {}).sort().at(-1) ?? tetapan.tahunSemasa;
    setTahun(tahunAda);
  }, [pelajar, tetapan.tahunSemasa]);

  const f = p ? formatUntuk(tetapan, p, tahun) : tetapan.rendah;

  // Isi grid apabila tahun / penilaian bertukar
  useEffect(() => {
    if (!p) return;
    const rt = p.keputusan?.[tahun];
    const r = rt?.penilaian?.[pid];
    const pbd = rt?.pbd ?? {};
    const kods = susunSubjek(f, [...f.subjek.map((s) => s.kod), ...Object.keys(r?.markah ?? {}), ...Object.keys(r?.tp ?? {}), ...Object.keys(pbd.penyataan ?? {}), ...Object.keys(pbd.usaha ?? {})]);
    setTeks(Object.fromEntries(kods.map((k) => [k, {
      m: r?.markah?.[k] === null || r?.markah?.[k] === undefined ? "" : String(r.markah[k]),
      tp: r?.tp?.[k] ? String(r.tp[k]) : "",
      py: pbd.penyataan?.[k] ?? "",
      ul: pbd.ulasan?.[k] ?? "",
      us: pbd.usaha?.[k] ?? "",
    }])));
    setUlasanKelas(rt?.ulasanGuruKelas ?? "");
    setBulan(r?.bulan ?? new Date().getMonth() + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p?.id, p?.peringkat, f.namaFormat, tahun, pid, pelajar]);

  const tahapList = p?.peringkat === "menengah" ? TAHAP_MENENGAH : TAHAP_RENDAH;
  const tahunPilihan = useMemo(() => {
    const s = new Set([...(p ? Object.keys(p.keputusan ?? {}) : []), tetapan.tahunSemasa]);
    const y = Number(tetapan.tahunSemasa);
    for (let i = 1; i <= 5; i++) s.add(String(y - i));
    return [...s].sort().reverse();
  }, [p, tetapan.tahunSemasa]);

  if (!p) return <Modal open={false} onClose={onClose} title="">{null}</Modal>;

  const set = (patch: Partial<Pelajar>) => setP({ ...p, ...patch });

  const simpan = async () => {
    if (!p.nama.trim()) return toast("Sila isi nama pelajar.", "ralat");
    if (peranan === "guru" && !namaPengguna) {
      const n = prompt("Nama guru (untuk rekod siapa yang mengemas kini):")?.trim();
      if (!n) return;
      setNamaPengguna(n.slice(0, 60));
    }
    const markah: Record<string, number | "TH"> = {};
    const tp: Record<string, number> = {};
    for (const [k, v] of Object.entries(teks)) {
      const m = parseMarkah(v.m);
      if (m !== null) markah[k] = m;
      else if (v.m.trim()) return toast(`Markah ${k} tidak sah: "${v.m}" (0-100 atau TH)`, "ralat");
      const t = parseTP(v.tp) ?? (v.tp.trim() ? null : tpSetara(m ?? undefined, f));
      if (t !== null) tp[k] = t;
      else if (v.tp.trim()) return toast(`TP ${k} tidak sah: "${v.tp}" (1-6)`, "ralat");
    }
    const x: Pelajar = JSON.parse(JSON.stringify(p));
    x.nama = x.nama.trim().toUpperCase();
    x.keputusan ??= {};
    const rt = (x.keputusan[tahun] ??= { penilaian: {} });
    rt.penilaian ??= {};
    rt.tahap ||= x.tahap;
    rt.kelas ||= x.kelas;
    if (tahun === Object.keys(x.keputusan).sort().at(-1)) {
      rt.tahap = x.tahap;
      rt.kelas = x.kelas;
    }
    if (Object.keys(markah).length || Object.keys(tp).length) rt.penilaian[pid] = { markah, tp, bulan, disimpan: Date.now() };
    else delete rt.penilaian[pid];
    // PBD (penyataan, ulasan, usaha) disimpan sekali bagi setiap tahun
    const penyataan: Record<string, string> = {}, ulasan: Record<string, string> = {}, usaha: Record<string, Usaha> = {};
    for (const [k, v] of Object.entries(teks)) {
      if (v.py.trim()) penyataan[k] = v.py.trim().slice(0, 600);
      if (v.ul.trim()) ulasan[k] = v.ul.trim().slice(0, 600);
      if (v.us) usaha[k] = v.us as Usaha;
    }
    if (Object.keys(penyataan).length || Object.keys(ulasan).length || Object.keys(usaha).length) rt.pbd = { penyataan, ulasan, usaha };
    else delete rt.pbd;
    if (ulasanKelas.trim()) rt.ulasanGuruKelas = ulasanKelas.trim().slice(0, 1000);
    else delete rt.ulasanGuruKelas;
    x.sekolah = (x.sekolah ?? "").trim().slice(0, 120);
    if (x.sekolah) rt.sekolah = x.sekolah;
    setSibuk(true);
    try {
      await simpanPelajar(x, pelajar === "baru" ? "tambah" : "kemas kini");
      toast("Disimpan.");
      onClose();
    } catch (e) {
      toast(`Gagal simpan: ${(e as Error).message}`, "ralat");
    } finally {
      setSibuk(false);
    }
  };

  /** Padam satu keputusan (penilaian + tahun) sahaja — nama pelajar & tahun lain kekal. */
  const padamKeputusan = async () => {
    const nm = tetapan.penilaian.find((x) => x.id === pid)?.nama ?? pid;
    if (!p.keputusan?.[tahun]?.penilaian?.[pid]) return toast(`Tiada keputusan "${nm}" ${tahun} untuk dipadam.`, "ralat");
    if (!confirm(`Padam keputusan "${nm}" tahun ${tahun} bagi ${p.nama}? Keputusan lain kekal. Tindakan ini direkod dalam log.`)) return;
    const x: Pelajar = JSON.parse(JSON.stringify(p));
    const rt = x.keputusan[tahun];
    delete rt.penilaian[pid];
    if (!Object.keys(rt.penilaian).length && !rt.pbd && !rt.ulasanGuruKelas) delete x.keputusan[tahun];
    setSibuk(true);
    try {
      await simpanPelajar(x, `padam keputusan ${pid} ${tahun}`);
      toast("Keputusan dipadam.");
      onClose();
    } catch (e) {
      toast(`Gagal padam: ${(e as Error).message}`, "ralat");
    } finally {
      setSibuk(false);
    }
  };

  const padam = async () => {
    if (!confirm(`Padam ${p.nama} dan semua keputusannya? Tindakan ini direkod dalam log.`)) return;
    setSibuk(true);
    try {
      await padamPelajar(p.id);
      toast("Pelajar dipadam.");
      onClose();
    } catch (e) {
      toast(`Gagal padam: ${(e as Error).message}`, "ralat");
    } finally {
      setSibuk(false);
    }
  };

  return (
    <Modal
      open={!!pelajar}
      onClose={onClose}
      wide
      title={<h2 className="text-lg font-semibold">{pelajar === "baru" ? "Tambah Pelajar" : `Edit: ${p.nama}`}</h2>}
      actions={
        <div className="flex w-full flex-wrap gap-2">
          <Btn tone="crimson" icon={Save} onClick={simpan} disabled={sibuk}>{sibuk ? "Menyimpan…" : "Simpan"}</Btn>
          {pelajar !== "baru" && <Btn tone="glass" icon={Trash2} onClick={padamKeputusan} disabled={sibuk}>Padam keputusan ini</Btn>}
          {peranan === "admin" && pelajar !== "baru" && <Btn tone="danger" icon={Trash2} onClick={padam} disabled={sibuk}>Padam pelajar</Btn>}
        </div>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2"><Field label="Nama penuh"><input className={inputCls} value={p.nama} onChange={(e) => set({ nama: e.target.value })} autoComplete="off" /></Field></div>
        <Field label="Peringkat">
          <select className={inputCls} value={p.peringkat} onChange={(e) => { const pr = e.target.value as Peringkat; set({ peringkat: pr, tahap: pr === "menengah" ? "Tingkatan 1" : "Tahun 1" }); }}>
            <option value="rendah">Sekolah Rendah</option>
            <option value="menengah">Sekolah Menengah</option>
          </select>
        </Field>
        <Field label="Tahap semasa">
          <select className={inputCls} value={p.tahap} onChange={(e) => set({ tahap: e.target.value })}>
            {[...new Set([...tahapList, p.tahap])].map((t) => <option key={t}>{t}</option>)}
          </select>
        </Field>
        <Field label="Kelas"><input className={inputCls} value={p.kelas} onChange={(e) => set({ kelas: e.target.value })} /></Field>
        <div className="sm:col-span-2"><Field label="Sekolah"><input className={inputCls} value={p.sekolah ?? ""} onChange={(e) => set({ sekolah: e.target.value })} placeholder="cth: Sekolah Permata Camar" /></Field></div>
        <Field label="Jantina">
          <select className={inputCls} value={p.jantina ?? ""} onChange={(e) => set({ jantina: e.target.value as Pelajar["jantina"] })}>
            <option value="">-</option><option>Lelaki</option><option>Perempuan</option>
          </select>
        </Field>
        <Field label="Tahun keputusan">
          <select className={inputCls} value={tahun} onChange={(e) => setTahun(e.target.value)}>{tahunPilihan.map((t) => <option key={t}>{t}</option>)}</select>
        </Field>
        <Field label="Bulan">
          <select className={inputCls} value={bulan} onChange={(e) => setBulan(Number(e.target.value))}>{BULAN.map((b, i) => <option key={b} value={i + 1}>{b}</option>)}</select>
        </Field>
        <Field label="Penilaian">
          <select className={inputCls} value={pid} onChange={(e) => setPid(e.target.value)}>{tetapan.penilaian.map((x) => <option key={x.id} value={x.id}>{x.nama}</option>)}</select>
        </Field>
        <Field label="Tahap pada tahun ini">
          <select className={inputCls} value={p.keputusan?.[tahun]?.tahap || p.tahap} onChange={(e) => set({ keputusan: { ...p.keputusan, [tahun]: { ...(p.keputusan?.[tahun] ?? { penilaian: {} }), tahap: e.target.value } } })}>
            {[...new Set([...tahapList, p.keputusan?.[tahun]?.tahap || p.tahap])].map((t) => <option key={t}>{t}</option>)}
          </select>
        </Field>
      </div>

      <p className="mt-4 rounded-xl bg-white/50 px-3 py-2 text-xs text-ink-soft">Format digunakan: <b className="text-ink">{f.namaFormat}</b> · lulus minimum {f.lulusMin}%{f.subjekWajibLulus.length ? ` · wajib lulus ${f.subjekWajibLulus.join(", ")}` : ""}</p>
      <div className="mt-3 grid gap-4 lg:grid-cols-2">
        <div className="v6-card p-4">
          <p className="mb-2 text-sm font-semibold">Bahagian A — Markah Peperiksaan <span className="text-xs font-normal text-ink-soft">(0-100 atau 36/50, TH = tidak hadir)</span></p>
          <div className="space-y-1.5">
            {Object.keys(teks).map((k) => {
              const m = parseMarkah(teks[k].m);
              const g = gredUntuk(m, f);
              return (
                <label key={k} className="grid grid-cols-[1fr_6rem_3rem] items-center gap-2 text-sm">
                  <span className="truncate">{f.subjek.find((s) => s.kod === k)?.nama ?? k}</span>
                  <input inputMode="decimal" className={`${inputCls} text-right`} value={teks[k].m} onChange={(e) => setTeks({ ...teks, [k]: { ...teks[k], m: e.target.value } })} aria-label={`Markah ${k}`} />
                  <span className="text-center text-xs font-bold text-crimson">{m === "TH" ? "TH" : (g?.gred ?? "")}</span>
                </label>
              );
            })}
          </div>
        </div>
        <div className="v6-card p-4">
          <p className="mb-2 text-sm font-semibold">Bahagian B — Tahap Penguasaan (PBD) <span className="text-xs font-normal text-ink-soft">(TP 1-6, usaha murid, penyataan)</span></p>
          <div className="space-y-1.5">
            {Object.keys(teks).map((k) => {
              const nama = f.subjek.find((s) => s.kod === k)?.nama ?? k;
              const ubah = (patch: Partial<(typeof teks)[string]>) => setTeks({ ...teks, [k]: { ...teks[k], ...patch } });
              const tpAuto = tpSetara(parseMarkah(teks[k].m) ?? undefined, f);
              const tpPapar = teks[k].tp || (tpAuto ? String(tpAuto) : "");
              return (
                <div key={k} className="rounded-xl bg-white/35 p-1.5">
                  <div className="grid grid-cols-[minmax(0,1fr)_5.5rem_9.5rem] items-center gap-2 text-sm">
                    <span className="truncate">{nama}</span>
                    <select className={inputCls} value={tpPapar} onChange={(e) => ubah({ tp: e.target.value })} aria-label={`TP ${nama}`} title={!teks[k].tp && tpAuto ? "Dikira daripada markah ikut format" : undefined}>
                      <option value="">-</option>
                      {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>TP{n}</option>)}
                    </select>
                    <select className={inputCls} value={teks[k].us} onChange={(e) => ubah({ us: e.target.value })} aria-label={`Usaha murid ${nama}`}>
                      <option value="">Usaha: -</option>
                      {USAHA.map((u) => <option key={u}>{u}</option>)}
                    </select>
                  </div>
                  <details className="mt-1 text-xs">
                    <summary className="cursor-pointer px-1 text-ink-soft">Penyataan & ulasan guru{teks[k].py || teks[k].ul ? " ✓" : ""}</summary>
                    <div className="mt-1.5 grid gap-1.5">
                      <textarea rows={2} className={inputCls} value={teks[k].py} onChange={(e) => ubah({ py: e.target.value })} placeholder={tpPapar ? f.tpPenerangan?.[tpPapar] : "Penyataan tahap penguasaan"} aria-label={`Penyataan ${nama}`} />
                      <textarea rows={2} className={inputCls} value={teks[k].ul} onChange={(e) => ubah({ ul: e.target.value })} placeholder="Ulasan guru mata pelajaran" aria-label={`Ulasan guru ${nama}`} />
                    </div>
                  </details>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <div className="mt-4">
        <Field label={`Ulasan guru kelas (${tahun})`}>
          <textarea rows={2} className={inputCls} value={ulasanKelas} onChange={(e) => setUlasanKelas(e.target.value)} placeholder="cth: Murid menunjukkan peningkatan yang baik. Teruskan usaha." />
        </Field>
      </div>
      <div className="mt-3 flex flex-wrap items-end gap-2">
        <Field label="Tambah subjek (kod)"><input className={inputCls} value={subjekBaru} onChange={(e) => setSubjekBaru(e.target.value.toUpperCase())} placeholder="cth: TAHFIZ" /></Field>
        <Btn icon={Plus} onClick={() => { const k = subjekBaru.replace(/[^A-Z0-9]/g, "").slice(0, 10); if (k && !teks[k]) setTeks({ ...teks, [k]: { m: "", tp: "", py: "", ul: "", us: "" } }); setSubjekBaru(""); }}>Tambah</Btn>
      </div>
    </Modal>
  );
}
