import { useTranslation } from 'react-i18next';
import { Markdown } from '../../ui/Markdown';
import de from './privacy.de.md?raw';
import en from './privacy.en.md?raw';

/**
 * The privacy notice text in the current language. It is longer text, so it lives in Markdown
 * files per language rather than in the locale JSON. Used by the privacy page and the sign-up dialog.
 */
export function PrivacyNotice() {
  const { i18n } = useTranslation();
  return <Markdown source={i18n.language === 'de' ? de : en} />;
}
