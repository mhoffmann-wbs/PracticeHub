import type { Section } from '../../app/section';

// Global search across all content types; reached from the top bar, so no navigation entry.
export const searchSection: Section = {
  id: 'search',
  path: 'search',
  routes: [{ index: true, lazy: async () => ({ Component: (await import('./SearchPage')).SearchPage }) }],
};
