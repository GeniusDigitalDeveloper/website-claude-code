import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Plus, Trash2, Save, UserPlus, Package, Users, StickyNote, Eye, ArrowLeft } from 'lucide-react'
import { useStore, saveAsset, newPerson, nextCode, uid, getState } from '../lib/store'
import { go } from '../lib/router'
import { todayISO } from '../lib/format'
import { ASSET_TYPES, ROLES, TAG_SIZES, type Asset, type TagSize } from '../lib/types'
import { Field, PageTitle, Reveal, spring, useToast } from '../components/ui'
import { ScaledTag } from '../components/AssetTag'
import { Avatar } from '../components/ui'

function blank(prefix: string): Asset {
  const date = todayISO()
  return {
    id: uid(),
    code: nextCode(prefix, date),
    name: '',
    type: '',
    brand: '',
    model: '',
    serial: '',
    location: '',
    date,
    people: [newPerson('Penanggungjawab utama')],
    note: '',
    createdAt: 0,
    updatedAt: 0
  }
}

export function Register({ editId }: { editId?: string }) {
  const { settings, assets } = useStore()
  const toast = useToast()
  const existing = editId ? assets.find((a) => a.id === editId) : undefined
  const [a, setA] = useState<Asset>(() => (existing ? structuredClone(existing) : blank(settings.prefix)))
  const [tried, setTried] = useState(false)
  const [size, setSize] = useState<TagSize>('standard')
  const [customType, setCustomType] = useState(() => !!existing && !!existing.type && !ASSET_TYPES.includes(existing.type))

  const knownTypes = useMemo(() => {
    const extra = assets.map((x) => x.type).filter((t) => t && !ASSET_TYPES.includes(t))
    return [...ASSET_TYPES.filter((t) => t !== 'Lain-lain'), ...new Set(extra)]
  }, [assets])

  if (editId && !existing) {
    return (
      <div className="glass-panel mx-auto max-w-lg rounded-[28px] p-8 text-center">
        <p className="text-lg font-semibold">Aset tidak dijumpai</p>
        <button className="btn btn-leaf mt-4" onClick={() => go('/aset')}>
          Ke senarai aset
        </button>
      </div>
    )
  }

  const set = <K extends keyof Asset>(k: K, v: Asset[K]) => setA((x) => ({ ...x, [k]: v }))
  const setPerson = (id: string, k: 'name' | 'role' | 'phone', v: string) =>
    setA((x) => ({ ...x, people: x.people.map((p) => (p.id === id ? { ...p, [k]: v } : p)) }))

  const errors = {
    name: !a.name.trim(),
    type: !a.type.trim(),
    people: !a.people.some((p) => p.name.trim())
  }
  const invalid = errors.name || errors.type || errors.people

  function submit(e: React.FormEvent) {
    e.preventDefault()
    setTried(true)
    if (invalid) {
      toast('Lengkapkan medan bertanda *', 'warn')
      return
    }
    const now = Date.now()
    // ID kosong atau bertembung dengan aset lain → jana ID baharu
    let code = a.code.trim()
    if (!code || getState().assets.some((x) => x.id !== a.id && x.code === code)) code = nextCode(settings.prefix, a.date, a.id)
    const clean: Asset = {
      ...a,
      code,
      name: a.name.trim(),
      type: a.type.trim(),
      brand: a.brand.trim(),
      model: a.model.trim(),
      serial: a.serial.trim(),
      location: a.location.trim(),
      note: a.note.trim(),
      people: a.people.filter((p) => p.name.trim()),
      createdAt: existing?.createdAt || now,
      updatedAt: now
    }
    saveAsset(clean)
    toast(existing ? 'Perubahan disimpan' : 'Aset didaftarkan, QR sedia')
    go(`/aset/${clean.id}`)
  }

  const preview: Asset = {
    ...a,
    name: a.name || 'Nama aset',
    type: a.type || 'Jenis',
    people: a.people.some((p) => p.name.trim()) ? a.people : [{ ...newPerson(), name: 'Nama penanggungjawab' }]
  }

  return (
    <form onSubmit={submit} noValidate>
      <PageTitle eyebrow={existing ? `Edit · ${existing.code}` : 'Aset baru'} title={existing ? 'Kemas kini' : 'Daftar'} accent={existing ? 'aset' : 'aset baru'}>
        {existing && (
          <button type="button" className="btn btn-light" onClick={() => go(`/aset/${existing.id}`)}>
            <ArrowLeft size={18} /> Kembali
          </button>
        )}
      </PageTitle>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          {/* Maklumat aset */}
          <Reveal className="glass-panel rounded-[28px] p-5 sm:p-6">
            <SectionHead Icon={Package} title="Maklumat aset" sub="Nama dan jenis wajib diisi" />
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Field label="Nama aset" required htmlFor="f-name" hint={tried && errors.name ? 'Sila isi nama aset' : undefined}>
                  <input
                    id="f-name"
                    className="input"
                    placeholder="cth. Laptop Dell Latitude 5440"
                    value={a.name}
                    maxLength={80}
                    aria-invalid={tried && errors.name}
                    onChange={(e) => set('name', e.target.value)}
                    autoFocus={!existing}
                  />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field label="Jenis aset" required hint={tried && errors.type ? 'Pilih atau tulis jenis aset' : undefined}>
                  <div className="flex flex-wrap gap-2" role="group" aria-label="Jenis aset">
                    {knownTypes.map((t) => (
                      <button
                        type="button"
                        key={t}
                        className="chip"
                        aria-pressed={!customType && a.type === t}
                        onClick={() => {
                          setCustomType(false)
                          set('type', t)
                        }}
                      >
                        {t}
                      </button>
                    ))}
                    <button
                      type="button"
                      className="chip"
                      aria-pressed={customType}
                      onClick={() => {
                        setCustomType(true)
                        set('type', '')
                      }}
                    >
                      <Plus size={14} /> Lain-lain
                    </button>
                  </div>
                  <AnimatePresence>
                    {customType && (
                      <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={spring}>
                        <input
                          className="input mt-2"
                          placeholder="Tulis jenis aset, cth. Alat muzik"
                          value={a.type}
                          maxLength={40}
                          aria-label="Jenis aset lain"
                          aria-invalid={tried && errors.type}
                          onChange={(e) => set('type', e.target.value)}
                          autoFocus
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </Field>
              </div>
              <Field label="Jenama" htmlFor="f-brand" hint="Jika ada">
                <input id="f-brand" className="input" placeholder="cth. Dell" value={a.brand} maxLength={40} onChange={(e) => set('brand', e.target.value)} />
              </Field>
              <Field label="Model" htmlFor="f-model">
                <input id="f-model" className="input" placeholder="cth. Latitude 5440" value={a.model} maxLength={40} onChange={(e) => set('model', e.target.value)} />
              </Field>
              <Field label="No. siri" htmlFor="f-serial">
                <input id="f-serial" className="input" placeholder="cth. DL5440-8H2K91" value={a.serial} maxLength={40} onChange={(e) => set('serial', e.target.value)} />
              </Field>
              <Field label="Lokasi" htmlFor="f-loc">
                <input id="f-loc" className="input" placeholder="cth. Bilik Guru, Aras 1" value={a.location} maxLength={60} onChange={(e) => set('location', e.target.value)} />
              </Field>
              <Field label="Tarikh daftar" htmlFor="f-date">
                <input id="f-date" type="date" className="input" value={a.date} onChange={(e) => {
                    const date = e.target.value || todayISO()
                    setA((x) => ({ ...x, date, code: existing ? x.code : nextCode(settings.prefix, date) }))
                  }} />
              </Field>
              <Field label="ID aset" htmlFor="f-code" hint="Dijana automatik, boleh ubah">
                <input
                  id="f-code"
                  className="input font-semibold tabular-nums"
                  value={a.code}
                  maxLength={30}
                  onChange={(e) => set('code', e.target.value.toUpperCase().replace(/\s+/g, '-'))}
                />
              </Field>
            </div>
          </Reveal>

          {/* Penanggungjawab */}
          <Reveal delay={0.05} className="glass-panel rounded-[28px] p-5 sm:p-6">
            <SectionHead Icon={Users} title="Penanggungjawab" sub="Nama-nama yang didaftarkan atas aset ini" />
            {tried && errors.people && <p className="mb-3 text-sm font-medium text-red-700">Sekurang-kurangnya satu nama diperlukan</p>}
            <ul className="space-y-3">
              <AnimatePresence initial={false}>
                {a.people.map((p, i) => (
                  <motion.li
                    key={p.id}
                    layout
                    initial={{ opacity: 0, y: -10, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, x: -30, transition: { duration: 0.18 } }}
                    transition={spring}
                    className="glass-soft rounded-[22px] p-3 sm:p-4"
                  >
                    <div className="flex items-start gap-3">
                      <div className="hidden pt-6 sm:block">
                        <Avatar name={p.name || '?'} size={40} index={i} />
                      </div>
                      <div className="grid flex-1 gap-3 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                          <Field label={`Nama ${i + 1}`} htmlFor={`p-n-${p.id}`} required={i === 0}>
                            <input
                              id={`p-n-${p.id}`}
                              className="input"
                              placeholder="Nama penuh"
                              value={p.name}
                              maxLength={60}
                              aria-invalid={tried && i === 0 && errors.people}
                              onChange={(e) => setPerson(p.id, 'name', e.target.value)}
                            />
                          </Field>
                        </div>
                        <Field label="Peranan" htmlFor={`p-r-${p.id}`}>
                          <input
                            id={`p-r-${p.id}`}
                            className="input"
                            list="roles"
                            placeholder="cth. Pengguna"
                            value={p.role}
                            maxLength={40}
                            onChange={(e) => setPerson(p.id, 'role', e.target.value)}
                          />
                        </Field>
                        <Field label="No. telefon" htmlFor={`p-t-${p.id}`} hint="Pilihan">
                          <input
                            id={`p-t-${p.id}`}
                            className="input"
                            inputMode="tel"
                            placeholder="cth. 012-345 6789"
                            value={p.phone}
                            maxLength={20}
                            onChange={(e) => setPerson(p.id, 'phone', e.target.value)}
                          />
                        </Field>
                      </div>
                      {a.people.length > 1 && (
                        <button
                          type="button"
                          className="btn btn-sm btn-icon btn-ghost-dark mt-6"
                          aria-label={`Buang ${p.name || `nama ${i + 1}`}`}
                          onClick={() => set('people', a.people.filter((x) => x.id !== p.id))}
                        >
                          <Trash2 size={17} />
                        </button>
                      )}
                    </div>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
            <datalist id="roles">
              {ROLES.map((r) => (
                <option key={r} value={r} />
              ))}
            </datalist>
            {a.people.length < 10 && (
              <button type="button" className="btn btn-outline mt-3 w-full" onClick={() => set('people', [...a.people, newPerson(a.people.length ? 'Pengguna' : 'Penanggungjawab utama')])}>
                <UserPlus size={18} /> Tambah nama
              </button>
            )}
          </Reveal>

          <Reveal delay={0.08} className="glass-panel rounded-[28px] p-5 sm:p-6">
            <SectionHead Icon={StickyNote} title="Catatan" sub="Pilihan, dipaparkan bila QR diimbas" />
            <textarea
              className="input"
              aria-label="Catatan"
              placeholder="cth. Termasuk pengecas dan beg."
              maxLength={160}
              value={a.note}
              onChange={(e) => set('note', e.target.value)}
            />
            <p className="field-hint mt-1 text-right">{a.note.length}/160</p>
          </Reveal>
        </div>

        {/* Pratonton langsung */}
        <div className="lg:sticky lg:top-6 lg:self-start">
          <Reveal delay={0.1} className="glass-panel rounded-[28px] p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-ink">
                <Eye size={19} className="text-leaf-700" /> Pratonton tag
              </h2>
              <div className="seg" role="group" aria-label="Saiz tag">
                {(Object.keys(TAG_SIZES) as TagSize[]).map((s) => (
                  <button type="button" key={s} aria-pressed={size === s} onClick={() => setSize(s)}>
                    {size === s && <motion.span layoutId="reg-seg" className="seg-thumb" transition={spring} />}
                    <span className="relative">{TAG_SIZES[s].label}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="rounded-[22px] bg-gradient-to-br from-leaf-100/70 to-white/40 p-4 sm:p-6">
              <ScaledTag asset={preview} settings={settings} size={size} />
            </div>
            <p className="mt-3 text-center text-[13px] text-muted">{TAG_SIZES[size].hint} · QR dikemas kini secara langsung</p>
            <button type="submit" className="btn btn-leaf mt-5 w-full !min-h-[3.2rem] text-base">
              <Save size={19} /> {existing ? 'Simpan perubahan' : 'Daftar & jana QR'}
            </button>
          </Reveal>
        </div>
      </div>
    </form>
  )
}

function SectionHead({ Icon, title, sub }: { Icon: typeof Package; title: string; sub: string }) {
  return (
    <div className="mb-4 flex items-center gap-3">
      <span className="grid h-10 w-10 flex-none place-items-center rounded-2xl bg-white/80 text-leaf-700 shadow-sm">
        <Icon size={20} />
      </span>
      <div>
        <h2 className="font-semibold leading-tight text-ink">{title}</h2>
        <p className="text-[13px] text-muted">{sub}</p>
      </div>
    </div>
  )
}
