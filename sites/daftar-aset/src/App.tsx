import { useEffect, useState, type ReactNode } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import { AlertTriangle, Copy, ExternalLink, Loader2, LogOut, RefreshCw } from 'lucide-react'
import { useRoute, type Route } from './lib/router'
import { onStoreError, sampleAssets, signOutStore, startStore, uid, useStore } from './lib/store'
import { demoBackend, firebaseBackend } from './lib/backend'
import { BUILD, DEMO, PUBLIC_URL } from './lib/env'
import { Aurora, ConfirmProvider, ToastProvider, copyText, useToast } from './components/ui'
import { Sidebar, TabBar, TopBar } from './components/Nav'
import { Dashboard } from './pages/Dashboard'
import { Register } from './pages/Register'
import { AssetList } from './pages/AssetList'
import { AssetDetail } from './pages/AssetDetail'
import { PrintPage } from './pages/PrintPage'
import { SettingsPage } from './pages/SettingsPage'
import { ScanView } from './pages/ScanView'
import { Login } from './pages/Login'

function routeKey(r: Route) {
  return r.name + ('id' in r ? r.id : '')
}

function Page({ route }: { route: Route }) {
  switch (route.name) {
    case 'register':
      return <Register />
    case 'edit':
      return <Register editId={route.id} />
    case 'assets':
      return <AssetList />
    case 'detail':
      return <AssetDetail id={route.id} />
    case 'print':
      return <PrintPage preselect={route.ids} />
    case 'settings':
      return <SettingsPage />
    default:
      return <Dashboard />
  }
}

function Shell({ route }: { route: Route }) {
  return (
    <div className="mx-auto flex max-w-[1500px] gap-5 lg:p-4">
      <Sidebar route={route} />
      <div className="min-h-dvh flex-1 lg:min-h-0">
        <TopBar route={route} />
        {DEMO && <DemoLink />}
        <AnimatePresence mode="wait" initial={false}>
          <motion.main
            key={routeKey(route)}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="px-4 pb-32 pt-5 sm:px-6 lg:px-4 lg:pb-10 lg:pt-6"
          >
            <Page route={route} />
          </motion.main>
        </AnimatePresence>
      </div>
      <TabBar route={route} />
    </div>
  )
}

/* ---------- Pratonton (artifact): pautan sistem sebenar, boleh buka dan salin ---------- */
const LIVE_URL = PUBLIC_URL || 'https://permatacamar.org/aset'

function DemoLink() {
  const toast = useToast()
  return (
    <div className="px-4 pt-4 sm:px-6 lg:px-4">
      <div className="glass-card flex flex-col gap-3 rounded-[24px] p-4 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-semibold uppercase tracking-wide text-leaf-700">Sistem sebenar (log masuk admin)</p>
          <a href={LIVE_URL} target="_blank" rel="noopener" className="mt-0.5 block select-all break-all text-[17px] font-bold text-ink underline decoration-leaf-400 underline-offset-4">
            {LIVE_URL}
          </a>
          <p className="mt-1 text-[12px] text-muted">Ini pratonton dengan data contoh. Data sebenar hanya dalam sistem di pautan ini.</p>
        </div>
        <div className="grid flex-none grid-cols-2 gap-2">
          <a className="btn btn-sm btn-leaf" href={LIVE_URL} target="_blank" rel="noopener">
            <ExternalLink size={15} aria-hidden /> Buka
          </a>
          <button className="btn btn-sm btn-light" onClick={async () => toast((await copyText(LIVE_URL)) ? 'Pautan disalin' : 'Tekan lama pada pautan untuk salin', 'info')}>
            <Copy size={15} aria-hidden /> Salin
          </button>
        </div>
      </div>
    </div>
  )
}

/* ---------- Pintu masuk: log masuk Firebase (atau pratonton) + muat data masa nyata ---------- */

function demoSeed() {
  return { assets: sampleAssets('AST'), settings: { org: 'Sekolah Kebangsaan Taman Hijau', prefix: 'AST', scanBase: '' } }
}

