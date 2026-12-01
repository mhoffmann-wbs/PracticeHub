import { Layers } from 'lucide-react';
import { createElement } from 'react';
import { ComingSoon } from '../../app/ComingSoon';
import type { Section } from '../../app/section';

export const flashcardsSection: Section = {
  id: 'flashcards',
  path: 'flashcards',
  routes: [{ index: true, element: createElement(ComingSoon, { labelKey: 'nav.flashcards' }) }],
  nav: { icon: Layers, labelKey: 'nav.flashcards', order: 20 },
  contentTypes: [{ type: 'cards', icon: Layers, labelKey: 'types.cards', href: (id) => `/flashcards/${id}`, listHref: '/flashcards' }],
};
