import { useRef, useState } from 'react'
import { Building2, Link2, Lock, DatabaseBackup, Download, Upload, Trash2, Check, AlertTriangle, Smartphone, Info, ExternalLink, Copy, ScanLine } from 'lucide-react'
import { useStore, updateSettings, exportJSON, parseImport, replaceAll, hashPin } from '../lib/store'
import { defaultScanBase, encodeScan, isLocalBase, normalizeBase, scanBase, toScanData, usesCustomBase } from '../lib/codec'
import { todayISO } from '../lib/format'
import { Field, PageTitle, Reveal, Sheet, copyText, downloadFile, useConfirm, useToast } from '../components/ui'

export function SettingsPage() {
  const { settings, assets } = useStore()
  const toast = useToast()
  const confirm = useConfirm()
  const [org, setOrg] = useState(settings.org)
  const [prefix, setPrefix] = useState(settings.prefix)
  const [base, setBase] = useState(settings.scanBase)
  const [pinOpen, setPinOpen] = useState(false)
  const [pin1, setPin1] = useState('')
  const [pin2, setPin2] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const dirty = org !== settings.org || prefix !== settings.prefix || base !== settings.scanBase
  const baseValid = !base.trim() || /^https?:\/\/[^\s]+$/i.test(base.trim())
  const previewBase = scanBase({ ...settings, scanBase: baseValid ? base : '' })
  const sample = assets[0]
  const testUrl =
    previewBase +
    '#/a/' +
    encodeScan(
      sample
        ? toScanData(sample, { ...settings, org: org.trim() })
        : { code: 'UJI-0001', name: 'Aset ujian', type: 'Ujian pautan', brand: '', model: '', serial: '', location: '', date: todayISO(), org: org.trim(), people: [{ name: 'Penanggungjawab ujian', role: '', phone: '' }], note: 'Jika kad ini keluar, pautan QR berfungsi.' }
    )

  function save() {
    if (!baseValid) {
      toast('Pautan mesti bermula dengan https://', 'warn')
      return
    }
    const nb = base.trim() ? normalizeBase(base) : ''
    const np = (prefix.trim() || 'AST').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || 'AST'
    updateSettings({ org: org.trim(), prefix: np, scanBase: nb })
    setBase(nb)
    setPrefix(np)
    setOrg(org.trim())
    toast('Tetapan disimpan')
  }

  async function savePin() {
    if (!/^\d{4,6}$/.test(pin1)) return toast('PIN mesti 4 hingga 6 digit', 'warn')
    if (pin1 !== pin2) return toast('PIN tidak sepadan', 'warn')
    const h = pin1.length + (await hashPin(pin1))
    try {
      sessionStorage.setItem('daftar-aset:unlocked', h)
    } catch {
      /* abaikan */
    }
    updateSettings({ pinHash: h })
    setPinOpen(false)
    setPin1('')
    setPin2('')
    toast('PIN diaktifkan')
  }

  function doExport() {
    const blob = new Blob([exportJSON()], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    downloadFile(`daftar-aset-sandaran-${todayISO()}.json`, url)
    setTimeout(() => URL.revokeObjectURL(url), 4000)
    toast('Fail sandaran dimuat turun')
  }

  async function doImport(file: File) {
    const data = parseImport(await file.text())
    if (!data) return toast('Fail sandaran tidak sah', 'warn')
    const ok = await confirm({
      title: `Import ${data.assets.length} aset?`,
      text: assets.length ? `Data sedia ada (${assets.length} aset) akan diganti dengan isi fail ini.` : undefined,
      okText: 'Import'
    })
    if (!ok) return
    replaceAll(data.assets, data.settings)
    setOrg(data.settings.org ?? org)
    setPrefix(data.settings.prefix ?? prefix)
    setBase(data.settings.scanBase ?? base)
    toast('Data diimport')
  }

  return (
    <div>
      <PageTitle title="Tetapan" />
      <div className="grid gap-5 lg:grid-cols-2">
        <Reveal className="glass-panel rounded-[28px] p-5 sm:p-6">
          <Head Icon={Building2} title="Organisasi & ID aset" />
          <div className="space-y-4">
            <Field label="Nama organisasi" htmlFor="s-org" hint="Dicetak di bahagian atas tag dan dipaparkan bila QR diimbas">
              <input id="s-org" className="input" placeholder="cth. Sekolah Kebangsaan Taman Hijau" maxLength={60} value={org} onChange={(e) => setOrg(e.target.value)} />
            </Field>
            <Field label="Awalan ID aset" htmlFor="s-prefix" hint={`Contoh ID: ${(prefix || 'AST').toUpperCase()}-${todayISO().slice(0, 4)}-0001`}>
              <input id="s-prefix" className="input uppercase" maxLength={8} value={prefix} onChange={(e) => setPrefix(e.target.value)} />
            </Field>
          </div>
        </Reveal>

        <Reveal delay={0.04} className="glass-panel rounded-[28px] p-5 sm:p-6">
          <Head Icon={Link2} title="Pautan imbasan QR" />
          <Field label="Alamat laman awam" htmlFor="s-base" hint="Alamat tempat sistem Daftar Aset ini dihoskan. Kosongkan untuk guna alamat laman ini.">
            <input
              id="s-base"
              className="input"
              inputMode="url"
              placeholder="https://aset.organisasi-anda.my/"
              value={base}
              aria-invalid={!baseValid}
              onChange={(e) => setBase(e.target.value)}
            />
          </Field>

          <div className="mt-3 rounded-2xl bg-white/65 p-3">
            <p className="text-[12px] font-medium text-muted">QR akan membuka</p>
            <p className="mt-0.5 break-all text-[14px] font-semibold text-ink">
              {previewBase}
              <span className="text-muted">#/a/…</span>
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              <a className="btn btn-sm btn-light" href={previewBase} target="_blank" rel="noopener">
                <ExternalLink size={15} /> Buka
              </a>
              <button className="btn btn-sm btn-light" onClick={async () => toast((await copyText(previewBase)) ? 'Pautan disalin' : 'Tidak dapat menyalin', 'info')}>
                <Copy size={15} /> Salin
              </button>
              <a className="btn btn-sm btn-leaf col-span-2 sm:col-span-1" href={testUrl} target="_blank" rel="noopener" title="Buka paparan imbasan contoh di alamat ini">
                <ScanLine size={15} /> Uji imbasan
              </a>
            </div>
          </div>

          {base.trim() && (
            <div className="mt-3 rounded-2xl bg-white/45 p-3">
              <p className="text-[12px] font-medium text-muted">Alamat laman ini</p>
              <p className="mt-0.5 break-all text-[13px] text-ink">{defaultScanBase()}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button className="btn btn-sm btn-outline" onClick={() => setBase('')}>
                  Guna alamat ini
                </button>
                <button className="btn btn-sm btn-outline" onClick={async () => toast((await copyText(defaultScanBase())) ? 'Pautan disalin' : 'Tidak dapat menyalin', 'info')}>
                  <Copy size={14} /> Salin
                </button>
              </div>
            </div>
          )}

          {baseValid && usesCustomBase({ ...settings, scanBase: base }) && (
            <p className="mt-3 flex gap-2 rounded-2xl border border-sky-300/60 bg-sky-50/80 p-3 text-[13px] text-sky-950">
              <Info size={17} className="mt-0.5 flex-none" />
              <span>
                Sistem Daftar Aset ini mesti dihoskan di alamat di atas. Tekan <b>Uji imbasan</b>: jika keluar kad "Aset berdaftar", QR berfungsi. Jika keluar laman lain, QR tidak akan menunjukkan maklumat aset.
              </span>
            </p>
          )}
          {!baseValid && <p className="mt-3 text-[13px] font-medium text-red-700">Pautan mesti bermula dengan https://</p>}
          {isLocalBase({ ...settings, scanBase: base }) && (
            <p className="mt-3 flex gap-2 rounded-2xl border border-amber-300/60 bg-amber-50/80 p-3 text-[13px] text-amber-900">
              <AlertTriangle size={17} className="mt-0.5 flex-none" />
              Alamat ini hanya wujud dalam komputer ini. Hoskan sistem (GitHub Pages, Vercel atau Netlify) supaya telefon lain boleh membuka QR.
            </p>
          )}
        </Reveal>

        <div className="lg:col-span-2">
          <button className="btn btn-leaf w-full sm:w-auto" disabled={!dirty} onClick={save}>
            <Check size={18} /> Simpan tetapan
          </button>
        </div>

        <Reveal delay={0.08} className="glass-panel rounded-[28px] p-5 sm:p-6">
          <Head Icon={Lock} title="Kunci dengan PIN" />
          <p className="text-[15px] text-muted">
            Pilihan. Bila aktif, halaman pengurusan perlu PIN untuk dibuka pada peranti ini. Paparan imbasan QR kekal terbuka untuk semua orang.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button className="btn btn-light" onClick={() => setPinOpen(true)}>
              <Lock size={17} /> {settings.pinHash ? 'Tukar PIN' : 'Aktifkan PIN'}
            </button>
            {settings.pinHash && (
              <button
                className="btn btn-outline"
                onClick={async () => {
                  if (await confirm({ title: 'Matikan PIN?', okText: 'Matikan' })) {
                    updateSettings({ pinHash: '' })
                    toast('PIN dimatikan')
                  }
                }}
              >
                Matikan PIN
              </button>
            )}
          </div>
        </Reveal>

        <Reveal delay={0.1} className="glass-panel rounded-[28px] p-5 sm:p-6">
          <Head Icon={DatabaseBackup} title="Sandaran data" />
          <p className="text-[15px] text-muted">Senarai aset disimpan dalam pelayar peranti ini. Eksport sandaran secara berkala, dan import untuk pindah ke komputer lain.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button className="btn btn-light" onClick={doExport} disabled={!assets.length}>
              <Download size={17} /> Eksport ({assets.length})
            </button>
            <button className="btn btn-light" onClick={() => fileRef.current?.click()}>
              <Upload size={17} /> Import
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) doImport(f)
                e.target.value = ''
              }}
            />
            <button
              className="btn btn-outline !text-red-700"
              disabled={!assets.length}
              onClick={async () => {
                if (await confirm({ title: 'Padam semua aset?', text: 'Tindakan ini tidak boleh dibatalkan. Eksport sandaran dahulu jika perlu.', okText: 'Padam semua', danger: true })) {
                  replaceAll([])
                  toast('Semua aset dipadam')
                }
              }}
            >
              <Trash2 size={17} /> Padam semua
            </button>
          </div>
        </Reveal>

        <Reveal delay={0.12} className="glass-panel rounded-[28px] p-5 sm:p-6 lg:col-span-2">
          <Head Icon={Smartphone} title="Pasang sebagai aplikasi" />
          <ul className="grid gap-3 text-[14px] text-muted sm:grid-cols-3">
            <li className="rounded-2xl bg-white/55 p-3">
              <b className="text-ink">iPhone / iPad:</b> Safari → butang Kongsi → "Add to Home Screen".
            </li>
            <li className="rounded-2xl bg-white/55 p-3">
              <b className="text-ink">Android:</b> Chrome → menu ⋮ → "Install app" / "Tambah ke skrin utama".
            </li>
            <li className="rounded-2xl bg-white/55 p-3">
              <b className="text-ink">PC / laptop:</b> Chrome atau Edge → ikon pasang di bar alamat.
            </li>
          </ul>
          <p className="mt-3 flex items-center gap-2 text-[13px] text-muted">
            <Info size={15} /> Selepas dibuka sekali, sistem boleh digunakan tanpa internet.
          </p>
        </Reveal>
      </div>

      <Sheet open={pinOpen} onClose={() => setPinOpen(false)} title={settings.pinHash ? 'Tukar PIN' : 'Aktifkan PIN'}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            savePin()
          }}
        >
          <Field label="PIN baharu (4-6 digit)" htmlFor="pin1">
            <input id="pin1" className="input text-center text-xl tracking-[0.5em]" type="password" inputMode="numeric" autoComplete="new-password" maxLength={6} value={pin1} onChange={(e) => setPin1(e.target.value.replace(/\D/g, ''))} autoFocus />
          </Field>
          <Field label="Taip semula PIN" htmlFor="pin2">
            <input id="pin2" className="input text-center text-xl tracking-[0.5em]" type="password" inputMode="numeric" autoComplete="new-password" maxLength={6} value={pin2} onChange={(e) => setPin2(e.target.value.replace(/\D/g, ''))} />
          </Field>
          <button type="submit" className="btn btn-leaf w-full">
            <Check size={18} /> Simpan PIN
          </button>
        </form>
      </Sheet>
    </div>
  )
}

function Head({ Icon, title }: { Icon: typeof Lock; title: string }) {
  return (
    <div className="mb-4 flex items-center gap-3">
      <span className="grid h-10 w-10 flex-none place-items-center rounded-2xl bg-white/80 text-leaf-700 shadow-sm">
        <Icon size={20} />
      </span>
      <h2 className="font-semibold text-ink">{title}</h2>
    </div>
  )
}
