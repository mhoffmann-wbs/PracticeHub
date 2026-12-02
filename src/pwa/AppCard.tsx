import { MonitorDown } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCatalog } from '../catalog/useCatalog';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { install, isIos, offlinePacks, usePwa } from './pwa';
import styles from './AppCard.module.css';

/** On the profile page: installing PracticeHub, and whether flashcards are ready for offline use. */
export function AppCard() {
  const { t } = useTranslation();
  const { canInstall, installed, cacheVersion } = usePwa();
  const catalog = useCatalog();
  const [packs, setPacks] = useState<{ ready: number; total: number } | null>(null);

  const ready = catalog.status === 'ready' ? catalog.catalog : undefined;
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    void offlinePacks(ready).then((p) => !cancelled && setPacks(p));
    return () => {
      cancelled = true;
    };
  }, [ready, cacheVersion]);

  return (
    <Card as="section" aria-labelledby="app-title">
      <h2 id="app-title">{t('pwa.appTitle')}</h2>
      {installed ? (
        <p>{t('pwa.installed')}</p>
      ) : (
        <>
          <p className={styles.muted}>{t('pwa.installIntro')}</p>
          {canInstall ? (
            <Button variant="primary" icon={<MonitorDown size={16} />} onClick={() => void install()}>
              {t('pwa.install')}
            </Button>
          ) : (
            <p>{isIos() ? t('pwa.installIos') : t('pwa.installOther')}</p>
          )}
        </>
      )}
      <p className={styles.muted} role="status">
        {packs ? t('pwa.offlinePacks', { ready: packs.ready, total: packs.total }) : t('pwa.offlineUnavailable')}
      </p>
    </Card>
  );
}
