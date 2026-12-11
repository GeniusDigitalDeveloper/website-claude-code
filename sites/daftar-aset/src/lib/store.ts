import { useSyncExternalStore } from 'react'
import type { Asset, Person, Settings } from './types'
import { todayISO } from './format'
import { cleanAsset, type Backend } from './backend'

/*
  Store aplikasi. Data sebenar datang dari backend (Firestore masa nyata, atau pratonton).
  Setiap tulisan dikemas kini serta-merta dalam paparan (optimistik) dan dihantar ke backend;
  snapshot masa nyata kemudian menyelaraskan semua peranti.
*/

interface State {
  assets: Asset[]
  settings: Settings
  /** true selepas snapshot pertama aset DAN tetapan diterima */
  ready: boolean
  /** Ralat membaca data (cth. rules belum dipasang) */
  error: { code: string; message: string } | null
}

const DEFAULT_SETTINGS: Settings = { org: '', prefix: 'AST', scanBase: '' }
const EMPTY: State = { assets: [], settings: { ...DEFAULT_SETTINGS }, ready: false, error: null }

let state: State = EMPTY
let backend: Backend | null = null
let stopFn: (() => void) | null = null
const listeners = new Set<() => void>()
const errorListeners = new Set<(msg: string) => void>()

function set(next: Partial<State>) {
  state = { ...state, ...next }
  listeners.forEach((l) => l())
}

function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useStore(): State {
  return useSyncExternalStore(subscribe, () => state)
}

export const getState = () => state

/** Mesej ralat tulisan (cth. tiada kebenaran) untuk dipaparkan sebagai toast. */
export function onStoreError(cb: (msg: string) => void) {
  errorListeners.add(cb)
  return () => errorListeners.delete(cb)
}

function errCode(e: unknown) {
  return String((e as { code?: string })?.code || '')
}

function writeFailed(e: unknown) {
  const c = errCode(e)
  const msg = c.includes('permission-denied')
    ? 'Tiada kebenaran menyimpan. Pastikan rules ASET baharu sudah dipasang dan anda log masuk sebagai admin.'
    : c.includes('unavailable')
      ? 'Tiada sambungan. Perubahan akan dihantar bila talian pulih.'
      : `Gagal menyimpan (${c || 'ralat'})`
  errorListeners.forEach((l) => l(msg))
}

/** Mula membaca data dari backend. Pulangkan fungsi henti. */
export function startStore(b: Backend): () => void {
  stopFn?.()
  backend = b
  state = EMPTY
  let gotAssets = false
  let gotSettings = false
  const stop = b.start(
    (snap) => {
      const next: Partial<State> = { error: null }
      if (snap.assets) {
        gotAssets = true
        next.assets = snap.assets
      }
      if (snap.settings) {
        gotSettings = true
        next.settings = { ...DEFAULT_SETTINGS, ...snap.settings }
      }
      next.ready = gotAssets && gotSettings
      set(next)
    },
    (e) => set({ error: { code: errCode(e), message: String((e as Error)?.message || e) }, ready: false })
  )
  stopFn = () => {
    stop()
    backend = null
    stopFn = null
  }
  listeners.forEach((l) => l())
  return stopFn
}

export async function signOutStore() {
  const b = backend
  stopFn?.()
  state = EMPTY
  await b?.signOut?.()
}

function write(p: Promise<void> | undefined) {
  p?.catch(writeFailed)
}

export const uid = () =>
  (crypto.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36)).replace(/-/g, '').slice(0, 16)

export function newPerson(role = ''): Person {
  return { id: uid(), name: '', role, phone: '' }
}

export function nextCode(prefix: string, date: string, excludeId?: string): string {
  const year = (date || todayISO()).slice(0, 4)
  const p = (prefix || 'AST').toUpperCase()
  const re = new RegExp(`^${p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}-${year}-(\\d+)$`)
  let max = 0
  for (const a of state.assets) {
    if (a.id === excludeId) continue
    const m = a.code.match(re)
    if (m) max = Math.max(max, parseInt(m[1], 10))
  }
  return `${p}-${year}-${String(max + 1).padStart(4, '0')}`
}

export function saveAsset(a: Asset) {
  const exists = state.assets.some((x) => x.id === a.id)
  const assets = exists ? state.assets.map((x) => (x.id === a.id ? a : x)) : [a, ...state.assets]
  set({ assets })
  write(backend?.putAssets([a]))
}

/**
 * Duplikat aset: ID aset baharu (berturutan) dan QR baharu, semua teks lain kekal sama.
 * Pulangkan aset-aset baharu mengikut turutan.
 */
export function duplicateAsset(id: string, count = 1): Asset[] {
  const src = state.assets.find((a) => a.id === id)
  if (!src) return []
  const n = Math.max(1, Math.min(100, Math.floor(count)))
  const made: Asset[] = []
  const now = Date.now()
  const prefix = (src.code.match(/^([A-Z0-9]+)-\d{4}-\d+$/)?.[1] || state.settings.prefix || 'AST').toUpperCase()
  for (let i = 0; i < n; i++) {
    // nextCode membaca state, jadi masukkan setiap salinan dahulu sebelum kira yang seterusnya
    const code = nextCode(prefix, src.date)
    const copy: Asset = {
      ...structuredClone(src),
      id: uid(),
      code,
      people: src.people.map((p) => ({ ...p, id: uid() })),
      createdAt: now + i,
      updatedAt: now + i
    }
    state = { ...state, assets: [copy, ...state.assets] }
    made.push(copy)
  }
  set({})
  write(backend?.putAssets(made))
  return made
}

