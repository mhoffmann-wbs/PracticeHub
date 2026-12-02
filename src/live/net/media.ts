import { Emitter } from '../../lib/emitter';
import type { Presence } from './presence';
import { avStateSchema, CHANNELS, type AvState } from './protocol';
import type { NetRoom } from './transport';

/** A linked peer whose stream hasn't arrived after this long is reported as failed (blocked network). */
export const CONNECT_TIMEOUT_MS = 15_000;
/** Streams arriving slightly before a link is noticed locally still count for it. */
const LINK_GRACE_MS = 5_000;
export const MEDIA_TICK_MS = 1_000;

/**
 * Peer-to-peer video goes from every sender to every receiver, so it doesn't scale to a class:
 * the host plus this many participants may have their camera on (voice works for everyone).
 */
export const MAX_PARTICIPANT_VIDEOS = 6;

export interface LocalAv {
  /** null: listening only (no microphone available). */
  stream: MediaStream | null;
  mic: boolean;
  cam: boolean;
}

export interface RemoteMedia {
  peerId: string;
  /** null until their stream arrives. */
  stream: MediaStream | null;
  mic: boolean;
  cam: boolean;
  /** Linked for a while, but their stream never arrived. */
  failed: boolean;
}

const OFF: AvState = { on: false, sending: false, mic: false, cam: false };

/**
 * Voice and video with everyone in the room who has joined it. Each peer sends its stream to
 * every peer whose A/V state says it joined, and plays what it receives, so no coordination is
 * needed. Ported from the escape rooms without the proximity rules.
 */
export class Media {
  readonly events = new Emitter<{ remotes: readonly RemoteMedia[]; states: ReadonlyMap<string, AvState> }>();
  private local: LocalAv | null = null;
  /** Every known peer's A/V state; replaced on change, so it can be a React snapshot. */
  private states: ReadonlyMap<string, AvState> = new Map();
  private readonly streams = new Map<string, { stream: MediaStream; at: number }>();
  /** Peers our stream currently goes to. */
  private readonly links = new Set<string>();
  /** Since when each shown peer has been sending to us. */
  private readonly linkedSince = new Map<string, number>();
  private remotes: readonly RemoteMedia[] = [];
  private readonly channel;
  private readonly offs: (() => void)[] = [];
  private timer: ReturnType<typeof setInterval> | null = null;
  private ticking = false;
  private tickAgain = false;

  constructor(
    private readonly room: NetRoom,
    private readonly presence: Presence,
    private readonly opts: { now?: () => number; tickMs?: number } = {},
  ) {
    this.channel = room.channel<AvState>(CHANNELS.av);
    this.offs.push(
      this.channel.subscribe((data, from) => {
        const parsed = avStateSchema.safeParse(data);
        if (!parsed.success) return;
        this.setState(from.peerId, parsed.data);
        this.tick();
      }),
      room.onPeerJoin((id) => this.channel.send(this.ownState(), [id])),
      room.onPeerLeave((id) => {
        this.setState(id, null);
        this.streams.delete(id);
        this.links.delete(id);
        this.tick();
      }),
      room.onPeerStream((stream, peerId, kind) => {
        if (kind !== 'av') return;
        this.streams.set(peerId, { stream, at: this.now() });
        this.tick();
      }),
      // A peer's stream is sent once its hello has made it a known peer.
      presence.events.on('roster', () => this.tick()),
    );
  }

