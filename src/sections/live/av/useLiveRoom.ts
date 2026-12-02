import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import type { Emitter } from '../../../lib/emitter';
import { LiveRoom, type LiveRoomMe } from '../../../live/net/liveRoom';
import type { LiveSession } from '../../../data/liveModel';
import { registerAvHost } from '../../../data/liveSessions';

/** An emitter's current value as React state. */
export function useEmitterValue<E extends object, K extends keyof E, T>(emitter: Emitter<E>, event: K, read: () => T): T {
  const subscribe = useCallback((onChange: () => void) => emitter.on(event, onChange), [emitter, event]);
  return useSyncExternalStore(subscribe, read);
}

export type RoomState = { status: 'connecting' } | { status: 'failed' } | { status: 'ready'; room: LiveRoom };

/**
 * The session's peer-to-peer room while the session runs. When it ends every connection is
 * closed, but the room object stays, so the chat remains readable. A host browser registers its
 * user id in the session, so students accept its controls.
 */
export function useLiveRoom(s: LiveSession, me: LiveRoomMe): RoomState {
  const [state, setState] = useState<{ key: string; value: RoomState } | null>(null);
  const active = s.phase !== 'ended';
  const key = `${s.id}|${s.avSecret}|${me.name}|${me.host}`;
  const { name, host } = me;
  // The latest hosts are applied below; joining doesn't wait for them.
  const [initialHosts] = useState(s.avHosts);

  useEffect(() => {
    if (!s.avSecret || !active) return;
    let cancelled = false;
    let opened: LiveRoom | undefined;
    LiveRoom.open(s.id, s.avSecret, { name, host }, initialHosts).then(
      (room) => {
        if (cancelled) return room.leave();
        opened = room;
        setState({ key, value: { status: 'ready', room } });
      },
      () => !cancelled && setState({ key, value: { status: 'failed' } }),
    );
    // Peers see us leave at once instead of after WebRTC's timeout.
    const onHide = () => opened?.leave();
    window.addEventListener('pagehide', onHide);
    return () => {
      cancelled = true;
      window.removeEventListener('pagehide', onHide);
      opened?.leave();
    };
  }, [s.id, s.avSecret, active, name, host, key, initialHosts]);

  const room = state?.key === key && state.value.status === 'ready' ? state.value.room : undefined;
  const hosts = s.avHosts.join(',');
  useEffect(() => {
    if (!room || room.isLeft) return;
    const ids = hosts ? hosts.split(',') : [];
    room.setHostIds(ids);
    if (!host) return;
    void room.self().then(({ userId }) => {
      if (!ids.includes(userId) && !room.isLeft) void registerAvHost(s, userId).catch(() => undefined);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room, hosts, host, s.id]);

  return state?.key === key ? state.value : { status: 'connecting' };
}
