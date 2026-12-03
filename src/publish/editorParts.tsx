import type { TFunction } from 'i18next';
import { Link2, Plus, RefreshCw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { slugify } from '../content/markdown';
import type { ContentSet, Topic } from '../content/vocabSchema';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Field, FormError, Input } from '../ui/Field';
import { GitHubError } from './github';
import styles from './Publish.module.css';
import { usePublisher, type Publisher } from './session';

// Pieces shared by the content editors that publish to the repository.

type FileState =
  | { status: 'connect'; publisher: Publisher }
  | { status: 'loading' }
  | { status: 'error'; error: unknown; retry: () => void }
  | { status: 'ready'; text: string; sha: string };

/** A file from the base branch, once GitHub is connected (editing always starts from main). */
export function useGitHubFile(path: string): FileState {
  const publisher = usePublisher();
  const github = publisher.github;
  const [attempt, setAttempt] = useState(0);
  const [file, setFile] = useState<{ key: string; value: { text: string; sha: string } | { error: unknown } }>();
  const key = `${path} ${attempt}`;

  useEffect(() => {
    if (!github) return;
    let cancelled = false;
    github.getFile(path).then(
      (f) => !cancelled && setFile({ key, value: f ?? { error: new GitHubError(404, 'Not Found') } }),
      (error: unknown) => !cancelled && setFile({ key, value: { error } }),
    );
    return () => {
      cancelled = true;
    };
  }, [github, path, key]);

  if (!github) return { status: 'connect', publisher };
  if (file?.key !== key) return { status: 'loading' };
  return 'error' in file.value ? { status: 'error', error: file.value.error, retry: () => setAttempt((n) => n + 1) } : { status: 'ready', ...file.value };
}

/** What went wrong talking to GitHub, for people. */
export function githubProblem(error: unknown, t: TFunction, language: string): string {
  if (error instanceof GitHubError && error.rateLimitReset) return t('publish.rateLimited', { time: error.rateLimitReset.toLocaleTimeString(language, { hour: '2-digit', minute: '2-digit' }) });
  if (error instanceof GitHubError) return t('publish.githubError', { status: error.status, message: error.message });
  return t('publish.failed');
}

/**
 * A file or folder from the repository couldn't be loaded: why, with "Try again" and "Reconnect
 * GitHub" (a token GitHub no longer accepts is forgotten on its own, and the page asks to connect).
 */
export function GitHubLoadError({ path, error, retry }: { path: string; error: unknown; retry: () => void }) {
  const { t, i18n } = useTranslation();
  const publisher = usePublisher();
  const notFound = error instanceof GitHubError && error.status === 404;
  return (
    <Card className={styles.stack}>
      <FormError>
        {t('publish.loadFailed', { path })} {notFound ? t('publish.notOnMain') : githubProblem(error, t, i18n.language)}
      </FormError>
      <div className={styles.actions}>
        <Button icon={<RefreshCw size={16} />} onClick={retry}>
          {t('catalog.retry')}
        </Button>
        <Button
          variant="ghost"
          icon={<Link2 size={16} />}
          disabled={publisher.connecting}
          onClick={() => {
            publisher.forget();
            void publisher.connect();
          }}
        >
          {t('publish.reconnect')}
        </Button>
      </div>
    </Card>
  );
}

/** Asks to connect GitHub before content from the repository can be edited. */
export function ConnectGitHub({ title, publisher }: { title: string; publisher: Publisher }) {
  const { t } = useTranslation();
  return (
    <>
      <h1>{title}</h1>
      <Card className={styles.stack}>
        <p>{t('publish.connectToEdit')}</p>
        {publisher.problem === 'noAccess' && <FormError>{t('publish.noAccess', { login: publisher.session?.login })}</FormError>}
        {publisher.problem && publisher.problem !== 'noAccess' && <FormError>{t('publish.connectFailed')}</FormError>}
        <div>
          <Button variant="primary" icon={<Link2 size={16} />} disabled={publisher.connecting} onClick={() => void publisher.connect()}>
            {t('publish.connect')}
          </Button>
        </div>
      </Card>
    </>
  );
}