  /** Joins A/V with a local stream (or listen-only), updates mic/cam, or leaves with null. */
  setLocal(local: LocalAv | null): void {
    const oldStream = this.local?.stream ?? null;
    if (oldStream && oldStream !== local?.stream) {
      this.room.stopStream(oldStream, [...this.links]);
      this.links.clear();
    }
    this.local = local;
    this.channel.send(this.ownState());
    const tickMs = this.opts.tickMs ?? MEDIA_TICK_MS;
    if (local && !this.timer && tickMs > 0) this.timer = setInterval(() => this.tick(), tickMs);
    if (!local && this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.tick();
  }

  /** Re-evaluates links; also runs on a timer while A/V is on, to notice streams that never arrive. */
  tick(): void {
    // Sending can synchronously trigger events that tick again; finish this pass, then repeat once.
    if (this.ticking) {
      this.tickAgain = true;
      return;
    }
    this.ticking = true;
    try {
      do {
        this.tickAgain = false;
        this.evaluate();
      } while (this.tickAgain);
    } finally {
      this.ticking = false;
    }
  }

  private evaluate(): void {
    const local = this.local;
    if (!local) {
      this.linkedSince.clear();
      this.publish([]);
      return;
    }
    const ids = this.presence.list().map((p) => p.id);
    // Once linked, a peer keeps getting our stream while it is here, even after it leaves voice
    // (it just doesn't play it): removing a stream and adding the same one again doesn't reliably
    // reach the receiver a second time. A new stream of ours always does.
    const wanted = local.stream ? ids.filter((id) => this.states.get(id)?.on || this.links.has(id)) : [];
    const add = wanted.filter((id) => !this.links.has(id));
    const remove = [...this.links].filter((id) => !wanted.includes(id));
    add.forEach((id) => this.links.add(id));
    remove.forEach((id) => this.links.delete(id));
    if (local.stream && add.length) this.room.sendStream(local.stream, add);
    if (local.stream && remove.length) this.room.stopStream(local.stream, remove);

    const now = this.now();
    const shown: RemoteMedia[] = [];
    for (const id of ids) {
      const state = this.states.get(id) ?? OFF;
      if (!state.on) {
        this.linkedSince.delete(id);
        continue;
      }
      const received = this.streams.get(id);
      let failed = false;
      if (state.sending) {
        const since = this.linkedSince.get(id) ?? now;
        this.linkedSince.set(id, since);
        const arrived = received !== undefined && received.at >= since - LINK_GRACE_MS;
        failed = !arrived && now - since > CONNECT_TIMEOUT_MS;
      } else this.linkedSince.delete(id);
      shown.push({ peerId: id, stream: state.sending ? (received?.stream ?? null) : null, mic: state.mic, cam: state.cam, failed });
    }
    for (const id of this.linkedSince.keys()) if (!ids.includes(id)) this.linkedSince.delete(id);
    this.publish(shown);
  }

  /** Peers we see and hear right now (A/V on). */
  list(): readonly RemoteMedia[] {
    return this.remotes;
  }

  /** Every peer's A/V state by peer id, also while we haven't joined A/V ourselves (for the participant list). */
  peerStates(): ReadonlyMap<string, AvState> {
    return this.states;
  }

  /** Peers our stream is being sent to (for tests and diagnostics). */
  sendingTo(): string[] {
    return [...this.links];
  }

  destroy(): void {
    if (this.local?.stream) this.room.stopStream(this.local.stream, [...this.links]);
    if (this.timer) clearInterval(this.timer);
    this.offs.forEach((off) => off());
    this.publish([]);
    this.states = new Map();
    this.events.emit('states', this.states);
    this.events.clear();
  }

  private setState(peerId: string, state: AvState | null): void {
    const next = new Map(this.states);
    if (state) next.set(peerId, state);
    else if (!next.delete(peerId)) return;
    this.states = next;
    this.events.emit('states', next);
  }

  private ownState(): AvState {
    const l = this.local;
    return l ? { on: true, sending: l.stream !== null, mic: l.mic, cam: l.cam } : OFF;
  }

  private now(): number {
    return (this.opts.now ?? Date.now)();
  }

  private publish(next: RemoteMedia[]): void {
    const same =
      next.length === this.remotes.length &&
      next.every((r, i) => {
        const o = this.remotes[i]!;
        return o.peerId === r.peerId && o.stream === r.stream && o.mic === r.mic && o.cam === r.cam && o.failed === r.failed;
      });
    if (same) return;
    this.remotes = next;
    this.events.emit('remotes', next);
  }
}
