import QRCode from 'qrcode'
import { zipSync } from 'fflate'
import type { Asset, Settings, TagSize } from './types'
import { TAG_SIZES } from './types'
import { scanUrl } from './codec'
import { fmtDate, fmtDateShort, todayISO } from './format'

/* Simpan / eksport aset: tag PNG 300 dpi, QR PNG, senarai Excel (CSV), sandaran JSON, ZIP. */

const DPI = 300
const MM = DPI / 25.4
const PT = DPI / 72

const SPEC = {
  standard: { head: 6.6, qr: 34, org: 6.6, flag: 5.4, code: 6.4, name: 9.2, meta: 6.4, k: 5.2, v: 6.8, ppl: 6.6, foot: 5, footPad: 1.6, max: 3 },
  large: { head: 8, qr: 42, org: 7.6, flag: 6.2, code: 7.6, name: 11, meta: 7.4, k: 6, v: 7.8, ppl: 7.6, foot: 5.8, footPad: 2.2, max: 4 }
}

const FONT = "Inter, 'Segoe UI', Roboto, Arial, sans-serif"

async function fontsReady() {
  try {
    await Promise.all(['500', '600', '700', '800'].map((w) => document.fonts.load(`${w} 24px Inter`)))
  } catch {
    /* guna fon sistem */
  }
}

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function fit(ctx: CanvasRenderingContext2D, text: string, max: number): string {
  if (ctx.measureText(text).width <= max) return text
  let t = text
  while (t.length > 1 && ctx.measureText(t + '…').width > max) t = t.slice(0, -1)
  return t.trimEnd() + '…'
}

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number, lines: number): string[] {
  const words = text.split(/\s+/).filter(Boolean)
  const out: string[] = []
  let cur = ''
  for (let i = 0; i < words.length; i++) {
    const test = cur ? cur + ' ' + words[i] : words[i]
    if (ctx.measureText(test).width <= max || !cur) {
      cur = test
    } else {
      out.push(cur)
      cur = words[i]
      if (out.length === lines - 1) {
        cur = words.slice(i).join(' ')
        break
      }
    }
  }
  if (cur) out.push(cur)
  return out.slice(0, lines).map((l, i, a) => (i === a.length - 1 ? fit(ctx, l, max) : l))
}

function drawQR(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color: string) {
  const qr = QRCode.create(text, { errorCorrectionLevel: 'M' })
  const n = qr.modules.size
  const m = Math.floor(size / n)
  const off = Math.floor((size - m * n) / 2)
  ctx.fillStyle = color
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++) if (qr.modules.get(r, c)) ctx.fillRect(Math.round(x) + off + c * m, Math.round(y) + off + r * m, m, m)
}

