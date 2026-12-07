import { CircleCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useContentTypes } from '../app/SectionsContext';
import { dueOf, primaryAssignment, timedStatus, type Assignment } from '../data/assignmentModel';
import { useProgressSummary } from '../data/progress';
import { useSession } from '../data/session';
import type { CatalogEntry } from '../content/schema';
import { useContentAccess } from './access';
import styles from './AssignedStrip.module.css';
import { describeAssignment } from './assignmentText';
import { versionsOf } from './translations';
import { useCatalog } from './useCatalog';

/** Assignments drop off the strip this long after their due date or close. */
const STALE_MS = 14 * 86_400_000;

/** "Assigned to you": what the student's batches shared, soonest due first. Renders nothing without assignments. */
export function AssignedStrip({ types }: { types?: readonly string[] }) {
  const { t, i18n } = useTranslation();
  const catalog = useCatalog();
  const access = useContentAccess();
  const session = useSession();
  const contentTypes = useContentTypes();
  const { summary } = useProgressSummary();
  const [now] = useState(() => Date.now());

  const rows = useMemo(() => {
    if (catalog.status !== 'ready') return [];
    const keys = [...new Set(access.assignments.map((a) => a.contentKey))];
    return keys
      .flatMap((key): { entry: CatalogEntry; assignment: Assignment }[] => {
        const entry = catalog.catalog.entries.find((e) => e.key === key);
        const assignment = primaryAssignment(access.assignments, key, now);
        if (!entry || !assignment || !contentTypes[entry.type] || (types && !types.includes(entry.type))) return [];
        const due = dueOf(assignment);
        return due !== null && due < now - STALE_MS ? [] : [{ entry, assignment }];
      })
      .sort((a, b) => rank(a.assignment, now) - rank(b.assignment, now) || (dueOf(a.assignment) ?? Infinity) - (dueOf(b.assignment) ?? Infinity));
  }, [catalog, access.assignments, contentTypes, types, now]);

  if (!rows.length) return null;
  const batchName = (id: string) => (session.status === 'signedIn' ? session.batches.find((b) => b.id === id)?.name : undefined);

  return (
    <section className={styles.strip} aria-labelledby="assigned-title">
      <h2 id="assigned-title">{t('assign.toYou')}</h2>
      <ul>
        {rows.map(({ entry, assignment }) => {
          const type = contentTypes[entry.type]!;
          // Opened in the UI language when the shared item has a version in it.
          const shown = catalog.status === 'ready' ? (versionsOf(catalog.catalog.entries, entry).find((v) => v.lang === i18n.language) ?? entry) : entry;
          const done = summary.items[entry.key]?.completed;
          const batch = batchName(assignment.batchId);
          return (
            <li key={entry.key} data-open={(assignment.kind === 'timed' && timedStatus(assignment, now) === 'open') || undefined}>
              <type.icon size={20} aria-hidden="true" className={styles.icon} />
              <span className={styles.text}>
                <Link to={type.href(shown.id)}>{shown.title}</Link>
                <span className={styles.muted}>
                  {describeAssignment(assignment, t, i18n.language, now)}
                  {batch && ` · ${batch}`}
                </span>
              </span>
              {done && (
                <span className={styles.done}>
                  <CircleCheck size={16} aria-hidden="true" /> {t('progress.status.done')}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Open timed quizzes first, then upcoming ones, then the rest. */
function rank(a: Assignment, now: number) {
  if (a.kind !== 'timed') return 2;
  const status = timedStatus(a, now);
  return status === 'open' ? 0 : status === 'upcoming' ? 1 : 3;
}
