import { useSyncExternalStore } from 'react'
import type { Asset, Person, Settings } from './types'
import { todayISO } from './format'

const KEY = 'daftar-aset:v1'

interface State {
  assets: Asset[]
  settings: Settings
}

const DEFAULT_SETTINGS: Settings = { org: '', prefix: 'AST', scanBase: '', pinHash: '' }

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const s = JSON.parse(raw)
      return {
        assets: Array.isArray(s.assets) ? s.assets : [],
        settings: { ...DEFAULT_SETTINGS, ...(s.settings || {}) }
      }
    }
  } catch {
    /* storan tidak tersedia */
  }
  return { assets: [], settings: { ...DEFAULT_SETTINGS } }
}

let state: State = load()
const listeners = new Set<() => void>()

function commit(next: State) {
  state = next
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* penuh atau disekat */
  }
  listeners.forEach((l) => l())
}

window.addEventListener('storage', (e) => {
  if (e.key === KEY) {
    state = load()
    listeners.forEach((l) => l())
  }
})

function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useStore(): State {
  return useSyncExternalStore(subscribe, () => state)
}

export const getState = () => state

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
  commit({ ...state, assets })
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
  commit({ ...state })
  return made
}

export function deleteAssets(ids: string[]) {
  const set = new Set(ids)
  commit({ ...state, assets: state.assets.filter((a) => !set.has(a.id)) })
}

export function deleteAsset(id: string) {
  commit({ ...state, assets: state.assets.filter((a) => a.id !== id) })
}

export function updateSettings(patch: Partial<Settings>) {
  commit({ ...state, settings: { ...state.settings, ...patch } })
}

export function replaceAll(assets: Asset[], settings?: Partial<Settings>) {
  commit({ assets, settings: { ...state.settings, ...(settings || {}) } })
}

export function exportJSON(ids?: string[]): string {
  const { pinHash: _pin, ...settings } = state.settings
  void _pin
  const set = ids ? new Set(ids) : null
  const assets = set ? state.assets.filter((a) => set.has(a.id)) : state.assets
  return JSON.stringify({ app: 'daftar-aset', version: 1, exportedAt: new Date().toISOString(), settings, assets }, null, 2)
}

export function parseImport(text: string): { assets: Asset[]; settings: Partial<Settings> } | null {
  try {
    const d = JSON.parse(text)
    if (!d || !Array.isArray(d.assets)) return null
    const s = (v: unknown, n = 300) => (typeof v === 'string' ? v.slice(0, n) : '')
    const assets: Asset[] = d.assets
      .filter((a: Record<string, unknown>) => a && typeof a.name === 'string')
      .map((a: Record<string, unknown>) => ({
        id: s(a.id, 40) || uid(),
        code: s(a.code, 40),
        name: s(a.name),
        type: s(a.type),
        brand: s(a.brand),
        model: s(a.model),
        serial: s(a.serial),
        location: s(a.location),
        date: /^\d{4}-\d{2}-\d{2}$/.test(s(a.date)) ? s(a.date) : todayISO(),
        people: (Array.isArray(a.people) ? a.people : []).map((p: Record<string, unknown>) => ({
          id: s(p?.id, 40) || uid(),
          name: s(p?.name),
          role: s(p?.role),
          phone: s(p?.phone, 40)
        })),
        note: s(a.note, 600),
        createdAt: Number(a.createdAt) || Date.now(),
        updatedAt: Number(a.updatedAt) || Date.now()
      }))
    const st = d.settings || {}
    return { assets, settings: { org: s(st.org, 120), prefix: s(st.prefix, 10) || 'AST', scanBase: s(st.scanBase, 400) } }
  } catch {
    return null
  }
}

export async function hashPin(pin: string): Promise<string> {
  const data = new TextEncoder().encode('daftar-aset:' + pin)
  if (crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', data)
    return 's' + Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('')
  }
  // Konteks tidak selamat (http biasa): FNV-1a ringkas
  let h = 0x811c9dc5
  data.forEach((b) => {
    h ^= b
    h = Math.imul(h, 0x01000193) >>> 0
  })
  return 'f' + h.toString(16)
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
