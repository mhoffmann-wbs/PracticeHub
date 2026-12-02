import { Emitter } from '../../lib/emitter';
import { CHANNELS, helloSchema, type Hello } from './protocol';
import type { NetRoom } from './transport';

export interface LivePeer {
  /** The peer (browser tab) id. */
  id: string;
  userId: string;
  name: string;
  /** One of the session's hosts (by verified user id). */
  host: boolean;
}

interface PresenceEvents {
  'peer:join': LivePeer;
  'peer:leave': LivePeer;
  /** The list of peers changed (join, leave, name or host status). */
  roster: readonly LivePeer[];
}

/** Who else is in the room. A peer appears only after its hello arrives, so every peer has a name. */
export class Presence {
  readonly events = new Emitter<PresenceEvents>();
  private readonly peers = new Map<string, LivePeer>();
  private roster: readonly LivePeer[] = [];
  private hostIds: ReadonlySet<string>;
  private readonly offs: (() => void)[] = [];
  private readonly hello;

  constructor(room: NetRoom, private readonly me: Hello, hostIds: readonly string[]) {
    this.hostIds = new Set(hostIds);
    this.hello = room.channel<Hello>(CHANNELS.hello);
    this.offs.push(
      room.onPeerJoin((id) => this.hello.send(this.me, [id])),
      room.onPeerLeave((id) => this.removePeer(id)),
      this.hello.subscribe((data, from) => {
        const parsed = helloSchema.safeParse(data);
        if (!parsed.success) return;
        const previous = this.peers.get(from.peerId);
        this.peers.set(from.peerId, { id: from.peerId, userId: from.userId, name: parsed.data.name, host: this.hostIds.has(from.userId) });
        if (previous && previous.name === parsed.data.name) return;
        if (!previous) this.events.emit('peer:join', this.peers.get(from.peerId)!);
        this.publishRoster();
        // Answer a peer's first hello in case ours got lost (e.g. it wasn't listening yet).
        // Bounded: each side treats a peer as new only once.
        if (!previous) this.hello.send(this.me, [from.peerId]);
      }),
    );
  }

  /** The session's hosts changed (another host window registered). */
  setHostIds(ids: readonly string[]): void {
    this.hostIds = new Set(ids);
    let changed = false;
    for (const peer of this.peers.values()) {
      const host = this.hostIds.has(peer.userId);
      if (peer.host !== host) {
        peer.host = host;
        changed = true;
      }
    }
    if (changed) this.publishRoster();
  }

  isHostUser(userId: string): boolean {
    return this.hostIds.has(userId);
  }

  get(id: string): LivePeer | undefined {
    return this.peers.get(id);
  }

  /** Stable snapshot that only changes with the roster (for React's useSyncExternalStore). */
  list(): readonly LivePeer[] {
    return this.roster;
  }

  /** Disconnected: nobody is here any more. */
  destroy(): void {
    this.offs.forEach((off) => off());
    this.peers.clear();
    this.publishRoster();
    this.events.clear();
  }

  private removePeer(id: string): void {
    const peer = this.peers.get(id);
    if (!peer) return;
    this.peers.delete(id);
    this.events.emit('peer:leave', peer);
    this.publishRoster();
  }

  private publishRoster(): void {
    this.roster = [...this.peers.values()].map((p) => ({ ...p }));
    this.events.emit('roster', this.roster);
  }
}
