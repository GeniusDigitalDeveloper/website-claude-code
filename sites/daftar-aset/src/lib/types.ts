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

export const TAG_SIZES: Record<TagSize, { label: string; w: number; h: number; hint: string; perPage: number }> = {
  standard: { label: 'Tag nama', w: 86, h: 54, hint: '86 × 54 mm · saiz kad', perPage: 10 },
  large: { label: 'Tag besar', w: 96, h: 68, hint: '96 × 68 mm · lebih besar', perPage: 8 }
}
