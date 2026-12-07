import { onAuthStateChanged, type User } from 'firebase/auth';
import { collection, doc, getDoc, onSnapshot, serverTimestamp, setDoc, type Unsubscribe } from 'firebase/firestore';
import { z } from 'zod';
import { readStored, writeStored } from '../lib/storage';
import { firebase } from './firebase';
import type { Assignment } from './assignmentModel';
import type { LiveNotice } from './liveModel';
import { parseSummary } from './progressSchemas';
import { watchMyReports, watchOpenReports } from './reports';
import { batchSchema, liveNoticeSchema, parseAssignment, profileSchema, type Batch } from './schemas';
import type { Task } from './taskModel';
import { registerInstructor, watchBatchTasks, watchMyPeerAssignments, watchMyPeerWritten, watchMySubmissions, watchToReview } from './tasks';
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
    hasPassword: user.providerData.some((p) => p.providerId === 'password'),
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

/**
 * Keeps summaries/{uid}.batches and .name in step with the confirmed memberships and the
 * profile: instructors' overviews find a batch's students by querying summaries. Reads the
 * summary once per sign-in and writes only when something differs (joining, leaving, being
 * removed, renaming).
 */
function rosterSync(uid: string) {
  const ref = doc(firebase().db, 'summaries', uid);
  let ids: string[] | undefined;
  let name: string | undefined;
  let stored: { batches: string[]; name?: string } | null | undefined;
  let running = false;
  let again = false;
  const sync = async () => {
    if (ids === undefined || name === undefined) return;
    if (running) {
      again = true;
      return;
    }
    running = true;
    try {
      stored ??= await getDoc(ref).then((snap) => (snap.exists() ? parseSummary(snap.data()) : null));
      const batches = [...ids].sort();
      const same = stored && [...stored.batches].sort().join() === batches.join() && stored.name === name;
      // Nothing to say about students in no batch who never practised.
      if (!same && (stored || batches.length)) {
        await setDoc(ref, { batches, name, lastActiveAt: serverTimestamp(), ...(stored ? {} : { items: {}, totalTimeSec: 0 }) }, { merge: true });
        stored = { batches, name };
      }
    } catch {
      // Offline or signed out meanwhile: the next session tries again.
    } finally {
      running = false;
      if (again) {
        again = false;
        void sync();
      }
    }
  };
  return {
    batches(next: string[]) {
      ids = next;
      void sync();
    },
    name(next: string) {
      name = next.slice(0, 60) || 'Student';
      void sync();
    },
  };
}

/**
 * Instructors follow the number of open reports (the badge on "Reports") and of submissions
 * waiting for their review (the badge on "Assignments").
 */
let stopInstructorListeners: Unsubscribe[] | undefined;

function setRole(role: Role) {
  patchSession({ role });
  const user = firebase().auth.currentUser;
  if (role === 'instructor' && !stopInstructorListeners && user) {
    stopInstructorListeners = [watchOpenReports((openReports) => patchSession({ openReports })), watchToReview(user.uid, (toReview) => patchSession({ toReview }))];
    // Listed by name, so other instructors can add them to an assignment.
    void registerInstructor(user.uid, user.displayName || user.email?.split('@')[0] || '').catch(() => undefined);
  }
  if (role !== 'instructor' && stopInstructorListeners) {
    stopInstructorListeners.forEach((u) => u());
    stopInstructorListeners = undefined;
    patchSession({ openReports: undefined, toReview: undefined });
  }
}

