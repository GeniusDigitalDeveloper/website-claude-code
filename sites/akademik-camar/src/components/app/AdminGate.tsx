"use client";
import { motion } from "motion/react";
import { Eye, EyeOff, Loader2, LogIn, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { AkademikApp } from "./App";
import { inputCls } from "./ui";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Panel admin: log masuk dengan akaun E-mel/Kata Laluan SEDIA ADA dalam Firebase Authentication (projek permata-camar). */
export function AdminGate() {
  const [user, setUser] = useState<{ email: string } | null | undefined>(undefined);
  const [emel, setEmel] = useState("");
  const [kata, setKata] = useState("");
  const [lihat, setLihat] = useState(false);
  const [ralat, setRalat] = useState("");
  const [sibuk, setSibuk] = useState(false);

  useEffect(() => {
    let henti = () => {};
    (async () => {
      const [{ fbApp }, A] = await Promise.all([import("@/lib/firebase"), import("firebase/auth")]);
      const auth = A.getAuth(fbApp());
      await A.setPersistence(auth, A.browserLocalPersistence).catch(() => {});
      henti = A.onAuthStateChanged(auth, (u) => {
        // Hanya akaun e-mel/kata laluan (sama seperti rules isAdmin())
        const okProvider = u?.providerData.some((p) => p.providerId === "password");
        setUser(u && okProvider ? { email: u.email ?? "" } : null);
      });
    })();
    return () => henti();
  }, []);

  const masuk = async (e: React.FormEvent) => {
    e.preventDefault();
    setRalat("");
    setSibuk(true);
    try {
      const [{ fbApp }, A] = await Promise.all([import("@/lib/firebase"), import("firebase/auth")]);
      await A.signInWithEmailAndPassword(A.getAuth(fbApp()), emel.trim(), kata);
    } catch (err) {
      const c = (err as { code?: string }).code ?? "";
      setRalat(
        c.includes("invalid-credential") || c.includes("wrong-password") || c.includes("user-not-found")
          ? "E-mel atau kata laluan salah."
          : c.includes("too-many-requests")
            ? "Terlalu banyak cubaan. Cuba lagi sebentar."
            : c.includes("network")
              ? "Tiada sambungan internet."
              : `Gagal log masuk (${c || "ralat"}).`,
      );
    } finally {
      setSibuk(false);
    }
  };

  const keluar = async () => {
    const [{ fbApp }, A] = await Promise.all([import("@/lib/firebase"), import("firebase/auth")]);
    await A.signOut(A.getAuth(fbApp()));
  };

  if (user) return <AkademikApp peranan="admin" emel={user.email} onKeluar={keluar} />;

  return (
    <div className="grid min-h-dvh place-items-center p-4">
      <div className="v6-room" aria-hidden />
      <motion.form
        onSubmit={masuk}
        initial={{ opacity: 0, y: 16, filter: "blur(14px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="v6-window w-full max-w-sm p-6 sm:p-8"
      >
        <div className="mb-6 flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/90 shadow"><img src={`${BASE}/logo-camar-strok.png`} alt="" className="h-10 w-10 object-contain" /></span>
          <div>
            <h1 className="text-xl font-semibold">Akademik <em className="font-serif font-normal text-crimson">Camar</em></h1>
            <p className="flex items-center gap-1 text-xs text-ink-soft"><ShieldCheck size={13} aria-hidden /> Panel Admin</p>
          </div>
        </div>
        {user === undefined ? (
          <p className="flex items-center gap-2 py-6 text-sm text-ink-soft"><Loader2 className="animate-spin" size={16} aria-hidden /> Menyemak sesi…</p>
        ) : (
          <div className="space-y-3">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-ink-soft">E-mel</span>
              <input type="email" required autoComplete="username" className={inputCls} value={emel} onChange={(e) => setEmel(e.target.value)} />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-ink-soft">Kata laluan</span>
              <span className="relative block">
                <input type={lihat ? "text" : "password"} required autoComplete="current-password" className={`${inputCls} pr-12`} value={kata} onChange={(e) => setKata(e.target.value)} />
                <button type="button" onClick={() => setLihat((v) => !v)} aria-label={lihat ? "Sembunyi kata laluan" : "Tunjuk kata laluan"} className="absolute top-0 right-0 grid h-11 w-11 cursor-pointer place-items-center text-ink-soft">
                  {lihat ? <EyeOff size={17} aria-hidden /> : <Eye size={17} aria-hidden />}
                </button>
              </span>
            </label>
            {ralat && <p className="rounded-xl bg-bad-bg px-3 py-2 text-sm text-bad" role="alert">{ralat}</p>}
            <button type="submit" disabled={sibuk} className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-night font-semibold text-white disabled:opacity-60">
              {sibuk ? <Loader2 className="animate-spin" size={17} aria-hidden /> : <LogIn size={17} aria-hidden />} Log masuk
            </button>
            <p className="pt-1 text-center text-[11px] text-ink-soft">Guna akaun admin Permata Camar sedia ada. Tiada pendaftaran.</p>
            <a href={`${BASE}/`} className="block text-center text-xs font-semibold text-crimson underline">Ke Panel Guru</a>
          </div>
        )}
      </motion.form>
    </div>
  );
}
