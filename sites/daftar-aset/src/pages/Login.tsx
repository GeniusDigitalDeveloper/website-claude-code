import { useState } from 'react'
import { motion } from 'motion/react'
import { Eye, EyeOff, Loader2, LogIn, QrCode, ShieldCheck } from 'lucide-react'
import { spring } from '../components/ui'

/** Log masuk admin: akaun E-mel/Kata Laluan SEDIA ADA dalam Firebase Authentication (projek permata-camar). */
export function Login({ checking }: { checking: boolean }) {
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [show, setShow] = useState(false)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setErr('')
    setBusy(true)
    try {
      const [{ fbApp }, A] = await Promise.all([import('../lib/firebase'), import('firebase/auth')])
      const auth = A.getAuth(fbApp())
      await A.setPersistence(auth, A.browserLocalPersistence).catch(() => {})
      await A.signInWithEmailAndPassword(auth, email.trim(), pass)
    } catch (x) {
      const c = String((x as { code?: string }).code || '')
      setErr(
        c.includes('invalid-credential') || c.includes('wrong-password') || c.includes('user-not-found') || c.includes('invalid-email')
          ? 'E-mel atau kata laluan salah.'
          : c.includes('too-many-requests')
            ? 'Terlalu banyak cubaan. Cuba lagi sebentar.'
            : c.includes('network')
              ? 'Tiada sambungan internet.'
              : `Gagal log masuk (${c || 'ralat'}).`
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid min-h-dvh place-items-center px-5 py-10">
      <motion.form
        onSubmit={submit}
        initial={{ opacity: 0, y: 28, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={spring}
        className="glass-panel w-full max-w-[400px] rounded-[32px] p-6 sm:p-8"
      >
        <div className="mb-6 flex items-center gap-3">
          <span className="grid h-14 w-14 flex-none place-items-center rounded-[20px] bg-gradient-to-br from-leaf-600 to-leaf-800 text-white shadow-lg">
            <QrCode size={28} aria-hidden />
          </span>
          <div>
            <h1 className="display text-[2rem] leading-none text-ink">
              Daftar <em>Aset</em>
            </h1>
            <p className="mt-1 flex items-center gap-1 text-[13px] font-medium text-muted">
              <ShieldCheck size={14} aria-hidden /> Panel admin Permata Camar
            </p>
          </div>
        </div>

        {checking ? (
          <p className="flex items-center gap-2 py-8 text-[15px] text-muted">
            <Loader2 className="animate-spin" size={18} aria-hidden /> Menyemak sesi…
          </p>
        ) : (
          <div className="space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-semibold text-muted">E-mel</span>
              <input type="email" required autoComplete="username" inputMode="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-semibold text-muted">Kata laluan</span>
              <span className="relative block">
                <input type={show ? 'text' : 'password'} required autoComplete="current-password" className="input pr-12" value={pass} onChange={(e) => setPass(e.target.value)} />
                <button
                  type="button"
                  onClick={() => setShow((v) => !v)}
                  aria-label={show ? 'Sembunyi kata laluan' : 'Tunjuk kata laluan'}
                  className="absolute right-0 top-0 grid h-full w-12 place-items-center text-muted"
                >
                  {show ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
                </button>
              </span>
            </label>
            {err && (
              <p className="rounded-2xl bg-red-50/90 px-3 py-2 text-[14px] font-medium text-red-800" role="alert">
                {err}
              </p>
            )}
            <motion.button whileTap={{ scale: 0.97 }} type="submit" disabled={busy} className="btn btn-leaf w-full">
              {busy ? <Loader2 className="animate-spin" size={18} aria-hidden /> : <LogIn size={18} aria-hidden />} Log masuk
            </motion.button>
            <p className="pt-1 text-center text-[12px] text-muted">Guna akaun admin Permata Camar sedia ada. Tiada pendaftaran.</p>
          </div>
        )}
      </motion.form>
    </div>
  )
}
