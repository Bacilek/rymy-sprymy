// Records microphone + beat into one audio file (MediaRecorder).
// The mic is never sent to the speakers (no feedback); it is only mixed into the recording.
import { engine } from './engine';

export interface Recording {
  id: string;
  url: string;
  blob: Blob;
  name: string;
  ext: string;
  date: Date;
  seconds: number;
}

export async function listMics(): Promise<MediaDeviceInfo[]> {
  if (!navigator.mediaDevices?.enumerateDevices) return [];
  const all = await navigator.mediaDevices.enumerateDevices();
  return all.filter((d) => d.kind === 'audioinput');
}

/** Ask for permission once so device labels become visible */
export async function unlockMicLabels(): Promise<void> {
  const s = await navigator.mediaDevices.getUserMedia({ audio: true });
  s.getTracks().forEach((t) => t.stop());
}

export function openMic(deviceId: string | undefined) {
  return navigator.mediaDevices.getUserMedia({
    audio: {
      deviceId: deviceId ? { exact: deviceId } : undefined,
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false,
    },
  });
}

function pickMime(): { mime: string; ext: string } {
  const options = [
    { mime: 'audio/webm;codecs=opus', ext: 'webm' },
    { mime: 'audio/mp4', ext: 'm4a' },
    { mime: 'audio/ogg;codecs=opus', ext: 'ogg' },
    { mime: 'audio/webm', ext: 'webm' },
  ];
  for (const o of options) if (MediaRecorder.isTypeSupported(o.mime)) return o;
  return { mime: '', ext: 'webm' };
}

class Recorder {
  private mic: MediaStream | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private micGain: GainNode | null = null;
  private dest: MediaStreamAudioDestinationNode | null = null;
  private mr: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private startedAt = 0;
  private fmt = { mime: '', ext: 'webm' };

  get active() {
    return this.mr !== null;
  }

  async start(deviceId: string | undefined, micBoost = 1) {
    await this.cancel();
    const ctx = engine.ensure();
    if (ctx.state !== 'running') await ctx.resume();
    this.mic = await openMic(deviceId);
    this.source = ctx.createMediaStreamSource(this.mic);
    this.micGain = ctx.createGain();
    this.micGain.gain.value = micBoost;
    this.dest = ctx.createMediaStreamDestination();
    this.source.connect(this.micGain).connect(this.dest);
    engine.tapBeat(this.dest);

    this.fmt = pickMime();
    this.chunks = [];
    this.mr = new MediaRecorder(this.dest.stream, this.fmt.mime ? { mimeType: this.fmt.mime } : undefined);
    this.mr.ondataavailable = (e) => e.data.size && this.chunks.push(e.data);
    this.mr.start(500);
    this.startedAt = performance.now();
  }

  async stop(name: string): Promise<Recording | null> {
    const mr = this.mr;
    if (!mr) return null;
    const done = new Promise<void>((res) => (mr.onstop = () => res()));
    mr.stop();
    await done;
    const blob = new Blob(this.chunks, { type: this.fmt.mime || 'audio/webm' });
    const seconds = (performance.now() - this.startedAt) / 1000;
    this.release();
    if (blob.size === 0) return null;
    return {
      id: Math.random().toString(36).slice(2),
      url: URL.createObjectURL(blob),
      blob,
      name,
      ext: this.fmt.ext,
      date: new Date(),
      seconds,
    };
  }

  async cancel() {
    if (this.mr && this.mr.state !== 'inactive') {
      this.mr.onstop = null;
      this.mr.stop();
    }
    this.release();
  }

  private release() {
    if (this.dest) engine.untapBeat(this.dest);
    this.source?.disconnect();
    this.micGain?.disconnect();
    this.mic?.getTracks().forEach((t) => t.stop());
    this.mic = this.source = this.micGain = this.dest = this.mr = null;
    this.chunks = [];
  }
}

export const recorder = new Recorder();
