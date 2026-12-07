import type { TFunction } from 'i18next';
import { GitPullRequest, Plus, Save, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate, useParams } from 'react-router';
import { NotFound } from '../../../app/NotFound';
import { RequireInstructor } from '../../../app/RequireInstructor';
import { usePageTitle } from '../../../app/usePageTitle';
import { useVocabulary } from '../../../catalog/useCatalog';
import { WithCatalog } from '../../../catalog/WithCatalog';
import type { Issue } from '../../../content/issues';
import { slugify } from '../../../content/markdown';
import { MAX_IMAGE_BYTES } from '../../../content/images';
import { quizImagesDir } from '../../../content/quiz/images';
import { QUIZ_MODES, type Quiz } from '../../../content/quiz/model';
import { parseQuiz } from '../../../content/quiz/parse';
import { serializeQuiz } from '../../../content/quiz/serialize';
import type { Catalog, CatalogEntry } from '../../../content/schema';
import type { ContentSet, Topic } from '../../../content/vocabSchema';
import type { FileChange, GitHub } from '../../../publish/github';
import { imageChanges, imageObjectUrl, ImagesPanel, useEditImages, useImagesOnMain } from '../../../publish/ImagesPanel';
import { PublishDialog } from '../../../publish/PublishDialog';
import { ConnectGitHub, GitHubLoadError, NewSetForm, NewTopicForm, useGitHubFile, useReportLink, useRevealItem } from '../../../publish/editorParts';
import { quizChanges } from '../../../publish/summary';
import { useDraft } from '../../../publish/useDraft';
import { setsYamlAppend, topicsYamlAppend, validateContentFiles } from '../../../publish/validate';
import { Button } from '../../../ui/Button';
import { Card } from '../../../ui/Card';
import { Checkbox, Field, FormError, Input, Select } from '../../../ui/Field';
import { Skeleton } from '../../../ui/Skeleton';
import { useToast } from '../../../ui/Toast';
import { QuizFileImport } from '../ImportPage';
import { getMyQuiz, saveMyQuiz } from '../local';
import { quizImageUrl } from '../images';
import { QuizHeader } from '../QuizHeader';
import { copySource, emptyQuiz, idFromTitle, newQuestion } from './drafts';
import styles from './Editor.module.css';
import { QuestionEditor } from './QuestionEditor';

/** Where the quiz goes: the student's browser, or the repository as a pull request. */
type Target =
  | { kind: 'own'; quizId?: string }
  | {
      kind: 'repo';
      /** Path of the file when editing; new quizzes go to content/quizzes/<id>.md. */
      path?: string;
      /** Blob sha of the file when it was loaded, to detect changes made meanwhile. */
      sha?: string;
      /** Started from a student's shared quiz: hidden at first, its authors dropped. */
      promoted?: boolean;
      /** The names of the quiz's images on main (quizzes/images/<id>/). */
      images?: string[];
      /** A copy of a library quiz: its id, and its images, published again under the new id. */
      copyOf?: { id: string; images: { name: string; bytes: Uint8Array }[] };
    };

/** Own quizzes: /quizzes/mine/new (optionally with an imported draft) and /quizzes/mine/:id/edit. */
export function EditorPage() {
  const { quizId } = useParams();
  const location = useLocation();
  const draft = (location.state as { source?: string; warnings?: string[] } | null) ?? {};
  const stored = quizId ? getMyQuiz(quizId) : undefined;
  if (quizId && !stored) return <NotFound />;
  return (
    <WithCatalog>
      {(catalog) => (
        <QuizEditor key={quizId ?? 'new'} catalog={catalog} target={{ kind: 'own', quizId }} source={stored?.source ?? draft.source} warnings={draft.warnings ?? []} />
      )}
    </WithCatalog>
  );
}

/**
 * Instructors: a new library quiz (/quizzes/repo/new), optionally starting from an own quiz or,
 * `promoted`, from a quiz a student shared as a link.
 */
