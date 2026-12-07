import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { versionsOf } from '../../catalog/translations';
import type { Catalog, CatalogEntry } from '../../content/schema';
import { Button } from '../../ui/Button';
import { LanguageFlags } from '../../ui/LanguageFlags';
import styles from './Quizzes.module.css';

// Quizzes played in the player's language (docs/plan/38-multilingual-quizzes.md): the versions
// share their ids, so any of them can be shown for the same live session.

/** The quiz's language versions and the one to show: the player's choice, else the UI language, else `entry`. */
export function useQuizVersion(catalog: Catalog, entry: CatalogEntry) {
  const { i18n } = useTranslation();
  const versions = useMemo(() => versionsOf(catalog.entries, entry), [catalog, entry]);
  const [chosen, choose] = useState<string>();
  const shown = versions.find((v) => v.lang === chosen) ?? versions.find((v) => v.lang === i18n.language) ?? entry;
  return { versions, shown, choose };
}

/** One button per language, for quizzes in more than one. */
export function QuizLanguagePicker({ versions, shown, choose }: ReturnType<typeof useQuizVersion>) {
  const { t } = useTranslation();
  if (versions.length < 2) return null;
  return (
    <div role="group" aria-label={t('quiz.language')} className={styles.languages}>
      {versions.map((v) => (
        <Button key={v.key} size="s" variant={v.key === shown.key ? 'primary' : 'ghost'} aria-pressed={v.key === shown.key} lang={v.lang} onClick={() => choose(v.lang)}>
          <LanguageFlags langs={[v.lang]} />
          {t(`language.${v.lang}`)}
        </Button>
      ))}
    </div>
  );
}
