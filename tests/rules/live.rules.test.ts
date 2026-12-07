import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { arrayUnion, collection, collectionGroup, deleteDoc, deleteField, doc, getDoc, getDocs, increment, query, serverTimestamp, setDoc, Timestamp, updateDoc, where, writeBatch, type Firestore } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

let env: RulesTestEnvironment;

const as = (uid: string, github?: string) =>
  env
    .authenticatedContext(uid, {
      email: `${uid}@example.org`,
      firebase: { sign_in_provider: 'password', identities: { email: [`${uid}@example.org`], ...(github ? { 'github.com': [github] } : {}) } },
    })
    .firestore();
const host = () => as('teacher', '1001');
const S = 'liveSessions/s1';

const settings = { resultsMode: 'each', leaderboard: true, speedPoints: true, timePerQuestion: 30, qna: true, reactions: true };
const newSession = (over: Record<string, unknown> = {}) => ({
  contentKey: 'quiz:sql-checkpoint',
  title: 'SQL checkpoint',
  batchIds: ['b1'],
  hostUid: 'teacher',
  createdAt: serverTimestamp(),
  settings,
  questionIds: ['q-1', 'q-2'],
  phase: 'lobby',
  questionIndex: -1,
  questionId: null,
  questionOpenedAt: null,
  questionTimeSec: null,
  endedAt: null,
  avSecret: '0123456789abcdef0123456789abcdef',
  avHosts: [],
  ...over,
});

async function admin(fn: (db: Firestore) => Promise<unknown>) {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await fn(ctx.firestore() as unknown as Firestore);
  });
}

/** Session s1 for batch b1 (Ada is a member), in the given state; Ada has joined unless told otherwise. */
async function seed(state: Record<string, unknown> = {}, joined = true) {
  await admin(async (db) => {
    await setDoc(doc(db, 'batches/b1/members/ada'), { uid: 'ada', displayName: 'Ada', code: 'x', joinedAt: Timestamp.now() });
    await setDoc(doc(db, 'batches/b2/members/cleo'), { uid: 'cleo', displayName: 'Cleo', code: 'x', joinedAt: Timestamp.now() });
    await setDoc(doc(db, S), { ...newSession(), createdAt: Timestamp.now(), ...state });
    if (joined) await setDoc(doc(db, `${S}/participants/ada`), { uid: 'ada', displayName: 'Ada', anonymous: false, batchId: 'b1', joinedAt: Timestamp.now() });
  });
}

const openQuestion = (secondsAgo: number, timeSec = 30) => ({
  phase: 'open',
  questionIndex: 0,
  questionId: 'q-1',
  questionOpenedAt: Timestamp.fromMillis(Date.now() - secondsAgo * 1000),
  questionTimeSec: timeSec,
});

const response = (uid: string, over: Record<string, unknown> = {}) => ({ uid, questionId: 'q-1', answer: 'o-a', answeredAt: serverTimestamp(), ...over });

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-practicehub', firestore: { rules: readFileSync('firestore.test.rules', 'utf8') } });
});
afterAll(() => env.cleanup());
beforeEach(() => env.clearFirestore());

