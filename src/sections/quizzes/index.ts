import { ListChecks } from 'lucide-react';
import type { Section } from '../../app/section';

export const quizzesSection: Section = {
  id: 'quizzes',
  path: 'quizzes',
  routes: [
    { index: true, lazy: async () => ({ Component: (await import('./QuizzesPage')).QuizzesPage }) },
    { path: 'mine/new', lazy: async () => ({ Component: (await import('./editor/EditorPage')).EditorPage }) },
    { path: 'mine/import', lazy: async () => ({ Component: (await import('./ImportPage')).ImportPage }) },
    { path: 'mine/:quizId', lazy: async () => ({ Component: (await import('./OwnQuizPage')).OwnQuizPage }) },
    { path: 'mine/:quizId/edit', lazy: async () => ({ Component: (await import('./editor/EditorPage')).EditorPage }) },
    { path: 'repo/new', lazy: async () => ({ Component: (await import('./editor/EditorPage')).RepoNewQuizPage }) },
    { path: ':id/edit', lazy: async () => ({ Component: (await import('./editor/EditorPage')).RepoEditQuizPage }) },
    { path: ':id/copy', lazy: async () => ({ Component: (await import('./editor/EditorPage')).RepoCopyQuizPage }) },
    { path: 'shared/:data', lazy: async () => ({ Component: (await import('./SharedQuizPage')).SharedQuizPage }) },
    { path: 'attempts/:attemptId', lazy: async () => ({ Component: (await import('./AttemptPage')).AttemptPage }) },
    { path: ':id', lazy: async () => ({ Component: (await import('./CatalogQuizPage')).CatalogQuizPage }) },
  ],
  nav: { icon: ListChecks, labelKey: 'nav.quizzes', order: 10 },
  contentTypes: [{ type: 'quiz', icon: ListChecks, labelKey: 'types.quiz', href: (id) => `/quizzes/${id}`, listHref: '/quizzes', dashboard: async () => (await import('./Dashboard')).quizDashboard }],
  today: async () => (await import('./today')).quizzesToday,
};
