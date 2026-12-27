import { CUSTOM_ID, CUSTOM_MAX, parseCustom } from '../game/custom';
import { DEFAULT_PACKS } from '../game/packs';
import type { Settings } from '../game/settings';

interface Props {
  settings: Settings;
  onChange: (patch: Partial<Settings>) => void;
}

export default function CustomWords({ settings: s, onChange }: Props) {
  const shared = s.sharedWords;
  const text = shared || s.customWords;
  const groups = parseCustom(text);
  const on = s.packs.includes(CUSTOM_ID);
  const count = groups.reduce((n, g) => n + g.length, 0);
  const lines = text.split('\n').filter((l) => l.trim()).length;

  /** packs after the custom words changed: switched on with the first group, off with the last */
  const packsFor = (next: string) => {
    const had = groups.length > 0;
    const has = parseCustom(next).length > 0;
    if (has && !had && !on) return [...s.packs, CUSTOM_ID];
    if (!has && on) {
      const rest = s.packs.filter((p) => p !== CUSTOM_ID);
      return rest.length ? rest : DEFAULT_PACKS;
    }
    return s.packs;
  };

  const toggle = () => {
    const next = on ? s.packs.filter((p) => p !== CUSTOM_ID) : [...s.packs, CUSTOM_ID];
    if (next.length > 0) onChange({ packs: next });
  };

  // editing shared words makes them a normal (saved) list, so ask before replacing own ones
  const keep = () => {
    const merged = [s.customWords.trim(), shared].filter(Boolean).join('\n').slice(0, CUSTOM_MAX);
    onChange({ customWords: merged, sharedWords: '' });
  };

  return (
    <>
      {shared ? (
        <>
          <p className="hint">
            Tahle slova přišla v odkazu. Tvoje uložená slova zůstala, jak byla.
          </p>
          <div className="custom-actions">
            <button className="btn" onClick={keep}>
              ＋ Přidat k mým
            </button>
            <button className="btn" onClick={() => onChange({ sharedWords: '', packs: parseCustom(s.customWords).length ? s.packs : packsFor('') })}>
              Zahodit
            </button>
          </div>
        </>
      ) : (
        <p className="hint">Jeden řádek = jedna skupina rýmů (aspoň 2 slova oddělená čárkou). Pro AAAA dej 4 a víc.</p>
      )}
      <textarea
        className="players"
        rows={4}
        maxLength={CUSTOM_MAX}
        value={text}
        readOnly={!!shared}
        aria-label="Vlastní slova"
        placeholder={'Pepa, sklepa, slepa\nchata, lopata, Agáta, vata'}
        onChange={(e) => onChange({ customWords: e.target.value, packs: packsFor(e.target.value) })}
      />
      <p className="hint custom-status">
        {groups.length === 0 ? 'Zatím žádná skupina.' : `Skupin: ${groups.length} · slov: ${count}`}
        {lines > groups.length && ' · některé řádky se nepočítají (málo slov nebo opakování)'}
      </p>
      {groups.length > 0 && (
        <>
          <label className="inline">
            <input type="checkbox" checked={on} onChange={toggle} />
            Hrát s vlastními slovy
          </label>
          <p className="hint">Sdílený odkaz je obsahuje, takže je uvidí každý, komu ho pošleš.</p>
        </>
      )}
    </>
  );
}
