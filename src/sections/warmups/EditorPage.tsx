import { Download, Eye, FileUp, GitPullRequest, Save, ShieldCheck, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams, useSearchParams } from 'react-router';
import { NotFound } from '../../app/NotFound';
import { RequireInstructor } from '../../app/RequireInstructor';
import { usePageTitle } from '../../app/usePageTitle';
import { useVocabulary } from '../../catalog/useCatalog';
import { WithCatalog } from '../../catalog/WithCatalog';
import { addMissingHeadingIds } from '../../content/ids';
import { notebookSolutions } from '../../content/importers/notebook';
import { slugify, splitFrontMatter } from '../../content/markdown';
import type { Catalog, CatalogEntry } from '../../content/schema';
import type { ContentSet, Topic } from '../../content/vocabSchema';
import { DEFAULT_TIMEOUT, newTaskId, type CodeLanguage, type Warmup, type WarmupMeta } from '../../content/warmups/model';
import { parseWarmup } from '../../content/warmups/parse';
import { serializeWarmup, serializeWarmupFrontMatter } from '../../content/warmups/serialize';
import { ConnectGitHub, GitHubLoadError, NewSetForm, NewTopicForm, selectInSource, useGitHubFile, useReportLink } from '../../publish/editorParts';
import type { FileChange, GitHub } from '../../publish/github';
import { PublishDialog } from '../../publish/PublishDialog';
import { readDraft, saveDraft, useDraft } from '../../publish/useDraft';
import { setsYamlAppend, topicsYamlAppend, validateContentFile } from '../../publish/validate';
import { pythonRunner, RunTimeout, sqlRunner } from '../../runners';
import { verifyPythonSolutions } from '../../runners/pythonCore';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Checkbox, Field, FormError, Input, Select } from '../../ui/Field';
import { Skeleton } from '../../ui/Skeleton';
import { useToast } from '../../ui/Toast';
import { NEW_DRAFT } from './drafts';
import { downloadFiles, fitsInDraft, pendingFiles, pendingRef, readDraftData, saveDraftData, type PendingDataset } from './pendingData';
import { WarmupPreview } from './WarmupPreview';
import styles from './Warmups.module.css';

const newDraftId = () => Math.random().toString(36).slice(2, 10);

/** Starts a draft of a new warmup (e.g. from the importer) with its new dataset, if any; returns its id. */
export function startWarmupDraft(text: string, data?: PendingDataset, id = newDraftId()): string {
  saveDraft(NEW_DRAFT + id, text);
  saveDraftData(NEW_DRAFT + id, data);
  return id;
}

const TEMPLATES: Record<CodeLanguage, string> = {
  sql: `Introduction for the students (optional).

## First task {#t-1}

What should the students find out? Say which columns the result should have.

### Hint

A nudge in the right direction.

### Solution

\`\`\`sql
SELECT 1;
\`\`\`
`,
  python: `Introduction for the students (optional).

### Setup

\`\`\`python
import pandas as pd
\`\`\`

## First task {#t-1 check=variable:answer}

What should the students compute? Name the variable that holds the result.

### Hint

A nudge in the right direction.

### Starter

\`\`\`python
# Your code here
\`\`\`

### Solution

\`\`\`python
answer = 42
\`\`\`
`,
};

/** Instructors: a new warmup (/warmups/repo/new?draft=<id>), empty, from a draft or from the importer (&from=import). */
export function RepoNewWarmupPage() {
  const { t } = useTranslation();
  usePageTitle(t('warmupEditor.newTitle'));
  const [params, setParams] = useSearchParams();
  const draftId = params.get('draft');
  // Every new warmup is a draft of its own, so several can be in progress.
  useEffect(() => {
    if (!draftId) setParams((p) => ({ ...Object.fromEntries(p), draft: newDraftId() }), { replace: true });
  }, [draftId, setParams]);
  if (!draftId) return null;
  const key = NEW_DRAFT + draftId;
  return (
    <RequireInstructor>
      <WithCatalog>
        {(catalog) => <WarmupEditor key={key} catalog={catalog} draftKey={key} source={readDraft(key)?.text} data={readDraftData(key)} fromImport={params.get('from') === 'import'} />}
      </WithCatalog>
    </RequireInstructor>
  );
}

