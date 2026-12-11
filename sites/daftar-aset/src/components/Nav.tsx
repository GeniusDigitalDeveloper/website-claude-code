import { motion } from 'motion/react'
import { LayoutGrid, PlusCircle, Boxes, Printer, Settings2, Building2 } from 'lucide-react'
import type { Route } from '../lib/router'
import { go } from '../lib/router'
import { useStore } from '../lib/store'
import { spring } from './ui'

const ITEMS = [
  { key: 'home', path: '/', label: 'Utama', short: 'Utama', Icon: LayoutGrid },
  { key: 'register', path: '/daftar', label: 'Daftar aset', short: 'Daftar', Icon: PlusCircle },
  { key: 'assets', path: '/aset', label: 'Senarai aset', short: 'Aset', Icon: Boxes },
  { key: 'print', path: '/cetak', label: 'Cetak tag', short: 'Cetak', Icon: Printer },
  { key: 'settings', path: '/tetapan', label: 'Tetapan', short: 'Tetapan', Icon: Settings2 }
] as const

function activeKey(r: Route): string {
  if (r.name === 'detail') return 'assets'
  if (r.name === 'edit') return 'register'
  return r.name
}

export function Sidebar({ route }: { route: Route }) {
  const { assets, settings } = useStore()
  const active = activeKey(route)
  return (
    <aside className="glass-sidebar sticky top-4 hidden h-[calc(100dvh-2rem)] w-[248px] shrink-0 flex-col rounded-[28px] p-4 lg:flex">
      <button onClick={() => go('/')} className="mb-7 flex items-center gap-3 rounded-2xl px-2 py-1 text-left">
        <img src={`${import.meta.env.BASE_URL}icons/aset-logo.svg`} alt="" className="h-10 w-10 rounded-xl shadow-lg ring-1 ring-white/40" />
        <span>
          <span className="block text-[15px] font-semibold leading-tight text-white">Daftar Aset</span>
          <span className="block text-xs text-emerald-100/80">Sistem tag QR</span>
        </span>
      </button>
      <nav aria-label="Navigasi utama" className="flex flex-col gap-1">
        {ITEMS.map(({ key, path, label, Icon }) => {
          const on = active === key
          return (
            <button
              key={key}
              onClick={() => go(path)}
              aria-current={on ? 'page' : undefined}
              className={`side-link ${on ? 'text-leaf-900' : 'text-emerald-50/90 hover:bg-white/10'}`}
            >
              {on && <motion.span layoutId="side-pill" className="side-pill" transition={spring} />}
              <Icon size={19} className="relative" />
              <span className="relative">{label}</span>
              {key === 'assets' && assets.length > 0 && (
                <span className={`relative ml-auto rounded-full px-2 py-0.5 text-xs font-semibold ${on ? 'bg-leaf-700 text-white' : 'bg-white/15'}`}>
                  {assets.length}
                </span>
              )}
            </button>
          )
        })}
      </nav>
      <div className="mt-auto rounded-2xl border border-white/15 bg-white/10 p-4">
        <div className="mb-2 flex items-center gap-2 text-emerald-100">
          <Building2 size={16} />
          <span className="text-xs">Organisasi</span>
        </div>
        <p className="text-sm font-semibold leading-snug text-white">{settings.org || 'Belum ditetapkan'}</p>
        {!settings.org && (
          <button onClick={() => go('/tetapan')} className="mt-2 text-xs font-medium text-emerald-200 underline underline-offset-2">
            Tetapkan sekarang
          </button>
        )}
      </div>
    </aside>
  )
}

export function TopBar({ route }: { route: Route }) {
  const item = ITEMS.find((i) => i.key === activeKey(route))
  return (
    <header className="topbar lg:hidden">
      <button onClick={() => go('/')} className="flex items-center gap-2.5" aria-label="Ke halaman utama">
        <img src={`${import.meta.env.BASE_URL}icons/aset-logo.svg`} alt="" className="h-9 w-9 rounded-xl shadow-md" />
        <span className="text-[15px] font-semibold text-ink">Daftar Aset</span>
      </button>
      <span className="flex items-center gap-1.5 rounded-full bg-white/60 px-3 py-1.5 text-xs font-medium text-leaf-800">
        {item ? <item.Icon size={14} aria-hidden /> : null}
        {item?.label ?? 'Aset'}
      </span>
    </header>
  )
}

/** Tab bar bawah gaya iOS dengan "kanta kaca" yang menggelongsor. */
export function TabBar({ route }: { route: Route }) {
  const active = activeKey(route)
  return (
    <nav className="tabbar lg:hidden" aria-label="Navigasi utama">
      <div className="tabbar-inner glass-panel">
        {ITEMS.map(({ key, path, short, Icon }) => {
          const on = active === key
          return (
            <button
              key={key}
              onClick={() => go(path)}
              aria-current={on ? 'page' : undefined}
              aria-label={short}
              className={`tab ${on ? 'text-leaf-800' : 'text-muted'}`}
            >
              {on && <motion.span layoutId="tab-lens" className="tab-lens" transition={spring} />}
              <motion.span className="relative flex flex-col items-center gap-0.5" whileTap={{ scale: 0.88 }}>
                <Icon size={22} strokeWidth={on ? 2.3 : 1.9} />
                <span className="text-[11px] font-semibold">{short}</span>
              </motion.span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
