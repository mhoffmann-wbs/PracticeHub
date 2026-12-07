import { ArrowLeft, ClipboardCheck, MessageSquare, Paperclip, Send, Trash2 } from 'lucide-react';
import { lazy, Suspense, useRef, useState, type DragEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { usePageTitle } from '../../app/usePageTitle';
import { formatDateTime } from '../../catalog/assignmentText';
import { useCatalog } from '../../catalog/useCatalog';
import { useSession, type SignedInSession } from '../../data/session';
import { cleanFileName, TooLargeError, zipFiles, type NamedFile } from '../../data/taskFiles';
import { accepts, canEdit, FILE_TYPES, filesRound, MAX_FILES, MAX_TEXT, MAX_ZIP_BYTES, submissionIdFor, type Submission, type Task } from '../../data/taskModel';
import { loadFiles, loadStarter, submit, usePeerReviews, useRounds } from '../../data/tasks';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';
import { FormError } from '../../ui/Field';
import { Markdown } from '../../ui/Markdown';
import { PageLoading } from '../../app/PageLoading';
import { useToast } from '../../ui/Toast';
import { useAction } from '../../ui/useAction';
import { useNow } from '../../ui/useNow';
import { AnswerView, DueText, FileList, formatBytes, RatingTag, Resources, TaskTags } from './parts';
import { peerToDo } from './peer';
import { GuestNotice } from './TasksPage';
import styles from './Tasks.module.css';

const TaskAdmin = lazy(async () => ({ default: (await import('./TaskAdmin')).TaskAdmin }));

export function TaskPage() {
  const { batchId = '', taskId = '' } = useParams();
  const session = useSession();
  if (session.status !== 'signedIn') return <PageLoading inline />;
  if (session.role === 'instructor') {
    return (
      <Suspense fallback={<PageLoading inline />}>
        <TaskAdmin batchId={batchId} taskId={taskId} />
      </Suspense>
    );
  }
  return <StudentTask session={session} batchId={batchId} taskId={taskId} />;
}

export function BackToTasks() {
  const { t } = useTranslation();
  return (
    <Link to="/assignments" className={styles.back}>
      <ArrowLeft size={16} aria-hidden="true" />
      {t('tasks.title')}
    </Link>
  );
}

function StudentTask({ session, batchId, taskId }: { session: SignedInSession; batchId: string; taskId: string }) {
  const { t } = useTranslation();
  const task = session.tasks?.find((x) => x.batchId === batchId && x.id === taskId);
  usePageTitle(task?.title ?? t('tasks.title'));
  if (!session.tasks || !session.submissions) return <PageLoading inline />;
  if (!task) {
    return (
      <EmptyState icon={<ClipboardCheck size={28} />} title={t('tasks.notFound')} headingLevel={1}>
        <p>{t('tasks.notFoundHint')}</p>
      </EmptyState>
    );
  }
  const subId = submissionIdFor(task, session.user.uid);
  const sub = session.submissions.find((s) => s.batchId === batchId && s.taskId === taskId);
  return <StudentTaskView session={session} task={task} subId={subId} sub={sub} />;
}

function StudentTaskView({ session, task, subId, sub }: { session: SignedInSession; task: Task; subId: string | undefined; sub: Submission | undefined }) {
  const { t, i18n } = useTranslation();
  const now = useNow(60_000);
  const catalog = useCatalog();
  const peer = peerToDo(session).filter((p) => p.batchId === task.batchId && p.taskId === task.id);
  const group = task.groups && subId ? task.groups[subId] : undefined;

  return (
    <>
      <BackToTasks />
      <div className={styles.header}>
        <div>
          <h1>{task.title}</h1>
          <span className={styles.meta}>
            <DueText task={task} sub={sub} />
            {group && <span>· {t('tasks.yourGroup', { name: group.name })}</span>}
          </span>
        </div>
        <TaskTags task={task} sub={sub} now={now} />
      </div>
      <div className={styles.stack}>
        {task.optional && <p className={styles.muted}>{t('tasks.optionalHint')}</p>}
        <Markdown source={task.body} />
        {catalog.status === 'ready' && <Resources catalog={catalog.catalog} keys={task.resources} />}
        {task.starter && (
          <section aria-labelledby="starter-title">
            <h2 id="starter-title">{t('tasks.starter')}</h2>
            <FileList files={[task.starter]} load={async () => [await loadStarter(task)].flatMap((f) => f ?? [])} />
          </section>
        )}

        {sub && (sub.status === 'reviewed' || sub.status === 'reopened') && (
          <Card as="section" aria-labelledby="review-title">
            <h2 id="review-title">{sub.status === 'reopened' ? t('tasks.sentBack') : t('tasks.reviewed')}</h2>
            {task.showRating && sub.rating && sub.status === 'reviewed' && <RatingTag rating={sub.rating} />}
            {sub.feedback && <p className={styles.feedback}>{sub.feedback}</p>}
            {sub.status === 'reopened' && <p className={styles.muted}>{t('tasks.sentBackHint', { n: sub.round })}</p>}
          </Card>
        )}

        {peer.length > 0 && (
          <Card as="section" aria-labelledby="peer-todo-title">
            <h2 id="peer-todo-title">{t('tasks.peerToDo', { count: peer.length })}</h2>
            <p className={styles.muted}>{t('tasks.peerToDoHint')}</p>
            <ul className={styles.list}>
              {peer.map((p, i) => (
                <li key={p.subId}>
                  <Link to={`/assignments/${p.batchId}/${p.taskId}/peer/${p.subId}`}>
                    <MessageSquare size={16} aria-hidden="true" /> {t('tasks.peerSubmission', { n: i + 1 })}
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        )}

        {session.guest ? (
          <GuestNotice />
        ) : !subId ? (
          <p className={styles.notice}>{t('tasks.noGroup')}</p>
        ) : canEdit(task, sub) ? (
          <AnswerForm key={`${sub?.round ?? 1}`} task={task} subId={subId} sub={sub} />
        ) : sub ? (
          <Card as="section" aria-labelledby="answer-title">
            <h2 id="answer-title">{t('tasks.yourAnswer')}</h2>
            {sub.submittedAt !== null && <p className={styles.muted}>{t('tasks.submittedBy', { name: sub.name, date: formatDateTime(sub.submittedAt, i18n.language) })}</p>}
            <AnswerView text={sub.text} files={sub.files} load={() => loadFiles(sub, sub.round)} />
          </Card>
        ) : (
          <p className={styles.muted}>{t('tasks.closed')}</p>
        )}

        {sub && task.peerReview > 0 && <PeerFeedback sub={sub} />}
        {sub && sub.round > 1 && <Rounds sub={sub} showRating={task.showRating} />}
      </div>
    </>
  );
}

function AnswerForm({ task, subId, sub }: { task: Task; subId: string; sub: Submission | undefined }) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const action = useAction();
  const [text, setText] = useState(sub?.text ?? '');
  const [preview, setPreview] = useState(false);
  /** undefined: the files of the current submission stay as they are. */
  const [files, setFiles] = useState<NamedFile[]>();
  const [problem, setProblem] = useState<string>();
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const wantsText = task.answer !== 'files';
  const wantsFiles = task.answer !== 'text';
  const allowed = (task.accept.length ? task.accept : [...FILE_TYPES]).join(', ');
  const shownFiles = files ?? [];
  const keptMeta = files ? [] : (sub?.files ?? []);

  /** The current files with their contents, loaded once the student changes them. */
  const working = async () => files ?? (sub?.files.length ? await loadFiles(sub, filesRound(sub)) : []);

  const add = async (list: FileList | null) => {
    // Copied at once: the input is cleared right after this starts.
    const picked = Array.from(list ?? []);
    if (!picked.length) return;
    setProblem(undefined);
    const current = await working();
    const next = [...current];
    for (const f of picked) {
      const name = cleanFileName(f.name);
      if (!accepts(task, name)) {
        setProblem(t('tasks.badType', { name, types: allowed }));
        continue;
      }
      const bytes = new Uint8Array(await f.arrayBuffer());
      const at = next.findIndex((x) => x.name === name);
      if (at >= 0) next[at] = { name, bytes };
      else next.push({ name, bytes });
    }
    if (next.length > MAX_FILES) setProblem(t('tasks.tooMany', { count: MAX_FILES }));
    setFiles(next.slice(0, MAX_FILES));
  };

  const remove = async (name: string) => setFiles((await working()).filter((f) => f.name !== name));

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    void add(e.dataTransfer.files);
  };

  const send = async () => {
    setProblem(undefined);
    if (files?.length) {
      try {
        zipFiles(files);
      } catch (err) {
        if (err instanceof TooLargeError) {
          setProblem(t('tasks.tooLarge', { size: formatBytes(err.bytes), max: formatBytes(MAX_ZIP_BYTES) }));
          return;
        }
        throw err;
      }
    }
    if (!text.trim() && !(files ?? sub?.files ?? []).length) {
      setProblem(t('tasks.nothingToSend'));
      return;
    }
    const done = await action.run(() => submit(task, subId, sub, text, files));
    if (done.ok) {
      setFiles(undefined);
      toast(t('tasks.handedIn'));
    }
  };

  return (
    <Card as="section" aria-labelledby="answer-title">
      <h2 id="answer-title">{sub ? t('tasks.yourAnswer') : t('tasks.handIn')}</h2>
      {sub?.status === 'submitted' && sub.submittedAt !== null && (
        <p className={styles.muted}>{t('tasks.submittedEditable', { name: sub.name, date: formatDateTime(sub.submittedAt, i18n.language) })}</p>
      )}
      <div className={styles.stack}>
        {wantsText && (
          <div className={styles.stack}>
            <div className={styles.item}>
              <label htmlFor="task-text">
                <strong>{t('tasks.text')}</strong>
              </label>
              <Button size="s" onClick={() => setPreview(!preview)} aria-pressed={preview}>
                {t('tasks.preview')}
              </Button>
            </div>
            {preview ? (
              <div className={styles.viewer}>
                <div className={styles.cell}>
                  <Markdown source={text || t('tasks.emptyAnswer')} />
                </div>
              </div>
            ) : (
              <textarea id="task-text" className={styles.textarea} value={text} maxLength={MAX_TEXT} onChange={(e) => setText(e.target.value)} aria-describedby="task-text-hint" />
            )}
            <span id="task-text-hint" className={styles.muted}>
              {t('tasks.textHint')}
            </span>
          </div>
        )}
        {wantsFiles && (
          <div className={styles.stack}>
            <strong>{t('tasks.files')}</strong>
            {keptMeta.length > 0 && (
              <ul className={styles.files}>
                {keptMeta.map((f) => (
                  <li key={f.name} className={styles.file}>
                    <span className={styles.fileName}>{f.name}</span>
                    <span className={styles.muted}>{formatBytes(f.size)}</span>
                    <Button size="s" icon={<Trash2 size={14} />} aria-label={t('tasks.removeFile', { name: f.name })} onClick={() => void remove(f.name)} />
                  </li>
                ))}
              </ul>
            )}
            {shownFiles.length > 0 && (
              <ul className={styles.files}>
                {shownFiles.map((f) => (
                  <li key={f.name} className={styles.file}>
                    <span className={styles.fileName}>{f.name}</span>
                    <span className={styles.muted}>{formatBytes(f.bytes.length)}</span>
                    <Button size="s" icon={<Trash2 size={14} />} aria-label={t('tasks.removeFile', { name: f.name })} onClick={() => void remove(f.name)} />
                  </li>
                ))}
              </ul>
            )}
            <div
              className={styles.drop}
              data-active={dragging}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
            >
              <Button icon={<Paperclip size={16} />} onClick={() => input.current?.click()}>
                {t('tasks.addFiles')}
              </Button>
              <span className={styles.muted}>{t('tasks.filesHint', { types: allowed, max: formatBytes(MAX_ZIP_BYTES) })}</span>
              <input
                ref={input}
                type="file"
                multiple
                hidden
                accept={task.accept.length ? task.accept.join(',') : FILE_TYPES.join(',')}
                aria-label={t('tasks.addFiles')}
                onChange={(e) => {
                  void add(e.target.files);
                  e.target.value = '';
                }}
              />
            </div>
          </div>
        )}
        {problem && <p role="alert">{problem}</p>}
        <FormError>{action.error}</FormError>
        <div>
          <Button variant="primary" icon={<Send size={16} />} disabled={action.pending} onClick={() => void send()}>
            {sub?.status === 'submitted' ? t('tasks.update') : t('tasks.submit')}
          </Button>
        </div>
      </div>
    </Card>
  );
}

function PeerFeedback({ sub }: { sub: Submission }) {
  const { t } = useTranslation();
  const reviews = usePeerReviews(sub);
  if (reviews.status !== 'ready' || !reviews.data.length) return null;
  return (
    <Card as="section" aria-labelledby="peer-feedback-title">
      <h2 id="peer-feedback-title">{t('tasks.peerFeedback')}</h2>
      <ul className={styles.list}>
        {reviews.data.map((r, i) => (
          <li key={r.reviewer}>
            <strong>{t('tasks.peerReviewer', { n: i + 1 })}</strong>
            <p className={styles.feedback}>{r.comment}</p>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** Earlier rounds (the task was sent back), for the student and the instructor. */
/** `showRating`: whether the ratings in earlier rounds are shown (to students only when the task shows ratings). */
export function Rounds({ sub, showRating }: { sub: Submission; showRating: boolean }) {
  const { t, i18n } = useTranslation();
  const rounds = useRounds(sub);
  if (rounds.status !== 'ready' || !rounds.data.length) return null;
  return (
    <section aria-labelledby="rounds-title">
      <h2 id="rounds-title">{t('tasks.earlierRounds')}</h2>
      <ul className={styles.list}>
        {rounds.data.map((r) => (
          <li key={r.round}>
            <Card>
              <h3>{t('tasks.round', { n: r.round })}</h3>
              {r.submittedAt !== null && <p className={styles.muted}>{t('tasks.submittedAt', { date: formatDateTime(r.submittedAt, i18n.language) })}</p>}
              <AnswerView text={r.text} files={r.files} load={() => loadFiles(sub, r.round)} />
              {showRating && r.rating && <RatingTag rating={r.rating} />}
              {r.feedback && <p className={styles.feedback}>{r.feedback}</p>}
            </Card>
          </li>
        ))}
      </ul>
    </section>
  );
}
