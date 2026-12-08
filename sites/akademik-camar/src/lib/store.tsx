"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Pelajar, Tetapan } from "./types";
import { TETAPAN_LALAI } from "./defaults";
import { normalNama } from "./grading";

export type Peranan = "guru" | "admin";
export type Status = "memuat" | "sedia" | "ditolak" | "ralat";

interface Store {
  peranan: Peranan;
  status: Status;
  mesejRalat: string;
  pelajar: Pelajar[];
  tetapan: Tetapan;
  kemasKini: number | null;
  simpanPelajar: (p: Pelajar, tindakan?: string) => Promise<void>;
  simpanBanyak: (list: Pelajar[], tindakan?: string) => Promise<void>;
  padamPelajar: (id: string) => Promise<void>;
  simpanTetapan: (t: Tetapan) => Promise<void>;
  namaPengguna: string;
  setNamaPengguna: (n: string) => void;
}

const Ctx = createContext<Store | null>(null);
export const useStore = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error("useStore di luar StoreProvider");
  return c;
};


/** Gabung tetapan dari pangkalan data dengan lalai (medan baharu sentiasa ada). */
function gabungTetapan(x: Partial<Tetapan> | undefined): Tetapan {
  if (!x) return TETAPAN_LALAI;
  return {
    ...TETAPAN_LALAI,
    ...x,
    keputusanAkhir: { ...TETAPAN_LALAI.keputusanAkhir, ...(x.keputusanAkhir ?? {}) },
    rendah: { ...TETAPAN_LALAI.rendah, ...(x.rendah ?? {}) },
    menengah: { ...TETAPAN_LALAI.menengah, ...(x.menengah ?? {}) },
    menengahAtas: { ...TETAPAN_LALAI.menengahAtas, ...(x.menengahAtas ?? {}) },
  };
}

/** Buang nilai undefined (Firestore menolaknya). */
function bersih<T>(o: T): T {
  return JSON.parse(JSON.stringify(o));
}

