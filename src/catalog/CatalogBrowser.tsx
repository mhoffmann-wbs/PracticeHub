import { SearchX } from 'lucide-react';
import { lazy, Suspense, useMemo, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { isTracked } from '../app/section';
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
import { groupTranslations, versionsOf, type TranslatedEntry } from './translations';
import { useVocabulary } from './useCatalog';

type FilterKey = (typeof FILTER_KEYS)[number];

// Instructors only: who sees what (public, hidden, each batch), loaded with the batches.
const InstructorCatalog = lazy(async () => ({ default: (await import('./InstructorCatalog')).InstructorCatalog }));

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

/** The "Who sees it" filter for instructors (?who=…). */
export interface WhoFilter {
  options: { value: string; label: string; group?: string }[];
  /** Which entries the chosen option keeps; undefined while that isn't known yet. */
  matches: (value: string) => ((entry: CatalogEntry) => boolean) | undefined;
  /** Shown below the results, with the entries the option leaves out (other filters applied). */
  after?: (value: string, rest: readonly TranslatedEntry[]) => ReactNode;
}

/** Filterable list of catalog entries. Filters live in the URL (?course=…&topic=…), so views can be shared. */
export function CatalogBrowser(props: CatalogBrowserProps) {
  const access = useContentAccess();
  if (!access.all) return <CatalogList {...props} />;
  return (
    <Suspense fallback={<CatalogList {...props} />}>
      <InstructorCatalog {...props} />
    </Suspense>
  );
}

export function CatalogList({ catalog, entries, query = '', filters = ['set', 'course', 'topic', 'lang'], sort, showType, who }: CatalogBrowserProps & { who?: WhoFilter }) {
  const { t, i18n } = useTranslation();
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
  const whoValue = (who && params.get('who')) || '';
  const whoMatches = whoValue ? who?.matches(whoValue) : undefined;
  const filtered = search(query).filter((e) => matchesFilter(e, filter));
  // Translations of one item are one card, in the UI language.
  const results = groupTranslations(whoMatches ? filtered.filter(whoMatches) : filtered, i18n.language);
  const rest = whoMatches ? groupTranslations(filtered.filter((e) => !whoMatches(e)), i18n.language) : [];

  const setFilter = (key: FilterKey | 'who', value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };
  const clearFilters = () => {
    const next = new URLSearchParams(params);
    filters.forEach((k) => next.delete(k));
    next.delete('who');
    setParams(next, { replace: true });
  };
  const anyFilter = filters.some((k) => params.get(k)) || !!whoValue;

  const used = (pick: (e: CatalogEntry) => readonly string[]) => new Set(listable.flatMap(pick));
  const options: Record<FilterKey, { value: string; label: string }[]> = {
    type: [...used((e) => [e.type])].map((type) => ({ value: type, label: t(contentTypes[type]?.labelKey ?? type) })),
    course: vocab.courses.map((c) => ({ value: c.id, label: c.name })),
    topic: vocab.topics.filter((tp) => used((e) => e.topics).has(tp.id)).map((tp) => ({ value: tp.id, label: tp.name })),
    lang: [...used((e) => [e.lang])].sort().map((lang) => ({ value: lang, label: t(`language.${lang}`) })),
    set: vocab.sets.filter((st) => used((e) => (e.set ? [e.set] : [])).has(st.id)).map((st) => ({ value: st.id, label: st.name })),
  };
  // A set filter only where sets are used (or one is chosen, e.g. from a shared link).
  const shown = filters.filter((k) => k !== 'set' || options.set.length > 0 || filter.set);

  return (
    <div>
      {(shown.length > 0 || who) && (
        <div className={styles.filters} role="group" aria-label={t('catalog.filters')}>
          {shown.map((key) => (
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
          {who && (
            <label className={styles.filter}>
              <span>{t('catalog.filter.who')}</span>
              <select value={whoValue} onChange={(e) => setFilter('who', e.target.value)}>
                <option value="">{t('catalog.filter.all')}</option>
                {who.options
                  .filter((o) => !o.group)
                  .map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                {[...new Set(who.options.flatMap((o) => o.group ?? []))].map((group) => (
                  <optgroup key={group} label={group}>
                    {who.options
                      .filter((o) => o.group === group)
                      .map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
            </label>
          )}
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
          {results.map(({ entry, langs }) => (
            <CatalogCard
              key={entry.key}
              entry={entry}
              langs={langs}
              contentType={contentTypes[entry.type]!}
              vocab={vocab}
              showType={showType}
              progress={isTracked(contentTypes, entry.type) ? summary.items[entry.key] : undefined}
              assignment={primaryAssignment(access.assignments, versionsOf(catalog.entries, entry).map((e) => e.key), now)}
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
      {whoMatches && who?.after?.(whoValue, rest)}
    </div>
  );
}
