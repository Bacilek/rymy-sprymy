// Web Audio beat engine with a lookahead scheduler.
// The visual position (ball) is derived from AudioContext time, never from timers.
import type { Beat } from './beats';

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

const midiToHz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

class BeatEngine {
  ctx: AudioContext | null = null;
  private master!: GainNode;
  private beatBus!: GainNode;
  /** stream with the beat only (for recording mixes) */
  beatStream: MediaStreamAudioDestinationNode | null = null;
  private noise!: AudioBuffer;
  private comp!: DynamicsCompressorNode;

  private beat: Beat | null = null;
  private opts: StartOptions | null = null;
  private startTime = 0;
  private nextStep = 0; // global 16th index
  private timer: number | null = null;
  private endTimer: number | null = null;
  private volume = 0.9;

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
    this.beatBus = ctx.createGain();
    this.beatBus.connect(comp);
    comp.connect(this.master);
    this.master.connect(ctx.destination);
    this.beatStream = ctx.createMediaStreamDestination();
    comp.connect(this.beatStream);
    this.comp = comp;

    const len = ctx.sampleRate;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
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
    const ctx = this.ensure();
    if (ctx.state !== 'running') await ctx.resume();
    this.beat = beat;
    this.opts = opts;
    this.startTime = ctx.currentTime + 0.12;
    this.nextStep = 0;
    this.timer = window.setInterval(() => this.schedule(), TICK_MS);
    this.schedule();
  }

  stop() {
    if (this.timer !== null) window.clearInterval(this.timer);
    if (this.endTimer !== null) window.clearTimeout(this.endTimer);
    this.timer = null;
    this.endTimer = null;
    this.beat = null;
    this.opts = null;
    // quick fade of anything already scheduled
    if (this.ctx) {
      const old = this.beatBus;
      const t = this.ctx.currentTime;
      old.gain.setValueAtTime(old.gain.value, t);
      old.gain.linearRampToValueAtTime(0, t + 0.05);
      setTimeout(() => old.disconnect(), 300);
      const fresh = this.ctx.createGain();
      fresh.connect(this.comp);
      this.beatBus = fresh;
    }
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
        this.kick(time, 1);
        this.crash(time);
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

  private playStep(b: Beat, bar: number, step: number, time: number, stepDur: number) {
    const hit = (p: string | undefined) => (p ? p[step] : '.');
    const k = hit(b.kick);
    if (k !== '.') this.kick(time, k === 'X' ? 1 : 0.8);
    const s = hit(b.snare);
    if (s !== '.') this.snare(time, s === 'X' ? 1 : 0.55);
    if (hit(b.clap) !== '.') this.clap(time);
    const h = hit(b.hat);
    if (h !== '.') this.hat(time, step % 4 === 0 ? 0.5 : 0.32, false);
    if (hit(b.openHat) !== '.') this.hat(time, 0.3, true);

    const root = b.key + b.chords[bar % b.chords.length];
    const bn = b.bass[step];
    if (bn !== null && bn !== undefined) this.bass(b, root + bn, time, stepDur * b.bassLen);
    if (hit(b.keys) !== '.') this.chord(b, root + 24, time, b.keysType ?? 'pluck', stepDur);
  }

  // ---------- instruments ----------
  private env(g: GainNode, t: number, peak: number, decay: number, attack = 0.002) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }

  private kick(t: number, vel: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(160, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    this.env(g, t, 1.1 * vel, 0.42);
    o.connect(g).connect(this.beatBus);
    o.start(t);
    o.stop(t + 0.5);
  }

  private noiseHit(t: number, filter: BiquadFilterType, freq: number, peak: number, decay: number, q = 0.7) {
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
    src.connect(f).connect(g).connect(this.beatBus);
    src.start(t, Math.random() * 0.5);
    src.stop(t + decay + 0.05);
  }

  private snare(t: number, vel: number) {
    const ctx = this.ctx!;
    this.noiseHit(t, 'highpass', 1400, 0.7 * vel, 0.2);
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(220, t);
    o.frequency.exponentialRampToValueAtTime(160, t + 0.08);
    this.env(g, t, 0.5 * vel, 0.1);
    o.connect(g).connect(this.beatBus);
    o.start(t);
    o.stop(t + 0.15);
  }

  private clap(t: number) {
    for (let i = 0; i < 3; i++) this.noiseHit(t + i * 0.011, 'bandpass', 1600, 0.5, i === 2 ? 0.18 : 0.02, 1.2);
  }

  private hat(t: number, vel: number, open: boolean) {
    this.noiseHit(t, 'highpass', open ? 7000 : 8500, vel * 0.5, open ? 0.28 : 0.045);
  }

  private crash(t: number) {
    this.noiseHit(t, 'highpass', 5000, 0.35, 1.4);
  }

  private click(t: number, accent: boolean) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = accent ? 1760 : 1320;
    this.env(g, t, 0.35, 0.06);
    o.connect(g).connect(this.beatBus);
    o.start(t);
    o.stop(t + 0.1);
  }

  private bass(b: Beat, note: number, t: number, dur: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const f = ctx.createBiquadFilter();
    const hz = midiToHz(note);
    if (b.bassType === 'sub') {
      o.type = 'sine';
      o.frequency.setValueAtTime(hz * 1.5, t);
      o.frequency.exponentialRampToValueAtTime(hz, t + 0.04);
      f.type = 'lowpass';
      f.frequency.value = 400;
    } else {
      o.type = b.bassType === 'saw' ? 'sawtooth' : 'square';
      o.frequency.value = hz;
      f.type = 'lowpass';
      f.frequency.setValueAtTime(900, t);
      f.frequency.exponentialRampToValueAtTime(220, t + dur);
      f.Q.value = 4;
    }
    const peak = b.bassType === 'sub' ? 0.9 : 0.35;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.01);
    g.gain.setValueAtTime(peak, t + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f).connect(g).connect(this.beatBus);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private chord(b: Beat, root: number, t: number, type: 'rhodes' | 'pluck' | 'pad', stepDur: number) {
    const ctx = this.ctx!;
    const third = b.minor ? 3 : 4;
    const notes = [root, root + third, root + 7, root + (b.minor ? 10 : 11)];
    const decay = type === 'pad' ? stepDur * 14 : type === 'rhodes' ? stepDur * 7 : stepDur * 1.5;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = type === 'pluck' ? 2400 : 1300;
    const g = ctx.createGain();
    const peak = type === 'pad' ? 0.09 : 0.12;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + (type === 'pad' ? 0.25 : 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    f.connect(g).connect(this.beatBus);
    for (const n of notes) {
      for (const det of type === 'pad' ? [-7, 7] : [0]) {
        const o = ctx.createOscillator();
        o.type = type === 'pluck' ? 'square' : type === 'pad' ? 'sawtooth' : 'triangle';
        o.frequency.value = midiToHz(n);
        o.detune.value = det;
        o.connect(f);
        o.start(t);
        o.stop(t + decay + 0.05);
      }
    }
  }
}

export const engine = new BeatEngine();
