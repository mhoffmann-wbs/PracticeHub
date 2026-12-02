import { Mic, MicOff, PanelRightClose, MessagesSquare, PhoneOff, Send, Settings, Video, VideoOff, Volume2 } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { LiveSession } from '../../../data/liveModel';
import { listDevices, LocalMedia } from '../../../live/av/localMedia';
import type { LiveRoom } from '../../../live/net/liveRoom';
import { MAX_PARTICIPANT_VIDEOS, type RemoteMedia } from '../../../live/net/media';
import { CHAT_MAX_LENGTH } from '../../../live/net/protocol';
import { Button, IconButton } from '../../../ui/Button';
import { CountBadge } from '../../../ui/CountBadge';
import { CsvExport } from '../../../ui/CsvExport';
import { Input, Select } from '../../../ui/Field';
import { Tabs } from '../../../ui/Tabs';
import { useToast } from '../../../ui/Toast';
import { useEmitterValue, useLiveRoom } from './useLiveRoom';
import styles from './LiveAv.module.css';

/** Narrower than this, the panel starts collapsed and sits above the page instead of beside it (same as in LiveAv.module.css). */
const WIDE_QUERY = '(min-width: 1200px)';

interface Props {
  session: LiveSession;
  /** Our display name, as the others see it. */
  name: string;
  /** The host's controls page (moderation, transcript). */
  host: boolean;
  children: ReactNode;
}

/**
 * A live page with the session's voice, video and chat in a collapsible side panel. Sessions
 * started before voice and video existed (no room secret) show just the page.
 */
export function LiveAv({ session, name, host, children }: Props) {
  if (!session.avSecret) return <>{children}</>;
  return (
    <WithRoom session={session} name={name} host={host}>
      {children}
    </WithRoom>
  );
}

function WithRoom({ session: s, name, host, children }: Props) {
  const { t } = useTranslation();
  const room = useLiveRoom(s, { name, host });
  const [open, setOpen] = useState(() => window.matchMedia?.(WIDE_QUERY).matches ?? true);
  const [local, setLocal] = useState<LocalMedia | null>(null);
  const ended = s.phase === 'ended';

  useEffect(() => {
    const l = new LocalMedia({ startMuted: !host });
    // The microphone and camera exist only while the page is shown.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLocal(l);
    return () => l.destroy();
  }, [host]);

  useEffect(() => {
    if (ended) local?.stop(false);
  }, [ended, local]);

  return (
    <div className={styles.layout} data-open={open || undefined}>
      <div className={styles.main}>{children}</div>
      {room.status === 'ready' && local ? (
        <Panel room={room.room} local={local} session={s} host={host} ended={ended} open={open} setOpen={setOpen} />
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
  local: LocalMedia;
  session: LiveSession;
  host: boolean;
  ended: boolean;
  open: boolean;
  setOpen: (open: boolean) => void;
}

function Panel({ room, local, session: s, host, ended, open, setOpen }: PanelProps) {
  const { t } = useTranslation();
  const toast = useToast();
  const state = useEmitterValue(local.events, 'state', () => local.get());
  const remotes = useEmitterValue(room.media.events, 'remotes', () => room.media.list());
  const peers = useEmitterValue(room.presence.events, 'roster', () => room.presence.list());
  const entries = useEmitterValue(room.chat.events, 'entries', () => room.chat.list());
  const problems = useEmitterValue(room.events, 'problems', () => room.problems());
  const [seen, setSeen] = useState(0);

  // While the panel is open, everything in the chat counts as read.
  const unread = open ? 0 : entries.filter((e) => e.id > seen && !e.self).length;
  const toggle = (next: boolean) => {
    if (!next) setSeen(entries.at(-1)?.id ?? 0);
    setOpen(next);
  };

  useEffect(() => {
    if (room.isLeft) return;
    room.media.setLocal(state.status === 'on' ? { stream: state.stream, mic: state.mic, cam: state.cam } : null);
  }, [room, state]);

  useEffect(() => {
    return room.events.on('mutedByHost', () => {
      if (!local.get().mic) return;
      local.setMic(false);
      toast(t('liveAv.mutedByHost'));
    });
  }, [room, local, toast, t]);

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
  const live = !ended && !room.isLeft;

  return (
    <>
      <Button className={styles.toggle} size="s" icon={<MessagesSquare size={16} />} aria-expanded={open} onClick={() => toggle(!open)}>
        {open ? t('liveAv.hide') : t('liveAv.show')}
        {!open && <CountBadge count={unread} label={t('liveAv.unread', { count: unread })} />}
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
          <Controls local={local} room={room} host={host} camFull={camFull} alone={state.status === 'on' && remotes.length === 0} />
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
            {state.cam && state.stream && <Tile stream={state.stream} name={t('liveAv.you')} micOff={!state.mic} self />}
            {videos.map((r) => (
              <Tile key={r.peerId} stream={r.stream} name={nameOf(r.peerId)} micOff={!r.mic} host={isHostPeer(r.peerId)} />
            ))}
          </div>
        )}

        <Tabs
          label={t('liveAv.title')}
          tabs={[
            { id: 'chat', label: t('liveAv.chat'), content: <ChatView room={room} session={s} host={host} readOnly={!live} /> },
            { id: 'people', label: t('liveAv.people', { count: peers.length + 1 }), content: <People room={room} youMic={state.status === 'on' ? state.mic : null} youCam={state.cam} /> },
          ]}
        />
      </aside>
      {/* Sound plays through hidden audio elements, also while the panel is collapsed; video tiles are muted. */}
      {live && state.status === 'on' && remotes.map((r) => r.stream && <AudioOut key={r.peerId} stream={r.stream} />)}
    </>
  );
}

function Controls({ local, room, host, camFull, alone }: { local: LocalMedia; room: LiveRoom; host: boolean; camFull: boolean; alone: boolean }) {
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

function People({ room, youMic, youCam }: { room: LiveRoom; youMic: boolean | null; youCam: boolean }) {
  const { t } = useTranslation();
  const peers = useEmitterValue(room.presence.events, 'roster', () => room.presence.list());
  const states = useEmitterValue(room.media.events, 'states', () => room.media.peerStates());
  const sorted = [...peers].sort((a, b) => Number(b.host) - Number(a.host) || a.name.localeCompare(b.name));
  return (
    <ul className={styles.people}>
      <li>
        <span>{t('liveAv.you')}</span>
        <AvIcons mic={youMic} cam={youCam} />
      </li>
      {sorted.map((p) => {
        const av = states.get(p.id);
        return (
          <li key={p.id}>
            <span>
              {p.name}
              {p.host && <span className={styles.badge}>{t('liveAv.host')}</span>}
            </span>
            <AvIcons mic={av?.on ? av.mic : null} cam={!!av?.on && av.cam} />
          </li>
        );
      })}
    </ul>
  );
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
function Tile({ stream, name, micOff, host = false, self = false }: { stream: RemoteMedia['stream']; name: string; micOff: boolean; host?: boolean; self?: boolean }) {
  const { t } = useTranslation();
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream;
  }, [stream]);
  return (
    <figure className={styles.tile} data-host={host || undefined}>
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
