import { useCallback, useEffect, useState } from 'react'
import { motion, useAnimationControls } from 'motion/react'
import { Delete, Lock } from 'lucide-react'
import { useStore, hashPin } from '../lib/store'
import { spring } from '../components/ui'

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del']

/** Skrin kunci gaya kod laluan iOS. Paparan imbasan QR tidak pernah dikunci. */
export function LockScreen({ onUnlock }: { onUnlock: () => void }) {
  const { settings } = useStore()
  const [pin, setPin] = useState('')
  const [err, setErr] = useState(false)
  const shake = useAnimationControls()
  // pinHash = panjang PIN (1 digit) + hash
  const want = Math.min(6, Math.max(4, Number(settings.pinHash[0]) || 6))

  const press = useCallback(
    async (k: string) => {
      if (k === 'del') return setPin((p) => p.slice(0, -1))
      if (!k) return
      if (pin.length >= want) return
      const next = pin + k
      setPin(next)
      setErr(false)
      if (next.length === want) {
        const h = want + (await hashPin(next))
        if (h === settings.pinHash) {
          onUnlock()
        } else {
          setErr(true)
          shake.start({ x: [0, -14, 12, -8, 6, 0], transition: { duration: 0.42 } })
          setTimeout(() => setPin(''), 380)
        }
      }
    },
    [pin, settings.pinHash, onUnlock, shake]
  )

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) press(e.key)
      else if (e.key === 'Backspace') press('del')
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [press])

  return (
    <div className="grid min-h-dvh place-items-center px-6 py-10">
      <motion.div initial={{ opacity: 0, y: 30, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={spring} className="w-full max-w-[340px] text-center">
        <span className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-[22px] bg-white/80 text-leaf-700 shadow-lg">
          <Lock size={28} />
        </span>
        <h1 className="display text-4xl text-ink">Masukkan PIN</h1>
        <p className="mt-1 text-[15px] text-muted">{err ? 'PIN salah, cuba lagi' : settings.org || 'Daftar Aset'}</p>
        <motion.div animate={shake} className="my-7 flex justify-center gap-3.5" aria-live="polite" aria-label={`${pin.length} digit dimasukkan`}>
          {Array.from({ length: want }, (_, i) => (
            <motion.span
              key={i}
              animate={{ scale: i < pin.length ? 1.15 : 1 }}
              transition={spring}
              className={`h-3.5 w-3.5 rounded-full border-2 ${err ? 'border-red-600' : 'border-leaf-700'} ${i < pin.length ? (err ? 'bg-red-600' : 'bg-leaf-700') : 'bg-transparent'}`}
            />
          ))}
        </motion.div>
        <div className="grid grid-cols-3 gap-4 px-2">
          {KEYS.map((k, i) =>
            k ? (
              <motion.button
                key={i}
                whileTap={{ scale: 0.9 }}
                onClick={() => press(k)}
                aria-label={k === 'del' ? 'Padam digit' : k}
                className={`mx-auto grid h-[72px] w-[72px] place-items-center rounded-full text-2xl font-medium text-ink ${k === 'del' ? '' : 'glass-card'}`}
              >
                {k === 'del' ? <Delete size={24} /> : k}
              </motion.button>
            ) : (
              <span key={i} />
            )
          )}
        </div>
        <p className="mt-8 text-[12px] text-muted">Terlupa PIN? Padam data laman (site data) pelayar ini untuk tetapkan semula. Senarai aset akan hilang kecuali ada fail sandaran.</p>
      </motion.div>
    </div>
  )
}
