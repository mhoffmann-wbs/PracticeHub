import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Emitter } from '../../../lib/emitter';
import { openCamera, type LocalMedia, type LocalState } from '../../../live/av/localMedia';
import { useLocalAv } from './LiveAv';
import { useEmitterValue } from './useLiveRoom';
import styles from './PresenterCamera.module.css';

const NO_EVENTS = new Emitter<{ state: LocalState }>();

/**
 * The instructor's camera in a corner of the projector view. Inside the session's room (`LiveAv`)
 * it is the room's camera, so the class sees it too; without one (old sessions) it is shown
 * here only.
 */
export function usePresenterCamera(): { on: boolean; toggle: () => void; view: React.ReactNode } {
  const local = useLocalAv();
  const state = useEmitterValue(local?.events ?? NO_EVENTS, 'state', () => local?.get() ?? null);
  const [preview, setPreview] = useState(false);
  if (!local || !state) {
    return { on: preview, toggle: () => setPreview(!preview), view: preview && <LocalPreview /> };
  }
  const on = state.status !== 'off' && state.cam;
  return {
    on,
    toggle: () => void toggleRoomCamera(local, on),
    view: on && state.stream ? <CameraVideo stream={state.stream} /> : state.error === 'noCam' || state.error === 'denied' ? <CameraError /> : null,
  };
}

/**
 * The instructor's microphone from the presenter's bar: from off, joins the room with the
 * microphone only (the camera stays off); then mutes and unmutes. Unavailable without a room
 * (old sessions, or voice closed in a public session).
 */
export function usePresenterMic(): { available: boolean; on: boolean; toggle: () => void } {
  const local = useLocalAv();
  const state = useEmitterValue(local?.events ?? NO_EVENTS, 'state', () => local?.get() ?? null);
  if (!local || !state) return { available: false, on: false, toggle: () => undefined };
  const on = state.status !== 'off' && state.mic;
  return {
    available: true,
    on,
    toggle: () => {
      if (local.get().status !== 'off') return local.setMic(!on);
      local.setMic(true);
      void local.start();
    },
  };
}

/** Turns the camera on or off; from off, joins the room with the camera only (the microphone stays off until unmuted in the panel). */
async function toggleRoomCamera(local: LocalMedia, on: boolean) {
  const joining = !on && local.get().status === 'off';
  if (joining) local.setMic(false);
  await local.setCam(!on);
  if (joining) await local.start();
}

function CameraVideo({ stream }: { stream: MediaStream }) {
  const { t } = useTranslation();
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream;
  }, [stream]);
  return <video ref={ref} className={styles.camera} autoPlay playsInline muted aria-label={t('liveAv.presenterCamera')} />;
}

function CameraError() {
  const { t } = useTranslation();
  return (
    <p className={styles.error} role="alert">
      {t('liveAv.presenterCameraError')}
    </p>
  );
}

/** The camera shown on this screen only; it turns off with the picture. */
function LocalPreview() {
  const [stream, setStream] = useState<MediaStream>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let opened: MediaStream | undefined;
    let cancelled = false;
    openCamera().then(
      (s) => {
        if (cancelled) return s.getTracks().forEach((track) => track.stop());
        opened = s;
        setStream(s);
      },
      () => !cancelled && setFailed(true),
    );
    return () => {
      cancelled = true;
      opened?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  if (failed) return <CameraError />;
  return stream ? <CameraVideo stream={stream} /> : null;
}