/** Lukis tag aset pada kanvas 300 dpi — susun atur sama seperti tag cetak. */
export async function renderTag(asset: Asset, settings: Settings, size: TagSize): Promise<HTMLCanvasElement> {
  await fontsReady()
  const t = TAG_SIZES[size]
  const s = SPEC[size]
  const W = Math.round(t.w * MM)
  const H = Math.round(t.h * MM)
  const cv = document.createElement('canvas')
  cv.width = W
  cv.height = H
  const ctx = cv.getContext('2d')!
  ctx.textBaseline = 'alphabetic'

  // Kad
  rr(ctx, 0, 0, W, H, 3 * MM)
  ctx.save()
  ctx.clip()
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, W, H)

  // Kepala hijau
  const hh = s.head * MM
  const g = ctx.createLinearGradient(0, 0, W, hh)
  g.addColorStop(0, '#059669')
  g.addColorStop(0.55, '#047857')
  g.addColorStop(1, '#065f46')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, hh)

  const pad = 3 * MM
  const logo = 3.4 * MM
  const ly = (hh - logo) / 2
  // Logo kotak aset (sama dengan ikon aplikasi)
  const u = logo / 24
  const at = (x: number, y: number): [number, number] => [pad + x * u, ly + y * u]
  const line = (...p: [number, number][]) => {
    ctx.beginPath()
    p.forEach(([x, y], i) => (i ? ctx.lineTo(at(x, y)[0], at(x, y)[1]) : ctx.moveTo(at(x, y)[0], at(x, y)[1])))
  }
  line([12, 2.2], [21.2, 7], [21.2, 17], [12, 21.8], [2.8, 17], [2.8, 7])
  ctx.closePath()
  ctx.fillStyle = '#ffffff'
  ctx.fill()
  ctx.strokeStyle = '#047857'
  ctx.lineWidth = 1.4 * u
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  line([2.8, 7], [12, 11.8], [21.2, 7])
  ctx.stroke()
  line([12, 11.8], [12, 21.8])
  ctx.stroke()
  line([7.4, 4.6], [16.6, 9.4])
  ctx.stroke()
  ctx.lineCap = 'butt'

  // Lencana "Aset berdaftar"
  ctx.font = `600 ${s.flag * PT}px ${FONT}`
  const flag = 'Aset berdaftar'
  const fw = ctx.measureText(flag).width + 3.2 * MM
  const fh = s.flag * PT * 1.55
  const fx = W - pad - fw
  rr(ctx, fx, (hh - fh) / 2, fw, fh, fh / 2)
  ctx.fillStyle = 'rgba(255,255,255,0.18)'
  ctx.fill()
  ctx.fillStyle = '#ffffff'
  ctx.textAlign = 'center'
  ctx.fillText(flag, fx + fw / 2, hh / 2 + s.flag * PT * 0.36)

  ctx.textAlign = 'left'
  ctx.font = `700 ${s.org * PT}px ${FONT}`
  ctx.fillText(fit(ctx, settings.org.trim() || 'Daftar Aset', fx - pad - logo - 3.2 * MM), pad + logo + 1.6 * MM, hh / 2 + s.org * PT * 0.36)

  // QR + kod
  const top = hh + 2.6 * MM
  const qr = s.qr * MM
  drawQR(ctx, scanUrl(asset, settings), pad, top, qr, '#052e22')
  ctx.font = `700 ${s.code * PT}px ${FONT}`
  ctx.fillStyle = '#065f46'
  ctx.textAlign = 'center'
  ctx.fillText(asset.code, pad + qr / 2, top + qr + 1 * MM + s.code * PT * 0.95)

  // Maklumat
  ctx.textAlign = 'left'
  const ix = pad + qr + 3 * MM
  const iw = W - ix - pad
  const gap = 0.9 * MM
  let y = top

  ctx.font = `800 ${s.name * PT}px ${FONT}`
  ctx.fillStyle = '#022c1f'
  const nameLh = s.name * PT * 1.12
  for (const line of wrap(ctx, asset.name, iw, 2)) {
    y += nameLh
    ctx.fillText(line, ix, y - nameLh * 0.2)
  }

  const meta = [asset.type, asset.brand].filter(Boolean).join(' · ')
  if (meta) {
    y += gap
    ctx.font = `600 ${s.meta * PT}px ${FONT}`
    ctx.fillStyle = '#047857'
    y += s.meta * PT * 1.2
    ctx.fillText(fit(ctx, meta, iw), ix, y - s.meta * PT * 0.22)
  }

  const row = (k: string, v: string) => {
    y += gap
    ctx.font = `600 ${s.k * PT}px ${FONT}`
    ctx.fillStyle = '#4b6b60'
    y += s.k * PT * 1.15
    ctx.fillText(k, ix, y - s.k * PT * 0.2)
    ctx.font = `700 ${s.v * PT}px ${FONT}`
    ctx.fillStyle = '#062a1e'
    y += s.v * PT * 1.15
    ctx.fillText(fit(ctx, v, iw), ix, y - s.v * PT * 0.2)
  }
  row('Tarikh daftar', fmtDateShort(asset.date))
  if (size === 'large' && asset.location) row('Lokasi', asset.location)

  y += gap + 0.4 * MM
  ctx.font = `600 ${s.k * PT}px ${FONT}`
  ctx.fillStyle = '#4b6b60'
  y += s.k * PT * 1.15
  ctx.fillText('Penanggungjawab', ix, y - s.k * PT * 0.2)

  const people = asset.people.filter((p) => p.name.trim())
  const shown = people.slice(0, s.max)
  const pl = s.ppl * PT * 1.2
  y += gap * 0.4
  for (const p of shown) {
    y += pl + 0.35 * MM
    ctx.fillStyle = '#10b981'
    ctx.beginPath()
    ctx.arc(ix + 0.6 * MM, y - pl * 0.42, 0.6 * MM, 0, Math.PI * 2)
    ctx.fill()
    ctx.font = `600 ${s.ppl * PT}px ${FONT}`
    ctx.fillStyle = '#062a1e'
    ctx.fillText(fit(ctx, p.name, iw - 2.3 * MM), ix + 2.3 * MM, y - pl * 0.22)
  }
  const more = people.length - shown.length
  if (more > 0 || !people.length) {
    y += pl + 0.35 * MM
    ctx.font = `500 ${s.ppl * PT}px ${FONT}`
    ctx.fillStyle = '#4b6b60'
    ctx.fillText(more > 0 ? `+${more} lagi · imbas QR` : 'Belum diisi', ix, y - pl * 0.22)
  }

  // Kaki
  ctx.font = `400 ${s.foot * PT}px ${FONT}`
  ctx.fillStyle = '#4b6b60'
  ctx.fillText('Imbas kod QR untuk maklumat penuh aset ini', pad, H - s.footPad * MM - s.foot * PT * 0.15)
  ctx.restore()

  // Bingkai
  rr(ctx, 1, 1, W - 2, H - 2, 3 * MM)
  ctx.strokeStyle = '#cdeee0'
  ctx.lineWidth = 0.25 * MM
  ctx.stroke()
  return cv
}

