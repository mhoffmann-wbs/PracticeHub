import { deleteUser } from 'firebase/auth';
import { collection, collectionGroup, doc, getDoc, getDocs, query, Timestamp, where, writeBatch, type DocumentReference, type Firestore, type WriteBatch } from 'firebase/firestore';
import { reauthenticate } from './auth';
import { myBatchIds } from './batches';
import { guarded } from './errors';
import { firebase } from './firebase';
import { mySubmissionData } from './tasks';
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

/** Live sessions the student joined, with their documents in each. */
async function myLiveData(db: Firestore, uid: string) {
  const joined = await getDocs(query(collectionGroup(db, 'participants'), where('uid', '==', uid)));
  return Promise.all(
    joined.docs.flatMap((p) => {
      const sessionId = p.ref.parent.parent?.id;
      if (!sessionId) return [];
      const inSession = (name: string) => collection(db, 'liveSessions', sessionId, name);
      return (async () => ({
        sessionId,
        participant: p,
        responses: (await getDocs(query(inSession('responses'), where('uid', '==', uid)))).docs,
        questions: (await getDocs(query(inSession('qna'), where('authorUid', '==', uid)))).docs,
        score: await getDoc(doc(inSession('scores'), uid)),
        // Team games: the student's team (the session document is the host's, so only exported).
        team: await getDoc(doc(db, 'liveSessions', sessionId)).then(
          (s) => (s.data()?.teamOf as Record<string, string> | undefined)?.[uid] ?? null,
          () => null,
        ),
        reaction: await getDoc(doc(inSession('reactions'), uid)),
        move: await getDoc(doc(inSession('moves'), uid)),
        card: await getDoc(doc(inSession('cards'), uid)),
      }))();
    }),
  );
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
    const reports = (await getDocs(query(collection(db, 'reports'), where('uid', '==', user.uid)))).docs.map((d) => ({ id: d.id, ...d.data() }));
    const live = (await myLiveData(db, user.uid)).map((l) => ({
      sessionId: l.sessionId,
      joined: l.participant.data(),
      answers: l.responses.map((d) => d.data()),
      questionsAsked: l.questions.map((d) => ({ text: d.data().text, createdAt: d.data().createdAt })),
      score: l.score.data(),
      lastReaction: l.reaction.data(),
      lastMove: l.move.data(),
      bingoCard: l.card.data(),
      team: l.team,
    }));
    const submissions = await mySubmissionData(user.uid);
    const data = {
      exportedAt: new Date().toISOString(),
      account: { uid: user.uid, email: user.email, emailVerified: user.emailVerified, createdAt: user.metadata.creationTime },
      profile: (await getDoc(doc(db, 'users', user.uid))).data(),
      instructorName: (await getDoc(doc(db, 'instructors', user.uid)).catch(() => undefined))?.data(),
      batches,
      progress,
      progressSummary: (await getDoc(doc(db, 'summaries', user.uid))).data(),
      quizAttempts: attempts,
      liveSessions: live,
      reports,
      assignments: await Promise.all(
        submissions.submissions.map(async (s) => ({
          path: s.doc.ref.path,
          submission: s.doc.data(),
          earlierRounds: s.rounds.map((d) => d.data()),
          peerReviewsReceived: s.peerReviews.map((d) => ({ comment: d.data().comment, updatedAt: d.data().updatedAt })),
          filesZipBase64: await s.zips(),
        })),
      ),
      peerReviewsWritten: submissions.written.map((d) => ({ path: d.ref.path, ...d.data() })),
    };
    return JSON.stringify(plain(data), null, 2);
  });

/** Deletes all of the student's documents, then the account itself. Needs the password (`null`: GitHub). */
export const deleteMyAccount = (password: string | null) =>
  guarded(async () => {
    const user = await reauthenticate(password);
    const { db } = firebase();
    stopProgressFor(user.uid);
    await withoutSessionListeners(async () => {
      const refs: DocumentReference[] = [];
      const chunks: WriteBatch[] = [];
      for (const id of await myBatchIds(user.uid)) {
        refs.push(doc(db, 'batches', id, 'members', user.uid), doc(db, 'users', user.uid, 'batches', id));
      }
      refs.push(...(await getDocs(collection(db, 'progress', user.uid, 'items'))).docs.map((d) => d.ref));
      // Timed attempts may only go in the same write as the profile (the rules), so they come last.
      const attempts = (await getDocs(query(collection(db, 'attempts'), where('uid', '==', user.uid)))).docs.map((d) => d.ref);
      for (const l of await myLiveData(db, user.uid)) {
        refs.push(...l.responses.map((d) => d.ref), ...l.questions.map((d) => d.ref), l.score.ref, l.reaction.ref, l.move.ref, l.card.ref, l.participant.ref);
      }
      refs.push(...(await getDocs(query(collection(db, 'reports'), where('uid', '==', user.uid)))).docs.map((d) => d.ref));
      // Assignments: own submissions with their files, rounds and peer reviews, the peer reviews
      // written and handed out. Group submissions stay: they are the group's work.
      const tasks = await mySubmissionData(user.uid);
      for (const s of tasks.submissions.filter((s) => s.sole)) refs.push(...s.files, s.peerCopy, ...s.rounds.map((d) => d.ref), ...s.peerReviews.map((d) => d.ref), s.doc.ref);
      refs.push(...tasks.written.map((d) => d.ref), ...tasks.peers.map((d) => d.ref));
      // Instructors: the name colleagues pick them by as reviewers of assignments.
      refs.push(doc(db, 'users', user.uid, 'limits', 'reports'), doc(db, 'summaries', user.uid), doc(db, 'instructors', user.uid), ...attempts, doc(db, 'users', user.uid));
      // A batch write holds at most 500 operations; the last one ends with the attempts and the profile.
      for (let end = refs.length; end > 0; end -= 450) {
        const start = Math.max(0, end - 450);
        const batch = writeBatch(db);
        refs.slice(start, end).forEach((ref) => batch.delete(ref));
        chunks.unshift(batch);
      }
      for (const batch of chunks) await batch.commit();
      await deleteUser(user);
    });
  });
