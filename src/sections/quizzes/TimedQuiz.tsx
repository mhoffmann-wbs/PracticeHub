import { ArrowRight, Timer } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { formatCountdown, formatDateTime } from '../../catalog/assignmentText';
import type { Answer, QuizItem, QuizKey } from '../../content/quiz/model';
import { scoreQuiz } from '../../content/quiz/scoring';
import { deadlineOf, resultsReleased, timedStatus, type TimedAssignment } from '../../data/assignmentModel';
import { saveTimedAttempt, useMyAttempts } from '../../data/attempts';
import { toAppError } from '../../data/errors';
import { useSession } from '../../data/session';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Markdown } from '../../ui/Markdown';
import { ProgressBar } from '../../ui/Progress';
import { useNow } from '../../ui/useNow';
import { AttemptList } from './AttemptList';
import { Play, Review, subset } from './player/QuizRunner';
import { loadAttemptState, newAttemptState, saveAttemptState, type AttemptState, type LoadedQuiz } from './player/session';
import styles from './Quizzes.module.css';

export interface TimedQuizProps {
  /** The quiz in the language played; its ids are those of the shared version (step 38). */
  item: QuizItem;
  loadKey: () => Promise<QuizKey>;
  assignment: TimedAssignment;
  header: ReactNode;
  /** Marks the quiz done in the student's progress. */
  onDone: () => void;
}

type Phase =
  | { name: 'info' }
  | { name: 'play'; state: AttemptState }
  | { name: 'done'; answers: Record<string, Answer>; key: QuizKey; points: number; maxPoints: number; percent: number | null }
  /** The rules refused the submission: the time was over. */
  | { name: 'refused' };

/**
 * A quiz shared with the batch as a timed quiz: countdown before it opens, a timer once started,
 * automatic submission at time-out, and results only when the assignment releases them.
 */
