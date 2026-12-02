import { createContext, useContext } from 'react';
import type { NavEntry, SectionContentType } from './section';
import type { TodayPart } from './today';

export interface SectionsInfo {
  /** Navigation entries visible to the current user, in order. */
  nav: NavEntry[];
  contentTypes: Record<string, SectionContentType>;
  /** The sections' Today parts, in registry order. */
  today: readonly (() => Promise<TodayPart>)[];
}

export const SectionsContext = createContext<SectionsInfo>({ nav: [], contentTypes: {}, today: [] });

export function useNavEntries(): NavEntry[] {
  return useContext(SectionsContext).nav;
}

/** Display info (icon, name, link) for a content type, if a section owns it. */
export function useContentTypes(): Record<string, SectionContentType> {
  return useContext(SectionsContext).contentTypes;
}

/** Loaders of the sections' Today parts. */
export function useTodayParts(): readonly (() => Promise<TodayPart>)[] {
  return useContext(SectionsContext).today;
}
