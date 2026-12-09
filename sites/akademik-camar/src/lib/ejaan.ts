"use client";
/* ══════════════════════════════════════════════════════════════
   SEMAKAN EJAAN TEKS OCR (penyataan TP, ulasan guru)
   Kamus Hunspell (Indonesia + Inggeris) + senarai perkataan Melayu sekolah.
   • Betulkan kesilapan OCR yang pasti (deripada→daripada, pembelaja ran→pembelajaran)
   • Tandakan (tag) perkataan yang diragui supaya guru boleh betulkan
   • Teks yang masih diragui TIDAK dicetak — penyataan rasmi TP digunakan.
   ══════════════════════════════════════════════════════════════ */
import { TP_LABEL, TP_PENERANGAN } from "./defaults";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export interface Kamus {
  betul(w: string): boolean;
  cadang(w: string): string[];
}

/** Perkataan Bahasa Melayu (istilah sekolah / PBD) yang tiada dalam kamus Indonesia. */
const MELAYU = `
murid pelajar guru cikgu sekolah kelas tahun tingkatan darjah mata pelajaran subjek pentaksiran berterusan bilik
kefahaman kebolehan berkebolehan kemahiran berkemahiran pemahaman penguasaan menguasai dikuasai tahap penyataan pernyataan
menghubungkaitkan menghubung kait mengaitkan dikaitkan perkaitan menghuraikan menghurai huraian dihuraikan mengenal pasti
maklumat makluman memaklumkan dimaklumkan mempamerkan mempamer dipamerkan menjana dijana menghasilkan dihasilkan penghasilan
istiqamah beristiqamah adab beradab terpuji mithali akhlak sirah jawi tilawah tasmik tajwid fardu ain hadis hadith akidah ibadah
tasawwur islam al-quran alquran quran sahsiah keperibadian berdikari bekerjasama kerjasama berkomunikasi komunikasi
kreatif inovatif inovasi kreativiti saintifik sains matematik sejarah geografi bahasa melayu inggeris arab pendidikan
jasmani kesihatan seni visual muzik moral reka bentuk teknologi asas tasawur perakaunan ekonomi perniagaan biologi kimia fizik
cemerlang kepujian memberangsangkan membanggakan tahniah teruskan usaha berusaha gigih tekun rajin bersungguh-sungguh
memuaskan sederhana tinggi rendah sangat lemah baik amat jelas konsisten konsep idea situasi sesuai pelbagai
lisan bertulis bacaan penulisan karangan perenggan wacana teks petikan kosa kata tatabahasa ejaan sebutan intonasi
menyelesaikan penyelesaian masalah menyelesai kaedah strategi prosedur tertib sistematik teratur bijaksana teliti
tempoh tugasan kerja rumah projek amali eksperimen penyiasatan pemerhatian inferens hipotesis
kesepaduan kesepakatan kepimpinan memimpin pemimpin kebersihan kesukanan permainan bola sepak jaring tampar baling
kriket tenis takraw sepak gimnastik olahraga rekreasi kecergasan kesihatan pemakanan keselamatan
kawasan persekitaran sekitar kelestarian lestari alam pengurusan mengurus berinteraksi interaksi berhemah
menerangkan diterangkan penerangan menjelaskan dijelaskan penjelasan menyusun disusun penyusunan
menyampaikan disampaikan penyampaian pendapat hujah fakta berdasarkan pengetahuan berpengetahuan
diaplikasikan mengaplikasikan aplikasi justifikasi menilai penilaian dinilai kepentingan amalan dilakukan
ditunjukkan menunjukkan berupaya mampu dapat boleh telah sedang akan perlu harus wajar
keyakinan berkeyakinan yakin meningkatkan peningkatan dipertingkatkan berpotensi potensi melibatkan terlibat aktif
aktiviti pembelajaran pengajaran pembelajar belajar mempelajari dipelajari kecerdasan cerdas pintar
objektif sasaran matlamat pencapaian mencapai dicapai capai berjaya kejayaan berjaya lebih masa depan gemilang
komitmen inisiatif sentiasa senantiasa
`;

