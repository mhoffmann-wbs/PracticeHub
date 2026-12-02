import { Emitter } from '../../lib/emitter';
import type { Presence } from './presence';
import { CHANNELS, handSchema, type HandState } from './protocol';
import type { NetRoom } from './transport';

/** Raised hands, in the order they went up (peer id → when we saw it). Hosts lower them through LiveRoom. */
export class Hands {
  readonly events = new Emitter<{ hands: ReadonlyMap<string, number>; mine: boolean }>();
  private hands: ReadonlyMap<string, number> = new Map();
  private up = false;
  private readonly channel;
  private readonly offs: (() => void)[] = [];

  constructor(
    room: NetRoom,
    presence: Presence,
    private readonly now: () => number = Date.now,
  ) {
    this.channel = room.channel<HandState>(CHANNELS.hand);
    this.offs.push(
      this.channel.subscribe((data, from) => {
        const parsed = handSchema.safeParse(data);
        if (parsed.success) this.set(from.peerId, parsed.data.up);
      }),
      // Newcomers learn that our hand is up.
      room.onPeerJoin((id) => this.up && this.channel.send({ up: true }, [id])),
      room.onPeerLeave((id) => this.set(id, false)),
      // Only peers we know (with a name) count.
      presence.events.on('roster', (roster) => {
        const ids = new Set(roster.map((p) => p.id));
        const kept = [...this.hands].filter(([id]) => ids.has(id));
        if (kept.length !== this.hands.size) this.publish(new Map(kept));
      }),
    );
  }

  /** Raises or lowers our own hand. */
  raise(up: boolean): void {
    if (this.up === up) return;
    this.up = up;
    this.channel.send({ up });
    this.events.emit('mine', up);
  }

  mine(): boolean {
    return this.up;
  }

  /** Other peers' raised hands, oldest first. */
  list(): ReadonlyMap<string, number> {
    return this.hands;
  }

  destroy(): void {
    this.offs.forEach((off) => off());
    this.publish(new Map());
    this.events.clear();
  }

  private set(peerId: string, up: boolean): void {
    if (up === this.hands.has(peerId)) return;
    const next = new Map(this.hands);
    if (up) next.set(peerId, this.now());
    else next.delete(peerId);
    this.publish(next);
  }

  private publish(next: ReadonlyMap<string, number>): void {
    this.hands = next;
    this.events.emit('hands', next);
  }
}
