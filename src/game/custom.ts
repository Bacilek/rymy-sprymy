// Words typed by the player: one line = one rhyme group, words separated by commas.

export const CUSTOM_ID = 'custom';
/** keeps share links well under server URL limits */
export const CUSTOM_MAX = 1500;

/** Only lines with at least 2 different words count; a word is used once. */
export function parseCustom(text: string): string[][] {
  const seen = new Set<string>();
  const groups: string[][] = [];
  for (const line of text.split(/[\n;]/)) {
    const words: string[] = [];
    const local = new Set<string>();
    for (const raw of line.split(',')) {
      const w = raw.trim().slice(0, 30);
      const k = w.toLowerCase();
      if (!w || seen.has(k) || local.has(k)) continue;
      local.add(k);
      words.push(w);
    }
    if (words.length < 2) continue;
    local.forEach((k) => seen.add(k));
    groups.push(words);
  }
  return groups;
}

/** compact form for the URL, and back into textarea text */
export const encodeCustom = (groups: string[][]) => groups.map((g) => g.join(',')).join(';');
export const decodeCustom = (param: string) =>
  parseCustom(param.slice(0, CUSTOM_MAX))
    .map((g) => g.join(', '))
    .join('\n');
