import { ListChecks } from 'lucide-react';
import { createElement } from 'react';
import { ComingSoon } from '../../app/ComingSoon';
import type { Section } from '../../app/section';

export const quizzesSection: Section = {
  id: 'quizzes',
  path: 'quizzes',
  routes: [{ index: true, element: createElement(ComingSoon, { labelKey: 'nav.quizzes' }) }],
  nav: { icon: ListChecks, labelKey: 'nav.quizzes', order: 10 },
  contentTypes: [{ type: 'quiz', icon: ListChecks, labelKey: 'types.quiz', href: (id) => `/quizzes/${id}`, listHref: '/quizzes' }],
};