describe('live sessions', () => {
  it('instructors start sessions as host, and invite batches through a pointer members read', async () => {
    await admin((db) => setDoc(doc(db, 'batches/b1/members/ada'), { uid: 'ada', displayName: 'Ada', code: 'x', joinedAt: Timestamp.now() }));
    const db = host();
    const batch = writeBatch(db);
    batch.set(doc(db, S), newSession());
    batch.set(doc(db, 'batches/b1/live/current'), { sessionId: 's1', contentKey: 'quiz:sql-checkpoint', title: 'SQL checkpoint', createdAt: serverTimestamp() });
    await assertSucceeds(batch.commit());
    await assertSucceeds(getDoc(doc(as('ada'), 'batches/b1/live/current')));
    await assertFails(getDoc(doc(as('bob'), 'batches/b1/live/current')));
    await assertFails(setDoc(doc(as('ada'), 'liveSessions/s2'), newSession({ hostUid: 'ada' })));
    await assertFails(setDoc(doc(host(), 'liveSessions/s3'), newSession({ hostUid: 'other' })));
    await assertFails(setDoc(doc(host(), 'liveSessions/s4'), newSession({ phase: 'open' })));
    await assertFails(setDoc(doc(host(), 'liveSessions/s5'), newSession({ settings: { ...settings, timePerQuestion: 2 } })));
  });

  it('only the host moves the session on, stamping questions with the server time', async () => {
    await seed();
    await assertSucceeds(updateDoc(doc(host(), S), { phase: 'open', questionIndex: 0, questionId: 'q-1', questionOpenedAt: serverTimestamp(), questionTimeSec: 30 }));
    await assertFails(updateDoc(doc(host(), S), { questionOpenedAt: Timestamp.fromMillis(Date.now() + 60_000) }));
    await assertFails(updateDoc(doc(host(), S), { questionId: 'q-2' }));
    await assertFails(updateDoc(doc(host(), S), { settings: { ...settings, speedPoints: false } }));
    await assertFails(updateDoc(doc(as('ada'), S), { phase: 'closed' }));
    await assertFails(updateDoc(doc(as('other', '1001'), S), { phase: 'closed' }));
    await assertSucceeds(updateDoc(doc(host(), S), { questionTimeSec: 45 }));
    await assertFails(updateDoc(doc(host(), S), { phase: 'ended' }));
    await assertSucceeds(updateDoc(doc(host(), S), { phase: 'ended', endedAt: serverTimestamp() }));
    await assertFails(updateDoc(doc(host(), S), { phase: 'final', endedAt: null }));
  });

  it('the room secret is fixed at the start; only the host registers its browsers for voice and video', async () => {
    await assertFails(setDoc(doc(host(), 'liveSessions/s6'), newSession({ avSecret: 'short' })));
    await assertFails(setDoc(doc(host(), 'liveSessions/s7'), newSession({ avHosts: ['someone'] })));
    await seed();
    await assertSucceeds(updateDoc(doc(host(), S), { avHosts: arrayUnion('user-1') }));
    await assertSucceeds(updateDoc(doc(host(), S), { avHosts: arrayUnion('user-2') }));
    await assertFails(updateDoc(doc(as('ada'), S), { avHosts: arrayUnion('user-ada') }));
    await assertFails(updateDoc(doc(host(), S), { avSecret: 'fedcba9876543210fedcba9876543210' }));
    await assertFails(updateDoc(doc(host(), S), { avHosts: Array.from({ length: 11 }, (_, i) => `u${i}`) }));
    // Sessions from before voice and video (no secret) still run.
    await admin((db) => updateDoc(doc(db, S), { avSecret: deleteField(), avHosts: deleteField() }));
    await assertSucceeds(updateDoc(doc(host(), S), { phase: 'open', questionIndex: 0, questionId: 'q-1', questionOpenedAt: serverTimestamp(), questionTimeSec: 30 }));
  });

  it('members of an invited batch join; only participants read the session', async () => {
    await seed({}, false);
    const join = (uid: string, batchId: string, over: Record<string, unknown> = {}) =>
      setDoc(doc(as(uid), `${S}/participants/${uid}`), { uid, displayName: uid, anonymous: false, batchId, joinedAt: serverTimestamp(), ...over });
    await assertFails(getDoc(doc(as('ada'), S)));
    await assertFails(join('cleo', 'b2'));
    await assertFails(join('cleo', 'b1'));
    await assertFails(join('ada', 'b1', { joinedAt: Timestamp.fromMillis(0) }));
    await assertSucceeds(join('ada', 'b1'));
    await assertSucceeds(getDoc(doc(as('ada'), S)));
    await assertFails(getDocs(collection(as('ada'), `${S}/participants`)));
    await assertSucceeds(getDocs(collection(host(), `${S}/participants`)));
  });

  it('nobody joins an ended session', async () => {
    await seed({ phase: 'ended', endedAt: Timestamp.now() }, false);
    await assertFails(setDoc(doc(as('ada'), `${S}/participants/ada`), { uid: 'ada', displayName: 'Ada', anonymous: false, batchId: 'b1', joinedAt: serverTimestamp() }));
  });
});