export function deleteAssets(ids: string[]) {
  const s = new Set(ids)
  set({ assets: state.assets.filter((a) => !s.has(a.id)) })
  write(backend?.removeAssets(ids))
}

export function deleteAsset(id: string) {
  deleteAssets([id])
}

export function updateSettings(patch: Partial<Settings>) {
  const settings = { ...state.settings, ...patch }
  set({ settings })
  write(backend?.putSettings(settings))
}

/** Import: tambah aset dari fail (ID sama = dikemas kini). Aset lain tidak disentuh. */
export function importAssets(assets: Asset[], settings?: Partial<Settings>) {
  const m = new Map(state.assets.map((a) => [a.id, a]))
  assets.forEach((a) => m.set(a.id, a))
  set({ assets: [...m.values()].sort((a, b) => b.createdAt - a.createdAt) })
  write(backend?.putAssets(assets))
  if (settings && Object.keys(settings).length) updateSettings(settings)
}

export function clearAll() {
  deleteAssets(state.assets.map((a) => a.id))
}

export function exportJSON(ids?: string[]): string {
  const sel = ids ? new Set(ids) : null
  const assets = sel ? state.assets.filter((a) => sel.has(a.id)) : state.assets
  return JSON.stringify({ app: 'daftar-aset', version: 1, exportedAt: new Date().toISOString(), settings: state.settings, assets }, null, 2)
}

export function parseImport(text: string): { assets: Asset[]; settings: Partial<Settings> } | null {
  try {
    const d = JSON.parse(text)
    if (!d || !Array.isArray(d.assets)) return null
    const str = (v: unknown, n: number) => (typeof v === 'string' ? v.slice(0, n) : '')
    const assets: Asset[] = d.assets
      .filter((a: Record<string, unknown>) => a && typeof a.name === 'string' && a.name)
      .map((a: Record<string, unknown>) => {
        const x = cleanAsset(str(a.id, 40).replace(/[^A-Za-z0-9_-]/g, '') || uid(), a, uid)
        return { ...x, date: x.date || todayISO() }
      })
    const st = d.settings || {}
    return { assets, settings: { org: str(st.org, 120), prefix: str(st.prefix, 10) || 'AST', scanBase: str(st.scanBase, 400) } }
  } catch {
    return null
  }
}


export function sampleAssets(prefix: string): Asset[] {
  const t = Date.now()
  const y = todayISO().slice(0, 4)
  const p = (prefix || 'AST').toUpperCase()
  const mk = (n: number, a: Omit<Asset, 'id' | 'code' | 'createdAt' | 'updatedAt'>): Asset => ({
    ...a,
    id: uid(),
    code: `${p}-${y}-${String(n).padStart(4, '0')}`,
    createdAt: t - n * 1000,
    updatedAt: t - n * 1000
  })
  const d = (offset: number) => {
    const x = new Date()
    x.setDate(x.getDate() - offset)
    return todayISO(x)
  }
  return [
    mk(1, {
      name: 'Laptop Dell Latitude 5440',
      type: 'Peralatan ICT',
      brand: 'Dell',
      model: 'Latitude 5440',
      serial: 'DL5440-8H2K91',
      location: 'Bilik Guru, Aras 1',
      date: d(2),
      people: [
        { id: uid(), name: 'Ahmad Faiz bin Rahman', role: 'Penanggungjawab utama', phone: '012-345 6789' },
        { id: uid(), name: 'Nur Aisyah binti Kamal', role: 'Pengguna', phone: '' }
      ],
      note: 'Termasuk pengecas asal dan beg sandang.'
    }),
    mk(2, {
      name: 'Projektor Epson EB-X51',
      type: 'Audio Visual',
      brand: 'Epson',
      model: 'EB-X51',
      serial: 'X51V0023318',
      location: 'Bilik Mesyuarat Utama',
      date: d(9),
      people: [
        { id: uid(), name: 'Mohd Hafiz bin Osman', role: 'Penanggungjawab utama', phone: '019-876 5432' },
        { id: uid(), name: 'Siti Hajar binti Yusof', role: 'Penyelia', phone: '' },
        { id: uid(), name: 'Lim Wei Jian', role: 'Juruteknik', phone: '' }
      ],
      note: ''
    }),
    mk(3, {
      name: 'Kerusi Pejabat Ergonomik',
      type: 'Perabot',
      brand: 'Ikea',
      model: 'Markus',
      serial: '',
      location: 'Pejabat Pentadbiran',
      date: d(21),
      people: [{ id: uid(), name: 'Rosnah binti Ali', role: 'Penanggungjawab utama', phone: '' }],
      note: ''
    }),
    mk(4, {
      name: 'Pencetak HP LaserJet Pro M404dn',
      type: 'Peralatan Pejabat',
      brand: 'HP',
      model: 'M404dn',
      serial: 'PHBXK31209',
      location: 'Bilik Fotostat',
      date: d(40),
      people: [
        { id: uid(), name: 'Kumaran a/l Selvam', role: 'Penanggungjawab utama', phone: '011-2233 4455' },
        { id: uid(), name: 'Ahmad Faiz bin Rahman', role: 'Penyelia', phone: '' }
      ],
      note: 'Toner diganti setiap 3 bulan.'
    })
  ]
}
