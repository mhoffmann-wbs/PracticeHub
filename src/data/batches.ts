import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { AppError, guarded } from './errors';
import { firebase } from './firebase';
import { generateCode, isValidCode, normalizeCode } from './joinCodes';
import { useLive, type Live } from './live';
import { batchSchema, guestSchema, joinCodeSchema, memberSchema, type Batch, type JoinCode, type Member } from './schemas';
import { currentSession } from './session';

export const DEFAULT_CODE_DAYS = 30;

export interface BatchInput {
  name: string;
  course: string;
  startDate?: string;
  endDate?: string;
  instructorEmails: string[];
}

const clean = (input: BatchInput) => ({
  name: input.name.trim(),
  course: input.course,
  instructorEmails: input.instructorEmails.map((e) => e.trim().toLowerCase()).filter(Boolean),
  ...(input.startDate ? { startDate: input.startDate } : {}),
  ...(input.endDate ? { endDate: input.endDate } : {}),
});

function myUid() {
  const session = currentSession();
  if (session.status !== 'signedIn') throw new AppError('unknown');
  return session.user.uid;
}

const daysFromNow = (days: number) => Timestamp.fromMillis(Date.now() + days * 86_400_000);

// ---- Instructors ----

/** Creates a batch with a fresh batch password; returns the batch id. */
export const createBatch = (input: BatchInput) =>
  guarded(async () => {
    const { db } = firebase();
    const ref = await addDoc(collection(db, 'batches'), { ...clean(input), archived: false, createdAt: serverTimestamp(), createdBy: myUid() });
    await createJoinCode(ref.id);
    return ref.id;
  });

export const updateBatch = (batch: Batch, input: BatchInput) =>
  guarded(async () => {
    const data = { ...clean(input), archived: batch.archived, allowGuests: batch.allowGuests, createdAt: batch.createdAt, createdBy: batch.createdBy };
    await setDoc(doc(firebase().db, 'batches', batch.id), data);
  });

export const setArchived = (batchId: string, archived: boolean) => guarded(() => updateDoc(doc(firebase().db, 'batches', batchId), { archived }));

export const setAllowGuests = (batchId: string, allowGuests: boolean) => guarded(() => updateDoc(doc(firebase().db, 'batches', batchId), { allowGuests }));

/** A new batch password; `custom` lets the instructor choose one (at least 8 letters or digits). */
export const createJoinCode = (batchId: string, custom?: string, days = DEFAULT_CODE_DAYS) =>
  guarded(async () => {
    const code = custom ? normalizeCode(custom) : generateCode();
    if (!isValidCode(code)) throw new AppError('invalidCode');
    const ref = doc(firebase().db, 'joinCodes', code);
    if ((await getDoc(ref)).exists()) throw new AppError('invalidCode');
    await setDoc(ref, { batchId, expiresAt: daysFromNow(days), createdBy: myUid(), createdAt: serverTimestamp() });
    return code;
  });

export const setCodeExpiry = (code: string, expiresAt: Date) =>
  guarded(() => updateDoc(doc(firebase().db, 'joinCodes', code), { expiresAt: Timestamp.fromDate(expiresAt) }));

export const deleteJoinCode = (code: string) => guarded(() => deleteDoc(doc(firebase().db, 'joinCodes', code)));

export const removeMember = (batchId: string, uid: string) =>
  guarded(async () => {
    const { db } = firebase();
    const batch = writeBatch(db);
    batch.delete(doc(db, 'batches', batchId, 'members', uid));
    batch.delete(doc(db, 'users', uid, 'batches', batchId));
    await batch.commit();
  });

/** All batches (instructors), newest first. */
export function useAllBatches(): Live<Batch[]> {
  return useLive<Batch[]>(
    (next, fail) =>
      onSnapshot(
        collection(firebase().db, 'batches'),
        (snap) =>
          next(
            snap.docs
              .flatMap((d) => {
                const parsed = batchSchema.safeParse(d.data());
                return parsed.success ? [{ ...parsed.data, id: d.id }] : [];
              })
              .sort((a, b) => (b.createdAt?.toMillis() ?? Infinity) - (a.createdAt?.toMillis() ?? Infinity)),
          ),
        fail,
      ),
    [],
  );
}