/** Instructors: edit a warmup (/warmups/:id/edit), starting from the file on main. */
export function RepoEditWarmupPage() {
  const { t } = useTranslation();
  usePageTitle(t('warmupEditor.editTitle'));
  const { id } = useParams();
  return (
    <RequireInstructor>
      <WithCatalog>
        {(catalog) => {
          const entry = catalog.entries.find((e) => e.type === 'warmup' && e.id === id);
          return entry?.source ? <LoadWarmup catalog={catalog} entry={entry} /> : <NotFound />;
        }}
      </WithCatalog>
    </RequireInstructor>
  );
}

function LoadWarmup({ catalog, entry }: { catalog: Catalog; entry: CatalogEntry }) {
  const { t } = useTranslation();
  const path = `content/${entry.source}`;
  const file = useGitHubFile(path);
  // Opened from the drafts list (?draft): the draft, compared with the file on main.
  const [params] = useSearchParams();
  const [draft] = useState(() => (params.has('draft') ? readDraft(`warmup:${path}`)?.text : undefined));
  if (file.status === 'connect') return <ConnectGitHub title={t('warmupEditor.editTitle')} publisher={file.publisher} />;
  if (file.status === 'loading') return <Skeleton lines={8} />;
  if (file.status === 'error') return <GitHubLoadError path={path} error={file.error} retry={file.retry} />;
  return <WarmupEditor catalog={catalog} path={path} sha={file.sha} source={draft ?? file.text} published={file.text} draftKey={`warmup:${path}`} />;
}

const emptyMeta = (catalog: Catalog): WarmupMeta => ({
  id: '',
  title: '',
  courses: catalog.courses[0] ? [catalog.courses[0].id] : [],
  topics: [],
  // New library content starts hidden: the instructor shares it with batches or makes it public.
  visibility: 'hidden',
  authors: [],
  language: 'sql',
  packages: [],
  ...(catalog.datasets[0] ? { dataset: catalog.datasets[0].id } : {}),
});

type SolutionCheck = { task: string; status: 'ok' | 'error' | 'differs'; message?: string; rows?: number; alternative?: number };

/** Warmup editor: details as a form, the tasks as Markdown (format: content/README.md). */
interface WarmupEditorProps {
  catalog: Catalog;
  /** Editing a published warmup: its file, the commit it was read at and its text on main. */
  path?: string;
  sha?: string;
  published?: string;
  /** What the editor starts with: the published file, a draft, or nothing (the template). */
  source?: string;
  draftKey: string;
  data?: PendingDataset;
  fromImport?: boolean;
}

/** The front matter as the form writes it, and the Markdown below it. */
function editorText(source: string, path: string, catalog: Catalog) {
  const meta = parseWarmup(source, path, { draft: true }).warmup?.meta ?? emptyMeta(catalog);
  const body = splitFrontMatter(source).body.replace(/^\n+/, '');
  return { meta, body, text: `${serializeWarmupFrontMatter(meta)}\n${body.replace(/\n*$/, '\n')}` };
}

