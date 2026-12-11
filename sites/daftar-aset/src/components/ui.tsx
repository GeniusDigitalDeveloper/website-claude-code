import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react'
import { initials } from '../lib/format'

export const spring = { type: 'spring', stiffness: 380, damping: 32 } as const
export const softSpring = { type: 'spring', stiffness: 260, damping: 26 } as const

/* ---------- Latar aurora ---------- */
export function Aurora() {
  return (
    <div className="aurora" aria-hidden="true">
      <span className="blob b1" />
      <span className="blob b2" />
      <span className="blob b3" />
      <span className="grain" />
    </div>
  )
}

/* ---------- Kad masuk dengan spring ---------- */
export function Reveal({ children, delay = 0, className = '' }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 14, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ ...softSpring, delay }}
    >
      {children}
    </motion.div>
  )
}

/* ---------- Tajuk halaman ---------- */
export function PageTitle({ eyebrow, title, accent, children }: { eyebrow?: string; title: string; accent?: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <p className="mb-1 text-sm font-medium text-leaf-700">{eyebrow}</p>}
        <h1 className="display text-[clamp(2rem,4.2vw,3.1rem)] text-ink">
          {title} {accent && <em className="text-leaf-700">{accent}</em>}
        </h1>
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  )
}

/* ---------- Avatar inisial ---------- */
export function Avatar({ name, size = 40, index = 0 }: { name: string; size?: number; index?: number }) {
  const hues = ['from-emerald-400 to-emerald-700', 'from-teal-400 to-emerald-700', 'from-lime-400 to-green-700', 'from-green-400 to-teal-700']
  return (
    <span
      className={`avatar bg-gradient-to-br ${hues[index % hues.length]}`}
      style={{ width: size, height: size, fontSize: size * 0.38 }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  )
}

/* ---------- Medan borang ---------- */
export function Field({ label, hint, required, children, htmlFor }: { label: string; hint?: string; required?: boolean; children: ReactNode; htmlFor?: string }) {
  return (
    <div className="field">
      <label htmlFor={htmlFor} className="field-label">
        {label}
        {required && <span className="text-leaf-700"> *</span>}
      </label>
      {children}
      {hint && <p className="field-hint">{hint}</p>}
    </div>
  )
}

/* ---------- Toast gaya Dynamic Island ---------- */
type ToastKind = 'ok' | 'warn' | 'info'
interface ToastItem {
  id: number
  text: string
  kind: ToastKind
}
const ToastCtx = createContext<(text: string, kind?: ToastKind) => void>(() => {})
export const useToast = () => useContext(ToastCtx)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const n = useRef(0)
  const push = useCallback((text: string, kind: ToastKind = 'ok') => {
    const id = ++n.current
    setItems((x) => [...x.slice(-2), { id, text, kind }])
    setTimeout(() => setItems((x) => x.filter((t) => t.id !== id)), 2800)
  }, [])
  const Icon = { ok: CheckCircle2, warn: AlertTriangle, info: Info }
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toast-wrap" role="status" aria-live="polite">
        <AnimatePresence>
          {items.map((t) => {
            const I = Icon[t.kind]
            return (
              <motion.div
                key={t.id}
                layout
                initial={{ opacity: 0, y: -24, scale: 0.6 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -16, scale: 0.8 }}
                transition={spring}
                className="toast"
              >
                <I size={18} className={t.kind === 'warn' ? 'text-amber-300' : 'text-emerald-300'} />
                <span>{t.text}</span>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  )
}

/* ---------- Dialog pengesahan (helaian iOS) ---------- */
interface ConfirmOpts {
  title: string
  text?: string
  okText?: string
  danger?: boolean
}
const ConfirmCtx = createContext<(o: ConfirmOpts) => Promise<boolean>>(async () => false)
export const useConfirm = () => useContext(ConfirmCtx)

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [opts, setOpts] = useState<(ConfirmOpts & { resolve: (v: boolean) => void }) | null>(null)
  const confirm = useCallback((o: ConfirmOpts) => new Promise<boolean>((resolve) => setOpts({ ...o, resolve })), [])
  const close = (v: boolean) => {
    opts?.resolve(v)
    setOpts(null)
  }
  return (
    <ConfirmCtx.Provider value={confirm}>
      {children}
      <Sheet open={!!opts} onClose={() => close(false)} title={opts?.title ?? ''}>
        {opts?.text && <p className="mb-5 text-[15px] text-muted">{opts.text}</p>}
        <div className="grid grid-cols-2 gap-3">
          <button className="btn btn-light" onClick={() => close(false)}>
            Batal
          </button>
          <button autoFocus className={`btn ${opts?.danger ? 'btn-danger' : 'btn-leaf'}`} onClick={() => close(true)}>
            {opts?.okText ?? 'Teruskan'}
          </button>
        </div>
      </Sheet>
    </ConfirmCtx.Provider>
  )
}

export function Sheet({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return
    const on = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [open, onClose])
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="sheet-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={`sheet glass-card ${wide ? 'sheet-wide' : ''}`}
            initial={{ y: 60, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 40, opacity: 0, scale: 0.97 }}
            transition={spring}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-start justify-between gap-3">
              <h2 className="text-lg font-semibold text-ink">{title}</h2>
              <button className="btn btn-icon btn-ghost-dark" aria-label="Tutup" onClick={onClose}>
                <X size={18} />
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/* ---------- Butang salin ---------- */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    try {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      const ok = document.execCommand('copy')
      ta.remove()
      return ok
    } catch {
      return false
    }
  }
}

export function downloadFile(name: string, href: string) {
  const a = document.createElement('a')
  a.href = href
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
}
