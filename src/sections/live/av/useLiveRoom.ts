import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import type { Emitter } from '../../../lib/emitter';
import { LiveRoom, type LiveRoomMe } from '../../../live/net/liveRoom';
import type { LiveSession } from '../../../data/liveModel';
import { registerAvHost, useTeamDoc } from '../../../data/liveSessions';

/** An emitter's current value as React state. */
export function useEmitterValue<E extends object, K extends keyof E, T>(emitter: Emitter<E>, event: K, read: () => T): T {
  const subscribe = useCallback((onChange: () => void) => emitter.on(event, onChange), [emitter, event]);
  return useSyncExternalStore(subscribe, read);
}

/**
 * Counts the times the page came back from the back/forward cache. Rooms are left on `pagehide`
 * (peers see us go at once), so a restored page must open them again.
 */
function useRestores(): number {
  const [restores, setRestores] = useState(0);
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) setRestores((n) => n + 1);
    };
    window.addEventListener('pageshow', onShow);
    return () => window.removeEventListener('pageshow', onShow);
  }, []);
  return restores;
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
  const restores = useRestores();
  const key = `${s.id}|${s.avSecret}|${me.name}|${me.host}|${restores}`;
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

/**
 * A team's own room in a team game (step 27): opened with the team's secret, which only its
 * members and instructors can read, while the session runs. Undefined until it is open.
 */
export function useTeamRoom(s: LiveSession, teamId: string | undefined, me: LiveRoomMe): LiveRoom | undefined {
  const teamDoc = useTeamDoc(s.id, teamId);
  const secret = teamDoc.status === 'ready' ? teamDoc.data?.secret : undefined;
  const [state, setState] = useState<{ key: string; room: LiveRoom } | null>(null);
  const active = s.phase !== 'ended';
  const { name, host } = me;
  const restores = useRestores();
  const key = `${s.id}|${teamId}|${secret}|${name}|${host}|${restores}`;
  const [initialHosts] = useState(s.avHosts);

  useEffect(() => {
    if (!teamId || !secret || !active) return;
    let cancelled = false;
    let opened: LiveRoom | undefined;
    LiveRoom.open(`${s.id}-team-${teamId}`, secret, { name, host }, initialHosts).then(
      (room) => {
        if (cancelled) return room.leave();
        opened = room;
        setState({ key, room });
      },
      () => undefined,
    );
    const onHide = () => opened?.leave();
    window.addEventListener('pagehide', onHide);
    return () => {
      cancelled = true;
      window.removeEventListener('pagehide', onHide);
      opened?.leave();
    };
  }, [s.id, teamId, secret, active, name, host, key, initialHosts]);

  const room = state?.key === key ? state.room : undefined;
  const hosts = s.avHosts.join(',');
  useEffect(() => {
    if (room && !room.isLeft) room.setHostIds(hosts ? hosts.split(',') : []);
  }, [room, hosts]);
  return room;
}