describe('public sessions (step 39)', () => {
  const visitor = (uid: string) => env.authenticatedContext(uid, { firebase: { sign_in_provider: 'anonymous', identities: {} } }).firestore();
  const joinPublic = (db: ReturnType<typeof as>, uid: string, over: Record<string, unknown> = {}) =>
    setDoc(doc(db, `${S}/participants/${uid}`), { uid, displayName: `Visitor ${uid}`, anonymous: false, batchId: null, joinedAt: serverTimestamp(), guest: true, ...over });

  it('a public session may have no batches; public, avOff and removed are checked and public stays as started', async () => {
    await assertSucceeds(setDoc(doc(host(), 'liveSessions/p1'), newSession({ batchIds: [], public: true, avOff: true, removed: [] })));
    await assertFails(setDoc(doc(host(), 'liveSessions/p2'), newSession({ batchIds: [] })));
    await assertFails(setDoc(doc(host(), 'liveSessions/p3'), newSession({ public: 'yes' })));
    await assertSucceeds(updateDoc(doc(host(), 'liveSessions/p1'), { avOff: false, removed: ['someone'] }));
    await assertFails(updateDoc(doc(host(), 'liveSessions/p1'), { public: false }));
    await assertFails(updateDoc(doc(host(), 'liveSessions/p1'), { removed: Array.from({ length: 301 }, (_, i) => `u${i}`) }));
  });

  it('anyone signed in, visitors too, reads a public session and joins it without a batch; not a batch-only one', async () => {
    await seed({ public: true }, false);
    await assertSucceeds(getDoc(doc(visitor('v1'), S)));
    await assertSucceeds(joinPublic(visitor('v1'), 'v1'));
    // Accounts join without a batch too, not marked as guests.
    await assertSucceeds(joinPublic(as('bob'), 'bob', { guest: false, displayName: 'Bob' }));
    await assertFails(joinPublic(visitor('v2'), 'v2', { guest: false }));
    await assertFails(joinPublic(visitor('v3'), 'v3', { batchId: 'b2' }));

    await seed({ public: false }, false);
    await assertFails(getDoc(doc(visitor('v4'), S)));
    await assertFails(joinPublic(visitor('v4'), 'v4'));
    await assertFails(joinPublic(as('dan'), 'dan', { guest: false }));
  });

  it('visitors answer the open question like members', async () => {
    await seed({ public: true, ...openQuestion(5) }, false);
    await assertSucceeds(joinPublic(visitor('v1'), 'v1'));
    await assertSucceeds(setDoc(doc(visitor('v1'), `${S}/responses/q-1_v1`), response('v1')));
    await assertFails(setDoc(doc(visitor('v9'), `${S}/responses/q-1_v9`), response('v9')));
  });

  it('the host removes someone, who cannot join again, and renames participants (nothing else)', async () => {
    await seed({ public: true });
    await assertSucceeds(joinPublic(visitor('v1'), 'v1'));
    await assertSucceeds(updateDoc(doc(host(), `${S}/participants/v1`), { displayName: 'Renamed' }));
    await assertFails(updateDoc(doc(host(), `${S}/participants/v1`), { anonymous: true }));
    await assertFails(updateDoc(doc(host(), `${S}/participants/v1`), { displayName: '' }));
    await assertFails(updateDoc(doc(visitor('v1'), `${S}/participants/v1`), { displayName: 'Me again' }));
    await assertFails(updateDoc(doc(as('ada'), `${S}/participants/ada`), { displayName: 'Ada!' }));

    const db = host();
    const batch = writeBatch(db);
    batch.update(doc(db, S), { removed: arrayUnion('v1', 'ada') });
    batch.delete(doc(db, `${S}/participants/v1`));
    batch.delete(doc(db, `${S}/participants/ada`));
    await assertSucceeds(batch.commit());
    await assertFails(joinPublic(visitor('v1'), 'v1'));
    await assertFails(setDoc(doc(as('ada'), `${S}/participants/ada`), { uid: 'ada', displayName: 'Ada', anonymous: false, batchId: 'b1', joinedAt: serverTimestamp() }));
    await assertSucceeds(joinPublic(visitor('v2'), 'v2'));
  });
});

