"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { User } from "firebase/auth";
import { firebaseConfig } from "@/firebase-config";
import { JENIS_DEFAULT, SUBJEK_DEFAULT, TETAPAN_DEFAULT } from "@/lib/data/default";
import type { SkalaMap } from "@/lib/grading/kira";
import { SKALA_DEFAULT, type SkalaId } from "@/lib/grading/skala";
import { getStore, type Tulis } from "@/lib/store";
import { kategoriJenis, type JenisPenilaian, type Kelas, type Pengguna, type SkalaSimpan, type Subjek, type Tetapan } from "@/lib/types";

type Toast = { id: number; teks: string; jenis: "ok" | "ralat" | "info" };

/**
 * Status akses:
 *  - "masuk"        : boleh guna sistem (pengguna terbuka / berdaftar / admin)
 *  - "perlu-daftar" : Mod Daftar hidup → mesti daftar/log masuk dengan Google
 *  - "ditolak"      : akaun Google tidak berdaftar & Mod Daftar tutup (sepatutnya jarang)
 */
type Akses = "masuk" | "perlu-daftar";

interface Ctx {
  sedia: boolean;
  mod: "demo" | "firebase";
  akses: Akses;
  pengguna: Pengguna | null;
  tetapan: Tetapan;
  skala: SkalaMap;
  jenis: JenisPenilaian[];
  subjek: Subjek[];
  kelas: Kelas[];
  modDaftar: boolean;
  /** Sesi akademik yang dipilih di header (kelas ditapis ikut sesi ini) */
  sesi: string;
  setSesi: (s: string) => void;
  senaraiSesi: string[];
  /** Kelas bagi sesi yang dipilih */
  kelasSesi: Kelas[];
  setModDaftar: (buka: boolean) => Promise<void>;
  muatSemula: () => Promise<void>;
  toast: (teks: string, jenis?: Toast["jenis"]) => void;
  bolehUbahKelas: (kelasId: string) => boolean;
  bolehUrusKelas: boolean;
  isAdmin: boolean;
  /** Pengguna masuk tanpa log masuk (Mod Terbuka) */
  terbuka: boolean;
  masukGoogle: () => Promise<void>;
  logMasukAdmin: (email: string, kata: string) => Promise<void>;
  logKeluar: () => Promise<void>;
  lupaKata: (email: string) => Promise<void>;
  paparLoginAdmin: boolean;
  setPaparLoginAdmin: (v: boolean) => void;
}

const AppCtx = createContext<Ctx | null>(null);

export const useApp = () => {
  const c = useContext(AppCtx);
  if (!c) throw new Error("useApp di luar AppProvider");
  return c;
};

const PENGGUNA_DEMO: Pengguna = { id: "demo", nama: "Admin (Demo)", email: "demo@permata-camar", peranan: "admin", kelasIds: [] };

function gabungSkala(simpan: SkalaSimpan[]): SkalaMap {
  const out = structuredClone(SKALA_DEFAULT) as SkalaMap;
  for (const s of simpan) if (out[s.id as SkalaId] && s.bands?.length) out[s.id as SkalaId].bands = s.bands;
  return out;
}

/** Versi 2: Peperiksaan (gred) dan PBD (TP) diasingkan — tambah kategori pada jenis sedia ada. */
const VERSI_DATA = 2;
async function pindahData(t: Tetapan) {
  if ((t.versiData ?? 1) >= VERSI_DATA) return;
  const st = getStore();
  const sedia = await st.list<JenisPenilaian>("jenis");
  const ops: Tulis[] = sedia.map((j) => ({ col: "jenis" as const, id: j.id, data: { ...j, kategori: kategoriJenis(j) } }));
  for (const d of JENIS_DEFAULT) if (!sedia.some((j) => j.id === d.id)) ops.push({ col: "jenis", id: d.id, data: d });
  ops.push({ col: "tetapan", id: "app", data: { ...t, versiData: VERSI_DATA } });
  await st.batch(ops);
}

async function seedAsas() {
  const st = getStore();
  const ops: Tulis[] = [
    { col: "tetapan", id: "app", data: { ...TETAPAN_DEFAULT, versiData: 2 } },
    ...JENIS_DEFAULT.map((j) => ({ col: "jenis" as const, id: j.id, data: j })),
    ...SUBJEK_DEFAULT.map((s) => ({ col: "subjek" as const, id: s.id, data: s })),
  ];
  await st.batch(ops);
}

const auth = async () => {
  const { firebaseAuth } = await import("@/lib/store/firestore");
  return firebaseAuth(firebaseConfig!);
};

