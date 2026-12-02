import { Emitter } from '../../lib/emitter';
import type { Presence } from './presence';
import { CHANNELS, screenStateSchema, type ScreenState } from './protocol';
import type { NetRoom } from './transport';

/** A host's shared screen as we see it. */
export interface RemoteScreen {
  peerId: string;
  /** null until the stream arrives. */
  stream: MediaStream | null;
}

/**
 * Screen sharing from a host to everyone in the room (whether or not they joined voice). Only
 * hosts' screens are shown; the stream goes to every peer once its hello has arrived.
 */
export class Screen {
  readonly events = new Emitter<{ remote: RemoteScreen | null; sharing: boolean }>();
  private own: MediaStream | null = null;
  private readonly links = new Set<string>();
  /** Hosts that say they share, and the screen streams that arrived, by peer. */
  private readonly sharing = new Set<string>();
  private readonly streams = new Map<string, MediaStream>();
  private remote: RemoteScreen | null = null;
  private readonly channel;
  private readonly offs: (() => void)[] = [];

  constructor(
    private readonly room: NetRoom,
    private readonly presence: Presence,
  ) {
    this.channel = room.channel<ScreenState>(CHANNELS.screen);
    this.offs.push(
      this.channel.subscribe((data, from) => {
        const parsed = screenStateSchema.safeParse(data);
        if (!parsed.success || !presence.isHostUser(from.userId)) return;
        if (parsed.data.sharing) this.sharing.add(from.peerId);
        else {
          this.sharing.delete(from.peerId);
          this.streams.delete(from.peerId);
        }
        this.update();
      }),
      room.onPeerStream((stream, peerId, kind) => {
        if (kind !== 'screen') return;
        this.streams.set(peerId, stream);
        this.update();
      }),
      room.onPeerJoin((id) => this.own && this.channel.send({ sharing: true }, [id])),
      room.onPeerLeave((id) => {
        this.links.delete(id);
        this.sharing.delete(id);
        this.streams.delete(id);
        this.update();
      }),
      presence.events.on('roster', () => {
        this.sendToNewPeers();
        this.update();
      }),
    );
  }

  /** Starts sharing our screen (hosts), or stops with null. */
  share(stream: MediaStream | null): void {
    if (this.own && this.own !== stream) {
      this.room.stopStream(this.own, [...this.links]);
      this.links.clear();
    }
    this.own = stream;
    this.channel.send({ sharing: stream !== null });
    this.sendToNewPeers();
    this.events.emit('sharing', stream !== null);
  }

  /** Whether we are sharing. */
  isSharing(): boolean {
    return this.own !== null;
  }

  /** The host's screen we see, if a host shares one. */
  current(): RemoteScreen | null {
    return this.remote;
  }

  destroy(): void {
    if (this.own) this.room.stopStream(this.own, [...this.links]);
    this.own = null;
    this.offs.forEach((off) => off());
    this.remote = null;
    this.events.emit('remote', null);
    this.events.clear();
  }

  private sendToNewPeers(): void {
    if (!this.own) return;
    const add = this.presence
      .list()
      .map((p) => p.id)
      .filter((id) => !this.links.has(id));
    add.forEach((id) => this.links.add(id));
    if (add.length) this.room.sendStream(this.own, add, 'screen');
  }

  private update(): void {
    // The first host (by name order) that shares and is known; there is usually one.
    const host = this.presence.list().find((p) => p.host && this.sharing.has(p.id));
    const next = host ? { peerId: host.id, stream: this.streams.get(host.id) ?? null } : null;
    if (next?.peerId === this.remote?.peerId && next?.stream === this.remote?.stream) return;
    this.remote = next;
    this.events.emit('remote', next);
  }
}
