"use client";
/**
 * Home sections in the spirit of the big streaming apps, in LUNARA's own look:
 * stations by artist, mixes by kind, things you opened before, favourite / suggested artists (Malaysian
 * first), a pick that changes every day and albums like the songs you play. Everything is YouTube
 * content and every queue keeps to one kind (see lib/radio.ts).
 */
import { Play, Radio } from "lucide-react";
import Link from "next/link";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { type Category, loadContent } from "@/lib/content";
import { kindOf, playFromList, type Kind } from "@/lib/radio";
import type { Artist, Track } from "@/lib/types";
import { useAsync } from "@/lib/useAsync";
import { searchYouTube, youtubeChannel } from "@/lib/yt-search";
import { useLibrary, type OpenedItem } from "@/store/library";
import { toast } from "@/store/toast";
import { AlbumCard, ArtistCircle, Collection, TrackCard, useArtistPicture } from "../music/Cards";
import { Artwork, cx, HScroll, Skeleton } from "../ui";

/** "Semua" (everything) or "Muzik" (songs only: no zikir, selawat or mengaji). */
export const HomeFilterCtx = createContext<"all" | "music">("all");

const useHome = () => useAsync("home", loadContent, 3600_000);
const RELIGIOUS_KINDS = new Set<Kind>(["zikir", "selawat", "mengaji"]);

function RowSkeleton() {
  return (
    <div className="flex gap-4 overflow-hidden">
      {Array.from({ length: 6 }, (_, i) => (
        <Skeleton key={i} className="aspect-square w-36 shrink-0 md:w-44" />
      ))}
    </div>
  );
}

/* ---------- artists ---------- */

function topArtistIds(limit: number) {
  const s = useLibrary.getState();
  const plays = Object.entries(s.artistPlays)
    .filter(([id]) => id.startsWith("ytc:"))
    .sort((a, b) => b[1].count - a[1].count)
    .map(([id, v]) => ({ id, name: v.name }));
  return plays.slice(0, limit);
}

/** Artists for stations / favourites: the listener's own first, then Malaysian artists. */
function useArtistPool(): Artist[] | undefined {
  const { data } = useHome();
  const plays = useLibrary((s) => s.artistPlays);
  const opened = useLibrary((s) => s.opened);
  return useMemo(() => {
    if (!data) return undefined;
    const mine: Artist[] = [];
    for (const a of topArtistIds(12)) mine.push({ id: a.id, name: a.name, picture: data.artists.malay.find((x) => x.id === a.id)?.picture });
    for (const o of Object.values(opened).filter((o) => o.kind === "artist").sort((a, b) => b.count - a.count)) {
      if (!mine.some((m) => m.id === o.id)) mine.push({ id: o.id, name: o.title, picture: o.cover });
    }
    const seen = new Set(mine.map((m) => m.id));
    return [...mine, ...data.artists.malay.filter((a) => !seen.has(a.id))];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, plays, opened]);
}

const HUES = [190, 330, 45, 270, 150, 10, 220, 300];

async function playStation(a: Artist) {
  try {
    const c = await youtubeChannel(a.id);
    if (!c.tracks.length) return toast("Stesen ini belum ada lagu.");
    toast(`Stesen ${c.artist.name}`);
    await playFromList(c.tracks, 0);
  } catch (e) {
    toast((e as Error).message);
  }
}

function StationPicture({ a }: { a: Artist }) {
  const picture = useArtistPicture(a);
  return <Artwork src={picture} alt="" className="absolute inset-x-[18%] top-[18%] aspect-square w-[64%] shadow-xl ring-4 ring-white/25 transition-transform duration-300 group-hover:scale-105" rounded="rounded-full" />;
}

