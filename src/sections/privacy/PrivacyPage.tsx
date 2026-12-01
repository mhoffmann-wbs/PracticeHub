import { useTranslation } from 'react-i18next';
import { usePageTitle } from '../../app/usePageTitle';
import { PrivacyNotice } from './PrivacyNotice';

export function PrivacyPage() {
  const { t } = useTranslation();
  usePageTitle(t('privacy.title'));
  return (
    <article style={{ maxWidth: '72ch' }}>
      <h1>{t('privacy.title')}</h1>
      <PrivacyNotice />
    </article>
  );
}
