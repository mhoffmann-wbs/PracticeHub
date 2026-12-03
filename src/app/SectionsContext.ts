import { createContext, useContext } from 'react';
import type { BatchParts } from './dashboard';
import type { NavEntry, SectionContentType } from './section';
import type { TodayPart } from './today';

export interface SectionsInfo {
  /** Navigation entries visible to the current user, in order. */
  nav: NavEntry[];
  contentTypes: Record<string, SectionContentType>;
  /** The sections' Today parts, in registry order. */
  today: readonly (() => Promise<TodayPart>)[];
  /** The sections' batch page parts, in registry order. */
  batchParts: readonly (() => Promise<BatchParts>)[];
}

export const SectionsContext = createContext<SectionsInfo>({ nav: [], contentTypes: {}, today: [], batchParts: [] });

export function useNavEntries(): NavEntry[] {
  return useContext(SectionsContext).nav;
}

/** Display info (icon, name, link) for a content type, if a section owns it. */
export function useContentTypes(): Record<string, SectionContentType> {
  return useContext(SectionsContext).contentTypes;
}

/** Loaders of the sections' batch page parts. */
export function useBatchParts(): readonly (() => Promise<BatchParts>)[] {
  return useContext(SectionsContext).batchParts;
}

/** Loaders of the sections' Today parts. */
export function useTodayParts(): readonly (() => Promise<TodayPart>)[] {
  return useContext(SectionsContext).today;
}
