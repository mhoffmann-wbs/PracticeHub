import { ArrowLeft, ArrowRight, Check, ClipboardCheck, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router';
import { RequireInstructor } from '../../app/RequireInstructor';
import { usePageTitle } from '../../app/usePageTitle';
import { formatDateTime } from '../../catalog/assignmentText';
import { useMembers } from '../../data/batches';
import { useSession } from '../../data/session';
import { MAX_FEEDBACK, RATINGS, type Rating, type Submission, type Task } from '../../data/taskModel';
import { loadFiles, review, usePeerReviews, useRatings, useSubmission, useSubmissions, useTask } from '../../data/tasks';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';
import { Field, FormError, Input } from '../../ui/Field';
import { Markdown } from '../../ui/Markdown';
import { Skeleton } from '../../ui/Skeleton';
import { useToast } from '../../ui/Toast';
import { useAction } from '../../ui/useAction';
import { useNow } from '../../ui/useNow';
import { fromLocalInput, toLocalInput } from './dates';
import { AnswerView, DueText, RatingTag, TaskTags, taskHref } from './parts';
import { taskRows, type Person } from './rows';
import { ChecksPanel } from './checks';
import { Rounds } from './TaskPage';
import { useAutoChecks } from './useChecks';
import styles from './Tasks.module.css';

export function ReviewPage() {
  const { t } = useTranslation();
  usePageTitle(t('tasks.reviewTitle'));
  const { batchId = '', taskId = '', subId = '' } = useParams();
  return (
    <RequireInstructor>
      <ReviewLoader batchId={batchId} taskId={taskId} subId={subId} />
    </RequireInstructor>
  );
}

function ReviewLoader({ batchId, taskId, subId }: { batchId: string; taskId: string; subId: string }) {
  const { t } = useTranslation();
  const task = useTask(batchId, taskId);
  const sub = useSubmission(batchId, taskId, subId);
  const members = useMembers(batchId);
  if (task.status === 'loading' || sub.status === 'loading' || members.status === 'loading') return <Skeleton lines={8} height={20} />;
  if (task.status === 'error' || !task.data || sub.status === 'error' || members.status === 'error') {
    return <EmptyState icon={<ClipboardCheck size={28} />} title={t('tasks.notFound')} headingLevel={1} />;
  }
  const people = members.data.map((m) => ({ uid: m.uid, name: m.displayName, guest: m.guest }));
  return <Review key={subId} task={task.data} subId={subId} sub={sub.data ?? undefined} people={people} />;
}

function Review({ task, subId, sub, people }: { task: Task; subId: string; sub: Submission | undefined; people: Person[] }) {
  const { t, i18n } = useTranslation();
  const now = useNow(60_000);
  const session = useSession();
  const owner = session.status === 'signedIn' && task.owners.includes(session.user.uid);
  const ratings = useRatings(task);
  const subs = useSubmissions(task);
  const rows = subs.status === 'ready' ? taskRows(task, people, subs.data, ratings.status === 'ready' ? ratings.data : {}, now).filter((r) => !r.guest) : [];
  const at = rows.findIndex((r) => r.id === subId);
  const row = rows[at];
  const prev = at > 0 ? rows[at - 1] : undefined;
  const next = at >= 0 ? rows[at + 1] : undefined;
  const name = task.groups ? (task.groups[subId]?.name ?? subId) : (people.find((p) => p.uid === subId)?.name ?? sub?.name ?? subId);
  const current = ratings.status === 'ready' ? ratings.data[subId] : undefined;
  const auto = useAutoChecks(task, sub ? [sub] : [], owner);
  // The next submission waiting for review, after this one.
  const nextWaiting = [...rows.slice(at + 1), ...rows.slice(0, Math.max(at, 0))].find((r) => r.sub?.status === 'submitted');

  return (
    <>
      <Link to={taskHref(task)} className={styles.back}>
        <ArrowLeft size={16} aria-hidden="true" />
        {task.title}
      </Link>
      <div className={styles.header}>
        <div>
          <h1>{t('tasks.reviewOf', { name })}</h1>
          <span className={styles.meta}>
            <DueText task={task} sub={sub} />
            {row && task.groups && <span>· {row.members.map((m) => m.name).join(', ')}</span>}
          </span>
        </div>
        <TaskTags task={task} sub={sub} now={now} rating={current?.rating} />
      </div>
      <div className={styles.columns}>
        <div className={styles.stack}>
          <details>
            <summary>{t('tasks.prompt')}</summary>
            <Markdown source={task.body} />
          </details>
          <Card as="section" aria-labelledby="answer-title">
            <h2 id="answer-title">{sub && sub.round > 1 ? t('tasks.answerRound', { n: sub.round }) : t('tasks.answer')}</h2>
            {sub?.submittedAt != null ? (
              <>
                <p className={styles.muted}>{t('tasks.submittedBy', { name: sub.name, date: formatDateTime(sub.submittedAt, i18n.language) })}</p>
                <AnswerView text={sub.text} files={sub.files} load={() => loadFiles(sub, sub.round)} />
              </>
            ) : (
              <p className={styles.muted}>{sub?.status === 'reopened' ? t('tasks.waitingForRound') : t('tasks.nothingHandedIn')}</p>
            )}
          </Card>
          <ChecksPanel auto={auto} subId={subId} owner={owner} handedIn={sub?.submittedAt != null} />
          {sub && task.peerReview > 0 && <PeerReviewsOf sub={sub} people={people} />}
          {sub && sub.round > 1 && <Rounds sub={sub} showRating />}
        </div>
        <div className={styles.stack}>
          {owner && ratings.status === 'loading' ? (
            // The form takes the earlier rating as its starting value, so it waits for it.
            <Skeleton lines={6} height={20} />
          ) : owner ? (
            <RateForm task={task} subId={subId} sub={sub} current={current?.rating} nextHref={nextWaiting ? `${taskHref(task)}/review/${nextWaiting.id}` : undefined} />
          ) : (
            <Card>
              <p className={styles.muted}>{t('tasks.notOwner')}</p>
              {current && <RatingTag rating={current.rating} />}
              {sub?.feedback && <p className={styles.feedback}>{sub.feedback}</p>}
            </Card>
          )}
          <nav className={styles.pager} aria-label={t('tasks.otherSubmissions')}>
            {prev ? (
              <Link to={`${taskHref(task)}/review/${prev.id}`}>
                <ArrowLeft size={14} aria-hidden="true" /> {prev.name}
              </Link>
            ) : (
              <span />
            )}
            {next && (
              <Link to={`${taskHref(task)}/review/${next.id}`}>
                {next.name} <ArrowRight size={14} aria-hidden="true" />
              </Link>
            )}
          </nav>
        </div>
      </div>
    </>
  );
}

function RateForm({ task, subId, sub, current, nextHref }: { task: Task; subId: string; sub: Submission | undefined; current: Rating | undefined; nextHref: string | undefined }) {
  const { t } = useTranslation();
  const toast = useToast();
  const navigate = useNavigate();
  const action = useAction();
  const [rating, setRating] = useState<Rating | undefined>(current ?? (sub?.submittedAt == null ? 'missing' : undefined));
  const [feedback, setFeedback] = useState(sub?.status === 'reopened' ? '' : (sub?.feedback ?? ''));
  const [due, setDue] = useState(() => toLocalInput(Date.now() + 2 * 86_400_000));
  const [problem, setProblem] = useState<string>();

  const save = async (sendBack: boolean) => {
    setProblem(undefined);
    if (!rating) return setProblem(t('tasks.pickRating'));
    const dueAt = due ? fromLocalInput(due) : null;
    if (sendBack && dueAt !== null && Number.isNaN(dueAt)) return setProblem(t('tasks.badDate'));
    const done = await action.run(() => review(task, subId, sub, rating, feedback, sendBack ? { dueAt } : null));
    if (!done.ok) return;
    toast(sendBack ? t('tasks.sentBackDone') : t('tasks.ratedDone'));
    if (nextHref) void navigate(nextHref);
  };

  return (
    <Card as="section" aria-labelledby="rate-title">
      <h2 id="rate-title">{t('tasks.rate')}</h2>
      <div className={styles.stack}>
        <fieldset className={styles.ratings}>
          <legend>{t('tasks.ratingLabel')}</legend>
          {RATINGS.map((r) => (
            <label key={r} className={styles.rating}>
              <input type="radio" name="rating" value={r} checked={rating === r} onChange={() => setRating(r)} />
              {t(`tasks.ratings.${r}`)}
            </label>
          ))}
        </fieldset>
        <p className={styles.muted}>{task.showRating ? t('tasks.ratingShown') : t('tasks.ratingHidden')}</p>
        <div className={styles.stack}>
          <label htmlFor="feedback">
            <strong>{t('tasks.feedback')}</strong>
          </label>
          <textarea id="feedback" className={styles.textarea} value={feedback} maxLength={MAX_FEEDBACK} onChange={(e) => setFeedback(e.target.value)} />
        </div>
        {problem && <p role="alert">{problem}</p>}
        <FormError>{action.error}</FormError>
        <div className={styles.actions}>
          <Button variant="primary" icon={<Check size={16} />} disabled={action.pending} onClick={() => void save(false)}>
            {t('tasks.saveRating')}
          </Button>
        </div>
        <hr />
        <Field label={t('tasks.newDue')} hint={t('tasks.newDueHint')}>
          {(p) => <Input {...p} type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} />}
        </Field>
        <div className={styles.actions}>
          <Button icon={<Undo2 size={16} />} disabled={action.pending || task.status !== 'published'} onClick={() => void save(true)}>
            {t('tasks.sendBack')}
          </Button>
        </div>
      </div>
    </Card>
  );
}

function PeerReviewsOf({ sub, people }: { sub: Submission; people: Person[] }) {
  const { t } = useTranslation();
  const reviews = usePeerReviews(sub);
  if (reviews.status !== 'ready') return null;
  return (
    <Card as="section" aria-labelledby="peer-reviews-title">
      <h2 id="peer-reviews-title">{t('tasks.peerFeedback')}</h2>
      {reviews.data.length === 0 ? (
        <p className={styles.muted}>{t('tasks.noPeerReviews')}</p>
      ) : (
        <ul className={styles.list}>
          {reviews.data.map((r) => (
            <li key={r.reviewer}>
              <strong>{people.find((p) => p.uid === r.reviewer)?.name ?? r.reviewer}</strong>
              <p className={styles.feedback}>{r.comment}</p>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
