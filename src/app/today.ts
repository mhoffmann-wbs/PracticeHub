import type { TFunction } from 'i18next';
import type { LucideIcon } from 'lucide-react';
import type { Catalog, CatalogEntry } from '../content/schema';
import type { Assignment } from '../data/assignmentModel';
import type { Summary } from '../data/progressSchemas';

// What sections add to the Today page (docs/plan/13-today-gamification.md). Types only:
// sections load their part lazily (Section.today).

export interface TodayContext {
  catalog: Catalog;
  /** Entries the student may see (of the content types sections show). */
  entries: readonly CatalogEntry[];
  /** The route of an entry. */
  hrefOf: (entry: CatalogEntry) => string;
  summary: Summary;
  assignments: readonly Assignment[];
  /** Courses of the student's batches (empty without batches). */
  courses: readonly string[];
  /** When the student first saw each entry ("entry:<key>") and assignment ("assignment:<id>"); empty on the first visit. */
  firstSeen: Readonly<Record<string, number>>;
  now: number;
  t: TFunction;
  language: string;
}

export type TodayGroup = 'due' | 'cards' | 'continue' | 'new' | 'suggested';

/** The groups in the order the page shows them. */
export const TODAY_GROUPS: readonly TodayGroup[] = ['due', 'cards', 'continue', 'new', 'suggested'];

/** Groups shown below the section tiles: worth a look, but nothing is waiting in them. */
export const LATER_GROUPS: ReadonlySet<TodayGroup> = new Set(['new', 'suggested']);

export interface TodayItem {
  /** Unique on the page. */
  id: string;
  /** The content key; an item shows only in the first group that lists it. */
  key?: string;
  group: TodayGroup;
  /** Content type, for the icon. */
  type: string;
  /** An icon for items that aren't catalog content (e.g. assignments); else the type's. */
  icon?: LucideIcon;
  title: string;
  href: string;
  note?: string;
  /** Sort order within the group, ascending. */
  rank: number;
  /** Shown as a button above the group's list (e.g. "Study all due"). */
  primary?: boolean;
}

export interface TodayPart {
  /** The section's items for the page; undefined while they load. A hook: the page calls it on every render. */
  useItems: (ctx: TodayContext) => readonly TodayItem[] | undefined;
}
