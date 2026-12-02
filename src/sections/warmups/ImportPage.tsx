import { Download, FileUp, GitPullRequest, Pencil } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { RequireInstructor } from '../../app/RequireInstructor';
import { usePageTitle } from '../../app/usePageTitle';
import { useVocabulary } from '../../catalog/useCatalog';
import { WithCatalog } from '../../catalog/WithCatalog';
import { findDataUrls, importNotebook, withSnapshot } from '../../content/importers/notebook';
import { importSqlWarmups } from '../../content/importers/sqlWarmups';
import { formatIssue, type Issue } from '../../content/issues';
import { slugify } from '../../content/markdown';
import type { Catalog } from '../../content/schema';
import type { DatasetRef, Warmup } from '../../content/warmups/model';
import { serializeWarmup } from '../../content/warmups/serialize';
import type { FileChange, GitHub } from '../../publish/github';
import { PublishDialog } from '../../publish/PublishDialog';
import { validateContentFile } from '../../publish/validate';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Checkbox, Field, FormError, Select } from '../../ui/Field';
import { QuizHeader } from '../quizzes/QuizHeader';
import { handOverWarmup } from './EditorPage';
import styles from './Warmups.module.css';

/** Instructors: SQL warmup scripts or Python notebooks (tasks, and optionally the same with solutions) into warmups. */
export function ImportPage() {
  const { t } = useTranslation();
  usePageTitle(t('warmup.importTitle'));
  return (
    <RequireInstructor>
      <QuizHeader title={t('warmup.importTitle')} backTo="/warmups" backLabel={t('warmup.back')} />
      <WithCatalog>{(catalog) => <Importer catalog={catalog} />}</WithCatalog>
    </RequireInstructor>
  );
}

/** A URL's data downloaded into a new dataset that goes into the same pull request. */
interface Snapshot {
  literal: string;
  url: string;
  ref: DatasetRef;
  text: string;
}

const isNotebook = (name: string) => /\.(ipynb|py)$/i.test(name);

