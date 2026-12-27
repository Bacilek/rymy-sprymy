import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BEATS, ENERGY_LABEL, getBeat } from './audio/beats';
import { engine } from './audio/engine';
import { recorder, type Recording } from './audio/recorder';
import HelpModal from './components/HelpModal';
import LiveBoard from './components/LiveBoard';
import SetupModal, { type SetupTab } from './components/SetupModal';
import { CUSTOM_ID, parseCustom } from './game/custom';
import { PACKS, packWordCount } from './game/packs';
import { randomSeed } from './game/rng';
import { DISPLAYS, generateBars } from './game/scheme';
import { activeWords, loadSettings, loadStats, saveSettings, saveStats, shareUrl, type Settings } from './game/settings';

type Phase = 'idle' | 'playing' | 'done';

const QUICK_BEATS = ['jazz80', 'chill85', 'boombap94', 'party124'];

export default function App() {
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [stats, setStats] = useState(loadStats);
  const [phase, setPhase] = useState<Phase>('idle');
  const [previewing, setPreviewing] = useState(false);
  const [modal, setModal] = useState<SetupTab | 'help' | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const barRef = useRef(0);
  const startingRef = useRef(false);
  const toastTimer = useRef(0);

  const beat = getBeat(settings.beatId);
  const words = activeWords(settings);
  const custom = useMemo(() => parseCustom(words), [words]);
  const bars = useMemo(
    () => generateBars(settings.packs, settings.scheme, settings.length, settings.seed, custom),
    [settings.packs, settings.scheme, settings.length, settings.seed, custom],
  );
  const players = settings.mode === 'party' ? settings.players : [];
  const countInBars = settings.countIn ? 1 : 0;

  const update = useCallback((patch: Partial<Settings>) => {
    setSettings((s) => {
      const next = { ...s, ...patch };
      saveSettings(next);
      return next;
    });
  }, []);

  useEffect(() => engine.setVolume(settings.volume), [settings.volume]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  // remove share params from the address bar once loaded
  useEffect(() => {
    if (!window.location.search) return;
    if (new URLSearchParams(window.location.search).has('s')) showToast('Načtena sdílená hra – stejná slova i beat 🤝');
    window.history.replaceState(null, '', window.location.pathname);
  }, [showToast]);

  const recordBars = useCallback((played: number, finished: boolean) => {
    if (played <= 0) return;
    setStats((st) => {
      const next = {
        runs: st.runs + (finished ? 1 : 0),
        bars: st.bars + played,
        longest: Math.max(st.longest, played),
      };
      saveStats(next);
      return next;
    });
  }, []);

  const finishRecording = useCallback(async () => {
    if (!recorder.active) return;
    const stamp = new Date().toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' });
    const rec = await recorder.stop(`${beat.name} · ${stamp}`);
    if (rec) setRecordings((r) => [rec, ...r].slice(0, 20));
  }, [beat.name]);

  const start = useCallback(async () => {
    if (startingRef.current) return; // the mic prompt may still be open
    startingRef.current = true;
    void engine.ensure().resume();
    setPreviewing(false);
    engine.stop();
    barRef.current = 0;
    if (settings.record) {
      try {
        await recorder.start(settings.micId || undefined, settings.micBoost);
      } catch {
        showToast('Mikrofon nejde – hraju bez nahrávání');
      }
    }
    setPhase('playing');
    startingRef.current = false;
    await engine.start(beat, {
      countInBars,
      bars: settings.length,
      onEnd: () => {
        setPhase('done');
        recordBars(settings.length, true);
        void finishRecording();
      },
    });
  }, [beat, countInBars, settings.length, settings.record, settings.micId, settings.micBoost, recordBars, finishRecording, showToast]);

  const stop = useCallback(() => {
    engine.stop();
    if (phase === 'playing') recordBars(Math.max(0, barRef.current), false);
    void finishRecording();
    setPhase('idle');
    setPreviewing(false);
  }, [phase, recordBars, finishRecording]);

  const freshWords = useCallback(() => {
    if (phase === 'playing') return;
    update({ seed: randomSeed() });
    setPhase('idle');
  }, [phase, update]);

  const stopPreview = () => {
    if (!previewing) return;
    engine.stop();
    setPreviewing(false);
  };

  const playPreview = () => {
    if (phase === 'playing') return;
    void engine.ensure().resume(); // must happen inside the click (iOS)
    setPreviewing(true);
  };

  // (re)start the preview when it is switched on or the beat changes
  useEffect(() => {
    if (previewing) void engine.start(beat, { countInBars: 0, bars: Infinity });
  }, [previewing, beat]);

  const closeModal = () => {
    stopPreview();
    setModal(null);
  };

  // keep the screen on while a round runs (phone on the table, projector)
  useEffect(() => {
    if (phase !== 'playing' || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let over = false;
    const acquire = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const l = await navigator.wakeLock.request('screen');
        if (over) void l.release();
        else lock = l;
      } catch {
        /* battery saver etc. */
      }
    };
    void acquire();
    document.addEventListener('visibilitychange', acquire);
    return () => {
      over = true;
      document.removeEventListener('visibilitychange', acquire);
      void lock?.release();
    };
  }, [phase]);

  const share = async () => {
    const url = shareUrl(settings);
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Rýmy-Šprýmy', text: 'Zkus si zarýmovat na stejná slova!', url });
        return;
      } catch {
        /* cancelled → fall back to copy */
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      showToast('Odkaz zkopírován 📋');
    } catch {
      window.prompt('Zkopíruj odkaz:', url);
    }
  };

  const fullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.();
  };

  // keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (modal || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const tag = (e.target as HTMLElement).tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (phase === 'playing') stop();
        else void start();
      } else if (e.key === 'Escape') {
        if (phase === 'playing') stop();
        else setPhase('idle');
      } else if (e.key === 'n' || e.key === 'N') freshWords();
      else if (e.key === 'f' || e.key === 'F') fullscreen();
      else if ((e.key === 's' || e.key === 'S') && phase !== 'playing') setModal('words');
    };
    // a focused button would otherwise also "click" on space release
    const onKeyUp = (e: KeyboardEvent) => {
      if (!modal && e.code === 'Space' && (e.target as HTMLElement).tagName === 'BUTTON') e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [modal, phase, start, stop, freshWords]);

  const onBarChange = useCallback((b: number) => {
    barRef.current = b;
  }, []);

  const playing = phase === 'playing';
  const ownOn = settings.packs.includes(CUSTOM_ID) && custom.length > 0;
  const activePacks = PACKS.filter((p) => settings.packs.includes(p.id));
  const packNames = [...activePacks.map((p) => p.name), ...(ownOn ? ['Vlastní'] : [])].join(', ');
  const wordCount =
    activePacks.reduce((n, p) => n + packWordCount(p), 0) + (ownOn ? custom.reduce((n, g) => n + g.length, 0) : 0);

  return (
    <div className={'app' + (settings.big ? ' big' : '') + (playing ? ' is-playing' : '')}>
      <header className="top">
        <div className="brand">
          <span className="logo">
            <b>RÝMY</b>ŠPRÝMY
          </span>
          <span className="tagline">Freestyle po česku</span>
        </div>
        <nav className="top-actions">
          <button className="btn ghost" onClick={() => setModal('help')}>
            Nápověda
          </button>
          <button className="btn ghost" onClick={() => setModal('words')} disabled={playing}>
            ⚙ Nastavení
          </button>
          <button className="btn ghost" onClick={share}>
            Sdílet
          </button>
          <button
            className={'btn ghost' + (settings.big ? ' active' : '')}
            onClick={() => update({ big: !settings.big })}
            title="Velký režim pro projektor / TV"
            aria-label="Velký režim"
            aria-pressed={settings.big}
          >
            📺
          </button>
          {document.fullscreenEnabled && (
            <button className="btn ghost" onClick={fullscreen} title="Celá obrazovka (F)" aria-label="Celá obrazovka">
              ⛶
            </button>
          )}
        </nav>
      </header>

      <div className="hero">
        <h1>
          Hraje beat. Ty rýmuješ. <em>Trefa na čtyřku.</em>
        </h1>
        <div className="mode-toggle" role="tablist">
          <button
            className={settings.mode === 'practice' ? 'on' : ''}
            onClick={() => update({ mode: 'practice' })}
            disabled={playing}
            role="tab"
            aria-selected={settings.mode === 'practice'}
          >
            <b>Trénink</b>
            <small>Prostě flow. Bez skóre.</small>
          </button>
          <button
            className={settings.mode === 'party' ? 'on' : ''}
            onClick={() => {
              update({ mode: 'party' });
              if (settings.players.length === 0) setModal('players');
            }}
            disabled={playing}
            role="tab"
            aria-selected={settings.mode === 'party'}
          >
            <b>Párty</b>
            <small>Hráči se střídají.</small>
          </button>
        </div>
      </div>

      <main className="layout">
        <div className="stage">
          <LiveBoard
            key={settings.seed + settings.scheme + settings.length + settings.packs.join() + words}
            bars={bars}
            display={settings.display}
            playing={playing}
            countInBars={countInBars}
            players={players}
            barsPerTurn={settings.barsPerTurn}
            onBarChange={onBarChange}
          />
          <div className="controls">
            {playing ? (
              <button className="btn stop big-btn" onClick={stop}>
                ■ Stop
              </button>
            ) : (
              <button className="btn primary big-btn" onClick={start}>
                ▶ Jedem!
              </button>
            )}
            <button className="btn" onClick={freshWords} disabled={playing}>
              🔀 Nová slova
            </button>
            <label className="volume">
              <span aria-hidden="true">🔊</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.volume}
                onChange={(e) => update({ volume: Number(e.target.value) })}
                // keep space = start/stop after dragging
                onPointerUp={(e) => e.currentTarget.blur()}
                aria-label="Hlasitost"
              />
            </label>
          </div>
          <p className="keys-hint">
            <kbd>Mezerník</kbd> start / stop · <kbd>N</kbd> nová slova · <kbd>F</kbd> celá obrazovka
          </p>
        </div>

        <aside className="side">
          <div className="card">
            <div className="eyebrow">Aktuální hra</div>
            <dl className="setup-rows">
              <dt>Slova</dt>
              <dd>
                {packNames} <small>({wordCount})</small>
              </dd>
              <dt>Schéma</dt>
              <dd>
                {settings.scheme} <small>{DISPLAYS.find((d) => d.id === settings.display)?.label}</small>
              </dd>
              <dt>Délka</dt>
              <dd>{settings.length} taktů</dd>
              <dt>Beat</dt>
              <dd>
                {beat.bpm} BPM · {beat.style}
              </dd>
              {settings.mode === 'party' && (
                <>
                  <dt>Hráči</dt>
                  <dd>{settings.players.length ? settings.players.join(', ') : '—'}</dd>
                </>
              )}
            </dl>
          </div>

          <div className="card crate">
            <div className="eyebrow">Teď v bedně</div>
            <div className="beat-card">
              <button
                className={'play-preview' + (previewing ? ' on' : '')}
                onClick={previewing ? stopPreview : playPreview}
                disabled={playing}
                aria-label="Náhled beatu"
              >
                {previewing ? '■' : '▶'}
              </button>
              <div>
                <b>{beat.name}</b>
                <small>
                  {beat.bpm} BPM · {beat.style} · {ENERGY_LABEL[beat.energy]}
                </small>
                <small className="mood">{beat.mood}</small>
              </div>
            </div>
            <div className="chips">
              {BEATS.filter((b) => QUICK_BEATS.includes(b.id)).map((b) => (
                <button
                  key={b.id}
                  className={'chip-btn' + (b.id === beat.id ? ' on' : '')}
                  onClick={() => update({ beatId: b.id })}
                  disabled={playing}
                >
                  {b.style} {b.bpm}
                </button>
              ))}
              <button className="chip-btn" onClick={() => setModal('beat')} disabled={playing}>
                Všech {BEATS.length} →
              </button>
            </div>
          </div>

          {(settings.record || recordings.length > 0) && (
            <div className="card recs">
              <div className="eyebrow">
                Nahrávky {settings.record && <span className={'rec-dot' + (playing ? ' live' : '')}>● REC</span>}
              </div>
              {recordings.length === 0 && <p className="hint">Po dohrání kola se tu objeví nahrávka.</p>}
              {recordings.map((r) => (
                <div className="rec" key={r.id}>
                  <div className="rec-head">
                    <b>{r.name}</b>
                    <small>{Math.round(r.seconds)} s</small>
                  </div>
                  <audio controls src={r.url} preload="metadata" />
                  <a className="link" href={r.url} download={`rymy-sprymy-${r.date.toISOString().slice(0, 16).replace(/[:T]/g, '-')}.${r.ext}`}>
                    ⬇ Stáhnout
                  </a>
                </div>
              ))}
              {!settings.record && (
                <button className="link" onClick={() => update({ record: true })}>
                  Zapnout nahrávání
                </button>
              )}
            </div>
          )}

          <div className="card stats">
            <div>
              <span className="eyebrow">Kola</span>
              <b>{stats.runs}</b>
            </div>
            <div>
              <span className="eyebrow">Takty</span>
              <b>{stats.bars}</b>
            </div>
            <div>
              <span className="eyebrow">Nejdelší</span>
              <b>{stats.longest || '—'}</b>
            </div>
          </div>
        </aside>
      </main>

      {phase === 'done' && (
        <div className="modal-backdrop" onClick={() => setPhase('idle')}>
          <div className="modal done" onClick={(e) => e.stopPropagation()}>
            <div className="done-emoji">🔥</div>
            <h2>Hotovo!</h2>
            <p>
              {settings.length} taktů na beat <b>{beat.name}</b>. Kdo dal nejlepší rým?
            </p>
            <div className="controls">
              <button className="btn primary" onClick={start}>
                ↺ Znovu stejná slova
              </button>
              <button className="btn" onClick={freshWords}>
                🔀 Nová slova
              </button>
              <button className="btn" onClick={share}>
                Sdílet
              </button>
            </div>
          </div>
        </div>
      )}

      {modal && modal !== 'help' && (
        <SetupModal
          settings={settings}
          initialTab={modal}
          previewing={previewing}
          onPlay={playPreview}
          onStop={stopPreview}
          onChange={update}
          onClose={closeModal}
        />
      )}
      {modal === 'help' && <HelpModal onClose={closeModal} />}
      {toast && <div className="toast">{toast}</div>}

      <footer className="foot">Rýmy-Šprýmy · beaty generované v prohlížeči · nic se nenahrává bez tvého svolení</footer>
    </div>
  );
}