/** Tentukan profil pengguna yang log masuk (bukan tanpa nama). null = tiada akses. */
async function profilUntuk(u: User, modDaftar: boolean): Promise<Pengguna | null> {
  const st = getStore();
  const ada = await st.get<Pengguna>("pengguna", u.uid).catch(() => null);
  if (ada && ada.peranan !== "menunggu") return ada;
  const asas = { nama: u.displayName || u.email || "Pengguna", email: u.email ?? "", kelasIds: [] as string[], didaftar: new Date().toISOString() };
  // 1. Pemilik asal projek → admin (rules hanya membenarkan pemilik)
  try {
    await st.set("pengguna", u.uid, { ...asas, peranan: "admin" });
    return { id: u.uid, ...asas, peranan: "admin" };
  } catch {
    /* bukan pemilik */
  }
  // 2. Mod Daftar hidup + Google → daftar sebagai staf
  if (modDaftar) {
    try {
      await st.set("pengguna", u.uid, { ...asas, peranan: "staf" });
      return { id: u.uid, ...asas, peranan: "staf" };
    } catch {
      return null;
    }
  }
  // 3. Mod Terbuka: sesiapa yang log masuk boleh guna seperti pengguna terbuka
  return { id: u.uid, ...asas, peranan: "staf", terbuka: true };
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const mod = firebaseConfig ? "firebase" : "demo";
  const [sedia, setSedia] = useState(false);
  const [akses, setAkses] = useState<Akses>("masuk");
  const [pengguna, setPengguna] = useState<Pengguna | null>(null);
  const [tetapan, setTetapan] = useState<Tetapan>(TETAPAN_DEFAULT);
  const [skala, setSkala] = useState<SkalaMap>(SKALA_DEFAULT);
  const [jenis, setJenis] = useState<JenisPenilaian[]>([]);
  const [subjek, setSubjek] = useState<Subjek[]>([]);
  const [kelas, setKelas] = useState<Kelas[]>([]);
  const [modDaftar, setModDaftarState] = useState(false);
  const [sesiPilih, setSesiPilih] = useState("");
  const [paparLoginAdmin, setPaparLoginAdmin] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const tid = useRef(0);

  const toast = useCallback((teks: string, j: Toast["jenis"] = "ok") => {
    const id = ++tid.current;
    setToasts((t) => [...t, { id, teks, jenis: j }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), j === "ralat" ? 7000 : 3500);
  }, []);

  const muatSemula = useCallback(async () => {
    const st = getStore();
    const [t, sk, j, s, k] = await Promise.all([
      st.get<Tetapan>("tetapan", "app"),
      st.list<SkalaSimpan>("skala"),
      st.list<JenisPenilaian>("jenis"),
      st.list<Subjek>("subjek"),
      st.list<Kelas>("kelas"),
    ]);
    setTetapan(t ?? TETAPAN_DEFAULT);
    setSkala(gabungSkala(sk));
    // Jika admin belum memulakan data asas, guna senarai lalai (ID sama seperti yang akan disimpan)
    setJenis((j.length ? j : JENIS_DEFAULT).sort((a, b) => a.susunan - b.susunan));
    setSubjek(s.length ? s : SUBJEK_DEFAULT);
    setKelas(k.sort((a, b) => a.tahun - b.tahun || a.nama.localeCompare(b.nama, "ms")));
  }, []);

  const mula = useCallback(
    async (p: Pengguna | null, a: Akses = "masuk") => {
      setPengguna(p);
      setAkses(a);
      if (p && a === "masuk") {
        if (p.peranan === "admin") {
          const t = await getStore().get<Tetapan>("tetapan", "app");
          if (!t) await seedAsas();
          else await pindahData(t).catch(() => {});
        }
        await muatSemula();
      }
      setSedia(true);
    },
    [muatSemula],
  );

  // Proses perubahan status log masuk Firebase
  const proses = useCallback(
    async (u: User | null) => {
      const { signInAnonymously } = await import("firebase/auth");
      if (!u) {
        // Tiada sesi: masuk tanpa nama secara automatik (Mod Terbuka / skrin daftar)
        try {
          await signInAnonymously(await auth());
        } catch {
          // Log masuk tanpa nama belum dihidupkan dalam Firebase Auth → paparkan skrin log masuk
          setModDaftarState(true);
          return mula(null, "perlu-daftar");
        }
        return; // onAuthStateChanged akan dipanggil semula
      }
      const m = await getStore().get<{ daftar?: boolean }>("meta", "mod").catch(() => null);
      const daftar = m?.daftar === true;
      setModDaftarState(daftar);
      if (u.isAnonymous) {
        if (daftar) return mula(null, "perlu-daftar");
        return mula({ id: u.uid, nama: "Pengguna", email: "", peranan: "staf", kelasIds: [], terbuka: true });
      }
      const p = await profilUntuk(u, daftar);
      if (!p) {
        toast("Akaun ini belum berdaftar. Minta admin hidupkan Mod Daftar, kemudian cuba lagi.", "ralat");
        const { signOut } = await import("firebase/auth");
        await signOut(await auth());
        return;
      }
      setPaparLoginAdmin(false);
      return mula(p);
    },
    [mula, toast],
  );

  useEffect(() => {
    if (!firebaseConfig) {
      mula(PENGGUNA_DEMO).catch((e) => {
        toast(String(e), "ralat");
        setSedia(true);
      });
      return;
    }
    let unsub = () => {};
    (async () => {
      const { onAuthStateChanged, getRedirectResult } = await import("firebase/auth");
      const a = await auth();
      getRedirectResult(a).catch((e) => toast("Log masuk Google gagal: " + (e as Error).message, "ralat"));
      unsub = onAuthStateChanged(a, (u) => {
        proses(u).catch((e) => {
          toast("Gagal memuatkan data: " + (e as Error).message, "ralat");
          setSedia(true);
        });
      });
    })();
    return () => unsub();
  }, [mula, proses, toast]);

  const masukGoogle = useCallback(async () => {
    const { GoogleAuthProvider, signInWithPopup, signInWithRedirect } = await import("firebase/auth");
    const a = await auth();
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    try {
      await signInWithPopup(a, provider);
    } catch (e) {
      const code = (e as { code?: string }).code ?? "";
      if (code === "auth/popup-blocked" || code === "auth/operation-not-supported-in-this-environment") {
        await signInWithRedirect(a, provider);
        return;
      }
      if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") return;
      throw e;
    }
  }, []);

  const logMasukAdmin = useCallback(async (email: string, kata: string) => {
    const { signInWithEmailAndPassword } = await import("firebase/auth");
    await signInWithEmailAndPassword(await auth(), email, kata);
  }, []);

  const logKeluar = useCallback(async () => {
    if (!firebaseConfig) return;
    const { signOut } = await import("firebase/auth");
    setSedia(false);
    await signOut(await auth()); // proses() akan masuk semula tanpa nama
  }, []);

  const lupaKata = useCallback(async (email: string) => {
    const { sendPasswordResetEmail } = await import("firebase/auth");
    await sendPasswordResetEmail(await auth(), email);
  }, []);

  const setModDaftar = useCallback(
    async (buka: boolean) => {
      await getStore().set("meta", "mod", { daftar: buka, dikemaskini: new Date().toISOString() });
      setModDaftarState(buka);
      toast(buka ? "Mod Daftar DIHIDUPKAN: pengguna mesti daftar dengan Google." : "Mod Daftar DITUTUP: sesiapa boleh terus masuk.");
    },
    [toast],
  );

  const sesi = sesiPilih || tetapan.sesiSemasa;
  const senaraiSesi = useMemo(
    () => [...new Set([tetapan.sesiSemasa, ...kelas.map((k) => k.sesi)])].filter(Boolean).sort((a, b) => b.localeCompare(a)),
    [kelas, tetapan.sesiSemasa],
  );
  const kelasSesi = useMemo(() => kelas.filter((k) => k.sesi === sesi), [kelas, sesi]);
  const setSesi = useCallback((v: string) => {
    setSesiPilih(v);
    try { localStorage.setItem("pc:sesi", v); } catch {}
  }, []);
  useEffect(() => {
    try {
      const v = localStorage.getItem("pc:sesi");
      if (v) setSesiPilih(v);
    } catch {}
  }, []);

  const isAdmin = pengguna?.peranan === "admin";
  const terbuka = !!pengguna?.terbuka;
  const bolehUrusKelas = !!pengguna && (pengguna.peranan === "admin" || pengguna.peranan === "staf");
  const bolehUbahKelas = useCallback(
    (kelasId: string) =>
      !!pengguna &&
      (pengguna.peranan === "admin" ||
        pengguna.peranan === "staf" ||
        ((pengguna.peranan === "guru" || pengguna.peranan === "warden") && pengguna.kelasIds.includes(kelasId))),
    [pengguna],
  );

  const value = useMemo<Ctx>(
    () => ({
      sedia, mod, akses, pengguna, tetapan, skala, jenis, subjek, kelas, modDaftar, setModDaftar, muatSemula, toast,
      sesi, setSesi, senaraiSesi, kelasSesi,
      bolehUbahKelas, bolehUrusKelas, isAdmin, terbuka, masukGoogle, logMasukAdmin, logKeluar, lupaKata, paparLoginAdmin, setPaparLoginAdmin,
    }),
    [sedia, mod, akses, pengguna, tetapan, skala, jenis, subjek, kelas, modDaftar, setModDaftar, muatSemula, toast,
      sesi, setSesi, senaraiSesi, kelasSesi,
      bolehUbahKelas, bolehUrusKelas, isAdmin, terbuka, masukGoogle, logMasukAdmin, logKeluar, lupaKata, paparLoginAdmin],
  );

  return (
    <AppCtx.Provider value={value}>
      {children}
      <div className="no-print pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex flex-col items-center gap-2 px-4 md:bottom-6" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.jenis === "ralat" ? "alert" : "status"}
            style={{ animation: "toast-masuk 380ms cubic-bezier(.2,.9,.25,1.15)" }}
            className={`pointer-events-auto max-w-md rounded-2xl px-4 py-3 text-sm font-semibold shadow-xl ${
              t.jenis === "ralat" ? "bg-red-600 text-white" : t.jenis === "info" ? "bg-slate-900 text-white" : "bg-emerald-600 text-white"
            }`}
          >
            {t.teks}
          </div>
        ))}
      </div>
    </AppCtx.Provider>
  );
}
