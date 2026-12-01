/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Firebase web app config (public by design; security comes from the Firestore rules). */
  readonly VITE_FIREBASE_API_KEY?: string;
  readonly VITE_FIREBASE_AUTH_DOMAIN?: string;
  readonly VITE_FIREBASE_PROJECT_ID?: string;
  readonly VITE_FIREBASE_APP_ID?: string;
  /** "1": use the local Auth and Firestore emulators (demo project, no real Firebase needed). */
  readonly VITE_USE_EMULATORS?: string;
}
