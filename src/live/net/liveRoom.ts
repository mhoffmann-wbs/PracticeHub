import { Emitter } from '../../lib/emitter';
import { Chat } from './chat';
import { Media } from './media';
import { Presence } from './presence';
import { CHANNELS, controlSchema, type Control } from './protocol';
import type { NetProblem, NetRoom, Sender, Transport } from './transport';

export interface LiveRoomMe {
  name: string;
  /** This browser is the session's host (its controls page). */
  host: boolean;
}

/**
 * The room id and password of a live session's peer-to-peer room. The secret is in the session
 * document, which only the session's participants and instructors can read, so only they find
 * the room, and Trystero encrypts the signalling with it.
 */
export const roomAddress = (sessionId: string, secret: string) => ({ roomId: `${sessionId}-${secret}`, password: secret });

/** Everything networked about one live session: who is here, chat, voice/video and the host's controls. */
export class LiveRoom {
  readonly presence: Presence;
  readonly chat: Chat;
  readonly media: Media;
  readonly events = new Emitter<{ mutedByHost: null; problems: readonly NetProblem[] }>();
  private problemList: readonly NetProblem[] = [];
  private readonly control;
  private readonly offs: (() => void)[] = [];
  private left = false;

  constructor(
    private readonly net: NetRoom,
    me: LiveRoomMe,
    hostIds: readonly string[],
    opts: { now?: () => number; tickMs?: number } = {},
  ) {
    // Every channel is created here, synchronously after joining (see Transport.join).
    this.presence = new Presence(net, { name: me.name }, hostIds);
    this.chat = new Chat(net, this.presence, me, opts.now);
    this.media = new Media(net, this.presence, opts);
    this.control = net.channel<Control>(CHANNELS.control);
    this.offs.push(
      this.control.subscribe((data, from) => {
        const parsed = controlSchema.safeParse(data);
        if (parsed.success && this.presence.isHostUser(from.userId) && parsed.data.kind === 'muteAll') this.events.emit('mutedByHost', null);
      }),
      net.onProblem((problem) => {
        if (this.problemList.includes(problem)) return;
        this.problemList = [...this.problemList, problem];
        this.events.emit('problems', this.problemList);
      }),
    );
  }

  /** Joins the session's room on the configured transport (Trystero, loaded on demand). */
  static async open(sessionId: string, secret: string, me: LiveRoomMe, hostIds: readonly string[], transport?: Transport): Promise<LiveRoom> {
    const t = transport ?? (await (await import('./trysteroTransport')).createTrysteroTransport());
    const { roomId, password } = roomAddress(sessionId, secret);
    return new LiveRoom(t.join(roomId, { password }), me, hostIds);
  }

  self(): Promise<Sender> {
    return this.net.self();
  }

  setHostIds(ids: readonly string[]): void {
    this.presence.setHostIds(ids);
  }

  /** Asks everyone to mute their microphone (they can unmute again). Peers ignore it unless we are a host. */
  muteAll(): void {
    this.control.send({ kind: 'muteAll' });
  }

  /** Connection problems seen so far, for an explanation in the panel. */
  problems(): readonly NetProblem[] {
    return this.problemList;
  }

  get isLeft(): boolean {
    return this.left;
  }

  /** Ends every peer connection. Idempotent; the chat stays readable. */
  leave(): void {
    if (this.left) return;
    this.left = true;
    this.offs.forEach((off) => off());
    this.media.destroy();
    this.chat.destroy();
    this.presence.destroy();
    this.events.clear();
    this.net.leave();
  }
}
