import { Layers } from 'lucide-react';
import type { Section } from '../../app/section';

export const flashcardsSection: Section = {
  id: 'flashcards',
  path: 'flashcards',
  routes: [
    { index: true, lazy: async () => ({ Component: (await import('./FlashcardsPage')).FlashcardsPage }) },
    { path: 'due', lazy: async () => ({ Component: (await import('./DuePage')).DuePage }) },
    { path: 'import', lazy: async () => ({ Component: (await import('./ImportPage')).ImportPage }) },
    { path: 'mine/new', lazy: async () => ({ Component: (await import('./EditorPages')).OwnNewPackPage }) },
    { path: 'mine/:packId', lazy: async () => ({ Component: (await import('./PackPages')).OwnPackPage }) },
    { path: 'mine/:packId/edit', lazy: async () => ({ Component: (await import('./EditorPages')).OwnEditPackPage }) },
    { path: 'repo/new', lazy: async () => ({ Component: (await import('./EditorPages')).RepoNewPackPage }) },
    { path: ':id/edit', lazy: async () => ({ Component: (await import('./EditorPages')).RepoEditPackPage }) },
    { path: ':id', lazy: async () => ({ Component: (await import('./PackPages')).CatalogPackPage }) },
  ],
  nav: { icon: Layers, labelKey: 'nav.flashcards', order: 20 },
  contentTypes: [{ type: 'cards', icon: Layers, labelKey: 'types.cards', href: (id) => `/flashcards/${id}`, listHref: '/flashcards', dashboard: async () => (await import('./Dashboard')).cardsDashboard }],
  today: async () => (await import('./today')).flashcardsToday,
};
