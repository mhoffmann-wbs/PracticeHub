import { collection, collectionGroup, deleteDoc, doc, getDocs, query, where, writeBatch } from 'firebase/firestore';
import { forgetMyAttempts } from './attempts';
import { chunks, forgetItemsInBrowser, markCleanedUp, pendingCleanup } from './contentCleanupModel';
import { firebase } from './firebase';
import { deleteLiveSession } from './liveSessions';
import { forgetProgress } from './progress';
import { parseLiveSession } from './schemas';

// Cleans up after items deleted from the library (docs/plan/41-deleting-content.md), once per
// browser and deleted item; loaded on demand by the shell (src/app/useContentCleanup.ts) when the
// catalog lists deleted items this browser hasn't cleaned up yet. A part that fails is tried again
// on the next start.

/** What the user keeps about the items: progress, summary lines, attempts and browser copies. */
async function cleanUpOwn(uid: string, keys: readonly string[]): Promise<boolean> {
  forgetItemsInBrowser(keys);
  await forgetProgress(uid, keys);
  return forgetMyAttempts(uid, keys);
}

/**
 * Instructors: what the class has about the items. Every batch's assignments with their published
 * results, the reports, the instructor's own live sessions (each host deletes theirs), and then
 * the timed and live attempts the rules let instructors delete (those whose assignment or session
 * is gone; students delete the rest themselves).
 */
async function cleanUpClass(uid: string, keys: readonly string[]): Promise<boolean> {
  const { db } = firebase();
  const wanted = new Set(keys);
  // All assignments at once: a filter on contentKey across batches would need its own index.
  const assignments = (await getDocs(collectionGroup(db, 'assignments'))).docs.filter((d) => wanted.has(String(d.get('contentKey'))));
  for (const group of chunks(assignments, 200)) {
    const batch = writeBatch(db);
    for (const a of group) {
      batch.delete(doc(a.ref, 'results', 'summary'));
      batch.delete(a.ref);
    }
    await batch.commit();
  }
  for (const group of chunks(keys)) {
    const reports = await getDocs(query(collection(db, 'reports'), where('contentKey', 'in', group)));
    for (const part of chunks(reports.docs, 450)) {
      const batch = writeBatch(db);
      part.forEach((r) => batch.delete(r.ref));
      await batch.commit();
    }
    const sessions = await getDocs(query(collection(db, 'liveSessions'), where('contentKey', 'in', group)));
    for (const s of sessions.docs) {
      const session = s.get('hostUid') === uid ? parseLiveSession(s.id, s.data()) : undefined;
      if (session) await deleteLiveSession(session);
    }
  }
  let complete = true;
  for (const group of chunks(keys)) {
    const attempts = (await getDocs(query(collection(db, 'attempts'), where('contentKey', 'in', group)))).docs.filter((a) => a.get('mode') !== 'self');
    const results = await Promise.allSettled(attempts.map((a) => deleteDoc(a.ref)));
    // Live attempts of another host's session wait for that host; the students' own cleanup takes them too.
    if (results.some((r, i) => r.status === 'rejected' && attempts[i]!.get('mode') === 'timed')) complete = false;
  }
  return complete;
}

export async function cleanUpDeletedContent(uid: string, deleted: readonly string[], instructor: boolean) {
  const pending = pendingCleanup(uid, deleted, instructor);
  const run = (part: () => Promise<boolean>) => part().catch(() => false);
  // The class part first: students' timed attempts can go once their assignment is gone.
  if (pending.class.length && (await run(() => cleanUpClass(uid, pending.class)))) markCleanedUp(uid, 'class', pending.class);
  if (pending.own.length && (await run(() => cleanUpOwn(uid, pending.own)))) markCleanedUp(uid, 'own', pending.own);
}
