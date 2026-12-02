import { Emitter } from '../../lib/emitter';
import type { Presence } from './presence';
import { CHANNELS, chatSchema, type ChatPayload } from './protocol';
import type { NetRoom } from './transport';

export interface ChatEntry {
  id: number;
  /** Peer id of the sender ('' for our own messages). */
  from: string;
  name: string;
  host: boolean;
  text: string;
  self: boolean;
  at: number;
}

const MAX_ENTRIES = 500;
/** A peer may send at most this many messages per RATE_WINDOW_MS; more are dropped (flooding). */
const RATE_LIMIT = 10;
const RATE_WINDOW_MS = 10_000;

/**
 * Text chat with everyone in the room. Messages aren't stored anywhere: each browser keeps what
 * it saw since it joined (the host can download that as a transcript).
 */
export class Chat {
  readonly events = new Emitter<{ entries: readonly ChatEntry[] }>();
  private entries: readonly ChatEntry[] = [];
  private nextId = 1;
  private readonly recent = new Map<string, number[]>();
  private readonly offs: (() => void)[] = [];
  private readonly channel;

  constructor(
    room: NetRoom,
    presence: Presence,
    private readonly me: { name: string; host: boolean },
    private readonly now: () => number = Date.now,
  ) {
    this.channel = room.channel<ChatPayload>(CHANNELS.chat);
    this.offs.push(
      this.channel.subscribe((data, from) => {
        const parsed = chatSchema.safeParse(data);
        const sender = presence.get(from.peerId);
        // Messages from peers we haven't been introduced to are dropped.
        if (!parsed.success || !sender || this.flooding(from.peerId)) return;
        this.push({ from: from.peerId, name: sender.name, host: sender.host, text: parsed.data.text, self: false });
      }),
    );
  }

  /** Returns false if the text was empty or too long. */
  send(text: string): boolean {
    const parsed = chatSchema.safeParse({ text });
    if (!parsed.success) return false;
    this.channel.send(parsed.data);
    this.push({ from: '', name: this.me.name, host: this.me.host, text: parsed.data.text, self: true });
    return true;
  }

  list(): readonly ChatEntry[] {
    return this.entries;
  }

  /** Stops receiving; what was said stays readable (for the transcript). */
  destroy(): void {
    this.offs.forEach((off) => off());
    this.events.clear();
  }

  private flooding(peerId: string): boolean {
    const now = this.now();
    const times = (this.recent.get(peerId) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
    if (times.length >= RATE_LIMIT) return true;
    this.recent.set(peerId, [...times, now]);
    return false;
  }

  private push(entry: Omit<ChatEntry, 'id' | 'at'>): void {
    this.entries = [...this.entries, { ...entry, id: this.nextId++, at: this.now() }].slice(-MAX_ENTRIES);
    this.events.emit('entries', this.entries);
  }
}
