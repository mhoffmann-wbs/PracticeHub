import { useTranslation } from 'react-i18next';
import { usePageTitle } from '../../app/usePageTitle';
import { Markdown } from '../../ui/Markdown';
import de from './privacy.de.md?raw';
import en from './privacy.en.md?raw';

// The notice is longer text, so it lives in Markdown files per language rather than in the locale JSON.
export function PrivacyPage() {
  const { t, i18n } = useTranslation();
  usePageTitle(t('privacy.title'));
  return (
    <article style={{ maxWidth: '72ch' }}>
      <h1>{t('privacy.title')}</h1>
      <Markdown source={i18n.language === 'de' ? de : en} />
    </article>
  );
}
