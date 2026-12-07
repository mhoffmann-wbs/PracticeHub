import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Catalog, CatalogEntry } from '../content/schema';
import { AlreadyDeletedError, deletionChanges, planDeletion } from './deletion';
import { PublishDialog } from './PublishDialog';
import styles from './Publish.module.css';
import { removeDraft } from './useDraft';

// What a deletion takes with it, and the pull request (docs/plan/41-deleting-content.md).

const TYPE_NAMES: Record<string, string> = { quiz: 'quiz', cards: 'flashcard pack', warmup: 'warmup', material: 'material page' };

const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Editor drafts of the items in this browser (keys as the editors use them). */
function forgetDrafts(entries: readonly CatalogEntry[]) {
  for (const e of entries) {
    if (e.source) ['quiz', 'material', 'warmup'].forEach((kind) => removeDraft(`${kind}:content/${e.source}`));
    if (e.type === 'cards') removeDraft(`cards:${e.id}`);
  }
}

export function DeleteItemDialog({ catalog, entry, onClose }: { catalog: Catalog; entry: CatalogEntry; onClose: () => void }) {
  const { t } = useTranslation();
  const plan = useMemo(() => planDeletion(catalog, entry), [catalog, entry]);
  const [withDataset, setWithDataset] = useState(false);
  const translations = plan.entries.slice(1);
  const typeName = TYPE_NAMES[entry.type] ?? entry.type;

  const intro = (
    <div className={styles.stack}>
      <p>{t('deleteItem.intro', { title: entry.title })}</p>
      {translations.length > 0 && (
        <div>
          <p>{t('deleteItem.translations', { count: translations.length })}</p>
          <ul>
            {translations.map((e) => (
              <li key={e.key}>
                {e.title} ({e.lang.toUpperCase()})
              </li>
            ))}
          </ul>
        </div>
      )}
      {plan.dataset && (
        <label>
          <input type="checkbox" checked={withDataset} onChange={(e) => setWithDataset(e.target.checked)} /> {t('deleteItem.dataset', { id: plan.dataset })}
          <span className={styles.muted}> {t('deleteItem.datasetHint')}</span>
        </label>
      )}
      <p className={styles.muted}>{t('deleteItem.cleanup')}</p>
    </div>
  );

  return (
    <PublishDialog
      heading={t('deleteItem.title', { title: entry.title })}
      title={`Delete ${typeName}: ${entry.title}`}
      branchHint={`delete-${entry.type}-${entry.id}`}
      intro={intro}
      danger
      prepare={(github) => deletionChanges(github, plan, { withDataset, today: localDay() })}
      describeError={(err) => (err instanceof AlreadyDeletedError ? t('deleteItem.gone') : undefined)}
      onPublished={() => forgetDrafts(plan.entries)}
      onClose={onClose}
    />
  );
}