function WarmupEditor({ catalog, path, sha, published, source, draftKey, data: initialData, fromImport = false }: WarmupEditorProps) {
  const { t } = useTranslation();
  const toast = useToast();
  const vocab = useVocabulary(catalog);
  const editing = path !== undefined;
  const initial = useMemo(() => (source ? editorText(source, path ?? 'warmup.md', catalog) : { meta: emptyMeta(catalog), body: TEMPLATES.sql }), [source, path, catalog]);
  const [meta, setMetaState] = useState(initial.meta);
  const [body, setBody] = useState(initial.body);
  // From a problem report: the reported task's heading is selected in the Markdown.
  const reported = useReportLink().item;
  const sourceField = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (reported && sourceField.current) selectInSource(sourceField.current, reported);
  }, [reported]);
  const [customId, setCustomId] = useState<string | undefined>(editing || initial.meta.id ? initial.meta.id : undefined);
  const [newTopics, setNewTopics] = useState<Topic[]>([]);
  // A set added in this pull request; it goes into sets.yml only while the warmup still uses it.
  const [newSet, setNewSet] = useState<ContentSet>();
  const [problems, setProblems] = useState<string[]>([]);
  const [checks, setChecks] = useState<SolutionCheck[]>();
  const [checking, setChecking] = useState(false);
  const [publishing, setPublishing] = useState<string>();
  const [preview, setPreview] = useState<Warmup>();
  // A new dataset that comes with the warmup (from the importer), published in the same pull request.
  const [data, setData] = useState(initialData);
  useEffect(() => {
    saveDraftData(draftKey, data);
  }, [draftKey, data]);
  const dataKept = !data || fitsInDraft(data);
  const dataRef = useMemo(() => (data ? pendingRef(data) : undefined), [data]);
  const allDatasets = useMemo(() => (dataRef ? [...catalog.datasets, dataRef] : catalog.datasets), [catalog.datasets, dataRef]);
  const title = editing ? t('warmupEditor.editTitle') : t('warmupEditor.newTitle');

  const id = customId ?? slugify(meta.title);
  // Tasks without an id get one, as `npm run content:ids` would.
  const withIds = (text: string) => addMissingHeadingIds(text, newTaskId) ?? text;
  const text = `${serializeWarmupFrontMatter({ ...meta, id })}\n${body.replace(/\n*$/, '\n')}`;
  // A published warmup or an untouched template is no draft; a new warmup from a draft or the importer always is.
  const [pristine] = useState(() => (published !== undefined ? editorText(published, path ?? 'warmup.md', catalog).text : source ? '' : text));
  const draft = useDraft(draftKey, text, pristine);
  const filePath = path ?? `content/warmups/${id}.md`;
  const parsed = useMemo(() => parseWarmup(withIds(text), filePath.replace(/^content\//, ''), { draft: true }), [text, filePath]);

  const setMeta = (patch: Partial<WarmupMeta>) => setMetaState((m) => ({ ...m, ...patch }));
  const toggle = (list: string[], value: string, on: boolean) => (on ? [...new Set([...list, value])] : list.filter((x) => x !== value));
  const allTopics = [...vocab.topics, ...newTopics.map((tp) => ({ id: tp.id, name: tp.name.en, courses: tp.courses }))];
  const allSets = newSet ? [...vocab.sets, { id: newSet.id, name: newSet.name.en }].sort((a, b) => a.name.localeCompare(b.name)) : vocab.sets;
  const dataset = allDatasets.find((d) => d.id === meta.dataset) ?? null;
  // SQL needs a database; Python reads any dataset's files.
  const datasets = allDatasets.filter((d) => meta.language === 'python' || d.kind === 'sqlite');
  const withData = data && meta.dataset === data.id;
  const [packages, setPackages] = useState(meta.packages.join(', '));

  const setLanguage = (language: CodeLanguage) => {
    setMeta({ language, ...(language === 'sql' ? { packages: [] } : {}), ...(language === 'sql' && dataset?.kind === 'files' ? { dataset: undefined } : {}) });
    if (language === 'sql') setPackages('');
    // An untouched template follows the language.
    if (body === TEMPLATES[meta.language]) setBody(TEMPLATES[language]);
  };

  const restore = (next: string) => {
    const restored = parseWarmup(next, 'draft.md', { draft: true }).warmup;
    if (restored) {
      setMetaState(restored.meta);
      setPackages(restored.meta.packages.join(', '));
    }
    setBody(splitFrontMatter(next).body.replace(/^\n+/, ''));
  };

  /** Python: every solution in order in one namespace, checked as the students' "Check" will. */
  const checkPythonSolutions = async (warmup: NonNullable<typeof parsed.warmup>): Promise<SolutionCheck[]> => {
    const timeoutMs = (meta.timeout ?? DEFAULT_TIMEOUT.python) * 1000;
    await pythonRunner.prepare(meta.packages, dataset);
    const reports = await verifyPythonSolutions(
      {
        restart: (setup) => pythonRunner.restart(setup, timeoutMs),
        run: (code, name, setup) => pythonRunner.run(code, name, setup, timeoutMs),
        check: (code, name, spec, setup) => pythonRunner.check(code, name, spec, setup, timeoutMs),
      },
      warmup,
    );
    return reports.map((r) => ({
      task: r.title,
      status: r.status === 'fails' ? 'differs' : r.status,
      ...(r.message ? { message: r.message } : {}),
      ...(r.alternative ? { alternative: r.alternative } : {}),
    }));
  };

  /** Runs every solution and alternative on the dataset, as the students' "Check" will. */
  const checkSolutions = async () => {
    const warmup = parsed.warmup;
    if (!warmup) return;
    setChecking(true);
    const results: SolutionCheck[] = [];
    try {
      if (warmup.meta.language === 'python') results.push(...(await checkPythonSolutions(warmup)));
      else for (const task of warmup.tasks.filter((x) => x.solution !== undefined)) {
        const setup = [warmup.setup, task.setup].filter(Boolean).join(';\n');
        const run = await sqlRunner.run(dataset, setup, task.solution!);
        if (!run.ok) {
          results.push({ task: task.title, status: 'error', message: run.error });
          continue;
        }
        let status: SolutionCheck['status'] = 'ok';
        for (const alternative of task.alternatives) {
          const c = await sqlRunner.check(dataset, setup, alternative, task.solution!, { tolerance: task.tolerance, columns: task.columns, ordered: task.check === 'result-ordered' });
          if (!c.ok || !c.verdict.ok) status = 'differs';
        }
        results.push({ task: task.title, status, rows: run.rowCount });
      }
    } catch (err) {
      results.push({ task: '', status: 'error', message: err instanceof RunTimeout ? t('warmup.timeout', { seconds: meta.timeout ?? DEFAULT_TIMEOUT[meta.language] }) : t('warmup.failed') });
    } finally {
      setChecks(results);
      setChecking(false);
    }
  };

  const publish = () => {
    const found: string[] = [];
    if (!meta.title.trim()) found.push(t('editor.needsTitle'));
    if (!meta.courses.length) found.push(t('editor.needsCourse'));
    if (!found.length) {
      found.push(
        ...validateContentFile(filePath, withIds(text), { ...catalog, datasets: allDatasets }, newTopics, newSet ? [newSet] : [])
          .filter((i) => i.severity === 'error')
          .map((i) => (i.line ? t('editor.lineIssue', { line: i.line, message: i.message }) : i.message)),
      );
    }
    setProblems(found);
    if (!found.length) setPublishing(withIds(text));
  };

  const prepare = async (github: GitHub, login: string) => {
    const authors = meta.authors.includes(login) ? meta.authors : [...meta.authors, login];
    const final = withIds(`${serializeWarmupFrontMatter({ ...meta, id, authors })}\n${body.replace(/\n*$/, '\n')}`);
    const files: FileChange[] = [{ path: filePath, content: final }];
    const changes = [editing ? `Warmup "${meta.title}" updated.` : `New warmup "${meta.title}" (${parsed.warmup?.tasks.length ?? 0} tasks).`];
    if (withData) {
      files.push(...pendingFiles(data));
      changes.push(`New dataset ${data.id}${data.source ? ` (a copy of ${data.source})` : ''}.`);
    }
    if (newTopics.length) {
      const topics = await github.getFile('content/topics.yml');
      files.push({ path: 'content/topics.yml', content: topicsYamlAppend(topics?.text ?? '', newTopics) });
      changes.push(`New topic(s): ${newTopics.map((tp) => tp.id).join(', ')}.`);
    }
    if (newSet && meta.set === newSet.id) {
      const sets = await github.getFile('content/sets.yml');
      files.push({ path: 'content/sets.yml', content: setsYamlAppend(sets?.text ?? '', [newSet]) });
      changes.push(`New set: ${newSet.id}.`);
    }
    return { files, changes };
  };

  const download = () =>
    downloadFiles(id || 'warmup', [{ path: filePath, content: withIds(text) }, ...(withData ? pendingFiles(data).map((f) => ({ path: f.path, content: f.content ?? '' })) : [])]);

  /** Fills in the solutions a notebook has for tasks that have none yet (matched by order, like the importer). */
  const addSolutions = async (file: File | undefined) => {
    if (!file) return;
    const solutions = notebookSolutions((await file.text()).replace(/\r\n?/g, '\n'));
    const warmup = parsed.warmup;
    if (!solutions?.length || !warmup) {
      toast(t('warmupEditor.solutionsFailed'), 'error');
      return;
    }
    let added = 0;
    const tasks = warmup.tasks.map((task, i) => {
      const code = solutions[i];
      if (task.solution !== undefined || !code) return task;
      added++;
      return { ...task, solution: code };
    });
    setBody(splitFrontMatter(serializeWarmup({ ...warmup, tasks })).body.replace(/^\n+/, ''));
    toast(t('warmupEditor.solutionsAdded', { count: added, found: solutions.length, total: warmup.tasks.length }));
  };

  const errors = parsed.issues.filter((i) => i.severity === 'error');
  return (
    <>
      <Link to={fromImport ? '/warmups/import' : editing ? `/warmups/${initial.meta.id}` : '/warmups'} className={styles.back}>
        ← {fromImport ? t('warmupEditor.backToImport') : t('warmup.back')}
      </Link>
      <div className={styles.editorHeader}>
        <h1>{title}</h1>
        <div className={styles.actions}>
          <Button icon={<ShieldCheck size={18} />} onClick={() => void checkSolutions()} disabled={checking || !parsed.warmup}>
            {checking ? t('warmup.checking') : t('warmupEditor.checkSolutions')}
          </Button>
          <Button icon={<Eye size={18} />} onClick={() => parsed.warmup && setPreview({ ...parsed.warmup, meta: { ...parsed.warmup.meta, id } })} disabled={!parsed.warmup}>
            {preview ? t('warmupEditor.updatePreview') : t('warmupEditor.preview')}
          </Button>
          <Button
            icon={<Save size={18} />}
            onClick={() => {
              saveDraft(draftKey, text);
              toast(t('warmupEditor.draftSaved'));
            }}
          >
            {t('warmupEditor.saveDraft')}
          </Button>
          <Button icon={<Download size={18} />} onClick={download}>
            {t('warmupEditor.download')}
          </Button>
          <Button variant="primary" icon={<GitPullRequest size={18} />} onClick={publish}>
            {t('editor.publish')}
          </Button>
        </div>
      </div>
      <p className={styles.muted}>{editing ? t('editor.repoHint') : t('warmupEditor.draftHint')}</p>
      {editing && source === published && draft.found && (
        <div className={styles.notice} role="status">
          {t('editor.draftFound', { date: new Date(draft.found.at).toLocaleString() })}{' '}
          <Button size="s" onClick={() => restore(draft.found!.text)}>
            {t('editor.restoreDraft')}
          </Button>{' '}
          <Button size="s" variant="ghost" onClick={draft.discard}>
            {t('editor.discardDraft')}
          </Button>
        </div>
      )}
      <FormError>
        {problems.length > 0 && (
          <ul>
            {problems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        )}
      </FormError>

      <Card as="section" className={styles.details} aria-label={t('editor.details')}>
        <Field label={t('editor.title')}>{(p) => <Input {...p} value={meta.title} onChange={(e) => setMeta({ title: e.target.value })} />}</Field>
        <Field label={t('editor.id')} hint={editing ? t('editor.idFixed') : t('editor.idHint')}>
          {(p) => <Input {...p} value={id} readOnly={editing} onChange={(e) => setCustomId(slugify(e.target.value) || undefined)} />}
        </Field>
        <Field label={t('editor.description')}>{(p) => <Input {...p} value={meta.description ?? ''} onChange={(e) => setMeta({ description: e.target.value || undefined })} />}</Field>
        <fieldset className={styles.fieldset}>
          <legend>{t('catalog.filter.course')}</legend>
          <div className={styles.checks}>
            {vocab.courses.map((c) => (
              <Checkbox key={c.id} label={c.name} checked={meta.courses.includes(c.id)} onChange={(e) => setMeta({ courses: toggle(meta.courses, c.id, e.target.checked) })} />
            ))}
          </div>
        </fieldset>
        <fieldset className={styles.fieldset}>
          <legend>{t('catalog.filter.topic')}</legend>
          <div className={styles.checks}>
            {allTopics.map((tp) => (
              <Checkbox key={tp.id} label={tp.name} checked={meta.topics.includes(tp.id)} onChange={(e) => setMeta({ topics: toggle(meta.topics, tp.id, e.target.checked) })} />
            ))}
          </div>
          <NewTopicForm
            courses={meta.courses}
            taken={allTopics.map((tp) => tp.id)}
            onAdd={(topic) => {
              setNewTopics([...newTopics, topic]);
              setMeta({ topics: [...meta.topics, topic.id] });
            }}
          />
          {newTopics.map((tp) => (
            <p key={tp.id} className={styles.muted}>
              {t('editor.newTopicPending', { name: tp.name.en, id: tp.id })}{' '}
              <Button size="s" variant="ghost" icon={<X size={14} />} onClick={() => {
                setNewTopics(newTopics.filter((x) => x.id !== tp.id));
                setMeta({ topics: meta.topics.filter((x) => x !== tp.id) });
              }}>
                {t('editor.removeTopic')}
              </Button>
            </p>
          ))}
        </fieldset>
        <div className={styles.row}>
          <Field label={t('warmupEditor.language')}>
            {(p) => (
              <Select {...p} value={meta.language} onChange={(e) => setLanguage(e.target.value as CodeLanguage)}>
                <option value="sql">SQL</option>
                <option value="python">Python</option>
              </Select>
            )}
          </Field>
          {meta.language === 'python' && (
            <Field label={t('warmupEditor.packages')} hint={t('warmupEditor.packagesHint')}>
              {(p) => (
                <Input
                  {...p}
                  value={packages}
                  onChange={(e) => {
                    setPackages(e.target.value);
                    setMeta({ packages: e.target.value.split(/[\s,]+/).filter(Boolean) });
                  }}
                />
              )}
            </Field>
          )}
          <Field label={t('warmupEditor.timeout')} hint={t('warmupEditor.timeoutHint', { seconds: DEFAULT_TIMEOUT[meta.language] })}>
            {(p) => <Input {...p} type="number" min={1} max={600} value={meta.timeout ?? ''} onChange={(e) => setMeta({ timeout: e.target.value === '' ? undefined : Math.min(600, Math.max(1, Math.round(Number(e.target.value)))) })} />}
          </Field>
        </div>
        <div className={styles.row}>
          <Field label={t('warmupEditor.dataset')}>
            {(p) => (
              <Select {...p} value={meta.dataset ?? ''} onChange={(e) => setMeta({ dataset: e.target.value || undefined })}>
                <option value="">{meta.language === 'python' ? t('warmupEditor.noData') : t('warmupEditor.noDataset')}</option>
                {datasets.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label={t('catalog.filter.set')} hint={t('editor.setHint')}>
            {(p) => (
              <Select {...p} value={meta.set ?? ''} onChange={(e) => setMeta({ set: e.target.value || undefined })}>
                <option value="">{t('editor.noSet')}</option>
                {allSets.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label={t('warmupEditor.series')} hint={t('warmupEditor.seriesHint')}>
            {(p) => <Input {...p} value={meta.series ?? ''} onChange={(e) => setMeta({ series: slugify(e.target.value) || undefined })} />}
          </Field>
          <Field label={t('warmupEditor.order')}>
            {(p) => <Input {...p} type="number" min={0} value={meta.order ?? ''} onChange={(e) => setMeta({ order: e.target.value === '' ? undefined : Math.max(0, Math.round(Number(e.target.value))) })} />}
          </Field>
          <Field label={t('editor.visibility')}>
            {(p) => (
              <Select {...p} value={meta.visibility} onChange={(e) => setMeta({ visibility: e.target.value as 'public' | 'hidden' })}>
                <option value="public">{t('editor.public')}</option>
                <option value="hidden">{t('editor.hidden')}</option>
              </Select>
            )}
          </Field>
        </div>
        {newSet ? (
          <p className={styles.muted}>
            {t('editor.newSetPending', { name: newSet.name.en, id: newSet.id })}{' '}
            <Button size="s" variant="ghost" icon={<X size={14} />} onClick={() => {
              setNewSet(undefined);
              if (meta.set === newSet.id) setMeta({ set: undefined });
            }}>
              {t('editor.removeTopic')}
            </Button>
          </p>
        ) : (
          <NewSetForm
            taken={vocab.sets.map((st) => st.id)}
            onAdd={(set) => {
              setNewSet(set);
              setMeta({ set: set.id });
            }}
          />
        )}
      </Card>

      {data && (
        <div className={styles.notice} role="status">
          <p>
            {t('warmupEditor.newDataset', { title: data.title, id: data.id, files: data.files.map((f) => f.name).join(', ') })}{' '}
            {!withData && t('warmupEditor.newDatasetUnused')}
          </p>
          {!dataKept && <p>{t('warmupEditor.dataNotKept')}</p>}
          <Button
            size="s"
            variant="ghost"
            icon={<X size={14} />}
            onClick={() => {
              setData(undefined);
              if (meta.dataset === data.id) setMeta({ dataset: undefined });
            }}
          >
            {t('warmupEditor.removeDataset')}
          </Button>
        </div>
      )}

      {meta.language === 'python' && (
        <div className={styles.row}>
          <label className={styles.fileButton} data-secondary>
            <FileUp size={18} aria-hidden="true" />
            {t('warmupEditor.solutionsFromNotebook')}
            <input
              type="file"
              accept=".ipynb,.py"
              onChange={(e) => {
                void addSolutions(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </label>
          <span className={styles.muted}>{t('warmupEditor.solutionsFromNotebookHint')}</span>
        </div>
      )}

      <Field label={t('warmupEditor.tasks')} hint={t('warmupEditor.tasksHint')}>
        {(p) => <textarea {...p} ref={sourceField} className={styles.source} spellCheck={false} value={body} onChange={(e) => setBody(e.target.value)} />}
      </Field>
      <div aria-live="polite">
        {errors.length > 0 ? (
          <ul className={styles.issues}>
            {errors.map((i, n) => (
              <li key={n}>{i.line ? t('editor.lineIssue', { line: i.line, message: i.message }) : i.message}</li>
            ))}
          </ul>
        ) : (
          <p className={styles.muted}>
            {t('warmupEditor.parsed', { count: parsed.warmup?.tasks.length ?? 0, solutions: parsed.warmup?.tasks.filter((x) => x.solution !== undefined).length ?? 0 })}
          </p>
        )}
        {checks && (
          <ul className={styles.checkList}>
            {checks.map((c, n) => (
              <li key={n} data-status={c.status}>
                <strong>{c.alternative ? t('warmupEditor.alternativeOf', { task: c.task, n: c.alternative }) : c.task}</strong>:{' '}
                {meta.language === 'python' ? (
                  c.status === 'ok' ? (
                    t('warmupEditor.pythonOk')
                  ) : (
                    <>
                      {c.status === 'differs' ? t('warmupEditor.pythonFails') : t('warmupEditor.pythonError')}
                      {c.message && <pre className={styles.stdout}>{c.message}</pre>}
                    </>
                  )
                ) : c.status === 'ok' ? (
                  t('warmupEditor.solutionOk', { count: c.rows ?? 0 })
                ) : c.status === 'differs' ? (
                  t('warmupEditor.alternativeDiffers')
                ) : (
                  c.message
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {preview && <WarmupPreview key={JSON.stringify(preview)} warmup={preview} dataset={dataset} onClose={() => setPreview(undefined)} />}

      {publishing && (
        <PublishDialog
          title={editing ? t('warmupEditor.prUpdate', { title: meta.title }) : t('warmupEditor.prNew', { title: meta.title })}
          branchHint={`warmup-${id}`}
          prepare={prepare}
          conflict={path && sha ? { path, sha, mine: publishing } : undefined}
          link={`${location.origin}${location.pathname}#/warmups/${id}`}
          onUseMain={(mainText) => restore(mainText)}
          onPublished={() => {
            draft.discard();
            saveDraftData(draftKey, undefined);
          }}
          onClose={() => setPublishing(undefined)}
        />
      )}
    </>
  );
}
