import zakladni from './words/zakladni.json';
import silvestr from './words/silvestr.json';
import tezky from './words/tezky.json';
import dospeli from './words/dospeli.json';

export interface WordPack {
  id: string;
  name: string;
  description: string;
  emoji: string;
  adult: boolean;
  defaultOn: boolean;
  groups: { words: string[] }[];
}

// Add new packs here (see docs/WORDS.md)
export const PACKS: WordPack[] = [zakladni, silvestr, tezky, dospeli];

export const DEFAULT_PACKS = PACKS.filter((p) => p.defaultOn).map((p) => p.id);

export function packWordCount(p: WordPack) {
  return p.groups.reduce((n, g) => n + g.words.length, 0);
}
