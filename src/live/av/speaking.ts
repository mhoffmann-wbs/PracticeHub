import { Emitter } from '../../lib/emitter';

// Who is speaking (docs/plan/25-av-upgrades.md): the level of each audio stream, measured locally
// with Web Audio. Nothing is sent over the network. Browser-only, apart from the pure decision.

/** Above this level (RMS of the waveform, 0..1) a stream counts as loud. */
export const SPEAKING_LEVEL = 0.02;
/** Speaking stays on this long after the last loud moment, so pauses between words don't flicker. */
export const SPEAKING_HOLD_MS = 600;
const POLL_MS = 120;

export interface SpeakingTrack {
  speaking: boolean;
  /** Last time the level was above SPEAKING_LEVEL. */
  loudAt: number;
}

/** The next state from a measured level. */
export function nextSpeaking(prev: SpeakingTrack, level: number, now: number): SpeakingTrack {
  if (level >= SPEAKING_LEVEL) return { speaking: true, loudAt: now };
  return { speaking: prev.speaking && now - prev.loudAt < SPEAKING_HOLD_MS, loudAt: prev.loudAt };
}

/** RMS of a waveform in 8-bit samples (128 = silence). */
export function levelOf(samples: Uint8Array): number {
  let sum = 0;
  for (const v of samples) sum += ((v - 128) / 128) ** 2;
  return samples.length ? Math.sqrt(sum / samples.length) : 0;
}

/** Watches audio streams by id and tells who is speaking. One audio context for all of them. */
export class SpeakingDetector {
  readonly events = new Emitter<{ speaking: ReadonlySet<string> }>();
  private ctx: AudioContext | null = null;
  private readonly watched = new Map<string, { stream: MediaStream; source: MediaStreamAudioSourceNode; analyser: AnalyserNode; track: SpeakingTrack }>();
  private speaking: ReadonlySet<string> = new Set();
  private timer: ReturnType<typeof setInterval> | null = null;
  private readonly buffer = new Uint8Array(512);

  /** Watches these streams (id → stream); others stop being watched. */
  watch(streams: ReadonlyMap<string, MediaStream>): void {
    for (const [id, w] of this.watched) {
      if (streams.get(id) === w.stream) continue;
      w.source.disconnect();
      this.watched.delete(id);
    }
    for (const [id, stream] of streams) {
      if (this.watched.has(id) || !stream.getAudioTracks().length) continue;
      try {
        this.ctx ??= new AudioContext();
        const source = this.ctx.createMediaStreamSource(stream);
        const analyser = this.ctx.createAnalyser();
        analyser.fftSize = this.buffer.length;
        source.connect(analyser);
        this.watched.set(id, { stream, source, analyser, track: { speaking: false, loudAt: 0 } });
      } catch {
        // No Web Audio here: no indicators, everything else works.
      }
    }
    if (this.watched.size && !this.timer) this.timer = setInterval(() => this.poll(), POLL_MS);
    if (!this.watched.size && this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.poll();
  }

  current(): ReadonlySet<string> {
    return this.speaking;
  }

  destroy(): void {
    this.watch(new Map());
    void this.ctx?.close().catch(() => undefined);
    this.ctx = null;
    this.events.clear();
  }

  private poll(): void {
    if (this.ctx?.state === 'suspended') void this.ctx.resume().catch(() => undefined);
    const now = Date.now();
    const next = new Set<string>();
    for (const [id, w] of this.watched) {
      w.analyser.getByteTimeDomainData(this.buffer);
      // A muted track still delivers silence; enabled === false means muted locally.
      const enabled = w.stream.getAudioTracks().some((t) => t.enabled);
      w.track = nextSpeaking(w.track, enabled ? levelOf(this.buffer) : 0, now);
      if (w.track.speaking) next.add(id);
    }
    if (next.size === this.speaking.size && [...next].every((id) => this.speaking.has(id))) return;
    this.speaking = next;
    this.events.emit('speaking', next);
  }
}