export function TimedQuiz({ item, loadKey, assignment, header, onDone }: TimedQuizProps) {
  const { t, i18n } = useTranslation();
  const session = useSession();
  const now = useNow();
  // Its own saved attempt, apart from self-paced practice of the same quiz.
  const quiz: LoadedQuiz = useMemo(
    () => ({ contentKey: `timed:${assignment.id}`, kind: 'catalog', item, loadKey }),
    [assignment.id, item, loadKey],
  );
  const [phase, setPhase] = useState<Phase>({ name: 'info' });
  const saved = useMemo(() => (phase.name === 'info' ? loadAttemptState(quiz) : undefined), [phase, quiz]);
  const { attempts } = useMyAttempts(assignment.contentKey);
  const mine = attempts.filter((a) => a.assignmentId === assignment.id && a.batchId === assignment.batchId);
  const status = timedStatus(assignment, now);
  const used = assignment.singleAttempt && mine.length > 0;
  const batch = session.status === 'signedIn' ? session.batches.find((b) => b.id === assignment.batchId)?.name : undefined;

  const submit = async (state: AttemptState) => {
    const key = await quiz.loadKey();
    const played = subset(item, state.questionIds);
    const answers = state.answers as Record<string, Answer>;
    const result = scoreQuiz(played, key, answers);
    try {
      await saveTimedAttempt(assignment, {
        contentKey: assignment.contentKey,
        title: item.title,
        startedAt: new Date(state.startedAt),
        answers: state.answers,
        results: result.results,
        points: result.points,
        maxPoints: result.maxPoints,
        percent: result.percent,
        answered: result.answered,
        answerable: result.answerable,
      });
    } catch (err) {
      if (toAppError(err).key !== 'permissionDenied') throw err;
      saveAttemptState(quiz, undefined);
      setPhase({ name: 'refused' });
      return;
    }
    saveAttemptState(quiz, undefined);
    onDone();
    setPhase({ name: 'done', answers, key, points: result.points, maxPoints: result.maxPoints, percent: result.percent });
  };

  // Came back after the time ran out (tab closed, device asleep): submit what was saved.
  const lateSubmit = useRef(false);
  const [lateError, setLateError] = useState(false);
  const overdue = saved !== undefined && now >= deadlineOf(assignment, saved.startedAt);
  useEffect(() => {
    if (!overdue || !saved || lateSubmit.current) return;
    lateSubmit.current = true;
    submit(saved).catch(() => setLateError(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [overdue]);

  if (phase.name === 'play') {
    return (
      <Play
        title={item.title}
        leaveLabel={t('timed.leave')}
        deadline={deadlineOf(assignment, phase.state.startedAt)}
        onLeave={() => setPhase({ name: 'info' })}
        quiz={quiz}
        initial={phase.state}
        ensureKey={quiz.loadKey}
        onSubmit={submit}
      />
    );
  }

  const released = resultsReleased(assignment, now);
  const pendingText = assignment.releaseResults === 'manual' ? t('timed.pendingManual') : t('timed.pendingAfterClose', { date: formatDateTime(assignment.closesAt, i18n.language) });

  return (
    <>
      {header}
      <Card as="section" className={styles.timedCard} aria-labelledby="timed-title">
        <h2 id="timed-title">
          <Timer size={20} aria-hidden="true" /> {batch ? t('timed.titleFor', { batch }) : t('timed.title')}
        </h2>
        <dl className={styles.facts}>
          <dt>{t('timed.window')}</dt>
          <dd>
            {formatDateTime(assignment.opensAt, i18n.language)} – {formatDateTime(assignment.closesAt, i18n.language)}
          </dd>
          <dt>{t('timed.timeLimit')}</dt>
          <dd>{assignment.durationMin ? t('timed.duration', { count: assignment.durationMin }) : t('timed.untilClose')}</dd>
          <dt>{t('timed.attempts')}</dt>
          <dd>{assignment.singleAttempt ? t('timed.oneAttempt') : t('timed.severalAttempts')}</dd>
          <dt>{t('timed.results')}</dt>
          <dd>{t(`timed.release.${assignment.releaseResults}`)}</dd>
        </dl>

        {phase.name === 'done' &&
          (released ? (
            <>
              <p className={styles.countdown}>{phase.percent === null ? t('quiz.surveyDone') : t('quiz.score', { points: phase.points, max: phase.maxPoints })}</p>
              {phase.percent !== null && <ProgressBar value={phase.percent} label={t('quiz.scoreLabel')} />}
            </>
          ) : (
            <p role="status">
              <strong>{t('timed.submitted')}</strong> {pendingText}
            </p>
          ))}
        {phase.name === 'refused' && <p role="alert">{t('timed.refused')}</p>}

        {phase.name === 'info' && overdue && (
          <p role="status">
            {lateError ? t('quiz.submitError') : t('timed.submitting')}{' '}
            {lateError && saved && (
              <Button size="s" onClick={() => void submit(saved).then(() => setLateError(false), () => undefined)}>
                {t('quiz.submit')}
              </Button>
            )}
          </p>
        )}
        {phase.name === 'info' && !overdue && status === 'upcoming' && (
          <p>
            {t('timed.opensIn')} <span role="timer" className={styles.countdown}>{formatCountdown(assignment.opensAt - now)}</span>
          </p>
        )}
        {phase.name === 'info' && !overdue && status === 'open' && saved && (
          <>
            <p>
              {t('timed.timeLeft')} <span role="timer" className={styles.countdown}>{formatCountdown(deadlineOf(assignment, saved.startedAt) - now)}</span>
            </p>
            <Button variant="primary" icon={<ArrowRight size={18} />} onClick={() => setPhase({ name: 'play', state: saved })}>
              {t('timed.continue')}
            </Button>
          </>
        )}
        {phase.name === 'info' && !overdue && status === 'open' && !saved && !used && (
          <>
            <p className={styles.muted}>{t('timed.startHint')}</p>
            <Button
              variant="primary"
              icon={<ArrowRight size={18} />}
              onClick={() => {
                const state = newAttemptState(item, 'end');
                saveAttemptState(quiz, state);
                setPhase({ name: 'play', state });
              }}
            >
              {t('timed.start')}
            </Button>
          </>
        )}
        {phase.name === 'info' && !overdue && status === 'open' && !saved && used && <p>{t('timed.alreadySubmitted')}</p>}
        {phase.name === 'info' && !overdue && status === 'closed' && <p>{t('timed.closed')}</p>}
      </Card>

      {phase.name === 'done' && released && (
        <>
          <h2>{t('quiz.review')}</h2>
          <Review item={item} answers={phase.answers} keyData={phase.key} />
        </>
      )}
      {phase.name === 'info' && item.intro && <Markdown source={item.intro} />}
      <AttemptList attempts={mine} title={t('timed.yourSubmissions')} />
    </>
  );
}
