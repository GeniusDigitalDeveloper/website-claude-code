import LZString from 'lz-string'
import type { Asset, ScanData, Settings } from './types'
import { PUBLIC_URL } from './env'

/*
  Semua maklumat aset disimpan TERUS dalam pautan QR (selepas tanda #).
  Kelebihan: tiada pelayan / pangkalan data diperlukan, QR boleh diimbas oleh sesiapa,
  dan data tidak dihantar ke pelayan (bahagian # tidak pernah dihantar oleh pelayar).
  Format: [1, kod, nama, jenis, jenama, model, siri, lokasi, tarikh, org, [[nama, peranan, tel]...], catatan]
*/

const VERSION = 1

export function toScanData(a: Asset, s: Settings): ScanData {
  return {
    code: a.code,
    name: a.name,
    type: a.type,
    brand: a.brand,
    model: a.model,
    serial: a.serial,
    location: a.location,
    date: a.date,
    org: s.org,
    people: a.people.filter((p) => p.name.trim()).map((p) => ({ name: p.name.trim(), role: p.role.trim(), phone: p.phone.trim() })),
    note: a.note
  }
}

function utf8ToB64url(str: string): string {
  const bytes = new TextEncoder().encode(str)
  let bin = ''
  bytes.forEach((b) => (bin += String.fromCharCode(b)))
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function b64urlToUtf8(b64: string): string {
  const pad = b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4)
  const bin = atob(pad)
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

export function encodeScan(d: ScanData): string {
  const arr = [
    VERSION,
    d.code,
    d.name,
    d.type,
    d.brand,
    d.model,
    d.serial,
    d.location,
    d.date,
    d.org,
    d.people.map((p) => (p.phone ? [p.name, p.role, p.phone] : p.role ? [p.name, p.role] : [p.name])),
    d.note
  ]
  // Buang medan kosong di hujung supaya QR lebih kecil
  while (arr.length > 4 && (arr[arr.length - 1] === '' || (Array.isArray(arr[arr.length - 1]) && (arr[arr.length - 1] as unknown[]).length === 0))) arr.pop()
  const json = JSON.stringify(arr)
  const lz = 'z' + LZString.compressToEncodedURIComponent(json)
  const raw = 'j' + utf8ToB64url(json)
  return lz.length < raw.length ? lz : raw
}

const str = (v: unknown) => (typeof v === 'string' ? v.slice(0, 400) : '')

export function decodeScan(payload: string): ScanData | null {
  try {
    const kind = payload[0]
    const body = payload.slice(1)
    const json = kind === 'z' ? LZString.decompressFromEncodedURIComponent(body) : kind === 'j' ? b64urlToUtf8(body) : null
    if (!json) return null
    const a = JSON.parse(json)
    if (!Array.isArray(a) || a[0] !== VERSION || !str(a[2])) return null
    const people = Array.isArray(a[10]) ? a[10] : []
    return {
      code: str(a[1]),
      name: str(a[2]),
      type: str(a[3]),
      brand: str(a[4]),
      model: str(a[5]),
      serial: str(a[6]),
      location: str(a[7]),
      date: /^\d{4}-\d{2}-\d{2}$/.test(str(a[8])) ? str(a[8]) : '',
      org: str(a[9]),
      people: people
        .filter((p: unknown) => Array.isArray(p) && str(p[0]))
        .slice(0, 20)
        .map((p: unknown[]) => ({ name: str(p[0]), role: str(p[1]), phone: str(p[2]) })),
      note: str(a[11])
    }
  } catch {
    return null
  }
}

/** Alamat lalai pautan QR: alamat rasmi sistem (cth. https://permatacamar.org/aset), atau alamat laman ini. */
export function defaultScanBase(): string {
  return PUBLIC_URL || location.origin + location.pathname
}

/** Normalkan alamat: buang # dan ?query (laluan dikekalkan, cth. https://permatacamar.org/aset) */
export function normalizeBase(raw: string): string {
  const b = raw.trim().split('#')[0]
  try {
    const u = new URL(b)
    u.hash = ''
    u.search = ''
    return u.href
  } catch {
    return b
  }
}

export function scanBase(s: Settings): string {
  return normalizeBase(s.scanBase.trim() || defaultScanBase())
}

export function usesCustomBase(s: Settings): boolean {
  return !!s.scanBase.trim() && normalizeBase(s.scanBase) !== normalizeBase(defaultScanBase())
}

export function scanUrl(a: Asset, s: Settings): string {
  return `${scanBase(s)}#/a/${encodeScan(toScanData(a, s))}`
}

export function isLocalBase(s: Settings): boolean {
  try {
    const u = new URL(scanBase(s))
    return u.protocol === 'file:' || /^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(u.hostname) || u.hostname.endsWith('.local')
  } catch {
    return true
  }
}
