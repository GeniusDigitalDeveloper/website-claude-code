"use client";
/* WEBSITE V6 — kad statistik kaca (sama seperti kod dalam video: motion.div whileHover y:-5, glass-card). */
import { motion } from "motion/react";
import type { LucideIcon } from "lucide-react";
import { itemVariants } from "./motion";
import { Scramble } from "./Scramble";
import { Sparkline } from "./charts";

export function StatCard({
  title,
  value,
  sub,
  change,
  icon: Icon,
  spark,
  highlight = false,
  onClick,
}: {
  title: string;
  value: string | number;
  sub?: string;
  change?: { text: string; good: boolean } | null;
  icon: LucideIcon;
  spark?: number[];
  highlight?: boolean;
  onClick?: () => void;
}) {
  const Tag = onClick ? motion.button : motion.div;
  return (
    <Tag
      variants={itemVariants}
      whileHover={{ y: -5 }}
      whileTap={onClick ? { scale: 0.98 } : undefined}
      onClick={onClick}
      className={`${highlight ? "v6-crimson rounded-[var(--v6-radius-card)]" : "v6-card"} flex min-h-40 w-full flex-col p-4 text-left sm:p-5 ${onClick ? "cursor-pointer" : ""}`}
    >
      <div className="flex items-start justify-between">
        <span className={`grid h-9 w-9 place-items-center rounded-full ${highlight ? "bg-white/15" : "bg-white/70"}`}>
          <Icon size={17} aria-hidden className={highlight ? "text-white" : "text-ink"} />
        </span>
        {change && (
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
              highlight ? "bg-white text-crimson" : change.good ? "bg-ok-bg text-ok" : "bg-bad-bg text-bad"
            }`}
          >
            {change.text}
          </span>
        )}
      </div>
      <div className="mt-auto pt-3">
        <div className="text-[1.9rem] leading-none font-semibold tracking-tight">
          <Scramble value={value} />
        </div>
        <div className="mt-2 flex items-end justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{title}</p>
            {sub && <p className={`truncate text-xs ${highlight ? "text-white/75" : "text-ink-soft"}`}>{sub}</p>}
          </div>
          {spark && <Sparkline data={spark} light={highlight} />}
        </div>
      </div>
    </Tag>
  );
}
