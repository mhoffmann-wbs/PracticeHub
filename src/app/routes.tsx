import type { RouteObject } from 'react-router';
import { NotFound } from './NotFound';
import type { Section } from './section';
import { Shell } from './Shell';

export function createAppRoutes(sections: readonly Section[]): RouteObject[] {
  return [
    {
      path: '/',
      element: <Shell sections={sections} />,
      children: [
        ...sections.flatMap((s): RouteObject[] => (s.path === '' ? s.routes : [{ path: s.path, children: s.routes }])),
        { path: '*', element: <NotFound /> },
      ],
    },
  ];
}
