import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FlaskConical } from 'lucide-react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';
import { ToastProvider } from '../ui/Toast';
import { createAppRoutes } from './routes';
import { navEntries, type Section } from './section';
import { sections } from './sections';

function renderApp(withSections: readonly Section[], path = '/') {
  const router = createMemoryRouter(createAppRoutes(withSections), { initialEntries: [path] });
  render(
    <ToastProvider>
      <RouterProvider router={router} />
    </ToastProvider>,
  );
  return router;
}

const labSection: Section = {
  id: 'lab',
  path: 'lab',
  routes: [{ index: true, element: <p>Lab page</p> }],
  nav: { icon: FlaskConical, labelKey: 'nav.lab', order: 15 },
};

describe('section registry', () => {
  it('turns a new section into a navigation entry and a route', async () => {
    const router = renderApp([...sections, labSection]);
    const [sideNav] = screen.getAllByRole('navigation', { name: 'Main navigation' });
    const link = within(sideNav!).getByRole('link', { name: 'nav.lab' });

    await userEvent.click(link);

    expect(router.state.location.pathname).toBe('/lab');
    expect(screen.getByText('Lab page')).toBeInTheDocument();
  });

  it('orders entries and hides those for other roles', () => {
    const instructorOnly: Section = { ...labSection, id: 'staff', nav: { ...labSection.nav!, order: 1, roles: ['instructor'] } };
    const all = [...sections, labSection, instructorOnly];
    expect(navEntries(all, 'student').map((e) => e.id)).toEqual(['home', 'quizzes', 'lab', 'flashcards', 'warmups', 'materials', 'tasks', 'progress', 'guide']);
    // Instructor-only entries come after the ones students see too, whatever their order.
    expect(navEntries(all, 'instructor').map((e) => `${e.group}:${e.id}`)).toEqual([
      'main:home',
      'main:quizzes',
      'main:lab',
      'main:flashcards',
      'main:warmups',
      'main:materials',
      'main:tasks',
      'main:progress',
      'main:guide',
      'instructor:staff',
      'instructor:batches',
      'instructor:live',
      'instructor:reviews',
      'instructor:reports',
      'instructor:publishing',
    ]);
  });

  it('shows top-bar entries in the top bar only', () => {
    cleanup();
    renderApp([...sections, { ...labSection, nav: { ...labSection.nav!, placement: 'top' } }]);
    const [sideNav] = screen.getAllByRole('navigation', { name: 'Main navigation' });
    expect(within(sideNav!).queryByRole('link', { name: 'nav.lab' })).toBeNull();
    expect(within(screen.getByRole('banner')).getByRole('link', { name: 'nav.lab' })).toBeInTheDocument();
  });

  it('shows the not-found page for unknown paths', () => {
    renderApp(sections, '/nope');
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
  });
});
