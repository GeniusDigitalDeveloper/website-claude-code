import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Search, Plus, Printer, Pencil, Trash2, MapPin, CalendarDays, PackageOpen, X, Copy, Download, ListChecks, Check } from 'lucide-react'
import { useStore, deleteAsset, deleteAssets } from '../lib/store'
import { go } from '../lib/router'
import { fmtDateShort } from '../lib/format'
import { scanUrl } from '../lib/codec'
import { Avatar, PageTitle, softSpring, spring, useConfirm, useToast } from '../components/ui'
import { QR } from '../components/QR'
import { SaveSheet } from '../components/SaveSheet'
import { DuplicateSheet } from '../components/DuplicateSheet'
import type { Asset } from '../lib/types'

type Sort = 'new' | 'name' | 'date'

export function AssetList() {
  const { assets, settings } = useStore()
  const [q, setQ] = useState('')
  const [type, setType] = useState('')
  const [sort, setSort] = useState<Sort>('new')
  const confirm = useConfirm()
  const toast = useToast()
  const [selecting, setSelecting] = useState(false)
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const [saveIds, setSaveIds] = useState<string[] | null>(null)
  const [dup, setDup] = useState<Asset | null>(null)

  const togglePick = (id: string) =>
    setPicked((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  const stopSelect = () => {
    setSelecting(false)
    setPicked(new Set())
  }
  async function removePicked() {
    const ids = [...picked]
    if (await confirm({ title: `Padam ${ids.length} aset?`, text: 'Tag yang sudah dicetak masih boleh diimbas.', okText: 'Padam', danger: true })) {
      deleteAssets(ids)
      stopSelect()
      toast(`${ids.length} aset dipadam`)
    }
  }

  const types = useMemo(() => [...new Set(assets.map((a) => a.type).filter(Boolean))].sort(), [assets])

  const list = useMemo(() => {
    const term = q.trim().toLowerCase()
    const out = assets.filter((a) => {
      if (type && a.type !== type) return false
      if (!term) return true
      const hay = [a.name, a.code, a.type, a.brand, a.model, a.serial, a.location, ...a.people.map((p) => p.name)].join(' ').toLowerCase()
      return hay.includes(term)
    })
    return out.sort((x, y) => (sort === 'name' ? x.name.localeCompare(y.name, 'ms') : sort === 'date' ? y.date.localeCompare(x.date) : y.createdAt - x.createdAt))
  }, [assets, q, type, sort])

  async function remove(id: string, name: string) {
    if (await confirm({ title: `Padam "${name}"?`, text: 'Tag yang sudah dicetak masih boleh diimbas, tetapi aset ini akan hilang daripada senarai.', okText: 'Padam', danger: true })) {
      deleteAsset(id)
      toast('Aset dipadam')
    }
  }

  return (
    <div className={selecting ? 'pb-24' : ''}>
      <PageTitle eyebrow={`${assets.length} aset berdaftar`} title="Senarai" accent="aset">
        <button className="btn btn-light" onClick={() => (selecting ? stopSelect() : setSelecting(true))} disabled={!assets.length} aria-pressed={selecting}>
          <ListChecks size={18} /> {selecting ? 'Batal pilih' : 'Pilih'}
        </button>
        <button className="btn btn-light" onClick={() => setSaveIds(q || type ? list.map((a) => a.id) : [])} disabled={!list.length}>
          <Download size={18} /> Simpan
        </button>
        <button className="btn btn-light" onClick={() => go(`/cetak/${list.map((a) => a.id).join(',')}`)} disabled={!list.length}>
          <Printer size={18} /> Cetak {q || type ? 'hasil carian' : 'semua'}
        </button>
        <button className="btn btn-leaf" onClick={() => go('/daftar')}>
          <Plus size={18} /> Daftar
        </button>
      </PageTitle>

      <div className="glass-panel mb-5 rounded-[26px] p-3 sm:p-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input
              className="input !pl-10 !pr-10"
              type="search"
              placeholder="Cari nama aset, ID, jenama atau penanggungjawab"
              aria-label="Cari aset"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            {q && (
              <button className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-black/5" aria-label="Kosongkan carian" onClick={() => setQ('')}>
                <X size={16} />
              </button>
            )}
          </div>
          <select className="input sm:!w-48" aria-label="Susun" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="new">Terbaru didaftar</option>
            <option value="date">Tarikh daftar</option>
            <option value="name">Nama A-Z</option>
          </select>
        </div>
        {types.length > 1 && (
          <div className="scrollbar-none -mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-0.5">
            <button className="chip flex-none" aria-pressed={!type} onClick={() => setType('')}>
              Semua
            </button>
            {types.map((t) => (
              <button key={t} className="chip flex-none" aria-pressed={type === t} onClick={() => setType(type === t ? '' : t)}>
                {t}
              </button>
            ))}
          </div>
        )}
      </div>

      {list.length === 0 ? (
        <div className="glass-panel rounded-[28px] p-10 text-center">
          <PackageOpen size={40} className="mx-auto mb-3 text-leaf-700" />
          <p className="text-lg font-semibold text-ink">{assets.length ? 'Tiada aset sepadan' : 'Belum ada aset'}</p>
          <p className="mt-1 text-[15px] text-muted">{assets.length ? 'Cuba kata kunci lain atau kosongkan penapis.' : 'Daftar aset pertama untuk jana QR.'}</p>
          {!assets.length && (
            <button className="btn btn-leaf mt-5" onClick={() => go('/daftar')}>
              <Plus size={18} /> Daftar aset
            </button>
          )}
        </div>
      ) : (
        <motion.ul layout className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
          <AnimatePresence initial={true}>
            {list.slice(0, 300).map((a, i) => (
              <motion.li
                key={a.id}
                layout
                initial={{ opacity: 0, y: 16, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ ...softSpring, delay: Math.min(i, 12) * 0.03 }}
                className={`glass-card group relative flex flex-col rounded-[26px] p-4 transition-shadow ${selecting && picked.has(a.id) ? 'ring-2 ring-leaf-500' : ''}`}
              >
                {selecting && (
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute right-3 top-3 z-10 grid h-7 w-7 place-items-center rounded-full border-2 transition ${picked.has(a.id) ? 'border-leaf-600 bg-leaf-600 text-white' : 'border-leaf-700/30 bg-white/80'}`}
                  >
                    {picked.has(a.id) && <Check size={16} strokeWidth={3} />}
                  </span>
                )}
                <button
                  className="flex flex-1 gap-4 text-left"
                  onClick={() => (selecting ? togglePick(a.id) : go(`/aset/${a.id}`))}
                  aria-label={selecting ? `${picked.has(a.id) ? 'Nyahpilih' : 'Pilih'} ${a.name}` : `Lihat ${a.name}`}
                  aria-pressed={selecting ? picked.has(a.id) : undefined}
                >
                  <span className="flex-none rounded-2xl bg-white p-2 shadow-sm ring-1 ring-leaf-700/10 transition group-hover:scale-[1.03]">
                    <QR value={scanUrl(a, settings)} className="h-[84px] w-[84px]" label={`QR ${a.name}`} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="mb-1 inline-block rounded-full bg-leaf-100 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-leaf-800">{a.code}</span>
                    <span className="line-clamp-2 block font-semibold leading-snug text-ink">{a.name}</span>
                    <span className="mt-0.5 block truncate text-[13px] text-muted">
                      {a.type}
                      {a.brand ? ` · ${a.brand}` : ''}
                    </span>
                    <span className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-muted">
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays size={13} /> {fmtDateShort(a.date)}
                      </span>
                      {a.location && (
                        <span className="inline-flex min-w-0 items-center gap-1">
                          <MapPin size={13} className="flex-none" /> <span className="truncate">{a.location}</span>
                        </span>
                      )}
                    </span>
                  </span>
                </button>
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-leaf-700/10 pt-3">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="flex -space-x-2">
                      {a.people.slice(0, 3).map((p, j) => (
                        <span key={p.id} className="rounded-full ring-2 ring-white">
                          <Avatar name={p.name} size={28} index={j} />
                        </span>
                      ))}
                    </span>
                    <span className="truncate text-[13px] font-medium text-ink">
                      {a.people[0]?.name}
                      {a.people.length > 1 && <span className="text-muted"> +{a.people.length - 1}</span>}
                    </span>
                  </span>
                  <span className="flex flex-none gap-0.5">
                    <button className="btn btn-sm btn-icon btn-ghost-dark" aria-label={`Duplikat ${a.name}`} title="Duplikat" onClick={() => setDup(a)}>
                      <Copy size={17} />
                    </button>
                    <button className="btn btn-sm btn-icon btn-ghost-dark" aria-label={`Cetak tag ${a.name}`} onClick={() => go(`/cetak/${a.id}`)}>
                      <Printer size={17} />
                    </button>
                    <button className="btn btn-sm btn-icon btn-ghost-dark" aria-label={`Edit ${a.name}`} onClick={() => go(`/edit/${a.id}`)}>
                      <Pencil size={17} />
                    </button>
                    <button className="btn btn-sm btn-icon btn-ghost-dark" aria-label={`Padam ${a.name}`} onClick={() => remove(a.id, a.name)}>
                      <Trash2 size={17} />
                    </button>
                  </span>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>
      )}
      {list.length > 300 && <p className="mt-4 text-center text-sm text-muted">Memaparkan 300 pertama. Guna carian untuk mencari aset lain.</p>}
      <SaveSheet open={saveIds !== null} onClose={() => setSaveIds(null)} ids={saveIds ?? []} />
      <DuplicateSheet asset={dup} onClose={() => setDup(null)} />
      <AnimatePresence>
        {selecting && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            transition={spring}
            className="select-bar glass-panel"
            role="toolbar"
            aria-label="Tindakan aset dipilih"
          >
            <span className="whitespace-nowrap px-1.5 text-[14px] font-semibold tabular-nums text-ink">{picked.size} dipilih</span>
            <button className="btn btn-sm btn-outline" onClick={() => setPicked(picked.size === list.length ? new Set() : new Set(list.map((a) => a.id)))}>
              {picked.size === list.length && list.length ? 'Kosongkan' : 'Semua'}
            </button>
            <span className="ml-auto flex gap-1">
              <button className="btn btn-sm btn-leaf" disabled={!picked.size} aria-label="Simpan aset dipilih" onClick={() => setSaveIds([...picked])}>
                <Download size={16} /> <span className="hidden min-[420px]:inline">Simpan</span>
              </button>
              <button className="btn btn-sm btn-light" disabled={!picked.size} aria-label="Cetak tag dipilih" onClick={() => go(`/cetak/${[...picked].join(',')}`)}>
                <Printer size={16} /> <span className="hidden sm:inline">Cetak</span>
              </button>
              <button className="btn btn-sm btn-icon btn-light" disabled={!picked.size} aria-label="Padam aset dipilih" onClick={removePicked}>
                <Trash2 size={16} />
              </button>
              <button className="btn btn-sm btn-icon btn-light" aria-label="Tutup mod pilih" onClick={stopSelect}>
                <X size={16} />
              </button>
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
