// Web Audio beat engine with a lookahead scheduler.
// The visual position (ball) is derived from AudioContext time, never from timers.
import { SCALES, type Beat, type Layer, type Pat, type Steps, type StepsPat } from './beats';

const LOOKAHEAD = 0.15; // seconds scheduled ahead
const TICK_MS = 25;

export interface Position {
  bar: number; // 0-based, counts the count-in bars too
  beat: number; // 0..3
  phase: number; // 0..1 inside the beat
  totalBeats: number; // fractional beats since start
}

export interface StartOptions {
  countInBars: number;
  /** bars of real music after the count-in; Infinity for preview */
  bars: number;
  onEnd?: () => void;
}

/** reverb send level: 0 dry, 1 little, 2 medium, 3 lots */
type Send = 0 | 1 | 2 | 3;

const midiToHz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

const DRUM_VEL: Record<string, number> = { X: 1, x: 0.75, g: 0.3, r: 0.7, t: 0.7 };

/** Pattern for a given bar (single pattern or per-bar list). */
function patFor(p: Pat | undefined, bar: number): string | undefined {
  if (!p) return undefined;
  return typeof p === 'string' ? p : p[bar % p.length];
}

function stepsFor(p: StepsPat | undefined, bar: number): Steps | undefined {
  if (!p) return undefined;
  return Array.isArray(p[0]) ? (p as Steps[])[bar % p.length] : (p as Steps);
}

/** MIDI note of a scale degree (any integer, negative = below the key root). */
function degree(b: Beat, d: number): number {
  const sc = SCALES[b.scale];
  const oct = Math.floor(d / 7);
  const i = ((d % 7) + 7) % 7;
  return b.key + sc[i] + 12 * oct;
}

interface Chain {
  bus: GainNode;
  nodes: AudioNode[];
  sends: GainNode[];
  ambient: AudioScheduledSourceNode[];
  ambientGain: GainNode | null;
}

class BeatEngine {
  ctx: AudioContext | null = null;
  private master!: GainNode;
  /** stream with the beat only (for recording mixes) */
  beatStream: MediaStreamAudioDestinationNode | null = null;
  private noise!: AudioBuffer;
  private ir!: AudioBuffer;
  private comp!: DynamicsCompressorNode;
  private chain: Chain | null = null;

  private beat: Beat | null = null;
  private opts: StartOptions | null = null;
  private startTime = 0;
  private nextStep = 0; // global 16th index
  private timer: number | null = null;
  private endTimer: number | null = null;
  private volume = 0.9;
  private lastBassHz = 0;
  private lastBassEnd = 0;
  private lastLeadHz = 0;
  /** bumped by every stop(), so a start() still waiting for resume() can bail out */
  private run = 0;

  ensure(): AudioContext {
    if (this.ctx) return this.ctx;
    const ctx = new AudioContext({ latencyHint: 'interactive' });
    this.ctx = ctx;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    comp.attack.value = 0.005;
    comp.release.value = 0.15;
    this.master = ctx.createGain();
    this.master.gain.value = this.volume;
    comp.connect(this.master);
    this.master.connect(ctx.destination);
    this.beatStream = ctx.createMediaStreamDestination();
    comp.connect(this.beatStream);
    this.comp = comp;

    const sr = ctx.sampleRate;
    this.noise = ctx.createBuffer(1, sr * 2, sr);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    // synthetic room impulse response
    const len = Math.floor(sr * 2.2);
    this.ir = ctx.createBuffer(2, len, sr);
    for (let c = 0; c < 2; c++) {
      const ch = this.ir.getChannelData(c);
      for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    }
    return ctx;
  }

  /** Send the (post-compressor) beat into another node, e.g. a recording mix */
  tapBeat(node: AudioNode) {
    this.ensure();
    this.comp.connect(node);
  }

  untapBeat(node: AudioNode) {
    try {
      this.comp.disconnect(node);
    } catch {
      /* not connected */
    }
  }

