import { useState } from 'react';
import { BEATS, ENERGY_LABEL } from '../audio/beats';
import { PACKS, packWordCount } from '../game/packs';
import { DISPLAYS, LENGTHS, SCHEMES } from '../game/scheme';
import type { Settings } from '../game/settings';
import CustomWords from './CustomWords';
import MicSetup from './MicSetup';
import Modal from './Modal';

export type SetupTab = 'words' | 'beat' | 'players' | 'sound';
const TABS: { id: SetupTab; label: string }[] = [
  { id: 'words', label: '📝 Slova' },
  { id: 'beat', label: '🥁 Beat' },
  { id: 'players', label: '🎉 Hráči' },
  { id: 'sound', label: '🎙 Zvuk' },
];

interface Props {
  settings: Settings;
  initialTab: SetupTab;
  previewing: boolean;
  onPlay: () => void;
  onStop: () => void;
  onChange: (patch: Partial<Settings>) => void;
  onClose: () => void;
}

export default function SetupModal({ settings: s, initialTab, previewing, onPlay, onStop, onChange, onClose }: Props) {
  const [tab, setTab] = useState(initialTab);
  const [playersText, setPlayersText] = useState(s.players.join('\n'));

  const togglePack = (id: string) => {
    const has = s.packs.includes(id);
    const next = has ? s.packs.filter((p) => p !== id) : [...s.packs, id];
    if (next.length > 0) onChange({ packs: next });
  };

  const savePlayers = (text: string) => {
    setPlayersText(text);
    const players = text
      .split(/[\n,]/)
      .map((p) => p.trim())
      .filter(Boolean)
      .slice(0, 20);
    onChange({ players });
  };

  return (
    <Modal title="Nastavení hry" onClose={onClose}>
      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)} role="tab" aria-selected={tab === t.id}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'words' && (
        <>
      <h3 className="eyebrow">Balíčky slov</h3>
      <div className="packs">
        {PACKS.map((p) => {
          const on = s.packs.includes(p.id);
          return (
            <button key={p.id} className={'pack' + (on ? ' on' : '')} onClick={() => togglePack(p.id)} aria-pressed={on}>
              <span className="pack-emoji">{p.emoji}</span>
              <span className="pack-text">
                <b>{p.name}</b>
                <small>
                  {p.description} · {packWordCount(p)} slov
                </small>
              </span>
              <span className="toggle" />
            </button>
          );
        })}
      </div>

      <h3 className="eyebrow">Vlastní slova</h3>
      <CustomWords settings={s} onChange={onChange} />

      <h3 className="eyebrow">Rýmové schéma</h3>
      <div className="seg wrap">
        {SCHEMES.map((x) => (
          <button key={x.id} className={s.scheme === x.id ? 'on' : ''} onClick={() => onChange({ scheme: x.id })} title={x.hint}>
            <b>{x.label}</b>
            <small>{x.hint}</small>
          </button>
        ))}
      </div>

      <h3 className="eyebrow">Délka</h3>
      <div className="seg">
        {LENGTHS.map((l) => (
          <button key={l} className={s.length === l ? 'on' : ''} onClick={() => onChange({ length: l })}>
            <b>{l}</b> taktů
          </button>
        ))}
      </div>

      <h3 className="eyebrow">Zobrazení slov</h3>
      <div className="seg wrap">
        {DISPLAYS.map((d) => (
          <button key={d.id} className={s.display === d.id ? 'on' : ''} onClick={() => onChange({ display: d.id })}>
            <b>{d.label}</b>
            <small>{d.hint}</small>
          </button>
        ))}
      </div>

        </>
      )}

      {tab === 'beat' && (
        <>
          <p className="hint">Klikni na beat a hned ho uslyšíš. Dalším klikem ho zastavíš.</p>
          <div className="beat-list">
            {BEATS.map((b) => {
              const on = s.beatId === b.id;
              return (
                <button
                  key={b.id}
                  className={'beat-item' + (on ? ' on' : '')}
                  onClick={() => {
                    if (on && previewing) return onStop();
                    onChange({ beatId: b.id });
                    onPlay();
                  }}
                  aria-pressed={on}
                >
                  <b>
                    {on && previewing ? '■ ' : '▶ '}
                    {b.name}
                  </b>
                  <small>
                    {b.bpm} BPM · {b.style} · {ENERGY_LABEL[b.energy]}
                  </small>
                </button>
              );
            })}
          </div>
        </>
      )}

      {tab === 'players' && (
        <>
      <h3 className="eyebrow">Režim</h3>
      <label className="inline">
        <input
          type="checkbox"
          checked={s.mode === 'party'}
          onChange={(e) => onChange({ mode: e.target.checked ? 'party' : 'practice' })}
        />
        Párty – hráči se střídají
      </label>
      <h3 className="eyebrow">Hráči</h3>
      <p className="hint">Jedno jméno na řádek (nebo oddělené čárkou). V režimu Párty se hráči střídají.</p>
      <textarea
        className="players"
        rows={4}
        value={playersText}
        placeholder={'Petr\nJana\nTonda'}
        onChange={(e) => {
          savePlayers(e.target.value);
          if (e.target.value.trim() && s.mode !== 'party') onChange({ mode: 'party' });
        }}
      />
      <label className="inline">
        Střídat po
        <select value={s.barsPerTurn} onChange={(e) => onChange({ barsPerTurn: Number(e.target.value) })}>
          {[1, 2, 4, 8, 16].map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
        taktech
      </label>
        </>
      )}

      {tab === 'sound' && (
        <>
      <h3 className="eyebrow">Mikrofon & nahrávání</h3>
      <MicSetup settings={s} onChange={onChange} />

      <h3 className="eyebrow">Ostatní</h3>
      <label className="inline">
        <input type="checkbox" checked={s.countIn} onChange={(e) => onChange({ countIn: e.target.checked })} />
        Odpočet jeden takt před startem
      </label>
      <label className="inline">
        <input type="checkbox" checked={s.big} onChange={(e) => onChange({ big: e.target.checked })} />
        Velký režim (projektor / TV)
      </label>
      <label className="inline">
        Hlasitost
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={s.volume}
          onChange={(e) => onChange({ volume: Number(e.target.value) })}
        />
      </label>

        </>
      )}

      <button className="btn primary full" onClick={onClose}>
        Hotovo
      </button>
    </Modal>
  );
}
