// Whether and how Firebase is configured. Kept free of the Firebase SDK, so the app shell can
// check it without downloading Firebase (that happens lazily, see session.ts).

import { EMULATOR_PROJECT_ID } from './emulator';

const env = import.meta.env;
export const useEmulators = env.VITE_USE_EMULATORS === '1';

export const firebaseConfig = useEmulators
  ? { apiKey: 'demo-key', authDomain: `${EMULATOR_PROJECT_ID}.firebaseapp.com`, projectId: EMULATOR_PROJECT_ID }
  : env.VITE_FIREBASE_API_KEY && env.VITE_FIREBASE_PROJECT_ID
    ? { apiKey: env.VITE_FIREBASE_API_KEY, authDomain: env.VITE_FIREBASE_AUTH_DOMAIN, projectId: env.VITE_FIREBASE_PROJECT_ID, appId: env.VITE_FIREBASE_APP_ID }
    : undefined;

/** Without configuration the app runs in content-only mode: no accounts, everything open. */
export const firebaseEnabled = firebaseConfig !== undefined;
