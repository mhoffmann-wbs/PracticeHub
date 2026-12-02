import { deleteUser, signInAnonymously, signOut } from 'firebase/auth';
import { collection, collectionGroup, doc, getDoc, getDocs, onSnapshot, query, serverTimestamp, where, writeBatch, type DocumentReference } from 'firebase/firestore';
import { removeStored, writeStored } from '../lib/storage';
import { AppError, guarded, toAppError } from './errors';
import { firebase } from './firebase';
import { aliasKey, isValidAlias, normalizeAlias } from './guestModel';
import { isValidCode, normalizeCode } from './joinCodes';
import { useLive, type Live } from './live';
import { stopProgressFor } from './progress';
import { guestSchema, joinCodeSchema, type Guest } from './schemas';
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
 * Leaving: deletes the guest's documents (live answers, timed attempts, guest document and
 * alias), this browser's practice data and the anonymous user.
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
        const responses = await getDocs(query(collection(db, 'liveSessions', sessionId, 'responses'), where('uid', '==', uid)));
        refs.push(...responses.docs.map((d) => d.ref), doc(db, 'liveSessions', sessionId, 'reactions', uid), doc(db, 'liveSessions', sessionId, 'scores', uid), p.ref);
      }
      const attempts = await getDocs(query(collection(db, 'attempts'), where('uid', '==', uid)));
      // Timed attempts may go only together with the guest document (same batch write).
      const batch = writeBatch(db);
      [...refs, ...attempts.docs.map((d) => d.ref)].slice(0, 450).forEach((ref) => batch.delete(ref));
      batch.delete(doc(db, 'batches', batchId, 'aliases', aliasKey(alias)));
      batch.delete(doc(db, 'batches', batchId, 'guests', uid));
      await batch.commit().catch(async (err: unknown) => {
        // Removed by the instructor already: the rest can still go.
        if ((err as { code?: string }).code !== 'permission-denied') throw err;
        const rest = writeBatch(db);
        refs.slice(0, 450).forEach((ref) => rest.delete(ref));
        await rest.commit().catch(() => undefined);
      });
      clearGuestData(uid);
      await deleteUser(auth.currentUser!).catch(() => signOut(auth));
    });
  });

/** This browser's data of a guest: which batch, practice progress and caches. */
export function clearGuestData(uid: string) {
  removeStored((key) => key.includes(uid));
}

// ---- Instructors ----

export function useGuests(batchId: string): Live<Guest[]> {
  return useLive<Guest[]>(
    (next, fail) =>
      onSnapshot(
        collection(firebase().db, 'batches', batchId, 'guests'),
        (snap) =>
          next(
            snap.docs
              .flatMap((d) => {
                const parsed = guestSchema.safeParse(d.data());
                return parsed.success ? [{ ...parsed.data, uid: d.id }] : [];
              })
              .sort((a, b) => a.alias.localeCompare(b.alias)),
          ),
        fail,
      ),
    [batchId],
  );
}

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