  setVolume(v: number) {
    this.volume = v;
    if (this.ctx) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.02);
  }

  get playing() {
    return this.timer !== null;
  }

  get currentBeat() {
    return this.beat;
  }

  async start(beat: Beat, opts: StartOptions) {
    this.stop();
    const run = this.run;
    const ctx = this.ensure();
    if (ctx.state !== 'running') await ctx.resume();
    if (run !== this.run) return;
    this.beat = beat;
    this.opts = opts;
    this.startTime = ctx.currentTime + 0.12;
    this.nextStep = 0;
    this.lastBassHz = 0;
    this.lastLeadHz = 0;
    this.chain = this.makeChain(beat, this.startTime + opts.countInBars * (240 / beat.bpm));
    this.timer = window.setInterval(() => this.schedule(), TICK_MS);
    this.schedule();
  }

  stop() {
    this.run++;
    if (this.timer !== null) window.clearInterval(this.timer);
    if (this.endTimer !== null) window.clearTimeout(this.endTimer);
    this.timer = null;
    this.endTimer = null;
    this.beat = null;
    this.opts = null;
    if (this.ctx && this.chain) this.teardown(this.chain, this.ctx.currentTime, 0.05);
    this.chain = null;
  }

  /** Bus with tone filter + reverb for one run. */
  private makeChain(b: Beat, musicStart: number): Chain {
    const ctx = this.ctx!;
    const bus = ctx.createGain();
    const tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = b.tone ?? 18000;
    tone.Q.value = 0.5;
    bus.connect(tone).connect(this.comp);

    const conv = ctx.createConvolver();
    conv.buffer = this.ir;
    const ret = ctx.createGain();
    ret.gain.value = (b.space ?? 0.2) * 0.9;
    conv.connect(ret).connect(bus);
    const sends = [0.12, 0.35, 0.7].map((v) => {
      const g = ctx.createGain();
      g.gain.value = v;
      g.connect(conv);
      return g;
    });

    const chain: Chain = { bus, nodes: [tone, conv, ret, ...sends], sends, ambient: [], ambientGain: null };

    if (b.vinyl || b.rain) {
      const ag = ctx.createGain();
      ag.gain.setValueAtTime(0.0001, ctx.currentTime);
      ag.gain.exponentialRampToValueAtTime(1, musicStart + 0.3);
      ag.connect(bus);
      chain.ambientGain = ag;
      chain.nodes.push(ag);
      const loop = (filters: [BiquadFilterType, number][], gain: number, rate: number) => {
        const src = ctx.createBufferSource();
        src.buffer = this.noise;
        src.loop = true;
        src.playbackRate.value = rate;
        let node: AudioNode = src;
        for (const [type, freq] of filters) {
          const f = ctx.createBiquadFilter();
          f.type = type;
          f.frequency.value = freq;
          node = node.connect(f);
          chain.nodes.push(f);
        }
        const g = ctx.createGain();
        g.gain.value = gain;
        node.connect(g).connect(ag);
        chain.nodes.push(g);
        src.start(ctx.currentTime);
        chain.ambient.push(src);
      };
      if (b.vinyl) loop([['highpass', 4500]], 0.012, 1);
      if (b.rain) {
        loop([['lowpass', 1600], ['highpass', 250]], 0.05, 0.93);
        loop([['bandpass', 5000]], 0.012, 1.07);
      }
    }
    return chain;
  }

  private teardown(chain: Chain, at: number, fade: number) {
    const ctx = this.ctx!;
    chain.bus.gain.setValueAtTime(chain.bus.gain.value, at);
    chain.bus.gain.linearRampToValueAtTime(0, at + fade);
    for (const s of chain.ambient) {
      try {
        s.stop(at + fade + 0.05);
      } catch {
        /* already stopped */
      }
    }
    const ms = (at - ctx.currentTime + fade) * 1000 + 300;
    setTimeout(() => {
      chain.bus.disconnect();
      for (const n of chain.nodes) n.disconnect();
    }, ms);
  }

  /** Seconds per beat for the running beat */
  get secondsPerBeat() {
    return this.beat ? 60 / this.beat.bpm : 0.5;
  }

  /** Audio-clock time of a given beat index (for recording/timing) */
  timeOfBeat(totalBeats: number) {
    return this.startTime + totalBeats * this.secondsPerBeat;
  }

  getPosition(): Position | null {
    if (!this.ctx || !this.beat) return null;
    const latency = (this.ctx.outputLatency || 0) + (this.ctx.baseLatency || 0);
    const t = this.ctx.currentTime - latency - this.startTime;
    if (t < 0) return { bar: 0, beat: 0, phase: 0, totalBeats: 0 };
    const totalBeats = t / this.secondsPerBeat;
    const whole = Math.floor(totalBeats);
    return {
      bar: Math.floor(whole / 4),
      beat: whole % 4,
      phase: totalBeats - whole,
      totalBeats,
    };
  }

  private schedule() {
    const ctx = this.ctx!;
    const beat = this.beat;
    const opts = this.opts;
    if (!beat || !opts) return;
    const stepDur = 60 / beat.bpm / 4;
    const totalBars = opts.countInBars + opts.bars;
    while (true) {
      const bar = Math.floor(this.nextStep / 16);
      const step = this.nextStep % 16;
      let time = this.startTime + this.nextStep * stepDur;
      if (step % 2 === 1) time += beat.swing * stepDur;
      if (time > ctx.currentTime + LOOKAHEAD) break;

      if (bar >= totalBars) {
        // final hit on the downbeat after the last bar, then end
        this.kick(beat, time, 1);
        this.crash(time, 1);
        const chain = this.chain;
        if (chain) {
          const root = degree(beat, beat.chords[0]);
          this.bass(beat, root, time, stepDur * 8, false);
          this.chord(beat, beat.chords[0], time, beat.keysType ?? 'pad', stepDur * 2);
          this.teardown(chain, time + 1.6, 0.6);
          this.chain = null;
        }
        const ms = (time - ctx.currentTime) * 1000 + 1200;
        const done = opts.onEnd;
        if (this.timer !== null) window.clearInterval(this.timer);
        this.timer = null;
        this.endTimer = window.setTimeout(() => {
          this.endTimer = null;
          this.beat = null;
          this.opts = null;
          done?.();
        }, ms);
        return;
      }

      if (bar < opts.countInBars) this.playCountIn(step, time);
      else this.playStep(beat, bar - opts.countInBars, step, time, stepDur);
      this.nextStep++;
    }
  }

  private playCountIn(step: number, time: number) {
    if (step % 4 === 0) this.click(time, step === 0);
    if (step % 2 === 0) this.hat(time, 0.25, false);
  }

  /** Replace the end of a snare pattern with a fill. */
  private fillSnare(b: Beat, base: string): string {
    const a = base.split('');
    if (b.energy === 'low') {
      a[13] = 'g';
      a[15] = 'x';
    } else if (b.energy === 'medium') {
      a[13] = 'g';
      a[14] = 'x';
      a[15] = 'X';
    } else {
      a[13] = 'x';
      a[14] = 'r';
      a[15] = 'r';
    }
    return a.join('');
  }

  private playStep(b: Beat, bar: number, step: number, time: number, stepDur: number) {
    const inPhrase = bar % 8;
    const fillBar = inPhrase === 7;
    const dropBar = bar % 16 === 15;
    const sectionB = inPhrase >= 4;
    const layersB: Layer[] = b.layersB ?? ['lead'];
    const on = (layer: Layer) => !layersB.includes(layer) || sectionB;
    const human = () => (b.swing > 0 ? (Math.random() - 0.5) * 0.006 : 0);
    const dropped = dropBar && step >= 12;

    // phrase markers
    if (step === 0 && bar > 0 && inPhrase === 0) this.crash(time, b.energy === 'low' ? 0.5 : 0.8);
    if (step === 0 && fillBar && b.riser) this.riser(time, stepDur * 16);

    // drums
    const k = patFor(b.kick, bar)?.[step] ?? '.';
    if (k !== '.' && !dropped) this.kick(b, time, k === 'X' ? 1 : 0.8);

    let snarePat = patFor(b.snare, bar) ?? '................';
    if (fillBar) snarePat = this.fillSnare(b, snarePat);
    this.drum(snarePat[step], time + human(), stepDur, (t, v) => this.snare(t, v));

    const c = patFor(b.clap, bar)?.[step] ?? '.';
    if (c !== '.') this.clap(time);

    const fillHat = fillBar && step >= 14;
    const h = patFor(b.hat, bar)?.[step] ?? '.';
    if (!fillHat)
      this.drum(h, time + human(), stepDur, (t, v) =>
        this.hat(t, (step % 4 === 0 ? 0.5 : step % 2 === 0 ? 0.38 : 0.28) * (0.85 + Math.random() * 0.25) * (v / 0.75), false),
      );
    const oh = patFor(b.openHat, bar)?.[step] ?? '.';
    if (oh !== '.' || (fillBar && step === 14)) this.hat(time, 0.3, true);

    const p = patFor(b.perc, bar)?.[step] ?? '.';
    if (p !== '.' && on('perc')) this.perc(b, time + human(), DRUM_VEL[p] ?? 0.75);

    if (b.vinyl && Math.random() < 0.14) this.crackle(time + Math.random() * stepDur);
    if (b.rain && Math.random() < 0.3) this.drip(time + Math.random() * stepDur);

    // harmony
    const chordDeg = b.chords[bar % b.chords.length];
    const bn = stepsFor(b.bass, bar)?.[step];
    if (bn !== null && bn !== undefined && !dropped) this.bass(b, degree(b, chordDeg + bn), time, stepDur * b.bassLen, true);

    const kk = patFor(b.keys, bar)?.[step] ?? '.';
    if (kk !== '.' && on('keys')) this.chord(b, chordDeg, time, b.keysType ?? 'pluck', stepDur);

    const ln = stepsFor(b.lead, bar)?.[step];
    if (ln !== null && ln !== undefined && on('lead')) {
      const midi = degree(b, b.leadRel ? chordDeg + ln : ln) + 24;
      this.lead(b, midi, time, stepDur * (b.leadLen ?? 2));
    }
  }

  /** Play a drum char, expanding rolls. */
  private drum(ch: string | undefined, time: number, stepDur: number, play: (t: number, vel: number) => void) {
    if (!ch || ch === '.') return;
    const vel = DRUM_VEL[ch] ?? 0.75;
    if (ch === 'r') {
      play(time, vel);
      play(time + stepDur / 2, vel * 0.8);
    } else if (ch === 't') {
      for (let i = 0; i < 3; i++) play(time + (i * stepDur) / 3, vel * (0.7 + i * 0.15));
    } else play(time, vel);
  }

  // ---------- routing ----------
  private out(node: AudioNode, send: Send) {
    const chain = this.chain;
    if (!chain) {
      node.connect(this.comp);
      return;
    }
    node.connect(chain.bus);
    if (send > 0) node.connect(chain.sends[send - 1]);
  }

  // ---------- instruments ----------
  private env(g: GainNode, t: number, peak: number, decay: number, attack = 0.002) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }

  private osc(type: OscillatorType, hz: number, t: number, stop: number) {
    const o = this.ctx!.createOscillator();
    o.type = type;
    o.frequency.value = hz;
    o.start(t);
    o.stop(stop);
    return o;
  }

  private kick(b: Beat, t: number, vel: number) {
    const ctx = this.ctx!;
    const type = b.kickType ?? 'boom';
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    const [f0, f1, sweep, decay, peak] =
      type === 'punch'
        ? [190, 48, 0.07, 0.3, 1.15]
        : type === 'soft'
          ? [120, 44, 0.09, 0.32, 0.95]
          : type === '808'
            ? [150, 50, 0.05, 0.28, 1.0]
            : [160, 42, 0.12, 0.42, 1.1];
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + sweep);
    this.env(g, t, peak * vel, decay);
    o.connect(g);
    this.out(g, 0);
    o.start(t);
    o.stop(t + decay + 0.1);
    if (type === 'punch' || type === '808') this.noiseHit(t, 'highpass', 3500, 0.25 * vel, 0.012, 0.7, 0);
  }

  private noiseHit(t: number, filter: BiquadFilterType, freq: number, peak: number, decay: number, q = 0.7, send: Send = 0) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.playbackRate.value = 0.8 + Math.random() * 0.4;
    const f = ctx.createBiquadFilter();
    f.type = filter;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    this.env(g, t, peak, decay);
    src.connect(f).connect(g);
    this.out(g, send);
    src.start(t, Math.random() * Math.max(0, 1.8 - decay));
    src.stop(t + decay + 0.05);
  }

  private snare(t: number, vel: number) {
    const ctx = this.ctx!;
    const ghost = vel < 0.4;
    this.noiseHit(t, 'highpass', 1400, 0.7 * vel, ghost ? 0.08 : 0.2, 0.7, ghost ? 0 : 2);
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(220, t);
    o.frequency.exponentialRampToValueAtTime(160, t + 0.08);
    this.env(g, t, 0.5 * vel, 0.1);
    o.connect(g);
    this.out(g, ghost ? 0 : 1);
    o.start(t);
    o.stop(t + 0.15);
  }

  private clap(t: number) {
    for (let i = 0; i < 3; i++) this.noiseHit(t + i * 0.011, 'bandpass', 1600, 0.5, i === 2 ? 0.18 : 0.02, 1.2, i === 2 ? 3 : 0);
  }

  private hat(t: number, vel: number, open: boolean) {
    this.noiseHit(t, 'highpass', open ? 7000 : 8500, vel * 0.5, open ? 0.28 : 0.045, 0.7, open ? 1 : 0);
  }

  private crash(t: number, vel: number) {
    this.noiseHit(t, 'highpass', 5000, 0.35 * vel, 1.4, 0.7, 2);
  }

  private riser(t: number, dur: number) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 2;
    f.frequency.setValueAtTime(400, t);
    f.frequency.exponentialRampToValueAtTime(7000, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.14, t + dur * 0.97);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g);
    this.out(g, 2);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  private crackle(t: number) {
    this.noiseHit(t, 'highpass', 2500, 0.02 + Math.random() * 0.08, 0.003, 0.7, 0);
  }

  private drip(t: number) {
    this.noiseHit(t, 'bandpass', 2500 + Math.random() * 3000, 0.04 + Math.random() * 0.05, 0.012, 6, 1);
  }

  private perc(b: Beat, t: number, vel: number) {
    const ctx = this.ctx!;
    const type = b.percType ?? 'rim';
    if (type === 'shaker') {
      const g = ctx.createGain();
      const src = ctx.createBufferSource();
      src.buffer = this.noise;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 7000;
      f.Q.value = 1.5;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.18 * vel, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
      src.connect(f).connect(g);
      this.out(g, 0);
      src.start(t, Math.random());
      src.stop(t + 0.1);
      return;
    }
    if (type === 'cowbell') {
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 800;
      f.Q.value = 1.2;
      const g = ctx.createGain();
      this.env(g, t, 0.16 * vel, 0.18);
      f.connect(g);
      this.out(g, 1);
      for (const hz of [587, 845]) this.osc('square', hz, t, t + 0.25).connect(f);
      return;
    }
    // rim
    const g = ctx.createGain();
    this.env(g, t, 0.22 * vel, 0.03);
    this.osc('triangle', 1700, t, t + 0.06).connect(g);
    this.out(g, 1);
    this.noiseHit(t, 'bandpass', 3000, 0.15 * vel, 0.02, 2, 0);
  }

  private click(t: number, accent: boolean) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = accent ? 1760 : 1320;
    this.env(g, t, 0.35, 0.06);
    o.connect(g);
    this.out(g, 0);
    o.start(t);
    o.stop(t + 0.1);
  }

  private bass(b: Beat, note: number, t: number, dur: number, allowGlide: boolean) {
    const ctx = this.ctx!;
    const hz = midiToHz(note);
    const g = ctx.createGain();
    const type = b.bassType;

    if (type === 'sub' || type === '808') {
      const o = ctx.createOscillator();
      o.type = 'sine';
      const glide = allowGlide && b.glide && this.lastBassHz > 0 && t - this.lastBassEnd < 0.3;
      if (glide) {
        o.frequency.setValueAtTime(this.lastBassHz, t);
        o.frequency.exponentialRampToValueAtTime(hz, t + 0.08);
      } else {
        o.frequency.setValueAtTime(hz * (type === '808' ? 1.6 : 1.12), t);
        o.frequency.exponentialRampToValueAtTime(hz, t + (type === '808' ? 0.05 : 0.03));
      }
      // an octave-up overtone so the bass is audible on phone/laptop speakers
      const over = ctx.createOscillator();
      over.type = 'triangle';
      over.frequency.value = hz * 2;
      const og = ctx.createGain();
      og.gain.value = type === '808' ? 0.12 : 0.08;
      over.connect(og).connect(g);
      if (type === '808') {
        const sh = ctx.createWaveShaper();
        const curve = new Float32Array(256);
        for (let i = 0; i < 256; i++) curve[i] = Math.tanh(((i / 255) * 2 - 1) * 2.5);
        sh.curve = curve;
        o.connect(sh).connect(g);
      } else o.connect(g);
      const peak = type === '808' ? 0.75 : 0.85;
      const tail = type === '808' ? 0.25 : 0.06;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + 0.01);
      g.gain.setValueAtTime(peak, t + dur * 0.75);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur + tail);
      this.out(g, 0);
      for (const x of [o, over]) {
        x.start(t);
        x.stop(t + dur + tail + 0.05);
      }
    } else {
      const o = this.osc(type === 'saw' ? 'sawtooth' : 'square', hz, t, t + dur + 0.05);
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(1100, t);
      f.frequency.exponentialRampToValueAtTime(220, t + dur);
      f.Q.value = 4;
      const sub = this.osc('sine', hz, t, t + dur + 0.05);
      const sg = ctx.createGain();
      sg.gain.value = 1.4;
      sub.connect(sg).connect(g);
      o.connect(f).connect(g);
      const peak = 0.3;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + 0.008);
      g.gain.setValueAtTime(peak, t + dur * 0.7);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      this.out(g, 0);
    }
    this.lastBassHz = hz;
    this.lastBassEnd = t + dur;
  }

  /** Diatonic 7th chord on a scale degree, voiced close around the middle register. */
  private chord(b: Beat, deg: number, t: number, type: 'rhodes' | 'piano' | 'pluck' | 'pad', stepDur: number) {
    const ctx = this.ctx!;
    const lo = b.key + 19;
    const degs = [deg, deg + 2, deg + 4, deg + 6];
    if (b.ninth) degs.push(deg + 8);
    const notes = degs.map((d) => {
      let n = degree(b, d) + 24;
      while (n < lo) n += 12;
      while (n >= lo + 12) n -= 12;
      return n;
    });
    if (type === 'piano') notes.push(degree(b, deg) + 12);

    const decay =
      type === 'pad' ? stepDur * 14 : type === 'rhodes' ? stepDur * 7 : type === 'piano' ? stepDur * 10 : stepDur * 1.5;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    if (type === 'piano') {
      f.frequency.setValueAtTime(3200, t);
      f.frequency.exponentialRampToValueAtTime(900, t + decay * 0.6);
    } else f.frequency.value = type === 'pluck' ? 2400 : 1300;
    const g = ctx.createGain();
    const peak = (type === 'pad' ? 0.36 : 0.48) / notes.length;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + (type === 'pad' ? 0.25 : 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    f.connect(g);
    this.out(g, type === 'pad' ? 3 : 2);
    for (const n of notes) {
      const hz = midiToHz(n);
      if (type === 'piano') {
        this.osc('triangle', hz, t, t + decay + 0.05).connect(f);
        const h = this.osc('sine', hz * 2, t, t + decay + 0.05);
        const hg = ctx.createGain();
        hg.gain.value = 0.35;
        h.connect(hg).connect(f);
      } else if (type === 'rhodes') {
        this.osc('sine', hz, t, t + decay + 0.05).connect(f);
        const h = this.osc('triangle', hz, t, t + decay + 0.05);
        const hg = ctx.createGain();
        hg.gain.value = 0.4;
        h.connect(hg).connect(f);
      } else {
        for (const det of type === 'pad' ? [-7, 7] : [0]) {
          const o = this.osc(type === 'pluck' ? 'square' : 'sawtooth', hz, t, t + decay + 0.05);
          o.detune.value = det;
          o.connect(f);
        }
      }
    }
  }

  private lead(b: Beat, midi: number, t: number, dur: number) {
    const ctx = this.ctx!;
    const type = b.leadType ?? 'bell';
    const hz = midiToHz(midi);
    const g = ctx.createGain();
    const end = t + Math.max(dur, 0.12);

    if (type === 'bell') {
      // 2-op FM: bright attack that mellows out
      const ring = Math.max(dur * 1.5, 0.9);
      const car = this.osc('sine', hz, t, t + ring + 0.05);
      const mod = this.osc('sine', hz * 2, t, t + ring + 0.05);
      const mg = ctx.createGain();
      mg.gain.setValueAtTime(hz * 1.6, t);
      mg.gain.exponentialRampToValueAtTime(hz * 0.05, t + 0.35);
      mod.connect(mg).connect(car.frequency);
      this.env(g, t, 0.11, ring);
      car.connect(g);
      this.out(g, 3);
    } else if (type === 'flute') {
      const o = this.osc('sine', hz, t, end + 0.15);
      const o2 = this.osc('triangle', hz, t, end + 0.15);
      const o2g = ctx.createGain();
      o2g.gain.value = 0.3;
      const lfo = this.osc('sine', 5, t, end + 0.15);
      const lg = ctx.createGain();
      lg.gain.setValueAtTime(0, t);
      lg.gain.linearRampToValueAtTime(hz * 0.006, t + 0.25);
      lfo.connect(lg);
      lg.connect(o.frequency);
      lg.connect(o2.frequency);
      o.connect(g);
      o2.connect(o2g).connect(g);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.09, t + 0.06);
      g.gain.setValueAtTime(0.09, end);
      g.gain.exponentialRampToValueAtTime(0.0001, end + 0.12);
      this.noiseHit(t, 'bandpass', hz * 2, 0.025, 0.08, 3, 2);
      this.out(g, 2);
    } else if (type === 'synth') {
      // G-funk style whistle: glide + vibrato
      const o = this.osc('sawtooth', hz, t, end + 0.15);
      if (this.lastLeadHz > 0) {
        o.frequency.setValueAtTime(this.lastLeadHz, t);
        o.frequency.exponentialRampToValueAtTime(hz, t + 0.09);
      }
      const lfo = this.osc('sine', 5.5, t, end + 0.15);
      const lg = ctx.createGain();
      lg.gain.setValueAtTime(0, t);
      lg.gain.linearRampToValueAtTime(hz * 0.012, t + 0.3);
      lfo.connect(lg).connect(o.frequency);
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 1800;
      o.connect(f).connect(g);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.06, t + 0.04);
      g.gain.setValueAtTime(0.06, end);
      g.gain.exponentialRampToValueAtTime(0.0001, end + 0.15);
      this.out(g, 2);
    } else if (type === 'horn') {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.Q.value = 1;
      f.frequency.setValueAtTime(500, t);
      f.frequency.exponentialRampToValueAtTime(2600, t + 0.04);
      f.frequency.exponentialRampToValueAtTime(1200, end);
      for (const det of [-9, 0, 9]) {
        const o = this.osc('sawtooth', hz, t, end + 0.12);
        o.detune.value = det;
        o.connect(f);
      }
      f.connect(g);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.05, t + 0.02);
      g.gain.setValueAtTime(0.05, end - 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, end + 0.1);
      this.out(g, 2);
    } else {
      // pluck
      const o = this.osc('square', hz, t, end + 0.1);
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(3200, t);
      f.frequency.exponentialRampToValueAtTime(350, end);
      o.connect(f).connect(g);
      this.env(g, t, 0.06, Math.max(dur, 0.15));
      this.out(g, 2);
    }
    this.lastLeadHz = hz;
  }
}

export const engine = new BeatEngine();
