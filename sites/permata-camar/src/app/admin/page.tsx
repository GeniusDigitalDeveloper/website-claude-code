"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { useApp } from "@/components/app-provider";
import { Spinner } from "@/components/ui";

/** Link khas admin: akademik.permatacamar.org/admin → terus ke skrin log masuk admin. */
export default function AdminPage() {
  const { isAdmin, sedia, setPaparLoginAdmin, paparLoginAdmin, mod } = useApp();
  const router = useRouter();
  const dibuka = useRef(false);
  useEffect(() => {
    if (!sedia) return;
    if (isAdmin || mod === "demo") return router.replace("/tetapan/");
    if (!dibuka.current) {
      dibuka.current = true;
      setPaparLoginAdmin(true);
    } else if (!paparLoginAdmin) {
      router.replace("/"); // pengguna tekan "Kembali ke sistem"
    }
  }, [sedia, isAdmin, mod, router, setPaparLoginAdmin, paparLoginAdmin]);
  return <Spinner label="Membuka panel admin…" />;
}
