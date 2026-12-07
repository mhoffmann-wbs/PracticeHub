import { ClipboardCheck, Paperclip, Plus, Shuffle, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { RequireInstructor } from '../../app/RequireInstructor';
import { usePageTitle } from '../../app/usePageTitle';
import { WithCatalog } from '../../catalog/WithCatalog';
import type { Catalog } from '../../content/schema';
import { useAllBatches, useMembers } from '../../data/batches';
import { useSession } from '../../data/session';
import { cleanFileName, TooLargeError, zipFiles, type NamedFile } from '../../data/taskFiles';
import { FILE_TYPES, makeGroups, MAX_BODY, MAX_OWNERS, MAX_RESOURCES, TASK_ANSWERS, type Task, type TaskGroup } from '../../data/taskModel';
import type { TaskChecks } from '../../data/taskCheckModel';
import { saveTask, useInstructors, useSubmissions, useTask, useTaskChecks, type TaskInput } from '../../data/tasks';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { useConfirm } from '../../ui/Confirm';
import { EmptyState } from '../../ui/EmptyState';
import { Checkbox, Field, FormError, FormStack, Input, Select } from '../../ui/Field';
import { Markdown } from '../../ui/Markdown';
import { Skeleton } from '../../ui/Skeleton';
import { useAction } from '../../ui/useAction';
import { fromLocalInput, toLocalInput } from './dates';
import { ChecksEditor } from './checks';
import { formatBytes, taskHref } from './parts';
import { BackToTasks } from './TaskPage';
import styles from './Tasks.module.css';

export function NewTaskPage() {
  const { t } = useTranslation();
  usePageTitle(t('tasks.new'));
  const [params] = useSearchParams();
  return (
    <RequireInstructor>
      <WithCatalog>{(catalog) => <TaskEditor catalog={catalog} batchId={params.get('batch') ?? ''} />}</WithCatalog>
    </RequireInstructor>
  );
}

export function EditTaskPage() {
  const { t } = useTranslation();
  usePageTitle(t('tasks.edit'));
  const { batchId = '', taskId = '' } = useParams();
  return (
    <RequireInstructor>
      <WithCatalog>{(catalog) => <EditLoader catalog={catalog} batchId={batchId} taskId={taskId} />}</WithCatalog>
    </RequireInstructor>
  );
}

function EditLoader({ catalog, batchId, taskId }: { catalog: Catalog; batchId: string; taskId: string }) {
  const { t } = useTranslation();
  const task = useTask(batchId, taskId);
  const checks = useTaskChecks(task.status === 'ready' && task.data ? task.data : undefined);
  const subs = useSubmissions({ batchId, id: taskId });
  if (task.status === 'loading' || subs.status === 'loading' || (task.status === 'ready' && task.data && checks.status === 'loading')) return <Skeleton lines={8} height={20} />;
  if (task.status === 'error' || !task.data) return <EmptyState icon={<ClipboardCheck size={28} />} title={t('tasks.notFound')} headingLevel={1} />;
  return (
    <TaskEditor
      catalog={catalog}
      batchId={batchId}
      existing={task.data}
      existingChecks={checks.status === 'ready' ? checks.data : null}
      submitted={subs.status === 'ready' ? subs.data.map((s) => s.id) : []}
    />
  );
}

interface Form {
  batchId: string;
  title: string;
  body: string;
  due: string;
  optional: boolean;
  answer: Task['answer'];
  accept: string[];
  showRating: boolean;
  resources: string[];
  owners: string[];
  grouped: boolean;
  groups: Record<string, TaskGroup>;
  peerReview: number;
  /** A new starter file, null to remove it, undefined to keep it. */
  starter?: NamedFile | null;
  checks: TaskChecks | null;
  checksChanged: boolean;
}

function initialForm(batchId: string, existing: Task | undefined, uid: string, checks: TaskChecks | null): Form {
  return {
    batchId: existing?.batchId ?? batchId,
    title: existing?.title ?? '',
    body: existing?.body ?? '',
    due: existing?.dueAt ? toLocalInput(existing.dueAt) : '',
    optional: existing?.optional ?? false,
    answer: existing?.answer ?? 'both',
    accept: existing?.accept ?? [],
    showRating: existing?.showRating ?? true,
    resources: existing?.resources ?? [],
    owners: existing?.owners ?? [uid],
    grouped: !!existing?.groups,
    groups: existing?.groups ?? {},
    peerReview: existing?.peerReview ?? 0,
    checks,
    checksChanged: false,
  };
}

function TaskEditor({
  catalog,
  batchId,
  existing,
  existingChecks = null,
  submitted = [],
}: {
  catalog: Catalog;
  batchId: string;
  existing?: Task;
  existingChecks?: TaskChecks | null;
  /** Ids of the submissions handed in so far: their members are fixed, so their groups can't change. */
  submitted?: readonly string[];
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const session = useSession();
  const uid = session.status === 'signedIn' ? session.user.uid : '';
  const batches = useAllBatches();
  const instructors = useInstructors();
  const action = useAction();
  const [form, setForm] = useState<Form>(() => initialForm(batchId, existing, uid, existingChecks));
  const [preview, setPreview] = useState(false);
  const [problem, setProblem] = useState<string>();
  const set = (patch: Partial<Form>) => setForm((f) => ({ ...f, ...patch }));
  const active = batches.status === 'ready' ? batches.data.filter((b) => !b.archived || b.id === form.batchId) : [];
  const creator = existing?.createdBy ?? uid;

  const save = async (status: Task['status']) => {
    setProblem(undefined);
    if (!form.batchId) return setProblem(t('tasks.form.pickBatch'));
    if (!form.title.trim()) return setProblem(t('tasks.form.needTitle'));
    const dueAt = form.due ? fromLocalInput(form.due) : null;
    if (dueAt !== null && Number.isNaN(dueAt)) return setProblem(t('tasks.badDate'));
    if (form.grouped && !Object.keys(form.groups).length) return setProblem(t('tasks.form.needGroups'));
    if (form.checks?.checks.some((c) => !('code' in c ? c.code : c.solution).trim())) return setProblem(t('tasks.checks.needCode'));
    const input: TaskInput = {
      batchId: form.batchId,
      title: form.title,
      body: form.body,
      dueAt,
      optional: form.optional,
      answer: form.answer,
      accept: form.answer === 'text' ? [] : form.accept,
      showRating: form.showRating,
      resources: form.resources,
      owners: form.owners,
      groups: form.grouped ? form.groups : null,
      peerReview: form.peerReview,
      status,
      starter: form.starter,
      checks: form.checksChanged ? (form.checks?.checks.length ? form.checks : null) : undefined,
    };
    const done = await action.run(() => saveTask(input, existing));
    if (done.ok) void navigate(taskHref({ batchId: form.batchId, id: done.value }));
  };

  return (
    <>
      <BackToTasks />
      <h1>{existing ? t('tasks.edit') : t('tasks.new')}</h1>
      {/* Saving takes a button: Enter in a field must not publish. */}
      <FormStack onSubmit={(e) => e.preventDefault()}>
        <Field label={t('tasks.batch')}>
          {(p) => (
            <Select {...p} value={form.batchId} disabled={!!existing} onChange={(e) => set({ batchId: e.target.value, groups: {} })} required>
              <option value="">{t('tasks.form.chooseBatch')}</option>
              {active.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={t('tasks.form.title')}>{(p) => <Input {...p} value={form.title} maxLength={120} required onChange={(e) => set({ title: e.target.value })} />}</Field>
        <div className={styles.stack}>
          <div className={styles.item}>
            <label htmlFor="task-body">
              <strong>{t('tasks.form.body')}</strong>
            </label>
            <Button size="s" onClick={() => setPreview(!preview)} aria-pressed={preview}>
              {t('tasks.preview')}
            </Button>
          </div>
          {preview ? (
            <div className={styles.viewer}>
              <div className={styles.cell}>
                <Markdown source={form.body} />
              </div>
            </div>
          ) : (
            <textarea id="task-body" className={styles.textarea} value={form.body} maxLength={MAX_BODY} onChange={(e) => set({ body: e.target.value })} />
          )}
        </div>
        <Field label={t('tasks.form.due')} hint={t('tasks.form.dueHint')}>
          {(p) => <Input {...p} type="datetime-local" value={form.due} onChange={(e) => set({ due: e.target.value })} />}
        </Field>
        <Checkbox label={t('tasks.form.optional')} checked={form.optional} onChange={(e) => set({ optional: e.target.checked })} />
        <Field label={t('tasks.form.answer')}>
          {(p) => (
            <Select {...p} value={form.answer} onChange={(e) => set({ answer: e.target.value as Task['answer'] })}>
              {TASK_ANSWERS.map((a) => (
                <option key={a} value={a}>
                  {t(`tasks.answers.${a}`)}
                </option>
              ))}
            </Select>
          )}
        </Field>
        {form.answer !== 'text' && (
          <fieldset className={styles.ratings}>
            <legend>{t('tasks.form.accept')}</legend>
            {FILE_TYPES.map((ext) => (
              <Checkbox
                key={ext}
                label={ext}
                checked={form.accept.includes(ext)}
                onChange={(e) => set({ accept: e.target.checked ? [...form.accept, ext] : form.accept.filter((x) => x !== ext) })}
              />
            ))}
            <span className={styles.muted}>{t('tasks.form.acceptHint')}</span>
          </fieldset>
        )}
        <Checkbox label={t('tasks.form.showRating')} checked={form.showRating} onChange={(e) => set({ showRating: e.target.checked })} />

        <ResourcesPicker catalog={catalog} value={form.resources} onChange={(resources) => set({ resources })} />
        <StarterPicker existing={existing?.starter ?? null} value={form.starter} onChange={(starter) => set({ starter })} onProblem={setProblem} />

        <fieldset className={styles.ratings}>
          <legend>{t('tasks.form.owners')}</legend>
          {instructors.status === 'ready' &&
            instructors.data.map((i) => (
              <Checkbox
                key={i.uid}
                label={i.name}
                checked={form.owners.includes(i.uid) || i.uid === creator}
                disabled={i.uid === creator || (!form.owners.includes(i.uid) && form.owners.length >= MAX_OWNERS)}
                onChange={(e) => set({ owners: e.target.checked ? [...form.owners, i.uid] : form.owners.filter((o) => o !== i.uid) })}
              />
            ))}
          <span className={styles.muted}>{t('tasks.form.ownersHint')}</span>
        </fieldset>

        <Checkbox
          label={t('tasks.form.grouped')}
          checked={form.grouped}
          disabled={submitted.length > 0}
          onChange={(e) => set({ grouped: e.target.checked })}
        />
        {submitted.length > 0 && <span className={styles.muted}>{t('tasks.form.groupedLocked')}</span>}
        {form.grouped && form.batchId && <GroupsEditor batchId={form.batchId} groups={form.groups} locked={submitted} onChange={(groups) => set({ groups })} />}

        <Field label={t('tasks.form.peerReview')} hint={t('tasks.form.peerReviewHint')}>
          {(p) => (
            <Select {...p} value={form.peerReview} disabled={existing?.peerStarted} onChange={(e) => set({ peerReview: Number(e.target.value) })}>
              {[0, 1, 2, 3].map((n) => (
                <option key={n} value={n}>
                  {n === 0 ? t('tasks.form.noPeer') : t('tasks.form.peerCount', { count: n })}
                </option>
              ))}
            </Select>
          )}
        </Field>

        <ChecksEditor catalog={catalog} value={form.checks} onChange={(checks) => set({ checks, checksChanged: true })} />

        {problem && <p role="alert">{problem}</p>}
        <FormError>{action.error}</FormError>
        <div className={styles.actions}>
          {existing ? (
            <Button variant="primary" disabled={action.pending} onClick={() => void save(existing.status)}>
              {t('tasks.form.save')}
            </Button>
          ) : (
            <>
              <Button variant="primary" disabled={action.pending} onClick={() => void save('published')}>
                {t('tasks.publish')}
              </Button>
              <Button disabled={action.pending} onClick={() => void save('draft')}>
                {t('tasks.form.saveDraft')}
              </Button>
            </>
          )}
        </div>
      </FormStack>
    </>
  );
}

function ResourcesPicker({ catalog, value, onChange }: { catalog: Catalog; value: string[]; onChange: (keys: string[]) => void }) {
  const { t } = useTranslation();
  const [pick, setPick] = useState('');
  const entries = [...catalog.entries].sort((a, b) => a.title.localeCompare(b.title));
  return (
    <div className={styles.stack}>
      <strong>{t('tasks.resources')}</strong>
      {value.length > 0 && (
        <ul className={styles.chips}>
          {value.map((k) => (
            <li key={k} className={styles.chip}>
              {catalog.entries.find((e) => e.key === k)?.title ?? k}
              <Button size="s" icon={<X size={12} />} aria-label={t('tasks.form.removeResource', { title: k })} onClick={() => onChange(value.filter((v) => v !== k))} />
            </li>
          ))}
        </ul>
      )}
      <div className={styles.actions}>
        <Select aria-label={t('tasks.form.chooseResource')} value={pick} onChange={(e) => setPick(e.target.value)}>
          <option value="">{t('tasks.form.chooseResource')}</option>
          {entries
            .filter((e) => !value.includes(e.key))
            .map((e) => (
              <option key={e.key} value={e.key}>
                {e.title} ({t(`types.${e.type}`, { defaultValue: e.type })})
              </option>
            ))}
        </Select>
        <Button
          size="s"
          icon={<Plus size={14} />}
          disabled={!pick || value.length >= MAX_RESOURCES}
          onClick={() => {
            onChange([...value, pick]);
            setPick('');
          }}
        >
          {t('tasks.form.addResource')}
        </Button>
      </div>
    </div>
  );
}

function StarterPicker({ existing, value, onChange, onProblem }: { existing: Task['starter']; value: NamedFile | null | undefined; onChange: (file: NamedFile | null | undefined) => void; onProblem: (p: string | undefined) => void }) {
  const { t } = useTranslation();
  const shown = value === undefined ? existing : value && { name: value.name, size: value.bytes.length };
  return (
    <div className={styles.stack}>
      <strong>{t('tasks.starter')}</strong>
      {shown ? (
        <div className={styles.file}>
          <span className={styles.fileName}>{shown.name}</span>
          <span className={styles.muted}>{formatBytes(shown.size)}</span>
          <Button size="s" icon={<Trash2 size={14} />} aria-label={t('tasks.removeFile', { name: shown.name })} onClick={() => onChange(existing ? null : undefined)} />
        </div>
      ) : (
        <label className={styles.drop}>
          <span className={styles.meta}>
            <Paperclip size={16} aria-hidden="true" /> {t('tasks.form.starterHint')}
          </span>
          <input
            type="file"
            aria-label={t('tasks.starter')}
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (!f) return;
              const file = { name: cleanFileName(f.name), bytes: new Uint8Array(await f.arrayBuffer()) };
              try {
                zipFiles([file]);
                onProblem(undefined);
                onChange(file);
              } catch (err) {
                if (err instanceof TooLargeError) onProblem(t('tasks.tooLarge', { size: formatBytes(err.bytes), max: '1 MB' }));
              }
            }}
          />
        </label>
      )}
    </div>
  );
}

function GroupsEditor({
  batchId,
  groups,
  locked,
  onChange,
}: {
  batchId: string;
  groups: Record<string, TaskGroup>;
  /** Groups that handed in: nobody moves in or out of them. */
  locked: readonly string[];
  onChange: (groups: Record<string, TaskGroup>) => void;
}) {
  const { t } = useTranslation();
  const confirm = useConfirm();
  const members = useMembers(batchId);
  const [count, setCount] = useState(String(Math.max(2, Object.keys(groups).length)));
  if (members.status !== 'ready') return <Skeleton lines={3} />;
  const students = members.data.filter((m) => !m.guest);
  const groupOf = (uid: string) => Object.entries(groups).find(([, g]) => g.members.includes(uid))?.[0] ?? '';
  const move = (uid: string, to: string) => {
    const next = Object.fromEntries(Object.entries(groups).map(([id, g]) => [id, { ...g, members: g.members.filter((m) => m !== uid) }]));
    if (to) next[to] = { ...next[to]!, members: [...next[to]!.members, uid] };
    onChange(next);
  };
  const addGroup = () => {
    let n = Object.keys(groups).length + 1;
    while (groups[`g${n}`]) n++;
    onChange({ ...groups, [`g${n}`]: { name: t('tasks.groupName', { n }), members: [] } });
  };
  return (
    <Card as="section" aria-labelledby="groups-title">
      <h2 id="groups-title">{t('tasks.form.groups')}</h2>
      <div className={styles.stack}>
        <p className={styles.muted}>{t('tasks.form.groupsHint')}</p>
        {locked.length > 0 && <p className={styles.muted}>{t('tasks.form.groupsLocked')}</p>}
        <div className={styles.actions}>
          <Field label={t('tasks.form.groupCount')}>{(p) => <Input {...p} type="number" min={1} max={60} value={count} onChange={(e) => setCount(e.target.value)} />}</Field>
          <Button
            icon={<Shuffle size={16} />}
            disabled={locked.length > 0}
            onClick={async () => {
              if (Object.keys(groups).length && !(await confirm(t('tasks.form.confirmShuffle'), { confirmLabel: t('ui.replace') }))) return;
              onChange(makeGroups(students.map((s) => s.uid), Math.min(60, Math.max(1, Number(count) || 1)), Date.now(), (n) => t('tasks.groupName', { n })));
            }}
          >
            {t('tasks.form.shuffle')}
          </Button>
          <Button icon={<Plus size={16} />} onClick={addGroup} disabled={Object.keys(groups).length >= 60}>
            {t('tasks.form.addGroup')}
          </Button>
        </div>
        {Object.keys(groups).length > 0 && (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>{t('tasks.student')}</th>
                  <th>{t('tasks.group')}</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => (
                  <tr key={s.uid}>
                    <td>{s.displayName}</td>
                    <td>
                      <Select
                        aria-label={t('tasks.form.groupFor', { name: s.displayName })}
                        value={groupOf(s.uid)}
                        disabled={locked.includes(groupOf(s.uid))}
                        onChange={(e) => move(s.uid, e.target.value)}
                      >
                        <option value="">{t('tasks.form.noGroup')}</option>
                        {Object.entries(groups).map(([id, g]) => (
                          <option key={id} value={id} disabled={locked.includes(id)}>
                            {g.name}
                          </option>
                        ))}
                      </Select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Card>
  );
}
