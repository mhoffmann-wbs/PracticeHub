import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, inMemoryPersistence, initializeAuth, signInWithEmailAndPassword, signOut, type Auth } from 'firebase/auth';
import { connectFirestoreEmulator, initializeFirestore, persistentLocalCache, persistentMultipleTabManager, type Firestore } from 'firebase/firestore';
import { firebaseConfig, useEmulators } from './config';

// The only place that sets up the Firebase SDK. Import it only from modules that are loaded
// lazily (pages, sessionFirebase.ts), so Firebase stays out of the initial download.

let services: { app: FirebaseApp; auth: Auth; db: Firestore } | undefined;

/** Firebase services; only call when `firebaseEnabled`. */
export function firebase() {
  if (!firebaseConfig) throw new Error('Firebase is not configured');
  if (!services) {
    const app = initializeApp(firebaseConfig);
    const auth = getAuth(app);
    // Firestore keeps a local copy, so the app keeps working offline and syncs later.
    const db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
    if (useEmulators) {
      connectAuthEmulator(auth, 'http://localhost:9099', { disableWarnings: true });
      connectFirestoreEmulator(db, 'localhost', 8080);
    }
    services = { app, auth, db };
  }
  return services;
}

/**
 * Checks an email and password without touching the current sign-in (a guest moving to an
 * existing account, step 18): signs in on a second, short-lived app instance.
 */
export async function checkCredentials(email: string, password: string): Promise<void> {
  if (!firebaseConfig) throw new Error('Firebase is not configured');
  const app = initializeApp(firebaseConfig, `check-${Date.now()}`);
  try {
    const auth = initializeAuth(app, { persistence: inMemoryPersistence });
    if (useEmulators) connectAuthEmulator(auth, 'http://localhost:9099', { disableWarnings: true });
    await signInWithEmailAndPassword(auth, email, password);
    await signOut(auth);
  } finally {
    await deleteApp(app);
  }
}
