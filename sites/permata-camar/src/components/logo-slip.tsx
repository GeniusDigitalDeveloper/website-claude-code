"use client";

import { ImageUp, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { getStore } from "@/lib/store";
import type { LogoSlip } from "@/lib/types";
import { useApp } from "./app-provider";
import { Button, useSahkan } from "./ui";

const SAIZ_MAKS = 320; // piksel (sisi terpanjang)
const BAIT_MAKS = 380_000; // had data URL (rules: < 400 000)

/** Logo sekolah untuk slip PDF (akademik_logo/slip). `undefined` = sedang dimuat. */
export function useLogoSlip() {
  const [logo, setLogo] = useState<LogoSlip | null | undefined>(undefined);
  useEffect(() => {
    getStore()
      .get<LogoSlip>("logo", "slip")
      .then((l) => setLogo(l))
      .catch(() => setLogo(null));
  }, []);
  return [logo, setLogo] as const;
}

/** Kecilkan gambar kepada ≤320px. PNG kekal telus; jika terlalu besar → JPEG atas latar putih. */
async function sediaLogo(fail: File): Promise<LogoSlip> {
  const url = URL.createObjectURL(fail);
  try {
    const img = await new Promise<HTMLImageElement>((ok, gagal) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => gagal(new Error("Fail ini bukan gambar yang sah."));
      i.src = url;
    });
    const s = Math.min(1, SAIZ_MAKS / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * s));
    const h = Math.max(1, Math.round(img.naturalHeight * s));
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    const cx = cv.getContext("2d")!;
    cx.drawImage(img, 0, 0, w, h);
    let data = cv.toDataURL("image/png");
    if (data.length > BAIT_MAKS) {
      cx.globalCompositeOperation = "destination-over";
      cx.fillStyle = "#ffffff";
      cx.fillRect(0, 0, w, h);
      data = cv.toDataURL("image/jpeg", 0.9);
    }
    if (data.length > BAIT_MAKS) throw new Error("Gambar terlalu besar. Cuba logo yang lebih ringkas.");
    return { data, w, h, dikemaskini: Date.now() };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function LogoSlipKawalan({ logo, setLogo }: { logo: LogoSlip | null | undefined; setLogo: (l: LogoSlip | null) => void }) {
  const { toast } = useApp();
  const sahkan = useSahkan();
  const input = useRef<HTMLInputElement>(null);
  const [sibuk, setSibuk] = useState(false);

  const pilih = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setSibuk(true);
    try {
      const l = await sediaLogo(f);
      await getStore().set("logo", "slip", l);
      setLogo(l);
      toast("Logo disimpan. Ia akan dicetak pada slip dan laporan PDF.");
    } catch (err) {
      toast("Gagal simpan logo: " + (err as Error).message, "ralat");
    } finally {
      setSibuk(false);
    }
  };

  const buang = async () => {
    if (!(await sahkan({ tajuk: "Buang logo slip?", mesej: "Slip dan laporan PDF akan dicetak tanpa logo.", bahaya: true, ya: "Buang logo" }))) return;
    setSibuk(true);
    try {
      await getStore().remove("logo", "slip");
      setLogo(null);
      toast("Logo dibuang.");
    } catch (err) {
      toast("Gagal buang logo: " + (err as Error).message, "ralat");
    } finally {
      setSibuk(false);
    }
  };

  return (
    <div className="flex items-center gap-3">
      <div
        className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-[repeating-conic-gradient(#f1f5f9_0_25%,#fff_0_50%)] bg-[length:12px_12px]"
        aria-hidden={!logo}
      >
        {logo?.data ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logo.data} alt="Logo pada slip" className="size-12 object-contain" />
        ) : (
          <ImageUp className="size-5 text-muted" aria-hidden />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-semibold">Logo pada slip</div>
        <div className="text-xs text-muted">{logo ? "Dicetak di kepala slip & laporan PDF." : "Muat naik logo sekolah (PNG/JPG)."}</div>
        <div className="mt-2 flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={() => input.current?.click()} loading={sibuk} disabled={logo === undefined}>
            <ImageUp className="size-4" aria-hidden /> {logo ? "Tukar logo" : "Muat naik logo"}
          </Button>
          {logo && (
            <Button variant="ghost" size="sm" onClick={buang} disabled={sibuk} aria-label="Buang logo slip">
              <Trash2 className="size-4" aria-hidden /> Buang
            </Button>
          )}
        </div>
        <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={pilih} aria-label="Pilih fail logo" />
      </div>
    </div>
  );
}
