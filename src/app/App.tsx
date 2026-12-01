import { createHashRouter, RouterProvider } from 'react-router';
import { ToastProvider } from '../ui/Toast';
import { createAppRoutes } from './routes';
import { sections } from './sections';

// Hash routing: GitHub Pages has no server-side routing.
const router = createHashRouter(createAppRoutes(sections));

export function App() {
  return (
    <ToastProvider>
      <RouterProvider router={router} />
    </ToastProvider>
  );
}
