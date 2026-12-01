import { GitPullRequest } from 'lucide-react';
import type { Section } from '../../app/section';

export const publishingSection: Section = {
  id: 'publishing',
  path: 'publishing',
  routes: [{ index: true, lazy: async () => ({ Component: (await import('./PublishingPage')).PublishingPage }) }],
  nav: { icon: GitPullRequest, labelKey: 'nav.publishing', order: 95, roles: ['instructor'] },
};
