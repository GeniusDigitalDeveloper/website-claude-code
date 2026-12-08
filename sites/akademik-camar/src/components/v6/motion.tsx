"use client";
/* WEBSITE V6 — primitif animasi (motion/react). Hanya transform/opacity/filter. */
import { motion, type Variants } from "motion/react";
import type { ReactNode } from "react";

export const EASE = [0.22, 1, 0.36, 1] as const;

/** Transisi halaman: kabur keluar → kabur masuk (seperti video, tukar Dashboard → Analytics → Clients). */
export const pageVariants: Variants = {
  initial: { opacity: 0, filter: "blur(14px)", y: 10 },
  enter: { opacity: 1, filter: "blur(0px)", y: 0, transition: { duration: 0.55, ease: EASE, staggerChildren: 0.06, delayChildren: 0.05 } },
  exit: { opacity: 0, filter: "blur(12px)", transition: { duration: 0.22, ease: "easeIn" } },
};

export const itemVariants: Variants = {
  initial: { opacity: 0, filter: "blur(10px)", y: 14, scale: 0.985 },
  enter: { opacity: 1, filter: "blur(0px)", y: 0, scale: 1, transition: { duration: 0.6, ease: EASE } },
  exit: { opacity: 0 },
};

export function Page({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <motion.div variants={pageVariants} initial="initial" animate="enter" exit="exit" className={className}>
      {children}
    </motion.div>
  );
}

export function Item({ children, className = "", lift = false }: { children: ReactNode; className?: string; lift?: boolean }) {
  return (
    <motion.div variants={itemVariants} whileHover={lift ? { y: -5 } : undefined} className={className}>
      {children}
    </motion.div>
  );
}
