"use client";
/**
 * Queue by kind. The song the listener picked plays first, then ONLY songs of the same kind follow, in order
 * (no shuffling): jiwang → jiwang, rock → rock, nasyid → nasyid, zikir → zikir, selawat → selawat,
 * mengaji → mengaji, AI cover → AI cover. Never other versions of the same song, never English or other
 * styles mixed in. A song of no recognised kind is followed only by songs of the same artist.
 */
import { type Category, loadContent } from "./content";
import type { Track } from "./types";
import { searchYouTube, youtubeChannel } from "./yt-search";
import { musicOnly } from "./music-filter";
import { usePlayer } from "@/store/player";

export type Kind = "ai-rock" | "ai" | "mengaji" | "selawat" | "zikir" | "nasyid" | "rock" | "jiwang" | null;

/** Built-in lists (no quota) and free searches used to find more songs of each kind. */
const POOL: Record<Exclude<Kind, null>, { lists: Category[]; queries: string[] }> = {
  "ai-rock": { lists: ["ai"], queries: ["slow rock malaysia ai cover"] },
  ai: { lists: ["ai"], queries: ["lagu melayu ai cover"] },
  mengaji: { lists: ["zikir"], queries: ["bacaan al quran merdu", "surah merdu"] },
  selawat: { lists: ["zikir"], queries: ["selawat merdu", "selawat nabi"] },
  zikir: { lists: ["zikir"], queries: ["zikir merdu", "zikir munajat"] },
  nasyid: { lists: ["nasyid"], queries: ["nasyid malaysia", "nasyid raihan hijjaz unic"] },
  rock: { lists: ["rock"], queries: ["rock kapak 90an", "slow rock malaysia 90an"] },
  jiwang: { lists: ["jiwang"], queries: ["lagu jiwang melayu", "lagu jiwang 90an"] },
};

const ROCK_NAMES =
  /slow ?rock|rock kapak|rock 8|rock 9|80an|90an|iklim|saleem|\bsearch\b|wings|ekamatra|xpdc|lefthanded|\bbpr\b|\bslam\b|exists|\bspring\b|umbrella|febians|\bscreen\b|lestari|\bamuk\b|\bscan\b|new boyz|hattan|\bamy\b|\bmay\b|\baxl\b|\bstings\b|\bvoice\b|rock legend|rock malaysia/;

