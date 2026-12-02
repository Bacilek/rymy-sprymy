// Synthesized beats. Each drum pattern is 16 steps (16th notes) per bar.
//
// Drum chars: 'X' accent, 'x' hit, 'g' ghost, 'r' 32nd roll (2 hits), 't' triplet roll (3 hits), '.' rest.
// A pattern can be a single string or an array of strings: bar N uses arr[N % arr.length],
// so beats vary from bar to bar instead of looping one bar forever.
//
// Harmony is diatonic, everything stays in key:
// - chords: scale degrees (0 = i/I, 3 = iv/IV, 5 = VI/vi ...), one per bar, cycling
// - bass: per-step scale steps relative to the current chord root (0 root, 2 third, 4 fifth, 7 octave, -1 step below)
// - lead: per-step scale degrees from the key root (or from the chord root when leadRel)
//
// Arrangement (engine): lead (and layers listed in layersB) only plays in the 2nd half of every 8 bars,
// the 8th bar of each phrase gets a fill, the 16th bar a short drop, a crash marks each new phrase.

export type Energy = 'low' | 'medium' | 'high';
export const ENERGY_LABEL: Record<Energy, string> = { low: 'Nízká', medium: 'Střední', high: 'Vysoká' };

export type ScaleName = 'major' | 'minor' | 'dorian' | 'phrygian' | 'harmonic';
export const SCALES: Record<ScaleName, number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  harmonic: [0, 2, 3, 5, 7, 8, 11],
};

export type Pat = string | string[];
export type Steps = (number | null)[];
export type StepsPat = Steps | Steps[];
export type Layer = 'keys' | 'lead' | 'perc';

export interface Beat {
  id: string;
  name: string;
  style: string;
  mood: string;
  bpm: number;
  swing: number; // 0..0.5, delays every odd 16th
  energy: Energy;
  key: number; // MIDI note of the key root (bass octave)
  scale: ScaleName;
  chords: number[];
  /** add the 9th to chords (jazzy) */
  ninth?: boolean;

  kick: Pat;
  kickType?: 'boom' | 'punch' | 'soft' | '808';
  snare: Pat;
  clap?: Pat;
  hat: Pat;
  openHat?: Pat;
  perc?: Pat;
  percType?: 'rim' | 'shaker' | 'cowbell';

  bass: StepsPat;
  bassType: 'saw' | 'sub' | 'square' | '808';
  bassLen: number; // in steps
  /** 808 slides between notes */
  glide?: boolean;

  keys?: Pat;
  keysType?: 'rhodes' | 'piano' | 'pluck' | 'pad';

  lead?: StepsPat;
  leadType?: 'bell' | 'flute' | 'synth' | 'horn' | 'pluck';
  leadLen?: number;
  leadRel?: boolean;
  /** layers that only play in the 2nd half of each 8 bars (default ['lead']) */
  layersB?: Layer[];

  /** master lowpass in Hz (dusty/lo-fi) */
  tone?: number;
  /** reverb amount 0..1 */
  space?: number;
  vinyl?: boolean;
  rain?: boolean;
  /** white noise riser before each new phrase */
  riser?: boolean;
}

const _ = null;

