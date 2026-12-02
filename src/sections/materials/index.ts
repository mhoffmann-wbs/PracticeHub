import { BookOpen } from 'lucide-react';
import type { Section } from '../../app/section';

export const materialsSection: Section = {
  id: 'materials',
  path: 'material',
  // Pages load on first visit, so the Markdown renderer isn't part of the initial download.
  routes: [
    { index: true, lazy: async () => ({ Component: (await import('./MaterialListPage')).MaterialListPage }) },
    { path: 'repo/new', lazy: async () => ({ Component: (await import('./MaterialEditorPage')).RepoNewMaterialPage }) },
    { path: ':id/edit', lazy: async () => ({ Component: (await import('./MaterialEditorPage')).RepoEditMaterialPage }) },
    { path: ':id', lazy: async () => ({ Component: (await import('./MaterialPage')).MaterialPage }) },
  ],
  nav: { icon: BookOpen, labelKey: 'nav.materials', order: 40 },
  contentTypes: [{ type: 'material', icon: BookOpen, labelKey: 'types.material', href: (id) => `/material/${id}`, listHref: '/material' }],
  today: async () => (await import('./today')).materialsToday,
};
