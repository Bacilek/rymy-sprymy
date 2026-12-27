import { CUSTOM_ID } from './custom';
import { PACKS } from './packs';
import { hashString, mulberry32, shuffle } from './rng';

export type Scheme = 'AABB' | 'ABAB' | 'AAAA' | 'ABBA';
export const SCHEMES: { id: Scheme; label: string; hint: string }[] = [
  { id: 'AABB', label: 'AABB', hint: 'Dvojice – rýmují se takty 1+2 a 3+4' },
  { id: 'ABAB', label: 'ABAB', hint: 'Střídavě – 1+3 a 2+4' },
  { id: 'AAAA', label: 'AAAA', hint: 'Všechny čtyři takty na jeden rým' },
  { id: 'ABBA', label: 'ABBA', hint: 'Obkročný – 1+4 a 2+3' },
];

export type WordDisplay = 'all' | 'first' | 'none';
export const DISPLAYS: { id: WordDisplay; label: string; hint: string }[] = [
  { id: 'all', label: 'Všechna slova', hint: 'Každý takt ukáže své slovo' },
  { id: 'first', label: 'Jen první', hint: 'Ukáže se jen první slovo z rýmu, další vymýšlíš sám' },
  { id: 'none', label: 'Žádná', hint: 'Jen písmena schématu – rýmy vymýšlíš úplně sám' },
];

export const LENGTHS = [8, 16, 32, 64] as const;

export interface Bar {
  index: number;
  word: string;
  letter: string; // A / B
  /** first bar of this rhyme in its 4-bar block */
  first: boolean;
  /** the first word of this rhyme in the block (for hints) */
  anchor: string;
  /** unique per block+letter, for coloring */
  rhymeId: number;
}

export function generateBars(
  packIds: string[],
  scheme: Scheme,
  length: number,
  seed: string,
  custom: string[][] = [],
): Bar[] {
  const rnd = mulberry32(hashString(seed + '|' + packIds.slice().sort().join(',')));
  let packs = PACKS.filter((p) => packIds.includes(p.id));
  const own = packIds.includes(CUSTOM_ID) ? custom : [];
  if (packs.length === 0 && own.length === 0) packs = [PACKS[0]];
  const pool = [...packs.flatMap((p) => p.groups.map((g) => g.words)), ...own];

  let deck: string[][] = [];
  /** next group from the shuffled deck that has at least `size` words (pairs only fit AABB/ABAB/ABBA) */
  const nextGroup = (exclude: string[][], size: number, used: Set<string>) => {
    // words already on the block don't count (packs may overlap)
    const fits = (g: string[]) => !exclude.includes(g) && g.filter((w) => !used.has(w.toLowerCase())).length >= size;
    for (let tries = 0; tries < 2; tries++) {
      if (deck.length === 0) deck = shuffle(pool, rnd);
      const idx = deck.findIndex(fits);
      if (idx >= 0) return deck.splice(idx, 1)[0];
      deck = [];
    }
    const big = pool.filter(fits);
    if (big.length) return big[Math.floor(rnd() * big.length)];
    // tiny custom-only pool: take the longest group that is still free, words may repeat
    const free = pool.filter((g) => !exclude.includes(g));
    return (free.length ? free : pool).reduce((a, b) => (b.length > a.length ? b : a));
  };

  const bars: Bar[] = [];
  let rhymeId = 0;
  for (let block = 0; block * 4 < length; block++) {
    const letters = [...new Set(scheme.split(''))];
    const chosen: string[][] = [];
    const words: Record<string, string[]> = {};
    const ids: Record<string, number> = {};
    const groups: Record<string, string[]> = {};
    const used = new Set<string>();
    for (const l of letters) {
      const g = nextGroup(chosen, scheme.split(l).length - 1, used);
      chosen.push(g);
      groups[l] = g;
      // avoid repeating a word already used in this block (packs may overlap)
      words[l] = shuffle(g, rnd).filter((w) => !used.has(w.toLowerCase()));
      words[l].forEach((w) => used.add(w.toLowerCase()));
      ids[l] = rhymeId++;
    }
    const seen: Record<string, string> = {};
    for (let i = 0; i < 4 && block * 4 + i < length; i++) {
      const l = scheme[i];
      const list = words[l];
      const word = list.shift() ?? groups[l][i % groups[l].length];
      const first = !(l in seen);
      if (first) seen[l] = word;
      bars.push({ index: block * 4 + i, word, letter: l, first, anchor: seen[l], rhymeId: ids[l] });
    }
  }
  return bars;
}

/** What should be shown for a bar given the display mode */
export function barLabel(bar: Bar, display: WordDisplay): { text: string; hidden: boolean } {
  if (display === 'all' || (display === 'first' && bar.first)) return { text: bar.word, hidden: false };
  if (display === 'first') return { text: `≈ ${bar.anchor}`, hidden: true };
  return { text: bar.first ? '?' : '≈', hidden: true };
}
