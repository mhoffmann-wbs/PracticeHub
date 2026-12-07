import { EmailAuthProvider, linkWithCredential, sendEmailVerification, signInWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { addDoc, collection, doc, getDoc, increment, serverTimestamp, setDoc, Timestamp, writeBatch } from 'firebase/firestore';
import { z } from 'zod';
import { readStored, removeStored, writeStored } from '../lib/storage';
import { readStoredGuestAttempts } from './attempts';
import { MIN_PASSWORD_LENGTH } from './auth';
import { AppError, guarded } from './errors';
import { checkCredentials, firebase } from './firebase';
import { aliasKey } from './guestModel';
import { mergeGame, mergeItem, readLocalDetails, readLocalSummary, type LocalSummary } from './guestProgress';
import { flushProgress, stopProgressFor } from './progress';
import { parseSummary } from './progressSchemas';
import { guestSchema, profileSchema } from './schemas';
import { currentSession, type GuestInfo } from './session';
import { duringSignUp, restartSession } from './sessionFirebase';

// A guest turns into an account (docs/plan/18-guest-upgrade.md). Either the anonymous user is
// linked to a new email account (same uid: live answers and timed attempts stay theirs), or the
// guest signs in to an account they already have. Both upload what the browser kept through
// ordinary progress writes, then forget it.

const appUrl = () => `${location.origin}${location.pathname}`;

interface GuestData {
  uid: string;
  guest: GuestInfo;
  summary: LocalSummary;
  details: Record<string, Record<string, unknown>>;
  attempts: ReturnType<typeof readStoredGuestAttempts>;
}

const rawDetails = z.record(z.string(), z.unknown());
const stamp = (v: unknown) => (v && typeof v === 'object' && typeof (v as { u?: unknown }).u === 'number' ? (v as { u: number }).u : 0);

/** What this browser kept for the guest: summary, details (with the newer per-entry caches) and self-paced attempts. */
async function readGuestData(): Promise<GuestData> {
  const session = currentSession();
  if (session.status !== 'signedIn' || !session.guest) throw new AppError('unknown');
  await flushProgress();
  const { uid } = session.user;
  const summary = readLocalSummary(uid);
  const details = Object.fromEntries(
    Object.keys(summary.items).map((key) => {
      const merged = { ...readLocalDetails(uid, key) };
      for (const [id, value] of Object.entries(readStored(`progressCache.${uid}.${key}`, rawDetails) ?? {})) if (stamp(value) >= stamp(merged[id])) merged[id] = value;
      return [key, merged];
    }),
  );
  return { uid, guest: session.guest, summary, details, attempts: readStoredGuestAttempts(uid) };
}

// The parts an interrupted upload already wrote ("item:<key>", "game", "attempt:<id>"), so that
// trying again doesn't count them twice.
const uploadedKey = (guestUid: string) => `guestUploaded.${guestUid}`;
const uploadedSchema = z.array(z.string());

function forgetGuest(uid: string, caches: boolean) {
  removeStored(
    (key) =>
      key === `guest.${uid}` ||
      key === `guestSummary.${uid}` ||
      key === `guestAttempts.${uid}` ||
      key === uploadedKey(uid) ||
      key.startsWith(`guestItem.${uid}.`) ||
      (caches && key.startsWith(`progressCache.${uid}.`)),
  );
  stopProgressFor(uid);
}

const progressSchema = z.object({ percent: z.number(), completedAt: z.unknown(), score: z.number().optional(), maxScore: z.number().optional(), lastActiveAt: z.instanceof(Timestamp).nullable(), details: rawDetails });

/**
 * Writes the guest's progress into account `uid`, merged with what it has (guestProgress.ts).
 * The rules allow at most an hour of time per write, so long times go in several writes.
 */
async function uploadProgress(uid: string, data: GuestData) {
  const { db } = firebase();
  const summaryRef = doc(db, 'summaries', uid);
  const account = parseSummary((await getDoc(summaryRef)).data());
  const done = new Set(readStored(uploadedKey(data.uid), uploadedSchema) ?? []);
  const mark = (part: string) => {
    done.add(part);
    writeStored(uploadedKey(data.uid), [...done]);
  };
  for (const [key, entry] of Object.entries(data.summary.items)) {
    if (done.has(`item:${key}`)) continue;
    const itemRef = doc(db, 'progress', uid, 'items', key);
    const snap = await getDoc(itemRef);
    const existing = progressSchema.safeParse(snap.data());
    const had = existing.success ? existing.data : undefined;
    const merged = mergeItem(
      had && { percent: had.percent, completed: had.completedAt != null, score: had.score, maxScore: had.maxScore, lastActiveAt: had.lastActiveAt?.toMillis(), details: had.details },
      entry,
      data.details[key] ?? {},
    );
    const scoreFields = merged.score ? { score: merged.score.score, ...(merged.score.maxScore !== undefined ? { maxScore: merged.score.maxScore } : {}) } : {};
    let time = Math.round(merged.addTimeSec);
    let first = true;
    do {
      const chunk = Math.min(time, 3600);
      time -= chunk;
      const batch = writeBatch(db);
      if (!had && first) {
        batch.set(itemRef, {
          contentKey: key,
          type: entry.type,
          openedAt: serverTimestamp(),
          lastActiveAt: serverTimestamp(),
          completedAt: merged.completed ? serverTimestamp() : null,
          percent: merged.percent,
          timeSpentSec: chunk,
          details: merged.details,
          ...scoreFields,
        });
      } else {
        batch.set(
          itemRef,
          {
            percent: merged.percent,
            lastActiveAt: serverTimestamp(),
            timeSpentSec: increment(chunk),
            ...(first && merged.completed && !had?.completedAt ? { completedAt: serverTimestamp() } : {}),
            ...(first ? { details: merged.details, ...scoreFields } : {}),
          },
          { merge: true },
        );
      }
      batch.set(
        summaryRef,
        {
          items: {
            [key]: {
              type: entry.type,
              percent: merged.percent,
              completed: merged.completed,
              ...scoreFields,
              ...(merged.nextDueAt !== undefined ? { nextDueAt: merged.nextDueAt } : {}),
              timeSpentSec: increment(chunk),
              lastActiveAt: serverTimestamp(),
            },
          },
          lastActiveAt: serverTimestamp(),
          totalTimeSec: increment(chunk),
        },
        { merge: true },
      );
      await batch.commit();
      first = false;
    } while (time > 0);
    mark(`item:${key}`);
  }
  if (!done.has('game')) {
    await setDoc(summaryRef, { game: mergeGame(account.game, data.summary.game) }, { merge: true });
    mark('game');
  }
  for (const { id, startedAt, submittedAt: _at, ...attempt } of data.attempts) {
    if (done.has(`attempt:${id}`)) continue;
    await addDoc(collection(db, 'attempts'), { ...attempt, uid, mode: 'self', startedAt: Timestamp.fromMillis(Math.min(startedAt, Date.now())), submittedAt: serverTimestamp() });
    mark(`attempt:${id}`);
  }
}

export interface UpgradeInput {
  displayName: string;
  email: string;
  password: string;
  locale: 'en' | 'de';
}

/**
 * Links the guest's anonymous user to a new email account: the guest becomes a member of their
 * batch (guest document and alias go), and their progress moves to the account.
 * Throws AppError 'emailInUse' when the email has an account already (see moveToAccount).
 */
export const createAccountFromGuest = ({ displayName, email, password, locale }: UpgradeInput) =>
  guarded(async () => {
    if (password.length < MIN_PASSWORD_LENGTH) throw new AppError('weakPassword');
    const data = await readGuestData();
    const { auth, db } = firebase();
    const user = auth.currentUser;
    if (!user || user.uid !== data.uid) throw new AppError('unknown');
    const name = displayName.trim().slice(0, 60) || data.guest.alias;
    const profileRef = doc(db, 'users', user.uid);
    const writeProfile = () => setDoc(profileRef, { displayName: name, email: user.email, locale, hideFromLeaderboards: false, createdAt: serverTimestamp() });

    if (user.isAnonymous) {
      await duringSignUp(async () => {
        await linkWithCredential(user, EmailAuthProvider.credential(email.trim(), password));
        await updateProfile(user, { displayName: name });
        // The rules see the account (no longer anonymous) only with a fresh token.
        await user.getIdToken(true);
        await writeProfile();
      });
    } else {
      // An earlier try linked the account and failed afterwards (offline, say): carry on from there.
      await user.getIdToken(true);
      if (!(await getDoc(profileRef)).exists()) await writeProfile();
    }

    // Guest → member in one write; the guest document's code lets them in even if it has expired.
    const guestRef = doc(db, 'batches', data.guest.batchId, 'guests', user.uid);
    const guestDoc = guestSchema.safeParse((await getDoc(guestRef).catch(() => undefined))?.data());
    if (guestDoc.success) {
      const batch = writeBatch(db);
      batch.set(doc(db, 'batches', data.guest.batchId, 'members', user.uid), { uid: user.uid, displayName: name, code: guestDoc.data.code, joinedAt: serverTimestamp() });
      batch.set(doc(db, 'users', user.uid, 'batches', data.guest.batchId), { joinedAt: serverTimestamp() });
      batch.delete(guestRef);
      batch.delete(doc(db, 'batches', data.guest.batchId, 'aliases', aliasKey(guestDoc.data.alias)));
      await batch.commit();
    }

    await uploadProgress(user.uid, data);
    forgetGuest(user.uid, false);
    restartSession();
    await sendEmailVerification(user, { url: appUrl() }).catch(() => undefined);
  });

/**
 * For a guest whose email has an account already: signs in to it and moves the guest's progress
 * there (merged), then joins the guest's batch with its password. The guest's live answers and
 * timed attempts stay with the guest (shown as a former member); its guest document goes.
 * Returns whether joining the batch worked (the password may have expired).
 */
export const moveToAccount = (email: string, password: string) =>
  guarded(async () => {
    const data = await readGuestData();
    const { auth, db } = firebase();
    // A wrong password must not end the guest access.
    await checkCredentials(email.trim(), password);

    const guestRef = doc(db, 'batches', data.guest.batchId, 'guests', data.uid);
    const guestDoc = guestSchema.safeParse((await getDoc(guestRef).catch(() => undefined))?.data());
    if (guestDoc.success) {
      const batch = writeBatch(db);
      batch.delete(guestRef);
      batch.delete(doc(db, 'batches', data.guest.batchId, 'aliases', aliasKey(guestDoc.data.alias)));
      await batch.commit().catch(() => undefined);
    }

    const { user } = await signInWithEmailAndPassword(auth, email.trim(), password);
    await uploadProgress(user.uid, data);
    forgetGuest(data.uid, true);

    if (!guestDoc.success) return true;
    // The new session may not have loaded its batches yet, so ask the mirror directly.
    if ((await getDoc(doc(db, 'users', user.uid, 'batches', data.guest.batchId)).catch(() => undefined))?.exists()) return true;
    // Written here rather than with joinBatch, which goes by the session (still switching over).
    const profile = profileSchema.safeParse((await getDoc(doc(db, 'users', user.uid)).catch(() => undefined))?.data());
    const batch = writeBatch(db);
    batch.set(doc(db, 'batches', data.guest.batchId, 'members', user.uid), {
      uid: user.uid,
      displayName: (profile.success ? profile.data.displayName : user.displayName || data.guest.alias).slice(0, 60),
      code: guestDoc.data.code,
      joinedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', user.uid, 'batches', data.guest.batchId), { joinedAt: serverTimestamp() });
    // Refused when the batch password has expired or the batch was archived meanwhile.
    return batch.commit().then(
      () => true,
      () => false,
    );
  });