export function Stations() {
  const pool = useArtistPool();
  if (!pool) return <RowSkeleton />;
  const list = pool.slice(0, 12);
  return (
    <HScroll>
      {list.map((a, i) => {
        const others = list.filter((x) => x.id !== a.id).slice(i % 3, (i % 3) + 2).map((x) => x.name);
        return (
          <button key={a.id} type="button" onClick={() => playStation(a)} className="group w-40 shrink-0 cursor-pointer snap-start text-left md:w-48" aria-label={`Main stesen ${a.name}`}>
            <div className="relative aspect-square overflow-hidden rounded-[var(--radius)] p-3 shadow-[var(--shadow)]" style={{ background: `linear-gradient(150deg, hsl(${HUES[i % HUES.length]} 75% 62%), hsl(${HUES[(i + 3) % HUES.length]} 70% 45%))` }}>
              <span className="flex items-center gap-1 text-[10px] font-bold tracking-widest text-white/90 uppercase">
                <Radio className="h-3 w-3" /> Radio
              </span>
              <StationPicture a={a} />
              <p translate="no" className="absolute right-3 bottom-2.5 left-3 truncate font-display text-base font-extrabold text-white drop-shadow">{a.name}</p>
            </div>
            <p className="mt-2 line-clamp-2 px-0.5 text-xs text-muted">Bersama {others.join(", ") || "artis serupa"}</p>
          </button>
        );
      })}
    </HScroll>
  );
}

export function FavouriteArtists() {
  const pool = useArtistPool();
  if (!pool) return <RowSkeleton />;
  return <HScroll>{pool.slice(0, 14).map((a) => <ArtistCircle key={a.id} a={a} />)}</HScroll>;
}

export function SuggestedArtists() {
  const { data } = useHome();
  const plays = useLibrary((s) => s.artistPlays);
  if (!data) return <RowSkeleton />;
  const list = [...data.artists.malay.filter((a) => !plays[a.id]), ...data.artists.english.slice(0, 2)];
  return <HScroll>{list.map((a) => <ArtistCircle key={a.id} a={a} />)}</HScroll>;
}

/* ---------- mixes by kind ---------- */

const MIXES: { kind: Exclude<Kind, null | "ai-rock">; name: string; lists: Category[]; query?: string; hue: number }[] = [
  { kind: "jiwang", name: "Mix Jiwang", lists: ["jiwang"], hue: 340 },
  { kind: "rock", name: "Mix Rock Kapak", lists: ["rock"], hue: 20 },
  { kind: "nasyid", name: "Mix Nasyid", lists: ["nasyid"], hue: 160 },
  { kind: "ai", name: "Mix AI Cover", lists: ["ai"], hue: 265 },
  { kind: "zikir", name: "Mix Zikir", lists: ["zikir"], query: "zikir merdu", hue: 200 },
  { kind: "selawat", name: "Mix Selawat", lists: ["zikir"], query: "selawat merdu", hue: 45 },
  { kind: "mengaji", name: "Mix Mengaji", lists: [], query: "bacaan al quran merdu", hue: 120 },
];

async function mixTracks(m: (typeof MIXES)[number]) {
  const home = await loadContent();
  let list: Track[] = m.lists.flatMap((c) => home.tracks[c]).filter((t) => kindOf(t) === m.kind || (m.kind === "ai" && kindOf(t) === "ai-rock"));
  if (list.length < 12 && m.query) list = [...list, ...(await searchYouTube(m.query).catch(() => ({ tracks: [] as Track[] }))).tracks.filter((t) => kindOf(t) === m.kind)];
  const seen = new Set<string>();
  return list.filter((t) => !seen.has(t.id) && seen.add(t.id));
}

function MixCard({ m }: { m: (typeof MIXES)[number] }) {
  const { data } = useAsync(`mix:${m.kind}`, () => mixTracks(m), 3600_000);
  const covers = (data ?? []).slice(0, 4).map((t) => t.artwork);
  const artists = [...new Set((data ?? []).map((t) => t.artist))].slice(0, 3).join(", ");
  return (
    <button type="button" onClick={() => data?.length && playFromList(data, 0)} disabled={!data?.length} className="group w-40 shrink-0 cursor-pointer snap-start text-left disabled:cursor-wait md:w-48" aria-label={`Main ${m.name}`}>
      <div className="relative aspect-square overflow-hidden rounded-[var(--radius)] shadow-[var(--shadow)]">
        <div className="grid h-full w-full grid-cols-2 grid-rows-2">
          {[0, 1, 2, 3].map((i) => (covers[i] ? <Artwork key={i} src={covers[i]} alt="" className="h-full w-full" rounded="rounded-none" /> : <div key={i} style={{ background: `hsl(${m.hue} 60% ${45 + i * 6}%)` }} />))}
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
        <span className="absolute top-0 left-3 h-1.5 w-12 rounded-b-full" style={{ background: `hsl(${m.hue} 85% 60%)` }} />
        <p className="absolute right-3 bottom-2.5 left-3 font-display text-lg font-extrabold text-white drop-shadow">{m.name}</p>
        <span className="btn-luxe absolute top-3 right-3 grid h-10 w-10 place-items-center rounded-full opacity-0 shadow-xl transition group-hover:opacity-100 [@media(hover:none)]:opacity-100">
          <Play className="ml-0.5 h-4 w-4 fill-current" />
        </span>
      </div>
      <p translate="no" className="mt-2 line-clamp-2 px-0.5 text-xs text-muted">{artists || "…"}</p>
    </button>
  );
}