const toBlob = (cv: HTMLCanvasElement) => new Promise<Blob>((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error('png'))), 'image/png'))

export async function tagPng(asset: Asset, settings: Settings, size: TagSize): Promise<Blob> {
  return toBlob(await renderTag(asset, settings, size))
}

export async function qrPng(asset: Asset, settings: Settings): Promise<Blob> {
  const cv = document.createElement('canvas')
  await QRCode.toCanvas(cv, scanUrl(asset, settings), { errorCorrectionLevel: 'M', margin: 3, width: 1200, color: { dark: '#052e22', light: '#ffffff' } })
  return toBlob(cv)
}

const esc = (v: string) => (/[",\n\r;]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)

export function assetsCsv(assets: Asset[], settings: Settings): Blob {
  const head = ['ID aset', 'Nama aset', 'Jenis', 'Jenama', 'Model', 'No. siri', 'Lokasi', 'Tarikh daftar', 'Penanggungjawab', 'Peranan', 'Telefon', 'Catatan', 'Pautan imbasan']
  const rows = assets.map((a) => [
    a.code,
    a.name,
    a.type,
    a.brand,
    a.model,
    a.serial,
    a.location,
    fmtDate(a.date),
    a.people.map((p) => p.name).join('; '),
    a.people.map((p) => p.role || '-').join('; '),
    a.people.map((p) => p.phone || '-').join('; '),
    a.note,
    scanUrl(a, settings)
  ])
  const text = [head, ...rows].map((r) => r.map((c) => esc(String(c ?? ''))).join(',')).join('\r\n')
  return new Blob(['﻿' + text], { type: 'text/csv;charset=utf-8' })
}

export const safeName = (s: string) =>
  s
    .normalize('NFKD')
    .replace(/[^\w\s.-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 50) || 'aset'

export function fileBase(a: Asset) {
  return `${a.code}-${safeName(a.name)}`
}

export interface OutFile {
  name: string
  blob: Blob
}

export async function zipFiles(files: OutFile[]): Promise<Blob> {
  const entries: Record<string, Uint8Array> = {}
  for (const f of files) {
    let name = f.name
    let i = 2
    while (entries[name]) name = f.name.replace(/(\.\w+)$/, `-${i++}$1`)
    entries[name] = new Uint8Array(await f.blob.arrayBuffer())
  }
  return new Blob([zipSync(entries, { level: 0 })], { type: 'application/zip' })
}

export function saveBlob(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 8000)
}

/** Kongsi fail melalui helaian kongsi peranti (iPhone/Android: "Simpan ke Foto/Galeri"). */
export function canShareFiles(sample: File[]): boolean {
  try {
    return !!navigator.canShare && navigator.canShare({ files: sample })
  } catch {
    return false
  }
}

export async function shareFiles(files: OutFile[]): Promise<boolean> {
  const list = files.map((f) => new File([f.blob], f.name, { type: f.blob.type }))
  if (!canShareFiles(list)) return false
  try {
    await navigator.share({ files: list, title: 'Daftar Aset' })
    return true
  } catch {
    return false
  }
}

export const stamp = () => todayISO()
