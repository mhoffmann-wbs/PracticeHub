import { useMemo } from 'react';
import type { Assignment } from '../data/assignmentModel';
import { useSession } from '../data/session';
import type { Catalog, CatalogEntry } from '../content/schema';

/** What the current user may see of the catalog. */
export interface ContentAccess {
  /** What is shared with the student is still loading. */
  loading: boolean;
  /** Instructors see everything, hidden items included. */
  all: boolean;
  /** The student's assignments: they make hidden items visible. */
  assignments: readonly Assignment[];
}

const NONE: readonly Assignment[] = [];

export function useContentAccess(): ContentAccess {
  const session = useSession();
  const instructor = session.status === 'signedIn' && session.role === 'instructor';
  const assignments = session.status === 'signedIn' ? session.assignments : NONE;
  return useMemo(
    () => ({ loading: session.status === 'loading' || (!instructor && assignments === undefined), all: instructor, assignments: assignments ?? NONE }),
    [session.status, instructor, assignments],
  );
}

/** Access as a batch sees it: public items and what is shared with the batch. */
export const batchAccess = (assignments: readonly Assignment[]): ContentAccess => ({ loading: false, all: false, assignments });

export const canSee = (entry: CatalogEntry, access: ContentAccess) =>
  entry.visibility === 'public' || access.all || access.assignments.some((a) => a.contentKey === entry.key);

/** Entries to list: public ones, and hidden ones only where an assignment shares them. */
export function visibleEntries(catalog: Catalog, access: ContentAccess): CatalogEntry[] {
  return catalog.entries.filter((e) => canSee(e, access));
}

export type EntryLookup = { status: 'found'; entry: CatalogEntry } | { status: 'loading' } | { status: 'notShared' } | { status: 'notFound' };

/** The entry behind a direct link; hidden items not shared with the student are "not shared". */
export function findEntry(catalog: Catalog, access: ContentAccess, type: string, id: string | undefined): EntryLookup {
  const entry = catalog.entries.find((e) => e.type === type && e.id === id);
  if (!entry) return { status: 'notFound' };
  if (canSee(entry, access)) return { status: 'found', entry };
  return access.loading ? { status: 'loading' } : { status: 'notShared' };
}