export function TopMixes() {
  const filter = useContext(HomeFilterCtx);
  const plays = useLibrary((s) => s.recent);
  // the kinds the listener plays most come first
  const order = useMemo(() => {
    const score: Record<string, number> = {};
    for (const t of plays.slice(0, 50)) {
      const k = kindOf(t);
      if (k) score[k === "ai-rock" ? "ai" : k] = (score[k === "ai-rock" ? "ai" : k] ?? 0) + 1;
    }
    return [...MIXES].filter((m) => filter === "all" || !RELIGIOUS_KINDS.has(m.kind)).sort((a, b) => (score[b.kind] ?? 0) - (score[a.kind] ?? 0));
  }, [plays, filter]);
  return (
    <HScroll>
      {order.map((m) => (
        <MixCard key={m.kind} m={m} />
      ))}
    </HScroll>
  );
}

/* ---------- things opened before ---------- */

const hrefOf = (o: OpenedItem) => (o.kind === "album" ? `/album?id=${o.id}` : o.kind === "artist" ? `/artist?id=${o.id}` : `/playlist?id=${o.id}`);
const KIND_LABEL: Record<OpenedItem["kind"], string> = { album: "Album", artist: "Artis", playlist: "Playlist" };

function OpenedCard({ o }: { o: OpenedItem }) {
  return (
    <Link href={hrefOf(o)} className="group block w-36 shrink-0 snap-start rounded-[var(--radius)] p-2.5 transition-colors hover:bg-card-hover md:w-44">
      <Artwork src={o.cover} alt="" className="aspect-square w-full shadow-[var(--shadow)]" rounded={o.kind === "artist" ? "rounded-full" : undefined} />
      <p translate="no" className="mt-2.5 truncate text-sm font-semibold">{o.title}</p>
      <p className="mt-0.5 truncate text-xs text-muted">{KIND_LABEL[o.kind]}{o.sub && o.sub !== "Artis" ? ` · ${o.sub}` : ""}</p>
    </Link>
  );
}

export function JumpBackIn() {
  const opened = useLibrary((s) => s.opened);
  const list = Object.values(opened).sort((a, b) => b.at - a.at).slice(0, 16);
  if (!list.length) return <p className="text-sm text-muted">Album, artis dan playlist yang anda buka akan muncul di sini.</p>;
  return <HScroll>{list.map((o) => <OpenedCard key={`${o.kind}:${o.id}`} o={o} />)}</HScroll>;
}

/** The most opened albums / artists / playlists (for the tiles at the top of Home). */
export function useMostOpened(n: number) {
  const opened = useLibrary((s) => s.opened);
  return useMemo(() => Object.values(opened).sort((a, b) => b.count - a.count || b.at - a.at).slice(0, n), [opened, n]);
}

export function OpenedTile({ o }: { o: OpenedItem }) {
  return (
    <Link href={hrefOf(o)} className="chip-glass group flex items-center gap-3 overflow-hidden rounded-2xl pr-2 text-left transition hover:bg-card-hover">
      <Artwork src={o.cover} alt="" className="h-14 w-14 shrink-0" rounded={o.kind === "artist" ? "rounded-full" : "rounded-none"} />
      <span translate="no" className="line-clamp-2 min-w-0 text-xs font-semibold md:text-sm">{o.title}</span>
    </Link>
  );
}

/* ---------- a pick that changes every day ---------- */

function seeded(seed: number) {
  let x = seed % 2147483647 || 1;
  return () => (x = (x * 16807) % 2147483647) / 2147483647;
}

