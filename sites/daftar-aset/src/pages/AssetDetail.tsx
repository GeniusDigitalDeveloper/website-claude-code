import { useState } from 'react'
import { motion } from 'motion/react'
import { ArrowLeft, Printer, Download, Link2, ExternalLink, Pencil, Trash2, Phone, AlertTriangle, Copy } from 'lucide-react'
import { useStore, deleteAsset } from '../lib/store'
import { go } from '../lib/router'
import { daysAgo, fmtDate } from '../lib/format'
import { isLocalBase, scanUrl } from '../lib/codec'
import { TAG_SIZES, type TagSize } from '../lib/types'
import { Avatar, Reveal, copyText, spring, useConfirm, useToast } from '../components/ui'
import { QR } from '../components/QR'
import { SaveSheet } from '../components/SaveSheet'
import { DuplicateSheet } from '../components/DuplicateSheet'
import { ScaledTag } from '../components/AssetTag'

export function AssetDetail({ id }: { id: string }) {
  const { assets, settings } = useStore()
  const a = assets.find((x) => x.id === id)
  const [size, setSize] = useState<TagSize>('standard')
  const [saveOpen, setSaveOpen] = useState(false)
  const [dupOpen, setDupOpen] = useState(false)
  const toast = useToast()
  const confirm = useConfirm()

  if (!a) {
    return (
      <div className="glass-panel mx-auto max-w-lg rounded-[28px] p-8 text-center">
        <p className="text-lg font-semibold">Aset tidak dijumpai</p>
        <button className="btn btn-leaf mt-4" onClick={() => go('/aset')}>
          Ke senarai aset
        </button>
      </div>
    )
  }

  const url = scanUrl(a, settings)
  const rows = [
    ['Jenis', a.type],
    ['Jenama', a.brand],
    ['Model', a.model],
    ['No. siri', a.serial],
    ['Lokasi', a.location],
    ['Tarikh daftar', `${fmtDate(a.date)} · ${daysAgo(a.date)}`]
  ].filter(([, v]) => v)

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <button className="btn btn-light" onClick={() => go('/aset')}>
          <ArrowLeft size={18} /> Senarai aset
        </button>
        <div className="flex gap-2">
          <button className="btn btn-light" onClick={() => setDupOpen(true)}>
            <Copy size={17} /> Duplikat
          </button>
          <button className="btn btn-light" onClick={() => go(`/edit/${a.id}`)}>
            <Pencil size={17} /> Edit
          </button>
          <button
            className="btn btn-icon btn-light"
            aria-label="Padam aset"
            onClick={async () => {
              if (await confirm({ title: `Padam "${a.name}"?`, text: 'Tag yang sudah dicetak masih boleh diimbas.', okText: 'Padam', danger: true })) {
                deleteAsset(a.id)
                toast('Aset dipadam')
                go('/aset')
              }
            }}
          >
            <Trash2 size={17} />
          </button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="space-y-5">
          <Reveal className="glass-panel rounded-[28px] p-5 sm:p-7">
            <span className="inline-block rounded-full bg-leaf-100 px-3 py-1 text-xs font-semibold tabular-nums text-leaf-800">{a.code}</span>
            <h1 className="display mt-3 text-[clamp(2rem,4vw,2.9rem)] text-ink">{a.name}</h1>
            <dl className="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2">
              {rows.map(([k, v]) => (
                <div key={k}>
                  <dt className="text-[13px] font-medium text-muted">{k}</dt>
                  <dd className="mt-0.5 font-semibold text-ink">{v}</dd>
                </div>
              ))}
            </dl>
            {a.note && <p className="mt-5 rounded-2xl bg-white/60 p-4 text-[15px] text-ink">{a.note}</p>}
          </Reveal>

          <Reveal delay={0.05} className="glass-panel rounded-[28px] p-5 sm:p-7">
            <h2 className="mb-4 text-lg font-semibold text-ink">Penanggungjawab ({a.people.length})</h2>
            <ul className="space-y-3">
              {a.people.map((p, i) => (
                <li key={p.id} className="glass-soft flex items-center gap-3 rounded-[20px] p-3">
                  <Avatar name={p.name} size={44} index={i} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-ink">{p.name}</p>
                    <p className="truncate text-[13px] text-muted">{p.role || 'Penanggungjawab'}</p>
                  </div>
                  {p.phone && (
                    <a href={`tel:${p.phone.replace(/[^\d+]/g, '')}`} className="flex flex-none items-center gap-1.5 rounded-full bg-white/80 px-3 py-2 text-[13px] font-semibold text-leaf-800">
                      <Phone size={14} /> {p.phone}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>

        <Reveal delay={0.08} className="glass-panel rounded-[28px] p-5 sm:p-7 lg:sticky lg:top-6 lg:self-start">
          <div className="grid items-center gap-6 sm:grid-cols-[auto_minmax(0,1fr)]">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, rotate: -3 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              transition={{ ...spring, delay: 0.1 }}
              className="mx-auto rounded-[24px] bg-white p-4 shadow-[0_20px_40px_-20px_#064e3b80]"
            >
              <QR value={url} className="h-[180px] w-[180px] sm:h-[200px] sm:w-[200px]" label={`Kod QR ${a.name}`} />
            </motion.div>
            <div className="space-y-2">
              <button className="btn btn-leaf w-full" onClick={() => go(`/cetak/${a.id}`)}>
                <Printer size={18} /> Cetak tag
              </button>
              <button className="btn btn-light w-full" onClick={() => setSaveOpen(true)}>
                <Download size={18} /> Simpan tag / QR
              </button>
              <button className="btn btn-light w-full" onClick={async () => toast((await copyText(url)) ? 'Pautan imbasan disalin' : 'Tidak dapat menyalin', 'info')}>
                <Link2 size={18} /> Salin pautan imbasan
              </button>
              <a className="btn btn-outline w-full" href={url} target="_blank" rel="noopener">
                <ExternalLink size={18} /> Lihat paparan imbasan
              </a>
            </div>
          </div>

          {isLocalBase(settings) && (
            <div className="mt-5 flex gap-3 rounded-2xl border border-amber-300/60 bg-amber-50/80 p-3 text-[13px] text-amber-900">
              <AlertTriangle size={18} className="mt-0.5 flex-none" />
              <p>
                Pautan QR masih menghala ke komputer ini (localhost), jadi telefon lain belum boleh membukanya. Hoskan sistem ini dahulu atau isi pautan awam di{' '}
                <button className="font-semibold underline" onClick={() => go('/tetapan')}>
                  Tetapan
                </button>
                .
              </p>
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-semibold text-ink">Pratonton tag</h2>
            <div className="seg" role="group" aria-label="Saiz tag">
              {(Object.keys(TAG_SIZES) as TagSize[]).map((s) => (
                <button key={s} aria-pressed={size === s} onClick={() => setSize(s)}>
                  {size === s && <motion.span layoutId="det-seg" className="seg-thumb" transition={spring} />}
                  <span className="relative">{TAG_SIZES[s].label}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="mt-4 rounded-[22px] bg-gradient-to-br from-leaf-100/70 to-white/40 p-4 sm:p-6">
            <ScaledTag asset={a} settings={settings} size={size} />
          </div>
          <p className="mt-3 text-center text-[13px] text-muted">{TAG_SIZES[size].hint}</p>
        </Reveal>
      </div>
      <SaveSheet open={saveOpen} onClose={() => setSaveOpen(false)} ids={[a.id]} />
      <DuplicateSheet asset={dupOpen ? a : null} onClose={() => setDupOpen(false)} />
    </div>
  )
}
