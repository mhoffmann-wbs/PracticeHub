import { createContext, useContext } from 'react';
import type { NavEntry, SectionContentType } from './section';

export interface SectionsInfo {
  /** Navigation entries visible to the current user, in order. */
  nav: NavEntry[];
  contentTypes: Record<string, SectionContentType>;
}

export const SectionsContext = createContext<SectionsInfo>({ nav: [], contentTypes: {} });

export function useNavEntries(): NavEntry[] {
  return useContext(SectionsContext).nav;
}

/** Display info (icon, name, link) for a content type, if a section owns it. */
export function useContentTypes(): Record<string, SectionContentType> {
  return useContext(SectionsContext).contentTypes;
}
