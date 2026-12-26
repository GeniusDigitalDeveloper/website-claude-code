// API "TV Solat untuk AI Office" (khas untuk Owner utama sahaja).
// Tiada pelayan: data diterbitkan ke Realtime Database di laluan rahsia agentApi/<API_KEY>, jadi sesiapa yang
// memegang kunci boleh membacanya sebagai JSON biasa:  GET <RTDB_URL>/agentApi/<API_KEY>.json
// Hanya akaun Owner utama boleh menulisnya (lihat rules/database.rules.json dan rules/firestore.rules).
import { ref, set, update, get } from "firebase/database";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { useEffect, useRef, useState } from "react";
import { db, rtdb } from "./firebase";
import { HIJRI_MONTHS, hijriFromGregorian } from "./hijri-core.mjs";
import { ZONES } from "./zones";
import { DEF_SCHED } from "./phase";
import type { AzanItem } from "./useAzan";
import type { Registry, TvDoc } from "./types";

export const MAIN_UID = "oNAY7mTUkyTRMUSE4TWNU5qqflr1";
export const MAIN_EMAIL = "izzulmedia01@gmail.com";
export const isMainOwner = (u?: { uid: string; email?: string | null } | null) => !!u && u.uid === MAIN_UID && (u.email || "").toLowerCase() === MAIN_EMAIL;
export const RTDB_URL = "https://solat-digital-my-default-rtdb.firebaseio.com";
export const APP_ORIGIN = "https://solat-digital-my.web.app";
export const agentEndpoint = (key: string) => `${RTDB_URL}/agentApi/${key}.json`;
export const tvLink = (mid: string) => `${APP_ORIGIN}/?m=${mid}`;
export const embedCode = (mid: string) => `<iframe src="${tvLink(mid)}" title="Solat Digital TV" allow="autoplay; fullscreen" style="width:100%;aspect-ratio:16/9;border:0"></iframe>`;
export type AgentCfg = { key: string; mid: string; zone: string; at: number };

const MON: Record<string, number> = { jan: 1, feb: 2, mac: 3, mar: 3, apr: 4, mei: 5, may: 5, jun: 6, jul: 7, ogo: 8, aug: 8, sep: 9, okt: 10, oct: 10, nov: 11, dis: 12, dec: 12 };
const HARI = ["Ahad", "Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu"];
const hm = (t?: string) => (t || "").slice(0, 5);
const iso = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
export const klToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kuala_Lumpur", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

/** Zon lalai: zon masjid, kemudian padanan nama bandar dalam senarai kawasan JAKIM, kemudian zon pertama negeri. */
export function guessZone(tv?: TvDoc, reg?: Registry): string {
  const z = tv?.zone || reg?.zone; if (z) return z;
  const city = (reg?.city || "").trim().toLowerCase();
  const hit = city && ZONES.find((x) => x[2].toLowerCase().split(/,\s*|\s+dan\s+/).some((a) => a.trim() === city));
  if (hit) return hit[0];
  const st = ZONES.find((x) => x[1] === reg?.state); return st ? st[0] : "SGR01";
}

export type Day = { hari: string; hijri: string; imsak: string; subuh: string; syuruk: string; zuhur: string; asar: string; maghrib: string; isyak: string; jumaat?: string };

async function fetchYear(zone: string, y: number): Promise<{ date: string; imsak: string; fajr: string; syuruk: string; dhuhr: string; asr: string; maghrib: string; isha: string }[]> {
  const r = await fetch(`https://www.e-solat.gov.my/index.php?r=esolatApi/TakwimSolat&period=duration&zone=${zone}`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: `datestart=${y}-01-01&dateend=${y}-12-31` });
  const j = await r.json(); return j.prayerTime || [];
}

/** Waktu solat JAKIM dari hari ini hingga hujung tahun depan (jika JAKIM sudah terbitkan). Hijrah ikut kaedah istilahi JAKIM. */
export async function buildDays(zone: string, jumaatTime?: string): Promise<Record<string, Day>> {
  const today = klToday(), y = +today.slice(0, 4), out: Record<string, Day> = {};
  for (const yr of [y, y + 1]) {
    let rows: Awaited<ReturnType<typeof fetchYear>> = [];
    try { rows = await fetchYear(zone, yr); } catch { if (yr === y) throw new Error("Gagal mendapatkan waktu solat JAKIM."); }
    for (const p of rows) {
      const m = String(p.date).match(/^(\d{1,2})-([A-Za-z]{3,4})-(\d{4})$/); if (!m) continue;
      const mo = MON[m[2].toLowerCase().slice(0, 3)]; if (!mo) continue;
      const key = iso(+m[3], mo, +m[1]); if (key < today) continue;
      const dt = new Date(Date.UTC(+m[3], mo - 1, +m[1])); const h = hijriFromGregorian(+m[3], mo, +m[1]); const fri = dt.getUTCDay() === 5;
      out[key] = { hari: HARI[dt.getUTCDay()], hijri: `${h.d} ${HIJRI_MONTHS[h.m - 1]} ${h.y}H`, imsak: hm(p.imsak), subuh: hm(p.fajr), syuruk: hm(p.syuruk), zuhur: hm(p.dhuhr), asar: hm(p.asr), maghrib: hm(p.maghrib), isyak: hm(p.isha), ...(fri ? { jumaat: jumaatTime ? hm(jumaatTime) : hm(p.dhuhr) } : {}) };
    }
  }
  if (!Object.keys(out).length) throw new Error("JAKIM tidak memulangkan data untuk zon ini.");
  return out;
}

