import type { RouteObject } from 'react-router';
import { NotFound } from './NotFound';
import { PageLoading } from './PageLoading';
import type { Section } from './section';
import { Shell } from './Shell';

export function createAppRoutes(sections: readonly Section[]): RouteObject[] {
  return [
    {
      path: '/',
      element: <Shell sections={sections} />,
      // Shown only while the first lazily loaded page's code arrives.
      hydrateFallbackElement: <PageLoading />,
      children: [
        ...sections.flatMap((s): RouteObject[] => (s.path === '' ? s.routes : [{ path: s.path, children: s.routes }])),
        { path: '*', element: <NotFound /> },
      ],
    },
  ];
}
