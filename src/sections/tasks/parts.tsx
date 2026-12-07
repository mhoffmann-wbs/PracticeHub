import { Download, Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useContentTypes } from '../../app/SectionsContext';
import { formatDateTime } from '../../catalog/assignmentText';
import type { Catalog } from '../../content/schema';
import type { NamedFile } from '../../data/taskFiles';
import { dueFor, isLate, studentState, type FileMeta, type Rating, type Submission, type Task } from '../../data/taskModel';
import { Button } from '../../ui/Button';
import { Markdown } from '../../ui/Markdown';
import { Tag } from '../../ui/Tag';
import { FileViewer } from './FileViewer';
import styles from './Tasks.module.css';

export const RATING_COLORS: Record<Rating, string> = { complete: 'var(--good)', partial: 'var(--warn)', missing: 'var(--bad)' };

/** Decimal units, like the 1 MB limit (1,000,000 bytes). */
export function formatBytes(n: number): string {
  if (n < 1000) return `${n} B`;
  if (n < 1_000_000) return `${Math.round(n / 1000)} KB`;
  return `${Number((n / 1_000_000).toFixed(1))} MB`;
}

export function RatingTag({ rating }: { rating: Rating }) {
  const { t } = useTranslation();
  return <Tag color={RATING_COLORS[rating]}>{t(`tasks.ratings.${rating}`)}</Tag>;
}

/** Status, late, optional and archived tags of a task for a student (or a submission for instructors). */
export function TaskTags({ task, sub, now, rating }: { task: Task; sub: Submission | undefined; now: number; rating?: Rating | null }) {
  const { t } = useTranslation();
  const state = studentState(sub);
  // Students see the rating on the submission only while the task shows ratings (it may have been switched off since).
  const shown = rating ?? (task.showRating ? sub?.rating : null) ?? null;
  return (
    <span className={styles.meta}>
      {task.status === 'archived' && <Tag>{t('tasks.status.archived')}</Tag>}
      {task.status === 'draft' && <Tag>{t('tasks.status.draft')}</Tag>}
      {task.optional && <Tag color="var(--muted)">{t('tasks.optional')}</Tag>}
      {task.groups && <Tag color="var(--accent)">{t('tasks.groupTask')}</Tag>}
      <Tag color={state === 'reopened' ? 'var(--warn)' : state === 'reviewed' ? 'var(--good)' : undefined}>{t(`tasks.state.${state}`)}</Tag>
      {state === 'reviewed' && shown && <RatingTag rating={shown} />}
      {isLate(task, sub, now) && <span className={styles.late}>{t('tasks.late')}</span>}
    </span>
  );
}

export function DueText({ task, sub }: { task: Task; sub?: Submission }) {
  const { t, i18n } = useTranslation();
  const due = dueFor(task, sub);
  return <span>{due === null ? t('tasks.noDue') : t('tasks.due', { date: formatDateTime(due, i18n.language) })}</span>;
}

function download(file: NamedFile) {
  const url = URL.createObjectURL(new Blob([file.bytes as BlobPart]));
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** File names with sizes; the files load on first use, then show in the app or download. */
export function FileList({ files, load }: { files: readonly FileMeta[]; load: () => Promise<NamedFile[]> }) {
  const { t } = useTranslation();
  const [loaded, setLoaded] = useState<NamedFile[]>();
  const [open, setOpen] = useState<string>();
  const [error, setError] = useState(false);
  const [gone, setGone] = useState(false);
  const get = async (name: string) => {
    try {
      const all = loaded ?? (await load());
      setLoaded(all);
      const file = all.find((f) => f.name === name);
      // Deleted to free storage (step 37): the names stay on the submission.
      if (!file) setGone(true);
      return file;
    } catch {
      setError(true);
      return undefined;
    }
  };
  if (!files.length) return null;
  const shown = open && loaded?.find((f) => f.name === open);
  return (
    <div className={styles.stack}>
      <ul className={styles.files} aria-label={t('tasks.files')}>
        {files.map((f) => (
          <li key={f.name} className={styles.file}>
            <span className={styles.fileName}>{f.name}</span>
            <span className={styles.muted}>{formatBytes(f.size)}</span>
            <Button
              size="s"
              icon={open === f.name ? <EyeOff size={14} /> : <Eye size={14} />}
              aria-label={t(open === f.name ? 'tasks.hideFile' : 'tasks.showFile', { name: f.name })}
              onClick={() => void (open === f.name ? setOpen(undefined) : get(f.name).then((file) => file && setOpen(f.name)))}
            >
              {open === f.name ? t('tasks.hide') : t('tasks.show')}
            </Button>
            <Button size="s" icon={<Download size={14} />} aria-label={t('tasks.downloadFile', { name: f.name })} onClick={() => void get(f.name).then((file) => file && download(file))}>
              {t('tasks.download')}
            </Button>
          </li>
        ))}
      </ul>
      {error && <p role="alert">{t('errors.unknown')}</p>}
      {gone && <p className={styles.muted}>{t('tasks.storage.fileGone')}</p>}
      {shown && <FileViewer file={shown} />}
    </div>
  );
}

/** A submitted answer: the text (Markdown) and the files. */
export function AnswerView({ text, files, load }: { text: string; files: readonly FileMeta[]; load: () => Promise<NamedFile[]> }) {
  const { t } = useTranslation();
  if (!text.trim() && !files.length) return <p className={styles.muted}>{t('tasks.emptyAnswer')}</p>;
  return (
    <div className={styles.stack}>
      {text.trim() && <Markdown source={text} />}
      <FileList files={files} load={load} />
    </div>
  );
}

/** Library items linked from a task. */
export function Resources({ catalog, keys }: { catalog: Catalog; keys: readonly string[] }) {
  const { t } = useTranslation();
  const contentTypes = useContentTypes();
  const entries = keys.flatMap((k) => catalog.entries.find((e) => e.key === k) ?? []);
  if (!entries.length) return null;
  return (
    <section aria-labelledby="task-resources">
      <h2 id="task-resources">{t('tasks.resources')}</h2>
      <ul className={styles.chips}>
        {entries.map((e) => {
          const type = contentTypes[e.type];
          return (
            <li key={e.key} className={styles.chip}>
              {type && <type.icon size={14} aria-hidden="true" />}
              {type ? <Link to={type.href(e.id)}>{e.title}</Link> : e.title}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export const taskHref = (t: Pick<Task, 'batchId' | 'id'>) => `/assignments/${t.batchId}/${t.id}`;