const abs = (u: string) => { try { return new URL(u, APP_ORIGIN).href; } catch { return u; } };
/** Maklumat masjid, TV, azan dan tetapan (bahagian yang berubah bila admin mengedit). */
export function buildMeta(mid: string, zone: string, tv: TvDoc | undefined, reg: Registry | undefined, lib: AzanItem[]) {
  const pick = (k: string) => { const id = tv?.azanByPrayer?.[k] || tv?.azanId; const a = id ? lib.find((x) => x.id === id) : null; return a && (!a.prayers?.length || a.prayers.includes(k)) ? a : null; };
  const url = (k: string) => abs(pick(k)?.url || (k === "fajr" ? "/assets/azan-subuh.m4a" : "/assets/azan.m4a"));
  const z = ZONES.find((x) => x[0] === zone); const sc = { ...DEF_SCHED, ...(tv?.sched ?? {}) };
  return {
    masjid: { id: mid, nama: reg?.name || tv?.name || "", alamat: reg?.address || "", bandar: reg?.city || "", poskod: reg?.postcode || "", negeri: reg?.state || tv?.state || z?.[1] || "", negara: reg?.country || tv?.country || "Malaysia", zon: zone, kawasanZon: z?.[2] || "" },
    tv: { url: tvLink(mid), embedHtml: embedCode(mid), nota: "Buka URL ini (atau letak dalam iframe dengan allow=\"autoplay\") untuk paparan TV penuh. TV memainkan azan sendiri pada waktunya dan dikemas kini serta-merta bila admin mengedit." },
    azan: { subuh: url("fajr"), zuhur: url("dhuhr"), asar: url("asr"), maghrib: url("maghrib"), isyak: url("isha"), senyap: !!tv?.azanMute, tundaMinit: Math.max(0, tv?.azanDelayMin ?? 0) },
    tetapan: { notifikasiSebelumAzan: !tv?.notifOff, minitSebelumAzan: Math.max(0, tv?.preMin ?? 5), iqamahMinit: sc.iqamahMin, waktuJumaat: tv?.jumaatTime ? hm(tv.jumaatTime) : null, aksesPenuh: tv?.plan === "full" },
  };
}

const GUIDE = "Format: JSON. Zon masa Asia/Kuala_Lumpur (UTC+8). Ambil tarikh hari ini (YYYY-MM-DD) di Malaysia, baca waktuSolat[tarikh]. Waktu dalam format 24 jam HH:MM. Pada hari Jumaat guna medan 'jumaat' sebagai ganti zuhur. Waktu seterusnya = waktu pertama (subuh, zuhur/jumaat, asar, maghrib, isyak) yang belum berlalu; jika semua berlalu, guna subuh hari esok. Untuk azan: mainkan fail audio dalam 'azan' (subuh guna azan.subuh) pada waktu masuk + tundaMinit, kecuali azan.senyap = true. Imsak dan syuruk bukan waktu azan. Data dikemas kini automatik oleh Solat Digital.";

export async function writeFeed(key: string, meta: ReturnType<typeof buildMeta>, days: Record<string, Day>) {
  const ks = Object.keys(days).sort();
  await set(ref(rtdb, `agentApi/${key}`), { api: "Solat Digital - API TV Solat (AI Office) v1", sumber: "JAKIM e-solat.gov.my", zonMasa: "Asia/Kuala_Lumpur", caraGuna: GUIDE, dikemaskini: new Date().toISOString(), dari: ks[0], sehingga: ks[ks.length - 1], ...meta, waktuSolat: days });
}

/** Penyegerakan automatik: kemas kini maklumat masjid serta-merta bila berubah, dan tambah data waktu solat bila hampir habis. Hanya berjalan untuk Owner utama. */
export function useAgentSync(user: { uid: string; email?: string | null } | null | undefined, tvMap: Record<string, TvDoc>, regMap: Record<string, Registry>, lib: AzanItem[]) {
  const [cfg, setCfg] = useState<AgentCfg | null | undefined>(undefined); const last = useRef(""); const topped = useRef("");
  const main = isMainOwner(user);
  useEffect(() => { if (!main) return; return onSnapshot(doc(db, "agentCfg", "main"), (s) => setCfg((s.data() as AgentCfg) ?? null), () => setCfg(null)); }, [main]);
  const tv = cfg ? tvMap[cfg.mid] : undefined, reg = cfg ? regMap[cfg.mid] : undefined;
  useEffect(() => {
    if (!main || !cfg?.key || !tv) return;
    const meta = buildMeta(cfg.mid, cfg.zone, tv, reg, lib); const sig = JSON.stringify(meta);
    if (sig !== last.current) { last.current = sig; update(ref(rtdb, `agentApi/${cfg.key}`), { ...meta, dikemaskini: new Date().toISOString() }).catch(() => {}); }
    const tk = cfg.key + cfg.zone + (tv.jumaatTime || ""); const force = topped.current !== "" && topped.current.startsWith(cfg.key + cfg.zone) && topped.current !== tk;
    if (topped.current === tk) return; topped.current = tk;
    (async () => {
      try {
        const s = await get(ref(rtdb, `agentApi/${cfg.key}/sehingga`)); const until = (s.val() as string) || "";
        const need = new Date(Date.now() + 60 * 864e5).toISOString().slice(0, 10);
        if (force || until < need || !(await get(ref(rtdb, `agentApi/${cfg.key}/waktuSolat/${klToday()}`))).exists()) await writeFeed(cfg.key, meta, await buildDays(cfg.zone, tv.jumaatTime));
      } catch {}
    })();
  }, [main, cfg, tv, reg, lib]);
  return cfg;
}

export const newKey = () => "sdk_" + Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => "abcdefghijkmnpqrstuvwxyz23456789"[b % 32]).join("");
export async function saveCfg(c: AgentCfg) { await setDoc(doc(db, "agentCfg", "main"), c); }