function watchUser(user: User) {
  const { db } = firebase();
  const roster = rosterSync(user.uid);
  const role = readStored(roleKey(user.uid), roleSchema) ?? 'student';
  setSession({ status: 'signedIn', user: toSessionUser(user), role, batches: [] });
  // The cached role starts the instructor's listeners at once; the probe confirms it.
  setRole(role);
  void fetchRole(user.uid).then(setRole);
  stopUserListeners.push(watchMyReports(user.uid, (reports) => patchSession({ reports })));
  stopUserListeners.push(watchMySubmissions(user.uid, (submissions) => patchSession({ submissions })));
  stopUserListeners.push(watchMyPeerAssignments(user.uid, (peerReviews) => patchSession({ peerReviews })));
  stopUserListeners.push(watchMyPeerWritten(user.uid, (peerWritten) => patchSession({ peerWritten })));

  stopUserListeners.push(
    onSnapshot(doc(db, 'users', user.uid), (snap) => {
      const parsed = profileSchema.safeParse(snap.data());
      if (parsed.success) {
        patchSession({ profile: parsed.data });
        roster.name(parsed.data.displayName);
      }
      else if (!snap.exists() && !snap.metadata.fromCache && !signUpInProgress) void createMissingProfile(user);
    }),
  );

  // My batches: the membership mirror lists ids. Only memberships the server has confirmed
  // count: while joining, the mirror shows up locally before the rules let me read the batch,
  // and a listener started then is refused.
  let batchListeners: Unsubscribe[] = [];
  let listening: string | undefined;
  stopUserListeners.push(() => batchListeners.forEach((u) => u()));
  stopUserListeners.push(
    onSnapshot(collection(db, 'users', user.uid, 'batches'), { includeMetadataChanges: true }, (snap) => {
      const ids = snap.docs.filter((d) => !d.metadata.hasPendingWrites).map((d) => d.id);
      // Only once the server has answered: a cached list may be out of date.
      if (!snap.metadata.fromCache) roster.batches(ids);
      // Metadata-only changes (a write confirmed) keep the same batches: nothing to redo.
      if (ids.join() === listening) return;
      listening = ids.join();
      batchListeners.forEach((u) => u());
      batchListeners = listenToBatches(ids);
    }),
  );
}

/**
 * Keeps the session's batches, assignments and live invitations in step: the batch documents
 * hold names and dates, each batch's assignments say what is shared with me, and its live
 * pointer which live session it is invited to.
 */
function listenToBatches(ids: string[]): Unsubscribe[] {
  const { db } = firebase();
  const loaded = new Map<string, Batch>();
  const assignments = new Map<string, Assignment[]>();
  const live = new Map<string, LiveNotice>();
  const tasks = new Map<string, Task[]>();
  if (!ids.length) patchSession({ batches: [], assignments: [], live: [], tasks: [] });
  const publishAssignments = () => {
    if (ids.every((i) => assignments.has(i))) patchSession({ assignments: ids.flatMap((i) => assignments.get(i)!) });
  };
  const publishTasks = () => {
    if (ids.every((i) => tasks.has(i))) patchSession({ tasks: ids.flatMap((i) => tasks.get(i)!) });
  };
  return ids.flatMap((id) => [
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
        onSnapshot(
          collection(db, 'batches', id, 'assignments'),
          (assignmentSnap) => {
            assignments.set(id, assignmentSnap.docs.flatMap((d) => parseAssignment(d.id, id, d.data()) ?? []));
            publishAssignments();
          },
          () => {
            assignments.set(id, []);
            publishAssignments();
          },
        ),
        onSnapshot(
          doc(db, 'batches', id, 'live', 'current'),
          (liveSnap) => {
            const parsed = liveNoticeSchema.safeParse(liveSnap.data());
            if (parsed.success) live.set(id, { ...parsed.data, batchId: id });
            else live.delete(id);
            patchSession({ live: [...live.values()] });
          },
          () => undefined,
        ),
        watchBatchTasks(id, (batchTasks) => {
          tasks.set(id, batchTasks);
          publishTasks();
        }),
      ]);
}

// ---- Guests (step 17) ----

export const storedGuestSchema = z.object({ batchId: z.string(), alias: z.string() });
export type StoredGuest = z.infer<typeof storedGuestSchema>;
/** Which batch an anonymous user is a guest of, and their alias; kept in the browser like the sign-in. */
export const guestKey = (uid: string) => `guest.${uid}`;

/** While joining as a guest, the new anonymous user has no guest document yet: joinAsGuest starts the session itself. */
let guestJoinInProgress = false;

export async function duringGuestJoin<T>(fn: () => Promise<T>): Promise<T> {
  guestJoinInProgress = true;
  try {
    return await fn();
  } finally {
    guestJoinInProgress = false;
  }
}

