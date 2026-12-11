import { useEffect, useMemo, useState } from 'react'
import { motion } from 'motion/react'
import { Download, Share, IdCard, QrCode, FileSpreadsheet, DatabaseBackup, CheckSquare, Square, Search, Loader2, FileDown } from 'lucide-react'
import { buildTagsPdf } from '../lib/pdf'
import { useStore, exportJSON } from '../lib/store'
import { TAG_SIZES, type TagSize } from '../lib/types'
import { assetsCsv, canShareFiles, fileBase, qrPng, saveBlob, shareFiles, stamp, tagPng, zipFiles, type OutFile } from '../lib/exporters'
import { Sheet, spring, useToast } from './ui'

type Format = 'pdf' | 'tag' | 'qr' | 'csv' | 'json'

const FORMATS: { key: Format; label: string; hint: string; Icon: typeof IdCard }[] = [
  { key: 'pdf', label: 'PDF siap cetak (A4)', hint: 'Semua tag dalam satu PDF, saiz tepat dengan garis potong', Icon: FileDown },
  { key: 'tag', label: 'Tag siap cetak', hint: 'PNG 300 dpi, satu fail setiap aset', Icon: IdCard },
  { key: 'qr', label: 'QR sahaja', hint: 'PNG 1200 px, untuk tampal di mana-mana', Icon: QrCode },
  { key: 'csv', label: 'Senarai Excel', hint: 'Satu fail CSV, buka dengan Excel / Sheets', Icon: FileSpreadsheet },
  { key: 'json', label: 'Sandaran data', hint: 'Fail JSON untuk import semula', Icon: DatabaseBackup }
]

interface Props {
  open: boolean
  onClose: () => void
  /** Aset yang dipilih awal. Kosong = semua. */
  ids: string[]
}

