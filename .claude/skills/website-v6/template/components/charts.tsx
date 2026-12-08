"use client";
/* WEBSITE V6 — carta animasi: cincin kemajuan, sparkline, bar bertindan (belang), bar mendatar, donut, garis. */
import { motion } from "motion/react";
import type { ReactNode } from "react";

const EASE = [0.22, 1, 0.36, 1] as const;

export function ProgressRing({
  value,
  size = 150,
  stroke = 9,
  label,
  sub,
  orbit,
  light = true,
}: {
  value: number; // 0-100
  size?: number;
  stroke?: number;
  label?: ReactNode;
  sub?: string;
  orbit?: ReactNode[]; // cth avatar yang mengorbit cincin
  light?: boolean;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={light ? "rgba(255,255,255,.18)" : "rgba(90,40,45,.12)"} strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={light ? "#fff" : "#8e1b3a"}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c - (v / 100) * c }}
          transition={{ duration: 1.4, ease: EASE, delay: 0.2 }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <div className="text-2xl font-semibold tabular-nums">{label}</div>
          {sub && <div className="text-[11px] opacity-75">{sub}</div>}
        </div>
      </div>
      {orbit && orbit.length > 0 && (
        <motion.div
          className="pointer-events-none absolute inset-0"
          initial={{ rotate: -40, opacity: 0 }}
          animate={{ rotate: 0, opacity: 1 }}
          transition={{ duration: 1.2, ease: EASE, delay: 0.3 }}
        >
          {orbit.map((node, i) => {
            const a = (i / orbit.length) * Math.PI * 2 - Math.PI / 2;
            const R = size / 2 + 4;
            return (
              <div
                key={i}
                className="absolute"
                style={{ left: size / 2 + Math.cos(a) * R, top: size / 2 + Math.sin(a) * R, transform: "translate(-50%,-50%)" }}
              >
                {node}
              </div>
            );
          })}
        </motion.div>
      )}
    </div>
  );
}

export function Sparkline({ data, light = false, w = 80, h = 28 }: { data: number[]; light?: boolean; w?: number; h?: number }) {
  if (data.length < 2) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const pts = data.map((d, i) => [(i / (data.length - 1)) * w, h - ((d - min) / (max - min || 1)) * (h - 4) - 2]);
  const dPath = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
  return (
    <svg width={w} height={h} aria-hidden>
      <motion.path
        d={dPath}
        fill="none"
        stroke={light ? "#fff" : "#8e1b3a"}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.1, ease: EASE, delay: 0.3 }}
      />
    </svg>
  );
}

