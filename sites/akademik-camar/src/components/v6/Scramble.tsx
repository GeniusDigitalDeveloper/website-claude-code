"use client";
/* WEBSITE V6 — nombor "scramble": digit berpusing rawak kemudian mendarat kiri→kanan (seperti kad stat dalam video). */
import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";

const DIGIT = "0123456789";

export function Scramble({ value, duration = 900, className = "" }: { value: string | number; duration?: number; className?: string }) {
  const target = String(value);
  const reduce = useReducedMotion();
  const [text, setText] = useState(target);
  const raf = useRef(0);

  useEffect(() => {
    if (reduce) {
      setText(target);
      return;
    }
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const settled = Math.floor(p * target.length);
      let out = "";
      for (let i = 0; i < target.length; i++) {
        const ch = target[i];
        out += i < settled || !/\d/.test(ch) ? ch : DIGIT[Math.floor(Math.random() * 10)];
      }
      setText(out);
      if (p < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [target, duration, reduce]);

  return (
    <span className={`tabular-nums ${className}`} aria-label={target}>
      <span aria-hidden>{text}</span>
    </span>
  );
}
