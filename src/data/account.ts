import { deleteUser } from 'firebase/auth';
import { doc, getDoc, writeBatch } from 'firebase/firestore';
import { reauthenticate } from './auth';
import { guarded } from './errors';
import { firebase } from './firebase';
import { myBatchIds } from './batches';
import { withoutSessionListeners } from './sessionFirebase';

// Everything stored about a student. Later steps add their collections (progress, attempts, ...)
// to both functions, so export and deletion stay complete.

/** The student's data as JSON, for "Download my data". */
export const exportMyData = () =>
  guarded(async () => {
    const { auth, db } = firebase();
    const user = auth.currentUser;
    if (!user) return '{}';
    const profile = (await getDoc(doc(db, 'users', user.uid))).data();
    const batches = await Promise.all(
      (await myBatchIds(user.uid)).map(async (id) => {
        const member = (await getDoc(doc(db, 'batches', id, 'members', user.uid))).data();
        const batch = (await getDoc(doc(db, 'batches', id)).catch(() => undefined))?.data();
        return { batchId: id, name: batch?.name, joinedAt: member?.joinedAt?.toDate?.().toISOString() };
      }),
    );
    const data = {
      exportedAt: new Date().toISOString(),
      account: { uid: user.uid, email: user.email, emailVerified: user.emailVerified, createdAt: user.metadata.creationTime },
      profile: profile && { ...profile, createdAt: profile.createdAt?.toDate?.().toISOString() },
      batches,
    };
    return JSON.stringify(data, null, 2);
  });

/** Deletes all of the student's documents, then the account itself. Needs the password. */
export const deleteMyAccount = (password: string) =>
  guarded(async () => {
    const user = await reauthenticate(password);
    const { db } = firebase();
    await withoutSessionListeners(async () => {
      const batch = writeBatch(db);
      for (const id of await myBatchIds(user.uid)) {
        batch.delete(doc(db, 'batches', id, 'members', user.uid));
        batch.delete(doc(db, 'users', user.uid, 'batches', id));
      }
      batch.delete(doc(db, 'users', user.uid));
      await batch.commit();
      await deleteUser(user);
    });
  });
