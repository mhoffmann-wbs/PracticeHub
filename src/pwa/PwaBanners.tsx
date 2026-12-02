import { RefreshCw, WifiOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '../ui/Button';
import { applyUpdate, usePwa } from './pwa';
import styles from './PwaBanners.module.css';

/** Above every page: no connection, or a new version waiting for a reload. */
export function PwaBanners() {
  const { t } = useTranslation();
  const { offline, updateReady } = usePwa();
  return (
    <>
      {offline && (
        <div className={styles.banner} role="status">
          <WifiOff size={18} aria-hidden="true" />
          <p>{t('pwa.offline')}</p>
        </div>
      )}
      {updateReady && (
        <div className={styles.banner} data-tone="update" role="status">
          <RefreshCw size={18} aria-hidden="true" />
          <p>{t('pwa.updateReady')}</p>
          <Button size="s" variant="primary" onClick={applyUpdate}>
            {t('pwa.reload')}
          </Button>
        </div>
      )}
    </>
  );
}
