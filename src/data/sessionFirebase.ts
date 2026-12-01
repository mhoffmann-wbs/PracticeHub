import { onAuthStateChanged, type User } from 'firebase/auth';
import { collection, doc, getDoc, onSnapshot, serverTimestamp, setDoc, type Unsubscribe } from 'firebase/firestore';
import { z } from 'zod';
import { readStored, writeStored } from '../lib/storage';
import { firebase } from './firebase';
import { batchSchema, profileSchema, type Batch } from './schemas';
import { patchSession, setSession, type Role, type SessionUser } from './session';

const roleSchema = z.enum(['student', 'instructor']);
const roleKey = (uid: string) => `role.${uid}`;

/**
 * Instructors are recognised by the Firestore rules (content/instructors.yml); the app asks by
 * reading a probe document only they may read. Offline, the last known role is used.
 */
async function fetchRole(uid: string): Promise<Role> {
  try {
    await getDoc(doc(firebase().db, 'meta', 'instructorProbe'));
    writeStored(roleKey(uid), 'instructor');
    return 'instructor';
  } catch (err) {
    if ((err as { code?: string }).code === 'permission-denied') {
      writeStored(roleKey(uid), 'student');
      return 'student';
    }
    return readStored(roleKey(uid), roleSchema) ?? 'student';
  }
}

function toSessionUser(user: User): SessionUser {
  const github = user.providerData.find((p) => p.providerId === 'github.com');
  return {
    uid: user.uid,
    email: user.email ?? '',
    emailVerified: user.emailVerified,
    displayName: user.displayName ?? '',
    github: github && { id: github.uid, name: github.displayName || github.email || github.uid },
  };
}

let stopUserListeners: Unsubscribe[] = [];

/**
 * While sign-up is writing the new profile, the profile listener must not "repair" the missing
 * profile: that write would race with sign-up's (and the rules reject the second one).
 */
let signUpInProgress = false;

export async function duringSignUp<T>(fn: () => Promise<T>): Promise<T> {
  signUpInProgress = true;
  try {
    return await fn();
  } finally {
    signUpInProgress = false;
  }
}

function watchUser(user: User) {
  const { db } = firebase();
  setSession({ status: 'signedIn', user: toSessionUser(user), role: readStored(roleKey(user.uid), roleSchema) ?? 'student', batches: [] });
  void fetchRole(user.uid).then((role) => patchSession({ role }));

  stopUserListeners.push(
    onSnapshot(doc(db, 'users', user.uid), (snap) => {
      const parsed = profileSchema.safeParse(snap.data());
      if (parsed.success) patchSession({ profile: parsed.data });
      else if (!snap.exists() && !snap.metadata.fromCache && !signUpInProgress) void createMissingProfile(user);
    }),
  );

  // My batches: the membership mirror lists ids; the batch documents hold names and dates.
  let batchListeners: Unsubscribe[] = [];
  stopUserListeners.push(() => batchListeners.forEach((u) => u()));
  stopUserListeners.push(
    onSnapshot(collection(db, 'users', user.uid, 'batches'), (snap) => {
      batchListeners.forEach((u) => u());
      const loaded = new Map<string, Batch>();
      const ids = snap.docs.map((d) => d.id);
      if (!ids.length) patchSession({ batches: [] });
      batchListeners = ids.map((id) =>
        onSnapshot(
          doc(db, 'batches', id),
          (batchSnap) => {
            const parsed = batchSchema.safeParse(batchSnap.data());
            if (parsed.success) loaded.set(id, { ...parsed.data, id });
            else loaded.delete(id);
            patchSession({ batches: ids.flatMap((i) => loaded.get(i) ?? []) });
          },
          // Removed from the batch meanwhile: the mirror update follows.
          () => undefined,
        ),
      );
    }),
  );
}

/** Sign-up writes the profile; this covers sign-ups interrupted before that. */
async function createMissingProfile(user: User) {
  await setDoc(doc(firebase().db, 'users', user.uid), {
    displayName: (user.displayName || user.email?.split('@')[0] || 'Student').slice(0, 60),
    email: user.email,
    locale: document.documentElement.lang === 'de' ? 'de' : 'en',
    hideFromLeaderboards: false,
    createdAt: serverTimestamp(),
  }).catch(() => undefined);
}

function stopWatching() {
  stopUserListeners.forEach((u) => u());
  stopUserListeners = [];
}

export function startSession() {
  onAuthStateChanged(firebase().auth, (user) => {
    stopWatching();
    if (user) watchUser(user);
    else setSession({ status: 'signedOut' });
  });
}

/**
 * Runs `fn` (account deletion) without the session's listeners: otherwise the profile listener
 * would see the profile vanish while the user is still signed in and recreate it. If `fn` fails,
 * the session resumes.
 */
export async function withoutSessionListeners<T>(fn: () => Promise<T>): Promise<T> {
  stopWatching();
  try {
    return await fn();
  } catch (err) {
    const user = firebase().auth.currentUser;
    if (user) watchUser(user);
    throw err;
  }
}

/** After verifying the email or editing the profile, refresh what the session knows. */
export async function refreshSessionUser(): Promise<void> {
  const user = firebase().auth.currentUser;
  if (!user) return;
  await user.reload();
  // A new token carries the email_verified claim the rules check.
  await user.getIdToken(true);
  patchSession({ user: toSessionUser(user), role: await fetchRole(user.uid) });
}
