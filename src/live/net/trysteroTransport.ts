import type { JsonValue, Room, TurnServerConfig, UserIdentity } from 'trystero';
import { z } from 'zod';
import { readStored, writeStored } from '../../lib/storage';
import type { Channel, Json, NetRoom, StreamKind, Transport } from './transport';

// Changing this splits browsers on old and new builds into separate rooms.
const APP_ID = 'practicehub-live-v1';

const env = import.meta.env;
const list = (value: string | undefined) => (value ?? '').split(',').map((s) => s.trim()).filter(Boolean);

/** Self-hosted signalling relays (`@trystero-p2p/ws-relay`); without them, Trystero's public Nostr relays. */
const SIGNALING_URLS = list(env.VITE_SIGNALING_URLS);
/** Optional TURN server for networks that block direct connections. */
const TURN: TurnServerConfig[] = list(env.VITE_TURN_URLS).length
  ? [{ urls: list(env.VITE_TURN_URLS), username: env.VITE_TURN_USERNAME, credential: env.VITE_TURN_CREDENTIAL }]
  : [];

type IdentityApi = Pick<typeof import('trystero'), 'createUserIdentity' | 'exportUserIdentity' | 'importUserIdentity'>;

/**
 * The browser's peer-to-peer identity (its `userId`, the same in every tab), kept in `ph.liveIdentity`
 * like all browser storage, instead of Trystero's own IndexedDB store.
 */
async function loadIdentity(api: IdentityApi): Promise<UserIdentity> {
  const saved = readStored('liveIdentity', z.string());
  if (saved) {
    try {
      return await api.importUserIdentity(saved);
    } catch {
      // unreadable: make a new one
    }
  }
  const identity = await api.createUserIdentity();
  writeStored('liveIdentity', api.exportUserIdentity(identity));
  return identity;
}

/** Loads the configured signalling strategy (each is its own chunk) and returns the transport. */
export async function createTrysteroTransport(): Promise<Transport> {
  let joinRoom: (roomId: string, password: string) => Room;
  if (SIGNALING_URLS.length) {
    const relay = await import('@trystero-p2p/ws-relay');
    const base = { appId: APP_ID, identity: await loadIdentity(relay), ...(TURN.length ? { turnConfig: TURN } : {}) };
    joinRoom = (roomId, password) => relay.joinRoom({ ...base, password, relayConfig: { urls: SIGNALING_URLS } }, roomId);
  } else {
    const nostr = await import('trystero');
    const base = { appId: APP_ID, identity: await loadIdentity(nostr), ...(TURN.length ? { turnConfig: TURN } : {}) };
    joinRoom = (roomId, password) => nostr.joinRoom({ ...base, password }, roomId);
  }
  return { join: (roomId, opts) => wrap(joinRoom(roomId, opts.password)) };
}

/** A peer's stream metadata is untrusted: anything but a screen is voice and video. */
const screenSchema = z.object({ kind: z.literal('screen') });
const streamKind = (metadata: unknown): StreamKind => (screenSchema.safeParse(metadata).success ? 'screen' : 'av');

function wrap(room: Room): NetRoom {
  const channels = new Map<string, Channel<Json>>();
  return {
    self: () => room.getSelf().then(({ peerId, userId }) => ({ peerId, userId })),
    channel<T extends Json>(name: string): Channel<T> {
      let channel = channels.get(name);
      if (!channel) {
        const action = room.makeAction<JsonValue>(name);
        channel = {
          send(data, to) {
            if (to && to.length === 0) return;
            action.send(data, to ? { target: [...to] } : undefined).catch(() => {
              // peer left mid-send; nothing to do
            });
          },
          subscribe: (handler) => action.onMessage((data, { peerId, userId }) => handler(data, { peerId, userId })),
        };
        channels.set(name, channel);
      }
      return channel as Channel<T>;
    },
    peers: () => Object.keys(room.getPeers()),
    onPeerJoin: (handler) => room.onPeerJoin(({ peerId }) => handler(peerId), { replay: true }),
    onPeerLeave: (handler) => room.onPeerLeave(({ peerId }) => handler(peerId)),
    sendStream(stream, to, kind = 'av') {
      if (to.length === 0) return;
      room.addStream(stream, { target: [...to], metadata: { kind } }).catch(() => {
        // peer left during negotiation
      });
    },
    stopStream(stream, to) {
      if (to.length > 0) room.removeStream(stream, { target: [...to] });
    },
    onPeerStream: (handler) => room.onPeerStream((stream, { peerId, metadata }) => handler(stream, peerId, streamKind(metadata))),
    onProblem: (handler) =>
      room.onError((e) => {
        if (e.code === 'relay-failed') handler('relay');
        else if (e.code === 'peer-connect-failed') handler('peer');
      }),
    leave() {
      void room.leave();
    },
  };
}
