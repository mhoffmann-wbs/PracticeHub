import { SearchX } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { useContentTypes } from '../app/SectionsContext';
import { primaryAssignment } from '../data/assignmentModel';
import { useProgressSummary } from '../data/progress';
import type { Catalog, CatalogEntry } from '../content/schema';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/EmptyState';
import styles from './CatalogBrowser.module.css';
import { useContentAccess } from './access';
import { CatalogCard } from './CatalogCard';
import { createSearch, FILTER_KEYS, matchesFilter, type CatalogFilter } from './search';
import { useVocabulary } from './useCatalog';

type FilterKey = (typeof FILTER_KEYS)[number];

export interface CatalogBrowserProps {
  catalog: Catalog;
  /** The entries this view is about (e.g. all material); filters and search narrow them down. */
  entries: readonly CatalogEntry[];
  /** Free-text query; results are ranked by relevance when set. */
  query?: string;
  /** Filters to offer; the type filter only makes sense where several types are listed. */
  filters?: readonly FilterKey[];
  /** Order without a query. */
  sort?: (a: CatalogEntry, b: CatalogEntry) => number;
  showType?: boolean;
}

/** Filterable list of catalog entries. Filters live in the URL (?course=…&topic=…), so views can be shared. */
export function CatalogBrowser({ catalog, entries, query = '', filters = ['course', 'topic', 'lang'], sort, showType }: CatalogBrowserProps) {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const vocab = useVocabulary(catalog);
  const contentTypes = useContentTypes();
  const { summary } = useProgressSummary();
  const access = useContentAccess();
  const [now] = useState(() => Date.now());

  // Only types some section can show.
  const listable = useMemo(() => entries.filter((e) => contentTypes[e.type]), [entries, contentTypes]);
  const sorted = useMemo(() => (sort ? [...listable].sort(sort) : listable), [listable, sort]);
  const search = useMemo(() => createSearch(catalog, sorted), [catalog, sorted]);

  const filter: CatalogFilter = Object.fromEntries(filters.map((k) => [k, params.get(k) ?? undefined]));
  const results = search(query).filter((e) => matchesFilter(e, filter));

  const setFilter = (key: FilterKey, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };
  const clearFilters = () => {
    const next = new URLSearchParams(params);
    filters.forEach((k) => next.delete(k));
    setParams(next, { replace: true });
  };
  const anyFilter = filters.some((k) => params.get(k));

  const used = (pick: (e: CatalogEntry) => readonly string[]) => new Set(listable.flatMap(pick));
  const options: Record<FilterKey, { value: string; label: string }[]> = {
    type: [...used((e) => [e.type])].map((type) => ({ value: type, label: t(contentTypes[type]?.labelKey ?? type) })),
    course: vocab.courses.map((c) => ({ value: c.id, label: c.name })),
    topic: vocab.topics.filter((tp) => used((e) => e.topics).has(tp.id)).map((tp) => ({ value: tp.id, label: tp.name })),
    lang: [...used((e) => [e.lang])].sort().map((lang) => ({ value: lang, label: t(`language.${lang}`) })),
  };

  return (
    <div>
      {filters.length > 0 && (
        <div className={styles.filters} role="group" aria-label={t('catalog.filters')}>
          {filters.map((key) => (
            <label key={key} className={styles.filter}>
              <span>{t(`catalog.filter.${key}`)}</span>
              <select value={filter[key] ?? ''} onChange={(e) => setFilter(key, e.target.value)}>
                <option value="">{t('catalog.filter.all')}</option>
                {options[key].map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
          ))}
          {anyFilter && (
            <Button size="s" variant="ghost" onClick={clearFilters}>
              {t('catalog.clearFilters')}
            </Button>
          )}
        </div>
      )}

      <p className={styles.count} aria-live="polite">
        {t('catalog.results', { count: results.length })}
      </p>

      {results.length ? (
        <ul className={styles.grid}>
          {results.map((entry) => (
            <CatalogCard
              key={entry.key}
              entry={entry}
              contentType={contentTypes[entry.type]!}
              vocab={vocab}
              showType={showType}
              progress={summary.items[entry.key]}
              assignment={primaryAssignment(access.assignments, entry.key, now)}
              markHidden={access.all}
              now={now}
            />
          ))}
        </ul>
      ) : (
        <EmptyState icon={<SearchX size={28} />} title={t('catalog.noResults')}>
          <p>{t('catalog.noResultsHint')}</p>
        </EmptyState>
      )}
    </div>
  );
}