let janji: Promise<Kamus> | null = null;

/** Muat kamus (sekali sahaja, ~1 MB, dicache pelayar). */
export function muatKamus(): Promise<Kamus> {
  janji ??= (async () => {
    const [nspell, ...fail] = await Promise.all([
      import("nspell").then((m) => m.default),
      ...["id.aff", "id.dic", "en.aff", "en.dic"].map((f) => fetch(`${BASE}/vendor/kamus/${f}`).then((r) => {
        if (!r.ok) throw new Error(`Kamus ${f} tidak dapat dimuat`);
        return r.text();
      })),
    ]);
    const id = nspell(fail[0], fail[1]);
    const en = nspell(fail[2], fail[3]);
    const tambahan = new Set(
      [MELAYU, ...Object.values(TP_PENERANGAN), ...Object.values(TP_LABEL)]
        .join(" ")
        .toLowerCase()
        .split(/[^\p{L}-]+/u)
        .filter(Boolean),
    );
    const betul = (w: string) => {
      const l = w.toLowerCase();
      if (tambahan.has(l) || /^\d/.test(w)) return true;
      if (l.includes("-")) return l.split("-").every((x) => !x || tambahan.has(x) || id.correct(x) || en.correct(x));
      return id.correct(w) || id.correct(l) || en.correct(w) || en.correct(l);
    };
    return {
      betul,
      cadang: (w: string) => {
        const l = w.toLowerCase();
        const dariTambahan = [...tambahan].filter((t) => jarak(t, l) === 1);
        return [...new Set([...dariTambahan, ...id.suggest(l), ...en.suggest(l)])];
      },
    };
  })();
  janji.catch(() => (janji = null));
  return janji;
}

/** Jarak Levenshtein ringkas. */
export function jarak(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 2) return 3;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

export interface Segmen {
  t: string;
  ragu: boolean;
}
export interface HasilSemak {
  /** teks selepas pembetulan automatik */
  teks: string;
  /** perkataan yang masih diragui */
  ragu: string[];
  /** teks dipecah untuk paparan bertanda */
  segmen: Segmen[];
  /** ayat bermula di tengah (serpihan sel jadual) */
  serpihan: boolean;
  /** teks selamat dicetak (tiada perkataan diragui & bukan serpihan) */
  sah: boolean;
}

const USAHA_HUJUNG = /(\s+(SANGAT|TINGGI|SEDERHANA|RENDAH|TINGGH|TNGGI))+\s*$/;
const sesuaikanHuruf = (asal: string, baru: string) =>
  asal === asal.toUpperCase() && asal.length > 1 ? baru.toUpperCase() : /^\p{Lu}/u.test(asal) ? baru[0].toUpperCase() + baru.slice(1) : baru;

