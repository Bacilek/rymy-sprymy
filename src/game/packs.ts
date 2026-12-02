import basic from './words/basic.json';
import party from './words/party.json';
import hard from './words/hard.json';
import adult from './words/adult.json';
import slavkov from './words/slavkov.json';
import politics from './words/politics.json';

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
export const PACKS: WordPack[] = [basic, party, hard, politics, slavkov, adult];

/** old (Czech) pack ids → current ids, so saved settings and old share links keep working */
const LEGACY_IDS: Record<string, string> = { zakladni: 'basic', silvestr: 'party', tezky: 'hard', dospeli: 'adult' };
export const normalizePackId = (id: string) => LEGACY_IDS[id] ?? id;

export const DEFAULT_PACKS = PACKS.filter((p) => p.defaultOn).map((p) => p.id);

export function packWordCount(p: WordPack) {
  return p.groups.reduce((n, g) => n + g.words.length, 0);
}