/** A new topic tag, published together with the content that uses it (appended to topics.yml). */
export function NewTopicForm({ courses, taken, onAdd }: { courses: string[]; taken: string[]; onAdd: (topic: Topic) => void }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [en, setEn] = useState('');
  const [de, setDe] = useState('');
  const id = slugify(en);
  const problem = !en.trim() ? undefined : taken.includes(id) ? t('editor.topicExists', { id }) : !courses.length ? t('editor.needsCourse') : undefined;
  if (!open)
    return (
      <div>
        <Button size="s" icon={<Plus size={14} />} onClick={() => setOpen(true)}>
          {t('editor.newTopic')}
        </Button>
      </div>
    );
  return (
    <div className={styles.newTopic}>
      <Field label={t('editor.topicEn')}>{(p) => <Input {...p} value={en} onChange={(e) => setEn(e.target.value)} />}</Field>
      <Field label={t('editor.topicDe')}>{(p) => <Input {...p} value={de} onChange={(e) => setDe(e.target.value)} />}</Field>
      <p className={styles.muted}>{id ? t('editor.topicIdCourses', { id, courses: courses.join(', ') || '–' }) : t('editor.topicHint')}</p>
      <FormError>{problem}</FormError>
      <div className={styles.actions}>
        <Button
          size="s"
          variant="primary"
          disabled={!id || !!problem}
          onClick={() => {
            onAdd({ id, name: { en: en.trim(), de: de.trim() || en.trim() }, courses });
            setEn('');
            setDe('');
            setOpen(false);
          }}
        >
          {t('editor.addTopic')}
        </Button>
        <Button size="s" variant="ghost" onClick={() => setOpen(false)}>
          {t('ui.cancel')}
        </Button>
      </div>
    </div>
  );
}

/** A set to add to content/sets.yml in the same pull request; the id is made from the English name. */
export function NewSetForm({ taken, onAdd }: { taken: string[]; onAdd: (set: ContentSet) => void }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [en, setEn] = useState('');
  const [de, setDe] = useState('');
  const id = slugify(en);
  const problem = en.trim() && taken.includes(id) ? t('editor.setExists', { id }) : undefined;
  if (!open)
    return (
      <div>
        <Button size="s" icon={<Plus size={14} />} onClick={() => setOpen(true)}>
          {t('editor.newSet')}
        </Button>
      </div>
    );
  return (
    <div className={styles.newTopic}>
      <Field label={t('editor.setEn')}>{(p) => <Input {...p} value={en} onChange={(e) => setEn(e.target.value)} />}</Field>
      <Field label={t('editor.setDe')}>{(p) => <Input {...p} value={de} onChange={(e) => setDe(e.target.value)} />}</Field>
      <p className={styles.muted}>{id ? t('editor.setId', { id }) : t('editor.topicHint')}</p>
      <FormError>{problem}</FormError>
      <div className={styles.actions}>
        <Button
          size="s"
          variant="primary"
          disabled={!id || !!problem}
          onClick={() => {
            onAdd({ id, name: { en: en.trim(), de: de.trim() || en.trim() } });
            setEn('');
            setDe('');
            setOpen(false);
          }}
        >
          {t('editor.addSet')}
        </Button>
        <Button size="s" variant="ghost" onClick={() => setOpen(false)}>
          {t('ui.cancel')}
        </Button>
      </div>
    </div>
  );
}

/**
 * "Open in editor" from a problem report: the question, card or task to select (`?item=`) and
 * the reports a fix answers (`?reports=`, mentioned in the pull request).
 */
export function useReportLink(): { item?: string; reports: string[] } {
  const [params] = useSearchParams();
  return {
    item: params.get('item') || undefined,
    reports: (params.get('reports') ?? '').split(',').filter((id) => /^[A-Za-z0-9]{1,40}$/.test(id)),
  };
}

/** Brings the reported item's form (element id `edit-<item>`) into view once and focuses its first text field. */
export function useRevealItem(item: string | undefined) {
  const done = useRef(false);
  useEffect(() => {
    if (!item || done.current) return;
    const el = document.getElementById(`edit-${item}`);
    if (!el) return;
    done.current = true;
    el.scrollIntoView({ block: 'center' });
    el.querySelector<HTMLElement>('input:not([type="checkbox"]), textarea')?.focus({ preventScroll: true });
  });
}

/** Selects the heading line of the reported item (`{#<item>`) in a Markdown source field. */
export function selectInSource(field: HTMLTextAreaElement, item: string) {
  const text = field.value;
  const at = text.indexOf(`{#${item}`);
  if (at < 0) return;
  const start = text.lastIndexOf('\n', at) + 1;
  const end = text.indexOf('\n', at);
  field.focus({ preventScroll: true });
  field.setSelectionRange(start, end < 0 ? text.length : end);
  const lineHeight = parseFloat(getComputedStyle(field).lineHeight) || 20;
  field.scrollTop = Math.max(0, text.slice(0, start).split('\n').length * lineHeight - field.clientHeight / 3);
  field.scrollIntoView({ block: 'center' });
}
