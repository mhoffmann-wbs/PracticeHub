import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { openCamera } from '../../../live/av/localMedia';
import styles from './PresenterCamera.module.css';

/**
 * The instructor's own camera in a corner of the projector view (for a class that watches the
 * screen remotely). Local only: nothing is sent, and the camera turns off with the picture.
 */
export function PresenterCamera() {
  const { t } = useTranslation();
  const ref = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let stream: MediaStream | undefined;
    let cancelled = false;
    openCamera().then(
      (s) => {
        if (cancelled) return s.getTracks().forEach((track) => track.stop());
        stream = s;
        if (ref.current) ref.current.srcObject = s;
      },
      () => !cancelled && setFailed(true),
    );
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  if (failed) {
    return (
      <p className={styles.error} role="alert">
        {t('liveAv.presenterCameraError')}
      </p>
    );
  }
  return <video ref={ref} className={styles.camera} autoPlay playsInline muted aria-label={t('liveAv.presenterCamera')} />;
}
