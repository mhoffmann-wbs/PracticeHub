import { useEffect, useMemo, useState } from 'react';
import type { ContentDashboard } from '../../../app/dashboard';
import { isTracked } from '../../../app/section';
import { useContentTypes } from '../../../app/SectionsContext';
import { batchAccess, visibleEntries } from '../../../catalog/access';
import { contentUrl, fetchJson } from '../../../catalog/store';
import { isScorable, quizItemSchema, type QuizItem } from '../../../content/quiz/model';
import { itemPath, type Catalog } from '../../../content/schema';
import type { Assignment } from '../../../data/assignmentModel';
import type { Attempt } from '../../../data/attempts';
import type { Column, QuestionResults } from './model';

/** The tracked items the batch can see (public ones and what is shared with it), in catalog order. */
export function useColumns(catalog: Catalog, assignments: readonly Assignment[]): Column[] {
  const contentTypes = useContentTypes();
  return useMemo(() => {
    const assigned = new Set(assignments.map((a) => a.contentKey));
    const order = Object.keys(contentTypes);
    return visibleEntries(catalog, batchAccess(assignments))
      .filter((e) => isTracked(contentTypes, e.type))
      .sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type))
      .map((entry) => ({ entry, assigned: assigned.has(entry.key) }));
  }, [catalog, assignments, contentTypes]);
}

/** One content type's dashboard parts (undefined when it has none). */
export function useContentDashboard(type: string): { loaded: boolean; parts?: ContentDashboard } {
  const contentTypes = useContentTypes();
  const load = contentTypes[type]?.dashboard;
  const [state, setState] = useState<{ type: string; parts?: ContentDashboard }>();
  useEffect(() => {
    let alive = true;
    void load?.().then((parts) => alive && setState({ type, parts }));
    return () => {
      alive = false;
    };
  }, [load, type]);
  if (!load) return { loaded: true };
  return state?.type === type ? { loaded: true, parts: state.parts } : { loaded: false };
}

/** Every content type's dashboard parts, loaded once. */
export function useContentDashboards(): Record<string, ContentDashboard> {
  const contentTypes = useContentTypes();
  const [loaded, setLoaded] = useState<Record<string, ContentDashboard>>({});
  useEffect(() => {
    let alive = true;
    for (const ct of Object.values(contentTypes)) {
      void ct.dashboard?.().then((parts) => alive && setLoaded((all) => ({ ...all, [ct.type]: parts })));
    }
    return () => {
      alive = false;
    };
  }, [contentTypes]);
  return loaded;
}

/**
 * Per-question results of each student's latest attempt at each quiz, with the questions' own
 * topics (for weak topics by question). Loads the quizzes the attempts are for.
 */
export async function questionResultsOf(catalog: Catalog, attempts: readonly Attempt[]): Promise<Record<string, Record<string, QuestionResults>>> {
  const latest = new Map<string, Attempt>();
  for (const a of attempts) {
    const id = `${a.uid} ${a.contentKey}`;
    const known = latest.get(id);
    if (!known || (a.submittedAt?.toMillis() ?? 0) > (known.submittedAt?.toMillis() ?? 0)) latest.set(id, a);
  }
  const quizzes = new Map<string, QuizItem | undefined>();
  for (const key of new Set(attempts.map((a) => a.contentKey))) {
    const entry = catalog.entries.find((e) => e.key === key && e.type === 'quiz');
    quizzes.set(key, entry ? await fetchJson(`${contentUrl(itemPath('quiz', entry.id))}?v=${catalog.version}`).then((json) => quizItemSchema.parse(json), () => undefined) : undefined);
  }
  const results: Record<string, Record<string, QuestionResults>> = {};
  for (const a of latest.values()) {
    const quiz = quizzes.get(a.contentKey);
    if (!quiz) continue;
    const questions = quiz.questions.filter(isScorable).flatMap((q) => {
      const r = a.results[q.id];
      return r ? [{ ...(q.topics ? { topics: q.topics } : {}), points: r.points, maxPoints: r.maxPoints }] : [];
    });
    (results[a.uid] ??= {})[a.contentKey] = { questions };
  }
  return results;
}
