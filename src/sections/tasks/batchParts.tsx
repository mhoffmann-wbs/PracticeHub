import { ClipboardCheck, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import type { BatchParts } from '../../app/dashboard';
import { submissionIdFor, type Task } from '../../data/taskModel';
import { useAllTasks, useRatingsOf, useSubmissionsOf } from '../../data/tasks';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Skeleton } from '../../ui/Skeleton';
import { DueText, RatingTag, taskHref } from './parts';
import styles from './Tasks.module.css';

// Assignments on the batch pages (Section.batchParts): the batch's assignments with how many
// handed in and wait for review, and each student's status and rating.

function BatchPanel({ batchId }: { batchId: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const tasks = useAllTasks(batchId);
  const shown = tasks.status === 'ready' ? tasks.data.filter((x) => x.status !== 'archived').sort((a, b) => b.createdAt - a.createdAt) : [];
  const subs = useSubmissionsOf(shown);
  return (
    <Card as="section" aria-labelledby="batch-tasks-title">
      <div className={styles.item}>
        <h2 id="batch-tasks-title">
          <ClipboardCheck size={20} aria-hidden="true" /> {t('tasks.title')}
        </h2>
        <Button size="s" icon={<Plus size={14} />} onClick={() => void navigate(`/assignments/new?batch=${batchId}`)}>
          {t('tasks.new')}
        </Button>
      </div>
      {tasks.status === 'loading' || subs.status === 'loading' ? (
        <Skeleton lines={3} />
      ) : shown.length === 0 ? (
        <p className={styles.muted}>{t('tasks.noneInBatch')}</p>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>{t('tasks.form.title')}</th>
                <th>{t('tasks.form.due')}</th>
                <th>{t('tasks.handedInCol')}</th>
                <th>{t('tasks.waiting')}</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((x) => {
                const mine = subs.status === 'ready' ? subs.data.filter((s) => s.taskId === x.id) : [];
                return (
                  <tr key={x.id}>
                    <td>
                      <Link to={taskHref(x)}>{x.title}</Link>
                      {x.status === 'draft' && <span className={styles.muted}> · {t('tasks.status.draft')}</span>}
                      {x.optional && <span className={styles.muted}> · {t('tasks.optional')}</span>}
                    </td>
                    <td>
                      <DueText task={x} />
                    </td>
                    <td>{mine.filter((s) => s.submittedAt !== null).length}</td>
                    <td>{mine.filter((s) => s.status === 'submitted').length || '–'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

function StudentPanel({ batchId, uid }: { batchId: string; uid: string }) {
  const { t } = useTranslation();
  const tasks = useAllTasks(batchId);
  const theirs: Task[] = tasks.status === 'ready' ? tasks.data.filter((x) => x.status !== 'draft' && submissionIdFor(x, uid) !== undefined).sort((a, b) => b.createdAt - a.createdAt) : [];
  const subs = useSubmissionsOf(theirs);
  const ratings = useRatingsOf(theirs);
  if (tasks.status === 'ready' && theirs.length === 0) return null;
  return (
    <Card as="section" aria-labelledby="student-tasks-title">
      <h2 id="student-tasks-title">{t('tasks.title')}</h2>
      {subs.status !== 'ready' || ratings.status !== 'ready' ? (
        <Skeleton lines={3} />
      ) : (
        <ul className={styles.list}>
          {theirs.map((x) => {
            const subId = submissionIdFor(x, uid)!;
            const sub = subs.data.find((s) => s.taskId === x.id && s.id === subId);
            const rating = ratings.data[x.id]?.[subId]?.rating;
            return (
              <li key={x.id} className={styles.item}>
                <Link to={`${taskHref(x)}/review/${subId}`}>{x.title}</Link>
                <span className={styles.meta}>
                  {t(`tasks.state.${sub?.status ?? 'todo'}`)}
                  {rating && <RatingTag rating={rating} />}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

export const taskBatchParts: BatchParts = { BatchPanel, StudentPanel };
