"use client";
// Bahagian "TV Solat untuk AI Office": hanya dipaparkan kepada Owner utama (izzulmedia01@gmail.com).
// Ringkas: pilih masjid dan zon -> URL API, API key dan arahan agent keluar sendiri (dijana/dikemas kini automatik).
import { useEffect, useMemo, useRef, useState } from "react";
import { ref, set } from "firebase/database";
import { Bot, Copy } from "lucide-react";
import { auth, rtdb } from "@/lib/firebase";
import { ZONES } from "@/lib/zones";
import { agentEndpoint, buildDays, buildMeta, embedCode, guessZone, isMainOwner, MAIN_UID, newKey, saveCfg, tvLink, writeFeed, type AgentCfg } from "@/lib/agentFeed";
import type { AzanItem } from "@/lib/useAzan";
import type { Registry, TvDoc } from "@/lib/types";

export default function AgentApiPanel({ cfg, tv, reg, lib, flash }: { cfg: AgentCfg | null | undefined; tv: Record<string, TvDoc>; reg: Record<string, Registry>; lib: AzanItem[]; flash: (m: string) => void }) {
  const ids = useMemo(() => Object.keys(reg).sort((a, b) => (a === MAIN_UID ? -1 : b === MAIN_UID ? 1 : 0)), [reg]);
  const [mid, setMid] = useState(""); const [zone, setZone] = useState(""); const [busy, setBusy] = useState(""); const running = useRef(false);
  useEffect(() => { if (cfg === undefined) return; const m = cfg?.mid || (reg[MAIN_UID] ? MAIN_UID : ids[0] || ""); setMid((x) => x || m); setZone((x) => x || cfg?.zone || guessZone(tv[m], reg[m])); }, [cfg, ids]); // eslint-disable-line react-hooks/exhaustive-deps

  // Automatik: jana kunci jika belum ada, dan terbitkan semula data bila masjid atau zon ditukar.
  const publish = async (rotate = false) => {
    if (!mid || !zone || running.current) return; running.current = true;
    const old = cfg?.key || ""; setBusy(old && !rotate ? "Mengemas kini data…" : "Menyediakan API key dan waktu solat JAKIM…");
    try {
      const k = rotate || !old ? newKey() : old;
      await writeFeed(k, buildMeta(mid, zone, tv[mid], reg[mid], lib), await buildDays(zone, tv[mid]?.jumaatTime));
      await saveCfg({ key: k, mid, zone, at: Date.now() });
      if (old && k !== old) await set(ref(rtdb, `agentApi/${old}`), null).catch(() => {});
      if (rotate) flash("API key baharu sedia. Beri kunci baharu kepada AI agent.");
    } catch (x) { flash((x as Error).message || "Gagal."); }
    running.current = false; setBusy("");
  };
  useEffect(() => {
    if (cfg === undefined || !mid || !zone || !isMainOwner(auth.currentUser)) return;
    if (cfg && cfg.mid === mid && cfg.zone === zone) return;
    const t = setTimeout(() => publish(), 600); return () => clearTimeout(t);
  }, [cfg, mid, zone]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!isMainOwner(auth.currentUser)) return <section className="card"><p>Bahagian ini hanya untuk Owner utama.</p></section>;
  if (cfg === undefined) return <p>Memuatkan…</p>;
  const key = cfg?.key || ""; const url = key ? agentEndpoint(key) : ""; const m = cfg?.mid || mid;
  const prompt = key ? [
    "Kamu ialah pembantu ruang solat dalam AI Office saya.",
    `URL API: ${url}`,
    `API key: ${key} (sudah termasuk dalam URL di atas; cukup buat HTTP GET pada URL itu, tiada pengesahan lain).`,
    "",
    "Data JSON: masjid (nama, alamat, bandar, negeri, zon), waktuSolat[YYYY-MM-DD] (imsak, subuh, syuruk, zuhur, jumaat pada hari Jumaat, asar, maghrib, isyak, hijri), azan (URL audio setiap waktu, senyap, tundaMinit), tetapan, caraGuna.",
    "Guna zon masa Asia/Kuala_Lumpur. Baca semula URL ini setiap hari (atau bila ditanya) kerana data dikemas kini automatik bila admin mengedit.",
    "Bila ditanya, beritahu nama dan lokasi masjid, waktu solat hari ini, waktu seterusnya dan berapa lama lagi.",
    "Pada waktu masuk solat (tambah azan.tundaMinit), mainkan audio azan untuk waktu itu (subuh guna azan.subuh) kecuali azan.senyap bernilai true. Imsak dan syuruk bukan waktu azan.",
    "",
    `Paparan TV untuk ruang solat: ${tvLink(m)}`,
    `Jika perlu benam dalam halaman: ${embedCode(m)}`,
  ].join("\n") : "";
  const copy = (v: string, what: string) => { navigator.clipboard?.writeText(v); flash(`${what} disalin.`); };
  const Row = ({ n, label, v, what, area }: { n: number; label: string; v: string; what: string; area?: boolean }) => (
    <div><span className="lbl">{n}. {label}</span>
      {area ? <textarea readOnly rows={9} className="inp font-mono text-xs" aria-label={label} value={v || "Sedang disediakan…"} onFocus={(e) => e.target.select()} />
        : <input readOnly className="inp font-mono text-sm" aria-label={label} value={v || "Sedang disediakan…"} onFocus={(e) => e.target.select()} />}
      <button type="button" className="btn mt-2" disabled={!v} onClick={() => copy(v, what)}><Copy size={16} /> Salin {what}</button></div>);
  return (
    <section className="card">
      <h2 className="flex items-center gap-2 text-lg font-bold"><Bot size={20} /> TV Solat untuk AI Office</h2>
      <p className="text-sm text-sub">Pilih masjid dan zon. URL, API key dan arahan untuk agent keluar sendiri. Tampal arahan itu ke dalam AI agent anda: pautan TV, bunyi azan dan semua maklumat sudah ada di dalamnya.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div><label className="lbl" htmlFor="agmid">Masjid / surau</label><select id="agmid" className="inp" value={mid} onChange={(e) => { setMid(e.target.value); setZone(guessZone(tv[e.target.value], reg[e.target.value])); }}>{ids.map((i) => <option key={i} value={i}>{reg[i]?.name || tv[i]?.name || i}{reg[i]?.city ? ` · ${reg[i].city}` : ""}</option>)}</select></div>
        <div><label className="lbl" htmlFor="agzone">Zon waktu solat</label><select id="agzone" className="inp" value={zone} onChange={(e) => setZone(e.target.value)}>{ZONES.map((z) => <option key={z[0]} value={z[0]}>{z[0]} · {z[1]} · {z[2].length > 48 ? z[2].slice(0, 48) + "…" : z[2]}</option>)}</select></div>
      </div>
      <div className="mt-4 grid gap-4">
        <Row n={1} label="URL API" v={url} what="URL" />
        <Row n={2} label="API key" v={key} what="API key" />
        <Row n={3} label="Arahan untuk AI agent" v={prompt} what="arahan" area />
      </div>
      {busy && <p role="status" className="mt-3 text-sm text-accent">{busy}</p>}
      <p className="mt-4 text-xs text-sub">API key ini rahsia (hanya boleh membaca, bukan mengubah). Jika bocor, <button type="button" className="underline" disabled={!!busy || !key} onClick={() => { if (confirm("Tukar API key? Kunci lama berhenti berfungsi serta-merta.")) publish(true); }}>tukar API key</button>.</p>
    </section>
  );
}
