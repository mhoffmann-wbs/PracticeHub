import { PUBLIC_ROUTE, type Section } from '../../app/section';

// Sign-in, sign-up, joining as a guest, password reset and the profile. Reached from the account menu, so no nav entry.
export const accountSection: Section = {
  id: 'account',
  path: 'account',
  routes: [
    { path: 'signin', handle: PUBLIC_ROUTE, lazy: async () => ({ Component: (await import('./SignInPage')).SignInPage }) },
    { path: 'signup', handle: PUBLIC_ROUTE, lazy: async () => ({ Component: (await import('./SignUpPage')).SignUpPage }) },
    { path: 'guest', handle: PUBLIC_ROUTE, lazy: async () => ({ Component: (await import('./GuestJoinPage')).GuestJoinPage }) },
    { path: 'reset', handle: PUBLIC_ROUTE, lazy: async () => ({ Component: (await import('./ResetPasswordPage')).ResetPasswordPage }) },
    { path: 'upgrade', lazy: async () => ({ Component: (await import('./GuestUpgradePage')).GuestUpgradePage }) },
    { path: 'profile', lazy: async () => ({ Component: (await import('./ProfilePage')).ProfilePage }) },
  ],
};
