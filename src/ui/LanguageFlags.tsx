import { useTranslation } from 'react-i18next';
import type { ContentLanguage } from '../content/frontMatter';
import de from './flags/de.svg';
import en from './flags/en.svg';
import styles from './LanguageFlags.module.css';

const FLAGS: Record<ContentLanguage, string> = { en, de };

/** Small flags for the languages an item is available in (British for English, German for German). */
export function LanguageFlags({ langs }: { langs: readonly ContentLanguage[] }) {
  const { t } = useTranslation();
  const names = langs.map((lang) => t(`language.${lang}`));
  return (
    <span className={styles.flags} role="img" aria-label={t('catalog.languages', { languages: names.join(', ') })} title={names.join(' · ')}>
      {langs.map((lang) => (
        <img key={lang} src={FLAGS[lang]} alt="" className={styles.flag} />
      ))}
    </span>
  );
}