/** Semak & bersihkan teks OCR. */
export function semakTeks(k: Kamus, asal: string): HasilSemak {
  let t = (asal ?? "")
    .replace(/[™©®¥§£€|¦_~«»“”"]+/g, " ")
    .replace(USAHA_HUJUNG, "")
    .replace(/\s+/g, " ")
    .trim();
  let w = t.split(" ").filter(Boolean);
  const inti = (x: string) => x.replace(/^[^\p{L}\d]+|[^\p{L}\d]+$/gu, "");
  const ok = (x: string) => {
    const c = inti(x);
    return !c || k.betul(c);
  };

  // 1) Cantum perkataan yang terpecah ("pembelaja ran" → "pembelajaran")
  for (let i = 0; i < w.length - 1; i++) {
    if (ok(w[i]) && ok(w[i + 1])) continue;
    const gab = inti(w[i]) + inti(w[i + 1]);
    if (gab.length >= 5 && k.betul(gab)) {
      w.splice(i, 2, w[i].replace(inti(w[i]), "") + gab + w[i + 1].replace(inti(w[i + 1]), ""));
    }
  }
  // 2) Betulkan kesilapan OCR yang pasti: satu cadangan sahaja berjarak 1
  w = w.map((x) => {
    const c = inti(x);
    if (!c || c.length < 5 || ok(x)) return x;
    const calon = k.cadang(c).filter((s) => jarak(s.toLowerCase(), c.toLowerCase()) === 1);
    return calon.length === 1 ? x.replace(c, sesuaikanHuruf(c, calon[0])) : x;
  });
  // 3) Buang serpihan di awal (cth "Ts balas …"): token pendek/tidak dikenali sebelum perkataan sebenar
  while (w.length && (!ok(w[0]) || inti(w[0]).length <= 2) && !/^(di|ke|ia)$/i.test(inti(w[0]))) w.shift();
  // serpihan di hujung
  while (w.length && (!ok(w.at(-1)!) && inti(w.at(-1)!).length <= 3)) w.pop();

  t = w.join(" ");
  const segmen: Segmen[] = w.map((x, i) => ({ t: (i ? " " : "") + x, ragu: !ok(x) }));
  const ragu = [...new Set(w.filter((x) => !ok(x)).map(inti))];
  const serpihan = !!t && /^\p{Ll}/u.test(t);
  return { teks: t, ragu, segmen, serpihan, sah: !!t && !ragu.length && !serpihan };
}

/**
 * Pecah teks sel PBD yang bercampur dengan lajur ulasan guru (OCR membaca baris merentas lajur):
 * ulasan guru lazimnya bermula "Murid …", "Tahniah", "Teruskan", "Usaha", "Cikgu".
 */
export function pisahUlasan(t: string): { penyataan: string; ulasan: string } {
  const m = t.match(/\s((?:Murid|Tahniah|Teruskan|Cikgu|Syabas)\b.*)$/);
  if (!m || m.index === undefined || m.index < 20) return { penyataan: t, ulasan: "" };
  return { penyataan: t.slice(0, m.index).trim(), ulasan: m[1].trim() };
}

/** Teks untuk dicetak: teks guru/OCR jika sah, jika tidak penyataan rasmi TP. */
export function teksCetak(k: Kamus | null, teks: string | undefined, ganti: string) {
  if (!teks?.trim()) return { teks: ganti, rasmi: true, semak: null as HasilSemak | null };
  if (!k) return { teks, rasmi: false, semak: null };
  const s = semakTeks(k, teks);
  return s.sah ? { teks: s.teks, rasmi: false, semak: s } : { teks: ganti, rasmi: true, semak: s };
}

export interface PbdCetak {
  /** penyataan yang selamat dipaparkan/dicetak */
  penyataan: string;
  /** true = penyataan rasmi TP digunakan (teks imbasan tiada / diragui) */
  rasmi: boolean;
  /** ulasan guru yang selamat dicetak ("" jika tiada / diragui) */
  ulasan: string;
  /** hasil semakan teks asal (untuk tag perkataan diragui di skrin) */
  semakP: HasilSemak | null;
  semakU: HasilSemak | null;
}

/** Penyataan & ulasan PBD yang bersih: perkataan salah dibetulkan, yang diragui tidak dicetak. */
export function pbdCetak(k: Kamus | null, penyataan: string | undefined, ulasan: string | undefined, rasmi: string): PbdCetak {
  const p = teksCetak(k, penyataan, rasmi);
  let u = (ulasan ?? "").trim();
  let semakU: HasilSemak | null = null;
  if (u && k) {
    semakU = semakTeks(k, u);
    u = semakU.sah ? semakU.teks : "";
  }
  return { penyataan: p.teks, rasmi: p.rasmi, ulasan: u, semakP: p.semak, semakU };
}
