import type { ComponentType } from 'react';
import type { Catalog, CatalogEntry } from '../content/schema';
import type { Attempt } from '../data/attempts';
import type { BatchStudent, ProgressDoc } from '../data/dashboard';

// What a content type adds to the instructor dashboard (docs/plan/12-instructor-dashboard.md).
// Types only: sections load their dashboard parts lazily (SectionContentType.dashboard).

export interface StudentItemProps {
  catalog: Catalog;
  entry: CatalogEntry;
  /** The student's item document, with its details. */
  progress: ProgressDoc;
  /** The student's quiz attempts at this item, newest first. */
  attempts: readonly Attempt[];
}

export interface ItemInsightsProps {
  catalog: Catalog;
  entry: CatalogEntry;
  students: readonly BatchStudent[];
  /** Item documents of the students who opened it, by uid. */
  progress: Readonly<Record<string, ProgressDoc>>;
  /** The students' attempts at it (when `attempts` is set), newest first. */
  attempts: readonly Attempt[];
}

/**
 * What a section adds to a batch's pages that isn't about catalog items (e.g. assignments,
 * step 35). Types only: sections load them lazily (Section.batchParts).
 */
export interface BatchParts {
  /** A card on the batch's overview. */
  BatchPanel?: ComponentType<{ batchId: string }>;
  /** A card on a student's page in the batch. */
  StudentPanel?: ComponentType<{ batchId: string; uid: string }>;
}

export interface ContentDashboard {
  /** A short account of one student's work on an item (e.g. cards learned and due). */
  StudentItem?: ComponentType<StudentItemProps>;
  /** The item across the batch (e.g. per-question correctness). */
  ItemInsights?: ComponentType<ItemInsightsProps>;
  /** The item page needs the students' quiz attempts. */
  attempts?: boolean;
}
