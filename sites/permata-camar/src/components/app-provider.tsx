"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { firebaseConfig } from "@/firebase-config";
import { JENIS_DEFAULT, SUBJEK_DEFAULT, TETAPAN_DEFAULT } from "@/lib/data/default";
import type { SkalaMap } from "@/lib/grading/kira";
import { SKALA_DEFAULT, type SkalaId } from "@/lib/grading/skala";
import { getStore, type Tulis } from "@/lib/store";
import type { JenisPenilaian, Kelas, Pengguna, SkalaSimpan, Subjek, Tetapan } from "@/lib/types";

type Toast = { id: number; teks: string; jenis: "ok" | "ralat" | "info" };

interface Ctx {
  sedia: boolean;
  mod: "demo" | "firebase";
  pengguna: Pengguna | null;
  tetapan: Tetapan;
  skala: SkalaMap;
  jenis: JenisPenilaian[];
  subjek: Subjek[];
  kelas: Kelas[];
  muatSemula: () => Promise<void>;
  toast: (teks: string, jenis?: Toast["jenis"]) => void;
  bolehUbahKelas: (kelasId: string) => boolean;
  isAdmin: boolean;
  logMasuk: (email: string, kata: string) => Promise<void>;
  daftar: (nama: string, email: string, kata: string) => Promise<void>;
  logKeluar: () => Promise<void>;
  lupaKata: (email: string) => Promise<void>;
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

async function seedAsas() {
  const st = getStore();
  const ops: Tulis[] = [
    { col: "tetapan", id: "app", data: TETAPAN_DEFAULT },
    ...JENIS_DEFAULT.map((j) => ({ col: "jenis" as const, id: j.id, data: j })),
    ...SUBJEK_DEFAULT.map((s) => ({ col: "subjek" as const, id: s.id, data: s })),
  ];
  await st.batch(ops);
}

/**
 * Pastikan pengguna Auth (akaun sedia ada atau baharu) ada profil akademik.
 * Pengguna pertama yang dibenarkan oleh rules menjadi admin (bootstrap); selebihnya "menunggu".
 */
async function pastikanProfil(uid: string, nama: string, email: string): Promise<Pengguna> {
  const st = getStore();
  const ada = await st.get<Pengguna>("pengguna", uid);
  if (ada) return ada;
  const asas = { nama, email, kelasIds: [] as string[] };
  const boot = await st.get("meta", "bootstrap").catch(() => null);
  if (!boot) {
    try {
      await st.batch([
        { col: "meta", id: "bootstrap", data: { uid } },
        { col: "pengguna", id: uid, data: { ...asas, peranan: "admin" } },
      ]);
      return { id: uid, ...asas, peranan: "admin" };
    } catch {
      /* bukan calon admin: teruskan sebagai menunggu */
    }
  }
  await st.set("pengguna", uid, { ...asas, peranan: "menunggu" });
  return { id: uid, ...asas, peranan: "menunggu" };
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const mod = firebaseConfig ? "firebase" : "demo";
  const [sedia, setSedia] = useState(false);
  const [pengguna, setPengguna] = useState<Pengguna | null>(null);
  const [tetapan, setTetapan] = useState<Tetapan>(TETAPAN_DEFAULT);
  const [skala, setSkala] = useState<SkalaMap>(SKALA_DEFAULT);
  const [jenis, setJenis] = useState<JenisPenilaian[]>([]);
  const [subjek, setSubjek] = useState<Subjek[]>([]);
  const [kelas, setKelas] = useState<Kelas[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const tid = useRef(0);
  const namaBaru = useRef("");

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
    setJenis(j.sort((a, b) => a.susunan - b.susunan));
    setSubjek(s);
    setKelas(k.sort((a, b) => a.tahun - b.tahun || a.nama.localeCompare(b.nama, "ms")));
  }, []);

  const mula = useCallback(
    async (p: Pengguna | null) => {
      setPengguna(p);
      if (p && p.peranan !== "menunggu") {
        const t = await getStore().get<Tetapan>("tetapan", "app");
        if (!t && p.peranan === "admin") await seedAsas();
        await muatSemula();
      }
      setSedia(true);
    },
    [muatSemula],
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
      const { onAuthStateChanged } = await import("firebase/auth");
      const { firebaseAuth } = await import("@/lib/store/firestore");
      unsub = onAuthStateChanged(await firebaseAuth(firebaseConfig), async (u) => {
        try {
          if (!u) return mula(null);
          await mula(await pastikanProfil(u.uid, namaBaru.current || u.displayName || u.email || "", u.email ?? ""));
        } catch (e) {
          toast("Gagal memuatkan data: " + (e as Error).message, "ralat");
          setSedia(true);
        }
      });
    })();
    return () => unsub();
  }, [mula, toast]);

  const logMasuk = useCallback(async (email: string, kata: string) => {
    const { signInWithEmailAndPassword } = await import("firebase/auth");
    const { firebaseAuth } = await import("@/lib/store/firestore");
    await signInWithEmailAndPassword(await firebaseAuth(firebaseConfig!), email, kata);
  }, []);

  const daftar = useCallback(async (nama: string, email: string, kata: string) => {
    const { createUserWithEmailAndPassword, updateProfile } = await import("firebase/auth");
    const { firebaseAuth } = await import("@/lib/store/firestore");
    namaBaru.current = nama;
    const cred = await createUserWithEmailAndPassword(await firebaseAuth(firebaseConfig!), email, kata);
    await updateProfile(cred.user, { displayName: nama }).catch(() => {});
    // Profil akademik dicipta oleh onAuthStateChanged → pastikanProfil()
  }, []);

  const logKeluar = useCallback(async () => {
    if (!firebaseConfig) return;
    const { signOut } = await import("firebase/auth");
    const { firebaseAuth } = await import("@/lib/store/firestore");
    await signOut(await firebaseAuth(firebaseConfig));
  }, []);

  const lupaKata = useCallback(async (email: string) => {
    const { sendPasswordResetEmail } = await import("firebase/auth");
    const { firebaseAuth } = await import("@/lib/store/firestore");
    await sendPasswordResetEmail(await firebaseAuth(firebaseConfig!), email);
  }, []);

  const isAdmin = pengguna?.peranan === "admin";
  const bolehUbahKelas = useCallback(
    (kelasId: string) => !!pengguna && (pengguna.peranan === "admin" || ((pengguna.peranan === "guru" || pengguna.peranan === "warden") && pengguna.kelasIds.includes(kelasId))),
    [pengguna],
  );

  const value = useMemo<Ctx>(
    () => ({ sedia, mod, pengguna, tetapan, skala, jenis, subjek, kelas, muatSemula, toast, bolehUbahKelas, isAdmin, logMasuk, daftar, logKeluar, lupaKata }),
    [sedia, mod, pengguna, tetapan, skala, jenis, subjek, kelas, muatSemula, toast, bolehUbahKelas, isAdmin, logMasuk, daftar, logKeluar, lupaKata],
  );

  return (
    <AppCtx.Provider value={value}>
      {children}
      <div className="no-print pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex flex-col items-center gap-2 px-4 md:bottom-6" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.jenis === "ralat" ? "alert" : "status"}
            className={`pointer-events-auto max-w-md rounded-xl px-4 py-3 text-sm font-medium shadow-lg ${
              t.jenis === "ralat" ? "bg-red-700 text-white" : t.jenis === "info" ? "bg-navy text-white" : "bg-emerald-700 text-white"
            }`}
          >
            {t.teks}
          </div>
        ))}
      </div>
    </AppCtx.Provider>
  );
}