export function kindOf(t: Track): Kind {
  const s = `${t.title} ${t.artist} ${t.album ?? ""}`.toLowerCase();
  const ai = /\bai\b|a\.i\.|ai cover|cover ai/.test(s);
  if (/quran|qur'an|surah|surat\s|tilawah|mengaji|murottal|murattal|qira'?at|\byasin\b|yaseen|ayat kursi|ayatul kursi|juz\s?\d|tarannum|hafazan/.test(s)) return "mengaji";
  if (/selawat|salawat|sholawat|shalawat|solawat|burdah|marhaban|qasidah|ya rasulullah|ya nabi|thibbil qulub|tibbil qulub/.test(s)) return "selawat";
  if (/zikir|zikr|dzikir|munajat|asmaul|asma'?ul|istighfar|astaghfirullah|tahlil|tahmid|la ilaha|lailaha|subhanallah|hasbi rabbi/.test(s)) return "zikir";
  if (/nasyid|nasheed|raihan|hijjaz|rabbani|inteam|in-team|\bunic\b|mirwana|far east|devotees|nowseeheart|saujana|brothers/.test(s)) return ai ? "ai" : "nasyid";
  const rock = ROCK_NAMES.test(s);
  if (ai) return rock ? "ai-rock" : "ai";
  if (rock) return "rock";
  if (/jiwang|balada|ballad|cinta|rindu|kekasih|kasih|hati|patah|luka|sayang|perpisahan|kenangan/.test(s)) return "jiwang";
  return null;
}

/** AI and AI-rock covers go together; every other kind only with itself. */
export const sameKind = (a: Kind, b: Kind) => a !== null && (a === b || (a.startsWith("ai") && b !== null && b.startsWith("ai")));

/** The core song name, so other versions of the same song can be left out. */
function base(title: string) {
  return title
    .toLowerCase()
    .split(/\s[-–—|]\s|\(|\[|\|/)[0]
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const COMPILATION = /kumpulan|full album|\balbum\b|top \d+|top twenty|nonstop|non stop|compilation|playlist|koleksi|lagu-lagu|lagu lagu|medley|\bmix\b/i;

/** One version of each song, no compilations; keeps the given order. */
function distinct(seed: Track, list: Track[], max = 40, perArtist = 4) {
  const b = base(seed.title);
  const count: Record<string, number> = {};
  const seen = new Set<string>([b]);
  const ids = new Set<string>([seed.id]);
  const out: Track[] = [];
  for (const t of list) {
    const k = base(t.title);
    if (ids.has(t.id) || !k || seen.has(k) || (b.length > 3 && t.title.toLowerCase().includes(b))) continue;
    if (COMPILATION.test(t.title)) continue;
    const a = t.artist.toLowerCase();
    if ((count[a] ?? 0) >= perArtist) continue;
    count[a] = (count[a] ?? 0) + 1;
    seen.add(k);
    ids.add(t.id);
    out.push(t);
    if (out.length >= max) break;
  }
  return out;
}

/** More songs of exactly the same kind as `seed` (or of the same artist when its kind is unknown), in order. */
export async function similar(seed: Track): Promise<Track[]> {
  const kind = kindOf(seed);
  const pool: Track[] = [];
  if (kind) {
    const home = await loadContent().catch(() => null);
    if (home) for (const c of POOL[kind].lists) pool.push(...home.tracks[c]);
    if (seed.artistId?.startsWith("ytc:")) pool.push(...(await youtubeChannel(seed.artistId).catch(() => ({ tracks: [] as Track[] }))).tracks);
    for (const q of POOL[kind].queries) {
      if (pool.filter((t) => sameKind(kindOf(t), kind)).length >= 40) break;
      pool.push(...(await searchYouTube(q).catch(() => ({ tracks: [] as Track[] }))).tracks);
    }
    return distinct(seed, musicOnly(pool.filter((t) => t.playable && sameKind(kindOf(t), kind))));
  }
  // unknown kind: the same artist only (their channel, then a search for their name)
  const sameArtist = (t: Track) => (seed.artistId && t.artistId === seed.artistId) || t.artist.toLowerCase() === seed.artist.toLowerCase();
  if (seed.artistId?.startsWith("ytc:")) pool.push(...(await youtubeChannel(seed.artistId).catch(() => ({ tracks: [] as Track[] }))).tracks);
  if (pool.length < 10) pool.push(...(await searchYouTube(seed.artist).catch(() => ({ tracks: [] as Track[] }))).tracks.filter(sameArtist));
  return distinct(seed, musicOnly(pool.filter((t) => t.playable)), 40, 40);
}

/** Play a song now, and fill "Up next" with songs of the same kind (in order). */
export async function playRadio(seed: Track) {
  await usePlayer.getState().playList([seed], 0, { shuffle: false });
  const more = await similar(seed);
  const st = usePlayer.getState();
  if (st.queue[st.index]?.id !== seed.id || !more.length) return;
  usePlayer.setState({ queue: [...st.queue.slice(0, st.index + 1), ...more], unshuffled: null, shuffle: false });
}

/**
 * A song tapped in a list: the queue is that list's songs of the SAME kind, in the list's order starting
 * from the tapped song, then more of the same kind. Lists that mix kinds never mix in the queue.
 */
export async function playFromList(list: Track[], i: number) {
  const seed = list[i];
  if (!seed) return;
  const k = kindOf(seed);
  const same = k ? list.filter((t) => sameKind(kindOf(t), k)) : list.filter((t) => t.artist === seed.artist);
  const at = same.findIndex((t) => t.id === seed.id);
  const ordered = [...same.slice(at), ...same.slice(0, at)];
  await usePlayer.getState().playList(ordered, 0, { shuffle: false });
  usePlayer.setState({ shuffle: false, unshuffled: null });
  const more = (await similar(seed)).filter((t) => !ordered.some((o) => o.id === t.id));
  const st = usePlayer.getState();
  if (st.queue[0]?.id !== seed.id || !more.length) return;
  usePlayer.setState({ queue: [...st.queue, ...more] });
}
