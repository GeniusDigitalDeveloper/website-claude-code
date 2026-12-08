# Contoh halaman V6 minimum (src/app/page.tsx)

```tsx
"use client";
import { AnimatePresence, motion } from "motion/react";
import { BarChart3, LayoutGrid, Users, Wallet } from "lucide-react";
import { useState } from "react";
import { Shell, PageHeader, Btn } from "@/components/v6/Shell";
import { Page, Item } from "@/components/v6/motion";
import { Splash } from "@/components/v6/Splash";
import { StatCard } from "@/components/v6/StatCard";
import { ProgressRing } from "@/components/v6/charts";

const NAV = [
  { title: "Utama", items: [{ id: "utama", label: "Papan Pemuka", icon: LayoutGrid }, { id: "analisis", label: "Analisis", icon: BarChart3 }] },
  { title: "Urus", items: [{ id: "pelanggan", label: "Pelanggan", icon: Users }, { id: "kewangan", label: "Kewangan", icon: Wallet }] },
];

export default function Home() {
  const [view, setView] = useState("utama");
  return (
    <>
      <div className="v6-room" aria-hidden />
      <Splash brand="Studio Anda" subtitle="Ruang kerja" />
      <Shell brand={{ name: "Studio Anda", sub: "Ruang kerja" }} groups={NAV} active={view} onSelect={setView} mobileTabs={NAV.flatMap((g) => g.items)}>
        <AnimatePresence mode="wait">
          <motion.div key={view} exit={{ opacity: 0, filter: "blur(12px)" }}>
            <Page>
              <PageHeader title="Selamat petang," accent="Ustaz" sub="Ringkasan minggu ini" actions={<Btn tone="dark">Tambah</Btn>} />
              <div className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
                <Item className="v6-crimson rounded-[var(--v6-radius-card)] p-6">
                  <h2 className="text-3xl font-semibold">Minggu yang <em className="font-serif">besar</em> menanti</h2>
                  <ProgressRing value={72} label="siap" />
                </Item>
                <Item className="v6-card p-5">Kalendar / senarai</Item>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
                <StatCard icon={Users} title="Pelanggan aktif" value={128} sub="+12 minggu ini" change={{ text: "+8%", good: true }} spark={[3, 5, 4, 7, 6, 9]} />
              </div>
            </Page>
          </motion.div>
        </AnimatePresence>
      </Shell>
    </>
  );
}
```

Semak prop sebenar dalam `components/*.tsx` sebelum guna (cth. `ProgressRing`, `Btn`).
