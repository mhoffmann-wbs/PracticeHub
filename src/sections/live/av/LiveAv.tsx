import { Hand, Maximize, Mic, MicOff, MonitorUp, MonitorX, PanelRightClose, MessagesSquare, PhoneOff, Send, Settings, Video, VideoOff, Volume2 } from 'lucide-react';
import { createContext, useContext, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { usesTeams } from '../../../content/quiz/games';
import type { LiveSession } from '../../../data/liveModel';
import { useSession } from '../../../data/session';
import { listDevices, LocalMedia } from '../../../live/av/localMedia';
import { captureScreen, stopCapture } from '../../../live/av/screenCapture';
import { SpeakingDetector } from '../../../live/av/speaking';
import type { LiveRoom } from '../../../live/net/liveRoom';
import { MAX_PARTICIPANT_VIDEOS, type RemoteMedia } from '../../../live/net/media';
import { CHAT_MAX_LENGTH } from '../../../live/net/protocol';
import { Button, IconButton } from '../../../ui/Button';
import { CountBadge } from '../../../ui/CountBadge';
import { CsvExport } from '../../../ui/CsvExport';
import { Input, Select } from '../../../ui/Field';
import { Tabs } from '../../../ui/Tabs';
import { useToast } from '../../../ui/Toast';
import { useEmitterValue, useLiveRoom, useTeamRoom } from './useLiveRoom';
import styles from './LiveAv.module.css';

/** Narrower than this, the panel starts collapsed and sits above the page instead of beside it (same as in LiveAv.module.css). */
const WIDE_QUERY = '(min-width: 1200px)';

interface Props {
  session: LiveSession;
  /** Our display name, as the others see it. */
  name: string;
  /** The host's controls page (moderation, transcript). */
  host: boolean;
  /** Whether the panel starts open (default: on wide screens). */
  startOpen?: boolean;
  children: ReactNode;
}

const LocalAvContext = createContext<LocalMedia | null>(null);

/** Our microphone and camera in the session's room, for the page inside `LiveAv` (null without a room). */
export const useLocalAv = () => useContext(LocalAvContext);

/**
 * A live page with the session's voice, video and chat in a collapsible side panel. Sessions
 * started before voice and video existed (no room secret) show just the page.
 */
export function LiveAv({ session, name, host, startOpen, children }: Props) {
  // Closed in public sessions until the host opens them (step 39).
  if (!session.avSecret || session.avOff) return <>{children}</>;
  return (
    <WithRoom session={session} name={name} host={host} startOpen={startOpen}>
      {children}
    </WithRoom>
  );
}

function WithRoom({ session: s, name, host, startOpen, children }: Props) {
  const { t } = useTranslation();
  const room = useLiveRoom(s, { name, host });
  // Team games: students are in their team's room too; the host can join one team's room.
  const session = useSession();
  const uid = session.status === 'signedIn' ? session.user.uid : undefined;
  const teamGame = usesTeams(s.settings.game?.mode);
  const [hostTeam, setHostTeam] = useState<string>();
  const teamId = teamGame ? (host ? hostTeam : uid && s.teamOf[uid]) : undefined;
  const team = s.teams.find((x) => x.id === teamId);
  const teamRoom = useTeamRoom(s, team?.id, { name, host });
  const [open, setOpen] = useState(() => startOpen ?? window.matchMedia?.(WIDE_QUERY).matches ?? true);
  const [local, setLocal] = useState<LocalMedia | null>(null);
  const ended = s.phase === 'ended';

  useEffect(() => {
    // Everyone, the host too, joins with the microphone and camera off and turns them on themselves.
    const l = new LocalMedia({ startMuted: true, session: s.id });
    // The microphone and camera exist only while the page is shown.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLocal(l);
    return () => l.destroy();
  }, [s.id]);

  useEffect(() => {
    if (ended) local?.stop(false);
  }, [ended, local]);

  return (
    <div className={styles.layout} data-open={open || undefined}>
      <div className={styles.main}>
        {room.status === 'ready' && !host && !ended && <SharedScreen room={room.room} />}
        <LocalAvContext.Provider value={room.status === 'ready' ? local : null}>{children}</LocalAvContext.Provider>
      </div>
      {room.status === 'ready' && local ? (
        <Panel
          room={room.room}
          team={team && teamRoom ? { room: teamRoom, name: team.name } : undefined}
          hostTeam={host && teamGame ? { value: hostTeam, set: setHostTeam } : undefined}
          local={local}
          session={s}
          host={host}
          ended={ended}
          open={open}
          setOpen={setOpen}
        />
      ) : (
        <>
          <Button className={styles.toggle} size="s" icon={<MessagesSquare size={16} />} aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? t('liveAv.hide') : t('liveAv.show')}
          </Button>
          <aside className={styles.panel} aria-label={t('liveAv.title')} hidden={!open}>
            <p className={styles.note} role="status">
              {room.status === 'failed' ? t('liveAv.unavailable') : t('liveAv.connecting')}
            </p>
          </aside>
        </>
      )}
    </div>
  );
}

