import { PUBLIC_ROUTE, type Section } from '../../app/section';

export const privacySection: Section = {
  id: 'privacy',
  path: 'privacy',
  routes: [{ index: true, handle: PUBLIC_ROUTE, lazy: async () => ({ Component: (await import('./PrivacyPage')).PrivacyPage }) }],
};
