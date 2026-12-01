"use client";

import { Pencil, Users } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useApp } from "@/components/app-provider";
import { Button, Card, Empty, Field, Modal, PageHeader, Select, Spinner, cx } from "@/components/ui";
import { labelTahun } from "@/lib/grading/skala";
import { getStore } from "@/lib/store";
import type { Pengguna, Peranan } from "@/lib/types";

const LABEL: Record<Peranan, string> = { admin: "Admin", guru: "Guru", warden: "Warden", menunggu: "Menunggu kelulusan" };

export default function PenggunaPage() {
  const { isAdmin, kelas, pengguna: saya, toast, mod } = useApp();
  const [senarai, setSenarai] = useState<Pengguna[] | null>(null);
  const [edit, setEdit] = useState<Pengguna | null>(null);
  const [sibuk, setSibuk] = useState(false);

  const muat = useCallback(async () => {
    const p = await getStore().list<Pengguna>("pengguna");
    setSenarai(p.sort((a, b) => (a.peranan === "menunggu" ? -1 : 0) - (b.peranan === "menunggu" ? -1 : 0) || a.nama.localeCompare(b.nama, "ms")));
  }, []);
  useEffect(() => {
    if (isAdmin) muat().catch((e) => toast(String(e), "ralat"));
  }, [isAdmin, muat, toast]);

  if (!isAdmin) return <Card><Empty icon={<Users className="size-6" />} title="Untuk admin sahaja" /></Card>;
  if (mod === "demo") return <Card><Empty icon={<Users className="size-6" />} title="Tidak tersedia dalam mod demo">Pengurusan pengguna aktif selepas config Firebase dipasang.</Empty></Card>;

  const simpan = async () => {
    if (!edit) return;
    setSibuk(true);
    try {
      await getStore().set("pengguna", edit.id, { nama: edit.nama, email: edit.email, peranan: edit.peranan, kelasIds: edit.kelasIds });
      await muat();
      toast("Pengguna dikemas kini.");
      setEdit(null);
    } catch (e) {
      toast(String(e), "ralat");
    } finally {
      setSibuk(false);
    }
  };

  return (
    <div>
      <PageHeader title="Pengguna" sub="Luluskan akaun guru/warden dan tetapkan kelas yang boleh mereka isi markah." />
      <p className="mb-4 rounded-xl bg-sky-50 px-4 py-3 text-sm text-sky-900">
        <b>Tambah guru/warden baharu:</b> cipta akaun di Firebase Console → Authentication → <i>Add user</i> (emel & kata laluan).
        Selepas guru log masuk kali pertama di laman ini, nama mereka muncul di bawah sebagai <b>Menunggu kelulusan</b>. Luluskan dan tandakan kelas mereka.
      </p>
      {!senarai ? <Spinner /> : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase text-muted">
                <tr><th className="px-4 py-2.5">Nama</th><th className="px-4 py-2.5">Peranan</th><th className="px-4 py-2.5">Kelas</th><th /></tr>
              </thead>
              <tbody>
                {senarai.map((u) => (
                  <tr key={u.id} className="border-t border-line/70">
                    <td className="px-4 py-2.5"><div className="font-medium">{u.nama}</div><div className="text-xs text-muted">{u.email}</div></td>
                    <td className="px-4 py-2.5">
                      <span className={cx("rounded-full px-2.5 py-0.5 text-xs font-semibold", u.peranan === "menunggu" ? "bg-amber-100 text-amber-900" : u.peranan === "admin" ? "bg-navy text-white" : "bg-slate-100 text-slate-800")}>{LABEL[u.peranan]}</span>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-muted">{u.peranan === "admin" ? "Semua kelas" : u.kelasIds.map((id) => kelas.find((k) => k.id === id)?.nama).filter(Boolean).join(", ") || "–"}</td>
                    <td className="px-4 py-1.5 text-right">
                      <Button size="sm" variant={u.peranan === "menunggu" ? "primary" : "ghost"} onClick={() => setEdit(u)} disabled={u.id === saya?.id}>
                        <Pencil className="size-4" aria-hidden /> {u.peranan === "menunggu" ? "Luluskan" : "Ubah"}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit ? `Akses: ${edit.nama}` : ""} wide>
        {edit && (
          <div className="space-y-4">
            <Field label="Peranan" className="max-w-xs">
              <Select value={edit.peranan} onChange={(e) => setEdit({ ...edit, peranan: e.target.value as Peranan })}>
                {(["guru", "warden", "admin", "menunggu"] as Peranan[]).map((p) => <option key={p} value={p}>{LABEL[p]}</option>)}
              </Select>
            </Field>
            {(edit.peranan === "guru" || edit.peranan === "warden") && (
              <div>
                <p className="mb-2 text-sm font-medium">Kelas yang boleh diisi markah ({edit.kelasIds.length})</p>
                {(["RENDAH", "MENENGAH"] as const).map((pr) => (
                  <div key={pr} className="mb-3">
                    <p className={cx("mb-1 text-xs font-semibold uppercase", pr === "RENDAH" ? "text-rendah" : "text-menengah")}>{pr === "RENDAH" ? "Sekolah Rendah" : "Sekolah Menengah"}</p>
                    <div className="grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
                      {kelas.filter((k) => k.peringkat === pr).map((k) => (
                        <label key={k.id} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-slate-50">
                          <input type="checkbox" className="size-4 accent-slate-800" checked={edit.kelasIds.includes(k.id)} onChange={(e) => setEdit({ ...edit, kelasIds: e.target.checked ? [...edit.kelasIds, k.id] : edit.kelasIds.filter((x) => x !== k.id) })} />
                          {k.nama} <span className="text-xs text-muted">({labelTahun(k.peringkat, k.tahun)})</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
            <p className="text-xs text-muted">Admin: urus semua. Guru/Warden: lihat semua kelas, isi markah dan urus murid bagi kelas yang ditanda sahaja.</p>
            <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setEdit(null)}>Batal</Button><Button onClick={simpan} loading={sibuk}>Simpan</Button></div>
          </div>
        )}
      </Modal>
    </div>
  );
}
