import { z } from 'zod';
import { Emitter } from '../../lib/emitter';
import { readStored, writeStored } from '../../lib/storage';

// The local microphone and camera. Browser-only; the networking side is Media (src/live/net/media.ts).

/** Why A/V isn't (fully) working, worded for the user in the `liveAv.errors.*` strings. */
export type AvError = 'denied' | 'noMic' | 'noCam' | 'busy' | 'unsupported' | 'failed';

export interface LocalState {
  status: 'off' | 'starting' | 'on';
  /** null while on: listening only, because no microphone could be used. */
  stream: MediaStream | null;
  mic: boolean;
  cam: boolean;
  error: AvError | null;
}

const prefsSchema = z.object({
  /** Rejoin A/V automatically, e.g. after reloading the page (in the same session only). */
  on: z.boolean().catch(false),
  cam: z.boolean().catch(false),
  /** The live session `on` and `cam` were set in; a new session starts with both off. */
  session: z.string().optional().catch(undefined),
  micId: z.string().optional().catch(undefined),
  camId: z.string().optional().catch(undefined),
});
type Prefs = z.infer<typeof prefsSchema>;

const PREFS_KEY = 'av';

function errorOf(e: unknown): AvError {
  const name = e instanceof DOMException ? e.name : '';
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'denied';
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'noMic';
  if (name === 'NotReadableError' || name === 'AbortError') return 'busy';
  return 'failed';
}

export class LocalMedia {
  readonly events = new Emitter<{ state: LocalState }>();
  private state: LocalState;
  private prefs: Prefs = readStored(PREFS_KEY, prefsSchema) ?? { on: false, cam: false };
  /** Bumped on every start/stop, so a slow getUserMedia can't overwrite a newer state. */
  private generation = 0;

  private readonly session: string | undefined;

  /**
   * `startMuted`: join with the microphone off. `session`: the live session; whether A/V was on
   * and the camera too is remembered for it only, so a new session starts with both off.
   */
  constructor(opts: { startMuted?: boolean; session?: string } = {}) {
    this.state = { status: 'off', stream: null, mic: !opts.startMuted, cam: false, error: null };
    this.session = opts.session;
    if (this.prefs.session !== opts.session) this.prefs = { ...this.prefs, on: false, cam: false };
  }

  get(): LocalState {
    return this.state;
  }

  /** Whether the user had A/V on last time (rejoin without asking again). */
  wantsOn(): boolean {
    return this.prefs.on;
  }

  devices(): { micId?: string; camId?: string } {
    return { micId: this.prefs.micId, camId: this.prefs.camId };
  }

  /** `restarting`: a camera or device change; the state stays 'on', so peers don't see us leave and come back. */
  async start(restarting = false): Promise<void> {
    if (!navigator.mediaDevices?.getUserMedia) {
      this.set({ status: 'off', error: 'unsupported' });
      return;
    }
    const gen = ++this.generation;
    this.set(restarting ? { error: null } : { status: 'starting', error: null });
    const wantCam = this.prefs.cam;
    let stream: MediaStream | null = null;
    let error: AvError | null = null;
    try {
      stream = await this.acquire(true, wantCam);
    } catch (e) {
      error = errorOf(e);
      // A missing or blocked camera shouldn't stop voice.
      if (wantCam && error !== 'denied') {
        try {
          stream = await this.acquire(true, false);
          error = 'noCam';
        } catch (e2) {
          error = errorOf(e2);
        }
      }
    }
    if (gen !== this.generation) {
      stream?.getTracks().forEach((t) => t.stop());
      return;
    }
    if (!stream && error === 'denied') {
      this.set({ status: 'off', stream: null, error });
      return;
    }
    // Without a usable microphone, join listen-only.
    const cam = !!stream?.getVideoTracks().length;
    stream?.getAudioTracks().forEach((t) => (t.enabled = this.state.mic));
    this.set({ status: 'on', stream, cam, mic: stream ? this.state.mic : false, error });
    this.savePrefs({ on: true });
  }

  stop(remember = true): void {
    this.generation++;
    this.state.stream?.getTracks().forEach((t) => t.stop());
    this.set({ status: 'off', stream: null, error: null });
    if (remember) this.savePrefs({ on: false });
  }

  setMic(on: boolean): void {
    if (this.state.mic === on) return;
    this.state.stream?.getAudioTracks().forEach((t) => (t.enabled = on));
    this.set({ mic: on });
  }

  /** Turning the camera on or off re-acquires the stream, so the camera light really goes off. */
  async setCam(on: boolean): Promise<void> {
    this.savePrefs({ cam: on });
    if (this.state.status === 'on') await this.restart();
  }

  async setDevice(kind: 'mic' | 'cam', deviceId: string): Promise<void> {
    this.savePrefs(kind === 'mic' ? { micId: deviceId || undefined } : { camId: deviceId || undefined });
    if (this.state.status === 'on') await this.restart();
  }

  destroy(): void {
    this.stop(false);
    this.events.clear();
  }

  private async restart(): Promise<void> {
    this.state.stream?.getTracks().forEach((t) => t.stop());
    await this.start(true);
  }

  private acquire(audio: boolean, video: boolean): Promise<MediaStream> {
    const { micId, camId } = this.prefs;
    return navigator.mediaDevices.getUserMedia({
      // Ask for the browser's voice processing explicitly; some leave it off for a chosen device.
      audio: audio ? { echoCancellation: true, noiseSuppression: true, autoGainControl: true, ...(micId ? { deviceId: { exact: micId } } : {}) } : false,
      // Small and slow: every camera goes to every peer.
      video: video ? { width: { ideal: 320 }, height: { ideal: 240 }, frameRate: { ideal: 15 }, ...(camId ? { deviceId: { exact: camId } } : {}) } : false,
    });
  }

  private savePrefs(change: Partial<Prefs>): void {
    this.prefs = { ...this.prefs, ...change, session: this.session };
    writeStored(PREFS_KEY, this.prefs);
  }

  private set(change: Partial<LocalState>): void {
    this.state = { ...this.state, ...change };
    this.events.emit('state', this.state);
  }
}

/** Microphones and cameras, with labels once the user has granted access. */
export async function listDevices(): Promise<{ mics: MediaDeviceInfo[]; cams: MediaDeviceInfo[] }> {
  const all = (await navigator.mediaDevices?.enumerateDevices?.()) ?? [];
  return { mics: all.filter((d) => d.kind === 'audioinput'), cams: all.filter((d) => d.kind === 'videoinput') };
}

/** The camera alone (the presenter view's picture of the instructor), with the camera chosen for voice and video. */
export function openCamera(): Promise<MediaStream> {
  if (!navigator.mediaDevices?.getUserMedia) return Promise.reject(new Error('unsupported'));
  const camId = readStored(PREFS_KEY, prefsSchema)?.camId;
  return navigator.mediaDevices.getUserMedia({ audio: false, video: { width: { ideal: 640 }, height: { ideal: 480 }, ...(camId ? { deviceId: { exact: camId } } : {}) } });
}