function Importer({ catalog }: { catalog: Catalog }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const vocab = useVocabulary(catalog);
  const [tasks, setTasks] = useState<{ name: string; text: string }>();
  const [solutions, setSolutions] = useState<{ name: string; text: string }>();
  const [result, setResult] = useState<{ warmups: Warmup[]; issues: Issue[] }>();
  const [dataset, setDataset] = useState('');
  const [courses, setCourses] = useState<string[]>([]);
  const [topics, setTopics] = useState<string[]>([]);
  const [problems, setProblems] = useState<string[]>([]);
  const [publishing, setPublishing] = useState(false);
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const [snapshotError, setSnapshotError] = useState<string>();
  const [checkedData, setCheckedData] = useState(false);
  const language = result?.warmups[0]?.meta.language ?? 'sql';
  // SQL needs a database; Python reads any dataset's files.
  const datasets = useMemo(() => [...catalog.datasets.filter((d) => language === 'python' || d.kind === 'sqlite'), ...(snapshot ? [snapshot.ref] : [])], [catalog.datasets, language, snapshot]);
  const withDatasets = { ...catalog, datasets };
  const urls = result && language === 'python' ? findDataUrls(result.warmups[0]?.setup ?? '') : [];

  const read = async (file: File | undefined, set: (f: { name: string; text: string }) => void) => {
    if (file) set({ name: file.name, text: (await file.text()).replace(/\r\n?/g, '\n') });
  };
  const toggle = (list: string[], value: string, on: boolean) => (on ? [...new Set([...list, value])] : list.filter((x) => x !== value));

  const runImport = () => {
    if (!tasks) return;
    const notebook = isNotebook(tasks.name);
    const imported = notebook ? importNotebook(tasks.text, solutions?.text, tasks.name) : importSqlWarmups(tasks.text, solutions?.text, tasks.name);
    const topic = notebook ? 'python' : 'sql';
    setResult('warmups' in imported ? imported : { warmups: imported.warmup ? [imported.warmup] : [], issues: imported.issues });
    setTopics(vocab.topics.some((tp) => tp.id === topic) ? [topic] : []);
    setDataset(notebook ? '' : (catalog.datasets.find((d) => d.kind === 'sqlite')?.id ?? ''));
    setSnapshot(undefined);
    setSnapshotError(undefined);
  };

  const takeSnapshot = async (url: string, literal: string) => {
    setSnapshotError(undefined);
    const warmup = result?.warmups[0];
    if (!warmup) return;
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(String(response.status));
      const text = (await response.text()).replace(/\r\n?/g, '\n');
      const taken = new Set(catalog.datasets.map((d) => d.id));
      let id = slugify(`${warmup.meta.id}-data`);
      for (let n = 2; taken.has(id); n++) id = slugify(`${warmup.meta.id}-data-${n}`);
      const file = `${id}.csv`;
      setSnapshot({ literal, url, text, ref: { id, title: `${warmup.meta.title}: data`, file: `datasets/${id}.zip`, version: '', kind: 'files', files: [file] } });
      setDataset(id);
      setCheckedData(false);
    } catch {
      setSnapshotError(url);
    }
  };

  /** The imported warmups as files, with the choices made here (and the publisher as author). */
  const files = (login?: string) =>
    (result?.warmups ?? []).map((w) => {
      const meta = { ...w.meta, courses, topics, ...(dataset ? { dataset } : {}), authors: login ? [...new Set([...w.meta.authors, login])] : w.meta.authors };
      const setup = snapshot && w.setup ? withSnapshot(w.setup, snapshot.literal, snapshot.ref.files![0]!) : w.setup;
      return { path: `content/warmups/${meta.id}.md`, text: serializeWarmup({ ...w, meta, ...(setup ? { setup } : {}) }), title: meta.title };
    });

  const datasetFiles = (): FileChange[] =>
    snapshot && dataset === snapshot.ref.id
      ? [
          { path: `content/datasets/${snapshot.ref.id}/dataset.yml`, content: `title: ${JSON.stringify(snapshot.ref.title)}\nsource: ${JSON.stringify(snapshot.url)}\nfiles: [${snapshot.ref.files![0]}]\n` },
          { path: `content/datasets/${snapshot.ref.id}/${snapshot.ref.files![0]}`, content: snapshot.text },
        ]
      : [];

  const publishAll = () => {
    const found = courses.length ? files().flatMap((f) => validateContentFile(f.path, f.text, withDatasets).filter((i) => i.severity === 'error').map(formatIssue)) : [t('editor.needsCourse')];
    if (snapshot && dataset === snapshot.ref.id && !checkedData) found.push(t('warmup.snapshot.confirm'));
    setProblems(found);
    if (!found.length) setPublishing(true);
  };

  const prepare = async (_github: GitHub, login: string) => ({
    files: [...files(login).map((f): FileChange => ({ path: f.path, content: f.text })), ...datasetFiles()],
    changes: [
      `${files().length} warmup(s) imported from ${tasks?.name ?? 'a script'}: ${files().map((f) => f.title).join('; ')}.`,
      ...(datasetFiles().length ? [`New dataset ${snapshot!.ref.id}: a snapshot of ${snapshot!.url}.`] : []),
    ],
  });

  return (
    <>
      <Card as="section" className={styles.importCard}>
        <p>{t('warmup.importIntro')}</p>
        <div className={styles.row}>
          <label className={styles.fileButton}>
            <FileUp size={18} aria-hidden="true" />
            {tasks ? tasks.name : t('warmup.chooseTasks')}
            <input type="file" accept=".sql,.txt,.ipynb,.py" onChange={(e) => void read(e.target.files?.[0], setTasks)} />
          </label>
          <label className={styles.fileButton} data-secondary>
            <FileUp size={18} aria-hidden="true" />
            {solutions ? solutions.name : t('warmup.chooseSolutions')}
            <input type="file" accept=".sql,.txt,.ipynb,.py" onChange={(e) => void read(e.target.files?.[0], setSolutions)} />
          </label>
        </div>
        <div>
          <Button variant="primary" disabled={!tasks} onClick={runImport}>
            {t('warmup.importButton')}
          </Button>
        </div>
      </Card>

      {result && (
        <Card as="section" className={styles.importCard} aria-labelledby="import-result">
          <h2 id="import-result">{t('warmup.imported', { count: result.warmups.length })}</h2>
          {result.issues.length > 0 && (
            <ul className={styles.issues}>
              {result.issues.map((i, n) => (
                <li key={n}>{i.message}</li>
              ))}
            </ul>
          )}
          <ul className={styles.importList}>
            {result.warmups.map((w) => (
              <li key={w.meta.id}>
                <span>
                  <strong>{w.meta.title}</strong>
                  <span className={styles.muted}> · {t('warmup.taskCount', { count: w.tasks.length })} · {t('warmup.withSolutions', { count: w.tasks.filter((x) => x.solution).length })}</span>
                </span>
                {/* The editor can't add a dataset: with a snapshot, publish from here. */}
                {!snapshot && (
                  <Button
                    size="s"
                    icon={<Pencil size={14} />}
                    onClick={() => {
                      handOverWarmup(serializeWarmup({ ...w, meta: { ...w.meta, courses, topics, ...(dataset ? { dataset } : {}) } }));
                      navigate('/warmups/repo/new');
                    }}
                  >
                    {t('warmup.openInEditor')}
                  </Button>
                )}
              </li>
            ))}
          </ul>
          {urls.length > 0 && (
            <div className={styles.notice}>
              <p>{t('warmup.snapshot.urls')}</p>
              <ul className={styles.importList}>
                {urls.map(({ url, literal }) => (
                  <li key={url}>
                    <code className={styles.url}>{url}</code>
                    <Button size="s" icon={<Download size={14} />} onClick={() => void takeSnapshot(url, literal)} disabled={snapshot?.url === url}>
                      {t('warmup.snapshot.button')}
                    </Button>
                  </li>
                ))}
              </ul>
              {snapshotError && <p className={styles.errorText}>{t('warmup.snapshot.failed')}</p>}
              {snapshot && (
                <>
                  <p>{t('warmup.snapshot.taken', { id: snapshot.ref.id, file: snapshot.ref.files![0], lines: snapshot.text.trimEnd().split('\n').length })}</p>
                  <pre className={styles.stdout}>{snapshot.text.split('\n').slice(0, 6).join('\n')}</pre>
                  <Checkbox label={t('warmup.snapshot.checked')} checked={checkedData} onChange={(e) => setCheckedData(e.target.checked)} />
                </>
              )}
            </div>
          )}
          <div className={styles.row}>
            <Field label={t('warmupEditor.dataset')}>
              {(p) => (
                <Select {...p} value={dataset} onChange={(e) => setDataset(e.target.value)}>
                  <option value="">{language === 'python' ? t('warmupEditor.noData') : t('warmupEditor.noDataset')}</option>
                  {datasets.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.title}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          </div>
          <fieldset className={styles.fieldset}>
            <legend>{t('catalog.filter.course')}</legend>
            <div className={styles.checks}>
              {vocab.courses.map((c) => (
                <Checkbox key={c.id} label={c.name} checked={courses.includes(c.id)} onChange={(e) => setCourses(toggle(courses, c.id, e.target.checked))} />
              ))}
            </div>
          </fieldset>
          <fieldset className={styles.fieldset}>
            <legend>{t('catalog.filter.topic')}</legend>
            <div className={styles.checks}>
              {vocab.topics.map((tp) => (
                <Checkbox key={tp.id} label={tp.name} checked={topics.includes(tp.id)} onChange={(e) => setTopics(toggle(topics, tp.id, e.target.checked))} />
              ))}
            </div>
          </fieldset>
          <p className={styles.muted}>{t('warmup.reviewHint')}</p>
          <FormError>
            {problems.length > 0 && (
              <ul>
                {problems.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            )}
          </FormError>
          {result.warmups.length > 0 && (
            <div>
              <Button icon={<GitPullRequest size={18} />} onClick={publishAll}>
                {t('warmup.publishAll')}
              </Button>
            </div>
          )}
        </Card>
      )}
      {publishing && (
        <PublishDialog
          title={t('warmup.prImport', { count: result?.warmups.length ?? 0 })}
          branchHint="warmups-import"
          prepare={prepare}
          link={`${location.origin}${location.pathname}#/warmups`}
          onClose={() => setPublishing(false)}
        />
      )}
    </>
  );
}
