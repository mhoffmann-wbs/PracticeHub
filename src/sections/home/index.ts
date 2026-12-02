import { House } from 'lucide-react';
import { createElement } from 'react';
import type { Section } from '../../app/section';
import { CelebrationBanner } from './CelebrationBanner';
import { HomePage } from './HomePage';

export const homeSection: Section = {
  id: 'home',
  path: '',
  routes: [{ index: true, element: createElement(HomePage) }],
  nav: { icon: House, labelKey: 'nav.home', order: 0 },
  banner: CelebrationBanner,
  today: async () => (await import('./today')).homeToday,
};