export function RepoNewQuizPage() {
  const location = useLocation();
  const draft = (location.state as { source?: string; promoted?: boolean } | null) ?? {};
  return (
    <RequireInstructor>
      <WithCatalog>{(catalog) => <QuizEditor catalog={catalog} target={{ kind: 'repo', promoted: draft.promoted }} source={draft.source} warnings={[]} />}</WithCatalog>
    </RequireInstructor>
  );
}

/** Instructors: edit a library quiz (/quizzes/:id/edit), starting from the file on main. */
export function RepoEditQuizPage() {
  const { id } = useParams();
  return (
    <RequireInstructor>
      <WithCatalog>
        {(catalog) => {
          const entry = catalog.entries.find((e) => e.type === 'quiz' && e.id === id);
          return entry?.source ? <LoadFromGitHub catalog={catalog} entry={entry} /> : <NotFound />;
        }}
      </WithCatalog>
    </RequireInstructor>
  );
}

/** Instructors: a new library quiz started from a copy of another (/quizzes/:id/copy). */
export function RepoCopyQuizPage() {
  const { id } = useParams();
  return (
    <RequireInstructor>
      <WithCatalog>
        {(catalog) => {
          const entry = catalog.entries.find((e) => e.type === 'quiz' && e.id === id);
          return entry?.source ? <LoadFromGitHub key={entry.id} catalog={catalog} entry={entry} copy /> : <NotFound />;
        }}
      </WithCatalog>
    </RequireInstructor>
  );
}

function LoadFromGitHub({ catalog, entry, copy = false }: { catalog: Catalog; entry: CatalogEntry; copy?: boolean }) {
  const { t } = useTranslation();
  const path = `content/${entry.source}`;
  const file = useGitHubFile(path);
  const imagesDir = `content/${quizImagesDir(entry.id)}`;
  const images = useImagesOnMain(imagesDir);
  const copied = useCopiedImages(entry.id, copy && Array.isArray(images) ? images : undefined);
  const title = copy ? t('editor.newLibraryTitle') : t('editor.editLibraryTitle');
  const text = file.status === 'ready' ? file.text : undefined;
  const source = useMemo(() => (copy && text !== undefined ? copySource(text, (title) => t('editor.copyOf', { title })) : text), [copy, text, t]);
  if (file.status === 'connect') return <ConnectGitHub title={title} publisher={file.publisher} />;
  if (file.status === 'error') return <GitHubLoadError path={path} error={file.error} retry={file.retry} />;
  if (images && !Array.isArray(images)) return <GitHubLoadError path={imagesDir} error={images.error} retry={images.retry} />;
  if (copied && !Array.isArray(copied)) return <GitHubLoadError path={imagesDir} error={copied.error} retry={copied.retry} />;
  if (file.status === 'loading' || images === undefined || (copy && copied === undefined)) return <Skeleton lines={8} />;
  if (copy) return <QuizEditor catalog={catalog} target={{ kind: 'repo', copyOf: { id: entry.id, images: copied as { name: string; bytes: Uint8Array }[] } }} source={source} warnings={[]} />;
  return <QuizEditor catalog={catalog} target={{ kind: 'repo', path, sha: file.sha, images }} source={file.text} warnings={[]} />;
}

/** The bytes of a library quiz's images (as published), for a copy that publishes them again. */
function useCopiedImages(quizId: string, names: string[] | undefined) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ key: string; value: { name: string; bytes: Uint8Array }[] | { error: unknown } }>();
  const key = names && `${quizId} ${names.join('/')} ${attempt}`;
  useEffect(() => {
    if (!names || !key) return;
    let cancelled = false;
    Promise.all(
      names.map(async (name) => {
        const response = await fetch(quizImageUrl(quizId, name));
        if (!response.ok) throw new Error(`${name}: HTTP ${response.status}`);
        return { name, bytes: new Uint8Array(await response.arrayBuffer()) };
      }),
    ).then(
      (value) => !cancelled && setResult({ key, value }),
      (error: unknown) => !cancelled && setResult({ key, value: { error } }),
    );
    return () => {
      cancelled = true;
    };
  }, [quizId, names, key]);
  if (!key || result?.key !== key) return undefined;
  return Array.isArray(result.value) ? result.value : { error: result.value.error, retry: () => setAttempt((n) => n + 1) };
}