/** Helaian "Simpan": pilih aset (semua atau sebahagian) dan format, kemudian muat turun / kongsi. */
export function SaveSheet({ open, onClose, ids }: Props) {
  const { assets, settings } = useStore()
  const toast = useToast()
  const [sel, setSel] = useState<Set<string>>(new Set())
  const [fmt, setFmt] = useState<Format>('pdf')
  const [size, setSize] = useState<TagSize>('standard')
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState<string>('')

  useEffect(() => {
    if (open) {
      setSel(new Set(ids.length ? ids : assets.map((a) => a.id)))
      setQ('')
      setBusy('')
    }
    // hanya bila helaian dibuka
  }, [open])

  const ordered = useMemo(() => [...assets].sort((x, y) => x.code.localeCompare(y.code, 'ms', { numeric: true })), [assets])
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase()
    return t ? ordered.filter((a) => `${a.name} ${a.code} ${a.type}`.toLowerCase().includes(t)) : ordered
  }, [ordered, q])
  const chosen = ordered.filter((a) => sel.has(a.id))
  const allOn = sel.size === assets.length && assets.length > 0
  const shareOk = typeof navigator !== 'undefined' && !!navigator.canShare && canShareFiles([new File([new Blob(['x'], { type: 'image/png' })], 'x.png', { type: 'image/png' })])

  async function build(): Promise<OutFile[]> {
    const d = stamp()
    if (fmt === 'pdf')
      return [
        {
          name: `tag-aset-${size === 'large' ? 'besar-' : ''}${d}.pdf`,
          blob: await buildTagsPdf(settings, { size, slots: chosen, cut: true, onProgress: (x, n) => setBusy(`Menjana tag ${Math.min(x + 1, n)}/${n}`) })
        }
      ]
    if (fmt === 'csv') return [{ name: `senarai-aset-${d}.csv`, blob: assetsCsv(chosen, settings) }]
    if (fmt === 'json') return [{ name: `sandaran-aset-${d}.json`, blob: new Blob([exportJSON(chosen.map((a) => a.id))], { type: 'application/json' }) }]
    const out: OutFile[] = []
    for (let i = 0; i < chosen.length; i++) {
      setBusy(`Menjana ${i + 1}/${chosen.length}`)
      const a = chosen[i]
      out.push(
        fmt === 'tag'
          ? { name: `${fileBase(a)}-${size === 'large' ? 'tag-besar' : 'tag'}.png`, blob: await tagPng(a, settings, size) }
          : { name: `QR-${fileBase(a)}.png`, blob: await qrPng(a, settings) }
      )
      await new Promise((r) => setTimeout(r, 0))
    }
    return out
  }

  async function run(mode: 'save' | 'share') {
    if (!chosen.length) return toast('Pilih sekurang-kurangnya satu aset', 'warn')
    setBusy('Menyediakan…')
    try {
      const files = await build()
      if (mode === 'share') {
        const ok = await shareFiles(files)
        if (!ok) toast('Peranti ini tidak menyokong kongsi fail', 'warn')
      } else if (files.length === 1) {
        saveBlob(files[0].name, files[0].blob)
        toast('Fail disimpan')
      } else {
        setBusy('Memampatkan ZIP…')
        const zip = await zipFiles(files)
        saveBlob(`${fmt === 'tag' ? 'tag' : 'qr'}-aset-${stamp()}.zip`, zip)
        toast(`${files.length} fail disimpan dalam ZIP`)
      }
      onClose()
    } catch {
      toast('Gagal menyimpan, cuba lagi', 'warn')
    } finally {
      setBusy('')
    }
  }

  const multi = chosen.length > 1 && (fmt === 'tag' || fmt === 'qr')

  return (
    <Sheet open={open} onClose={onClose} title="Simpan aset" wide>
      <p className="-mt-1 mb-4 text-[14px] text-muted">Pilih aset yang mahu disimpan, kemudian pilih format.</p>

      <div className="mb-2 flex items-center justify-between gap-3">
        <p className="field-label">
          Aset <span className="text-muted">({sel.size}/{assets.length})</span>
        </p>
        <button className="btn btn-sm btn-outline" onClick={() => setSel(allOn ? new Set() : new Set(assets.map((a) => a.id)))}>
          {allOn ? <Square size={15} /> : <CheckSquare size={15} />} {allOn ? 'Nyahpilih semua' : 'Pilih semua'}
        </button>
      </div>
      {assets.length > 5 && (
        <div className="relative mb-2">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input className="input !min-h-[2.6rem] !pl-10" type="search" placeholder="Tapis aset" aria-label="Tapis aset" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      )}
      <ul className="mb-5 max-h-[34vh] space-y-1 overflow-y-auto rounded-2xl bg-white/50 p-1.5">
        {shown.map((a) => {
          const on = sel.has(a.id)
          return (
            <li key={a.id}>
              <label className={`flex cursor-pointer items-center gap-3 rounded-xl p-2 transition ${on ? 'bg-white shadow-sm' : 'hover:bg-white/60'}`}>
                <input
                  type="checkbox"
                  className="h-5 w-5 flex-none accent-emerald-600"
                  checked={on}
                  onChange={() =>
                    setSel((s) => {
                      const n = new Set(s)
                      if (n.has(a.id)) n.delete(a.id)
                      else n.add(a.id)
                      return n
                    })
                  }
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-semibold text-ink">{a.name}</span>
                  <span className="block truncate text-[12px] text-muted">
                    {a.code} · {a.type}
                  </span>
                </span>
              </label>
            </li>
          )
        })}
      </ul>

      <p className="field-label mb-2">Format</p>
      <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Format simpanan">
        {FORMATS.map(({ key, label, hint, Icon }) => {
          const on = fmt === key
          return (
            <button key={key} role="radio" aria-checked={on} onClick={() => setFmt(key)} className={`relative rounded-[18px] border border-white/80 bg-white/40 p-3 text-left ${key === 'pdf' ? 'col-span-2' : ''}`}>
              {on && <motion.span layoutId="fmt-card" className="absolute inset-0 rounded-[18px] bg-white ring-2 ring-leaf-500" transition={spring} />}
              <span className="relative flex items-start gap-2.5">
                <Icon size={20} className={on ? 'mt-0.5 flex-none text-leaf-700' : 'mt-0.5 flex-none text-muted'} />
                <span className="min-w-0">
                  <span className="block text-[14px] font-semibold text-ink">{label}</span>
                  <span className="block text-[12px] leading-snug text-muted">{hint}</span>
                </span>
              </span>
            </button>
          )
        })}
      </div>

      {(fmt === 'tag' || fmt === 'pdf') && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[13px] text-muted">Saiz tag</span>
          <div className="seg" role="group" aria-label="Saiz tag">
            {(Object.keys(TAG_SIZES) as TagSize[]).map((s) => (
              <button key={s} aria-pressed={size === s} onClick={() => setSize(s)}>
                {size === s && <motion.span layoutId="save-seg" className="seg-thumb" transition={spring} />}
                <span className="relative">
                  {TAG_SIZES[s].label} · {TAG_SIZES[s].w}×{TAG_SIZES[s].h}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className={`mt-5 grid gap-2 ${shareOk && fmt !== 'csv' && fmt !== 'json' ? 'grid-cols-2' : ''}`}>
        <button className="btn btn-leaf !min-h-[3.1rem]" disabled={!!busy || !chosen.length} onClick={() => run('save')}>
          {busy ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />}
          {busy || `Simpan ${chosen.length} aset${multi ? ' (ZIP)' : ''}`}
        </button>
        {shareOk && fmt !== 'csv' && fmt !== 'json' && (
          <button className="btn btn-light !min-h-[3.1rem]" disabled={!!busy || !chosen.length} onClick={() => run('share')}>
            <Share size={18} /> Kongsi / Galeri
          </button>
        )}
      </div>
      <p className="mt-3 text-center text-[12px] text-muted">Bila mencetak PDF, pilih skala 100% (Actual size), bukan "Fit to page", supaya saiz tag tepat.</p>
    </Sheet>
  )
}
