import { FilePen, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { listDrafts, readDraft, removeDraft, saveDraft } from '../../publish/useDraft';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { useConfirm } from '../../ui/Confirm';
import { draftHref, NEW_DRAFT } from './drafts';
import styles from './Warmups.module.css';

/** The title in a draft's front matter (without parsing the YAML: this list is light). */
const titleOf = (text: string) => /^title:\s*(?:"((?:[^"\\]|\\.)*)"|'([^']*)'|(.*?))\s*$/m.exec(text)?.slice(1).find((x) => x !== undefined)?.trim();

/** Instructors: warmups in progress in this browser, new ones and changes to published ones. */
export function WarmupDrafts() {
  const { t, i18n } = useTranslation();
  const confirm = useConfirm();
  const [drafts, setDrafts] = useState(() => {
    // Before drafts had ids there was one new-warmup draft, "warmup:new".
    const earlier = readDraft('warmup:new');
    if (earlier) {
      saveDraft(`${NEW_DRAFT}earlier`, earlier.text);
      removeDraft(earlier.key);
    }
    return listDrafts('warmup:').filter((d) => d.key.startsWith(NEW_DRAFT) || d.key.endsWith('.md'));
  });
  if (!drafts.length) return null;

  const remove = async (key: string, title: string) => {
    if (!(await confirm(t('warmupDrafts.confirmDelete', { title })))) return;
    removeDraft(key);
    setDrafts(drafts.filter((d) => d.key !== key));
  };

  return (
    <Card as="section" className={styles.drafts} aria-labelledby="warmup-drafts">
      <h2 id="warmup-drafts">{t('warmupDrafts.title')}</h2>
      <p className={styles.muted}>{t('warmupDrafts.hint')}</p>
      <ul className={styles.importList}>
        {drafts.map((d) => {
          const title = titleOf(d.text) || t('warmupDrafts.untitled');
          return (
            <li key={d.key}>
              <span>
                <Link to={draftHref(d.key)}>
                  <FilePen size={14} aria-hidden="true" /> {title}
                </Link>
                <span className={styles.muted}>
                  {' '}
                  · {d.key.startsWith(NEW_DRAFT) ? t('warmupDrafts.new') : t('warmupDrafts.changes')} · {new Date(d.at).toLocaleString(i18n.language)}
                </span>
              </span>
              <Button size="s" variant="ghost" icon={<Trash2 size={14} />} onClick={() => void remove(d.key, title)}>
                {t('warmupDrafts.delete')}
              </Button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
