import { ClipboardPen } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { usePageTitle } from '../../app/usePageTitle';
import { formatDateTime } from '../../catalog/assignmentText';
import { useAllBatches } from '../../data/batches';
import { useSession } from '../../data/session';
import { waitingForReview } from '../../data/taskModel';
import { useAllTasks, usePendingSubmissions } from '../../data/tasks';
import { Card } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';
import { Skeleton } from '../../ui/Skeleton';
import { useNow } from '../../ui/useNow';
import { TaskTags, taskHref } from '../tasks/parts';
import styles from '../tasks/Tasks.module.css';

/** Instructors: submissions to the assignments they review, waiting for a rating. */
export function ReviewsPage() {
  const { t, i18n } = useTranslation();
  usePageTitle(t('reviews.title'));
  const session = useSession();
  const uid = session.status === 'signedIn' ? session.user.uid : '';
  const now = useNow(60_000);
  const tasks = useAllTasks();
  const pending = usePendingSubmissions();
  const batches = useAllBatches();
  const batchName = (id: string) => (batches.status === 'ready' ? (batches.data.find((b) => b.id === id)?.name ?? id) : '');
  const owned = new Map(tasks.status === 'ready' ? tasks.data.filter((x) => x.owners.includes(uid) && x.status !== 'draft').map((x) => [`${x.batchId}/${x.id}`, x]) : []);
  const subs = pending.status === 'ready' ? waitingForReview(pending.data).filter((s) => owned.has(`${s.batchId}/${s.taskId}`)) : [];

  return (
    <>
      <h1>{t('reviews.title')}</h1>
      <p className={styles.muted}>{t('reviews.intro')}</p>
      {tasks.status === 'loading' || pending.status === 'loading' ? (
        <Skeleton lines={4} height={20} />
      ) : tasks.status === 'error' || pending.status === 'error' ? (
        <p role="alert">{t('errors.unknown')}</p>
      ) : !subs.length ? (
        <EmptyState icon={<ClipboardPen size={28} />} title={t('tasks.nothingToReview')} />
      ) : (
        <ul className={styles.list} aria-label={t('reviews.title')}>
          {subs.map((s) => {
            const task = owned.get(`${s.batchId}/${s.taskId}`)!;
            const who = task.groups ? (task.groups[s.id]?.name ?? s.id) : s.name;
            return (
              <li key={`${s.batchId}/${s.taskId}/${s.id}`}>
                <Card className={styles.item}>
                  <div>
                    <h2>
                      <Link to={`${taskHref(task)}/review/${s.id}`}>{t('tasks.reviewItem', { who, title: task.title })}</Link>
                    </h2>
                    <span className={styles.meta}>
                      <span>{batchName(s.batchId)}</span>
                      {s.submittedAt !== null && <span>· {t('tasks.submittedAt', { date: formatDateTime(s.submittedAt, i18n.language) })}</span>}
                      {s.round > 1 && <span>· {t('tasks.round', { n: s.round })}</span>}
                    </span>
                  </div>
                  <TaskTags task={task} sub={s} now={now} />
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
