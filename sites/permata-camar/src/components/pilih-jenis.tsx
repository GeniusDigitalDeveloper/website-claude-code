"use client";

import { kategoriJenis, type Peringkat } from "@/lib/types";
import { useApp } from "./app-provider";
import { Select } from "./ui";

/** Pemilih jenis penilaian — dua kumpulan ASING: Peperiksaan (Gred) dan PBD (TP). */
export function PilihJenis({ id, peringkat, value, onChange, label = "Penilaian" }: { id: string; peringkat?: Peringkat; value: string; onChange: (v: string) => void; label?: string }) {
  const { jenis } = useApp();
  const sesuai = jenis.filter((j) => !peringkat || j.peringkat === "SEMUA" || j.peringkat === peringkat);
  const exam = sesuai.filter((j) => kategoriJenis(j) === "PEPERIKSAAN");
  const pbd = sesuai.filter((j) => kategoriJenis(j) === "PBD");
  return (
    <label htmlFor={id} className="block text-sm font-medium">
      {label}
      <Select id={id} className="mt-1.5" value={value} onChange={(e) => onChange(e.target.value)}>
        {!sesuai.some((j) => j.id === value) && <option value="">Pilih…</option>}
        {exam.length > 0 && (
          <optgroup label="Peperiksaan → Gred">
            {exam.map((j) => <option key={j.id} value={j.id}>{j.nama}</option>)}
          </optgroup>
        )}
        {pbd.length > 0 && (
          <optgroup label="PBD → Tahap Penguasaan (TP)">
            {pbd.map((j) => <option key={j.id} value={j.id}>{j.nama}</option>)}
          </optgroup>
        )}
      </Select>
    </label>
  );
}
