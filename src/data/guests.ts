import { deleteUser, signInAnonymously, signOut } from 'firebase/auth';
import { collection, collectionGroup, doc, getDoc, getDocs, query, serverTimestamp, where, writeBatch, type DocumentReference } from 'firebase/firestore';
import { removeStored, writeStored } from '../lib/storage';
import { AppError, guarded, toAppError } from './errors';
import { firebase } from './firebase';
import { aliasKey, isValidAlias, normalizeAlias } from './guestModel';
import { isValidCode, normalizeCode } from './joinCodes';
import { stopProgressFor } from './progress';
import { joinCodeSchema, type Guest } from './schemas';
import { currentSession } from './session';
import { duringGuestJoin, guestKey, watchGuest, withoutSessionListeners } from './sessionFirebase';

// Guests (docs/plan/17-guest-mode.md): anonymous users in one batch under an alias. Firebase
// keeps their guest document, alias, live answers and timed attempts; everything else they do
// stays in the browser (guestProgress.ts).

/** Signs in anonymously and joins the batch the password belongs to as a guest. */
export const joinAsGuest = (codeInput: string, aliasInput: string) =>
  guarded(async () => {
    const code = normalizeCode(codeInput);
    if (!isValidCode(code)) throw new AppError('invalidCode');
    const alias = normalizeAlias(aliasInput);
    if (!isValidAlias(alias)) throw new AppError('invalidAlias');
    const { auth, db } = firebase();

    await duringGuestJoin(async () => {
      let user;
      try {
        ({ user } = await signInAnonymously(auth));
      } catch (err) {
        // The Anonymous provider isn't enabled in the Firebase project.
        if ((err as { code?: string }).code === 'auth/operation-not-allowed' || (err as { code?: string }).code === 'auth/admin-restricted-operation') throw new AppError('guestsNotEnabled', err);
        throw err;
      }
      try {
        const parsed = joinCodeSchema.safeParse((await getDoc(doc(db, 'joinCodes', code))).data());
        if (!parsed.success) throw new AppError('invalidCode');
        if (parsed.data.expiresAt.toMillis() < Date.now()) throw new AppError('expiredCode');
        const { batchId } = parsed.data;
        if ((await getDoc(doc(db, 'batches', batchId, 'aliases', aliasKey(alias)))).exists()) throw new AppError('aliasTaken');

        const batch = writeBatch(db);
        batch.set(doc(db, 'batches', batchId, 'guests', user.uid), { alias, code, joinedAt: serverTimestamp() });
        batch.set(doc(db, 'batches', batchId, 'aliases', aliasKey(alias)), { uid: user.uid });
        try {
          await batch.commit();
        } catch (err) {
          // The rules refuse batches that don't take guests (or are archived).
          if ((err as { code?: string }).code === 'permission-denied') throw new AppError('guestsNotAllowed', err);
          throw err;
        }
        writeStored(guestKey(user.uid), { batchId, alias });
        watchGuest(user, { batchId, alias });
      } catch (err) {
        // Nothing to keep: the anonymous user goes again.
        await deleteUser(user).catch(() => signOut(auth));
        throw toAppError(err);
      }
    });
  });

/**
 * Leaving: deletes the guest's documents (live answers, questions, game moves and cards, timed
 * attempts, guest document and alias), this browser's practice data and the anonymous user.
 */
export const leaveAsGuest = () =>
  guarded(async () => {
    const session = currentSession();
    if (session.status !== 'signedIn' || !session.guest) throw new AppError('unknown');
    const { auth, db } = firebase();
    const { uid } = session.user;
    const { batchId, alias } = session.guest;
    stopProgressFor(uid);
    await withoutSessionListeners(async () => {
      const refs: DocumentReference[] = [];
      const joined = await getDocs(query(collectionGroup(db, 'participants'), where('uid', '==', uid)));
      for (const p of joined.docs) {
        const sessionId = p.ref.parent.parent?.id;
        if (!sessionId) continue;
        refs.push(...(await liveDataOf(sessionId, uid)), p.ref);
      }
      // A batch write holds at most 500 operations: the live data first, in parts.
      const deleteAll = async (list: readonly DocumentReference[]) => {
        for (let i = 0; i < list.length; i += 450) {
          const batch = writeBatch(db);
          list.slice(i, i + 450).forEach((ref) => batch.delete(ref));
          await batch.commit();
        }
      };
      await deleteAll(refs);
      // Timed attempts may go only together with the guest document (same batch write).
      const attempts = await getDocs(query(collection(db, 'attempts'), where('uid', '==', uid)));
      const batch = writeBatch(db);
      attempts.docs.slice(0, 450).forEach((d) => batch.delete(d.ref));
      batch.delete(doc(db, 'batches', batchId, 'aliases', aliasKey(alias)));
      batch.delete(doc(db, 'batches', batchId, 'guests', uid));
      // Refused when the instructor removed the guest already (their attempts went with it).
      await batch.commit().catch((err: unknown) => {
        if ((err as { code?: string }).code !== 'permission-denied') throw err;
      });
      clearGuestData(uid);
      await deleteUser(auth.currentUser!).catch(() => signOut(auth));
    });
  });

/** A guest's or visitor's documents in a live session, except the participant document. */
export async function liveDataOf(sessionId: string, uid: string): Promise<DocumentReference[]> {
  const { db } = firebase();
  const live = (name: string) => collection(db, 'liveSessions', sessionId, name);
  const [responses, questions] = await Promise.all([
    getDocs(query(live('responses'), where('uid', '==', uid))),
    getDocs(query(live('qna'), where('authorUid', '==', uid))),
  ]);
  return [...responses.docs.map((d) => d.ref), ...questions.docs.map((d) => d.ref), ...['reactions', 'scores', 'moves', 'cards'].map((name) => doc(live(name), uid))];
}

/** This browser's data of a guest: which batch, practice progress and caches. */
export function clearGuestData(uid: string) {
  removeStored((key) => key.includes(uid));
}

// ---- Instructors ----

/** Removes guests from the batch with their timed attempts (their live answers stay in the session's history). */
export const removeGuests = (batchId: string, guests: readonly Guest[]) =>
  guarded(async () => {
    const { db } = firebase();
    for (const guest of guests) {
      const attempts = await getDocs(query(collection(db, 'attempts'), where('uid', '==', guest.uid), where('batchId', '==', batchId), where('mode', '==', 'timed')));
      const batch = writeBatch(db);
      attempts.docs.forEach((d) => batch.delete(d.ref));
      batch.delete(doc(db, 'batches', batchId, 'aliases', aliasKey(guest.alias)));
      batch.delete(doc(db, 'batches', batchId, 'guests', guest.uid));
      await batch.commit();
    }
  });
