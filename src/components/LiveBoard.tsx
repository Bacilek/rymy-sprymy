import { useEffect, useRef, useState } from 'react';
import { engine } from '../audio/engine';
import { barLabel, type Bar, type WordDisplay } from '../game/scheme';

const RHYME_COLORS = ['#ffcf3f', '#ff4f8b', '#3fd8ff', '#8dff6a', '#c78bff', '#ff9a3f'];
export const rhymeColor = (id: number) => RHYME_COLORS[id % RHYME_COLORS.length];

interface Props {
  bars: Bar[];
  display: WordDisplay;
  playing: boolean;
  countInBars: number;
  players: string[]; // empty = no rotation
  barsPerTurn: number;
  onBarChange?: (bar: number) => void;
}

const UPCOMING = 4;

/** lets CSS shrink long words so they don't break in the middle */
const fit = (text: string) => ({ '--len': Math.max(5, text.length) }) as React.CSSProperties;

export function playerFor(bar: number, players: string[], barsPerTurn: number) {
  if (players.length === 0 || bar < 0) return null;
  return players[Math.floor(bar / barsPerTurn) % players.length];
}

export default function LiveBoard({ bars, display, playing, countInBars, players, barsPerTurn, onBarChange }: Props) {
  const [cur, setCur] = useState<number>(playing ? -countInBars : 0);
  const laneRef = useRef<HTMLDivElement>(null);
  const ballRef = useRef<HTMLDivElement>(null);
  const cellRefs = useRef<(HTMLDivElement | null)[]>([]);
  const curRef = useRef(cur);
  const countRef = useRef<HTMLSpanElement>(null);
  const totalBars = bars.length;

  useEffect(() => {
    if (!playing) {
      curRef.current = 0;
      setCur(0);
    }
  }, [playing]);

  // animation loop: everything derived from the audio clock
  useEffect(() => {
    let raf = 0;
    let lastBeat = -1;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const lane = laneRef.current;
      const ball = ballRef.current;
      if (!lane || !ball) return;
      const laneBox = lane.getBoundingClientRect();
      const centers = cellRefs.current.map((c) => {
        if (!c) return 0;
        const r = c.getBoundingClientRect();
        return r.left - laneBox.left + r.width / 2;
      });
      const pos = playing ? engine.getPosition() : null;
      if (!pos) {
        ball.style.transform = `translate(${centers[0]}px, 0px)`;
        ball.classList.remove('squash');
        return;
      }
      const gameBar = pos.bar - countInBars;
      if (gameBar >= totalBars) {
        // song is over (final crash ringing out): park the ball on the last tile
        ball.style.transform = `translate(${centers[3]}px, 0px)`;
        ball.classList.remove('squash');
        return;
      }
      if (gameBar !== curRef.current) {
        curRef.current = gameBar;
        setCur(gameBar);
        onBarChange?.(gameBar);
      }
      if (gameBar < 0 && countRef.current) countRef.current.textContent = String(pos.beat + 1);
      const from = centers[pos.beat];
      const to = centers[(pos.beat + 1) % 4];
      const p = pos.phase;
      const x = from + (to - from) * p;
      // peak stays inside the free space above the tiles (never over the labels)
      const h = Math.max(20, laneBox.height - (cellRefs.current[0]?.offsetHeight ?? 0) - ball.offsetHeight);
      const y = -h * 4 * p * (1 - p);
      ball.style.transform = `translate(${x}px, ${y}px)`;
      ball.classList.toggle('squash', p < 0.08 || p > 0.97);
      const beatKey = pos.bar * 4 + pos.beat;
      if (beatKey !== lastBeat) {
        lastBeat = beatKey;
        cellRefs.current.forEach((c, i) => {
          if (!c) return;
          c.classList.remove('hit');
          if (i === pos.beat) {
            void c.offsetWidth; // restart animation
            c.classList.add('hit');
          }
        });
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [playing, countInBars, onBarChange, totalBars]);

  const counting = playing && cur < 0;
  const bar = counting ? null : bars[Math.max(0, Math.min(cur, bars.length - 1))];
  const label = bar ? barLabel(bar, display) : null;
  const player = playerFor(cur, players, barsPerTurn);
  const nextPlayer = playerFor(cur + 1, players, barsPerTurn);
  const switching = playing && players.length > 1 && cur >= 0 && nextPlayer !== player && cur + 1 < bars.length;
  const startIdx = counting ? 0 : cur + 1;
  const upcoming = bars.slice(startIdx, startIdx + UPCOMING);

  return (
    <section className="board">
      <div className="board-head">
        <div>
          <div className="eyebrow">{playing ? 'Živě' : 'Připraveno'}</div>
          <h2>
            {counting ? 'Připrav se…' : playing ? `Takt ${cur + 1} / ${bars.length}` : `Tvých ${bars.length} taktů`}
          </h2>
        </div>
        {players.length > 0 && (
          <div className={'turn' + (switching ? ' switching' : '')}>
            <div className="eyebrow">{switching ? `Za takt: ${nextPlayer}` : 'Na řadě'}</div>
            <div className="turn-name">{counting ? players[0] : player ?? players[0]}</div>
          </div>
        )}
      </div>

      <div className="progress" aria-hidden="true">
        <div style={{ width: playing && cur >= 0 ? `${((cur + 1) / bars.length) * 100}%` : '0%' }} />
      </div>

      <div className="lane-labels">
        <span>Skládej verš</span>
        <span className="land">
          Rým na <b>4 →</b>
        </span>
      </div>

      <div className="lane" ref={laneRef}>
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            ref={(el) => {
              cellRefs.current[i] = el;
            }}
            className={'cell' + (i === 3 ? ' target' : '')}
            style={i === 3 && bar ? ({ '--rc': rhymeColor(bar.rhymeId) } as React.CSSProperties) : undefined}
          >
            {i < 3 && <span className="beat-num">{i + 1}</span>}
            {i === 3 &&
              (counting ? (
                <span className="word count" ref={countRef}>
                  1
                </span>
              ) : (
                bar && (
                  <>
                    <span className="letter">{bar.letter}</span>
                    <span
                      key={cur}
                      className={'word pop' + (label!.hidden ? ' hidden-word' : '')}
                      style={fit(label!.text)}
                    >
                      {label!.text}
                    </span>
                  </>
                )
              ))}
          </div>
        ))}
        <div className="ball" ref={ballRef} />
      </div>

      <div className="upcoming">
        <div className="eyebrow">{counting ? 'Začínáme' : 'Další takty'}</div>
        {upcoming.length === 0 && <div className="row empty">Poslední takt – dorým to! 🔥</div>}
        {upcoming.map((b) => {
          const l = barLabel(b, display);
          const pl = playerFor(b.index, players, barsPerTurn);
          return (
            <div className="row" key={b.index} style={{ '--rc': rhymeColor(b.rhymeId) } as React.CSSProperties}>
              <div className="mini">
                <span className="row-num">{b.index + 1}</span>
              </div>
              <div className="mini span2">{players.length > 0 && <span className="row-player">{pl}</span>}</div>
              <div className="mini target">
                <span className="letter">{b.letter}</span>
                <span className={'mini-word' + (l.hidden ? ' hidden-word' : '')} style={fit(l.text)}>
                  {l.text}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
