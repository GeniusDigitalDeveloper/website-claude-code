/**
 * LUNARA only shows songs and music videos, plus zikir, selawat, nasyid and Quran recitation (mengaji).
 * Everything else YouTube returns is left out: live streams and live/concert recordings, movies and dramas,
 * podcasts and episodes, chats/vlogs/interviews, news, talks (ceramah/kuliah), tutorials, karaoke, reactions
 * and Shorts. Based on the title, channel name and length.
 */

const RELIGIOUS =
  /zikir|zikr|dzikir|selawat|salawat|sholawat|shalawat|solawat|qasidah|qasida|nasyid|nasheed|nashid|mengaji|tilawah|tilawa|quran|qur'?an|surah|surat\s|ayat\s|ayatul|yasin|ya\s?sin|tahlil|munajat|asmaul|asma'?ul|burdah|marhaban|qira'?at|murottal|murattal|hafazan|tarannum|istighfar|tahmid|takbir/i;

const NOT_MUSIC = new RegExp(
  [
    // live streams and live recordings / concerts
    "\\(live", "\\[live", "\\blive\\s+(at|in|on|from|di|performance|session|version|concert|stream|streaming|show|recording|acoustic)\\b", "[-|•]\\s*live\\b", "\\blive\\s*$", "\\blive!", "siaran langsung", "livestream", "rakaman langsung", "secara langsung", "konsert", "concert", "\\bgig\\b", "showcase", "pentas",
    // movies, dramas, trailers
    "full movie", "\\bmovie\\b", "\\bfilem\\b", "\\bfilm\\b", "\\bdrama\\b", "telemovie", "telefilem", "trailer", "teaser", "sinopsis", "\\bscene\\b",
    // podcasts, episodes, talk shows, chats, vlogs, interviews
    "podcast", "\\bepisode\\b", "\\bepisod\\b", "\\bep\\.?\\s?\\d", "talk ?show", "sembang", "borak", "\\bbual\\b", "temubual", "temu bual", "interview", "\\bvlog", "\\bq ?& ?a\\b",
    // news and articles
    "berita", "\\bnews\\b", "buletin", "bulletin", "breaking", "\\bviral\\b", "\\bisu\\b", "\\bkes\\b",
    // talks (not zikir / selawat / recitation)
    "ceramah", "kuliah", "tazkirah", "khutbah", "\\bforum\\b", "kupasan", "pengajian",
    // other non-music videos
    "tutorial", "\\bcara\\s", "how to", "karaoke", "minus ?one", "reaction", "\\breact\\b", "\\breview\\b", "unboxing", "behind the scenes", "\\bbts\\b", "making of", "highlights?", "gameplay", "prank", "challenge", "mukbang", "#shorts", "\\bshorts?\\b",
  ].join("|"),
  "i",
);

export function isMusicTrack(t: { title: string; artist?: string; duration?: number }): boolean {
  const text = `${t.title} ${t.artist ?? ""}`;
  if (NOT_MUSIC.test(t.title)) return false;
  if (/podcast|news|berita|tv\s?\d?\b|official tv|media prima|astro awani|buletin/i.test(t.artist ?? "") && !RELIGIOUS.test(t.title)) return false;
  const d = t.duration ?? 0;
  if (d < 0) return false; // live stream
  if (d === 0) return true; // length unknown (playlist/channel lists): decided by the title alone
  if (d < 45) return false; // Shorts and clips
  const religious = RELIGIOUS.test(text);
  return d <= (religious ? 75 * 60 : 12 * 60);
}

export const musicOnly = <T extends { title: string; artist?: string; duration?: number }>(list: T[]) => list.filter(isMusicTrack);
