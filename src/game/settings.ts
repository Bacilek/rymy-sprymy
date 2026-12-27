// Game settings: persisted in localStorage, shareable through the URL.
import { BEATS, DEFAULT_BEAT } from '../audio/beats';
import { CUSTOM_ID, decodeCustom, encodeCustom, parseCustom } from './custom';
import { DEFAULT_PACKS, PACKS, normalizePackId } from './packs';
import { randomSeed } from './rng';
import { LENGTHS, SCHEMES, type Scheme, type WordDisplay } from './scheme';

export type Mode = 'practice' | 'party';

export interface Settings {
  packs: string[];
  /** own rhyme groups, one per line */
  customWords: string;
  /** words that came with a share link; replace customWords for this visit, never saved */
  sharedWords: string;
  scheme: Scheme;
  length: number;
  beatId: string;
  display: WordDisplay;
  seed: string;
  mode: Mode;
  players: string[];
  barsPerTurn: number;
  countIn: boolean;
  big: boolean;
  volume: number;
  record: boolean;
  micId: string;
  micBoost: number;
}

const KEY = 'rymy-sprymy:settings';

/** the custom words in play right now */
export const activeWords = (s: Settings) => s.sharedWords || s.customWords;

export function defaultSettings(): Settings {
  return {
    packs: DEFAULT_PACKS,
    customWords: '',
    sharedWords: '',
    scheme: 'AABB',
    length: 16,
    beatId: DEFAULT_BEAT,
    display: 'all',
    seed: randomSeed(),
    mode: 'practice',
    players: [],
    barsPerTurn: 4,
    countIn: true,
    big: false,
    volume: 0.9,
    record: false,
    micId: '',
    micBoost: 1,
  };
}

function sanitize(s: Partial<Settings>): Settings {
  const d = defaultSettings();
  const out = { ...d, ...s };
  if (typeof out.customWords !== 'string') out.customWords = '';
  if (typeof out.sharedWords !== 'string') out.sharedWords = '';
  const hasOwn = parseCustom(activeWords(out)).length > 0;
  out.packs = (out.packs ?? [])
    .map(normalizePackId)
    .filter((id) => (id === CUSTOM_ID ? hasOwn : PACKS.some((p) => p.id === id)));
  if (out.packs.length === 0) out.packs = d.packs;
  if (!SCHEMES.some((x) => x.id === out.scheme)) out.scheme = d.scheme;
  if (!(LENGTHS as readonly number[]).includes(out.length)) out.length = d.length;
  if (!BEATS.some((b) => b.id === out.beatId)) out.beatId = d.beatId;
  if (!['all', 'first', 'none'].includes(out.display)) out.display = d.display;
  if (!['practice', 'party'].includes(out.mode)) out.mode = d.mode;
  if (!Array.isArray(out.players)) out.players = [];
  out.barsPerTurn = Math.max(1, Math.min(16, Number(out.barsPerTurn) || 4));
  return out;
}

export function loadSettings(): Settings {
  let stored: Partial<Settings> = {};
  try {
    stored = JSON.parse(localStorage.getItem(KEY) ?? '{}');
  } catch {
    /* ignore */
  }
  const fromUrl = parseShareUrl(window.location.search);
  // a fresh seed every visit unless a shared link gives one
  return sanitize({ ...stored, seed: randomSeed(), sharedWords: '', ...fromUrl });
}

/** storage can be full or blocked (private mode) – the game must keep working */
function store(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore */
  }
}

export function saveSettings(s: Settings) {
  store(KEY, { ...s, sharedWords: '' });
}

// ---------- sharing ----------
export function shareUrl(s: Settings): string {
  const q = new URLSearchParams({
    s: s.seed,
    p: s.packs.join(','),
    sch: s.scheme,
    len: String(s.length),
    beat: s.beatId,
    show: s.display,
  });
  const own = parseCustom(activeWords(s));
  if (s.packs.includes(CUSTOM_ID) && own.length) q.set('w', encodeCustom(own));
  return `${window.location.origin}${window.location.pathname}?${q}`;
}

export function parseShareUrl(search: string): Partial<Settings> {
  const q = new URLSearchParams(search);
  const out: Partial<Settings> = {};
  if (q.get('s')) out.seed = q.get('s')!;
  if (q.get('w')) out.sharedWords = decodeCustom(q.get('w')!);
  if (q.get('p')) out.packs = q.get('p')!.split(',');
  if (q.get('sch')) out.scheme = q.get('sch') as Scheme;
  if (q.get('len')) out.length = Number(q.get('len'));
  if (q.get('beat')) out.beatId = q.get('beat')!;
  if (q.get('show')) out.display = q.get('show') as WordDisplay;
  return out;
}

// ---------- stats ----------
export interface Stats {
  runs: number;
  bars: number;
  longest: number;
}
const STATS_KEY = 'rymy-sprymy:stats';

export function loadStats(): Stats {
  try {
    return { runs: 0, bars: 0, longest: 0, ...JSON.parse(localStorage.getItem(STATS_KEY) ?? '{}') };
  } catch {
    return { runs: 0, bars: 0, longest: 0 };
  }
}

export function saveStats(s: Stats) {
  store(STATS_KEY, s);
}
