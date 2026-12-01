import { createContext, useContext } from 'react';
import type { NavEntry } from './section';

export const SectionsContext = createContext<NavEntry[]>([]);

/** Navigation entries visible to the current user, in order. */
export function useNavEntries(): NavEntry[] {
  return useContext(SectionsContext);
}
