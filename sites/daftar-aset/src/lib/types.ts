export interface Person {
  id: string
  name: string
  role: string
  phone: string
}

export interface Asset {
  id: string
  code: string
  name: string
  type: string
  brand: string
  model: string
  serial: string
  location: string
  /** Tarikh daftar, format YYYY-MM-DD (tarikh tempatan) */
  date: string
  people: Person[]
  note: string
  createdAt: number
  updatedAt: number
}

export interface Settings {
  org: string
  prefix: string
  /** Pautan laman yang dibuka bila QR diimbas. Kosong = alamat laman ini. */
  scanBase: string
  pinHash: string
}

export type TagSize = 'standard' | 'large'

/** Data yang disimpan dalam kod QR (versi ringkas Asset). */
export interface ScanData {
  code: string
  name: string
  type: string
  brand: string
  model: string
  serial: string
  location: string
  date: string
  org: string
  people: { name: string; role: string; phone: string }[]
  note: string
}

export const ASSET_TYPES = [
  'Peralatan ICT',
  'Elektronik',
  'Perabot',
  'Audio Visual',
  'Peralatan Pejabat',
  'Kenderaan',
  'Peralatan Dapur',
  'Peralatan Sukan',
  'Lain-lain'
]

export const ROLES = ['Penanggungjawab utama', 'Pengguna', 'Penyelia', 'Juruteknik', 'Pegawai aset']

/*
  Susun atur A4: 2 lajur, jarak lebar antara tag supaya senang digunting.
  Tag nama 2 × 4 = 8 sehelai (jarak 8 mm), Tag besar 2 × 3 = 6 sehelai (jarak 6 mm).
*/
export const TAG_SIZES: Record<TagSize, { label: string; w: number; h: number; hint: string; cols: number; rows: number; gap: number; perPage: number }> = {
  standard: { label: 'Tag nama', w: 86, h: 54, hint: '86 × 54 mm · saiz kad', cols: 2, rows: 4, gap: 8, perPage: 8 },
  large: { label: 'Tag besar', w: 96, h: 68, hint: '96 × 68 mm · lebih besar', cols: 2, rows: 3, gap: 6, perPage: 6 }
}

/** Kedudukan grid tag pada A4 (mm) — dikongsi oleh cetakan pelayar dan PDF supaya sama tepat. */
export function sheetLayout(size: TagSize) {
  const t = TAG_SIZES[size]
  const gridW = t.cols * t.w + (t.cols - 1) * t.gap
  const gridH = t.rows * t.h + (t.rows - 1) * t.gap
  return { ...t, gridW, gridH, x0: (210 - gridW) / 2, y0: (297 - gridH) / 2 }
}