describe('live responses', () => {
  it('a participant answers the open question once, with the server time', async () => {
    await seed(openQuestion(5));
    const ref = doc(as('ada'), `${S}/responses/q-1_ada`);
    await assertFails(setDoc(ref, response('ada', { answeredAt: Timestamp.fromMillis(Date.now() - 4000) })));
    await assertSucceeds(setDoc(ref, response('ada')));
    await assertFails(setDoc(ref, response('ada', { answer: 'o-b' })));
    await assertFails(setDoc(doc(as('ada'), `${S}/responses/q-2_ada`), response('ada', { questionId: 'q-2' })));
    await assertFails(setDoc(doc(as('ada'), `${S}/responses/q-1_bob`), response('ada')));
    // Not a participant.
    await admin((db) => setDoc(doc(db, 'batches/b1/members/bob'), { uid: 'bob', displayName: 'Bob', code: 'x', joinedAt: Timestamp.now() }));
    await assertFails(setDoc(doc(as('bob'), `${S}/responses/q-1_bob`), response('bob')));
  });

  it('a confidence bet comes with the answer, 1 to 3, only when the session uses bets', async () => {
    await seed(openQuestion(5));
    await assertFails(setDoc(doc(as('ada'), `${S}/responses/q-1_ada`), response('ada', { bet: 2 })));
    await seed({ ...openQuestion(5), settings: { ...settings, bets: true } });
    await assertFails(setDoc(doc(as('ada'), `${S}/responses/q-1_ada`), response('ada', { bet: 4 })));
    await assertSucceeds(setDoc(doc(as('ada'), `${S}/responses/q-1_ada`), response('ada', { bet: 3 })));
    // A wrong answer with a high bet can make the total negative.
    await assertSucceeds(setDoc(doc(host(), `${S}/scores/ada`), { points: { 'q-1': -2000 }, correct: { 'q-1': false }, total: -2000, rank: 1, updatedAt: serverTimestamp() }));
  });

  it('rejects answers after the time is up or once the question is closed', async () => {
    await seed(openQuestion(31, 30));
    await assertFails(setDoc(doc(as('ada'), `${S}/responses/q-1_ada`), response('ada')));
    await seed({ ...openQuestion(5), phase: 'closed' });
    await assertFails(setDoc(doc(as('ada'), `${S}/responses/q-1_ada`), response('ada')));
    // Extended by the host: open again.
    await seed(openQuestion(31, 60));
    await assertSucceeds(setDoc(doc(as('ada'), `${S}/responses/q-1_ada`), response('ada')));
  });

  it('students read only their own responses; the host reads all', async () => {
    await seed(openQuestion(5));
    await setDoc(doc(as('ada'), `${S}/responses/q-1_ada`), response('ada'));
    await assertSucceeds(getDocs(query(collection(as('ada'), `${S}/responses`), where('uid', '==', 'ada'))));
    await assertFails(getDocs(collection(as('ada'), `${S}/responses`)));
    await assertSucceeds(getDocs(query(collection(host(), `${S}/responses`), where('questionId', '==', 'q-1'))));
  });

  it('the current answer can’t be deleted to answer again, only when leaving', async () => {
    await seed(openQuestion(5));
    await setDoc(doc(as('ada'), `${S}/responses/q-1_ada`), response('ada'));
    await assertFails(deleteDoc(doc(as('ada'), `${S}/responses/q-1_ada`)));
    await seed({ ...openQuestion(5), phase: 'closed' });
    await assertFails(deleteDoc(doc(as('ada'), `${S}/responses/q-1_ada`)));
    const db = as('ada');
    const leave = writeBatch(db);
    leave.delete(doc(db, `${S}/responses/q-1_ada`));
    leave.delete(doc(db, `${S}/participants/ada`));
    await assertSucceeds(leave.commit());
  });

  it('earlier answers can be deleted', async () => {
    await seed(openQuestion(5));
    await setDoc(doc(as('ada'), `${S}/responses/q-1_ada`), response('ada'));
    await seed({ ...openQuestion(5), phase: 'revealed' });
    await assertSucceeds(deleteDoc(doc(as('ada'), `${S}/responses/q-1_ada`)));
  });
});

