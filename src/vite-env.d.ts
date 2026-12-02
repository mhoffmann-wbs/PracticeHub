/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Firebase web app config (public by design; security comes from the Firestore rules). */
  readonly VITE_FIREBASE_API_KEY?: string;
  readonly VITE_FIREBASE_AUTH_DOMAIN?: string;
  readonly VITE_FIREBASE_PROJECT_ID?: string;
  readonly VITE_FIREBASE_APP_ID?: string;
  /** "1": use the local Auth and Firestore emulators (demo project, no real Firebase needed). */
  readonly VITE_USE_EMULATORS?: string;
  /** Live voice, video and chat: comma-separated self-hosted signalling relays (ws:// or wss://); default: public Nostr relays. */
  readonly VITE_SIGNALING_URLS?: string;
  /** Optional TURN server for networks that block peer-to-peer connections (comma-separated URLs, user name, credential). */
  readonly VITE_TURN_URLS?: string;
  readonly VITE_TURN_USERNAME?: string;
  readonly VITE_TURN_CREDENTIAL?: string;
}
