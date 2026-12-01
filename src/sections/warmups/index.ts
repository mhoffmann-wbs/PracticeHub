import { SquareTerminal } from 'lucide-react';
import { createElement } from 'react';
import { ComingSoon } from '../../app/ComingSoon';
import type { Section } from '../../app/section';

export const warmupsSection: Section = {
  id: 'warmups',
  path: 'warmups',
  routes: [{ index: true, element: createElement(ComingSoon, { labelKey: 'nav.warmups' }) }],
  nav: { icon: SquareTerminal, labelKey: 'nav.warmups', order: 30 },
  contentTypes: [{ type: 'warmup', icon: SquareTerminal, labelKey: 'types.warmup', href: (id) => `/warmups/${id}`, listHref: '/warmups' }],
};
