// Validates word packs in src/game/words/*.json
// - each group has >= 2 words (pairs are used by AABB/ABAB/ABBA, AAAA needs groups of 4+)
// - no word appears twice within a pack
// - required fields present
import { readdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'game', 'words');
let files = [];
try {
  files = readdirSync(dir).filter((f) => f.endsWith('.json'));
} catch {
  console.log('No word packs yet.');
  process.exit(0);
}

let errors = 0;
const err = (m) => {
  console.error('✗ ' + m);
  errors++;
};

for (const f of files) {
  const pack = JSON.parse(readFileSync(join(dir, f), 'utf8'));
  for (const key of ['id', 'name', 'description', 'groups']) {
    if (!(key in pack)) err(`${f}: missing "${key}"`);
  }
  const seen = new Map();
  pack.groups.forEach((g, i) => {
    if (!Array.isArray(g.words)) return err(`${f}: group ${i} has no words array`);
    if (g.words.length < 2) err(`${f}: group ${i} (${g.words.join(', ')}) has < 2 words`);
    for (const w of g.words) {
      const k = w.toLowerCase().trim();
      if (seen.has(k)) err(`${f}: "${w}" in group ${i} duplicates group ${seen.get(k)}`);
      seen.set(k, i);
    }
  });
  const words = pack.groups.reduce((n, g) => n + g.words.length, 0);
  const quads = pack.groups.filter((g) => g.words.length >= 4).length;
  console.log(`✓ ${f}: ${pack.groups.length} groups (${quads} with 4+ words), ${words} words`);
}

if (errors) {
  console.error(`${errors} error(s)`);
  process.exit(1);
}
