import { useMemo } from 'react'
import { motion } from 'motion/react'
import { Plus, Printer, Boxes, Users, Tags, CalendarCheck, ArrowRight, QrCode, Sparkles, ScanLine } from 'lucide-react'
import { useStore, replaceAll, sampleAssets } from '../lib/store'
import { go } from '../lib/router'
import { daysAgo, fmtDateShort, greeting, todayISO } from '../lib/format'
import { Avatar, Reveal, useToast, softSpring } from '../components/ui'
import { ScaledTag } from '../components/AssetTag'

export function Dashboard() {
  const { assets, settings } = useStore()
  const toast = useToast()

  const stats = useMemo(() => {
    const month = todayISO().slice(0, 7)
    const types = new Map<string, number>()
    const people = new Set<string>()
    let thisMonth = 0
    for (const a of assets) {
      types.set(a.type || 'Lain-lain', (types.get(a.type || 'Lain-lain') ?? 0) + 1)
      a.people.forEach((p) => p.name.trim() && people.add(p.name.trim().toLowerCase()))
      if (a.date.startsWith(month)) thisMonth++
    }
    const byType = [...types.entries()].sort((x, y) => y[1] - x[1])
    return { byType, people: people.size, thisMonth }
  }, [assets])

  const recent = useMemo(() => [...assets].sort((a, b) => b.createdAt - a.createdAt).slice(0, 5), [assets])
  const latest = recent[0]

  const tiles = [
    { label: 'Jumlah aset', value: assets.length, Icon: Boxes },
    { label: 'Jenis aset', value: stats.byType.length, Icon: Tags },
    { label: 'Penanggungjawab', value: stats.people, Icon: Users },
    { label: 'Didaftar bulan ini', value: stats.thisMonth, Icon: CalendarCheck }
  ]

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-leaf-700">{greeting()}</p>
          <h1 className="display text-[clamp(2.1rem,4.6vw,3.3rem)] text-ink">
            Semua aset, <em className="text-leaf-700">satu imbasan.</em>
          </h1>
        </div>
        <div className="hidden gap-2 sm:flex">
          <button className="btn btn-light" onClick={() => go('/cetak')}>
            <Printer size={18} /> Cetak tag
          </button>
          <button className="btn btn-leaf" onClick={() => go('/daftar')}>
            <Plus size={18} /> Daftar aset
          </button>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        {/* Kad wira hijau */}
        <Reveal className="glass-leaf relative overflow-hidden rounded-[30px] p-6 sm:p-7">
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
          <div className="relative grid items-center gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                <ScanLine size={14} /> {settings.org || 'Daftar Aset QR'}
              </span>
              <p className="mt-4 text-sm text-emerald-50/90">Aset berdaftar</p>
              <motion.p
                key={assets.length}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={softSpring}
                className="display text-[clamp(3.6rem,8vw,5.2rem)] leading-none"
              >
                {assets.length}
              </motion.p>
              <p className="mt-3 max-w-[30ch] text-[15px] leading-relaxed text-emerald-50/95">
                Daftar aset, jana QR dan cetak tag. Sesiapa yang imbas akan nampak nama aset, tarikh daftar dan penanggungjawab.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <button className="btn btn-white" onClick={() => go('/daftar')}>
                  <Plus size={18} /> Daftar aset baru
                </button>
                <button className="btn btn-glass-white sm:hidden" onClick={() => go('/cetak')}>
                  <Printer size={18} /> Cetak
                </button>
              </div>
            </div>
            <div className="min-w-0">
              {latest ? (
                <motion.div
                  initial={{ opacity: 0, rotate: -4, y: 24 }}
                  animate={{ opacity: 1, rotate: -2.5, y: 0 }}
                  transition={{ ...softSpring, delay: 0.15 }}
                  whileHover={{ rotate: 0, scale: 1.02 }}
                  className="cursor-pointer"
                  onClick={() => go(`/aset/${latest.id}`)}
                >
                  <ScaledTag asset={latest} settings={settings} size="standard" maxScale={1.25} />
                </motion.div>
              ) : (
                <div className="grid aspect-[86/54] place-items-center rounded-2xl border border-dashed border-white/40 bg-white/10 p-6 text-center">
                  <div>
                    <QrCode size={40} className="mx-auto mb-2 opacity-90" />
                    <p className="text-sm font-medium">Tag pertama ustaz akan muncul di sini</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </Reveal>

        {/* Statistik */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          {tiles.map(({ label, value, Icon }, i) => (
            <Reveal key={label} delay={0.05 + i * 0.04} className="glass-card flex flex-col justify-between rounded-[24px] p-4 sm:p-5">
              <span className="grid h-10 w-10 place-items-center rounded-2xl bg-leaf-100 text-leaf-700">
                <Icon size={20} />
              </span>
              <div className="mt-4">
                <p className="text-[clamp(1.7rem,3.4vw,2.3rem)] font-bold leading-none tabular-nums text-ink">{value}</p>
                <p className="mt-1.5 text-[13px] font-medium text-muted">{label}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>

      {assets.length === 0 ? (
        <Reveal delay={0.1} className="glass-panel rounded-[28px] p-6 text-center sm:p-10">
          <div className="mx-auto max-w-md">
            <span className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-white/80 text-leaf-700 shadow">
              <Sparkles size={26} />
            </span>
            <h2 className="display text-3xl text-ink">Mula dengan aset pertama</h2>
            <p className="mt-2 text-[15px] text-muted">
              Isi nama aset, jenis, jenama dan siapa yang bertanggungjawab. QR dijana serta-merta dan sedia dicetak.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <button className="btn btn-leaf" onClick={() => go('/daftar')}>
                <Plus size={18} /> Daftar aset
              </button>
              <button
                className="btn btn-light"
                onClick={() => {
                  replaceAll(sampleAssets(settings.prefix), settings.org ? undefined : { org: 'Sekolah Kebangsaan Taman Hijau' })
                  toast('Data contoh dimuatkan')
                }}
              >
                Cuba dengan data contoh
              </button>
            </div>
          </div>
        </Reveal>
      ) : (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <Reveal delay={0.12} className="glass-panel rounded-[28px] p-4 sm:p-6">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-ink">Didaftar terkini</h2>
              <button className="btn btn-sm btn-ghost-dark" onClick={() => go('/aset')}>
                Lihat semua <ArrowRight size={16} />
              </button>
            </div>
            <ul className="divide-y divide-leaf-700/10">
              {recent.map((a, i) => (
                <motion.li key={a.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ ...softSpring, delay: 0.15 + i * 0.04 }}>
                  <button onClick={() => go(`/aset/${a.id}`)} className="flex w-full items-center gap-3 rounded-2xl px-2 py-3 text-left transition hover:bg-white/50">
                    <span className="grid h-11 w-11 flex-none place-items-center rounded-2xl bg-white/80 text-leaf-700 shadow-sm">
                      <QrCode size={22} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-ink">{a.name}</span>
                      <span className="block truncate text-[13px] text-muted">
                        {a.code} · {a.type}
                        {a.brand ? ` · ${a.brand}` : ''}
                      </span>
                    </span>
                    <span className="hidden flex-none -space-x-2 sm:flex">
                      {a.people.slice(0, 3).map((p, j) => (
                        <span key={p.id} className="rounded-full ring-2 ring-white">
                          <Avatar name={p.name} size={30} index={j} />
                        </span>
                      ))}
                    </span>
                    <span className="flex-none text-right text-[12px] text-muted">
                      <span className="block font-medium text-ink">{fmtDateShort(a.date)}</span>
                      <span className="hidden sm:inline">{daysAgo(a.date)}</span>
                    </span>
                  </button>
                </motion.li>
              ))}
            </ul>
          </Reveal>

          <Reveal delay={0.16} className="glass-panel rounded-[28px] p-4 sm:p-6">
            <h2 className="mb-4 text-lg font-semibold text-ink">Mengikut jenis</h2>
            <ul className="space-y-3.5">
              {stats.byType.map(([type, n], i) => (
                <li key={type}>
                  <div className="mb-1.5 flex items-center justify-between text-sm">
                    <span className="font-medium text-ink">{type}</span>
                    <span className="tabular-nums text-muted">{n}</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-leaf-700/10">
                    <motion.div
                      className="h-full origin-left rounded-full bg-gradient-to-r from-leaf-400 to-leaf-700"
                      style={{ width: `${(n / assets.length) * 100}%` }}
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ ...softSpring, delay: 0.2 + i * 0.05 }}
                    />
                  </div>
                </li>
              ))}
            </ul>
            <button className="btn btn-outline mt-6 w-full" onClick={() => go('/cetak')}>
              <Printer size={18} /> Cetak tag untuk semua aset
            </button>
          </Reveal>
        </div>
      )}
    </div>
  )
}
