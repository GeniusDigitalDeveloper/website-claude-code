import { useState } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import { useRoute, type Route } from './lib/router'
import { useStore } from './lib/store'
import { Aurora, ConfirmProvider, ToastProvider } from './components/ui'
import { Sidebar, TabBar, TopBar } from './components/Nav'
import { Dashboard } from './pages/Dashboard'
import { Register } from './pages/Register'
import { AssetList } from './pages/AssetList'
import { AssetDetail } from './pages/AssetDetail'
import { PrintPage } from './pages/PrintPage'
import { SettingsPage } from './pages/SettingsPage'
import { ScanView } from './pages/ScanView'
import { LockScreen } from './pages/LockScreen'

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

export function App() {
  const route = useRoute()
  const { settings } = useStore()
  const [, setTick] = useState(0)
  let unlocked = false
  try {
    unlocked = sessionStorage.getItem('daftar-aset:unlocked') === settings.pinHash
  } catch {
    unlocked = false
  }
  const setUnlocked = (_v: boolean) => setTick((t) => t + 1)

  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <ConfirmProvider>
          <Aurora />
          {route.name === 'scan' ? (
            <ScanView payload={route.payload} />
          ) : settings.pinHash && !unlocked ? (
            <LockScreen
              onUnlock={() => {
                try {
                  sessionStorage.setItem('daftar-aset:unlocked', settings.pinHash)
                } catch {
                  /* abaikan */
                }
                setUnlocked(true)
              }}
            />
          ) : (
            <div className="mx-auto flex max-w-[1500px] gap-5 lg:p-4">
              <Sidebar route={route} />
              <div className="min-h-dvh flex-1 lg:min-h-0">
                <TopBar route={route} />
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
          )}
        </ConfirmProvider>
      </ToastProvider>
    </MotionConfig>
  )
}