export function useBatch(batchId: string): Live<Batch | null> {
  return useLive<Batch | null>(
    (next, fail) =>
      onSnapshot(
        doc(firebase().db, 'batches', batchId),
        (snap) => {
          const parsed = batchSchema.safeParse(snap.data());
          next(parsed.success ? { ...parsed.data, id: snap.id } : null);
        },
        fail,
      ),
    [batchId],
  );
}

/** The batch's members and guests (marked `guest`, step 17), by name. */
export function useMembers(batchId: string): Live<Member[]> {
  return useLive<Member[]>(
    (next, fail) => {
      const { db } = firebase();
      let members: Member[] | undefined;
      let guests: Member[] | undefined;
      const emit = () => members && guests && next([...members, ...guests].sort((a, b) => a.displayName.localeCompare(b.displayName)));
      const stops = [
        onSnapshot(
          collection(db, 'batches', batchId, 'members'),
          (snap) => {
            members = snap.docs.flatMap((d) => {
              const parsed = memberSchema.safeParse(d.data());
              return parsed.success ? [parsed.data] : [];
            });
            emit();
          },
          fail,
        ),
        onSnapshot(
          collection(db, 'batches', batchId, 'guests'),
          (snap) => {
            guests = snap.docs.flatMap((d) => {
              const parsed = guestSchema.safeParse(d.data());
              return parsed.success ? [{ uid: d.id, displayName: parsed.data.alias, code: parsed.data.code, joinedAt: parsed.data.joinedAt, guest: true }] : [];
            });
            emit();
          },
          fail,
        ),
      ];
      return () => stops.forEach((s) => s());
    },
    [batchId],
  );
}

export function useJoinCodes(batchId: string): Live<JoinCode[]> {
  return useLive<JoinCode[]>(
    (next, fail) =>
      onSnapshot(
        query(collection(firebase().db, 'joinCodes'), where('batchId', '==', batchId)),
        (snap) =>
          next(
            snap.docs
              .flatMap((d) => {
                const parsed = joinCodeSchema.safeParse(d.data());
                return parsed.success ? [{ ...parsed.data, code: d.id }] : [];
              })
              .sort((a, b) => b.expiresAt.toMillis() - a.expiresAt.toMillis()),
          ),
        fail,
      ),
    [batchId],
  );
}

// ---- Students ----

/** Joins the batch a batch password belongs to; returns the batch's name. */
export const joinBatch = (input: string) =>
  guarded(async () => {
    const session = currentSession();
    if (session.status !== 'signedIn') throw new AppError('unknown');
    const { db } = firebase();
    const code = normalizeCode(input);
    if (!isValidCode(code)) throw new AppError('invalidCode');

    const codeSnap = await getDoc(doc(db, 'joinCodes', code));
    const parsed = joinCodeSchema.safeParse(codeSnap.data());
    if (!parsed.success) throw new AppError('invalidCode');
    if (parsed.data.expiresAt.toMillis() < Date.now()) throw new AppError('expiredCode');
    const { batchId } = parsed.data;
    if (session.batches.some((b) => b.id === batchId)) throw new AppError('alreadyMember');

    const { uid } = session.user;
    const batch = writeBatch(db);
    batch.set(doc(db, 'batches', batchId, 'members', uid), {
      uid,
      // The rules want 1–60 characters; a GitHub account may come without a name.
      displayName: (session.profile?.displayName || session.user.displayName || session.user.email?.split('@')[0] || 'Student').slice(0, 60),
      code,
      joinedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', uid, 'batches', batchId), { joinedAt: serverTimestamp() });
    try {
      await batch.commit();
    } catch (err) {
      // The rules also reject archived batches; to the student it's an invalid password.
      if ((err as { code?: string }).code === 'permission-denied') throw new AppError('invalidCode', err);
      throw err;
    }
    const batchDoc = batchSchema.safeParse((await getDoc(doc(db, 'batches', batchId))).data());
    return batchDoc.success ? batchDoc.data.name : '';
  });

export const leaveBatch = (batchId: string) => removeMember(batchId, myUid());

/** Ids of the batches a user belongs to (used for account deletion and export). */
export async function myBatchIds(uid: string): Promise<string[]> {
  const snap = await getDocs(collection(firebase().db, 'users', uid, 'batches'));
  return snap.docs.map((d) => d.id);
}