function Gate({ children }: { children: ReactNode }) {
  const toast = useToast()
  const { ready, error } = useStore()
  const [user, setUser] = useState<{ email: string } | null | undefined>(DEMO ? { email: 'pratonton' } : undefined)

  useEffect(() => {
    const off = onStoreError((m) => toast(m, 'warn'))
    return () => {
      off()
    }
  }, [toast])

  // Sesi log masuk (Firebase Authentication, akaun e-mel/kata laluan sahaja: sama seperti rules isAdmin())
  useEffect(() => {
    if (DEMO) return
    let stop = () => {}
    ;(async () => {
      const [{ fbApp }, A] = await Promise.all([import('./lib/firebase'), import('firebase/auth')])
      stop = A.onAuthStateChanged(A.getAuth(fbApp()), (u) => {
        const ok = u?.providerData.some((p) => p.providerId === 'password')
        setUser(u && ok ? { email: u.email || '' } : null)
      })
    })()
    return () => stop()
  }, [])

  // Mula baca data bila log masuk
  useEffect(() => {
    if (!user) return
    let stop: (() => void) | null = null
    let dead = false
    ;(async () => {
      const b = DEMO ? demoBackend(demoSeed) : await firebaseBackend(user.email, uid)
      if (!dead) stop = startStore(b)
    })()
    return () => {
      dead = true
      stop?.()
    }
  }, [user])

  if (!user) return <Login checking={user === undefined} />
  if (error) return <DataError code={error.code} />
  if (!ready)
    return (
      <div className="grid min-h-dvh place-items-center">
        <p className="glass-card flex items-center gap-2 rounded-full px-5 py-3 text-[15px] font-medium text-muted">
          <Loader2 className="animate-spin" size={18} aria-hidden /> Memuatkan senarai aset…
        </p>
      </div>
    )
  return <>{children}</>
}

function DataError({ code }: { code: string }) {
  const denied = code.includes('permission-denied')
  return (
    <div className="grid min-h-dvh place-items-center px-5">
      <div className="glass-panel w-full max-w-[460px] rounded-[32px] p-6 sm:p-8">
        <span className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-amber-50 text-amber-700">
          <AlertTriangle size={24} aria-hidden />
        </span>
        <h1 className="display text-3xl text-ink">{denied ? 'Pangkalan data belum dibuka' : 'Tidak dapat memuatkan data'}</h1>
        <p className="mt-2 text-[15px] text-muted">
          {denied
            ? 'Akaun ini tiada kebenaran membaca data aset. Pastikan rules ASET baharu (Daftar Aset QR) sudah ditampal di Firebase Console → Firestore → Rules, dan akaun ini akaun admin Permata Camar.'
            : `Semak sambungan internet dan cuba lagi. (${code || 'ralat'})`}
        </p>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <button className="btn btn-leaf" onClick={() => location.reload()}>
            <RefreshCw size={17} aria-hidden /> Cuba lagi
          </button>
          <button className="btn btn-light" onClick={() => signOutStore().finally(() => location.reload())}>
            <LogOut size={17} aria-hidden /> Log keluar
          </button>
        </div>
      </div>
    </div>
  )
}

/* ---------- Kemas kini automatik: versi baharu dideploy → aplikasi muat semula sendiri ---------- */

function useAutoUpdate() {
  useEffect(() => {
    if (DEMO || BUILD === 'dev') return
    const url = `${import.meta.env.BASE_URL}version.json`
    // Jangan muat semula ketika sedang menaip dalam borang (data belum disimpan)
    const busy = () => {
      const el = document.activeElement
      return /^#\/(daftar|edit)/.test(location.hash) || (!!el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))
    }
    let latest = ''
    const check = async () => {
      try {
        const r = await fetch(`${url}?t=${Date.now()}`, { cache: 'no-store' })
        if (!r.ok) return
        const v = await r.json()
        if (typeof v?.tree === 'string' && v.tree && v.tree !== BUILD) latest = v.tree
      } catch {
        /* luar talian: cuba lagi kemudian */
      }
      if (latest && !busy()) location.reload()
    }
    const t = setInterval(check, 20000)
    const onShow = () => document.visibilityState === 'visible' && check()
    document.addEventListener('visibilitychange', onShow)
    window.addEventListener('focus', check)
    window.addEventListener('hashchange', check)
    check()
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', onShow)
      window.removeEventListener('focus', check)
      window.removeEventListener('hashchange', check)
    }
  }, [])
}

export function App() {
  const route = useRoute()
  useAutoUpdate()

  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <ConfirmProvider>
          <Aurora />
          {route.name === 'scan' ? (
            <ScanView payload={route.payload} />
          ) : (
            <Gate>
              <Shell route={route} />
            </Gate>
          )}
        </ConfirmProvider>
      </ToastProvider>
    </MotionConfig>
  )
}