export function StoreProvider({ peranan, emelAdmin, children }: { peranan: Peranan; emelAdmin?: string; children: ReactNode }) {
  const [status, setStatus] = useState<Status>("memuat");
  const [mesejRalat, setMesejRalat] = useState("");
  const [pelajar, setPelajar] = useState<Pelajar[]>([]);
  const [tetapan, setTetapan] = useState<Tetapan>(TETAPAN_LALAI);
  const [kemasKini, setKemasKini] = useState<number | null>(null);
  const [namaGuru, setNamaGuru] = useState("");
  const fs = useRef<typeof import("firebase/firestore") | null>(null);
  const db = useRef<import("firebase/firestore").Firestore | null>(null);

  useEffect(() => {
    setNamaGuru(localStorage.getItem("akd_nama_pengguna") ?? "");
    let henti: (() => void)[] = [];
    let batal = false;
    (async () => {
      try {
        const [{ fbApp, KOL, RTDB_META }, F, D] = await Promise.all([
          import("./firebase"),
          import("firebase/firestore"),
          import("firebase/database"),
        ]);
        if (batal) return;
        const app = fbApp();
        fs.current = F;
        db.current = F.getFirestore(app);
        const onErr = (e: { code?: string; message?: string }) => {
          setStatus(e.code === "permission-denied" ? "ditolak" : "ralat");
          setMesejRalat(e.message ?? String(e));
        };
        henti.push(
          F.onSnapshot(
            F.collection(db.current, KOL.pelajar),
            (snap) => {
              setPelajar(snap.docs.map((d) => ({ ...(d.data() as Omit<Pelajar, "id">), id: d.id })));
              setStatus("sedia");
            },
            onErr,
          ),
          F.onSnapshot(
            F.doc(db.current, KOL.tetapan, "utama"),
            (d) => setTetapan(gabungTetapan(d.exists() ? (d.data() as Tetapan) : undefined)),
            () => {},
          ),
        );
        try {
          const rt = D.getDatabase(app);
          henti.push(D.onValue(D.ref(rt, RTDB_META), (s) => setKemasKini(s.val()?.updatedAt ?? null), () => {}));
        } catch {
          /* RTDB pilihan sahaja */
        }
      } catch (e) {
        setStatus("ralat");
        setMesejRalat(String(e));
      }
    })();
    return () => {
      batal = true;
      henti.forEach((f) => f());
      henti = [];
    };
  }, []);

  const oleh = peranan === "admin" ? emelAdmin || "admin" : `guru: ${namaGuru || "tanpa nama"}`;

  const tandaMeta = useCallback(async () => {
    try {
      const [{ fbApp, RTDB_META }, D] = await Promise.all([import("./firebase"), import("firebase/database")]);
      await D.set(D.ref(D.getDatabase(fbApp()), RTDB_META), { updatedAt: Date.now(), by: oleh.slice(0, 80) });
    } catch {
      /* tidak kritikal */
    }
  }, [oleh]);

  const simpanBanyak = useCallback(
    async (list: Pelajar[], tindakan = "simpan") => {
      const now = Date.now();
      const siap = list.map((p) => ({ ...p, updatedAt: now, updatedBy: oleh.slice(0, 80) }));
      const F = fs.current!;
      const d = db.current!;
      const { KOL } = await import("./firebase");
      // Firestore: maksimum 500 operasi satu batch (2 operasi setiap pelajar: data + log)
      for (let i = 0; i < siap.length; i += 200) {
        const b = F.writeBatch(d);
        for (const p of siap.slice(i, i + 200)) {
          const { id, ...data } = p;
          const ref = id ? F.doc(d, KOL.pelajar, id) : F.doc(F.collection(d, KOL.pelajar));
          b.set(ref, bersih({ ...data, namaKunci: normalNama(p.nama) }));
          b.set(F.doc(F.collection(d, KOL.log)), {
            at: now,
            by: oleh.slice(0, 80),
            tindakan: tindakan.slice(0, 40),
            pelajarId: ref.id,
            nama: p.nama.slice(0, 150),
          });
        }
        await b.commit();
      }
      void tandaMeta();
    },
    [oleh, tandaMeta],
  );

  const simpanPelajar = useCallback((p: Pelajar, tindakan = "kemas kini") => simpanBanyak([p], tindakan), [simpanBanyak]);

  const padamPelajar = useCallback(
    async (id: string) => {
      const F = fs.current!;
      const { KOL } = await import("./firebase");
      const p = pelajar.find((x) => x.id === id);
      const b = F.writeBatch(db.current!);
      b.delete(F.doc(db.current!, KOL.pelajar, id));
      b.set(F.doc(F.collection(db.current!, KOL.log)), {
        at: Date.now(),
        by: oleh.slice(0, 80),
        tindakan: "padam",
        pelajarId: id,
        nama: (p?.nama ?? "").slice(0, 150),
        sebelum: p ? bersih(p) : null,
      });
      await b.commit();
      void tandaMeta();
    },
    [pelajar, oleh, tandaMeta],
  );

  const simpanTetapan = useCallback(
    async (t: Tetapan) => {
      const x = bersih({ ...t, updatedAt: Date.now() });
      const F = fs.current!;
      const { KOL } = await import("./firebase");
      await F.setDoc(F.doc(db.current!, KOL.tetapan, "utama"), x);
      void tandaMeta();
    },
    [tandaMeta],
  );

  const setNamaPengguna = (n: string) => {
    setNamaGuru(n);
    localStorage.setItem("akd_nama_pengguna", n);
  };

  const v = useMemo<Store>(
    () => ({
      peranan,
      status,
      mesejRalat,
      pelajar,
      tetapan,
      kemasKini,
      simpanPelajar,
      simpanBanyak,
      padamPelajar,
      simpanTetapan,
      namaPengguna: namaGuru,
      setNamaPengguna,
    }),
    [peranan, status, mesejRalat, pelajar, tetapan, kemasKini, simpanPelajar, simpanBanyak, padamPelajar, simpanTetapan, namaGuru],
  );
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>;
}
