import { useMemo } from 'react'
import { motion } from 'motion/react'
import { Building2, CalendarDays, Tag, MapPin, Hash, Cpu, Phone, Share2, Link2, ShieldAlert, Boxes, StickyNote } from 'lucide-react'
import { decodeScan } from '../lib/codec'
import { daysAgo, fmtDate } from '../lib/format'
import { Avatar, copyText, softSpring, spring, useToast } from '../components/ui'

const item = (i: number) => ({
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  transition: { ...softSpring, delay: 0.35 + i * 0.06 }
})

/** Paparan awam bila QR diimbas. Semua data datang daripada pautan itu sendiri. */
export function ScanView({ payload }: { payload: string }) {
  const d = useMemo(() => decodeScan(payload), [payload])
  const toast = useToast()

  if (!d) {
    return (
      <div className="grid min-h-dvh place-items-center p-6">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={spring} className="glass-card max-w-sm rounded-[30px] p-8 text-center">
          <span className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-amber-100 text-amber-700">
            <ShieldAlert size={28} />
          </span>
          <h1 className="display text-3xl text-ink">Kod QR tidak sah</h1>
          <p className="mt-2 text-[15px] text-muted">Pautan ini rosak atau tidak lengkap. Cuba imbas semula tag aset dengan cahaya yang cukup.</p>
          <a href="#/" className="btn btn-leaf mt-6">
            Buka Daftar Aset
          </a>
        </motion.div>
      </div>
    )
  }

  const rows = [
    { k: 'Jenis', v: d.type, I: Tag },
    { k: 'Jenama', v: d.brand, I: Boxes },
    { k: 'Model', v: d.model, I: Cpu },
    { k: 'No. siri', v: d.serial, I: Hash },
    { k: 'Lokasi', v: d.location, I: MapPin }
  ].filter((r) => r.v)

  async function share() {
    const url = location.href
    if (navigator.share) {
      try {
        await navigator.share({ title: d!.name, text: `${d!.name} (${d!.code})`, url })
        return
      } catch {
        /* dibatalkan */
      }
    }
    toast((await copyText(url)) ? 'Pautan disalin' : 'Tidak dapat menyalin', 'info')
  }

  return (
    <div className="min-h-dvh px-4 pb-[calc(2rem+var(--safe-bottom))] pt-[calc(1.25rem+var(--safe-top))] sm:px-6 sm:pt-10">
      <div className="mx-auto max-w-[560px] 2xl:max-w-[680px]">
        {/* Kepala */}
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={spring} className="mb-4 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <img src={`${import.meta.env.BASE_URL}icons/aset-logo.svg`} alt="" className="h-9 w-9 flex-none rounded-xl shadow-md" />
            <div className="min-w-0">
              <p className="line-clamp-2 text-[15px] font-semibold leading-tight text-ink">{d.org || 'Daftar Aset'}</p>
              <p className="text-xs text-muted">Maklumat aset</p>
            </div>
          </div>
          <button className="btn btn-sm btn-light flex-none" onClick={share} aria-label="Kongsi pautan aset">
            <Share2 size={16} /> Kongsi
          </button>
        </motion.div>

        {/* Kad wira */}
        <motion.section
          initial={{ opacity: 0, y: 60, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 24, delay: 0.05 }}
          className="glass-leaf relative overflow-hidden rounded-[32px] p-6 sm:p-8"
        >
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/25 to-transparent"
            initial={{ x: '0%' }}
            animate={{ x: '400%' }}
            transition={{ duration: 1.6, delay: 0.6, ease: [0.4, 0, 0.2, 1] }}
          />
          <div className="relative">
            <motion.div initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ ...spring, delay: 0.25 }} className="inline-flex items-center gap-2 rounded-full bg-white/18 py-1.5 pl-1.5 pr-3.5 text-[13px] font-semibold">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-white text-leaf-700">
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5, delay: 0.55, ease: 'easeOut' }} />
                </svg>
              </span>
              Aset berdaftar
            </motion.div>
            <motion.h1 {...item(0)} className="display mt-4 text-[clamp(2.3rem,9vw,3.6rem)] text-white">
              {d.name}
            </motion.h1>
            {d.code && (
              <motion.p {...item(1)} className="mt-3 inline-block rounded-full bg-black/15 px-3 py-1 text-sm font-semibold tabular-nums tracking-wide">
                {d.code}
              </motion.p>
            )}
            {d.date && (
              <motion.div {...item(2)} className="mt-6 flex items-center gap-3 rounded-[20px] bg-white/14 p-3.5">
                <span className="grid h-11 w-11 flex-none place-items-center rounded-2xl bg-white text-leaf-700">
                  <CalendarDays size={22} />
                </span>
                <div>
                  <p className="text-[13px] text-emerald-50/90">Tarikh didaftarkan</p>
                  <p className="text-lg font-semibold leading-tight">
                    {fmtDate(d.date)} <span className="text-sm font-medium text-emerald-50/85">· {daysAgo(d.date)}</span>
                  </p>
                </div>
              </motion.div>
            )}
          </div>
        </motion.section>

        {/* Penanggungjawab */}
        {d.people.length > 0 && (
          <motion.section {...item(3)} className="glass-card mt-4 rounded-[28px] p-5 sm:p-6">
            <h2 className="mb-3 flex items-center justify-between text-[15px] font-semibold text-ink">
              Nama berdaftar atas aset ini
              <span className="rounded-full bg-leaf-100 px-2.5 py-0.5 text-xs text-leaf-800">{d.people.length} orang</span>
            </h2>
            <ul className="space-y-2.5">
              {d.people.map((p, i) => (
                <motion.li
                  key={i}
                  initial={{ opacity: 0, x: -14 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ ...softSpring, delay: 0.6 + i * 0.07 }}
                  className="flex items-center gap-3 rounded-[20px] bg-white/70 p-3 ring-1 ring-white"
                >
                  <Avatar name={p.name} size={46} index={i} />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold leading-snug text-ink">{p.name}</p>
                    <p className="text-[13px] text-muted">{p.role || (i === 0 ? 'Penanggungjawab utama' : 'Penanggungjawab')}</p>
                  </div>
                  {p.phone && (
                    <a
                      href={`tel:${p.phone.replace(/[^\d+]/g, '')}`}
                      className="flex flex-none items-center gap-1.5 rounded-full bg-leaf-700 px-3 py-2 text-[13px] font-semibold text-white shadow-md"
                      aria-label={`Telefon ${p.name} ${p.phone}`}
                    >
                      <Phone size={14} /> <span className="hidden min-[400px]:inline">{p.phone}</span>
                    </a>
                  )}
                </motion.li>
              ))}
            </ul>
          </motion.section>
        )}

        {/* Butiran */}
        {rows.length > 0 && (
          <motion.section {...item(4)} className="glass-card mt-4 rounded-[28px] p-2 sm:p-3">
            <dl className="divide-y divide-leaf-700/10">
              {rows.map(({ k, v, I }) => (
                <div key={k} className="flex items-center gap-3 px-3 py-3.5">
                  <span className="grid h-9 w-9 flex-none place-items-center rounded-xl bg-leaf-100 text-leaf-700">
                    <I size={18} />
                  </span>
                  <dt className="w-24 flex-none text-[14px] text-muted">{k}</dt>
                  <dd className="min-w-0 flex-1 text-right font-semibold text-ink [overflow-wrap:anywhere]">{v}</dd>
                </div>
              ))}
            </dl>
          </motion.section>
        )}

        {d.note && (
          <motion.section {...item(5)} className="glass-card mt-4 flex gap-3 rounded-[28px] p-5">
            <StickyNote size={20} className="mt-0.5 flex-none text-leaf-700" />
            <p className="text-[15px] leading-relaxed text-ink">{d.note}</p>
          </motion.section>
        )}

        <motion.div {...item(6)} className="mt-6 flex flex-col items-center gap-3 text-center">
          <button className="btn btn-sm btn-ghost-dark" onClick={async () => toast((await copyText(location.href)) ? 'Pautan disalin' : 'Tidak dapat menyalin', 'info')}>
            <Link2 size={15} /> Salin pautan
          </button>
          <p className="max-w-sm text-[12px] leading-relaxed text-muted">
            <Building2 size={13} className="mr-1 inline-block align-[-2px]" />
            Maklumat ini tersimpan dalam tag QR pada masa ia dicetak.
          </p>
        </motion.div>
      </div>
    </div>
  )
}