describe('live results and scores', () => {
  const result = { stats: { answered: 1, correct: 1 }, key: { correct: ['o-a'] }, participants: 1, leaderboard: [{ name: 'Ada', points: 1000, rank: 1 }], updatedAt: serverTimestamp() };
  const score = { points: { 'q-1': 1000 }, correct: { 'q-1': true }, total: 1000, rank: 1, updatedAt: serverTimestamp() };

  it('the host writes results participants read, and scores only their owner reads', async () => {
    await seed({ ...openQuestion(40), phase: 'revealed' });
    const db = host();
    const batch = writeBatch(db);
    batch.set(doc(db, `${S}/results/q-1`), result);
    // A whole class in one batch write.
    for (let i = 0; i < 40; i++) batch.set(doc(db, `${S}/scores/student-${i}`), score);
    batch.set(doc(db, `${S}/scores/ada`), score);
    await assertSucceeds(batch.commit());
    await assertFails(setDoc(doc(host(), `${S}/results/q-9`), result));
    await assertFails(setDoc(doc(as('ada'), `${S}/scores/ada`), score));
    await assertSucceeds(getDoc(doc(as('ada'), `${S}/results/q-1`)));
    await assertSucceeds(getDoc(doc(as('ada'), `${S}/scores/ada`)));
    await assertFails(getDoc(doc(as('ada'), `${S}/scores/student-1`)));
    await assertFails(getDoc(doc(as('bob'), `${S}/results/q-1`)));
  });

  it('the host writes one live attempt per participant once the session is finished', async () => {
    const attempt = (uid: string) => ({
      uid,
      contentKey: 'quiz:sql-checkpoint',
      title: 'SQL checkpoint',
      mode: 'live',
      sessionId: 's1',
      livePoints: 1000,
      rank: 1,
      startedAt: Timestamp.fromMillis(Date.now() - 60_000),
      submittedAt: serverTimestamp(),
      answers: { 'q-1': 'o-a' },
      results: { 'q-1': { answered: true, scorable: true, correct: true, points: 1, maxPoints: 1 } },
      points: 1,
      maxPoints: 2,
      percent: 50,
      answered: 1,
      answerable: 2,
    });
    await seed({ ...openQuestion(40), phase: 'revealed' });
    await assertFails(setDoc(doc(host(), 'attempts/live_s1_ada'), attempt('ada')));
    await seed({ ...openQuestion(40), phase: 'final' });
    await assertFails(setDoc(doc(host(), 'attempts/live_s1_bob'), attempt('bob')));
    await assertFails(setDoc(doc(host(), 'attempts/other-id'), attempt('ada')));
    await assertFails(setDoc(doc(as('other', '1001'), 'attempts/live_s1_ada'), attempt('ada')));
    await assertFails(setDoc(doc(as('ada'), 'attempts/live_s1_ada'), attempt('ada')));
    await assertSucceeds(setDoc(doc(host(), 'attempts/live_s1_ada'), attempt('ada')));
    await assertFails(setDoc(doc(host(), 'attempts/live_s1_ada'), attempt('ada')));
    await assertSucceeds(getDoc(doc(as('ada'), 'attempts/live_s1_ada')));
    await assertSucceeds(deleteDoc(doc(as('ada'), 'attempts/live_s1_ada')));
    // Games add the player's team result.
    const game = { mode: 'teams', team: 't1', teamName: 'Pandas', teamRank: 1, teamPoints: 2000, won: true };
    await assertSucceeds(setDoc(doc(host(), 'attempts/live_s1_ada'), { ...attempt('ada'), game }));
    await admin((db) => deleteDoc(doc(db, 'attempts/live_s1_ada')));
    await assertFails(setDoc(doc(host(), 'attempts/live_s1_ada'), { ...attempt('ada'), game: { ...game, bonus: 1 } }));
  });
});

