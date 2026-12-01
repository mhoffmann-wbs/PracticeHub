import { TrendingUp } from 'lucide-react';
import type { Section } from '../../app/section';

export const progressSection: Section = {
  id: 'progress',
  path: 'progress',
  routes: [{ index: true, lazy: async () => ({ Component: (await import('./ProgressPage')).ProgressPage }) }],
  nav: { icon: TrendingUp, labelKey: 'nav.progress', order: 50 },
};
