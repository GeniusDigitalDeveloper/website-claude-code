"use client";
import { AnimatePresence, motion } from "motion/react";
import { BarChart3, BookOpen, Globe, History, LayoutDashboard, LogOut, School, Settings2, ShieldCheck, Upload, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { StoreProvider, useStore, type Peranan } from "@/lib/store";
import type { Pelajar } from "@/lib/types";
import { Splash } from "../v6/Splash";
import { Shell, type NavGroup } from "../v6/Shell";
import { Page } from "../v6/motion";
import { PageHeader } from "../v6/Shell";
import { Analisis, SenaraiPelajar, Utama, semuaTahun } from "./views";
import { ImportView } from "./ImportView";
import { FormatView } from "./FormatView";
import { ModalKeputusan } from "./Keputusan";
import { ModalEdit } from "./EditPelajar";
import { ToastProvider, inputCls } from "./ui";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const LOGO = `${BASE}/logo-camar-strok.png`;
const VIEWS = ["utama", "pelajar", "rendah", "menengah", "analisis", "import", "format", "log"] as const;
type View = (typeof VIEWS)[number];

export function AkademikApp({ peranan, emel, onKeluar }: { peranan: Peranan; emel?: string; onKeluar?: () => void }) {
  return (
    <ToastProvider>
      <StoreProvider peranan={peranan} emelAdmin={emel}>
        <Isi onKeluar={onKeluar} emel={emel} />
      </StoreProvider>
    </ToastProvider>
  );
}

function Isi({ onKeluar, emel }: { onKeluar?: () => void; emel?: string }) {
  const { peranan, pelajar, tetapan, status, mesejRalat } = useStore();
  const [view, setView] = useState<View>("utama");
  const [cari, setCari] = useState("");
  const [buka, setBuka] = useState<Pelajar | null>(null);
  const [edit, setEdit] = useState<Pelajar | "baru" | null>(null);
  const tahunList = semuaTahun(pelajar, tetapan);
  const [tahun, setTahun] = useState(tetapan.tahunSemasa);
  useEffect(() => setTahun(tetapan.tahunSemasa), [tetapan.tahunSemasa]);

  // Laluan #hash (butang kembali pelayar berfungsi)
  useEffect(() => {
    const baca = () => {
      const h = location.hash.slice(1) as View;
      setView(VIEWS.includes(h) && (h !== "log" || peranan === "admin") ? h : "utama");
    };
    baca();
    addEventListener("hashchange", baca);
    return () => removeEventListener("hashchange", baca);
  }, [peranan]);
  const pergi = (v: string) => {
    if (location.hash.slice(1) !== v) location.hash = v;
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const cariPelajar = (q: string) => {
    setCari(q);
    if (q && !["pelajar", "rendah", "menengah"].includes(view)) pergi("pelajar");
  };
  // Sentiasa guna data terkini untuk pelajar yang sedang dibuka
  const bukaTerkini = buka ? (pelajar.find((p) => p.id === buka.id) ?? buka) : null;

  const groups: NavGroup[] = [
    { title: "Utama", items: [{ id: "utama", label: "Papan Pemuka", icon: LayoutDashboard }, { id: "pelajar", label: "Semua Pelajar", icon: Users, badge: pelajar.length || undefined, badgeTone: "amber" }] },
    {
      title: "Keputusan",
      items: [
        { id: "rendah", label: "Sekolah Rendah", icon: BookOpen },
        { id: "menengah", label: "Sekolah Menengah", icon: School },
        { id: "analisis", label: "Analisis", icon: BarChart3 },
      ],
    },
    {
      title: "Data",
      items: [
        { id: "import", label: "Masukkan Data", icon: Upload },
        { id: "format", label: "Format Perkiraan", icon: Settings2 },
        ...(peranan === "admin" ? [{ id: "log", label: "Log Aktiviti", icon: History }] : []),
      ],
    },
  ];

  const footer = (
    <div className="space-y-2">
      {tahunList.length > 0 && (
        <label className="block">
          <span className="mb-1 block px-1 text-[10px] font-semibold tracking-[0.14em] text-white/55 uppercase">Tahun keputusan</span>
          <select value={tahun} onChange={(e) => setTahun(e.target.value)} className="input-sm min-h-11 w-full rounded-2xl bg-white/12 px-3 text-white ring-1 ring-white/15 [&>option]:text-ink">
            {tahunList.map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
      )}
      <div className="flex items-center gap-2 rounded-2xl bg-white/10 px-2 py-2">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-white/90 text-crimson">{peranan === "admin" ? <ShieldCheck size={17} aria-hidden /> : <Globe size={17} aria-hidden />}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-xs font-semibold">{peranan === "admin" ? "Panel Admin" : "Panel Guru"}</span>
          <span className="block truncate text-[10px] text-white/65">{peranan === "admin" ? emel : "Akses terus"}</span>
        </span>
        {onKeluar && (
          <button onClick={onKeluar} aria-label="Log keluar" className="grid h-9 w-9 cursor-pointer place-items-center rounded-xl hover:bg-white/15"><LogOut size={16} aria-hidden /></button>
        )}
      </div>
    </div>
  );

  return (
    <>
      <div className="v6-room" aria-hidden />
      <Splash brand="Akademik Camar" subtitle="Permata Camar" logoSrc={LOGO} />
      <Shell
        brand={{ name: tetapan.namaSistem || "Akademik Camar", sub: peranan === "admin" ? "Panel Admin" : "Panel Guru", logo: LOGO }}
        groups={groups}
        active={view}
        onSelect={pergi}
        onSearch={cariPelajar}
        searchValue={cari}
        searchPlaceholder="Cari pelajar…"
        footer={footer}
        mobileTabs={[
          { id: "utama", label: "Utama", icon: LayoutDashboard },
          { id: "pelajar", label: "Pelajar", icon: Users },
          { id: "analisis", label: "Analisis", icon: BarChart3 },
          { id: "import", label: "Data", icon: Upload },
        ]}
      >
        {status === "ditolak" && (
          <div className="mb-4 rounded-2xl bg-warn-bg px-4 py-3 text-sm text-warn" role="alert">
            <b>Pangkalan data belum dibuka untuk Akademik Camar.</b> Admin perlu menampal rules Firestore blok “AKADEMIK CAMAR” di Firebase Console (projek permata-camar), kemudian muat semula halaman ini.
          </div>
        )}
        {status === "ralat" && <div className="mb-4 rounded-2xl bg-bad-bg px-4 py-3 text-sm text-bad" role="alert">Ralat sambungan: {mesejRalat}</div>}
        {tahunList.length > 1 && (
          <div className="mb-4 flex items-center gap-2 lg:hidden">
            <span className="text-xs font-semibold text-ink-soft">Tahun</span>
            <select value={tahun} onChange={(e) => setTahun(e.target.value)} className={`${inputCls} w-auto`} aria-label="Tahun keputusan">
              {tahunList.map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>
        )}
        <AnimatePresence mode="wait">
          <motion.div key={view} exit={{ opacity: 0, filter: "blur(12px)" }} transition={{ duration: 0.22 }}>
            {view === "utama" && <Utama tahun={tahun} onBuka={setBuka} onPergi={pergi} />}
            {view === "pelajar" && <SenaraiPelajar tahun={tahun} cari={cari} onBuka={setBuka} onTambah={() => setEdit("baru")} />}
            {view === "rendah" && <SenaraiPelajar key="r" tahun={tahun} cari={cari} onBuka={setBuka} onTambah={() => setEdit("baru")} tetapPeringkat="rendah" />}
            {view === "menengah" && <SenaraiPelajar key="m" tahun={tahun} cari={cari} onBuka={setBuka} onTambah={() => setEdit("baru")} tetapPeringkat="menengah" />}
            {view === "analisis" && <Analisis tahun={tahun} />}
            {view === "import" && <ImportView />}
            {view === "format" && <FormatView />}
            {view === "log" && peranan === "admin" && <LogView />}
          </motion.div>
        </AnimatePresence>
      </Shell>
      <ModalKeputusan pelajar={bukaTerkini} onClose={() => setBuka(null)} onEdit={(p) => { setBuka(null); setEdit(p); }} />
      <ModalEdit pelajar={edit} onClose={() => setEdit(null)} />
    </>
  );
}

function LogView() {
  const [log, setLog] = useState<{ id: string; at: number; by: string; tindakan: string; nama: string }[] | null>(null);
  const [ralat, setRalat] = useState("");
  useEffect(() => {
    (async () => {
      try {
        const [{ fbApp, KOL }, F] = await Promise.all([import("@/lib/firebase"), import("firebase/firestore")]);
        const s = await F.getDocs(F.query(F.collection(F.getFirestore(fbApp()), KOL.log), F.orderBy("at", "desc"), F.limit(200)));
        setLog(s.docs.map((d) => ({ id: d.id, ...(d.data() as { at: number; by: string; tindakan: string; nama: string }) })));
      } catch (e) {
        setRalat((e as Error).message);
      }
    })();
  }, []);
  return (
    <Page>
      <PageHeader title="Log" accent="aktiviti" sub="200 perubahan terkini (guru & admin). Log tidak boleh diubah atau dipadam." />
      {ralat && <p className="rounded-2xl bg-bad-bg px-4 py-3 text-sm text-bad">{ralat}</p>}
      <div className="v6-card overflow-hidden p-0">
        <div className="v6-scroll overflow-x-auto">
          <table className="w-full min-w-[36rem] text-sm">
            <thead><tr className="text-left text-xs text-ink-soft"><th className="px-4 py-3">Masa</th><th className="px-2 py-3">Oleh</th><th className="px-2 py-3">Tindakan</th><th className="px-4 py-3">Pelajar</th></tr></thead>
            <tbody>
              {(log ?? []).map((l) => (
                <tr key={l.id} className="border-t border-[rgba(90,40,45,.08)]">
                  <td className="px-4 py-2 whitespace-nowrap tabular-nums">{new Date(l.at).toLocaleString("ms-MY")}</td>
                  <td className="px-2 py-2">{l.by}</td>
                  <td className="px-2 py-2"><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${l.tindakan === "padam" ? "bg-bad-bg text-bad" : "bg-white/70"}`}>{l.tindakan}</span></td>
                  <td className="px-4 py-2">{l.nama}</td>
                </tr>
              ))}
              {log && !log.length && <tr><td colSpan={4} className="px-4 py-8 text-center text-ink-soft">Tiada log.</td></tr>}
              {!log && !ralat && <tr><td colSpan={4} className="px-4 py-8 text-center text-ink-soft">Memuat…</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </Page>
  );
}