describe('game modes and teams', () => {
  const teams = [
    { id: 't1', name: 'Pandas', color: 'blue' },
    { id: 't2', name: 'Lambdas', color: 'orange' },
  ];

  it('the mode is fixed at the start; only the host sets teams and the game', async () => {
    await assertSucceeds(setDoc(doc(host(), S), newSession({ settings: { ...settings, game: { mode: 'teams' } }, teams: [], teamOf: {}, game: { scores: {}, rounds: {} } })));
    await assertFails(setDoc(doc(host(), 'liveSessions/s2'), newSession({ settings: { ...settings, game: { mode: 'chess' } } })));
    await assertSucceeds(setDoc(doc(host(), 'liveSessions/s3'), newSession({ settings: { ...settings, game: { mode: 'race', look: 'tug' } } })));
    await assertFails(setDoc(doc(host(), 'liveSessions/s4'), newSession({ settings: { ...settings, game: { mode: 'race', look: 'boat' } } })));
    await assertFails(updateDoc(doc(host(), S), { 'settings.game.mode': 'classic' }));
    await assertSucceeds(updateDoc(doc(host(), S), { teams, teamOf: { ada: 't1', bob: 't2' }, game: { scores: { t1: 1000 }, rounds: {} } }));
    await assertFails(updateDoc(doc(host(), S), { game: { scores: {}, rounds: {}, cheat: 1 } }));
    await assertFails(updateDoc(doc(host(), S), { teams: [...teams, ...teams, teams[0]] }));
    await admin((db) => setDoc(doc(db, `${S}/participants/ada`), { uid: 'ada', displayName: 'Ada', anonymous: false, batchId: 'b1', joinedAt: Timestamp.now() }));
    await assertFails(updateDoc(doc(as('ada'), S), { teamOf: { ada: 't2' } }));
  });

  it('board moves: only the picking team picks, the betting teams bet, the stealing team steals, in the current round', async () => {
    const board = (over: Record<string, unknown>) => ({
      columns: [{ name: 'SQL', tiles: ['q-1', 'q-2'] }],
      values: [100, 200],
      wager: [],
      final: null,
      stage: 'pick',
      round: 3,
      turn: 't1',
      tile: null,
      bets: {},
      stealTeam: null,
      stealClaimed: false,
      taken: {},
      undo: null,
      ...over,
    });
    const at = serverTimestamp();
    await seed({ settings: { ...settings, game: { mode: 'board' } }, teams, teamOf: { ada: 't1', cleo: 't2' }, game: { scores: {}, rounds: {}, board: board({}) } });
    await admin((db) => setDoc(doc(db, `${S}/participants/cleo`), { uid: 'cleo', displayName: 'Cleo', anonymous: false, batchId: 'b1', joinedAt: Timestamp.now() }));
    const move = (uid: string, m: Record<string, unknown>) => setDoc(doc(as(uid), `${S}/moves/${uid}`), { uid, at, ...m });
    await assertSucceeds(move('ada', { kind: 'pick', round: 3, tile: 'q-1' }));
    await assertFails(move('cleo', { kind: 'pick', round: 3, tile: 'q-1' }));
    await assertFails(move('ada', { kind: 'pick', round: 2, tile: 'q-1' }));
    await assertFails(move('ada', { kind: 'bet', round: 3, amount: 100 }));
    await assertFails(setDoc(doc(as('ada'), `${S}/moves/cleo`), { uid: 'cleo', at, kind: 'pick', round: 3, tile: 'q-1' }));

    await admin((db) => updateDoc(doc(db, S), { 'game.board': board({ stage: 'wager', round: 4, tile: { q: 'q-2', team: 't1', value: 200, wager: true } }) }));
    await assertSucceeds(move('ada', { kind: 'bet', round: 4, amount: 300 }));
    await assertFails(move('cleo', { kind: 'bet', round: 4, amount: 300 }));
    await assertFails(move('ada', { kind: 'bet', round: 4, amount: -5 }));

    await admin((db) => updateDoc(doc(db, S), { 'game.board': board({ stage: 'steal', round: 5, stealTeam: 't2', tile: { q: 'q-2', team: 't1', value: 200, wager: false } }) }));
    await assertSucceeds(move('cleo', { kind: 'steal', round: 5 }));
    await assertFails(move('ada', { kind: 'steal', round: 5 }));

    await admin((db) => updateDoc(doc(db, S), { 'game.board': board({ stage: 'finalWager', round: 6 }) }));
    await assertSucceeds(move('cleo', { kind: 'bet', round: 6, amount: 0 }));
    await assertSucceeds(getDoc(doc(host(), `${S}/moves/cleo`)));
    await assertFails(getDoc(doc(as('ada'), `${S}/moves/cleo`)));
  });

  it('bingo cards: the host makes and marks them; each student reads and deletes only their own', async () => {
    await seed({ settings: { ...settings, game: { mode: 'bingo', size: 4 } } });
    const card = { cells: ['ORDER BY', 'LIMIT', ...Array(14).fill('')], marked: [] };
    await assertSucceeds(setDoc(doc(host(), `${S}/cards/ada`), card));
    await assertSucceeds(setDoc(doc(host(), `${S}/cards/bob`), card));
    await assertFails(setDoc(doc(host(), `${S}/cards/cleo`), { ...card, cells: Array(26).fill('x') }));
    await assertFails(setDoc(doc(as('ada'), `${S}/cards/ada`), { ...card, marked: [0, 1] }));
    await assertSucceeds(getDoc(doc(as('ada'), `${S}/cards/ada`)));
    await assertFails(getDoc(doc(as('ada'), `${S}/cards/bob`)));
    await assertSucceeds(deleteDoc(doc(as('ada'), `${S}/cards/ada`)));
    await assertFails(setDoc(doc(host(), 'liveSessions/s9'), newSession({ settings: { ...settings, game: { mode: 'bingo', size: 6 } } })));
  });

  it("a team's room secret is read only by its members; votes only by the team", async () => {
    await seed({ teams, teamOf: { ada: 't1', cleo: 't2' } });
    await admin((db) => setDoc(doc(db, `${S}/participants/cleo`), { uid: 'cleo', displayName: 'Cleo', anonymous: false, batchId: 'b1', joinedAt: Timestamp.now() }));
    const secret = 'fedcba9876543210fedcba9876543210';
    await assertSucceeds(setDoc(doc(host(), `${S}/teams/t1`), { secret, members: ['ada'] }));
    await assertFails(setDoc(doc(as('ada'), `${S}/teams/t2`), { secret, members: ['ada'] }));
    await assertSucceeds(getDoc(doc(as('ada'), `${S}/teams/t1`)));
    await assertFails(getDoc(doc(as('cleo'), `${S}/teams/t1`)));
    await assertSucceeds(getDoc(doc(host(), `${S}/teams/t1`)));

    const votes = { questionId: 'q-1', counts: { 'o:a': 1 }, answered: 1, members: 1, updatedAt: serverTimestamp() };
    await assertSucceeds(setDoc(doc(host(), `${S}/teamVotes/t1`), votes));
    await assertFails(setDoc(doc(host(), `${S}/teamVotes/t1`), { ...votes, questionId: 'q-9' }));
    await assertFails(setDoc(doc(as('ada'), `${S}/teamVotes/t1`), votes));
    await assertSucceeds(getDoc(doc(as('ada'), `${S}/teamVotes/t1`)));
    await assertFails(getDoc(doc(as('cleo'), `${S}/teamVotes/t1`)));
  });
});

