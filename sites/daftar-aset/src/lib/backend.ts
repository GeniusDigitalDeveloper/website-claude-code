import type { Asset, Person, Settings } from './types'

/*
  Tempat simpan data:
  - firebaseBackend: Firestore projek permata-camar (koleksi aset_senarai + aset_tetapan/utama),
    masa nyata (onSnapshot) dengan cache tempatan supaya pantas dan tahan sambungan lemah.
  - demoBackend: pratonton (artifact), data contoh dalam localStorage pelayar ini sahaja.
*/

export interface Snapshot {
  assets?: Asset[]
  settings?: Partial<Settings>
}

export interface Backend {
  start(onData: (s: Snapshot) => void, onError: (e: unknown) => void): () => void
  putAssets(list: Asset[]): Promise<void>
  removeAssets(ids: string[]): Promise<void>
  putSettings(s: Settings): Promise<void>
  /** Log keluar dan buang cache tempatan (Firebase sahaja). */
  signOut?(): Promise<void>
}

const s = (v: unknown, n: number) => (typeof v === 'string' ? v.slice(0, n) : '')
const num = (v: unknown) => (typeof v === 'number' && isFinite(v) ? v : 0)

/** Had panjang medan: sama dengan rules Firestore (asetSah). */
export const LIMITS = { code: 40, name: 200, type: 120, brand: 120, model: 120, serial: 120, location: 200, note: 1000, people: 30, personName: 120, role: 80, phone: 40 } as const

export function cleanPerson(p: Partial<Person> | undefined, mkId: () => string): Person {
  return { id: s(p?.id, 40) || mkId(), name: s(p?.name, LIMITS.personName), role: s(p?.role, LIMITS.role), phone: s(p?.phone, LIMITS.phone) }
}

export function cleanAsset(id: string, d: Record<string, unknown>, mkId: () => string): Asset {
  return {
    id,
    code: s(d.code, LIMITS.code),
    name: s(d.name, LIMITS.name),
    type: s(d.type, LIMITS.type),
    brand: s(d.brand, LIMITS.brand),
    model: s(d.model, LIMITS.model),
    serial: s(d.serial, LIMITS.serial),
    location: s(d.location, LIMITS.location),
    date: /^\d{4}-\d{2}-\d{2}$/.test(s(d.date, 10)) ? s(d.date, 10) : '',
    people: (Array.isArray(d.people) ? d.people : []).slice(0, LIMITS.people).map((p) => cleanPerson(p as Partial<Person>, mkId)),
    note: s(d.note, LIMITS.note),
    createdAt: num(d.createdAt) || Date.now(),
    updatedAt: num(d.updatedAt) || num(d.createdAt) || Date.now()
  }
}

function cleanSettings(d: Record<string, unknown>): Partial<Settings> {
  return { org: s(d.org, 200), prefix: s(d.prefix, 10) || 'AST', scanBase: s(d.scanBase, 500) }
}

const byNewest = (a: Asset, b: Asset) => b.createdAt - a.createdAt

/* ------------------------------ Firebase ------------------------------ */

export async function firebaseBackend(email: string, mkId: () => string): Promise<Backend> {
  const [{ fbApp, KOL }, F] = await Promise.all([import('./firebase'), import('firebase/firestore')])
  const app = fbApp()
  let db: import('firebase/firestore').Firestore
  try {
    db = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) })
  } catch {
    db = F.getFirestore(app)
  }

  const toDoc = (a: Asset) => ({
    code: a.code.slice(0, LIMITS.code),
    name: a.name.slice(0, LIMITS.name),
    type: a.type.slice(0, LIMITS.type),
    brand: a.brand.slice(0, LIMITS.brand),
    model: a.model.slice(0, LIMITS.model),
    serial: a.serial.slice(0, LIMITS.serial),
    location: a.location.slice(0, LIMITS.location),
    date: a.date,
    people: a.people.slice(0, LIMITS.people).map((p) => cleanPerson(p, mkId)),
    note: a.note.slice(0, LIMITS.note),
    createdAt: a.createdAt,
    updatedAt: a.updatedAt,
    updatedBy: email.slice(0, 200)
  })

  // Firestore had 500 operasi satu batch
  async function inBatches<T>(items: T[], op: (b: import('firebase/firestore').WriteBatch, x: T) => void) {
    for (let i = 0; i < items.length; i += 400) {
      const b = F.writeBatch(db)
      items.slice(i, i + 400).forEach((x) => op(b, x))
      await b.commit()
    }
  }

  return {
    start(onData, onError) {
      const unA = F.onSnapshot(
        F.collection(db, KOL.aset),
        (snap) => onData({ assets: snap.docs.map((d) => cleanAsset(d.id, d.data(), mkId)).sort(byNewest) }),
        onError
      )
      const unS = F.onSnapshot(F.doc(db, KOL.tetapan, 'utama'), (d) => onData({ settings: d.exists() ? cleanSettings(d.data()) : {} }), onError)
      return () => {
        unA()
        unS()
      }
    },
    putAssets: (list) => inBatches(list, (b, a) => b.set(F.doc(db, KOL.aset, a.id), toDoc(a))),
    removeAssets: (ids) => inBatches(ids, (b, id) => b.delete(F.doc(db, KOL.aset, id))),
    putSettings: (st) =>
      F.setDoc(F.doc(db, KOL.tetapan, 'utama'), {
        org: st.org.slice(0, 200),
        prefix: st.prefix.slice(0, 10),
        scanBase: st.scanBase.slice(0, 500),
        updatedAt: Date.now(),
        updatedBy: email.slice(0, 200)
      }),
    async signOut() {
      const A = await import('firebase/auth')
      await A.signOut(A.getAuth(app))
      try {
        await F.terminate(db)
        await F.clearIndexedDbPersistence(db)
      } catch {
        /* abaikan: cache akan diganti bila log masuk semula */
      }
    }
  }
}

/* ------------------------------ Pratonton ------------------------------ */

const DEMO_KEY = 'daftar-aset:demo'

export function demoBackend(seed: () => { assets: Asset[]; settings: Partial<Settings> }): Backend {
  let data: { assets: Asset[]; settings: Partial<Settings> }
  try {
    data = JSON.parse(localStorage.getItem(DEMO_KEY) || 'null') || seed()
  } catch {
    data = seed()
  }
  let emit: (s: Snapshot) => void = () => {}
  const save = () => {
    try {
      localStorage.setItem(DEMO_KEY, JSON.stringify(data))
    } catch {
      /* storan disekat: kekal dalam memori */
    }
    emit({ assets: [...data.assets].sort(byNewest), settings: data.settings })
  }
  return {
    start(onData) {
      emit = onData
      queueMicrotask(save)
      return () => {
        emit = () => {}
      }
    },
    async putAssets(list) {
      const m = new Map(data.assets.map((a) => [a.id, a]))
      list.forEach((a) => m.set(a.id, a))
      data = { ...data, assets: [...m.values()] }
      save()
    },
    async removeAssets(ids) {
      const set = new Set(ids)
      data = { ...data, assets: data.assets.filter((a) => !set.has(a.id)) }
      save()
    },
    async putSettings(st) {
      data = { ...data, settings: st }
      save()
    }
  }
}
