"use client";
/* WEBSITE V6 — cangkerang: sidebar kaca terapung (desktop/TV) + bar atas & tab bawah (telefon/tablet) + tetingkap kaca utama. */
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, Menu, Search, X, type LucideIcon } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

export interface NavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  badge?: string | number;
  badgeTone?: "red" | "amber";
}
export interface NavGroup {
  title: string;
  items: NavItem[];
}

function NavList({ groups, active, onSelect, compact }: { groups: NavGroup[]; active: string; onSelect: (id: string) => void; compact?: boolean }) {
  return (
    <nav className="space-y-4" aria-label="Navigasi utama">
      {groups.map((g) => (
        <div key={g.title}>
          {!compact && <p className="mb-1.5 px-3 text-[10px] font-semibold tracking-[0.14em] text-white/55 uppercase">{g.title}</p>}
          <ul className="space-y-0.5">
            {g.items.map((it) => {
              const on = it.id === active;
              return (
                <li key={it.id}>
                  <button
                    onClick={() => onSelect(it.id)}
                    aria-current={on ? "page" : undefined}
                    title={compact ? it.label : undefined}
                    className={`relative flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-2xl px-3 py-2 text-sm transition-colors ${
                      on ? "text-ink" : "text-white/85 hover:bg-white/10"
                    } ${compact ? "justify-center" : ""}`}
                  >
                    {on && (
                      <motion.span
                        layoutId="v6-nav-pill"
                        className="absolute inset-0 rounded-2xl bg-white shadow-[0_6px_18px_-8px_rgba(40,10,15,.6)]"
                        transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      />
                    )}
                    <it.icon size={17} className="relative shrink-0" aria-hidden />
                    {!compact && <span className="relative truncate font-medium">{it.label}</span>}
                    {it.badge !== undefined && it.badge !== 0 && !compact && (
                      <span
                        className={`relative ml-auto grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[10px] font-bold text-white ${
                          it.badgeTone === "amber" ? "bg-amber-500" : "bg-rose-600"
                        }`}
                      >
                        {it.badge}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function Shell({
  brand,
  groups,
  active,
  onSelect,
  onSearch,
  searchValue,
  searchPlaceholder = "Cari…",
  footer,
  mobileTabs,
  children,
}: {
  brand: { name: string; sub: string; logo?: string };
  groups: NavGroup[];
  active: string;
  onSelect: (id: string) => void;
  onSearch?: (q: string) => void;
  searchValue?: string;
  searchPlaceholder?: string;
  footer?: ReactNode;
  mobileTabs: NavItem[];
  children: ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  useEffect(() => setDrawer(false), [active]);

  // ⌘K / Ctrl+K fokus carian
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        document.getElementById("v6-search")?.focus();
      }
    };
    addEventListener("keydown", h);
    return () => removeEventListener("keydown", h);
  }, []);

  const brandBlock = (compact: boolean) => (
    <div className={`flex items-center gap-3 ${compact ? "justify-center" : ""}`}>
      <span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-xl bg-white/90 shadow">
        {brand.logo ? <img src={brand.logo} alt="" className="h-8 w-8 object-contain" /> : <span className="font-bold text-crimson">{brand.name[0]}</span>}
      </span>
      {!compact && (
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold">{brand.name}</span>
          <span className="block truncate text-[11px] text-white/65">{brand.sub}</span>
        </span>
      )}
    </div>
  );

  const search = (id: string) =>
    onSearch && (
      <label className="flex min-h-11 items-center gap-2 rounded-2xl bg-white/12 px-3 text-white/90 ring-1 ring-white/15 focus-within:ring-white/50">
        <Search size={15} aria-hidden className="shrink-0" />
        <input
          id={id}
          value={searchValue}
          onChange={(e) => onSearch(e.target.value)}
          placeholder={searchPlaceholder}
          className="input-sm min-w-0 flex-1 bg-transparent py-2 placeholder:text-white/55 focus:outline-none"
          aria-label="Cari pelajar"
        />
        <kbd className="hidden rounded-md bg-white/15 px-1.5 text-[10px] lg:inline">⌘K</kbd>
      </label>
    );

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[2400px] gap-4 p-0 lg:p-5 2xl:gap-6 2xl:p-8">
      {/* Sidebar kaca terapung (≥1024px) */}
      <motion.aside
        initial={{ opacity: 0, x: -24, filter: "blur(12px)" }}
        animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
        transition={{ duration: 0.7, delay: 1.35, ease: [0.22, 1, 0.36, 1] }}
        className={`v6-sidebar no-print sticky top-5 hidden h-[calc(100dvh-2.5rem)] shrink-0 flex-col p-3 lg:flex 2xl:top-8 2xl:h-[calc(100dvh-4rem)] ${
          collapsed ? "w-[76px]" : "w-64 2xl:w-72"
        }`}
      >
        <button
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? "Kembangkan sidebar" : "Kecilkan sidebar"}
          className="absolute top-6 -right-3 z-10 grid h-7 w-7 cursor-pointer place-items-center rounded-full bg-white text-ink shadow"
        >
          <ChevronLeft size={15} className={`transition-transform ${collapsed ? "rotate-180" : ""}`} aria-hidden />
        </button>
        <div className="px-1 pt-1">{brandBlock(collapsed)}</div>
        {!collapsed && <div className="mt-4">{search("v6-search")}</div>}
        <div className="v6-scroll mt-5 flex-1 overflow-y-auto pr-0.5">
          <NavList groups={groups} active={active} onSelect={onSelect} compact={collapsed} />
        </div>
        {footer && !collapsed && <div className="mt-3 border-t border-white/15 pt-3">{footer}</div>}
      </motion.aside>

      {/* Bar atas telefon/tablet */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="v6-sidebar no-print safe-t sticky top-0 z-40 flex items-center gap-3 rounded-none px-4 py-2.5 lg:hidden">
          <button onClick={() => setDrawer(true)} aria-label="Buka menu" className="grid h-11 w-11 cursor-pointer place-items-center rounded-xl bg-white/12">
            <Menu size={20} aria-hidden />
          </button>
          <div className="min-w-0 flex-1">{brandBlock(false)}</div>
        </header>

        <motion.main
          initial={{ opacity: 0, scale: 0.97, filter: "blur(18px)" }}
          animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
          transition={{ duration: 0.9, delay: 1.25, ease: [0.22, 1, 0.36, 1] }}
          className="v6-window relative mb-24 min-w-0 flex-1 rounded-none p-4 sm:p-6 lg:mb-0 lg:rounded-[var(--v6-radius-window)] lg:p-8 2xl:p-10"
        >
          {children}
        </motion.main>
      </div>

      {/* Tab bawah (telefon) */}
      <nav className="v6-sidebar no-print safe-b fixed inset-x-3 bottom-3 z-40 flex justify-around px-2 pt-2 lg:hidden" aria-label="Tab utama">
        {mobileTabs.map((t) => {
          const on = t.id === active;
          return (
            <button
              key={t.id}
              onClick={() => onSelect(t.id)}
              aria-current={on ? "page" : undefined}
              className={`relative flex min-h-12 min-w-14 flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-2xl text-[10px] font-medium sm:text-xs ${on ? "text-ink" : "text-white/85"}`}
            >
              {on && <motion.span layoutId="v6-tab-pill" className="absolute inset-0 rounded-2xl bg-white" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
              <t.icon size={19} className="relative" aria-hidden />
              <span className="relative max-w-full truncate px-1">{t.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Laci menu (telefon/tablet) */}
      <AnimatePresence>
        {drawer && (
          <>
            <motion.div
              className="fixed inset-0 z-50 bg-black/40 lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawer(false)}
            />
            <motion.aside
              className="v6-sidebar safe-t safe-b fixed inset-y-0 left-0 z-50 flex w-[min(20rem,86vw)] flex-col rounded-none rounded-r-[1.75rem] p-4 lg:hidden"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 38 }}
              role="dialog"
              aria-label="Menu"
            >
              <div className="flex items-center justify-between">
                {brandBlock(false)}
                <button onClick={() => setDrawer(false)} aria-label="Tutup menu" className="grid h-11 w-11 cursor-pointer place-items-center rounded-xl bg-white/12">
                  <X size={18} aria-hidden />
                </button>
              </div>
              <div className="mt-4">{search("v6-search-m")}</div>
              <div className="v6-scroll mt-5 flex-1 overflow-y-auto">
                <NavList groups={groups} active={active} onSelect={onSelect} />
              </div>
              {footer && <div className="mt-3 border-t border-white/15 pt-3">{footer}</div>}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Kawalan bersegmen (3 months / 6 months / 12 months dalam video). */
export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="v6-glass inline-flex flex-wrap gap-1 p-1">
      {options.map((o) => {
        const on = o.id === value;
        return (
          <button
            key={o.id}
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.id)}
            className={`relative min-h-9 cursor-pointer rounded-full px-3.5 text-xs font-semibold sm:text-sm ${on ? "text-white" : "text-ink-soft hover:text-ink"}`}
          >
            {on && <motion.span layoutId={`seg-${label}`} className="absolute inset-0 rounded-full bg-night" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function PageHeader({ title, accent, sub, actions }: { title: string; accent?: string; sub?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-[1.75rem] leading-tight font-semibold tracking-tight sm:text-4xl">
          {title} {accent && <em className="font-serif font-normal text-crimson">{accent}</em>}
        </h1>
        {sub && <p className="mt-1 text-sm text-ink-soft">{sub}</p>}
      </div>
      {actions && <div className="no-print flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Btn({
  children,
  onClick,
  tone = "glass",
  icon: Icon,
  type = "button",
  disabled,
  label,
}: {
  children?: ReactNode;
  onClick?: () => void;
  tone?: "glass" | "dark" | "crimson" | "danger";
  icon?: LucideIcon;
  type?: "button" | "submit";
  disabled?: boolean;
  label?: string;
}) {
  const cls = {
    glass: "v6-glass text-ink hover:bg-white/90",
    dark: "bg-night text-white hover:bg-black shadow-[0_8px_20px_-10px_rgba(0,0,0,.6)]",
    crimson: "bg-crimson text-white hover:bg-[#7a1532] shadow-[0_8px_20px_-10px_rgba(110,18,48,.7)]",
    danger: "bg-bad-bg text-bad hover:bg-rose-200",
  }[tone];
  return (
    <motion.button
      type={type}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      whileTap={{ scale: 0.97 }}
      className={`inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${cls}`}
    >
      {Icon && <Icon size={16} aria-hidden />}
      {children}
    </motion.button>
  );
}