describe('reactions and Q&A', () => {
  it('reactions: one emoji at most every 3 seconds, read by the host', async () => {
    await seed(openQuestion(5));
    const ref = doc(as('ada'), `${S}/reactions/ada`);
    await assertFails(setDoc(ref, { emoji: '💩', at: serverTimestamp() }));
    await assertSucceeds(setDoc(ref, { emoji: '👍', at: serverTimestamp() }));
    await assertFails(setDoc(ref, { emoji: '👏', at: serverTimestamp() }));
    await admin((db) => setDoc(doc(db, `${S}/reactions/ada`), { emoji: '👍', at: Timestamp.fromMillis(Date.now() - 5000) }));
    await assertSucceeds(setDoc(ref, { emoji: '👏', at: serverTimestamp() }));
    await assertSucceeds(getDocs(collection(host(), `${S}/reactions`)));
    await assertFails(getDocs(collection(as('ada'), `${S}/reactions`)));
    await seed({ ...openQuestion(5), settings: { ...settings, reactions: false } });
    await assertFails(setDoc(doc(as('ada'), `${S}/reactions/ada`), { emoji: '👍', at: serverTimestamp() }));
  });

  it('Q&A: participants ask and upvote once; the host marks answered or hides', async () => {
    await seed(openQuestion(5));
    await admin(async (db) => {
      await setDoc(doc(db, 'batches/b1/members/bob'), { uid: 'bob', displayName: 'Bob', code: 'x', joinedAt: Timestamp.now() });
      await setDoc(doc(db, `${S}/participants/bob`), { uid: 'bob', displayName: 'Bob', anonymous: true, batchId: 'b1', joinedAt: Timestamp.now() });
    });
    const question = { text: 'Why HAVING?', authorUid: 'ada', createdAt: serverTimestamp(), votes: 0, voters: [], answered: false, hidden: false };
    await assertFails(setDoc(doc(as('ada'), `${S}/qna/x`), { ...question, votes: 5 }));
    await assertFails(setDoc(doc(as('ada'), `${S}/qna/x`), { ...question, authorUid: 'bob' }));
    await assertSucceeds(setDoc(doc(as('ada'), `${S}/qna/q1`), question));
    const vote = (uid: string) => updateDoc(doc(as(uid), `${S}/qna/q1`), { votes: increment(1), voters: arrayUnion(uid) });
    await assertSucceeds(vote('bob'));
    await assertFails(vote('bob'));
    await assertFails(updateDoc(doc(as('bob'), `${S}/qna/q1`), { votes: 10 }));
    await assertFails(updateDoc(doc(as('ada'), `${S}/qna/q1`), { hidden: true }));
    await assertSucceeds(updateDoc(doc(host(), `${S}/qna/q1`), { answered: true }));
    await assertSucceeds(getDocs(query(collection(as('bob'), `${S}/qna`), where('hidden', '==', false))));
    await assertFails(getDocs(collection(as('bob'), `${S}/qna`)));
    await assertSucceeds(updateDoc(doc(host(), `${S}/qna/q1`), { hidden: true }));
    await assertFails(getDoc(doc(as('bob'), `${S}/qna/q1`)));
    const snap = await getDocs(collection(host(), `${S}/qna`));
    expect(snap.docs[0]?.data()).toMatchObject({ votes: 1, voters: ['bob'], answered: true, hidden: true });
  });
});

