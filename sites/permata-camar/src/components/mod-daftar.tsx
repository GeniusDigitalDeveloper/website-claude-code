"use client";

import { LockKeyhole, LockKeyholeOpen } from "lucide-react";
import { useState } from "react";
import { useApp } from "./app-provider";
import { Button, Card, cx, useSahkan } from "./ui";

/** Butang admin untuk hidup/tutup Mod Daftar. */
export function ModDaftarCard() {
  const { modDaftar, setModDaftar, mod, toast } = useApp();
  const sahkan = useSahkan();
  const [sibuk, setSibuk] = useState(false);
  if (mod !== "firebase") return null;
  const tukar = async () => {
    const buka = !modDaftar;
    if (buka && !(await sahkan({ tajuk: "Hidupkan Mod Daftar?", mesej: "Semua pengguna tanpa akaun akan terkeluar dan mesti daftar dengan Google untuk masuk semula.", ya: "Hidupkan" }))) return;
    setSibuk(true);
    try {
      await setModDaftar(buka);
    } catch (e) {
      toast("Gagal: " + (e as Error).message, "ralat");
    } finally {
      setSibuk(false);
    }
  };
  return (
    <Card className={cx("flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between", modDaftar && "ring-2 ring-sky-300")}>
      <div className="flex items-start gap-3">
        <div className={cx("flex size-11 shrink-0 items-center justify-center rounded-xl", modDaftar ? "bg-sky-100 text-sky-800" : "bg-emerald-100 text-emerald-800")}>
          {modDaftar ? <LockKeyhole className="size-5" aria-hidden /> : <LockKeyholeOpen className="size-5" aria-hidden />}
        </div>
        <div>
          <p className="font-semibold">
            Mod Daftar: <span className={modDaftar ? "text-sky-800" : "text-emerald-800"}>{modDaftar ? "HIDUP" : "TUTUP"}</span>
          </p>
          <p className="text-sm text-muted">
            {modDaftar
              ? "Hanya pengguna yang daftar dengan Google (dan admin) boleh masuk. Pengguna baharu boleh daftar sendiri."
              : "Sesiapa yang membuka link boleh terus masuk dan isi markah tanpa daftar atau kata laluan."}
          </p>
        </div>
      </div>
      <Button onClick={tukar} loading={sibuk} variant={modDaftar ? "secondary" : "primary"} className="shrink-0">
        {modDaftar ? <LockKeyholeOpen className="size-4" aria-hidden /> : <LockKeyhole className="size-4" aria-hidden />}
        {modDaftar ? "Tutup Mod Daftar" : "Hidupkan Mod Daftar"}
      </Button>
    </Card>
  );
}