interface QuizEditorProps {
  catalog: Catalog;
  target: Target;
  source?: string;
  warnings: string[];
}

function QuizEditor({ catalog, target, source, warnings: initialWarnings }: QuizEditorProps) {
  const { t } = useTranslation();
  const toast = useToast();
  const navigate = useNavigate();
  const vocab = useVocabulary(catalog);
  const repo = target.kind === 'repo';
  const editing = repo ? target.path !== undefined : target.quizId !== undefined;
  // From a problem report: the reported question is selected.
  const reported = useReportLink().item;
  useRevealItem(reported);

  const promoted = repo && !!target.promoted;
  // New library quizzes (empty, copied or imported) start hidden: the instructor shares them
  // with batches or makes them public.
  const asNew = useCallback((q: Quiz): Quiz => (repo && !editing ? { ...q, meta: { ...q.meta, visibility: 'hidden' } } : q), [repo, editing]);
  const initial = useMemo(() => {
    if (!source) return { quiz: asNew(emptyQuiz(vocab.courses[0]?.id)), text: '' };
    const parsed = parseQuiz(source, 'quiz.md', { draft: true });
    // A student's quiz: hidden until the instructor shares it or makes it public, and the
    // authors a shared link claims aren't taken over (they become GitHub logins in the repo).
    if (promoted && parsed.quiz) {
      const quiz: Quiz = { ...parsed.quiz, meta: { ...parsed.quiz.meta, visibility: 'hidden', authors: [] } };
      return { quiz, text: serializeQuiz(quiz) };
    }
    if (parsed.quiz && repo && !editing) {
      const quiz = asNew(parsed.quiz);
      return { quiz, text: serializeQuiz(quiz) };
    }
    return { quiz: parsed.quiz, text: source };
  }, [source, vocab.courses, promoted, repo, editing, asNew]);

  // The form edits `quiz`; the Markdown tab edits `text`. Without a valid quiz, only Markdown works.
  // New quizzes also have an Import tab, which replaces both with an imported file.
  const [view, setView] = useState<'form' | 'markdown' | 'import'>(initial.quiz ? 'form' : 'markdown');
  const [warnings, setWarnings] = useState(initialWarnings);
  const [quiz, setQuiz] = useState<Quiz | undefined>(initial.quiz);
  const [text, setText] = useState(initial.text);
  const [issues, setIssues] = useState<string[]>([]);
  // New library quizzes: the id follows the title until the instructor edits it.
  const [customId, setCustomId] = useState<string | undefined>(repo && editing ? initial.quiz?.meta.id : undefined);
  const [newTopics, setNewTopics] = useState<Topic[]>([]);
  // A set added in this pull request; it goes into sets.yml only while the quiz still uses it.
  const [newSet, setNewSet] = useState<ContentSet>();
  const [sha, setSha] = useState(repo ? target.sha : undefined);
  const [publishing, setPublishing] = useState<{ text: string; quiz: Quiz }>();
  const onMain = repo ? (target.images ?? []) : [];
  const loadedId = initial.quiz?.meta.id ?? '';
  const images = useEditImages(() => [
    ...onMain.map((name) => ({ name, url: quizImageUrl(loadedId, name) })),
    ...(repo && target.copyOf ? target.copyOf.images.map(({ name, bytes }) => ({ name, bytes, url: imageObjectUrl(name, bytes) })) : []),
  ]);

  const pageTitle = repo ? (editing ? t('editor.editLibraryTitle') : t('editor.newLibraryTitle')) : editing ? t('editor.editTitle') : t('editor.newTitle');
  usePageTitle(pageTitle);
  const lineMessage = (issue: Issue) => (issue.line ? t('editor.lineIssue', { line: issue.line, message: issue.message }) : issue.message);

  const withId = (q: Quiz): Quiz => ({ ...q, meta: { ...q.meta, id: customId ?? idFromTitle(q.meta.title) } });
  const currentText = view === 'form' && quiz ? serializeQuiz(withId(quiz)) : text;
  // The quiz as loaded, in the editor's own format (hand-written files may be formatted differently).
  const [pristine] = useState(() => (initial.quiz ? serializeQuiz(withId(initial.quiz)) : initial.text));
  const draft = useDraft(repo ? `quiz:${target.path ?? (target.copyOf ? `copy:${target.copyOf.id}` : 'new')}` : `own:${target.kind === 'own' ? (target.quizId ?? 'new') : ''}`, currentText, pristine);

  const load = (next: string) => {
    const parsed = parseQuiz(next, 'quiz.md', { draft: true });
    const loaded = parsed.quiz && asNew(parsed.quiz);
    setText(loaded && loaded !== parsed.quiz ? serializeQuiz(loaded) : next);
    setQuiz(loaded);
    setView(parsed.quiz ? 'form' : 'markdown');
    if (parsed.quiz && customId !== undefined) setCustomId(parsed.quiz.meta.id);
  };

  const toMarkdown = () => {
    if (quiz && view === 'form') setText(serializeQuiz(withId(quiz)));
    setIssues([]);
    setView('markdown');
  };
  const toImport = () => {
    if (quiz && view === 'form') setText(serializeQuiz(withId(quiz)));
    setIssues([]);
    setView('import');
  };
  const toForm = () => {
    const parsed = parseQuiz(text, 'quiz.md', { draft: true });
    if (!parsed.quiz) return setIssues(parsed.issues.map(lineMessage));
    setQuiz(parsed.quiz);
    if (customId !== undefined) setCustomId(parsed.quiz.meta.id);
    setIssues([]);
    setView('form');
  };

  const save = () => {
    const parsed = parseQuiz(currentText, 'quiz.md', { draft: true });
    const problems = [...parsed.issues.filter((i) => i.severity === 'error').map(lineMessage), ...vocabularyProblems(parsed.quiz, catalog, newTopics, t)];
    if (!parsed.quiz?.meta.title.trim()) problems.unshift(t('editor.needsTitle'));
    if (repo && parsed.quiz && !problems.length) {
      const path = target.path ?? `content/quizzes/${parsed.quiz.meta.id}.md`;
      const imageFiles = images.images.map((i) => ({ path: `content/${quizImagesDir(parsed.quiz!.meta.id)}/${i.name}`, text: '', bytes: i.bytes }));
      problems.push(
        ...validateContentFiles([{ path, text: currentText }, ...imageFiles], catalog, newTopics, newSet ? [newSet] : [])
          .filter((i) => i.severity === 'error')
          .map(lineMessage),
      );
    }
    if (problems.length) return setIssues(problems);
    setIssues([]);
    if (repo) return setPublishing({ text: currentText, quiz: parsed.quiz! });
    const id = saveMyQuiz(currentText, target.quizId);
    draft.discard();
    toast(t('quiz.saved'), 'success');
    navigate(`/quizzes/mine/${id}`);
  };

  const original = useMemo(() => (repo && editing ? initial.quiz : undefined), [repo, editing, initial.quiz]);
  // Options of the quiz as loaded keep their ids when their text is edited (answers stay valid).
  const published = useMemo(
    () => new Set(editing ? (initial.quiz?.questions ?? []).flatMap((q) => (q.type === 'single' || q.type === 'multi' ? q.options : q.type === 'rank' ? q.items : []).map((o) => o.id)) : []),
    [editing, initial.quiz],
  );
  const prepare = async (github: GitHub, login: string) => {
    const final = publishing!.quiz;
    const authors = final.meta.authors.includes(login) ? final.meta.authors : [...final.meta.authors, login];
    const quizFile = { ...final, meta: { ...final.meta, authors } };
    const path = (repo && target.path) || `content/quizzes/${final.meta.id}.md`;
    // New images, and the images removed from the quiz.
    const imaged = imageChanges(images.images, onMain, `content/${quizImagesDir(final.meta.id)}`);
    const files: FileChange[] = [{ path, content: serializeQuiz(quizFile) }, ...imaged.files];
    const changes = [...quizChanges(original, final), ...imaged.changes];
    if (promoted) changes.push('Started from a quiz a student shared as a link.');
    if (repo && target.copyOf) changes.push(`Started from a copy of ${target.copyOf.id}.`);
    if (newTopics.length) {
      const topics = await github.getFile('content/topics.yml');
      files.push({ path: 'content/topics.yml', content: topicsYamlAppend(topics?.text ?? '', newTopics) });
      changes.push(`New topic(s): ${newTopics.map((tp) => tp.id).join(', ')}.`);
    }
    if (newSet && final.meta.set === newSet.id) {
      const sets = await github.getFile('content/sets.yml');
      files.push({ path: 'content/sets.yml', content: setsYamlAppend(sets?.text ?? '', [newSet]) });
      changes.push(`New set: ${newSet.id}.`);
    }
    return { files, changes };
  };

  const setMeta = (patch: Partial<Quiz['meta']>) => quiz && setQuiz({ ...quiz, meta: { ...quiz.meta, ...patch } });
  const toggle = <T extends string>(list: T[], id: T, on: boolean) => (on ? [...new Set([...list, id])] : list.filter((x) => x !== id));
  // Quizzes this one can translate: originals (not translations themselves), other than itself.
  const ownId = quiz && withId(quiz).meta.id;
  const originals = catalog.entries.filter((e) => e.type === 'quiz' && !e.translationOf && e.id !== ownId).sort((a, b) => a.title.localeCompare(b.title));
  const allTopics = [...vocab.topics, ...newTopics.map((tp) => ({ id: tp.id, name: tp.name.en, courses: tp.courses }))];
  const allSets = newSet ? [...vocab.sets, { id: newSet.id, name: newSet.name.en }].sort((a, b) => a.name.localeCompare(b.name)) : vocab.sets;

  return (
    <>
      <QuizHeader
        title={pageTitle}
        backTo={repo ? '/quizzes' : target.quizId ? `/quizzes/mine/${target.quizId}` : '/quizzes?tab=mine'}
        actions={
          <Button variant="primary" icon={repo ? <GitPullRequest size={18} /> : <Save size={18} />} onClick={save}>
            {repo ? t('editor.publish') : t('editor.save')}
          </Button>
        }
      />
      {repo && <p className={styles.hint}>{t('editor.repoHint')}</p>}
      {promoted && (
        <p className={styles.warnings} role="status">
          {t('editor.promotedHint')}
        </p>
      )}
      {draft.found && (
        <div className={styles.warnings} role="status">
          {t('editor.draftFound', { date: new Date(draft.found.at).toLocaleString() })}{' '}
          <Button size="s" onClick={() => load(draft.found!.text)}>
            {t('editor.restoreDraft')}
          </Button>{' '}
          <Button size="s" variant="ghost" onClick={draft.discard}>
            {t('editor.discardDraft')}
          </Button>
        </div>
      )}
      {warnings.length > 0 && (
        <ul className={styles.warnings}>
          {warnings.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      )}
      <div role="tablist" aria-label={t('editor.view')} className="tabs">
        <button type="button" role="tab" aria-selected={view === 'form'} onClick={() => view !== 'form' && toForm()}>
          {t('editor.form')}
        </button>
        <button type="button" role="tab" aria-selected={view === 'markdown'} onClick={() => view !== 'markdown' && toMarkdown()}>
          {t('editor.markdown')}
        </button>
        {!editing && (
          <button type="button" role="tab" aria-selected={view === 'import'} onClick={() => view !== 'import' && toImport()}>
            {t('quiz.import')}
          </button>
        )}
      </div>
      <FormError>
        {issues.length > 0 && (
          <ul className={styles.issues}>
            {issues.map((i) => (
              <li key={i}>{i}</li>
            ))}
          </ul>
        )}
      </FormError>

      {view === 'import' ? (
        <QuizFileImport
          onImport={(result) => {
            load(result.source);
            setWarnings(result.warnings);
          }}
        />
      ) : view === 'markdown' || !quiz ? (
        <Field label={t('editor.markdownLabel')} hint={t('editor.markdownHint')}>
          {(p) => <textarea {...p} className={styles.source} spellCheck={false} value={text} onChange={(e) => setText(e.target.value)} />}
        </Field>
      ) : (
        <div className={styles.form}>
          <Card as="section" aria-label={t('editor.details')}>
            <Field label={t('editor.title')}>{(p) => <Input {...p} value={quiz.meta.title} onChange={(e) => setMeta({ title: e.target.value })} />}</Field>
            {repo && (
              <Field label={t('editor.id')} hint={editing ? t('editor.idFixed') : t('editor.idHint')}>
                {(p) => (
                  <Input
                    {...p}
                    value={customId ?? idFromTitle(quiz.meta.title)}
                    readOnly={editing}
                    onChange={(e) => setCustomId(slugify(e.target.value) || undefined)}
                  />
                )}
              </Field>
            )}
            <Field label={t('editor.description')}>
              {(p) => <Input {...p} value={quiz.meta.description ?? ''} onChange={(e) => setMeta({ description: e.target.value || undefined })} />}
            </Field>
            <fieldset className={styles.fieldset}>
              <legend>{t('catalog.filter.course')}</legend>
              <div className={styles.checks}>
                {vocab.courses.map((c) => (
                  <Checkbox key={c.id} label={c.name} checked={quiz.meta.courses.includes(c.id)} onChange={(e) => setMeta({ courses: toggle(quiz.meta.courses, c.id, e.target.checked) })} />
                ))}
              </div>
            </fieldset>
            <fieldset className={styles.fieldset}>
              <legend>{t('catalog.filter.topic')}</legend>
              <div className={styles.checks}>
                {allTopics.map((tp) => (
                  <Checkbox key={tp.id} label={tp.name} checked={quiz.meta.topics.includes(tp.id)} onChange={(e) => setMeta({ topics: toggle(quiz.meta.topics, tp.id, e.target.checked) })} />
                ))}
              </div>
              {repo && (
                <NewTopicForm
                  courses={quiz.meta.courses}
                  taken={allTopics.map((tp) => tp.id)}
                  onAdd={(topic) => {
                    setNewTopics([...newTopics, topic]);
                    setMeta({ topics: [...quiz.meta.topics, topic.id] });
                  }}
                />
              )}
              {newTopics.length > 0 && (
                <ul className={styles.newTopics}>
                  {newTopics.map((tp) => (
                    <li key={tp.id}>
                      {t('editor.newTopicPending', { name: tp.name.en, id: tp.id })}
                      <Button
                        size="s"
                        variant="ghost"
                        icon={<X size={14} />}
                        onClick={() => {
                          setNewTopics(newTopics.filter((x) => x.id !== tp.id));
                          setMeta({ topics: quiz.meta.topics.filter((x) => x !== tp.id) });
                        }}
                      >
                        {t('editor.removeTopic')}
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </fieldset>
            <div className={styles.row}>
              <Field label={t('catalog.filter.lang')}>
                {(p) => (
                  <Select {...p} value={quiz.meta.lang ?? ''} onChange={(e) => setMeta({ lang: (e.target.value || undefined) as 'en' | 'de' | undefined })}>
                    <option value="">{t('editor.langDefault')}</option>
                    <option value="en">{t('language.en')}</option>
                    <option value="de">{t('language.de')}</option>
                  </Select>
                )}
              </Field>
              <Field label={t('editor.passPercent')}>
                {(p) => (
                  <Input
                    {...p}
                    type="number"
                    min={0}
                    max={100}
                    value={quiz.meta.passPercent ?? ''}
                    onChange={(e) => setMeta({ passPercent: e.target.value === '' ? undefined : Math.max(0, Math.min(100, Number(e.target.value))) })}
                  />
                )}
              </Field>
            </div>
            {repo && (
              <>
                <div className={styles.row}>
                  <Field label={t('editor.visibility')} hint={t('editor.visibilityHint')}>
                    {(p) => (
                      <Select {...p} value={quiz.meta.visibility} onChange={(e) => setMeta({ visibility: e.target.value as 'public' | 'hidden' })}>
                        <option value="public">{t('editor.public')}</option>
                        <option value="hidden">{t('editor.hidden')}</option>
                      </Select>
                    )}
                  </Field>
                  <Field label={t('editor.timePerQuestion')}>
                    {(p) => (
                      <Input
                        {...p}
                        type="number"
                        min={5}
                        max={600}
                        value={quiz.meta.timePerQuestion}
                        onChange={(e) => setMeta({ timePerQuestion: Math.max(5, Math.min(600, Math.round(Number(e.target.value)) || 30)) })}
                      />
                    )}
                  </Field>
                </div>
                <fieldset className={styles.fieldset}>
                  <legend>{t('editor.modes')}</legend>
                  <div className={styles.checks}>
                    {QUIZ_MODES.map((m) => (
                      <Checkbox
                        key={m}
                        label={t(`editor.mode.${m}`)}
                        checked={quiz.meta.modes.includes(m)}
                        onChange={(e) => {
                          const modes = toggle(quiz.meta.modes, m, e.target.checked);
                          if (modes.length) setMeta({ modes });
                        }}
                      />
                    ))}
                  </div>
                </fieldset>
                <Checkbox checked={quiz.meta.shuffleOptions} onChange={(e) => setMeta({ shuffleOptions: e.target.checked })} label={t('editor.shuffle')} />
                <div className={styles.row}>
                  <Field label={t('catalog.filter.set')} hint={t('editor.setHint')}>
                    {(p) => (
                      <Select {...p} value={quiz.meta.set ?? ''} onChange={(e) => setMeta({ set: e.target.value || undefined })}>
                        <option value="">{t('editor.noSet')}</option>
                        {allSets.map((st) => (
                          <option key={st.id} value={st.id}>
                            {st.name}
                          </option>
                        ))}
                      </Select>
                    )}
                  </Field>
                  <Field label={t('editor.order')} hint={t('editor.orderHint')}>
                    {(p) => (
                      <Input
                        {...p}
                        type="number"
                        value={quiz.meta.order ?? ''}
                        onChange={(e) => setMeta({ order: e.target.value === '' ? undefined : Number(e.target.value) })}
                      />
                    )}
                  </Field>
                </div>
                {newSet ? (
                  <ul className={styles.newTopics}>
                    <li>
                      {t('editor.newSetPending', { name: newSet.name.en, id: newSet.id })}
                      <Button
                        size="s"
                        variant="ghost"
                        icon={<X size={14} />}
                        onClick={() => {
                          setNewSet(undefined);
                          if (quiz.meta.set === newSet.id) setMeta({ set: undefined });
                        }}
                      >
                        {t('editor.removeTopic')}
                      </Button>
                    </li>
                  </ul>
                ) : (
                  <NewSetForm
                    taken={vocab.sets.map((st) => st.id)}
                    onAdd={(set) => {
                      setNewSet(set);
                      setMeta({ set: set.id });
                    }}
                  />
                )}
                <Field label={t('editor.translationOf')} hint={t('editor.translationOfHint')}>
                  {(p) => (
                    <Select {...p} value={quiz.meta.translationOf ?? ''} onChange={(e) => setMeta({ translationOf: e.target.value || undefined })}>
                      <option value="">{t('editor.noTranslation')}</option>
                      {originals.map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.title} ({t(`language.${e.lang}`)})
                        </option>
                      ))}
                    </Select>
                  )}
                </Field>
              </>
            )}
            <Field label={t('editor.intro')}>
              {(p) => <textarea {...p} className={styles.textarea} rows={2} value={quiz.intro} onChange={(e) => setQuiz({ ...quiz, intro: e.target.value })} />}
            </Field>
          </Card>

          <ol className={styles.questions}>
            {quiz.questions.map((q, i) => (
              <QuestionEditor
                key={q.id}
                question={q}
                index={i}
                count={quiz.questions.length}
                selected={q.id === reported}
                published={published}
                canHide={repo}
                onChange={(next) => setQuiz({ ...quiz, questions: quiz.questions.map((x) => (x.id === q.id ? next : x)) })}
                onDelete={() => setQuiz({ ...quiz, questions: quiz.questions.filter((x) => x.id !== q.id) })}
                onMove={(delta) => {
                  const next = [...quiz.questions];
                  const [moved] = next.splice(i, 1);
                  next.splice(i + delta, 0, moved!);
                  setQuiz({ ...quiz, questions: next });
                }}
              />
            ))}
          </ol>
          <Button icon={<Plus size={18} />} onClick={() => setQuiz({ ...quiz, questions: [...quiz.questions, newQuestion('single', new Set(quiz.questions.map((q) => q.id)))] })}>
            {t('editor.addQuestion')}
          </Button>
        </div>
      )}

      {repo && (
        <ImagesPanel
          id="quiz-images"
          hint={t('editor.imagesHint', { kb: MAX_IMAGE_BYTES / 1024 })}
          images={images.images}
          onAdd={(files) => void images.add(files).then(setIssues)}
          onRemove={images.remove}
        />
      )}

      {publishing && (
        <PublishDialog
          title={editing ? t('editor.prUpdate', { title: publishing.quiz.meta.title }) : t('editor.prNew', { title: publishing.quiz.meta.title })}
          branchHint={`quiz-${publishing.quiz.meta.id}`}
          prepare={prepare}
          conflict={repo && target.path && sha ? { path: target.path, sha, mine: publishing.text } : undefined}
          link={`${location.origin}${location.pathname}#/quizzes/${publishing.quiz.meta.id}`}
          onUseMain={(mainText, mainSha) => {
            load(mainText);
            setSha(mainSha);
          }}
          onPublished={() => draft.discard()}
          onClose={() => setPublishing(undefined)}
        />
      )}
    </>
  );
}

/** Courses and topics must exist (or be added in this pull request), like the content build checks. */
function vocabularyProblems(quiz: Quiz | undefined, catalog: Catalog, newTopics: Topic[], t: TFunction): string[] {
  if (!quiz) return [];
  const problems: string[] = [];
  if (!quiz.meta.courses.length) problems.push(t('editor.needsCourse'));
  const courses = new Set(catalog.courses.map((c) => c.id));
  const topics = new Set([...catalog.topics, ...newTopics].map((tp) => tp.id));
  for (const c of quiz.meta.courses) if (!courses.has(c)) problems.push(t('editor.unknownCourse', { id: c }));
  for (const tp of [...quiz.meta.topics, ...quiz.questions.flatMap((q) => q.topics ?? [])]) if (!topics.has(tp)) problems.push(t('editor.unknownTopic', { id: tp }));
  return problems;
}
