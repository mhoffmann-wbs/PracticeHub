import { ClipboardCheck, HardDrive, MessageSquare, Plus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { usePageTitle } from '../../app/usePageTitle';
import { formatDateTime } from '../../catalog/assignmentText';
import { useAllBatches } from '../../data/batches';
import { useSession, type SignedInSession } from '../../data/session';
import { sortForStudent, submissionsByTask, taskStorage, waitingForReview, type Submission, type Task } from '../../data/taskModel';
import { loadAllSubmissions, useAllTasks, usePendingSubmissions } from '../../data/tasks';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';
import { FormError } from '../../ui/Field';
import { Skeleton } from '../../ui/Skeleton';
import { useAction } from '../../ui/useAction';
import { useNow } from '../../ui/useNow';
import { DueText, formatBytes, TaskTags, taskHref } from './parts';
import { StorageText } from './storage';
import { peerToDo } from './peer';
import styles from './Tasks.module.css';

export function TasksPage() {
  const { t } = useTranslation();
  usePageTitle(t('tasks.title'));
  const session = useSession();
  if (session.status !== 'signedIn') return <EmptyState icon={<ClipboardCheck size={28} />} title={t('tasks.title')} headingLevel={1} />;
  return session.role === 'instructor' ? <InstructorTasks uid={session.user.uid} /> : <StudentTasks session={session} />;
}

/** Shown to guests wherever they could hand something in. */
export function GuestNotice() {
  const { t } = useTranslation();
  return (
    <p className={styles.notice} role="note">
      <strong>{t('tasks.guestTitle')}</strong> {t('tasks.guestHint')}
    </p>
  );
}

function StudentTasks({ session }: { session: SignedInSession }) {
  const { t } = useTranslation();
  const now = useNow(60_000);
  const { tasks, submissions } = session;
  const batchName = (id: string) => session.batches.find((b) => b.id === id)?.name ?? '';
  const peer = peerToDo(session);
  const taskOf = (batchId: string, taskId: string) => tasks?.find((x) => x.batchId === batchId && x.id === taskId);

  return (
    <>
      <h1>{t('tasks.title')}</h1>
      <p className={styles.muted}>{t('tasks.studentIntro')}</p>
      {session.guest && <GuestNotice />}
      {!tasks || !submissions ? (
        <Skeleton lines={4} height={20} />
      ) : tasks.length === 0 ? (
        <EmptyState icon={<ClipboardCheck size={28} />} title={t('tasks.noneForYou')} />
      ) : (
        <div className={styles.stack}>
          {peer.length > 0 && (
            <Card as="section" aria-labelledby="peer-title">
              <h2 id="peer-title">{t('tasks.peerToDo', { count: peer.length })}</h2>
              <ul className={styles.list}>
                {peer.map((p, i) => (
                  <li key={`${p.taskId}/${p.subId}`} className={styles.item}>
                    <Link to={`/assignments/${p.batchId}/${p.taskId}/peer/${p.subId}`}>
                      <MessageSquare size={16} aria-hidden="true" /> {t('tasks.peerItem', { title: taskOf(p.batchId, p.taskId)?.title ?? '', n: i + 1 })}
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}
          <ul className={styles.list} aria-label={t('tasks.title')}>
            {sortForStudent(tasks, submissions).map((task) => {
              const sub = submissionsByTask(submissions).get(task.id);
              return (
                <li key={`${task.batchId}/${task.id}`}>
                  <Card className={styles.item}>
                    <div>
                      <h2>
                        <Link to={taskHref(task)}>{task.title}</Link>
                      </h2>
                      <span className={styles.meta}>
                        <DueText task={task} sub={sub} />
                        {session.batches.length > 1 && <span>· {batchName(task.batchId)}</span>}
                      </span>
                    </div>
                    <TaskTags task={task} sub={sub} now={now} />
                  </Card>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </>
  );
}

type View = 'review' | 'mine' | 'all';

function InstructorTasks({ uid }: { uid: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [view, setView] = useState<View>('review');
  const tasks = useAllTasks();
  const pending = usePendingSubmissions();
  const batches = useAllBatches();
  const batchName = (id: string) => (batches.status === 'ready' ? (batches.data.find((b) => b.id === id)?.name ?? id) : '');
  const mine = tasks.status === 'ready' ? tasks.data.filter((x) => x.owners.includes(uid)) : [];
  const owned = new Map(mine.filter((x) => x.status !== 'draft').map((x) => [`${x.batchId}/${x.id}`, x]));
  const toReview = pending.status === 'ready' ? waitingForReview(pending.data).filter((s) => owned.has(`${s.batchId}/${s.taskId}`)) : [];

  return (
    <>
      <div className={styles.header}>
        <div>
          <h1>{t('tasks.title')}</h1>
          <p className={styles.muted}>{t('tasks.instructorIntro')}</p>
        </div>
        <Button variant="primary" icon={<Plus size={16} />} onClick={() => void navigate('/assignments/new')}>
          {t('tasks.new')}
        </Button>
      </div>
      <div role="tablist" aria-label={t('tasks.view')} className="tabs">
        {(['review', 'mine', 'all'] as const).map((v) => (
          <button key={v} type="button" role="tab" aria-selected={view === v} onClick={() => setView(v)}>
            {v === 'review' ? t('tasks.tabReview', { count: toReview.length }) : t(`tasks.tab.${v}`)}
          </button>
        ))}
      </div>
      {tasks.status === 'loading' || pending.status === 'loading' ? (
        <Skeleton lines={4} height={20} />
      ) : tasks.status === 'error' || pending.status === 'error' ? (
        <p role="alert">{t('errors.unknown')}</p>
      ) : view === 'review' ? (
        <ReviewQueue subs={toReview} tasks={owned} batchName={batchName} />
      ) : (
        <TaskTable tasks={view === 'mine' ? mine : tasks.data} pending={pending.data} batchName={batchName} />
      )}
    </>
  );
}

function ReviewQueue({ subs, tasks, batchName }: { subs: Submission[]; tasks: Map<string, Task>; batchName: (id: string) => string }) {
  const { t, i18n } = useTranslation();
  const now = useNow(60_000);
  if (!subs.length) return <EmptyState icon={<ClipboardCheck size={28} />} title={t('tasks.nothingToReview')} />;
  return (
    <ul className={styles.list}>
      {subs.map((s) => {
        const task = tasks.get(`${s.batchId}/${s.taskId}`)!;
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
  );
}

function TaskTable({ tasks, pending, batchName }: { tasks: Task[]; pending: Submission[]; batchName: (id: string) => string }) {
  const { t } = useTranslation();
  const [showArchived, setShowArchived] = useState(false);
  const [all, setAll] = useState<Submission[]>();
  const action = useAction();
  const shown = tasks.filter((x) => showArchived || x.status !== 'archived').sort((a, b) => b.createdAt - a.createdAt);
  const waiting = (x: Task) => pending.filter((s) => s.batchId === x.batchId && s.taskId === x.id).length;
  const subsOf = (x: Task) => (all ?? []).filter((s) => s.batchId === x.batchId && s.taskId === x.id);
  // Over every assignment (archived ones too), not only those listed.
  const total = all && tasks.map((x) => taskStorage(x, subsOf(x))).reduce((a, b) => ({ files: a.files + b.files, other: a.other + b.other, total: a.total + b.total, approximate: a.approximate || b.approximate }), { files: 0, other: 0, total: 0, approximate: false });
  return (
    <>
      <div className={styles.item}>
        <label className={styles.meta}>
          <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} /> {t('tasks.showArchived')}
        </label>
        {total ? (
          <span className={styles.meta} role="status">
            <HardDrive size={16} aria-hidden="true" /> {t('tasks.storage.allTasks')} <StorageText estimate={total} />
          </span>
        ) : (
          <Button size="s" icon={<HardDrive size={14} />} disabled={action.pending} onClick={() => void action.run(loadAllSubmissions).then((r) => r.ok && setAll(r.value))}>
            {t('tasks.storage.estimateAll')}
          </Button>
        )}
      </div>
      <FormError>{action.error}</FormError>
      {shown.length === 0 ? (
        <EmptyState icon={<ClipboardCheck size={28} />} title={t('tasks.noTasks')} />
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>{t('tasks.form.title')}</th>
                <th>{t('tasks.batch')}</th>
                <th>{t('tasks.form.due')}</th>
                <th>{t('tasks.statusLabel')}</th>
                <th>{t('tasks.waiting')}</th>
                {all && <th>{t('tasks.storage.title')}</th>}
              </tr>
            </thead>
            <tbody>
              {shown.map((x) => (
                <tr key={`${x.batchId}/${x.id}`}>
                  <td>
                    <Link to={taskHref(x)}>{x.title}</Link>
                  </td>
                  <td>{batchName(x.batchId)}</td>
                  <td>
                    <DueText task={x} />
                  </td>
                  <td>
                    {t(`tasks.status.${x.status}`)}
                    {x.optional && ` · ${t('tasks.optional')}`}
                  </td>
                  <td>{waiting(x) || '–'}</td>
                  {all && <td>{formatBytes(taskStorage(x, subsOf(x)).total)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
