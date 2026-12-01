import { BookOpen } from 'lucide-react';
import { createElement } from 'react';
import { ComingSoon } from '../../app/ComingSoon';
import type { Section } from '../../app/section';

export const materialsSection: Section = {
  id: 'materials',
  path: 'material',
  routes: [{ index: true, element: createElement(ComingSoon, { labelKey: 'nav.materials' }) }],
  nav: { icon: BookOpen, labelKey: 'nav.materials', order: 40 },
  contentTypes: ['material'],
};
