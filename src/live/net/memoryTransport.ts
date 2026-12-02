import { Emitter } from '../../lib/emitter';
import type { Channel, Json, NetProblem, NetRoom, Sender, StreamKind, Transport } from './transport';

interface Member {
  id: string;
  deliver(channel: string, data: unknown, from: Sender): void;
  peerJoined(id: string): void;
  peerLeft(id: string): void;
  receiveStream(stream: MediaStream, from: string, kind: StreamKind): void;
}

/** In-process "network" shared by memory transports; used by tests. */
export class MemoryHub {
  private rooms = new Map<string, Map<string, Member>>();

  /** @internal */
  add(room: string, member: Member): void {
    let members = this.rooms.get(room);
    if (!members) {
      members = new Map();
      this.rooms.set(room, members);
    }
    const others = [...members.values()];
    // Register first so peers greeting the newcomer can already reach it.
    members.set(member.id, member);
    for (const other of others) {
      member.peerJoined(other.id);
      other.peerJoined(member.id);
    }
  }

  /** @internal */
  remove(room: string, id: string): void {
    const members = this.rooms.get(room);
    if (!members?.delete(id)) return;
    for (const other of members.values()) other.peerLeft(id);
  }

  /** @internal Streams are handed over as-is (tests use stand-in objects). */
  sendStream(room: string, stream: MediaStream, from: string, to: readonly string[], kind: StreamKind): void {
    for (const id of to) if (id !== from) this.rooms.get(room)?.get(id)?.receiveStream(stream, from, kind);
  }

  /** @internal */
  send(room: string, channel: string, data: unknown, from: Sender, to?: readonly string[]): void {
    const members = this.rooms.get(room);
    if (!members) return;
    for (const m of members.values()) {
      if (m.id === from.peerId || (to && !to.includes(m.id))) continue;
      // structuredClone mimics serialization over the wire.
      m.deliver(channel, structuredClone(data), from);
    }
  }
}

/** A peer on a MemoryHub; `userId` defaults to the peer id (one tab per user). */
export function createMemoryTransport(hub: MemoryHub, peerId: string, userId = peerId): Transport {
  const self: Sender = { peerId, userId };
  return {
    join(roomId, opts) {
      // A different password is a different, unreachable room, like Trystero's encrypted signalling.
      const key = `${roomId}#${opts.password}`;
      const events = new Emitter<{
        join: string;
        leave: string;
        message: { channel: string; data: unknown; from: Sender };
        stream: { stream: MediaStream; from: string; kind: StreamKind };
        problem: NetProblem;
      }>();
      const peers = new Set<string>();
      // The latest stream of each kind per peer, replayed to late subscribers: a newcomer can be
      // sent a stream while its room is still being set up (WebRTC would deliver it later).
      const received = new Map<string, { stream: MediaStream; from: string; kind: StreamKind }>();
      // Messages for channels nobody listens to yet wait for the first subscriber
      // (delivery here is synchronous, so a newcomer is greeted before it subscribes).
      const listening = new Map<string, number>();
      const pending = new Map<string, { data: unknown; from: Sender }[]>();
      hub.add(key, {
        id: peerId,
        deliver: (channel, data, from) => {
          if (listening.get(channel)) events.emit('message', { channel, data, from });
          else pending.set(channel, [...(pending.get(channel) ?? []), { data, from }]);
        },
        peerJoined: (id) => {
          peers.add(id);
          events.emit('join', id);
        },
        peerLeft: (id) => {
          peers.delete(id);
          for (const k of [...received.keys()]) if (received.get(k)!.from === id) received.delete(k);
          events.emit('leave', id);
        },
        receiveStream: (stream, from, kind) => {
          received.set(`${from}/${kind}`, { stream, from, kind });
          events.emit('stream', { stream, from, kind });
        },
      });

      const room: NetRoom = {
        self: () => Promise.resolve(self),
        channel<T extends Json>(name: string): Channel<T> {
          return {
            send(data, to) {
              if (to && to.length === 0) return;
              hub.send(key, name, data, self, to);
            },
            subscribe(handler) {
              const off = events.on('message', ({ channel, data, from }) => {
                if (channel === name) handler(data, from);
              });
              listening.set(name, (listening.get(name) ?? 0) + 1);
              const queued = pending.get(name) ?? [];
              pending.delete(name);
              queued.forEach(({ data, from }) => handler(data, from));
              return () => {
                off();
                listening.set(name, (listening.get(name) ?? 1) - 1);
              };
            },
          };
        },
        peers: () => [...peers],
        onPeerJoin(handler) {
          peers.forEach((id) => handler(id));
          return events.on('join', handler);
        },
        onPeerLeave: (handler) => events.on('leave', handler),
        sendStream: (stream, to, kind = 'av') => hub.sendStream(key, stream, peerId, to, kind),
        // Like WebRTC, receivers aren't told when a stream stops.
        stopStream: () => {},
        onPeerStream(handler) {
          received.forEach(({ stream, from, kind }) => handler(stream, from, kind));
          return events.on('stream', ({ stream, from, kind }) => handler(stream, from, kind));
        },
        onProblem: (handler) => events.on('problem', handler),
        leave() {
          hub.remove(key, peerId);
          events.clear();
        },
      };
      return room;
    },
  };
}
