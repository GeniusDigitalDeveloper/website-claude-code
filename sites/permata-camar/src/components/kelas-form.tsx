"use client";

import { useEffect, useMemo, useState } from "react";
import { subjekDefaultKelas, subjekUntuk } from "@/lib/data/contoh";
import { labelTahun, peraturan } from "@/lib/grading/skala";
import { getStore } from "@/lib/store";
import type { Kelas, Peringkat } from "@/lib/types";
import { useApp } from "./app-provider";
import { Button, Field, Input, Modal, Select } from "./ui";

export function KelasForm({ open, onClose, peringkat, kelas, onSaved }: { open: boolean; onClose: () => void; peringkat: Peringkat; kelas?: Kelas | null; onSaved?: (k: Kelas) => void }) {
  const { subjek, tetapan, muatSemula, toast } = useApp();
  const maxT = peringkat === "RENDAH" ? 6 : 5;
  const [nama, setNama] = useState("");
  const [tahun, setTahun] = useState(1);
  const [sesi, setSesi] = useState(tetapan.sesiSemasa);
  const [guruKelas, setGuruKelas] = useState("");
  const [pilih, setPilih] = useState<string[]>([]);
  const [sibuk, setSibuk] = useState(false);

  useEffect(() => {
    if (!open) return;
    setNama(kelas?.nama ?? "");
    setTahun(kelas?.tahun ?? 1);
    setSesi(kelas?.sesi ?? tetapan.sesiSemasa);
    setGuruKelas(kelas?.guruKelas ?? "");
    setPilih(kelas?.subjekIds ?? subjekDefaultKelas(subjek, peringkat, 1));
  }, [open, kelas, subjek, peringkat, tetapan.sesiSemasa]);

  const tersedia = useMemo(() => subjekUntuk(subjek, peringkat, tahun), [subjek, peringkat, tahun]);
  const pe = peraturan(peringkat, tahun, "PEPERIKSAAN");
  const pb = peraturan(peringkat, tahun, "PBD");

  const tukarTahun = (t: number) => {
    setTahun(t);
    if (!kelas) setPilih(subjekDefaultKelas(subjek, peringkat, t));
    else setPilih((x) => x.filter((id) => subjekUntuk(subjek, peringkat, t).some((s) => s.id === id)));
  };

  const simpan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pilih.length === 0) return toast("Pilih sekurang-kurangnya satu subjek.", "ralat");
    setSibuk(true);
    try {
      const id = kelas?.id ?? `k-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
      const data: Kelas = { id, nama: nama.trim(), peringkat, tahun, sesi: sesi.trim(), subjekIds: tersedia.filter((s) => pilih.includes(s.id)).map((s) => s.id), guruKelas: guruKelas.trim() };
      await getStore().set("kelas", id, data);
      await muatSemula();
      toast(kelas ? "Kelas dikemas kini." : "Kelas baharu dicipta.");
      onSaved?.(data);
      onClose();
    } catch (err) {
      toast("Gagal simpan: " + (err as Error).message, "ralat");
    } finally {
      setSibuk(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={kelas ? "Ubah kelas" : `Kelas baharu — ${peringkat === "RENDAH" ? "Sekolah Rendah" : "Sekolah Menengah"}`} wide>
      <form onSubmit={simpan} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Nama kelas" className="lg:col-span-2">
            <Input required value={nama} onChange={(e) => setNama(e.target.value)} placeholder={peringkat === "RENDAH" ? "cth. 4 Bestari" : "cth. 2 Amanah"} />
          </Field>
          <Field label={peringkat === "RENDAH" ? "Tahun" : "Tingkatan"}>
            <Select value={tahun} onChange={(e) => tukarTahun(Number(e.target.value))}>
              {Array.from({ length: maxT }, (_, i) => i + 1).map((t) => (
                <option key={t} value={t}>{labelTahun(peringkat, t)}</option>
              ))}
            </Select>
          </Field>
          <Field label="Sesi">
            <Input required value={sesi} onChange={(e) => setSesi(e.target.value)} />
          </Field>
          <Field label="Guru kelas (pilihan)" className="sm:col-span-2">
            <Input value={guruKelas} onChange={(e) => setGuruKelas(e.target.value)} />
          </Field>
        </div>
        <div className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-muted">
          <b className="text-fg">{labelTahun(peringkat, tahun)}:</b>{" "}
          <span className="font-medium text-indigo-900">Peperiksaan →</span> {pe.skalaGred ? "peratus peperiksaan → gred dikira automatik" : "peratus peperiksaan sahaja"} ·{" "}
          <span className="font-medium text-teal-900">PBD →</span> {pb.tpManual ? "TP dipilih guru (TP1–TP6)" : "markah PBD sendiri (bukan markah peperiksaan) → TP"}
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-medium">Subjek ({pilih.length} dipilih)</span>
            <div className="flex gap-3 text-xs">
              <button type="button" className="cursor-pointer font-medium text-sky-800 hover:underline" onClick={() => setPilih(tersedia.map((s) => s.id))}>Pilih semua</button>
              <button type="button" className="cursor-pointer font-medium text-sky-800 hover:underline" onClick={() => setPilih([])}>Kosongkan</button>
            </div>
          </div>
          <div className="grid max-h-72 gap-1 overflow-y-auto rounded-xl border border-line p-2 sm:grid-cols-2 lg:grid-cols-3">
            {tersedia.map((s) => (
              <label key={s.id} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-slate-50">
                <input type="checkbox" className="size-4 accent-slate-800" checked={pilih.includes(s.id)} onChange={(e) => setPilih((x) => (e.target.checked ? [...x, s.id] : x.filter((y) => y !== s.id)))} />
                <span className="font-mono text-xs text-muted">{s.kod}</span> {s.nama}
              </label>
            ))}
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>Batal</Button>
          <Button type="submit" loading={sibuk} variant={peringkat === "RENDAH" ? "rendah" : "menengah"}>Simpan</Button>
        </div>
      </form>
    </Modal>
  );
}
