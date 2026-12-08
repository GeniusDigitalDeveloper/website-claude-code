"use client";
/* WEBSITE V6 — skrin pembuka: gelap, logo, nama berjarak lebar, bar kemajuan, keluar dengan zum + kabur. */
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";

export function Splash({
  brand,
  subtitle,
  logoSrc,
  ms = 1500,
}: {
  brand: string;
  subtitle?: string;
  logoSrc?: string;
  ms?: number;
}) {
  const [show, setShow] = useState(true);
  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = setTimeout(() => setShow(false), reduce ? 200 : ms);
    return () => clearTimeout(t);
  }, [ms]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="splash"
          className="fixed inset-0 z-[100] grid place-items-center bg-[#140c0d]"
          exit={{ opacity: 0, scale: 1.08, filter: "blur(18px)" }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          aria-hidden
        >
          <div className="absolute inset-0 bg-[radial-gradient(40%_35%_at_50%_50%,rgba(142,27,58,0.35),transparent_70%)]" />
          <motion.div
            className="relative flex flex-col items-center"
            initial={{ opacity: 0, y: 8, filter: "blur(8px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.6 }}
          >
            {logoSrc && (
              <motion.img
                src={logoSrc}
                alt=""
                className="mb-4 h-16 w-16 object-contain drop-shadow-[0_6px_18px_rgba(176,48,79,0.55)]"
                animate={{ scale: [1, 1.06, 1] }}
                transition={{ duration: 1.4, repeat: Infinity }}
              />
            )}
            <p className="text-lg font-semibold tracking-[0.45em] text-white/90 uppercase">{brand}</p>
            {subtitle && <p className="mt-2 text-[11px] tracking-[0.3em] text-white/45 uppercase">{subtitle}</p>}
            <div className="mt-5 h-[3px] w-28 overflow-hidden rounded-full bg-white/10">
              <motion.div
                className="h-full origin-left rounded-full bg-gradient-to-r from-[#b0304f] to-white/80"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: ms / 1000 - 0.2, ease: "easeInOut" }}
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