interface PanelProps {
  room: LiveRoom;
  /** The team's own room in a team game. */
  team?: { room: LiveRoom; name: string };
  /** The host: which team's room to join (none by default). */
  hostTeam?: { value: string | undefined; set: (teamId: string | undefined) => void };
  local: LocalMedia;
  session: LiveSession;
  host: boolean;
  ended: boolean;
  open: boolean;
  setOpen: (open: boolean) => void;
}

function Panel({ room, team, hostTeam, local, session: s, host, ended, open, setOpen }: PanelProps) {
  const { t } = useTranslation();
  const toast = useToast();
  const state = useEmitterValue(local.events, 'state', () => local.get());
  // Voice is in one room at a time: the class, or the team's room.
  const [target, setTarget] = useState<'class' | 'team'>('class');
  const voice = target === 'team' && team && !team.room.isLeft ? team.room : room;
  const remotes = useEmitterValue(voice.media.events, 'remotes', () => voice.media.list());
  const teamEntries = useEmitterValue((team?.room ?? room).chat.events, 'entries', () => (team ? team.room.chat.list() : NO_ENTRIES));
  const teamPeers = useEmitterValue((team?.room ?? room).presence.events, 'roster', () => (team ? team.room.presence.list() : NO_PEERS));
  const peers = useEmitterValue(room.presence.events, 'roster', () => room.presence.list());
  const entries = useEmitterValue(room.chat.events, 'entries', () => room.chat.list());
  const problems = useEmitterValue(room.events, 'problems', () => room.problems());
  const hands = useEmitterValue(room.hands.events, 'hands', () => room.hands.list());
  const avStates = useEmitterValue(room.media.events, 'states', () => room.media.peerStates());
  // Video comes only to those who joined: tell the others when the host's camera is on.
  const hostCam = !host && peers.some((p) => p.host && avStates.get(p.id)?.on && avStates.get(p.id)?.cam);
  const [seen, setSeen] = useState(0);
  const live = !ended && !room.isLeft;
  // Whose voice is loud right now (ours as SELF), measured in this browser.
  const voices = useMemo(() => {
    const m = new Map<string, MediaStream>();
    if (!live || state.status !== 'on') return m;
    if (state.stream && state.mic) m.set(SELF, state.stream);
    for (const r of remotes) if (r.stream && r.mic) m.set(r.peerId, r.stream);
    return m;
  }, [live, state, remotes]);
  const speaking = useSpeaking(voices);
  const raised = [...hands.keys()].filter((id) => peers.some((p) => p.id === id));

  // While the panel is open, everything in the chats counts as read.
  const [seenTeam, setSeenTeam] = useState(0);
  const unread = open ? 0 : entries.filter((e) => e.id > seen && !e.self).length + teamEntries.filter((e) => e.id > seenTeam && !e.self).length;
  const toggle = (next: boolean) => {
    if (!next) {
      setSeen(entries.at(-1)?.id ?? 0);
      setSeenTeam(teamEntries.at(-1)?.id ?? 0);
    }
    setOpen(next);
  };

  useEffect(() => {
    if (room.isLeft) return;
    voice.media.setLocal(state.status === 'on' ? { stream: state.stream, mic: state.mic, cam: state.cam } : null);
    const other = voice === room ? team?.room : room;
    if (other && !other.isLeft) other.media.setLocal(null);
  }, [room, team, voice, state]);

  // Students talk in their team while a question is open, and with the class otherwise.
  const phase = s.phase;
  const hasTeam = !!team;
  useEffect(() => {
    if (host || !hasTeam) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTarget(phase === 'open' || phase === 'closed' ? 'team' : 'class');
  }, [phase, host, hasTeam]);

  useEffect(() => {
    return room.events.on('mutedByHost', () => {
      if (!local.get().mic) return;
      local.setMic(false);
      toast(t('liveAv.mutedByHost'));
    });
  }, [room, local, toast, t]);

  useEffect(() => {
    return room.events.on('handLowered', () => toast(t('liveAv.handLowered')));
  }, [room, toast, t]);

  // Players who had A/V on keep it on across reloads.
  useEffect(() => {
    if (local.wantsOn() && local.get().status === 'off' && !ended) void local.start();
  }, [local, ended]);

  const nameOf = (peerId: string) => peers.find((p) => p.id === peerId)?.name ?? '?';
  const isHostPeer = (peerId: string) => peers.find((p) => p.id === peerId)?.host ?? false;
  // Hosts first; then everyone else with their camera on.
  const videos = remotes.filter((r) => r.cam && r.stream).sort((a, b) => Number(isHostPeer(b.peerId)) - Number(isHostPeer(a.peerId)));
  const participantVideos = remotes.filter((r) => r.cam && !isHostPeer(r.peerId)).length;
  const camFull = !host && !state.cam && participantVideos >= MAX_PARTICIPANT_VIDEOS;

  return (
    <>
      <Button className={styles.toggle} size="s" icon={<MessagesSquare size={16} />} aria-expanded={open} onClick={() => toggle(!open)}>
        {open ? t('liveAv.hide') : t('liveAv.show')}
        {!open && <CountBadge count={unread} label={t('liveAv.unread', { count: unread })} />}
        {!open && host && <CountBadge count={raised.length} label={t('liveAv.handsRaised', { count: raised.length })} />}
        {!open && hostCam && state.status !== 'on' && <Video size={14} role="img" aria-label={t('liveAv.hostCamOn')} />}
      </Button>
      <aside className={styles.panel} aria-label={t('liveAv.title')} hidden={!open}>
        <header className={styles.header}>
          <h2 className={styles.title}>{t('liveAv.title')}</h2>
          <IconButton label={t('liveAv.hide')} icon={<PanelRightClose size={18} />} onClick={() => toggle(false)} />
        </header>

        {ended ? (
          <p className={styles.note} role="status">
            {t('liveAv.ended')}
          </p>
        ) : (
          <>
            {(team || hostTeam) && (
              <TalkTo session={s} team={team?.name} target={voice === room ? 'class' : 'team'} setTarget={setTarget} hostTeam={hostTeam} />
            )}
            <Controls local={local} room={room} host={host} camFull={camFull} alone={state.status === 'on' && remotes.length === 0} hostCam={hostCam} />
            <ClassControls room={room} host={host} raised={raised.length} />
          </>
        )}

        {live && problems.map((p) => (
          <p key={p} className={styles.warning} role="status">
            {t(`liveAv.problems.${p}`)}
          </p>
        ))}
        {live &&
          remotes
            .filter((r) => r.failed)
            .map((r) => (
              <p key={r.peerId} className={styles.warning} role="status">
                {t('liveAv.failed', { name: nameOf(r.peerId) })}
              </p>
            ))}
        {live && state.error && (
          <p className={styles.warning} role="alert">
            {t(`liveAv.errors.${state.error}`)}
          </p>
        )}

        {live && state.status === 'on' && (videos.length > 0 || (state.cam && state.stream)) && (
          <div className={styles.tiles}>
            {state.cam && state.stream && <Tile stream={state.stream} name={t('liveAv.you')} micOff={!state.mic} speaking={speaking.has(SELF)} self />}
            {videos.map((r) => (
              <Tile key={r.peerId} stream={r.stream} name={nameOf(r.peerId)} micOff={!r.mic} speaking={speaking.has(r.peerId)} host={isHostPeer(r.peerId)} />
            ))}
          </div>
        )}

        <Tabs
          label={t('liveAv.title')}
          tabs={[
            { id: 'chat', label: t('liveAv.chat'), content: <ChatView room={room} session={s} host={host} readOnly={!live} /> },
            ...(team ? [{ id: 'team', label: t('liveAv.teamChat', { team: team.name, count: teamPeers.length + 1 }), content: <ChatView room={team.room} session={s} host={false} readOnly={!live} /> }] : []),
            {
              id: 'people',
              label: t('liveAv.people', { count: peers.length + 1 }),
              content: <People room={room} host={host && live} youMic={state.status === 'on' ? state.mic : null} youCam={state.cam} speaking={speaking} />,
            },
          ]}
        />
      </aside>
      {/* Sound plays through hidden audio elements, also while the panel is collapsed; video tiles are muted. */}
      {live && state.status === 'on' && remotes.map((r) => r.stream && <AudioOut key={r.peerId} stream={r.stream} />)}
    </>
  );
}

