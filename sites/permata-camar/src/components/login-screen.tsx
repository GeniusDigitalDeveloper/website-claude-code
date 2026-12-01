"use client";

import { KeyRound, LogIn, UserPlus } from "lucide-react";
import { useState } from "react";
import { useApp } from "./app-provider";
import { Button, Card, Field, Input } from "./ui";

const MESEJ: Record<string, string> = {
  "auth/invalid-credential": "Emel atau kata laluan salah.",
  "auth/user-not-found": "Akaun tidak dijumpai.",
  "auth/wrong-password": "Kata laluan salah.",
  "auth/email-already-in-use": "Emel ini sudah didaftarkan. Sila log masuk.",
  "auth/weak-password": "Kata laluan terlalu lemah (sekurang-kurangnya 6 aksara).",
  "auth/invalid-email": "Format emel tidak sah.",
  "auth/too-many-requests": "Terlalu banyak cubaan. Cuba lagi sebentar.",
  "auth/network-request-failed": "Tiada sambungan internet.",
};

const mesej = (e: unknown) => MESEJ[(e as { code?: string })?.code ?? ""] ?? (e as Error)?.message ?? String(e);

export function LoginScreen() {
  const { logMasuk, daftar, lupaKata, toast } = useApp();
  const [mod, setMod] = useState<"masuk" | "daftar">("masuk");
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [kata, setKata] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [ralat, setRalat] = useState("");

  const hantar = async (e: React.FormEvent) => {
    e.preventDefault();
    setRalat("");
    setSibuk(true);
    try {
      if (mod === "masuk") await logMasuk(email.trim(), kata);
      else await daftar(nama.trim(), email.trim(), kata);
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
    <div className="app-bg grid min-h-dvh place-items-center p-4">
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon.svg" alt="" className="mb-3 size-14" />
          <h1 className="text-2xl font-bold tracking-tight">PERMATA CAMAR</h1>
          <p className="text-sm text-muted">Sistem Pemarkahan Murid · Gred & Tahap Penguasaan</p>
        </div>
        <Card className="p-6">
          <form onSubmit={hantar} className="space-y-4">
            {mod === "daftar" && (
              <Field label="Nama penuh">
                <Input required value={nama} onChange={(e) => setNama(e.target.value)} autoComplete="name" />
              </Field>
            )}
            <Field label="Emel">
              <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            </Field>
            <Field label="Kata laluan" hint={mod === "daftar" ? "Sekurang-kurangnya 6 aksara." : undefined}>
              <Input type="password" required minLength={6} value={kata} onChange={(e) => setKata(e.target.value)} autoComplete={mod === "masuk" ? "current-password" : "new-password"} />
            </Field>
            {ralat && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{ralat}</p>}
            <Button type="submit" loading={sibuk} className="w-full">
              {mod === "masuk" ? <LogIn className="size-4" aria-hidden /> : <UserPlus className="size-4" aria-hidden />}
              {mod === "masuk" ? "Log masuk" : "Daftar akaun"}
            </Button>
          </form>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
            <button className="cursor-pointer font-medium text-sky-800 hover:underline" onClick={() => { setMod(mod === "masuk" ? "daftar" : "masuk"); setRalat(""); }}>
              {mod === "masuk" ? "Guru baru? Daftar akaun" : "Sudah ada akaun? Log masuk"}
            </button>
            {mod === "masuk" && (
              <button className="inline-flex cursor-pointer items-center gap-1 text-muted hover:text-fg" onClick={lupa}>
                <KeyRound className="size-3.5" aria-hidden /> Lupa kata laluan
              </button>
            )}
          </div>
        </Card>
        <p className="mt-4 text-center text-xs text-muted">Guna akaun Permata Camar sedia ada, atau daftar akaun baharu. Akses akademik perlu diluluskan oleh admin.</p>
      </div>
    </div>
  );
}
