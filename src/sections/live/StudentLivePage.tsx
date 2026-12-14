import { Check, CircleCheck, Radio, Send, Users, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router';
import { isInstructor } from '../../app/RequireInstructor';
import { usePageTitle } from '../../app/usePageTitle';
import { formatCountdown } from '../../catalog/assignmentText';
import { useContentItem, useFreshEntry } from '../../catalog/useCatalog';
import { WithCatalog } from '../../catalog/WithCatalog';
import { usesTeams } from '../../content/quiz/games';
import { BETS } from '../../content/quiz/live';
import { isAnswerable, isScorable, quizItemSchema, type Answer, type ItemQuestion, type QuizItem } from '../../content/quiz/model';
import { majority, teamRanks, type Team } from '../../content/quiz/teams';
import type { Catalog, CatalogEntry } from '../../content/schema';
import { isAnswered, scoreQuestion } from '../../content/quiz/scoring';
import { closesAtLocal, REACTIONS, resultsVisible, toLocalTime, type LiveSession } from '../../data/liveModel';
import { joinLiveSession, sendAnswer, sendReaction, useLiveResults, useLiveSession, useMyParticipant, useMyResponses, useMyScore, useReconnectOnReturn, useTeamVotes } from '../../data/liveSessions';
import { XP } from '../../data/gameModel';
import { useMyAttempts } from '../../data/attempts';
import { useActiveTime, useItemProgress, useProgressSummary } from '../../data/progress';
import type { LiveResponseDoc, LiveResult, LiveScore } from '../../data/schemas';
import { useSession } from '../../data/session';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { useConfirm } from '../../ui/Confirm';
import { EmptyState } from '../../ui/EmptyState';
import { Field, FormError, FormStack, Input } from '../../ui/Field';
import { MAX_ALIAS_LENGTH } from '../../data/guestModel';
import { leaveAsVisitor } from '../../data/actions';
import { isBlocked } from './profanity';
import { Markdown, MarkdownImages } from '../../ui/Markdown';
import { Skeleton } from '../../ui/Skeleton';
import { quizImages } from '../quizzes/images';
import { QuizLanguagePicker, useQuizVersion } from '../quizzes/QuizLanguage';
import { useAction } from '../../ui/useAction';
import { useNow } from '../../ui/useNow';
import { QuestionView } from '../quizzes/player/QuestionView';
import { InlineMarkdown } from '../quizzes/player/inputs';
import { ReportTarget } from '../reports/ReportButton';
import { questionOf } from './hostScoring';
import { LiveChart } from './LiveChart';
import { Leaderboard, QnaPanel, QuizMissing } from './parts';
import { LiveAv } from './av/LiveAv';
import { showsBoard, StudentBoard, TileResult } from './board';
import { BossView } from './boss';
import { RaceView } from './race';
import { StudentBingo } from './bingo';
import { rightText } from '../../content/quiz/bingo';
import { TeamTag } from './teams';
import styles from './Live.module.css';
import { useToast } from '../../ui/Toast';

/** A listener refused while the join is still settling is tried again a few times. */
const LISTENER_RETRIES = 3;

/** A student in a live session: joins through their batch's invitation, then follows the host. */
export function StudentLivePage() {
  const { sessionId = '' } = useParams();
  return <WithCatalog>{(catalog) => <Join catalog={catalog} sessionId={sessionId} />}</WithCatalog>;
}

function Join({ catalog, sessionId }: { catalog: Catalog; sessionId: string }) {
  const { t } = useTranslation();
  const session = useSession();
  const signedIn = session.status === 'signedIn' ? session : undefined;
  const me = useMyParticipant(sessionId, signedIn?.user.uid);
  const notice = signedIn?.live?.find((n) => n.sessionId === sessionId);
  const { error, run } = useAction();
  const joining = useRef(false);
  usePageTitle(notice?.title ?? t('live.title'));

  // Joining is automatic: the invitation came through the student's batch.
  const mustJoin = me.status === 'ready' && me.data === null && notice !== undefined;
  useEffect(() => {
    if (!mustJoin || !signedIn || !notice || joining.current) return;
    joining.current = true;
    const name = signedIn.profile?.displayName || signedIn.user.displayName;
    void run(() => joinLiveSession(sessionId, notice.batchId, name, signedIn.profile?.hideFromLeaderboards ?? false));
  }, [mustJoin, signedIn, notice, sessionId, run]);

  if (session.status === 'disabled') return <EmptyState icon={<Radio size={28} />} title={t('live.title')} headingLevel={1}><p>{t('account.disabled')}</p></EmptyState>;
  if (session.status === 'loading') return <Skeleton lines={6} height={24} />;
  // The route is public (step 39): people without an account join a public session under an alias.
  if (session.status === 'signedOut') return <VisitorJoin sessionId={sessionId} />;
  if (signedIn?.visitor && signedIn.visitor.sessionId !== sessionId) return <OtherSession sessionId={signedIn.visitor.sessionId} />;
  if (me.status === 'ready' && me.data && signedIn) return <Joined catalog={catalog} sessionId={sessionId} uid={signedIn.user.uid} name={me.data.displayName} />;
  // Opened from the link or QR code right after signing in: the batch's live sessions may still be loading.
  if (me.status === 'loading' || (signedIn && !signedIn.live) || (mustJoin && !error)) return <Skeleton lines={6} height={24} />;
  // Not invited through a batch: a public session takes them all the same.
  if (signedIn && !notice && !isInstructor(session)) return <PublicJoin sessionId={sessionId} />;
  return (
    <EmptyState icon={<Radio size={28} />} title={t('live.notOpen')} headingLevel={1}>
      <p>{error ?? t('live.notOpenHint')}</p>
      {isInstructor(session) && (
        <p>
          <Link to={`/live/${sessionId}/present`}>{t('live.presenterView')}</Link> · <Link to={`/live/${sessionId}/results`}>{t('live.toResults')}</Link>
        </p>
      )}
    </EmptyState>
  );
}

/** Signed out: a public session is joined under an alias (anonymously); members of its batches sign in. */
function VisitorJoin({ sessionId }: { sessionId: string }) {
  const { t } = useTranslation();
  usePageTitle(t('visitor.title'));
  const [alias, setAlias] = useState('');
  const [problem, setProblem] = useState<string>();
  const { pending, error, run } = useAction();
  const next = encodeURIComponent(`/live/${sessionId}`);
  const join = () => {
    const name = alias.trim();
    if (!name) return;
    if (isBlocked(name)) return setProblem(t('visitor.aliasBlocked'));
    setProblem(undefined);
    void run(async () => (await import('../../data/visitors')).joinAsVisitor(sessionId, name));
  };
  return (
    <Card as="section" aria-labelledby="visitor-title" className={styles.visitor}>
      <h1 id="visitor-title">
        <Radio size={22} aria-hidden="true" /> {t('visitor.title')}
      </h1>
      <p>{t('visitor.intro')}</p>
      <FormStack
        onSubmit={(e) => {
          e.preventDefault();
          join();
        }}
      >
        <Field label={t('visitor.alias')} hint={t('visitor.aliasHint', { count: MAX_ALIAS_LENGTH })}>
          {(p) => <Input {...p} required maxLength={MAX_ALIAS_LENGTH} autoComplete="nickname" value={alias} onChange={(e) => setAlias(e.target.value)} />}
        </Field>
        <p className={styles.muted}>
          {t('visitor.stored')} <Link to="/privacy">{t('privacy.title')}</Link>
        </p>
        <FormError>{problem ?? error}</FormError>
        <Button type="submit" variant="primary" disabled={pending}>
          {t('visitor.join')}
        </Button>
      </FormStack>
      <p className={styles.muted}>
        {t('visitor.haveAccount')} <Link to={`/account/signin?next=${next}`}>{t('account.signIn')}</Link>
      </p>
    </Card>
  );
}

/** Signed in, but not invited through a batch: a public session can be joined with the profile's name. */
function PublicJoin({ sessionId }: { sessionId: string }) {
  const { t } = useTranslation();
  const session = useSession();
  const live = useLiveSession(sessionId);
  const { pending, error, run } = useAction();
  if (session.status !== 'signedIn' || live.status === 'loading') return <Skeleton lines={4} height={24} />;
  const s = live.status === 'ready' ? live.data : null;
  const uid = session.user.uid;
  if (s?.removed.includes(uid)) {
    return (
      <EmptyState icon={<Radio size={28} />} title={t('visitor.removed')} headingLevel={1}>
        {session.visitor && <LeaveButton />}
      </EmptyState>
    );
  }
  if (!s || !s.public || s.phase === 'ended') {
    return (
      <EmptyState icon={<Radio size={28} />} title={t('live.notOpen')} headingLevel={1}>
        <p>{t('live.notOpenHint')}</p>
        {session.visitor && <LeaveButton />}
      </EmptyState>
    );
  }
  const name = session.visitor?.alias ?? (session.profile?.displayName || session.user.displayName);
  return (
    <Card as="section" aria-labelledby="public-join-title" className={styles.visitor}>
      <h1 id="public-join-title">
        <Radio size={22} aria-hidden="true" /> {s.title}
      </h1>
      <p>{t('visitor.joinAs', { name })}</p>
      <FormError>{error}</FormError>
      <Button variant="primary" disabled={pending} onClick={() => void run(() => joinLiveSession(sessionId, null, name, session.profile?.hideFromLeaderboards ?? false))}>
        {t('visitor.join')}
      </Button>
    </Card>
  );
}

/** A visitor who opened another session's link: they belong to the one they joined. */
function OtherSession({ sessionId }: { sessionId: string }) {
  const { t } = useTranslation();
  return (
    <EmptyState icon={<Radio size={28} />} title={t('visitor.otherSession')} headingLevel={1}>
      <p>
        <Link to={`/live/${sessionId}`}>{t('visitor.backToYours')}</Link>
      </p>
      <LeaveButton />
    </EmptyState>
  );
}

function LeaveButton() {
  const { t } = useTranslation();
  const confirm = useConfirm();
  const toast = useToast();
  const navigate = useNavigate();
  return (
    <Button
      onClick={async () => {
        if (await confirm(t('visitor.leaveConfirm'), { confirmLabel: t('ui.leave'), danger: true })) void leaveAsVisitor().then(() => navigate('/'), () => toast(t('errors.unknown'), 'error'));
      }}
    >
      {t('visitor.leave')}
    </Button>
  );
}

function Joined({ catalog, sessionId, uid, name }: { catalog: Catalog; sessionId: string; uid: string; name: string }) {
  const { t } = useTranslation();
  const live = useLiveSession(sessionId, true, LISTENER_RETRIES);
  useReconnectOnReturn();
  const s = live.status === 'ready' ? live.data : null;
  const entry = useFreshEntry(catalog, s?.contentKey);
  if (live.status === 'loading' || entry.status === 'checking') return <Skeleton lines={6} height={24} />;
  if (!s) return <p role="alert">{t('live.loadError')}</p>;
  if (entry.status === 'missing') return <QuizMissing />;
  return (
    <LiveAv session={s} name={name} host={false}>
      <WithQuiz catalog={catalog} entry={entry.entry} session={s} uid={uid} />
    </LiveAv>
  );
}

function WithQuiz({ catalog, entry, session: s, uid }: { catalog: Catalog; entry: CatalogEntry; session: LiveSession; uid: string }) {
  const { t } = useTranslation();
  // Students play in their language (step 38); bingo cards hold the host's texts, so not there.
  const version = useQuizVersion(catalog, entry);
  const bingo = s.settings.game?.mode === 'bingo';
  const item = useContentItem(catalog, bingo ? entry : version.shown, quizItemSchema);
  const mine = useMyResponses(s.id, uid, LISTENER_RETRIES);
  const score = useMyScore(s.id, uid, LISTENER_RETRIES);
  const results = useLiveResults(s.id, resultsVisible(s), LISTENER_RETRIES);
  const { report, flush } = useItemProgress(s.contentKey, 'quiz');
  useActiveTime((seconds) => report({ addTimeSec: seconds }));
  const finished = s.phase === 'final' || s.phase === 'ended';
  const { loaded: summaryLoaded, summary } = useProgressSummary();
  const answeredCount = mine.status === 'ready' ? Object.keys(mine.data).length : undefined;
  const counted = s.id in summary.game.live;
  const mode = s.settings.game?.mode;
  const team = usesTeams(mode) ? s.teams.find((x) => x.id === s.teamOf[uid]) : undefined;
  const boss = s.game.boss;
  const won = boss ? boss.result === 'won' : !!team && s.phase !== 'lobby' && teamRanks(s.game.scores, s.teams)[team.id] === 1;
  useEffect(() => {
    if (!finished || !summaryLoaded || answeredCount === undefined) return;
    // XP per answer, once per session (the host scores correctness, so there's no bonus for it),
    // and in a team game a bonus for the winning team and the game in the student's record.
    const game = { xp: answeredCount * XP.answer + (won ? XP.win : 0), live: [s.id], ...((team || boss) && mode ? { games: { [s.id]: { m: mode, w: won } } } : {}) };
    report({ completed: true, percent: 100, ...(counted ? {} : { game }) });
    flush();
  }, [finished, summaryLoaded, answeredCount, counted, s.id, report, flush, team, boss, mode, won]);

  if (item.status === 'error') return <p role="alert">{t('live.loadError')}</p>;
  if (item.status !== 'ready' || mine.status === 'loading') return <Skeleton lines={6} height={24} />;
  const responses = mine.status === 'ready' ? mine.data : {};
  const q = questionOf(item.item, s.questionId);
  const myScore = score.status === 'ready' ? score.data : null;
  const shown = results.status === 'ready' ? results.data : {};

  return (
    <MarkdownImages.Provider value={quizImages(item.item)}>
      <div className={styles.student}>
        <h1 className={styles.studentTitle}>
          <Radio size={20} aria-hidden="true" /> {s.title}
        </h1>
        {!bingo && s.phase !== 'ended' && <QuizLanguagePicker {...version} />}
        {team && (
          <p className={styles.myTeam}>
            <Users size={16} aria-hidden="true" /> {t('live.yourTeam')} <TeamTag team={team} />
          </p>
        )}
        {s.phase === 'lobby' && (
          <Card className={styles.waiting}>
            <p className={styles.bigText}>{t('live.youreIn')}</p>
            <p className={styles.muted}>{usesTeams(mode) && !team ? t('live.waitForTeams') : t('live.waitForStart')}</p>
          </Card>
        )}
        {showsBoard(s) ? (
          <StudentBoard session={s} team={team} />
        ) : (
          (s.phase === 'open' || s.phase === 'closed' || s.phase === 'revealed') &&
          q && <StudentQuestion key={q.id} session={s} question={q} response={responses[q.id]} result={shown[q.id]} score={myScore} team={team} uid={uid} />
        )}
        {!finished && (
          <p className={styles.reloadHint}>
            {t('live.notSeeing')}{' '}
            <Button variant="ghost" size="s" onClick={() => window.location.reload()}>
              {t('live.reload')}
            </Button>
          </p>
        )}
        {finished && <StudentFinal session={s} item={item.item} uid={uid} score={myScore} results={shown} team={team} />}
        {s.settings.reactions && s.phase !== 'ended' && <Reactions sessionId={s.id} />}
        {s.settings.qna && <QnaPanel sessionId={s.id} mode="student" uid={uid} canAsk={s.phase !== 'ended'} />}
      </div>
    </MarkdownImages.Provider>
  );
}

function shuffled(ids: string[]): string[] {
  const copy = [...ids];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

function StudentQuestion({
  session: s,
  question,
  response,
  result,
  score,
  team,
  uid,
}: {
  session: LiveSession;
  question: ItemQuestion;
  response?: LiveResponseDoc;
  result?: LiveResult;
  score: LiveScore | null;
  team?: Team;
  uid: string;
}) {
  const { t, i18n } = useTranslation();
  const now = useNow(250);
  const [answer, setAnswer] = useState<Answer>(null);
  const [bet, setBet] = useState<number | null>(null);
  const { pending, error, run } = useAction();
  // Options keep the projector's order; ranking items start shuffled so the order is no hint.
  const order = useMemo(() => (question.type === 'rank' ? shuffled(question.items.map((i) => i.id)) : undefined), [question]);
  const deadline = closesAtLocal(s);
  const timeUp = s.phase !== 'open' || (deadline !== null && now >= deadline);
  const counter = t('quiz.counter', { n: s.questionIndex + 1, total: s.questionIds.length });
  const given = response?.answer ?? null;
  // Confidence bets: first the bet, then the options. Without a bet in the first third of the time, it's 1.
  const betting = !!s.settings.bets && isScorable(question);
  const third = s.questionOpenedAt !== null && s.questionTimeSec !== null ? toLocalTime(s.questionOpenedAt + (s.questionTimeSec * 1000) / 3) : null;
  const myBet = bet ?? (betting && third !== null && now >= third ? 1 : null);

  if (!isAnswerable(question)) return <QuestionView question={question} answer={undefined} label={counter} />;

  // Bingo: the question without options, and the student's card to tap.
  if (s.settings.game?.mode === 'bingo') {
    const myBingo = !!s.game.bingo?.winners.some((w) => w.uid === uid && w.questionId === question.id);
    const right = s.phase === 'revealed' && result?.key ? rightText(question, result.key) : undefined;
    const wasRight = score?.correct[question.id];
    return (
      <>
        <p className={styles.counter}>{counter}</p>
        <h2 className={styles.betQuestion}>
          <InlineMarkdown text={question.title} />
        </h2>
        {question.body && <Markdown source={question.body} />}
        {right !== undefined && (
          <p role="status" className={styles.myPoints}>
            {t('bingo.rightAnswer', { answer: right })} {wasRight !== undefined && <strong>{wasRight ? t('bingo.youGotIt') : t('bingo.youMissed')}</strong>}
          </p>
        )}
        {response && s.phase !== 'revealed' && <p className={styles.muted}>{t('live.lockedIn')}</p>}
        {timeUp && !response && s.phase !== 'revealed' && <p className={styles.muted}>{t('live.timeUp')}</p>}
        <StudentBingo session={s} uid={uid} canTap={!response && !timeUp} myBingo={myBingo} />
      </>
    );
  }

  if (s.phase === 'revealed' && result) {
    const key = result.key ?? undefined;
    const points = score?.points[question.id];
    return (
      <>
        <ReportTarget.Provider value={s.contentKey}>
          <QuestionView question={question} answer={given ?? undefined} order={order} label={counter} feedback={{ key, result: scoreQuestion(question, key, given ?? undefined) }} />
        </ReportTarget.Provider>
        {response?.bet && <p className={styles.muted}>{t('bets.yourBet', { label: t(`bets.levels.${response.bet}`), bet: response.bet })}</p>}
        {score && (
          <p className={styles.myPoints} role="status">
            {points !== undefined && <strong>{t('live.plusPoints', { points: points.toLocaleString(i18n.language) })}</strong>}{' '}
            {t('live.totalRank', { total: score.total.toLocaleString(i18n.language), rank: score.rank })}
          </p>
        )}
        {s.game.board ? (
          <TileResult session={s} />
        ) : s.game.race ? (
          <RaceView session={s} highlight={team?.id} />
        ) : s.game.boss ? (
          <BossView session={s} uid={uid} />
        ) : (
          team && <TeamRoundNote session={s} question={question} team={team} />
        )}
        <h2 className={styles.groupTitle}>{t('live.groupAnswers')}</h2>
        <LiveChart question={question} result={result} />
      </>
    );
  }

  if (response) {
    return (
      <>
        <p className={styles.counter}>{counter}</p>
        <Card className={styles.waiting}>
          <p className={styles.bigText}>
            <CircleCheck size={28} aria-hidden="true" /> {t('live.lockedIn')}
          </p>
          {response.bet && <p>{t('bets.yourBet', { label: t(`bets.levels.${response.bet}`), bet: response.bet })}</p>}
          <p className={styles.muted}>{s.phase === 'open' ? t('live.waitForOthers') : t('live.waitForResults')}</p>
        </Card>
        {team && s.phase === 'open' && <TeamVoteNote session={s} question={question} team={team} />}
      </>
    );
  }

  if (timeUp) {
    return (
      <>
        <p className={styles.counter}>{counter}</p>
        <Card className={styles.waiting}>
          <p className={styles.bigText}>{t('live.timeUp')}</p>
          <p className={styles.muted}>{t('live.noAnswer')}</p>
        </Card>
      </>
    );
  }

  if (betting && myBet === null) {
    return (
      <>
        {deadline !== null && (
          <p className={styles.studentTimer}>
            <span role="timer" className={styles.countdownSmall}>
              {formatCountdown(Math.max(0, deadline - now))}
            </span>
          </p>
        )}
        <p className={styles.counter}>{counter}</p>
        <h2 className={styles.betQuestion}>
          <InlineMarkdown text={question.title} />
        </h2>
        {question.body && <Markdown source={question.body} />}
        <Card as="section" aria-labelledby="bet-title" className={styles.betBox}>
          <h3 id="bet-title">{t('bets.howSure')}</h3>
          <div className={styles.betButtons}>
            {BETS.map((b) => (
              <Button key={b} variant={b === 3 ? 'primary' : 'secondary'} onClick={() => setBet(b)}>
                {t(`bets.levels.${b}`)} ×{b}
              </Button>
            ))}
          </div>
          <p className={styles.muted}>{t('bets.rule')}</p>
        </Card>
      </>
    );
  }

  // A ranking left as shown is an answer too.
  const value = question.type === 'rank' && answer === null ? (order ?? null) : answer;
  return (
    <>
      {deadline !== null && (
        <p className={styles.studentTimer}>
          <span role="timer" className={styles.countdownSmall} data-low={deadline - now < 5000 || undefined}>
            {formatCountdown(Math.max(0, deadline - now))}
          </span>
        </p>
      )}
      <QuestionView question={question} answer={answer ?? undefined} order={order} label={counter} onChange={setAnswer} />
      {betting && myBet !== null && <p className={styles.muted}>{t('bets.yourBet', { label: t(`bets.levels.${myBet}`), bet: myBet })}</p>}
      {team && <TeamVoteNote session={s} question={question} team={team} />}
      <FormError>{error}</FormError>
      <div className={styles.sendRow}>
        <Button
          variant="primary"
          icon={<Send size={18} />}
          disabled={pending || !isAnswered(question, value ?? undefined)}
          onClick={() => {
            if (value !== null) void run(() => sendAnswer(s.id, question.id, value, betting ? (myBet ?? 1) : undefined));
          }}
        >
          {t('live.send')}
        </Button>
      </div>
    </>
  );
}

/** What a vote key stands for, in words: option texts, the typed text or number. */
function voteText(q: ItemQuestion, vote: string, t: (key: string) => string): string {
  const [kind, value = ''] = [vote.slice(0, 1), vote.slice(2)];
  if (kind === 'o' && (q.type === 'single' || q.type === 'multi')) {
    return value
      .split(',')
      .map((id) => q.options.find((o) => o.id === id)?.text ?? id)
      .join(', ');
  }
  if (kind === 'r') return t('live.aRanking');
  return value;
}

/** How the student's team votes on the open question (from the host's counts). */
function TeamVoteNote({ session: s, question, team }: { session: LiveSession; question: ItemQuestion; team: Team }) {
  const { t } = useTranslation();
  const live = useTeamVotes(s.id, team.id);
  const votes = live.status === 'ready' && live.data?.questionId === question.id ? live.data : null;
  if (!votes || !isAnswerable(question)) return null;
  const top = majority(votes);
  return (
    <p className={styles.teamVotes} role="status">
      {t('live.teamAnswered', { answered: votes.answered, members: votes.members })}
      {votes.answered > 0 && <> · {top === null ? t('live.teamTie') : t('live.teamMajority', { answer: voteText(question, top, t) })}</>}
    </p>
  );
}

/** Whether the student's team got the revealed question right. */
function TeamRoundNote({ session: s, question, team }: { session: LiveSession; question: ItemQuestion; team: Team }) {
  const { t, i18n } = useTranslation();
  const round = s.game.rounds[question.id]?.[team.id];
  if (!round) return null;
  return (
    <p className={styles.teamVotes} role="status" data-correct={round.correct || undefined}>
      {round.correct ? <Check size={18} aria-hidden="true" /> : <X size={18} aria-hidden="true" />}{' '}
      {round.correct ? t('live.teamGotIt', { points: round.points.toLocaleString(i18n.language) }) : round.vote === null ? t('live.teamTieWrong') : t('live.teamMissed')}
    </p>
  );
}

function StudentFinal({
  session: s,
  item,
  uid,
  score,
  results,
  team,
}: {
  session: LiveSession;
  item: QuizItem;
  uid: string;
  score: LiveScore | null;
  results: Record<string, LiveResult>;
  team?: Team;
}) {
  const { t, i18n } = useTranslation();
  const teamRank = team ? teamRanks(s.game.scores, s.teams)[team.id] : undefined;
  // The leaderboard after the last scored question.
  const board = [...s.questionIds].reverse().map((id) => results[id]?.leaderboard).find((l) => l);
  const scorable = s.questionIds.some((id) => results[id]?.key);
  // The host's browser saves the history entry right after the final results; the link waits for
  // it. Visitors of a public session get none, and have nothing outside the session to go to.
  const attemptId = `live_${s.id}_${uid}`;
  const saved = useMyAttempts(s.contentKey).attempts.some((a) => a.id === attemptId);
  const session = useSession();
  const visitor = session.status === 'signedIn' && !!session.visitor;
  return (
    <Card as="section" aria-labelledby="final-title" className={styles.waiting}>
      <h2 id="final-title">{s.phase === 'ended' ? t('live.ended') : t('live.finalResults')}</h2>
      {s.game.race && <RaceView session={s} highlight={team?.id} />}
      {s.game.boss && <BossView session={s} uid={uid} />}
      {team && teamRank !== undefined && (
        <p className={styles.bigText}>
          {teamRank === 1 ? t('live.yourTeamWon', { team: team.name }) : t('live.yourTeamRank', { team: team.name, rank: teamRank, points: (s.game.scores[team.id] ?? 0).toLocaleString(i18n.language) })}
        </p>
      )}
      {score && scorable && <p className={styles.bigText}>{t('live.totalRank', { total: score.total.toLocaleString(i18n.language), rank: score.rank })}</p>}
      {s.settings.leaderboard && board && <Leaderboard entries={board} podium highlight={score?.rank} />}
      {!visitor && (
        <p>
          {saved && (
            <>
              <Link to={`/quizzes/attempts/${attemptId}`}>{t('live.reviewAnswers')}</Link>
              {' · '}
            </>
          )}
          <Link to={`/quizzes/${item.id}`}>{t('live.practiseAgain')}</Link>
        </p>
      )}
    </Card>
  );
}

/** Emoji for the projector; the rules allow one every 3 seconds. */
function Reactions({ sessionId }: { sessionId: string }) {
  const { t } = useTranslation();
  const [cooling, setCooling] = useState(false);
  useEffect(() => {
    if (!cooling) return;
    const id = window.setTimeout(() => setCooling(false), 3200);
    return () => window.clearTimeout(id);
  }, [cooling]);
  return (
    <div className={styles.reactionBar} role="group" aria-label={t('live.react')}>
      {REACTIONS.map((emoji) => (
        <button
          key={emoji}
          type="button"
          disabled={cooling}
          aria-label={t('live.sendReaction', { emoji })}
          onClick={() => {
            setCooling(true);
            void sendReaction(sessionId, emoji).catch(() => undefined);
          }}
        >
          {emoji}
        </button>
      ))}
    </div>
  );
}
