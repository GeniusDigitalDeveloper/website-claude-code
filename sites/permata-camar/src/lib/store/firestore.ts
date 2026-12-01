import type { FirebaseOptions } from "firebase/app";
import type { Firestore } from "firebase/firestore";
import type { Koleksi, Store, Tulis } from "./types";

// Semua modul Firebase dimuat secara malas (lazy) supaya bundle awal kecil.

/** Projek Firebase dikongsi dengan apps lain: semua koleksi sistem ini berawalan `akademik_`. */
export const AWALAN = "akademik_";
const c = (col: Koleksi) => AWALAN + col;
let dbP: Promise<Firestore> | null = null;

export async function firebaseApp(config: FirebaseOptions) {
  const { getApp, getApps, initializeApp } = await import("firebase/app");
  return getApps().length ? getApp() : initializeApp(config);
}

export async function firebaseAuth(config: FirebaseOptions) {
  const { getAuth } = await import("firebase/auth");
  return getAuth(await firebaseApp(config));
}

function firestoreDb(config: FirebaseOptions) {
  if (!dbP) {
    dbP = (async () => {
      const { initializeFirestore } = await import("firebase/firestore");
      return initializeFirestore(await firebaseApp(config), { ignoreUndefinedProperties: true });
    })();
  }
  return dbP;
}

export function firestoreStore(config: FirebaseOptions): Store {
  const fs = () => import("firebase/firestore");
  return {
    mode: "firebase",
    async list<T>(col: Koleksi, where?: [string, unknown]) {
      const { collection, getDocs, query, where: fwhere } = await fs();
      const ref = collection(await firestoreDb(config), c(col));
      const snap = await getDocs(where ? query(ref, fwhere(where[0], "==", where[1])) : ref);
      return snap.docs.map((s) => ({ ...s.data(), id: s.id }) as T);
    },
    async get<T>(col: Koleksi, id: string) {
      const { doc, getDoc } = await fs();
      const s = await getDoc(doc(await firestoreDb(config), c(col), id));
      return s.exists() ? ({ ...s.data(), id: s.id } as T) : null;
    },
    async set(col, id, data) {
      const { doc, setDoc } = await fs();
      await setDoc(doc(await firestoreDb(config), c(col), id), { ...data, id });
    },
    async remove(col, id) {
      const { doc, deleteDoc } = await fs();
      await deleteDoc(doc(await firestoreDb(config), c(col), id));
    },
    async batch(ops: Tulis[]) {
      const { doc, writeBatch } = await fs();
      const db = await firestoreDb(config);
      // Had Firestore: 500 operasi setiap batch
      for (let i = 0; i < ops.length; i += 450) {
        const b = writeBatch(db);
        for (const op of ops.slice(i, i + 450)) {
          const ref = doc(db, c(op.col), op.id);
          if (op.data === null) b.delete(ref);
          else b.set(ref, { ...op.data, id: op.id });
        }
        await b.commit();
      }
    },
  };
}
