import { Archive, ArchiveRestore, ClipboardCheck, Copy, Pencil, Send, Trash2, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { usePageTitle } from '../../app/usePageTitle';
import { formatDateTime } from '../../catalog/assignmentText';
import { useCatalog } from '../../catalog/useCatalog';
import { useAllBatches, useMembers } from '../../data/batches';
import { useSession } from '../../data/session';
import { tally, type SubmissionChecks } from '../../data/taskCheckModel';
import type { Task } from '../../data/taskModel';
import { copyTask, deleteDraft, ensurePeerCopies, loadStarter, setTaskStatus, startPeerReview, useInstructors, useRatings, useSubmissions, useTask } from '../../data/tasks';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { useConfirm } from '../../ui/Confirm';
import { CsvExport } from '../../ui/CsvExport';
import { Dialog } from '../../ui/Dialog';
import { EmptyState } from '../../ui/EmptyState';
import { Field, FormError, Input, Select } from '../../ui/Field';
import { Markdown } from '../../ui/Markdown';
import { PersonName } from '../../ui/PersonName';
import { Skeleton } from '../../ui/Skeleton';
import { useToast } from '../../ui/Toast';
import { useAction } from '../../ui/useAction';
import { useNow } from '../../ui/useNow';
import { fromLocalInput, toLocalInput } from './dates';
import { ChecksCell, ChecksSummary } from './checks';
import { DueText, FileList, RatingTag, Resources, taskHref } from './parts';
import { matches, taskRows, ungrouped, type RowFilter, type TaskRow } from './rows';
import { BackToTasks } from './TaskPage';
import { StorageCard } from './storage';
import { useAutoChecks } from './useChecks';
import styles from './Tasks.module.css';

export function TaskAdmin({ batchId, taskId }: { batchId: string; taskId: string }) {
  const { t } = useTranslation();
  const task = useTask(batchId, taskId);
  usePageTitle(task.status === 'ready' && task.data ? task.data.title : t('tasks.title'));
  if (task.status === 'loading') return <Skeleton lines={6} height={20} />;
  if (task.status === 'error' || !task.data) {
    return <EmptyState icon={<ClipboardCheck size={28} />} title={t('tasks.notFound')} headingLevel={1} />;
  }
  return <Admin task={task.data} />;
}

function Admin({ task }: { task: Task }) {
  const { t, i18n } = useTranslation();
  const confirm = useConfirm();
  const navigate = useNavigate();
  const toast = useToast();
  const session = useSession();
  const uid = session.status === 'signedIn' ? session.user.uid : '';
  const owner = task.owners.includes(uid);
  const now = useNow(60_000);
  const catalog = useCatalog();
  const subs = useSubmissions(task);
  const ratings = useRatings(task);
  const members = useMembers(task.batchId);
  const batches = useAllBatches();
  const instructors = useInstructors();
  const action = useAction();
  const [filter, setFilter] = useState<RowFilter>('all');
  const [copying, setCopying] = useState(false);
  const batchName = batches.status === 'ready' ? (batches.data.find((b) => b.id === task.batchId)?.name ?? '') : '';
  const ownerNames = instructors.status === 'ready' ? task.owners.map((o) => instructors.data.find((i) => i.uid === o)?.name ?? '…') : [];
  const people = members.status === 'ready' ? members.data.map((m) => ({ uid: m.uid, name: m.displayName, guest: m.guest })) : [];
  const ready = subs.status === 'ready' && ratings.status === 'ready' && members.status === 'ready';
  const rows = ready ? taskRows(task, people, subs.data, ratings.data, now) : [];
  const handedIn = ready ? subs.data.filter((s) => s.submittedAt !== null) : [];
  const missingGroup = members.status === 'ready' ? ungrouped(task, people) : [];
  const auto = useAutoChecks(task, subs.status === 'ready' ? subs.data : undefined, owner);
  const peerSubs = owner && task.peerStarted && subs.status === 'ready' ? subs.data : undefined;
  useEffect(() => {
    if (peerSubs) void ensurePeerCopies(task, peerSubs).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [!!peerSubs]);
  const hasChecks = auto.checks.status === 'ready' && !!auto.checks.data;
  const checkResults = auto.results.status === 'ready' ? auto.results.data : {};
  const checksCsv = (r: TaskRow) => {
    const result = checkResults[r.id];
    if (!result) return '';
    if (result.problem) return t(`tasks.checks.problem.${result.problem}`);
    const { passed, total } = tally(result);
    return `${passed}/${total}`;
  };

  const csv = () => [
    [t('tasks.csv.name'), t('tasks.csv.members'), t('tasks.statusLabel'), t('tasks.csv.submittedAt'), t('tasks.late'), t('tasks.csv.round'), t('tasks.csv.rating'), t('tasks.csv.feedback'), ...(hasChecks ? [t('tasks.checks.column')] : [])],
    ...rows.map((r) => [
      r.name,
      r.members.map((m) => m.name).join(', '),
      t(`tasks.state.${r.sub?.status ?? 'todo'}`),
      r.sub?.submittedAt ? new Date(r.sub.submittedAt).toISOString() : '',
      r.late ? t('tasks.late') : '',
      r.sub?.round ?? '',
      r.rating ? t(`tasks.ratings.${r.rating}`) : '',
      r.sub?.feedback ?? '',
      ...(hasChecks ? [checksCsv(r)] : []),
    ]),
  ];

  return (
    <>
      <BackToTasks />
      <div className={styles.header}>
        <div>
          <h1>{task.title}</h1>
          <span className={styles.meta}>
            <span>{batchName}</span>
            <span>·</span>
            <DueText task={task} />
            <span>· {t(`tasks.status.${task.status}`)}</span>
            {task.optional && <span>· {t('tasks.optional')}</span>}
            {task.groups && <span>· {t('tasks.groupTask')}</span>}
          </span>
          {ownerNames.length > 0 && <p className={styles.muted}>{t('tasks.ownersList', { names: ownerNames.join(', ') })}</p>}
        </div>
        {owner && (
          <div className={styles.actions}>
            <Button icon={<Pencil size={16} />} onClick={() => void navigate(`${taskHref(task)}/edit`)}>
              {t('tasks.edit')}
            </Button>
            {task.status === 'draft' && (
              <Button variant="primary" icon={<Send size={16} />} disabled={action.pending} onClick={() => void action.run(() => setTaskStatus(task, 'published'))}>
                {t('tasks.publish')}
              </Button>
            )}
            {task.status !== 'draft' && (
              <Button
                icon={task.status === 'archived' ? <ArchiveRestore size={16} /> : <Archive size={16} />}
                disabled={action.pending}
                onClick={() => void action.run(() => setTaskStatus(task, task.status === 'archived' ? 'published' : 'archived'))}
              >
                {task.status === 'archived' ? t('tasks.unarchive') : t('tasks.archive')}
              </Button>
            )}
            <Button icon={<Copy size={16} />} onClick={() => setCopying(true)}>
              {t('tasks.copy')}
            </Button>
            {task.status === 'draft' && (
              <Button
                icon={<Trash2 size={16} />}
                disabled={action.pending}
                onClick={async () => {
                  if (await confirm(t('tasks.confirmDelete', { title: task.title }), { confirmLabel: t('ui.delete'), danger: true })) void action.run(() => deleteDraft(task)).then((r) => r.ok && navigate('/assignments'));
                }}
              >
                {t('tasks.delete')}
              </Button>
            )}
          </div>
        )}
      </div>
      <FormError>{action.error}</FormError>
      {!owner && <p className={styles.notice}>{t('tasks.notOwner')}</p>}

      <div className={styles.stack}>
        <details>
          <summary>{t('tasks.prompt')}</summary>
          <Markdown source={task.body} />
          {catalog.status === 'ready' && <Resources catalog={catalog.catalog} keys={task.resources} />}
          {task.starter && <FileList files={[task.starter]} load={async () => [await loadStarter(task)].flatMap((f) => f ?? [])} />}
        </details>

        {ready && <StorageCard task={task} subs={subs.data} rows={rows} owner={owner} />}

        {task.peerReview > 0 && (
          <Card as="section" aria-labelledby="peer-title">
            <h2 id="peer-title">{t('tasks.peerTitle')}</h2>
            {task.peerStarted ? (
              <p className={styles.muted}>{t('tasks.peerStarted', { count: task.peerReview })}</p>
            ) : (
              <>
                <p className={styles.muted}>{t('tasks.peerHint', { count: task.peerReview, handedIn: handedIn.length })}</p>
                {owner && (
                  <div>
                    <Button
                      icon={<Users size={16} />}
                      disabled={action.pending || handedIn.length < 2 || task.status !== 'published'}
                      onClick={async () => {
                        if (await confirm(t('tasks.confirmPeer', { count: handedIn.length }), { confirmLabel: t('tasks.startPeer') })) {
                          void action.run(() => startPeerReview(task, handedIn)).then((r) => r.ok && toast(t('tasks.peerHandedOut', { count: r.value })));
                        }
                      }}
                    >
                      {t('tasks.startPeer')}
                    </Button>
                  </div>
                )}
              </>
            )}
          </Card>
        )}

        <ChecksSummary auto={auto} owner={owner} />

        {missingGroup.length > 0 && <p className={styles.notice}>{t('tasks.ungrouped', { names: missingGroup.map((p) => p.name).join(', ') })}</p>}

        <section aria-labelledby="subs-title">
          <div className={styles.item}>
            <h2 id="subs-title">{task.groups ? t('tasks.groupsTitle') : t('tasks.studentsTitle')}</h2>
            <span className={styles.actions}>
              <Select aria-label={t('tasks.filter')} value={filter} onChange={(e) => setFilter(e.target.value as RowFilter)}>
                {(['all', 'todo', 'submitted', 'reviewed', 'reopened'] as const).map((f) => (
                  <option key={f} value={f}>
                    {f === 'all' ? t('tasks.filterAll') : t(`tasks.state.${f}`)}
                  </option>
                ))}
              </Select>
              <CsvExport fileName={`${task.title}-${batchName}`} rows={csv} disabled={!ready} />
            </span>
          </div>
          {!ready ? (
            <Skeleton lines={5} />
          ) : rows.length === 0 ? (
            <p className={styles.muted}>{t('tasks.noStudents')}</p>
          ) : (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>{task.groups ? t('tasks.group') : t('tasks.student')}</th>
                    <th>{t('tasks.statusLabel')}</th>
                    <th>{t('tasks.csv.submittedAt')}</th>
                    <th>{t('tasks.csv.rating')}</th>
                    {hasChecks && <th>{t('tasks.checks.column')}</th>}
                    <th>
                      <span className="visually-hidden">{t('tasks.review')}</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows
                    .filter((r) => matches(r, filter))
                    .map((r) => (
                      <Row key={r.id} task={task} row={r} locale={i18n.language} checks={hasChecks ? { result: checkResults[r.id], running: auto.running === r.id } : undefined} />
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {copying && <CopyDialog task={task} batches={batches.status === 'ready' ? batches.data.filter((b) => !b.archived) : []} onClose={() => setCopying(false)} />}
    </>
  );
}

function Row({ task, row, locale, checks }: { task: Task; row: TaskRow; locale: string; checks?: { result: SubmissionChecks | undefined; running: boolean } }) {
  const { t } = useTranslation();
  const { sub } = row;
  return (
    <tr>
      <th scope="row">
        {task.groups ? row.name : <PersonName name={row.name} guest={row.guest} />}
        {task.groups && <div className={styles.muted}>{row.members.map((m) => m.name).join(', ')}</div>}
      </th>
      <td>
        {t(`tasks.state.${sub?.status ?? 'todo'}`)}
        {sub && sub.round > 1 && ` · ${t('tasks.round', { n: sub.round })}`}
        {row.late && (
          <>
            {' · '}
            <span className={styles.late}>{t('tasks.late')}</span>
          </>
        )}
      </td>
      <td>{sub?.submittedAt ? formatDateTime(sub.submittedAt, locale) : '–'}</td>
      <td>{row.rating ? <RatingTag rating={row.rating} /> : '–'}</td>
      {checks && <td>{checks.running ? t('tasks.checks.runningShort') : <ChecksCell result={checks.result} />}</td>}
      <td>
        {row.guest ? (
          <span className={styles.muted}>{t('tasks.guestCannot')}</span>
        ) : (
          <Link to={`${taskHref(task)}/review/${row.id}`}>{sub?.status === 'submitted' ? t('tasks.review') : t('tasks.open')}</Link>
        )}
      </td>
    </tr>
  );
}

function CopyDialog({ task, batches, onClose }: { task: Task; batches: { id: string; name: string }[]; onClose: () => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const action = useAction();
  const [batchId, setBatchId] = useState(batches.find((b) => b.id !== task.batchId)?.id ?? task.batchId);
  const [due, setDue] = useState(() => (task.dueAt ? toLocalInput(Math.max(task.dueAt, Date.now() + 86_400_000)) : ''));
  return (
    <Dialog
      open
      onClose={onClose}
      title={t('tasks.copyTitle')}
      footer={
        <>
          <Button onClick={onClose}>{t('ui.cancel')}</Button>
          <Button
            variant="primary"
            disabled={action.pending}
            onClick={() => void action.run(() => copyTask(task, batchId, due ? fromLocalInput(due) : null)).then((r) => r.ok && navigate(`/assignments/${batchId}/${r.value}`))}
          >
            {t('tasks.copy')}
          </Button>
        </>
      }
    >
      <p className={styles.muted}>{t('tasks.copyHint')}</p>
      <Field label={t('tasks.batch')}>
        {(p) => (
          <Select {...p} value={batchId} onChange={(e) => setBatchId(e.target.value)}>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label={t('tasks.form.due')}>{(p) => <Input {...p} type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} />}</Field>
      <FormError>{action.error}</FormError>
    </Dialog>
  );
}
