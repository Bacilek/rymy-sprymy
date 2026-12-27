import { useEffect, useRef, useState } from 'react';
import { listMics, openMic, unlockMicLabels } from '../audio/recorder';
import type { Settings } from '../game/settings';

interface Props {
  settings: Settings;
  onChange: (patch: Partial<Settings>) => void;
}

export default function MicSetup({ settings: s, onChange }: Props) {
  const [mics, setMics] = useState<MediaDeviceInfo[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [level, setLevel] = useState(0);
  const supported = typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;
  const meterCtx = useRef<AudioContext | null>(null);
  // read through a ref so dragging the slider doesn't reopen the microphone
  const boost = useRef(s.micBoost);
  boost.current = s.micBoost;

  const refresh = async () => {
    try {
      setMics(await listMics());
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    void refresh();
    navigator.mediaDevices?.addEventListener?.('devicechange', refresh);
    return () => navigator.mediaDevices?.removeEventListener?.('devicechange', refresh);
  }, []);

  const unlock = async () => {
    setError(null);
    try {
      await unlockMicLabels();
      await refresh();
    } catch {
      setError('Prohlížeč nepovolil mikrofon. Povol ho v nastavení stránky (ikona zámku vedle adresy).');
    }
  };

  // live level meter for the selected mic
  useEffect(() => {
    if (!s.record || !supported) return;
    let stream: MediaStream | null = null;
    let raf = 0;
    let cancelled = false;
    (async () => {
      try {
        stream = await openMic(s.micId || undefined);
        setError(null);
        if (cancelled) return stream.getTracks().forEach((t) => t.stop());
        void refresh();
        const ctx = new AudioContext();
        meterCtx.current = ctx;
        const src = ctx.createMediaStreamSource(stream);
        const an = ctx.createAnalyser();
        an.fftSize = 512;
        src.connect(an);
        const buf = new Float32Array(an.fftSize);
        const tick = () => {
          an.getFloatTimeDomainData(buf);
          let peak = 0;
          for (const v of buf) peak = Math.max(peak, Math.abs(v));
          setLevel(Math.min(1, peak * boost.current));
          raf = requestAnimationFrame(tick);
        };
        tick();
      } catch {
        setError('Mikrofon se nepodařilo otevřít.');
      }
    })();
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
      void meterCtx.current?.close();
      meterCtx.current = null;
    };
  }, [s.record, s.micId, supported]);

  if (!supported) return <p className="hint">Tenhle prohlížeč neumí nahrávat zvuk.</p>;

  const hasLabels = mics.some((m) => m.label);

  return (
    <div className="mic-setup">
      <label className="inline">
        <input type="checkbox" checked={s.record} onChange={(e) => onChange({ record: e.target.checked })} />
        Nahrávat každé kolo (hlas + beat) – nahrávka se dá přehrát a stáhnout
      </label>
      {s.record && (
        <>
          <label className="inline">
            Mikrofon
            <select value={s.micId} onChange={(e) => onChange({ micId: e.target.value })}>
              <option value="">Výchozí</option>
              {mics.map((m, i) => (
                <option key={m.deviceId || i} value={m.deviceId}>
                  {m.label || `Mikrofon ${i + 1}`}
                </option>
              ))}
            </select>
            {!hasLabels && (
              <button className="btn" type="button" onClick={unlock}>
                Povolit
              </button>
            )}
          </label>
          <div className="meter" aria-label="Hlasitost mikrofonu">
            <div className="meter-fill" style={{ width: `${Math.round(level * 100)}%` }} />
          </div>
          <label className="inline">
            Zesílení mikrofonu
            <input
              type="range"
              min={0.5}
              max={4}
              step={0.1}
              value={s.micBoost}
              onChange={(e) => onChange({ micBoost: Number(e.target.value) })}
            />
            <span>{s.micBoost.toFixed(1)}×</span>
          </label>
          <p className="hint">
            Tip: se sluchátky bude nahrávka čistší. Bez nich mikrofon chytá i beat z reproduktorů.
          </p>
        </>
      )}
      {error && <p className="hint error">{error}</p>}
    </div>
  );
}
