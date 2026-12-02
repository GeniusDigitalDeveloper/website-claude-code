"use client";

import { ArrowLeft, KeyRound, LogIn, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { useApp } from "./app-provider";
import { Button, Card, Field, Input } from "./ui";

const MESEJ: Record<string, string> = {
  "auth/invalid-credential": "Emel atau kata laluan salah.",
  "auth/user-not-found": "Akaun tidak dijumpai.",
  "auth/wrong-password": "Kata laluan salah.",
  "auth/user-disabled": "Akaun ini telah dinyahaktifkan.",
  "auth/invalid-email": "Format emel tidak sah.",
  "auth/too-many-requests": "Terlalu banyak cubaan. Cuba lagi sebentar.",
  "auth/network-request-failed": "Tiada sambungan internet.",
  "auth/unauthorized-domain": "Log masuk Google belum diaktifkan untuk domain ini (Firebase → Authentication → Settings → Authorized domains). Tetapan sekali sahaja oleh pemilik projek.",
  "auth/operation-not-allowed": "Kaedah log masuk ini belum diaktifkan dalam Firebase Authentication.",
  "auth/account-exists-with-different-credential": "Emel ini sudah didaftarkan dengan cara lain.",
};
const mesej = (e: unknown) => MESEJ[(e as { code?: string })?.code ?? ""] ?? (e as Error)?.message ?? String(e);

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" className="size-5" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2c-2 1.5-4.5 2.4-7.2 2.4-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.2-.1-2.4-.4-3.5z" />
    </svg>
  );
}

function Kepala({ sub }: { sub: string }) {
  return (
    <div className="mb-6 flex flex-col items-center text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/logo.png" alt="Logo Pemarkahan Akademik" className="mb-3 size-24 object-contain" />
      <h1 className="text-2xl font-bold tracking-tight">Sistem Pemarkahan Akademik</h1>
      <p className="text-sm text-muted">{sub}</p>
    </div>
  );
}

function AdminLogin() {
  const { logMasukAdmin, lupaKata, toast, setPaparLoginAdmin, akses } = useApp();
  const [email, setEmail] = useState("");
  const [kata, setKata] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [ralat, setRalat] = useState("");
  const hantar = async (e: React.FormEvent) => {
    e.preventDefault();
    setRalat("");
    setSibuk(true);
    try {
      await logMasukAdmin(email.trim(), kata);
    } catch (err) {
      setRalat(mesej(err));
    } finally {
      setSibuk(false);
    }
  };
  const lupa = async () => {
    if (!email.trim()) return setRalat("Isi emel dahulu, kemudian tekan 'Lupa kata laluan'.");
    try {
      await lupaKata(email.trim());
      toast("Pautan set semula kata laluan telah dihantar ke emel anda.");
    } catch (err) {
      setRalat(mesej(err));
    }
  };
  return (
    <>
      <Kepala sub="Log masuk admin" />
      <Card className="p-6">
        <form onSubmit={hantar} className="space-y-4">
          <Field label="Emel admin"><Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></Field>
          <Field label="Kata laluan"><Input type="password" required value={kata} onChange={(e) => setKata(e.target.value)} autoComplete="current-password" /></Field>
          {ralat && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{ralat}</p>}
          <Button type="submit" loading={sibuk} className="w-full"><LogIn className="size-4" aria-hidden /> Log masuk admin</Button>
        </form>
        <div className="mt-4 flex items-center justify-between text-sm">
          {akses === "masuk" ? (
            <button className="inline-flex cursor-pointer items-center gap-1 text-muted hover:text-fg" onClick={() => setPaparLoginAdmin(false)}>
              <ArrowLeft className="size-3.5" aria-hidden /> Kembali ke sistem
            </button>
          ) : (
            <button className="inline-flex cursor-pointer items-center gap-1 text-muted hover:text-fg" onClick={() => setPaparLoginAdmin(false)}>
              <ArrowLeft className="size-3.5" aria-hidden /> Kembali
            </button>
          )}
          <button className="inline-flex cursor-pointer items-center gap-1 text-muted hover:text-fg" onClick={lupa}>
            <KeyRound className="size-3.5" aria-hidden /> Lupa kata laluan
          </button>
        </div>
      </Card>
    </>
  );
}

function DaftarGoogle() {
  const { masukGoogle, setPaparLoginAdmin } = useApp();
  const [sibuk, setSibuk] = useState(false);
  const [ralat, setRalat] = useState("");
  const google = async () => {
    setRalat("");
    setSibuk(true);
    try {
      await masukGoogle();
    } catch (err) {
      setRalat(mesej(err));
    } finally {
      setSibuk(false);
    }
  };
  return (
    <>
      <Kepala sub="Kompleks Anak Yatim Permata Camar" />
      <Card className="p-6">
        <div className="mb-4 flex items-start gap-3 rounded-xl bg-sky-50 px-4 py-3 text-sm text-sky-900">
          <ShieldCheck className="mt-0.5 size-5 shrink-0" aria-hidden />
          <span>Daftar atau log masuk dengan <b>akaun Google</b> anda. Pilih mana-mana emel Google yang ada dalam peranti ini. <b>Tiada kelulusan admin diperlukan.</b></span>
        </div>
        <Button variant="secondary" onClick={google} loading={sibuk} className="h-12 w-full text-base">
          {!sibuk && <GoogleIcon />} Teruskan dengan Google
        </Button>
        {ralat && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{ralat}</p>}
        <p className="mt-4 text-center text-xs text-muted">Kali pertama, akaun anda didaftarkan secara automatik sebagai guru/staf. Tiada kata laluan diperlukan.</p>
      </Card>
      <button onClick={() => setPaparLoginAdmin(true)} className="mx-auto mt-4 block cursor-pointer text-xs font-medium text-muted hover:text-fg">
        Log masuk admin (emel & kata laluan)
      </button>
    </>
  );
}

export function LoginScreen() {
  const { paparLoginAdmin } = useApp();
  return (
    <div className="app-bg grid min-h-dvh place-items-center p-4">
      <div className="w-full max-w-md">{paparLoginAdmin ? <AdminLogin /> : <DaftarGoogle />}</div>
    </div>
  );
}