const ALL_BEATS: Beat[] = [
  {
    id: 'slow72',
    name: 'Noční tramvaj',
    style: 'Pomalý boom bap',
    mood: 'Hodně času na rým · pro začátečníky',
    bpm: 72,
    swing: 0.18,
    energy: 'low',
    key: 36,
    scale: 'minor',
    chords: [0, 5, 3, 4],
    ninth: true,
    kick: ['X.........X.....', 'X......x..X..x..'],
    kickType: 'soft',
    snare: ['....X.......X...', '....X..g....X.g.'],
    hat: ['x.x.x.x.x.x.x.x.', 'x.xgx.x.x.xgx.x.'],
    bass: [
      [0, _, _, _, _, _, _, _, 0, _, _, 4, _, _, _, _],
      [0, _, _, _, _, _, _, _, 0, _, 2, _, 4, _, _, _],
    ],
    bassType: 'sub',
    bassLen: 4,
    keys: ['x.......x.......', 'x.........x.....'],
    keysType: 'rhodes',
    lead: [
      [7, _, _, _, 6, _, 4, _, _, _, _, _, _, _, _, _],
      [_, _, _, _, _, _, _, _, 5, _, 4, _, 2, _, _, _],
      [3, _, _, _, 2, _, _, _, 0, _, _, _, _, _, _, _],
      [_, _, _, _, 1, _, _, _, -1, _, _, _, _, _, _, _],
    ],
    leadType: 'bell',
    leadLen: 4,
    tone: 5000,
    space: 0.35,
    vinyl: true,
  },
  {
    id: 'jazz80',
    name: 'Babiččin gramofon',
    style: 'Jazzy hip hop',
    mood: 'Rhodes · měkké bicí · flétna',
    bpm: 80,
    swing: 0.25,
    energy: 'low',
    key: 39,
    scale: 'major',
    chords: [0, 5, 1, 4],
    ninth: true,
    kick: ['X.........x..x..', 'X.....x...x.....'],
    kickType: 'soft',
    snare: ['....X.......X...', '....X..g.g..X...'],
    hat: ['x.xxx.x.x.xxx.x.', 'x.x.x.xxx.x.x.x.'],
    openHat: ['................', '..............x.'],
    bass: [
      [0, _, _, _, 4, _, _, _, 2, _, _, _, -1, _, _, _],
      [0, _, _, _, 2, _, _, _, 4, _, _, _, 6, _, _, _],
    ],
    bassType: 'sub',
    bassLen: 3,
    keys: ['x.....x.....x...', 'x.......x..x....'],
    keysType: 'rhodes',
    lead: [
      [4, _, _, _, _, _, 2, _, 4, _, _, _, 6, _, _, _],
      [7, _, _, _, _, _, 5, _, _, _, 4, _, _, _, _, _],
      [3, _, _, _, 1, _, _, _, 5, _, _, _, 3, _, _, _],
      [8, _, _, _, 6, _, _, _, 4, _, _, _, _, _, _, _],
    ],
    leadType: 'flute',
    leadLen: 3,
    tone: 4500,
    space: 0.4,
    vinyl: true,
  },
  {
    id: 'west82',
    name: 'Pomalá jízda',
    style: 'West coast',
    mood: 'Stažený okýnka · pískavý synťák',
    bpm: 82,
    swing: 0.1,
    energy: 'medium',
    key: 38,
    scale: 'minor',
    chords: [0, 0, 3, 4],
    kick: ['X.x.......X.x...', 'X.x.......X..x..'],
    kickType: 'punch',
    snare: '....X.......X...',
    clap: '....x.......x...',
    hat: ['x.x.x.x.x.x.x.x.', 'x.x.x.x.x.x.x.xx'],
    bass: [
      [0, _, 0, _, _, _, 4, _, _, _, 0, _, 2, _, 3, _],
      [0, _, 0, _, _, _, 4, _, _, _, 7, _, 6, _, 4, _],
    ],
    bassType: 'saw',
    bassLen: 2,
    keys: ['..x.......x.....', '..x....x..x.....'],
    keysType: 'pluck',
    lead: [
      [11, _, _, _, _, _, _, _, 9, _, _, _, 7, _, _, _],
      [8, _, _, _, 9, _, _, _, 7, _, _, _, _, _, _, _],
      [10, _, _, _, _, _, _, _, 9, _, _, _, 10, _, _, _],
      [11, _, _, _, _, _, _, _, 8, _, _, _, _, _, _, _],
    ],
    leadType: 'synth',
    leadLen: 4,
    space: 0.25,
  },
  {
    id: 'rain88',
    name: 'Deštivá Praha',
    style: 'Boom bap',
    mood: 'Melancholie · déšť za oknem · klavír',
    bpm: 88,
    swing: 0.15,
    energy: 'medium',
    key: 37,
    scale: 'harmonic',
    chords: [0, 3, 5, 4],
    kick: ['X.........X.....', 'X......x..X.....', 'X.........X..x..', 'X......x..x.....'],
    kickType: 'punch',
    snare: ['....X.......X...', '....X.......X..g'],
    hat: ['x.x.x.x.x.x.x.x.', 'x.x.x.xxx.x.x.x.'],
    perc: '.......x.......x',
    percType: 'rim',
    bass: [
      [0, _, _, _, _, _, _, _, _, _, 0, _, _, _, _, _],
      [0, _, _, _, _, _, _, _, _, _, -3, _, _, _, -1, _],
    ],
    bassType: 'sub',
    bassLen: 6,
    keys: ['x.......x.......', 'x.....x.....x...'],
    keysType: 'piano',
    lead: [
      [4, _, _, _, _, _, 2, _, 4, _, _, _, 7, _, _, _],
      [5, _, _, _, _, _, _, _, 3, _, _, _, _, _, _, _],
      [4, _, _, _, _, _, 2, _, 0, _, _, _, _, _, _, _],
      [1, _, _, _, _, _, _, _, -1, _, _, _, _, _, _, _],
    ],
    leadType: 'bell',
    leadLen: 6,
    tone: 6000,
    space: 0.5,
    vinyl: true,
    rain: true,
  },
  {
    id: 'garage90',
    name: 'Garážová kapela',
    style: 'Old school',
    mood: 'Jednoduchý a pevný · kravský zvonec',
    bpm: 90,
    swing: 0.05,
    energy: 'medium',
    key: 40,
    scale: 'minor',
    chords: [0, 0, 2, 3],
    kick: ['X.......X.......', 'X.......X.x.....', 'X.......X.......', 'X.x.....X...x...'],
    kickType: 'punch',
    snare: '....X.......X...',
    clap: '....x.......x...',
    hat: 'x.x.x.x.x.x.x.x.',
    perc: ['......x.........', '......x.......x.'],
    percType: 'cowbell',
    bass: [
      [0, _, _, _, 0, _, _, _, 2, _, _, _, 3, _, _, _],
      [0, _, _, _, 7, _, _, _, 4, _, _, _, 2, _, _, _],
    ],
    bassType: 'square',
    bassLen: 2,
    keys: ['x...............', 'x.....x.........'],
    keysType: 'pluck',
    lead: [7, _, 7, _, _, _, 6, _, 4, _, _, _, _, _, _, _],
    leadType: 'pluck',
    leadLen: 2,
    space: 0.15,
  },
  {
    id: 'chill85',
    name: 'Prokouřenej sklep',
    style: 'Chill boom bap',
    mood: 'Zaprášené bicí · kývání hlavou',
    bpm: 85,
    swing: 0.2,
    energy: 'low',
    key: 38,
    scale: 'minor',
    chords: [0, 0, 3, 2],
    ninth: true,
    kick: ['X.....x...x.....', 'X......x..x.....'],
    kickType: 'soft',
    snare: ['....X.......X...', '....X.......X.g.'],
    hat: ['x.x.x.x.x.x.x.xx', 'x.x.x.x.x.x.x.x.'],
    perc: '.......x......x.',
    percType: 'rim',
    bass: [
      [0, _, _, _, _, _, _, 0, _, _, 2, _, _, _, 4, _],
      [0, _, _, _, _, _, _, 0, _, _, 4, _, _, _, 3, _],
    ],
    bassType: 'sub',
    bassLen: 5,
    keys: ['x.........x.....', 'x.....x.........'],
    keysType: 'rhodes',
    lead: [
      [_, _, _, _, _, _, _, _, 9, _, 7, _, _, _, _, _],
      [_, _, _, _, 6, _, _, _, 4, _, _, _, _, _, _, _],
      [3, _, _, _, 5, _, _, _, 7, _, _, _, _, _, _, _],
      [9, _, _, _, _, _, _, _, 8, _, _, _, 6, _, _, _],
    ],
    leadType: 'flute',
    leadLen: 4,
    tone: 4000,
    space: 0.3,
    vinyl: true,
  },
  {
    id: 'boombap94',
    name: 'Sídliště 94',
    style: 'Boom bap',
    mood: 'Klasika · pevná kopačka · žestě',
    bpm: 94,
    swing: 0.12,
    energy: 'medium',
    key: 36,
    scale: 'minor',
    chords: [0, 2, 5, 4],
    kick: ['X......x..X.....', 'X......x..X..x..', 'X.x....x..X.....', 'X......x..X.....'],
    kickType: 'punch',
    snare: ['....X.......X...', '....X.......X..g', '....X..g....X...', '....X.......X...'],
    hat: 'x.x.x.x.x.x.x.x.',
    openHat: ['..............x.', '................'],
    bass: [
      [0, _, _, _, _, _, _, 0, _, _, 0, _, _, _, 4, _],
      [0, _, _, _, _, _, _, 0, _, _, 2, _, _, _, -1, _],
    ],
    bassType: 'saw',
    bassLen: 3,
    keys: ['x.....x.........', 'x.....x...x.....'],
    keysType: 'piano',
    lead: [
      [_, _, _, _, _, _, _, _, _, _, 9, _, 7, _, _, _],
      [_, _, _, _, _, _, _, _, _, _, 11, _, 9, _, _, _],
      [_, _, _, _, _, _, _, _, _, _, 12, _, 11, _, _, _],
      [_, _, _, _, _, _, _, _, 11, _, _, _, 8, _, 10, _],
    ],
    leadType: 'horn',
    leadLen: 2,
    tone: 7000,
    space: 0.25,
    vinyl: true,
  },
  {
    id: 'lofi78',
    name: 'Ranní kafe',
    style: 'Lo-fi',
    mood: 'Mlha za oknem · hrací strojek',
    bpm: 78,
    swing: 0.22,
    energy: 'low',
    key: 41,
    scale: 'major',
    chords: [0, 5, 3, 4],
    ninth: true,
    kick: ['X.......x.x.....', 'X......x..x.....'],
    kickType: 'soft',
    snare: '....x.......x...',
    hat: 'x.x.x.x.x.x.x.x.',
    perc: ['..x...x...x...x.', '..x...x...x..xx.'],
    percType: 'shaker',
    bass: [
      [0, _, _, _, _, _, _, _, 2, _, _, _, _, _, _, _],
      [0, _, _, _, _, _, _, _, 4, _, _, _, _, _, _, _],
    ],
    bassType: 'sub',
    bassLen: 7,
    keys: ['x.......x.......', 'x.........x.....'],
    keysType: 'rhodes',
    lead: [
      [9, _, _, _, _, _, 7, _, _, _, 6, _, _, _, 4, _],
      [5, _, _, _, _, _, _, _, 7, _, _, _, 9, _, _, _],
      [10, _, _, _, _, _, 9, _, _, _, _, _, 7, _, _, _],
      [8, _, _, _, _, _, _, _, 6, _, _, _, _, _, _, _],
    ],
    leadType: 'bell',
    leadLen: 4,
    tone: 3500,
    space: 0.45,
    vinyl: true,
  },
  {
    id: 'funk108',
    name: 'Diskoška',
    style: 'Funk',
    mood: 'Groove · pohupování · žestě',
    bpm: 108,
    swing: 0.08,
    energy: 'medium',
    key: 40,
    scale: 'dorian',
    chords: [0, 0, 3, 3],
    kick: ['X..x..x...x..x..', 'X..x..x...x.....'],
    kickType: 'punch',
    snare: ['....X..x....X...', '....X..g....X.gx'],
    hat: 'xxxxxxxxxxxxxxxx',
    openHat: '......x.......x.',
    perc: ['................', '..x.......x.....'],
    percType: 'cowbell',
    bass: [
      [0, _, 7, 0, _, 6, _, 4, _, 0, _, 2, 3, _, 4, _],
      [0, _, 7, 0, _, 6, _, 4, _, 0, _, 0, 7, _, 6, 4],
    ],
    bassType: 'square',
    bassLen: 1,
    keys: ['..x...x...x...x.', '..x...x...x..xx.'],
    keysType: 'pluck',
    lead: [
      [_, _, _, _, _, _, _, _, _, _, _, _, 9, _, 7, _],
      [_, _, _, _, _, _, _, _, _, _, _, _, 11, _, 9, _],
      [_, _, _, _, _, _, _, _, _, _, _, _, 10, _, 12, _],
      [_, _, _, _, _, _, _, _, _, _, _, _, 11, _, 10, _],
    ],
    leadType: 'horn',
    leadLen: 2,
    space: 0.2,
  },
  {
    id: 'party124',
    name: 'Půlnoční parket',
    style: 'Párty house',
    mood: 'Ruce nahoru · Silvestr',
    bpm: 124,
    swing: 0,
    energy: 'high',
    key: 33,
    scale: 'minor',
    chords: [0, 5, 2, 6],
    kick: 'X...X...X...X...',
    kickType: 'punch',
    snare: '................',
    clap: '....x.......x...',
    hat: '..x...x...x...x.',
    openHat: '..x...x...x...x.',
    perc: '.x.x.x.x.x.x.x.x',
    percType: 'shaker',
    bass: [_, _, 7, _, _, _, 7, _, _, _, 7, _, _, _, 7, 0],
    bassType: 'saw',
    bassLen: 1,
    keys: ['x..x..x.........', 'x..x..x...x..x..'],
    keysType: 'pluck',
    lead: [7, _, 9, _, 11, _, 9, _, 7, _, 9, _, 11, _, 14, _],
    leadRel: true,
    leadType: 'pluck',
    leadLen: 1,
    space: 0.3,
    riser: true,
  },
  {
    id: 'trap140',
    name: 'Zimní trap',
    style: 'Trap',
    mood: 'Těžké 808 · rychlé hihaty · zvonky',
    bpm: 140,
    swing: 0,
    energy: 'high',
    key: 34,
    scale: 'harmonic',
    chords: [0, 0, 5, 4],
    kick: ['X......x..X.....', 'X......x..X..x..', 'X.........X.....', 'X......x.xX.....'],
    kickType: '808',
    snare: '........X.......',
    clap: '........x.......',
    hat: ['x.x.x.xrx.x.x.x.', 'x.x.x.x.x.xrx.rr', 'x.x.x.xtx.x.x.x.', 'x.x.x.x.rrrrx.x.'],
    bass: [
      [0, _, _, _, _, _, _, 0, _, _, 0, _, _, _, _, _],
      [0, _, _, _, _, _, _, 7, _, _, 0, _, _, _, -1, _],
    ],
    bassType: '808',
    bassLen: 6,
    glide: true,
    keys: 'x...............',
    keysType: 'pad',
    lead: [
      [7, _, _, 9, _, _, 8, _, 7, _, _, _, 4, _, _, _],
      [7, _, _, 9, _, _, 11, _, 10, _, _, _, 9, _, _, _],
      [12, _, _, 11, _, _, 9, _, 7, _, _, _, _, _, _, _],
      [11, _, _, _, 13, _, _, _, 8, _, _, _, 6, _, _, _],
    ],
    leadType: 'bell',
    leadLen: 3,
    layersB: ['keys'],
    space: 0.3,
    riser: true,
  },
  {
    id: 'drill144',
    name: 'Mrazivá drill',
    style: 'Drill',
    mood: 'Temné · klouzavé basy',
    bpm: 144,
    swing: 0,
    energy: 'high',
    key: 37,
    scale: 'phrygian',
    chords: [0, 1, 0, 5],
    kick: ['X.....x...X.....', 'X.....x.....x...'],
    kickType: '808',
    snare: ['......X.......X.', '......X.....x...'],
    hat: ['x..x..x.x.x..x..', 'x..x..x.x.xr.x..', 'x..x..x.x.x..x..', 'x..x.tx.x.x..xrr'],
    perc: '...x.......x....',
    percType: 'rim',
    bass: [
      [0, _, _, _, _, _, 0, _, _, _, 2, _, _, _, 1, _],
      [0, _, _, _, _, _, 7, _, _, _, 0, _, _, _, -1, _],
    ],
    bassType: '808',
    bassLen: 4,
    glide: true,
    keys: 'x.......x.......',
    keysType: 'pad',
    lead: [
      [7, _, _, 8, _, _, 7, _, _, _, 4, _, _, _, _, _],
      [10, _, _, _, 9, _, _, 8, _, _, _, _, _, _, _, _],
      [7, _, _, 8, _, _, 7, _, _, _, 11, _, _, _, _, _],
      [12, _, _, _, 11, _, _, _, 9, _, _, _, 7, _, _, _],
    ],
    leadType: 'bell',
    leadLen: 3,
    layersB: ['keys'],
    space: 0.35,
  },
  {
    id: 'fast170',
    name: 'Ohňostroj',
    style: 'Rychlovka',
    mood: 'Pro odvážné · 170 BPM',
    bpm: 170,
    swing: 0,
    energy: 'high',
    key: 38,
    scale: 'minor',
    chords: [0, 3, 2, 4],
    kick: ['X.........X.....', 'X.........X..x..', 'X.......x.X.....', 'X.........X.....'],
    kickType: 'punch',
    snare: ['....X.......X...', '....X.......X...', '....X..g....X...', '....X.......X.gg'],
    hat: ['x.x.x.x.x.x.x.x.', 'x.x.x.xxx.x.x.xx'],
    bass: [
      [0, _, _, _, _, _, _, _, _, _, 0, _, _, _, _, _],
      [0, _, _, _, _, _, 0, _, _, _, 4, _, _, _, 2, _],
    ],
    bassType: 'saw',
    bassLen: 3,
    keys: 'x...............',
    keysType: 'pad',
    lead: [7, _, 9, _, 11, _, 9, _, 7, _, 9, _, 11, _, 9, _],
    leadRel: true,
    leadType: 'pluck',
    leadLen: 1,
    space: 0.25,
    riser: true,
  },
];

export const DEFAULT_BEAT = 'boombap94';

/** sorted by tempo, slowest first */
export const BEATS: Beat[] = [...ALL_BEATS].sort((a, b) => a.bpm - b.bpm);

export function getBeat(id: string): Beat {
  return BEATS.find((b) => b.id === id) ?? BEATS.find((b) => b.id === DEFAULT_BEAT)!;
}
