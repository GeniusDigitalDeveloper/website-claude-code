import type { Asset, Settings, TagSize } from './types'
import { sheetLayout } from './types'
import { renderTag } from './exporters'

/*
  PDF A4 siap cetak — susun atur sama tepat dengan halaman Cetak tag (sheetLayout):
  2 lajur di tengah helaian, jarak lebar untuk gunting, garis potong putus-putus.
  Setiap tag dilukis pada 300 dpi supaya QR tajam bila dicetak.
*/

export interface PdfOptions {
  size: TagSize
  /** Senarai slot mengikut turutan; null = slot kosong (untuk "mula pada kedudukan") */
  slots: (Asset | null)[]
  cut: boolean
  onProgress?: (done: number, total: number) => void
}

export async function buildTagsPdf(settings: Settings, { size, slots, cut, onProgress }: PdfOptions): Promise<Blob> {
  const { jsPDF } = await import('jspdf')
  const L = sheetLayout(size)
  const t = L
  const cols = L.cols
  const per = L.perPage
  const GAP = L.gap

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
    const x = L.x0 + col * (t.w + GAP)
    const y = L.y0 + row * (t.h + GAP)
    if (cut) {
      doc.setDrawColor(156, 201, 182)
      doc.setLineWidth(0.2)
      doc.setLineDashPattern([1.2, 0.9], 0)
      doc.roundedRect(x - 1, y - 1, t.w + 2, t.h + 2, 3.8, 3.8, 'S')
      doc.setLineDashPattern([], 0)
    }
    doc.addImage(cache.get(a.id)!, 'PNG', x, y, t.w, t.h, a.id, 'FAST')
  })

  if (!slots.length) doc.text('Tiada tag', 20, 20)
  return doc.output('blob')
}