export function RecommendedToday({ kind }: { kind: "row" | "grid" | "list" | "hero" | "circles" }) {
  const { data } = useHome();
  const filter = useContext(HomeFilterCtx);
  const [day, setDay] = useState(0);
  useEffect(() => setDay(Math.floor((Date.now() - new Date().getTimezoneOffset() * 60_000) / 86_400_000)), []);
  const list = useMemo(() => {
    if (!data || !day) return [] as Track[];
    const rnd = seeded(day * 7919);
    const cats: Category[] = filter === "all" ? ["jiwang", "nasyid", "rock", "ai", "zikir"] : ["jiwang", "nasyid", "rock", "ai"];
    // a few from each kind, chosen afresh every day
    const out: Track[] = [];
    for (const c of cats) {
      const pool = [...data.tracks[c]];
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(rnd() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      out.push(...pool.slice(0, 4));
    }
    return out;
  }, [data, day, filter]);
  if (!list.length) return <RowSkeleton />;
  const cards = list.map((t, i) => <TrackCard key={`${t.id}-${i}`} t={t} list={list} i={i} grid={kind === "grid"} smart />);
  return kind === "grid" ? <Collection kind="grid">{cards}</Collection> : <HScroll>{cards}</HScroll>;
}

/* ---------- albums like the songs you play ---------- */

export function AlbumsYouLike({ kind }: { kind: "row" | "grid" | "list" | "hero" | "circles" }) {
  const { data } = useHome();
  const opened = useLibrary((s) => s.opened);
  if (!data) return <RowSkeleton />;
  const mineAlbums = Object.values(opened)
    .filter((o) => o.kind === "album")
    .sort((a, b) => b.count - a.count)
    .map((o) => ({ id: o.id, title: o.title, artist: o.sub ?? "", cover: o.cover }));
  const seen = new Set(mineAlbums.map((a) => a.id));
  const list = [...mineAlbums, ...data.albums.malay.filter((a) => !seen.has(a.id))];
  if (!list.length) return <p className="text-sm text-muted">Belum ada album.</p>;
  const cards = list.map((a) => <AlbumCard key={a.id} a={a} grid={kind === "grid"} />);
  return kind === "grid" ? <Collection kind="grid">{cards}</Collection> : <HScroll>{cards}</HScroll>;
}


/* ---------- Daily Mix card: a collage of the artist and their songs ---------- */

export function DailyMixCard({ a, i, wide, onPlay }: { a: Artist; i: number; wide?: boolean; onPlay: () => void }) {
  const picture = useArtistPicture(a);
  const recent = useLibrary((s) => s.recent);
  const favs = useLibrary((s) => s.favourites);
  const { data: home } = useHome();
  const covers = useMemo(() => {
    const mine = [...recent, ...favs].filter((t) => t.artistId === a.id || t.artist === a.name);
    const more = home ? Object.values(home.tracks).flat().filter((t) => t.artistId === a.id || t.artist === a.name) : [];
    const seen = new Set<string>();
    return [...mine, ...more].map((t) => t.artwork).filter((u): u is string => !!u && !seen.has(u) && !!seen.add(u)).slice(0, 3);
  }, [recent, favs, home, a.id, a.name]);
  const tiles = [picture, ...covers];
  return (
    <button type="button" onClick={onPlay} className={cx("group relative shrink-0 cursor-pointer text-left", wide ? "" : "w-40 md:w-52")} aria-label={`Main Daily Mix ${i + 1}: ${a.name}`}>
      <div className="relative aspect-square overflow-hidden rounded-[var(--radius)] shadow-[var(--shadow)]">
        <div className="grid h-full w-full grid-cols-2 grid-rows-2">
          {[0, 1, 2, 3].map((k) =>
            tiles[k] ? (
              <Artwork key={k} src={tiles[k]} alt="" className="h-full w-full" rounded="rounded-none" />
            ) : (
              <div key={k} style={{ background: `linear-gradient(150deg, hsl(${HUES[(i + k) % HUES.length]} 70% 58%), hsl(${HUES[(i + k + 3) % HUES.length]} 65% 42%))` }} />
            ),
          )}
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/5 to-transparent" />
        <p className="absolute right-3 bottom-2.5 left-3 font-display text-lg font-extrabold text-white drop-shadow">Daily Mix {i + 1}</p>
      </div>
      <p translate="no" className="mt-2 truncate px-1 text-xs text-muted">{a.name} &amp; lagi</p>
    </button>
  );
}