describe('deleting a session', () => {
  it('the host deletes the session with everything in it; other instructors and students cannot', async () => {
    await seed({ ...openQuestion(5), teams: [{ id: 't1', name: 'Red', color: 'blue' }], teamOf: { ada: 't1' } });
    await setDoc(doc(as('ada'), `${S}/responses/q-1_ada`), response('ada'));
    await setDoc(doc(as('ada'), `${S}/reactions/ada`), { emoji: '👍', at: serverTimestamp() });
    await setDoc(doc(as('ada'), `${S}/qna/q1`), { text: 'Why?', authorUid: 'ada', createdAt: serverTimestamp(), votes: 0, voters: [], answered: false, hidden: false });
    await admin(async (db) => {
      await setDoc(doc(db, `${S}/scores/ada`), { points: {}, correct: {}, total: 0, rank: 1, updatedAt: Timestamp.now() });
      await setDoc(doc(db, `${S}/results/q-1`), { stats: { answered: 1, correct: 1 }, key: null, participants: 1, leaderboard: null, updatedAt: Timestamp.now() });
      await setDoc(doc(db, `${S}/teams/t1`), { secret: '0123456789abcdef0123456789abcdef', members: ['ada'] });
      await setDoc(doc(db, `${S}/teamVotes/t1`), { questionId: 'q-1', counts: {}, answered: 0, members: 1, updatedAt: Timestamp.now() });
      await setDoc(doc(db, `${S}/cards/ada`), { cells: [], marked: [] });
      await setDoc(doc(db, `${S}/moves/ada`), { kind: 'pick', round: 1 });
    });
    const paths = ['participants/ada', 'responses/q-1_ada', 'results/q-1', 'scores/ada', 'reactions/ada', 'teams/t1', 'teamVotes/t1', 'cards/ada', 'moves/ada', 'qna/q1'];

    await assertFails(deleteDoc(doc(as('other', '1002'), `${S}/results/q-1`)));
    await assertFails(deleteDoc(doc(as('ada'), `${S}/results/q-1`)));
    await assertFails(deleteDoc(doc(as('other', '1002'), S)));

    const db = host();
    const batch = writeBatch(db);
    for (const path of paths) batch.delete(doc(db, `${S}/${path}`));
    await assertSucceeds(batch.commit());
    await assertFails(deleteDoc(doc(as('ada'), S)));
    await assertSucceeds(deleteDoc(doc(db, S)));
  });
});

describe('a student’s own live data', () => {
  it('can be found, read and deleted by the student (export and account deletion)', async () => {
    await seed(openQuestion(5));
    const db = as('ada');
    await setDoc(doc(db, `${S}/responses/q-1_ada`), response('ada'));
    await setDoc(doc(db, `${S}/reactions/ada`), { emoji: '👍', at: serverTimestamp() });
    await setDoc(doc(db, `${S}/qna/q1`), { text: 'Why?', authorUid: 'ada', createdAt: serverTimestamp(), votes: 0, voters: [], answered: false, hidden: false });
    await updateDoc(doc(host(), `${S}/qna/q1`), { hidden: true });
    await admin((a) => setDoc(doc(a, `${S}/scores/ada`), { points: {}, correct: {}, total: 0, rank: 1, updatedAt: Timestamp.now() }));

    const joined = await assertSucceeds(getDocs(query(collectionGroup(db, 'participants'), where('uid', '==', 'ada'))));
    expect(joined.docs.map((d) => d.ref.path)).toEqual([`${S}/participants/ada`]);
    await assertFails(getDocs(collectionGroup(db, 'participants')));
    await assertSucceeds(getDocs(query(collection(db, `${S}/qna`), where('authorUid', '==', 'ada'))));
    await assertSucceeds(getDoc(doc(db, `${S}/reactions/ada`)));

    const batch = writeBatch(db);
    for (const path of ['responses/q-1_ada', 'qna/q1', 'scores/ada', 'reactions/ada', 'participants/ada']) batch.delete(doc(db, `${S}/${path}`));
    await assertSucceeds(batch.commit());
  });
});
