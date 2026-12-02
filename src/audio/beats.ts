// Synthesized beats. Each pattern is 16 steps (16th notes) per bar.
// 'x' = hit, 'X' = accented hit, '.' = rest.
// bass: per-step semitone offset from the chord root (null = rest).
// chords: one root (semitones from key) per bar, cycling.

export type Energy = 'Nízká' | 'Střední' | 'Vysoká';

export interface Beat {
  id: string;
  name: string;
  style: string;
  mood: string;
  bpm: number;
  swing: number; // 0..0.5, delays every odd 16th
  energy: Energy;
  key: number; // MIDI note of the key root (bass octave)
  minor: boolean;
  kick: string;
  snare: string;
  clap?: string;
  hat: string;
  openHat?: string;
  bass: (number | null)[];
  bassType: 'saw' | 'sub' | 'square';
  bassLen: number; // in steps
  keys?: string; // chord stabs
  keysType?: 'rhodes' | 'pluck' | 'pad';
  chords: number[];
}

const _ = null;

export const BEATS: Beat[] = [
  {
    id: 'chill85',
    name: 'Prokouřenej sklep',
    style: 'Chill boom bap',
    mood: 'Zaprášené bicí · kývání hlavou',
    bpm: 85,
    swing: 0.2,
    energy: 'Nízká',
    key: 38,
    minor: true,
    kick: 'X.....x...x.....',
    snare: '....X.......X...',
    hat: 'x.x.x.x.x.x.x.xx',
    bass: [0, _, _, _, _, _, _, 0, _, _, 3, _, _, _, 5, _],
    bassType: 'sub',
    bassLen: 5,
    keys: 'x.........x.....',
    keysType: 'rhodes',
    chords: [0, 0, 5, 3],
  },
  {
    id: 'boombap94',
    name: 'Sídliště 94',
    style: 'Boom bap',
    mood: 'Klasika · pevná kopačka',
    bpm: 94,
    swing: 0.12,
    energy: 'Střední',
    key: 36,
    minor: true,
    kick: 'X......x..X.....',
    snare: '....X.......X..x',
    hat: 'x.x.x.x.x.x.x.x.',
    openHat: '..............x.',
    bass: [0, _, _, _, _, _, _, 0, _, _, 0, _, _, _, 7, _],
    bassType: 'saw',
    bassLen: 3,
    keys: 'x.....x.........',
    keysType: 'pluck',
    chords: [0, 3, 8, 7],
  },
  {
    id: 'lofi78',
    name: 'Ranní kafe',
    style: 'Lo-fi',
    mood: 'Mlha za oknem · pohoda',
    bpm: 78,
    swing: 0.22,
    energy: 'Nízká',
    key: 41,
    minor: false,
    kick: 'X.......x.x.....',
    snare: '....x.......x...',
    hat: 'x.xxx.x.x.xxx.x.',
    bass: [0, _, _, _, _, _, _, _, 4, _, _, _, _, _, _, _],
    bassType: 'sub',
    bassLen: 7,
    keys: 'x.......x.......',
    keysType: 'pad',
    chords: [0, 9, 5, 7],
  },
  {
    id: 'funk108',
    name: 'Diskoška',
    style: 'Funk',
    mood: 'Groove · pohupování',
    bpm: 108,
    swing: 0.08,
    energy: 'Střední',
    key: 40,
    minor: true,
    kick: 'X..x..x...x..x..',
    snare: '....X..x....X...',
    hat: 'xxxxxxxxxxxxxxxx',
    openHat: '......x.......x.',
    bass: [0, _, 12, 0, _, 10, _, 7, _, 0, _, 3, 5, _, 7, _],
    bassType: 'square',
    bassLen: 1,
    keys: '..x...x...x...x.',
    keysType: 'pluck',
    chords: [0, 0, 5, 5],
  },
  {
    id: 'party124',
    name: 'Půlnoční parket',
    style: 'Párty house',
    mood: 'Ruce nahoru · Silvestr',
    bpm: 124,
    swing: 0,
    energy: 'Vysoká',
    key: 33,
    minor: true,
    kick: 'X...X...X...X...',
    snare: '................',
    clap: '....x.......x...',
    hat: '..x...x...x...x.',
    openHat: '..x...x...x...x.',
    bass: [_, _, 12, _, _, _, 12, _, _, _, 12, _, _, _, 12, 0],
    bassType: 'saw',
    bassLen: 1,
    keys: 'x..x..x.........',
    keysType: 'pluck',
    chords: [0, 8, 3, 10],
  },
  {
    id: 'trap140',
    name: 'Zimní trap',
    style: 'Trap',
    mood: 'Těžké 808 · rychlé hihaty',
    bpm: 140,
    swing: 0,
    energy: 'Vysoká',
    key: 34,
    minor: true,
    kick: 'X......x..X.....',
    snare: '........X.......',
    clap: '........x.......',
    hat: 'x.x.x.xxx.x.x.xx',
    bass: [0, _, _, _, _, _, _, 0, _, _, 0, _, _, _, _, _],
    bassType: 'sub',
    bassLen: 6,
    keys: 'x...............',
    keysType: 'pad',
    chords: [0, 0, 8, 7],
  },
  {
    id: 'drill144',
    name: 'Mrazivá drill',
    style: 'Drill',
    mood: 'Temné · klouzavé basy',
    bpm: 144,
    swing: 0,
    energy: 'Vysoká',
    key: 37,
    minor: true,
    kick: 'X.....x...X.....',
    snare: '......X.......x.',
    hat: 'x..x..x.x.x..x..',
    bass: [0, _, _, _, _, _, 0, _, _, _, 3, _, _, _, 1, _],
    bassType: 'sub',
    bassLen: 4,
    keys: 'x.......x.......',
    keysType: 'pad',
    chords: [0, 1, 0, 8],
  },
  {
    id: 'fast170',
    name: 'Ohňostroj',
    style: 'Rychlovka',
    mood: 'Pro odvážné · 170 BPM',
    bpm: 170,
    swing: 0,
    energy: 'Vysoká',
    key: 38,
    minor: true,
    kick: 'X.........X.....',
    snare: '....X.......X...',
    hat: 'x.x.x.x.x.x.x.x.',
    bass: [0, _, _, _, _, _, _, _, _, _, 0, _, _, _, _, _],
    bassType: 'saw',
    bassLen: 4,
    chords: [0, 5, 3, 7],
  },
];

export const DEFAULT_BEAT = 'boombap94';

export function getBeat(id: string): Beat {
  return BEATS.find((b) => b.id === id) ?? BEATS.find((b) => b.id === DEFAULT_BEAT)!;
}