export const storedVisitorSchema = z.object({ sessionId: z.string(), alias: z.string() });
export type StoredVisitor = z.infer<typeof storedVisitorSchema>;
/** Which public live session an anonymous user joined from its link (step 39), and their alias. */
export const visitorKey = (uid: string) => `visitor.${uid}`;

/** While joining a public session, the new anonymous user isn't stored yet: joinAsVisitor starts the session itself. */
let visitorJoinInProgress = false;

export async function duringVisitorJoin<T>(fn: () => Promise<T>): Promise<T> {
  visitorJoinInProgress = true;
  try {
    return await fn();
  } finally {
    visitorJoinInProgress = false;
  }
}

/** A visitor's session: one public live session and nothing else (no batches, progress or profile). */
export function watchVisitor(user: User, visitor: StoredVisitor) {
  stopWatching();
  setSession({ status: 'signedIn', user: { ...toSessionUser(user), displayName: visitor.alias }, visitor, role: 'student', batches: [], assignments: [], live: [], tasks: [], reports: [], submissions: [], peerReviews: [] });
}

/** A guest's session: their one batch, through the guest document (no profile, reports or roster). */
export function watchGuest(user: User, guest: StoredGuest) {
  stopWatching();
  const { db } = firebase();
  setSession({ status: 'signedIn', user: { ...toSessionUser(user), displayName: guest.alias }, guest, role: 'student', batches: [], reports: [], submissions: [], peerReviews: [] });
  let batchListeners: Unsubscribe[] = [];
  const stopBatch = () => {
    batchListeners.forEach((u) => u());
    batchListeners = [];
  };
  const end = () => {
    stopBatch();
    patchSession({ guest: { ...guest, ended: true }, batches: [], assignments: [], live: [], tasks: [] });
  };
  stopUserListeners.push(stopBatch);
  stopUserListeners.push(
    onSnapshot(
      doc(db, 'batches', guest.batchId, 'guests', user.uid),
      (snap) => {
        if (snap.exists() && !batchListeners.length) {
          patchSession({ guest });
          batchListeners = listenToBatches([guest.batchId]);
        } else if (!snap.exists() && !snap.metadata.fromCache) end();
      },
      end,
    ),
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
  stopInstructorListeners?.forEach((u) => u());
  stopInstructorListeners = undefined;
}

export function startSession() {
  onAuthStateChanged(firebase().auth, (user) => {
    if (user?.isAnonymous) {
      if (guestJoinInProgress || visitorJoinInProgress) return;
      const guest = readStored(guestKey(user.uid), storedGuestSchema);
      const visitor = readStored(visitorKey(user.uid), storedVisitorSchema);
      if (guest) watchGuest(user, guest);
      else if (visitor) watchVisitor(user, visitor);
      else {
        // A guest whose browser lost what it knew: nothing to show, so back to the sign-in page.
        stopWatching();
        setSession({ status: 'signedOut' });
        void firebase().auth.signOut();
      }
      return;
    }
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
    const guest = user?.isAnonymous ? readStored(guestKey(user.uid), storedGuestSchema) : undefined;
    const visitor = user?.isAnonymous ? readStored(visitorKey(user.uid), storedVisitorSchema) : undefined;
    if (user && guest) watchGuest(user, guest);
    else if (user && visitor) watchVisitor(user, visitor);
    else if (user) watchUser(user);
    throw err;
  }
}

/** A guest's anonymous user now has an account (step 18): the session becomes an ordinary one. */
export function restartSession() {
  const user = firebase().auth.currentUser;
  stopWatching();
  if (user) watchUser(user);
}

/** After verifying the email or editing the profile, refresh what the session knows. */
export async function refreshSessionUser(): Promise<void> {
  const user = firebase().auth.currentUser;
  if (!user) return;
  await user.reload();
  // A new token carries the email_verified claim the rules check.
  await user.getIdToken(true);
  patchSession({ user: toSessionUser(user) });
  setRole(await fetchRole(user.uid));
}
