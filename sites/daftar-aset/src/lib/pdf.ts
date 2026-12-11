import type { Asset, Settings, TagSize } from './types'
import { TAG_SIZES } from './types'
import { renderTag } from './exporters'

/*
  PDF A4 siap cetak — susun atur sama dengan halaman Cetak tag:
  jidar atas 10 mm, tag di tengah, jarak 2 mm, garis potong putus-putus.
  Setiap tag dilukis pada 300 dpi supaya QR tajam bila dicetak.
*/

const PAGE_W = 210
const PAGE_H = 297
const TOP = 10
const GAP = 2

export interface PdfOptions {
  size: TagSize
  /** Senarai slot mengikut turutan; null = slot kosong (untuk "mula pada kedudukan") */
  slots: (Asset | null)[]
  cut: boolean
  onProgress?: (done: number, total: number) => void
}

export async function buildTagsPdf(settings: Settings, { size, slots, cut, onProgress }: PdfOptions): Promise<Blob> {
  const { jsPDF } = await import('jspdf')
  const t = TAG_SIZES[size]
  const cols = Math.max(1, Math.floor((PAGE_W - 16 + GAP) / (t.w + GAP)))
  const rows = Math.max(1, Math.floor((PAGE_H - TOP * 2 + GAP) / (t.h + GAP)))
  const per = Math.min(t.perPage, cols * rows)
  const rowW = cols * t.w + (cols - 1) * GAP
  const x0 = (PAGE_W - rowW) / 2

  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true })
  doc.setProperties({ title: 'Tag aset', creator: 'Daftar Aset QR' })

  const cache = new Map<string, string>()
  const unique = [...new Map(slots.filter(Boolean).map((a) => [a!.id, a!])).values()]
  for (let i = 0; i < unique.length; i++) {
    onProgress?.(i, unique.length)
    const cv = await renderTag(unique[i], settings, size)
    cache.set(unique[i].id, cv.toDataURL('image/png'))
    await new Promise((r) => setTimeout(r, 0))
  }
  onProgress?.(unique.length, unique.length)

  slots.forEach((a, i) => {
    const slot = i % per
    if (i > 0 && slot === 0) doc.addPage()
    if (!a) return
    const col = slot % cols
    const row = Math.floor(slot / cols)
    const x = x0 + col * (t.w + GAP)
    const y = TOP + row * (t.h + GAP)
    if (cut) {
      doc.setDrawColor(156, 201, 182)
      doc.setLineWidth(0.2)
      doc.setLineDashPattern([1.2, 0.9], 0)
      doc.roundedRect(x - 0.6, y - 0.6, t.w + 1.2, t.h + 1.2, 3.4, 3.4, 'S')
      doc.setLineDashPattern([], 0)
    }
    doc.addImage(cache.get(a.id)!, 'PNG', x, y, t.w, t.h, a.id, 'FAST')
  })

  if (!slots.length) doc.text('Tiada tag', 20, 20)
  return doc.output('blob')
}
