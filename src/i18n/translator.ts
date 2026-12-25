import type { Lang } from "./config";

/**
 * Isi kamus: teks Indonesia → [English, 日本語].
 *
 * Bagian yang berubah-ubah ditulis sebagai penanda:
 *  - `{0}`  teks apa saja
 *  - `{0#}` hanya angka (dipakai saat sisa kalimatnya pendek, mis. "{0#} hari")
 * Di terjemahan, penandanya selalu `{0}`, dan urutannya boleh berbeda.
 */
export type Dict = Record<string, readonly [en: string, ja: string]>;

export type Translate = (text: string) => string | null;

const DAYS: Record<string, number> = {
  minggu: 0, senin: 1, selasa: 2, rabu: 3, kamis: 4, jumat: 5, "jum'at": 5, sabtu: 6,
  min: 0, sen: 1, sel: 2, rab: 3, kam: 4, jum: 5, sab: 6,
};
const MONTHS: Record<string, number> = {
  januari: 0, februari: 1, maret: 2, april: 3, mei: 4, juni: 5, juli: 6, agustus: 7,
  september: 8, oktober: 9, november: 10, desember: 11,
  jan: 0, feb: 1, mar: 2, apr: 3, jun: 5, jul: 6, agu: 7, agt: 7, ags: 7, sep: 8, okt: 9, nov: 10, des: 11,
};
const EN_DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const EN_MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const JA_DAYS = ["日", "月", "火", "水", "木", "金", "土"];

const alt = (o: Record<string, number>) => Object.keys(o).sort((a, b) => b.length - a.length).join("|");
const DATE_RE = new RegExp(
  `^(?:(${alt(DAYS)}),?\\s+)?(?:(\\d{1,2})\\s+)?(${alt(MONTHS)})(?:\\s+(\\d{4}))?((?:\\s*[,•·]|\\s+pukul|\\s+pada)?\\s+\\d{1,2}[.:]\\d{2}(?:[.:]\\d{2})?(?:\\s*WIB)?)?$`,
  "i"
);

/** "Rabu, 23 Desember 2026" → "Wednesday, 23 December 2026" / "2026年12月23日(水)" */
export function translateDate(text: string, lang: Lang): string | null {
  const m = DATE_RE.exec(text);
  if (!m) return null;
  const [, dayName, date, monthName, year, time] = m;
  if (!date && !year && (dayName || time || monthName.length <= 3)) return null; // singkatan ditangani kamus
  const month = MONTHS[monthName.toLowerCase()];
  const day = dayName ? DAYS[dayName.toLowerCase()] : null;
  const clock = time ? ` ${time.replace(/^\D+/, "").replace(/\./g, ":")}` : "";
  const upper = text === text.toUpperCase();

  if (lang === "ja") {
    return (
      (year ? `${year}年` : "") +
      `${month + 1}月` +
      (date ? `${Number(date)}日` : "") +
      (day !== null ? `(${JA_DAYS[day]})` : "") +
      clock
    );
  }
  const cut = (s: string, src: string) => (src.length <= 3 && s.length > 3 ? s.slice(0, 3) : s);
  const out =
    (day !== null ? `${cut(EN_DAYS[day], dayName)}, ` : "") +
    [date, cut(EN_MONTHS[month], monthName), year].filter(Boolean).join(" ") +
    clock;
  return upper ? out.toUpperCase() : out;
}

interface Pattern {
  re: RegExp;
  /** Potongan teks tetap terpanjang, untuk menyaring cepat sebelum regex. */
  anchor: string;
  out: string;
  slots: number[];
}

const SLOT = /\{(\d+)(#?)\}/g;
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function toPattern(source: string, out: string): Pattern {
  const slots: number[] = [];
  const literals: string[] = [];
  let re = "^";
  let last = 0;
  for (const m of source.matchAll(SLOT)) {
    const lit = source.slice(last, m.index);
    literals.push(lit);
    slots.push(Number(m[1]));
    re += esc(lit) + (m[2] ? "([\\d.,:]+)" : "(.+?)");
    last = m.index + m[0].length;
  }
  literals.push(source.slice(last));
  re += esc(source.slice(last)) + "$";
  return {
    re: new RegExp(re, "s"),
    anchor: literals.reduce((a, b) => (b.length > a.length ? b : a), ""),
    out,
    slots,
  };
}

export const normalize = (s: string) => s.replace(/\s+/g, " ").trim();

const CACHE_LIMIT = 4000;

/**
 * Membuat fungsi terjemahan dari satu atau beberapa kamus.
 * Hasilnya `null` kalau teks tidak dikenal, jadi teks aslinya dibiarkan.
 */
export function createTranslate(dicts: Dict[], lang: Lang): Translate {
  const column = lang === "ja" ? 1 : 0;
  const exact = new Map<string, string>();
  const patterns: Pattern[] = [];

  for (const dict of dicts) {
    for (const source in dict) {
      const out = dict[source][column];
      if (source.search(SLOT) >= 0) patterns.push(toPattern(source, out));
      else exact.set(source, out);
    }
  }
  // Pola dengan teks tetap paling panjang diuji lebih dulu.
  patterns.sort((a, b) => b.anchor.length - a.anchor.length);

  const cache = new Map<string, string | null>();

  const lookup = (key: string, depth: number): string | null => {
    const hit = exact.get(key);
    if (hit !== undefined) return hit;
    const date = translateDate(key, lang);
    if (date !== null) return date;
    if (depth > 2) return null;
    for (const p of patterns) {
      if (!key.includes(p.anchor)) continue;
      const m = p.re.exec(key);
      if (!m) continue;
      return p.out.replace(SLOT, (_, n) => {
        const raw = m[p.slots.indexOf(Number(n)) + 1] ?? "";
        return lookup(raw.trim(), depth + 1) ?? raw;
      });
    }
    return null;
  };

  return (text) => {
    const key = normalize(text);
    if (!key || !/\p{L}/u.test(key)) return null;
    const known = cache.get(key);
    if (known !== undefined) return known;
    const result = lookup(key, 0);
    if (cache.size >= CACHE_LIMIT) cache.clear();
    cache.set(key, result);
    return result;
  };
}
