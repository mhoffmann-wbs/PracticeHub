import { deleteUser } from 'firebase/auth';
import { collection, doc, getDoc, getDocs, query, Timestamp, where, writeBatch, type DocumentReference } from 'firebase/firestore';
import { reauthenticate } from './auth';
import { myBatchIds } from './batches';
import { guarded } from './errors';
import { firebase } from './firebase';
import { stopProgressFor } from './progress';
import { withoutSessionListeners } from './sessionFirebase';

// Everything stored about a student. Every collection that holds student data must appear in
// both functions, so export and deletion stay complete.

/** Firestore values to JSON: timestamps become ISO strings. */
function plain(value: unknown): unknown {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (Array.isArray(value)) return value.map(plain);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, plain(v)]));
  return value;
}

/** The student's data as JSON, for "Download my data". */
export const exportMyData = () =>
  guarded(async () => {
    const { auth, db } = firebase();
    const user = auth.currentUser;
    if (!user) return '{}';
    const batches = await Promise.all(
      (await myBatchIds(user.uid)).map(async (id) => {
        const member = (await getDoc(doc(db, 'batches', id, 'members', user.uid))).data();
        const batch = (await getDoc(doc(db, 'batches', id)).catch(() => undefined))?.data();
        return { batchId: id, name: batch?.name, joinedAt: member?.joinedAt };
      }),
    );
    const progress = (await getDocs(collection(db, 'progress', user.uid, 'items'))).docs.map((d) => d.data());
    const attempts = (await getDocs(query(collection(db, 'attempts'), where('uid', '==', user.uid)))).docs.map((d) => ({ id: d.id, ...d.data() }));
    const data = {
      exportedAt: new Date().toISOString(),
      account: { uid: user.uid, email: user.email, emailVerified: user.emailVerified, createdAt: user.metadata.creationTime },
      profile: (await getDoc(doc(db, 'users', user.uid))).data(),
      batches,
      progress,
      progressSummary: (await getDoc(doc(db, 'summaries', user.uid))).data(),
      quizAttempts: attempts,
    };
    return JSON.stringify(plain(data), null, 2);
  });

/** Deletes all of the student's documents, then the account itself. Needs the password. */
export const deleteMyAccount = (password: string) =>
  guarded(async () => {
    const user = await reauthenticate(password);
    const { db } = firebase();
    stopProgressFor(user.uid);
    await withoutSessionListeners(async () => {
      const refs: DocumentReference[] = [];
      for (const id of await myBatchIds(user.uid)) {
        refs.push(doc(db, 'batches', id, 'members', user.uid), doc(db, 'users', user.uid, 'batches', id));
      }
      refs.push(...(await getDocs(collection(db, 'progress', user.uid, 'items'))).docs.map((d) => d.ref));
      refs.push(...(await getDocs(query(collection(db, 'attempts'), where('uid', '==', user.uid)))).docs.map((d) => d.ref));
      refs.push(doc(db, 'summaries', user.uid), doc(db, 'users', user.uid));
      // A batch write holds at most 500 operations.
      for (let i = 0; i < refs.length; i += 450) {
        const batch = writeBatch(db);
        refs.slice(i, i + 450).forEach((ref) => batch.delete(ref));
        await batch.commit();
      }
      await deleteUser(user);
    });
  });
