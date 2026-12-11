import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'motion/react'
import { Printer, CheckSquare, Square, Minus, Plus as PlusIcon, Search, Scissors, FileText, Plus, FileDown, Loader2 } from 'lucide-react'
import { buildTagsPdf } from '../lib/pdf'
import { saveBlob, stamp } from '../lib/exporters'
import { useStore } from '../lib/store'
import { go } from '../lib/router'
import { TAG_SIZES, sheetLayout, type Asset, type Settings, type TagSize } from '../lib/types'
import { PageTitle, Reveal, spring, useToast } from '../components/ui'
import { AssetTag } from '../components/AssetTag'

export function PrintPage({ preselect }: { preselect: string[] }) {
  const { assets, settings } = useStore()
  const toast = useToast()
  const [size, setSize] = useState<TagSize>('standard')
  const [copies, setCopies] = useState(1)
  const [cut, setCut] = useState(true)
  const [start, setStart] = useState(1)
  const [q, setQ] = useState('')
  const [pdfBusy, setPdfBusy] = useState('')
  const [sel, setSel] = useState<Set<string>>(() => new Set(preselect.length ? preselect.filter((id) => assets.some((a) => a.id === id)) : assets.map((a) => a.id)))

  const per = TAG_SIZES[size].perPage
  const ordered = useMemo(() => [...assets].sort((x, y) => x.code.localeCompare(y.code, 'ms', { numeric: true })), [assets])
  const shownList = useMemo(() => {
    const t = q.trim().toLowerCase()
    return t ? ordered.filter((a) => (a.name + ' ' + a.code + ' ' + a.type).toLowerCase().includes(t)) : ordered
  }, [ordered, q])

  const pages = useMemo(() => {
    const labels: (Asset | null)[] = Array(Math.max(0, Math.min(start, per) - 1)).fill(null)
    for (const a of ordered) if (sel.has(a.id)) for (let i = 0; i < copies; i++) labels.push(a)
    const out: (Asset | null)[][] = []
    for (let i = 0; i < labels.length; i += per) out.push(labels.slice(i, i + per))
    return out
  }, [ordered, sel, copies, per, start])

  const total = pages.reduce((n, p) => n + p.filter(Boolean).length, 0)
  const allOn = assets.length > 0 && sel.size === assets.length

  const toggle = (id: string) =>
    setSel((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })

  function doPrint() {
    if (!total) {
      toast('Pilih sekurang-kurangnya satu aset', 'warn')
      return
    }
    try {
      window.print()
    } catch {
      toast('Pelayar ini tidak membenarkan cetakan', 'warn')
    }
  }

  async function savePdf() {
    if (!total) {
      toast('Pilih sekurang-kurangnya satu aset', 'warn')
      return
    }
    setPdfBusy('Menyediakan PDF…')
    try {
      const blob = await buildTagsPdf(settings, {
        size,
        slots: pages.flat(),
        cut,
        onProgress: (d, n) => setPdfBusy(`Menjana tag ${Math.min(d + 1, n)}/${n}`)
      })
      saveBlob(`tag-aset-${size === 'large' ? 'besar-' : ''}${stamp()}.pdf`, blob)
      toast('PDF disimpan, sedia untuk dicetak')
    } catch {
      toast('Gagal menjana PDF', 'warn')
    } finally {
      setPdfBusy('')
    }
  }

  if (!assets.length) {
    return (
      <div>
        <PageTitle title="Cetak" accent="tag" />
        <div className="glass-panel rounded-[28px] p-10 text-center">
          <p className="text-lg font-semibold text-ink">Belum ada aset untuk dicetak</p>
          <button className="btn btn-leaf mt-4" onClick={() => go('/daftar')}>
            <Plus size={18} /> Daftar aset
          </button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <PageTitle eyebrow="Kertas A4 · garis potong disediakan" title="Cetak" accent="tag">
        <button className="btn btn-light" onClick={savePdf} disabled={!total || !!pdfBusy}>
          {pdfBusy ? <Loader2 size={18} className="animate-spin" /> : <FileDown size={18} />} {pdfBusy || 'Simpan PDF'}
        </button>
        <button className="btn btn-leaf" onClick={doPrint} disabled={!total}>
          <Printer size={18} /> Cetak {total} tag
        </button>
      </PageTitle>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="space-y-5">
          <Reveal className="glass-panel rounded-[28px] p-5 sm:p-6">
            <h2 className="mb-3 font-semibold text-ink">Saiz tag</h2>
            <div className="grid grid-cols-2 gap-3">
              {(Object.keys(TAG_SIZES) as TagSize[]).map((s) => {
                const on = size === s
                const t = TAG_SIZES[s]
                return (
                  <button
                    key={s}
                    aria-pressed={on}
                    onClick={() => {
                      setSize(s)
                      setStart(1)
                    }}
                    className={`relative rounded-[22px] border p-4 text-left transition ${on ? 'border-transparent' : 'border-white/80 bg-white/40 hover:bg-white/60'}`}
                  >
                    {on && <motion.span layoutId="size-card" className="absolute inset-0 rounded-[22px] bg-white shadow-[0_14px_30px_-16px_#047857] ring-2 ring-leaf-500" transition={spring} />}
                    <span className="relative block">
                      <span className="mb-3 grid h-14 place-items-center">
                        <span
                          className={`block rounded-md border-2 ${on ? 'border-leaf-600 bg-leaf-100' : 'border-leaf-700/30 bg-white/60'}`}
                          style={{ width: t.w * 0.55, height: t.h * 0.55 }}
                        />
                      </span>
                      <span className="block font-semibold text-ink">{t.label}</span>
                      <span className="block text-[13px] text-muted">
                        {t.w} × {t.h} mm · {t.perPage} sehelai
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <p className="field-label mb-2">Salinan setiap aset</p>
                <div className="flex items-center gap-2">
                  <button className="btn btn-icon btn-light" aria-label="Kurangkan salinan" onClick={() => setCopies((c) => Math.max(1, c - 1))}>
                    <Minus size={18} />
                  </button>
                  <span className="w-10 text-center text-xl font-bold tabular-nums" aria-live="polite">
                    {copies}
                  </span>
                  <button className="btn btn-icon btn-light" aria-label="Tambah salinan" onClick={() => setCopies((c) => Math.min(20, c + 1))}>
                    <PlusIcon size={18} />
                  </button>
                </div>
              </div>
              <div>
                <label htmlFor="start" className="field-label mb-2 block">
                  Mula pada kedudukan
                </label>
                <select id="start" className="input" value={start} onChange={(e) => setStart(Number(e.target.value))}>
                  {Array.from({ length: per }, (_, i) => (
                    <option key={i} value={i + 1}>
                      {i === 0 ? '1 (helaian baru)' : `${i + 1} (guna baki helaian)`}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <label className="mt-4 flex cursor-pointer items-center gap-3 rounded-2xl bg-white/50 p-3">
              <input type="checkbox" className="h-5 w-5 accent-emerald-600" checked={cut} onChange={(e) => setCut(e.target.checked)} />
              <Scissors size={18} className="text-leaf-700" />
              <span className="text-[15px] font-medium text-ink">Tunjuk garis potong</span>
            </label>
          </Reveal>

          <Reveal delay={0.05} className="glass-panel rounded-[28px] p-5 sm:p-6">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="font-semibold text-ink">
                Pilih aset <span className="text-muted">({sel.size}/{assets.length})</span>
              </h2>
              <button className="btn btn-sm btn-outline" onClick={() => setSel(allOn ? new Set() : new Set(assets.map((a) => a.id)))}>
                {allOn ? <Square size={16} /> : <CheckSquare size={16} />} {allOn ? 'Nyahpilih semua' : 'Pilih semua'}
              </button>
            </div>
            {assets.length > 6 && (
              <div className="relative mb-3">
                <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
                <input className="input !pl-10" type="search" placeholder="Tapis aset" aria-label="Tapis aset" value={q} onChange={(e) => setQ(e.target.value)} />
              </div>
            )}
            <ul className="max-h-[420px] space-y-1.5 overflow-y-auto pr-1">
              {shownList.map((a) => {
                const on = sel.has(a.id)
                return (
                  <li key={a.id}>
                    <label className={`flex cursor-pointer items-center gap-3 rounded-2xl p-2.5 transition ${on ? 'bg-white/80 shadow-sm' : 'hover:bg-white/40'}`}>
                      <input type="checkbox" className="h-5 w-5 flex-none accent-emerald-600" checked={on} onChange={() => toggle(a.id)} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium text-ink">{a.name}</span>
                        <span className="block truncate text-[12px] text-muted">
                          {a.code} · {a.type}
                        </span>
                      </span>
                    </label>
                  </li>
                )
              })}
            </ul>
          </Reveal>
        </div>

        <Reveal delay={0.08} className="glass-panel rounded-[28px] p-5 sm:p-6 lg:sticky lg:top-6 lg:self-start">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 font-semibold text-ink">
              <FileText size={18} className="text-leaf-700" /> Pratonton A4
            </h2>
            <span className="text-[13px] text-muted">
              {total} tag · {pages.length} helaian
            </span>
          </div>
          {pages.length ? (
            <div className="space-y-4">
              {pages.slice(0, 2).map((p, i) => (
                <ScaledSheet key={i} page={p} size={size} cut={cut} settings={settings} />
              ))}
              {pages.length > 2 && <p className="text-center text-[13px] text-muted">+{pages.length - 2} helaian lagi</p>}
            </div>
          ) : (
            <p className="py-16 text-center text-muted">Pilih aset untuk melihat pratonton.</p>
          )}
          <div className="mt-5 grid gap-2 sm:grid-cols-2">
            <button className="btn btn-leaf !min-h-[3.2rem] text-base" onClick={savePdf} disabled={!total || !!pdfBusy}>
              {pdfBusy ? <Loader2 size={19} className="animate-spin" /> : <FileDown size={19} />} {pdfBusy || 'Simpan PDF siap cetak'}
            </button>
            <button className="btn btn-light !min-h-[3.2rem] text-base" onClick={doPrint} disabled={!total}>
              <Printer size={19} /> Cetak terus
            </button>
          </div>
          <p className="mt-3 text-center text-[12px] leading-relaxed text-muted">
            PDF A4 dengan saiz tag tepat ({TAG_SIZES[size].w} × {TAG_SIZES[size].h} mm). Bila mencetak, pilih skala 100% (Actual size), bukan "Fit to page".
          </p>
        </Reveal>
      </div>

      {createPortal(
        <div className={`print-root ${cut ? '' : 'no-cut'}`} aria-hidden="true">
          {pages.map((p, i) => (
            <Sheet key={i} page={p} size={size} settings={settings} />
          ))}
        </div>,
        document.body
      )}
    </div>
  )
}

function Sheet({ page, size: s, settings }: { page: (Asset | null)[]; size: TagSize; settings: Settings }) {
  const L = sheetLayout(s)
  const t = L
  return (
    <div
      className="sheet-a4"
      style={{
        gridTemplateColumns: `repeat(${L.cols}, ${L.w}mm)`,
        gridAutoRows: `${L.h}mm`,
        gap: `${L.gap}mm`,
        padding: `${L.y0}mm 0 0 ${L.x0}mm`
      }}
    >
      {page.map((a, j) =>
        a ? (
          <div key={j} className="cut">
            <AssetTag asset={a} settings={settings} size={s} />
          </div>
        ) : (
          <div key={j} style={{ width: `${t.w}mm`, height: `${t.h}mm` }} />
        )
      )}
    </div>
  )
}

function ScaledSheet({ page, size: s, cut: c, settings }: { page: (Asset | null)[]; size: TagSize; cut: boolean; settings: Settings }) {
  const ref = useRef<HTMLDivElement>(null)
  const [k, setK] = useState(0.5)
  const W = (210 * 96) / 25.4
  const H = (297 * 96) / 25.4
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(() => setK(el.clientWidth / W))
    ro.observe(el)
    return () => ro.disconnect()
  }, [W])
  return (
    <div ref={ref} className="w-full overflow-hidden rounded-xl shadow-[0_18px_40px_-20px_#064e3b80] ring-1 ring-leaf-700/10" style={{ height: H * k }}>
      <div style={{ transform: `scale(${k})`, transformOrigin: 'top left', width: W }} className={c ? '' : 'no-cut-screen'}>
        <Sheet page={page} size={s} settings={settings} />
      </div>
    </div>
  )
}
