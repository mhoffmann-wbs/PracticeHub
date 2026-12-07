import { Share2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useContentTypes } from '../app/SectionsContext';
import type { Catalog } from '../content/schema';
import { shareWithBatch, useAllAssignments } from '../data/assignments';
import { useAllBatches } from '../data/batches';
import { Button } from '../ui/Button';
import { Checkbox, FormError } from '../ui/Field';
import { LanguageFlags } from '../ui/LanguageFlags';
import { useToast } from '../ui/Toast';
import { useAction } from '../ui/useAction';
import { batchAccess, canSeeWith } from './access';
import { CatalogList, type CatalogBrowserProps, type WhoFilter } from './CatalogBrowser';
import styles from './CatalogBrowser.module.css';
import { groupBySet } from './search';
import type { TranslatedEntry } from './translations';
import { useVocabulary } from './useCatalog';

const BATCH = 'batch:';

/**
 * The catalog list for instructors, with "Who sees it": public, hidden or what one batch sees.
 * For a batch, the items it doesn't see yet follow as a checklist to share in one go.
 */
export function InstructorCatalog(props: CatalogBrowserProps) {
  const { t } = useTranslation();
  const batches = useAllBatches();
  const assignments = useAllAssignments();
  const { catalog, showType } = props;

  const who = useMemo<WhoFilter>(() => {
    const active = batches.status === 'ready' ? batches.data.filter((b) => !b.archived) : [];
    const sharedWith = (batchId: string) => (assignments.status === 'ready' ? assignments.data.filter((a) => a.batchId === batchId) : undefined);
    return {
      options: [
        { value: 'public', label: t('catalog.who.public') },
        { value: 'hidden', label: t('catalog.who.hidden') },
        ...active.map((b) => ({ value: `${BATCH}${b.id}`, label: b.name, group: t('catalog.who.batches') })),
      ],
      matches: (value) => {
        if (value === 'public' || value === 'hidden') return (e) => e.visibility === value;
        if (!value.startsWith(BATCH)) return undefined;
        const shared = sharedWith(value.slice(BATCH.length));
        return shared && canSeeWith(catalog, batchAccess(shared));
      },
      after: (value, rest) => {
        const batch = value.startsWith(BATCH) ? active.find((b) => b.id === value.slice(BATCH.length)) : undefined;
        return batch && rest.length > 0 ? <BulkShare key={batch.id} catalog={catalog} batchId={batch.id} batchName={batch.name} items={rest} showType={showType} /> : null;
      },
    };
  }, [batches, assignments, catalog, showType, t]);

  return <CatalogList {...props} who={who} />;
}

/** The items a batch doesn't see yet, grouped by set, to tick and share with one click. */
function BulkShare({ catalog, batchId, batchName, items, showType }: { catalog: Catalog; batchId: string; batchName: string; items: readonly TranslatedEntry[]; showType?: boolean }) {
  const { t } = useTranslation();
  const toast = useToast();
  const vocab = useVocabulary(catalog);
  const contentTypes = useContentTypes();
  const { pending, error, run } = useAction();
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const groups = useMemo(() => groupBySet(items, vocab.sets.map((st) => st.id)), [items, vocab.sets]);
  // Shared items leave the list; only what is still in it counts.
  const chosen = items.filter((i) => picked.has(i.entry.key)).map((i) => i.entry.key);

  const toggle = (keys: readonly string[], on: boolean) => {
    const next = new Set(picked);
    keys.forEach((k) => (on ? next.add(k) : next.delete(k)));
    setPicked(next);
  };
  const allOf = (list: readonly TranslatedEntry[]) => list.map((i) => i.entry.key);
  const share = () =>
    void run(() => shareWithBatch(batchId, chosen)).then((r) => {
      if (!r.ok) return;
      toast(t('catalog.bulk.shared', { count: chosen.length, batch: batchName }), 'success');
      setPicked(new Set());
    });

  return (
    <section className={styles.bulk} aria-labelledby="bulk-share-title">
      <h2 id="bulk-share-title">{t('catalog.bulk.title', { batch: batchName })}</h2>
      <p className={styles.count}>{t('catalog.bulk.hint')}</p>
      <Checkbox label={t('catalog.bulk.all', { count: items.length })} checked={chosen.length === items.length} onChange={(e) => toggle(allOf(items), e.target.checked)} />
      {groups.map((group) => (
        <fieldset key={group.set ?? ''} className={styles.bulkGroup}>
          <legend>
            <Checkbox
              label={group.set ? vocab.setName(group.set) : t('catalog.bulk.noSet')}
              checked={group.items.every((i) => picked.has(i.entry.key))}
              onChange={(e) => toggle(allOf(group.items), e.target.checked)}
            />
          </legend>
          <ul className={styles.bulkList}>
            {group.items.map(({ entry, langs }) => (
              <li key={entry.key}>
                <Checkbox
                  label={
                    <>
                      {entry.title}
                      {showType && contentTypes[entry.type] && <span className={styles.bulkType}> · {t(contentTypes[entry.type]!.labelKey)}</span>}
                      {langs.length > 1 && <LanguageFlags langs={langs} />}
                    </>
                  }
                  checked={picked.has(entry.key)}
                  onChange={(e) => toggle([entry.key], e.target.checked)}
                />
              </li>
            ))}
          </ul>
        </fieldset>
      ))}
      <FormError>{error}</FormError>
      <div>
        <Button variant="primary" icon={<Share2 size={16} />} disabled={pending || chosen.length === 0} onClick={share}>
          {t('catalog.bulk.share', { count: chosen.length, batch: batchName })}
        </Button>
      </div>
    </section>
  );
}