/** Bar bertindan: bahagian bawah gelap + bahagian atas belang merah (Revenue chart dalam video). */
export function StackedBars({
  data,
  max,
  height = 220,
  legend,
}: {
  data: { label: string; bawah: number; atas: number; tip?: string }[];
  max?: number;
  height?: number;
  legend?: [string, string];
}) {
  const top = max ?? Math.max(1, ...data.map((d) => d.bawah + d.atas));
  return (
    <div>
      {legend && (
        <div className="mb-3 flex gap-4 text-xs text-ink-soft">
          <span className="flex items-center gap-1.5"><i className="v6-hatch inline-block h-2.5 w-2.5 rounded-full" />{legend[0]}</span>
          <span className="flex items-center gap-1.5"><i className="inline-block h-2.5 w-2.5 rounded-full bg-night" />{legend[1]}</span>
        </div>
      )}
      <div className="flex items-end justify-between gap-2 sm:gap-4" style={{ height }}>
        {data.map((d, i) => {
          const hAtas = (d.atas / top) * (height - 26);
          const hBawah = (d.bawah / top) * (height - 26);
          return (
            <div key={d.label} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1" title={d.tip}>
              <motion.div
                className="v6-hatch w-full max-w-12 origin-bottom rounded-xl"
                style={{ height: Math.max(hAtas, 2) }}
                initial={{ scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{ duration: 0.8, ease: EASE, delay: 0.25 + i * 0.07 }}
              />
              <motion.div
                className="w-full max-w-12 origin-bottom rounded-xl bg-night"
                style={{ height: Math.max(hBawah, 2) }}
                initial={{ scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{ duration: 0.8, ease: EASE, delay: 0.15 + i * 0.07 }}
              />
              <span className="mt-1 w-full truncate text-center text-[11px] text-ink-soft">{d.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Senarai bar mendatar beranimasi (Billed by client dalam video). */
export function HBarList({ data, max, format = (n: number) => String(n) }: { data: { label: string; value: number; color: string; badge?: ReactNode }[]; max?: number; format?: (n: number) => string }) {
  const top = max ?? Math.max(1, ...data.map((d) => d.value));
  return (
    <ul className="space-y-3">
      {data.map((d, i) => (
        <li key={d.label} className="grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3 text-sm sm:grid-cols-[minmax(0,11rem)_1fr_auto]">
          <span className="flex min-w-0 items-center gap-2">
            {d.badge}
            <span className="truncate">{d.label}</span>
          </span>
          <span className="h-2.5 overflow-hidden rounded-full bg-[rgba(90,40,45,.1)]">
            <motion.span
              className="block h-full origin-left rounded-full"
              style={{ width: `${(d.value / top) * 100}%`, background: d.color }}
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.9, ease: EASE, delay: 0.2 + i * 0.06 }}
            />
          </span>
          <span className="w-12 text-right font-semibold tabular-nums">{format(d.value)}</span>
        </li>
      ))}
    </ul>
  );
}

/** Donut bersegmen beranimasi (Share of revenue dalam video). */
export function Donut({ data, size = 170, stroke = 18, center }: { data: { label: string; value: number; color: string }[]; size?: number; stroke?: number; center?: ReactNode }) {
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const gap = data.filter((d) => d.value > 0).length > 1 ? 6 : 0;
  let acc = 0;
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        {data.map((d, i) => {
          const len = Math.max(0, (d.value / total) * c - gap);
          const off = acc;
          acc += (d.value / total) * c;
          if (d.value <= 0) return null;
          return (
            <motion.circle
              key={d.label}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={d.color}
              strokeWidth={stroke}
              strokeDasharray={`${len} ${c}`}
              strokeDashoffset={-off}
              initial={{ opacity: 0, pathLength: 0 }}
              animate={{ opacity: 1, pathLength: 1 }}
              transition={{ duration: 0.9, ease: EASE, delay: 0.2 + i * 0.1 }}
            />
          );
        })}
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{center}</div>
    </div>
  );
}

/** Graf garis beranimasi (perkembangan tahun ke tahun). Paksi Y kiri, tahun di bawah. */
export function LineChart({
  labels,
  series,
  min = 0,
  max = 100,
  height = 240,
  yTicks = [0, 20, 40, 60, 80, 100],
  ySuffix = "",
}: {
  labels: string[];
  series: { name: string; color: string; data: (number | null)[]; width?: number; dashed?: boolean }[];
  min?: number;
  max?: number;
  height?: number;
  yTicks?: number[];
  ySuffix?: string;
}) {
  const W = 640;
  const H = height;
  const L = 40;
  const R = 16;
  const T = 14;
  const B = 30;
  const x = (i: number) => (labels.length === 1 ? (L + W - R) / 2 : L + (i / (labels.length - 1)) * (W - L - R));
  const y = (v: number) => T + (1 - (v - min) / (max - min || 1)) * (H - T - B);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`Graf: ${series.map((s) => s.name).join(", ")}`}>
      {yTicks.map((t) => (
        <g key={t}>
          <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="rgba(90,40,45,.12)" strokeDasharray="3 5" />
          <text x={L - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#5b4044">{t}{ySuffix}</text>
        </g>
      ))}
      {labels.map((lb, i) => (
        <text key={lb} x={x(i)} y={H - 8} textAnchor="middle" fontSize="12" fontWeight="600" fill="#2a1719">{lb}</text>
      ))}
      {series.map((s, si) => {
        const pts = s.data.map((v, i) => (v === null ? null : ([x(i), y(v)] as const)));
        const seg = pts.filter(Boolean) as (readonly [number, number])[];
        if (!seg.length) return null;
        const d = seg.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
        return (
          <g key={s.name}>
            <motion.path
              d={d}
              fill="none"
              stroke={s.color}
              strokeWidth={s.width ?? 3}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={s.dashed ? "6 6" : undefined}
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 1.2, ease: EASE, delay: 0.2 + si * 0.08 }}
            />
            {seg.map((p, i) => (
              <motion.circle
                key={i}
                cx={p[0]}
                cy={p[1]}
                r={(s.width ?? 3) + 2}
                fill="#fff"
                stroke={s.color}
                strokeWidth={2.5}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.5 + i * 0.15 + si * 0.08, type: "spring", stiffness: 320, damping: 18 }}
              />
            ))}
          </g>
        );
      })}
    </svg>
  );
}
