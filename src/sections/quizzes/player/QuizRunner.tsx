import { ArrowLeft, ArrowRight, Check, RotateCcw, Timer, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { Answer, QuizItem, QuizKey } from '../../../content/quiz/model';
import { isAnswerable, isScorable } from '../../../content/quiz/model';
import type { QuestionStats as Stats } from '../../../content/quiz/results';
import { isAnswered, scoreQuestion, scoreQuiz, type QuizResult } from '../../../content/quiz/scoring';
import { Button } from '../../../ui/Button';
import { Card } from '../../../ui/Card';
import { formatCountdown } from '../../../catalog/assignmentText';
import { useConfirm } from '../../../ui/Confirm';
import { Markdown } from '../../../ui/Markdown';
import { ProgressBar } from '../../../ui/Progress';
import { useToast } from '../../../ui/Toast';
import { useNow } from '../../../ui/useNow';
import { QuestionStats } from '../QuestionStats';
import { QuestionView } from './QuestionView';
import { loadAttemptState, newAttemptState, saveAttemptState, type AttemptState, type Feedback, type LoadedQuiz } from './session';
import styles from './Player.module.css';

export interface Submission {
  state: AttemptState;
  item: QuizItem;
  result: QuizResult;
  key: QuizKey;
}

export interface QuizRunnerProps {
  quiz: LoadedQuiz;
  /** Title, description and tags; shown on the start and result pages (playing shows only the title). */
  header?: ReactNode;
  /** Shown on the start page, e.g. earlier results. */
  history?: ReactNode;
  /** Called whenever the number of answered questions changes. */
  onProgress?: (answered: number, answerable: number) => void;
  /** Saves the attempt (Firestore or browser); errors keep the student on the last question. */
  onSubmit: (submission: Submission) => Promise<void> | void;
  /** Started without an open attempt in this browser (progress from elsewhere): offer to discard it too. */
  started?: boolean;
  /** After the open attempt was discarded, e.g. to reset the progress so it leaves "Continue". */
  onDiscard?: () => void;
}

type Phase = { name: 'start' } | { name: 'play'; state: AttemptState } | { name: 'result'; submission: Submission };

/** Start page → one question per page → result with review. */
export function QuizRunner({ quiz, header, history, onProgress, onSubmit, started, onDiscard }: QuizRunnerProps) {
  const [phase, setPhase] = useState<Phase>({ name: 'start' });
  // Bumped when the open attempt is discarded, so the start page reads the saved attempt again.
  const [, setDiscarded] = useState(0);
  const [key, setKey] = useState<QuizKey>();
  const ensureKey = useCallback(async () => {
    if (key) return key;
    const loaded = await quiz.loadKey();
    setKey(loaded);
    return loaded;
  }, [key, quiz]);

  const start = (feedback: Feedback, onlyIds?: string[]) => {
    const state = newAttemptState(quiz.item, feedback, onlyIds);
    saveAttemptState(quiz, state);
    setPhase({ name: 'play', state });
  };

  if (phase.name === 'start') {
    return (
      <>
        {header}
        <StartPage
          quiz={quiz}
          history={history}
          saved={loadAttemptState(quiz)}
          started={started}
          onStart={start}
          onContinue={(state) => setPhase({ name: 'play', state })}
          onDiscard={() => {
            saveAttemptState(quiz, undefined);
            onDiscard?.();
            setDiscarded((n) => n + 1);
          }}
        />
      </>
    );
  }
  if (phase.name === 'result') {
    return (
      <>
        {header}
        <ResultPage
          quiz={quiz}
          submission={phase.submission}
          onRetry={(onlyIds) => start(phase.submission.state.feedback, onlyIds)}
          onBack={() => setPhase({ name: 'start' })}
        />
      </>
    );
  }
  return (
    <Play
      title={quiz.item.title}
      onLeave={() => setPhase({ name: 'start' })}
      quiz={quiz}
      initial={phase.state}
      ensureKey={ensureKey}
      keyLoaded={key}
      onProgress={onProgress}
      onSubmit={async (state) => {
        const k = await ensureKey();
        const item = subset(quiz.item, state.questionIds);
        const submission = { state, item, result: scoreQuiz(item, k, state.answers as Record<string, Answer>), key: k };
        await onSubmit(submission);
        saveAttemptState(quiz, undefined);
        setPhase({ name: 'result', submission });
      }}
    />
  );
}

export const subset = (item: QuizItem, ids: string[]): QuizItem => ({ ...item, questions: ids.flatMap((id) => item.questions.find((q) => q.id === id) ?? []) });

interface StartPageProps {
  quiz: LoadedQuiz;
  history?: ReactNode;
  saved?: AttemptState;
  started?: boolean;
  onStart: (f: Feedback) => void;
  onContinue: (s: AttemptState) => void;
  onDiscard: () => void;
}

function StartPage({ quiz, history, saved, started, onStart, onContinue, onDiscard }: StartPageProps) {
  const { t } = useTranslation();
  const confirm = useConfirm();
  const [feedback, setFeedback] = useState<Feedback>(saved?.feedback ?? 'each');
  const answerable = quiz.item.questions.filter(isAnswerable).length;
  return (
    <div className={styles.start}>
      {quiz.item.intro && <Markdown source={quiz.item.intro} />}
      <p className={styles.meta}>
        {t('quiz.questionCount', { count: answerable })} · {t('quiz.minutes', { count: Math.max(1, Math.round(answerable * 0.5)) })}
        {quiz.item.passPercent !== undefined && ` · ${t('quiz.passAt', { percent: quiz.item.passPercent })}`}
      </p>
      <fieldset className={styles.feedbackChoice}>
        <legend>{t('quiz.feedbackLegend')}</legend>
        {(['each', 'end'] as const).map((f) => (
          <label key={f}>
            <input type="radio" name="feedback" value={f} checked={feedback === f} onChange={() => setFeedback(f)} />
            <span>
              <strong>{t(`quiz.feedback.${f}`)}</strong>
              <span className={styles.muted}>{t(`quiz.feedback.${f}Hint`)}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <div className={styles.actions}>
        {saved ? (
          <>
            <Button variant="primary" onClick={() => onContinue(saved)}>
              {t('quiz.continue', { n: saved.index + 1, total: saved.questionIds.length })}
            </Button>
            <Button onClick={() => onStart(feedback)}>{t('quiz.startOver')}</Button>
          </>
        ) : (
          <Button variant="primary" icon={<ArrowRight size={18} />} onClick={() => onStart(feedback)}>
            {t('quiz.start')}
          </Button>
        )}
        {(saved || started) && (
          <Button
            variant="ghost"
            icon={<X size={18} />}
            onClick={async () => {
              if (await confirm(t('quiz.discardConfirm'), { confirmLabel: t('quiz.discard'), danger: true })) onDiscard();
            }}
          >
            {t('quiz.discard')}
          </Button>
        )}
      </div>
      {history}
    </div>
  );
}

interface PlayProps {
  title: string;
  /** Back to the start page; the attempt stays saved and can be continued. */
  onLeave: () => void;
  leaveLabel?: string;
  /** Timed quizzes: when time runs out; the attempt is then submitted as it is. */
  deadline?: number;
  quiz: LoadedQuiz;
  initial: AttemptState;
  ensureKey: () => Promise<QuizKey>;
  keyLoaded?: QuizKey;
  onProgress?: (answered: number, answerable: number) => void;
  onSubmit: (state: AttemptState) => Promise<void>;
}

export function Play({ title, onLeave, leaveLabel, deadline, quiz, initial, ensureKey, keyLoaded, onProgress, onSubmit }: PlayProps) {
  const { t } = useTranslation();
  const confirm = useConfirm();
  const toast = useToast();
  const [state, setState] = useState(initial);
  const [busy, setBusy] = useState(false);
  const questions = useMemo(() => subset(quiz.item, state.questionIds).questions, [quiz.item, state.questionIds]);
  const question = questions[state.index]!;
  const answer = state.answers[question.id] as Answer | undefined;
  const checked = state.checked.includes(question.id);
  const isLast = state.index === questions.length - 1;
  const answerable = questions.filter(isAnswerable);
  const answeredCount = answerable.filter((q) => isAnswered(q, state.answers[q.id] as Answer)).length;

  const update = useCallback(
    (next: AttemptState) => {
      setState(next);
      saveAttemptState(quiz, next);
    },
    [quiz],
  );

  useEffect(() => {
    onProgress?.(answeredCount, answerable.length);
  }, [answeredCount, answerable.length, onProgress]);

  const go = useCallback((index: number) => update({ ...state, index: Math.max(0, Math.min(questions.length - 1, index)) }), [state, questions.length, update]);

  const check = async () => {
    setBusy(true);
    try {
      await ensureKey();
      update({ ...state, checked: [...state.checked, question.id] });
    } catch {
      toast(t('quiz.keyError'), 'error');
    } finally {
      setBusy(false);
    }
  };

  // The automatic submission at the deadline runs from a timer, so it reads the latest state here.
  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
  });
  const submitting = useRef(false);

  const submit = async (auto = false) => {
    const unanswered = answerable.length - answeredCount;
    if (submitting.current || (!auto && unanswered > 0 && !(await confirm(t('quiz.confirmSubmit', { count: unanswered }), { confirmLabel: t('quiz.submit') })))) return;
    submitting.current = true;
    setBusy(true);
    try {
      await onSubmit(latest.current);
    } catch {
      toast(t('quiz.submitError'), 'error');
      submitting.current = false;
      setBusy(false);
    }
  };

  useEffect(() => {
    if (deadline === undefined) return;
    const id = window.setTimeout(() => void submit(true), Math.max(0, deadline - Date.now()));
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deadline]);

  // Each mode: answer → Check → Next (or Skip without an answer). End mode: answer → Next … → Submit.
  const needsCheck = state.feedback === 'each' && isAnswerable(question) && !checked && isAnswered(question, answer);
  const primary = needsCheck
    ? { label: t('quiz.check'), icon: <Check size={18} />, action: () => void check(), disabled: false }
    : isLast
      ? { label: t('quiz.submit'), icon: <Check size={18} />, action: () => void submit(), disabled: false }
      : {
          label: isAnswerable(question) && !checked && !isAnswered(question, answer) ? t('quiz.skip') : t('quiz.next'),
          icon: <ArrowRight size={18} />,
          action: () => go(state.index + 1),
          disabled: false,
        };

  // Keyboard: 1–9 pick an option, Enter for the main button, arrows to move between questions.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest('input, textarea, select') || e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^[1-9]$/.test(e.key) && (question.type === 'single' || question.type === 'multi') && !checked) {
        const ids = state.order[question.id] ?? question.options.map((o) => o.id);
        const id = ids[Number(e.key) - 1];
        if (!id) return;
        if (question.type === 'single') update({ ...state, answers: { ...state.answers, [question.id]: id } });
        else {
          const current = new Set(Array.isArray(answer) ? answer : []);
          if (current.has(id)) current.delete(id);
          else current.add(id);
          update({ ...state, answers: { ...state.answers, [question.id]: question.options.filter((o) => current.has(o.id)).map((o) => o.id) } });
        }
      } else if (e.key === 'Enter' && !busy && !primary.disabled && !target.closest('button')) primary.action();
      else if (e.key === 'ArrowRight' && !needsCheck && !isLast) go(state.index + 1);
      else if (e.key === 'ArrowLeft') go(state.index - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const feedback = checked && keyLoaded ? { key: keyLoaded.questions[question.id], result: scoreQuestion(question, keyLoaded.questions[question.id], answer) } : undefined;

  return (
    <div className={styles.play}>
      <div className={styles.playHeader}>
        <button type="button" className={styles.leave} onClick={onLeave}>
          <ArrowLeft size={16} aria-hidden="true" />
          {leaveLabel ?? t('quiz.pause')}
        </button>
        <h1 className={styles.playTitle}>{title}</h1>
        {deadline !== undefined && <TimeLeft deadline={deadline} />}
      </div>
      <ProgressBar value={((state.index + 1) / questions.length) * 100} label={t('quiz.progressLabel')} />
      <QuestionView
        key={question.id}
        question={question}
        answer={answer}
        order={state.order[question.id]}
        feedback={feedback}
        label={t('quiz.counter', { n: state.index + 1, total: questions.length })}
        onChange={(a) => update({ ...state, answers: { ...state.answers, [question.id]: a } })}
      />
      <div className={styles.nav}>
        <Button icon={<ArrowLeft size={18} />} onClick={() => go(state.index - 1)} disabled={state.index === 0}>
          {t('quiz.back')}
        </Button>
        <span className={styles.muted}>{t('quiz.answeredCount', { answered: answeredCount, total: answerable.length })}</span>
        <Button variant="primary" icon={primary.icon} onClick={primary.action} disabled={busy || primary.disabled}>
          {primary.label}
        </Button>
      </div>
    </div>
  );
}

function TimeLeft({ deadline }: { deadline: number }) {
  const { t } = useTranslation();
  const left = deadline - useNow();
  return (
    <p className={styles.timeLeft} data-low={left < 60_000 || undefined}>
      <Timer size={16} aria-hidden="true" />
      {t('timed.timeLeft')} <span role="timer">{formatCountdown(left)}</span>
    </p>
  );
}

function ResultPage({ quiz, submission, onRetry, onBack }: { quiz: LoadedQuiz; submission: Submission; onRetry: (onlyIds?: string[]) => void; onBack: () => void }) {
  const { t } = useTranslation();
  const { result, item, state, key } = submission;
  const wrong = item.questions.filter((q) => isScorable(q) && !result.results[q.id]?.correct).map((q) => q.id);
  const pass = quiz.item.passPercent;
  return (
    <div className={styles.result}>
      <Card className={styles.scoreCard}>
        {result.percent === null ? (
          <p className={styles.score}>{t('quiz.surveyDone')}</p>
        ) : (
          <>
            <p className={styles.score}>{t('quiz.score', { points: result.points, max: result.maxPoints })}</p>
            <ProgressBar value={result.percent} label={t('quiz.scoreLabel')} />
            <p className={styles.muted}>
              {t('quiz.percent', { percent: result.percent })}
              {pass !== undefined && ` · ${result.percent >= pass ? t('quiz.passed') : t('quiz.notPassed', { percent: pass })}`}
            </p>
          </>
        )}
        <div className={styles.actions}>
          {wrong.length > 0 && (
            <Button variant="primary" icon={<RotateCcw size={18} />} onClick={() => onRetry(wrong)}>
              {t('quiz.retryWrong', { count: wrong.length })}
            </Button>
          )}
          <Button icon={<RotateCcw size={18} />} onClick={() => onRetry()}>
            {t('quiz.retryAll')}
          </Button>
          <Button variant="ghost" onClick={onBack}>
            {t('quiz.backToStart')}
          </Button>
        </div>
      </Card>
      <h2>{t('quiz.review')}</h2>
      <Review item={item} answers={state.answers as Record<string, Answer>} order={state.order} keyData={key} />
    </div>
  );
}

/** Every question with the given answer, what was right and the explanation; optionally how the batch answered. */
export function Review({
  item,
  answers,
  order,
  keyData,
  stats,
  notes,
}: {
  item: QuizItem;
  answers: Record<string, Answer>;
  order?: Record<string, string[]>;
  keyData: QuizKey;
  stats?: { students: number; questions: Record<string, Stats> };
  /** A line under a question (e.g. the confidence bet in a live quiz). */
  notes?: Record<string, string>;
}) {
  const { t } = useTranslation();
  return (
    <ol className={styles.review}>
      {item.questions
        .filter(isAnswerable)
        .map((q, i) => (
          <li key={q.id}>
            <QuestionView
              compact
              question={q}
              answer={answers[q.id]}
              order={order?.[q.id]}
              label={t('quiz.counter', { n: i + 1, total: item.questions.filter(isAnswerable).length })}
              feedback={{ key: keyData.questions[q.id], result: scoreQuestion(q, keyData.questions[q.id], answers[q.id]) }}
            />
            {notes?.[q.id] && <p className={styles.reviewNote}>{notes[q.id]}</p>}
            {stats && <QuestionStats question={q} stats={stats.questions[q.id]} students={stats.students} />}
          </li>
        ))}
    </ol>
  );
}