/** Where our voice goes in a team game: the class or the team; the host picks a team's room to join. */
function TalkTo({
  session: s,
  team,
  target,
  setTarget,
  hostTeam,
}: {
  session: LiveSession;
  team?: string;
  target: 'class' | 'team';
  setTarget: (target: 'class' | 'team') => void;
  hostTeam?: PanelProps['hostTeam'];
}) {
  const { t } = useTranslation();
  return (
    <div className={styles.talkTo}>
      {hostTeam && (
        <label className={styles.device}>
          <span>{t('liveAv.joinTeam')}</span>
          <Select value={hostTeam.value ?? ''} onChange={(e) => hostTeam.set(e.target.value || undefined)}>
            <option value="">{t('liveAv.noTeam')}</option>
            {s.teams.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </Select>
        </label>
      )}
      {team && (
        <div role="radiogroup" aria-label={t('liveAv.talkTo')} className={styles.buttons}>
          <span className={styles.hint}>{t('liveAv.talkTo')}</span>
          <Button size="s" variant={target === 'class' ? 'primary' : 'secondary'} role="radio" aria-checked={target === 'class'} onClick={() => setTarget('class')}>
            {t('liveAv.talkClass')}
          </Button>
          <Button size="s" variant={target === 'team' ? 'primary' : 'secondary'} role="radio" aria-checked={target === 'team'} onClick={() => setTarget('team')}>
            {t('liveAv.talkTeam', { team })}
          </Button>
        </div>
      )}
    </div>
  );
}

function Controls({ local, room, host, camFull, alone, hostCam }: { local: LocalMedia; room: LiveRoom; host: boolean; camFull: boolean; alone: boolean; hostCam: boolean }) {
  const { t } = useTranslation();
  const toast = useToast();
  const state = useEmitterValue(local.events, 'state', () => local.get());
  const [showDevices, setShowDevices] = useState(false);

  if (state.status === 'off') {
    return (
      <div className={styles.controls}>
        <Button variant="primary" size="s" icon={<Volume2 size={16} />} onClick={() => void local.start()}>
          {t('liveAv.join')}
        </Button>
        <p className={styles.hint}>{host ? t('liveAv.joinHintHost') : t('liveAv.joinHint', { count: MAX_PARTICIPANT_VIDEOS })}</p>
        {hostCam && <p className={styles.note}>{t('liveAv.hostCamOn')}</p>}
      </div>
    );
  }
  if (state.status === 'starting') return <p className={styles.note}>{t('liveAv.starting')}</p>;
  return (
    <div className={styles.controls}>
      <div className={styles.buttons}>
        <Button size="s" icon={state.mic ? <Mic size={16} /> : <MicOff size={16} />} aria-pressed={!state.mic} disabled={!state.stream} onClick={() => local.setMic(!state.mic)}>
          {state.mic ? t('liveAv.mute') : t('liveAv.unmute')}
        </Button>
        <Button size="s" icon={state.cam ? <VideoOff size={16} /> : <Video size={16} />} disabled={camFull} onClick={() => void local.setCam(!state.cam)}>
          {state.cam ? t('liveAv.camOff') : t('liveAv.camOn')}
        </Button>
        <IconButton label={t('liveAv.devices')} icon={<Settings size={16} />} pressed={showDevices} onClick={() => setShowDevices(!showDevices)} />
        <IconButton label={t('liveAv.leave')} icon={<PhoneOff size={16} />} onClick={() => local.stop()} />
      </div>
      {host && (
        <Button
          size="s"
          variant="ghost"
          icon={<MicOff size={16} />}
          onClick={() => {
            room.muteAll();
            toast(t('liveAv.mutedAll'), 'success');
          }}
        >
          {t('liveAv.muteAll')}
        </Button>
      )}
      {camFull && <p className={styles.hint}>{t('liveAv.camFull', { count: MAX_PARTICIPANT_VIDEOS })}</p>}
      {alone && <p className={styles.hint}>{t('liveAv.alone')}</p>}
      {showDevices && <DevicePicker local={local} />}
    </div>
  );
}

function ChatView({ room, session: s, host, readOnly }: { room: LiveRoom; session: LiveSession; host: boolean; readOnly: boolean }) {
  const { t, i18n } = useTranslation();
  const entries = useEmitterValue(room.chat.events, 'entries', () => room.chat.list());
  const [text, setText] = useState('');
  const list = useRef<HTMLOListElement>(null);
  const time = (at: number) => new Date(at).toLocaleTimeString(i18n.language, { hour: '2-digit', minute: '2-digit' });

  useEffect(() => {
    const el = list.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [entries.length]);

  const send = (e: FormEvent) => {
    e.preventDefault();
    if (room.chat.send(text)) setText('');
  };

  return (
    <div className={styles.chat}>
      {entries.length === 0 ? (
        <p className={styles.hint}>{t('liveAv.noMessages')}</p>
      ) : (
        <ol ref={list} className={styles.messages} role="log" aria-label={t('liveAv.chat')}>
          {entries.map((m) => (
            <li key={m.id} data-self={m.self || undefined}>
              <span className={styles.from}>
                {m.self ? t('liveAv.you') : m.name}
                {m.host && <span className={styles.badge}>{t('liveAv.host')}</span>} <time className={styles.time}>{time(m.at)}</time>
              </span>
              <span className={styles.text}>{m.text}</span>
            </li>
          ))}
        </ol>
      )}
      {!readOnly && (
        <form className={styles.compose} onSubmit={send}>
          <Input value={text} maxLength={CHAT_MAX_LENGTH} aria-label={t('liveAv.message')} placeholder={t('liveAv.message')} onChange={(e) => setText(e.target.value)} />
          <IconButton type="submit" label={t('liveAv.send')} icon={<Send size={16} />} disabled={!text.trim()} />
        </form>
      )}
      {host && (
        <CsvExport
          fileName={`chat-${s.title}`}
          label={t('liveAv.exportChat')}
          disabled={entries.length === 0}
          rows={() => [[t('liveAv.csv.time'), t('liveAv.csv.name'), t('liveAv.csv.message')], ...entries.map((m) => [new Date(m.at).toISOString(), m.name, m.text])]}
        />
      )}
    </div>
  );
}

interface PeopleProps {
  room: LiveRoom;
  /** The host's controls page while the session runs: hands can be lowered. */
  host: boolean;
  youMic: boolean | null;
  youCam: boolean;
  speaking: ReadonlySet<string>;
}

function People({ room, host, youMic, youCam, speaking }: PeopleProps) {
  const { t } = useTranslation();
  const peers = useEmitterValue(room.presence.events, 'roster', () => room.presence.list());
  const states = useEmitterValue(room.media.events, 'states', () => room.media.peerStates());
  const hands = useEmitterValue(room.hands.events, 'hands', () => room.hands.list());
  const myHand = useEmitterValue(room.hands.events, 'mine', () => room.hands.mine());
  // Raised hands first, in the order they went up; then hosts; then by name.
  const sorted = [...peers].sort(
    (a, b) =>
      (hands.get(a.id) ?? Infinity) - (hands.get(b.id) ?? Infinity) || Number(b.host) - Number(a.host) || a.name.localeCompare(b.name),
  );
  return (
    <ul className={styles.people}>
      <li data-speaking={speaking.has(SELF) || undefined}>
        <span>
          {t('liveAv.you')}
          {myHand && <HandIcon />}
        </span>
        <AvIcons mic={youMic} cam={youCam} />
      </li>
      {sorted.map((p) => {
        const av = states.get(p.id);
        return (
          <li key={p.id} data-speaking={speaking.has(p.id) || undefined}>
            <span>
              {p.name}
              {p.host && <span className={styles.badge}>{t('liveAv.host')}</span>}
              {hands.has(p.id) && <HandIcon />}
            </span>
            <span className={styles.icons}>
              {host && hands.has(p.id) && (
                <Button size="s" variant="ghost" onClick={() => room.lowerHands([p.id])}>
                  {t('liveAv.lowerHandOf', { name: p.name })}
                </Button>
              )}
              <AvIcons mic={av?.on ? av.mic : null} cam={!!av?.on && av.cam} />
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function HandIcon() {
  const { t } = useTranslation();
  return <Hand size={14} className={styles.hand} aria-label={t('liveAv.handUp')} role="img" />;
}

/** Raise a hand (students); share the screen and lower hands (hosts). Works without joining voice. */
function ClassControls({ room, host, raised }: { room: LiveRoom; host: boolean; raised: number }) {
  const { t } = useTranslation();
  const toast = useToast();
  const myHand = useEmitterValue(room.hands.events, 'mine', () => room.hands.mine());
  const sharing = useEmitterValue(room.screen.events, 'sharing', () => room.screen.isSharing());
  const [screen, setScreen] = useState<MediaStream | null>(null);

  const stopSharing = (stream: MediaStream | null) => {
    if (!room.isLeft) room.screen.share(null);
    if (stream) stopCapture(stream);
    setScreen(null);
  };
  // Ending the session or leaving the page stops the capture.
  const current = useRef<MediaStream | null>(null);
  useEffect(() => {
    current.current = screen;
  }, [screen]);
  useEffect(() => {
    return () => {
      if (current.current) stopCapture(current.current);
    };
  }, []);

  const share = async () => {
    const result = await captureScreen(() => stopSharing(current.current));
    if ('error' in result) {
      if (result.error !== 'cancelled') toast(t(`liveAv.screenErrors.${result.error}`), 'error');
      return;
    }
    setScreen(result.stream);
    room.screen.share(result.stream);
  };

  if (!host) {
    return (
      <div className={styles.buttons}>
        <Button size="s" icon={<Hand size={16} />} aria-pressed={myHand} onClick={() => room.hands.raise(!myHand)}>
          {myHand ? t('liveAv.lowerHand') : t('liveAv.raiseHand')}
        </Button>
      </div>
    );
  }
  return (
    <div className={styles.controls}>
      <div className={styles.buttons}>
        {sharing ? (
          <Button size="s" icon={<MonitorX size={16} />} onClick={() => stopSharing(screen)}>
            {t('liveAv.stopSharing')}
          </Button>
        ) : (
          <Button size="s" icon={<MonitorUp size={16} />} onClick={() => void share()}>
            {t('liveAv.shareScreen')}
          </Button>
        )}
        {raised > 0 && (
          <Button size="s" variant="ghost" icon={<Hand size={16} />} onClick={() => room.lowerHands()}>
            {t('liveAv.lowerAllHands', { count: raised })}
          </Button>
        )}
      </div>
      {sharing && screen && (
        <figure className={styles.ownScreen}>
          <ScreenVideo stream={screen} />
          <figcaption>{t('liveAv.sharingHint')}</figcaption>
        </figure>
      )}
    </div>
  );
}

/** A host's shared screen, above the student's page. */
function SharedScreen({ room }: { room: LiveRoom }) {
  const { t } = useTranslation();
  const remote = useEmitterValue(room.screen.events, 'remote', () => room.screen.current());
  const figure = useRef<HTMLElement>(null);
  if (!remote) return null;
  const name = room.presence.get(remote.peerId)?.name ?? t('liveAv.host');
  return (
    <figure ref={figure} className={styles.screen} aria-label={t('liveAv.screenOf', { name })}>
      {remote.stream ? <ScreenVideo stream={remote.stream} /> : <p className={styles.note}>{t('liveAv.screenConnecting')}</p>}
      <figcaption className={styles.screenBar}>
        <span>{t('liveAv.screenOf', { name })}</span>
        <IconButton label={t('liveAv.fullscreen')} icon={<Maximize size={16} />} onClick={() => void figure.current?.requestFullscreen?.().catch(() => undefined)} />
      </figcaption>
    </figure>
  );
}

function ScreenVideo({ stream }: { stream: MediaStream }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream;
  }, [stream]);
  return <video ref={ref} autoPlay playsInline muted />;
}

const SELF = 'self';
const NO_ENTRIES: ReturnType<LiveRoom['chat']['list']> = [];
const NO_PEERS: ReturnType<LiveRoom['presence']['list']> = [];
const NOBODY: ReadonlySet<string> = new Set();

/** Who is speaking among these audio streams (by id), measured with Web Audio in this browser. */
function useSpeaking(streams: ReadonlyMap<string, MediaStream>): ReadonlySet<string> {
  const [speaking, setSpeaking] = useState<ReadonlySet<string>>(NOBODY);
  const detector = useRef<SpeakingDetector | null>(null);
  useEffect(() => {
    const d = new SpeakingDetector();
    detector.current = d;
    const off = d.events.on('speaking', setSpeaking);
    return () => {
      off();
      d.destroy();
      detector.current = null;
    };
  }, []);
  useEffect(() => {
    detector.current?.watch(streams);
  }, [streams]);
  return streams.size ? speaking : NOBODY;
}

/** Mic and camera state; `mic` null: not in voice. */
function AvIcons({ mic, cam }: { mic: boolean | null; cam: boolean }) {
  const { t } = useTranslation();
  if (mic === null) return null;
  return (
    <span className={styles.icons}>
      {cam && <Video size={14} aria-label={t('liveAv.cameraOn')} role="img" />}
      {mic ? <Mic size={14} aria-label={t('liveAv.micOn')} role="img" /> : <MicOff size={14} aria-label={t('liveAv.micOff')} role="img" />}
    </span>
  );
}

/** One person's picture. Always muted: sound comes from AudioOut. */
function Tile({
  stream,
  name,
  micOff,
  speaking,
  host = false,
  self = false,
}: {
  stream: RemoteMedia['stream'];
  name: string;
  micOff: boolean;
  speaking: boolean;
  host?: boolean;
  self?: boolean;
}) {
  const { t } = useTranslation();
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream;
  }, [stream]);
  return (
    <figure className={styles.tile} data-host={host || undefined} data-speaking={speaking || undefined}>
      <video ref={ref} autoPlay playsInline muted data-self={self || undefined} />
      <figcaption>
        {micOff && <MicOff size={12} aria-label={t('liveAv.micOff')} role="img" />} {name}
      </figcaption>
    </figure>
  );
}

function AudioOut({ stream }: { stream: MediaStream }) {
  const ref = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream;
  }, [stream]);
  return <audio ref={ref} autoPlay />;
}

function DevicePicker({ local }: { local: LocalMedia }) {
  const { t } = useTranslation();
  const [devices, setDevices] = useState<{ mics: MediaDeviceInfo[]; cams: MediaDeviceInfo[] } | null>(null);
  const chosen = local.devices();
  useEffect(() => {
    let cancelled = false;
    void listDevices().then((d) => !cancelled && setDevices(d));
    return () => {
      cancelled = true;
    };
  }, []);
  if (!devices) return null;
  const select = (kind: 'mic' | 'cam', list: MediaDeviceInfo[], value: string | undefined, label: string) => (
    <label className={styles.device}>
      <span>{label}</span>
      <Select value={value ?? ''} onChange={(e) => void local.setDevice(kind, e.target.value)}>
        <option value="">{t('liveAv.defaultDevice')}</option>
        {list.map((d, i) => (
          <option key={d.deviceId || i} value={d.deviceId}>
            {d.label || `${label} ${i + 1}`}
          </option>
        ))}
      </Select>
    </label>
  );
  return (
    <div className={styles.devices}>
      {select('mic', devices.mics, chosen.micId, t('liveAv.microphone'))}
      {select('cam', devices.cams, chosen.camId, t('liveAv.camera'))}
    </div>
  );
}
