import { deleteUser, signInAnonymously, signOut } from 'firebase/auth';
import { collection, doc, getDocs, query, serverTimestamp, setDoc, where, writeBatch } from 'firebase/firestore';
import { removeStored, writeStored } from '../lib/storage';
import { AppError, guarded, toAppError } from './errors';
import { firebase } from './firebase';
import { isValidAlias, normalizeAlias } from './guestModel';
import { currentSession } from './session';
import { duringVisitorJoin, visitorKey, watchVisitor, withoutSessionListeners } from './sessionFirebase';

// Visitors of public live sessions (docs/plan/39-public-live-sessions.md): anonymous users who
// joined one session from its link under an alias, without a batch. Their participant document
// and answers live in the session, which the host deletes with everything in it.

/** Signs in anonymously and joins the public session under the alias. */
export const joinAsVisitor = (sessionId: string, aliasInput: string) =>
  guarded(async () => {
    const alias = normalizeAlias(aliasInput);
    if (!isValidAlias(alias)) throw new AppError('invalidAlias');
    const { auth, db } = firebase();

    await duringVisitorJoin(async () => {
      let user;
      try {
        ({ user } = await signInAnonymously(auth));
      } catch (err) {
        // The Anonymous provider isn't enabled in the Firebase project.
        if ((err as { code?: string }).code === 'auth/operation-not-allowed' || (err as { code?: string }).code === 'auth/admin-restricted-operation') throw new AppError('guestsNotEnabled', err);
        throw err;
      }
      try {
        await setDoc(doc(db, 'liveSessions', sessionId, 'participants', user.uid), {
          uid: user.uid,
          displayName: alias,
          anonymous: false,
          batchId: null,
          joinedAt: serverTimestamp(),
          guest: true,
        }).catch((err: unknown) => {
          // Not public, ended, or the host removed this browser's earlier visitor.
          if ((err as { code?: string }).code === 'permission-denied') throw new AppError('notPublic', err);
          throw err;
        });
        writeStored(visitorKey(user.uid), { sessionId, alias });
        watchVisitor(user, { sessionId, alias });
      } catch (err) {
        // Nothing to keep: the anonymous user goes again.
        await deleteUser(user).catch(() => signOut(auth));
        throw toAppError(err);
      }
    });
  });

/** Leaving: deletes the visitor's participant document, answers and reaction, and the anonymous user. */
export const leaveAsVisitor = () =>
  guarded(async () => {
    const session = currentSession();
    if (session.status !== 'signedIn' || !session.visitor) throw new AppError('unknown');
    const { auth, db } = firebase();
    const { uid } = session.user;
    const { sessionId } = session.visitor;
    await withoutSessionListeners(async () => {
      const live = (name: string) => collection(db, 'liveSessions', sessionId, name);
      const responses = await getDocs(query(live('responses'), where('uid', '==', uid))).catch(() => undefined);
      const batch = writeBatch(db);
      responses?.docs.forEach((d) => batch.delete(d.ref));
      for (const name of ['reactions', 'scores', 'participants']) batch.delete(doc(live(name), uid));
      // Removed by the host, or the session deleted already: nothing of it is left to delete.
      await batch.commit().catch(() => undefined);
      removeStored((key) => key.includes(uid));
      await deleteUser(auth.currentUser!).catch(() => signOut(auth));
    });
  });
