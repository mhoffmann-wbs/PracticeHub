import { Download, Eye, FileUp, GitPullRequest, Pencil, Save, Upload } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { RequireInstructor } from '../../app/RequireInstructor';
import { usePageTitle } from '../../app/usePageTitle';
import { useVocabulary } from '../../catalog/useCatalog';
import { WithCatalog } from '../../catalog/WithCatalog';
import { MAX_DATA_BYTES } from '../../content/datasets';
import { dataFileName, findDataUrls, importNotebook, withSnapshot, type DataUrl } from '../../content/importers/notebook';
import { importSqlWarmups } from '../../content/importers/sqlWarmups';
import { formatIssue, type Issue } from '../../content/issues';
import { slugify } from '../../content/markdown';
import type { Catalog } from '../../content/schema';
import type { DatasetRef, Warmup } from '../../content/warmups/model';
import { parseWarmup } from '../../content/warmups/parse';
import { serializeWarmup } from '../../content/warmups/serialize';
import type { FileChange, GitHub } from '../../publish/github';
import { PublishDialog } from '../../publish/PublishDialog';
import { readDraft, removeDraft } from '../../publish/useDraft';
import { validateContentFile } from '../../publish/validate';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Checkbox, Field, FormError, Input, Select } from '../../ui/Field';
import { useToast } from '../../ui/Toast';
import { QuizHeader } from '../quizzes/QuizHeader';
import { NEW_DRAFT } from './drafts';
import { startWarmupDraft } from './EditorPage';
import { downloadFiles, pendingFiles, pendingRef, readDraftData, saveDraftData, type PendingDataset } from './pendingData';
import { WarmupPreview } from './WarmupPreview';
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

interface TextFile {
  name: string;
  text: string;
}

/** Where a notebook's data comes from instead of the web: a copy in a new dataset, or the files of one in the library. */
interface DataChoice {
  mode: 'new' | 'existing';
  /** New dataset: folder and title. */
  id: string;
  title: string;
  /** Downloaded or uploaded copies, by the URL's literal in the code. */
  copies: Record<string, TextFile>;
  checked: boolean;
  /** Existing dataset and which of its files each URL becomes. */
  existing: string;
  files: Record<string, string>;
}

interface ImportState {
  tasks?: TextFile;
  solutions?: TextFile;
  result?: { warmups: Warmup[]; issues: Issue[] };
  dataset: string;
  courses: string[];
  topics: string[];
  data: DataChoice;
  /** Warmups opened in the editor (or saved as drafts): their draft ids, by warmup id. */
  drafts: Record<string, string>;
}

const noData: DataChoice = { mode: 'new', id: '', title: '', copies: {}, checked: false, existing: '', files: {} };
const EMPTY: ImportState = { dataset: '', courses: [], topics: [], data: noData, drafts: {} };

/** The import of this tab, kept while the instructor is in the editor and comes back. */
let kept: ImportState = EMPTY;

const discardDraft = (key: string) => {
  removeDraft(key);
  saveDraftData(key, undefined);
};

const isNotebook = (name: string) => /\.(ipynb|py)$/i.test(name);
const lines = (text: string) => text.trimEnd().split('\n').length;

function Importer({ catalog }: { catalog: Catalog }) {
  const { t } = useTranslation();
  const toast = useToast();
  const navigate = useNavigate();
  const vocab = useVocabulary(catalog);
  const [state, setStateRaw] = useState(kept);
  const setState = (patch: Partial<ImportState>) =>
    setStateRaw((s) => {
      kept = { ...s, ...patch };
      return kept;
    });
  const { tasks, solutions, result, courses, topics, data, drafts } = state;
  const setData = (patch: Partial<DataChoice>) => setState({ data: { ...data, ...patch } });
  const [problems, setProblems] = useState<string[]>([]);
  const [publishing, setPublishing] = useState(false);
  const [previewing, setPreviewing] = useState<string>();
  const [downloadFailed, setDownloadFailed] = useState<string>();

  const language = result?.warmups[0]?.meta.language ?? 'sql';
  const urls: DataUrl[] = useMemo(() => (result && language === 'python' ? findDataUrls(result.warmups[0]?.setup ?? '') : []), [result, language]);
  const fileDatasets = catalog.datasets.filter((d) => d.kind === 'files');

  // The data the warmup reads instead of the URLs.
  const mapping = urls.flatMap(({ literal }) => {
    const file = data.mode === 'new' ? data.copies[literal]?.name : data.files[literal];
    return file ? [{ literal, file }] : [];
  });
  const copies = urls.flatMap(({ literal }) => (data.copies[literal] ? [data.copies[literal]] : []));
  const pending: PendingDataset | undefined =
    data.mode === 'new' && copies.length && data.id ? { id: data.id, title: data.title || data.id, source: urls.filter((u) => data.copies[u.literal]).map((u) => u.url).join(', '), files: copies } : undefined;
  const datasetId = urls.length ? (data.mode === 'new' ? pending?.id : data.existing || undefined) : state.dataset || undefined;
  // SQL needs a database; Python reads any dataset's files.
  const datasets = catalog.datasets.filter((d) => language === 'python' || d.kind === 'sqlite');

  const read = async (file: File | undefined, set: (f: TextFile) => void) => {
    if (file) set({ name: file.name, text: (await file.text()).replace(/\r\n?/g, '\n') });
  };
  const toggle = (list: string[], value: string, on: boolean) => (on ? [...new Set([...list, value])] : list.filter((x) => x !== value));

  const runImport = () => {
    if (!tasks) return;
    const notebook = isNotebook(tasks.name);
    const imported = notebook ? importNotebook(tasks.text, solutions?.text, tasks.name) : importSqlWarmups(tasks.text, solutions?.text, tasks.name);
    const topic = notebook ? 'python' : 'sql';
    const first = 'warmups' in imported ? imported.warmups[0] : imported.warmup;
    setState({
      result: 'warmups' in imported ? imported : { warmups: imported.warmup ? [imported.warmup] : [], issues: imported.issues },
      topics: vocab.topics.some((tp) => tp.id === topic) ? [topic] : [],
      dataset: notebook ? '' : (catalog.datasets.find((d) => d.kind === 'sqlite')?.id ?? ''),
      data: { ...noData, id: first ? slugify(`${first.meta.id}-data`) : '', title: first ? `${first.meta.title}: data` : '' },
      drafts: {},
    });
    setDownloadFailed(undefined);
    setPreviewing(undefined);
  };

  const addCopy = (found: DataUrl, text: string) => {
    const taken = new Set(Object.entries(data.copies).filter(([l]) => l !== found.literal).map(([, f]) => f.name));
    const name = data.copies[found.literal]?.name ?? dataFileName(found, taken);
    setData({ copies: { ...data.copies, [found.literal]: { name, text: text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n') } }, checked: false });
  };

  const downloadCopy = async (found: DataUrl) => {
    setDownloadFailed(undefined);
    try {
      const response = await fetch(found.url);
      if (!response.ok) throw new Error(String(response.status));
      addCopy(found, await response.text());
    } catch {
      setDownloadFailed(found.literal);
    }
  };

  const uploadCopy = async (found: DataUrl, file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_DATA_BYTES) {
      toast(t('warmup.data.tooBig', { name: file.name }), 'error');
      return;
    }
    addCopy(found, await file.text());
    setDownloadFailed(undefined);
  };

  /** An imported warmup with the choices made here (and the publisher as author). */
  const imported = (w: Warmup, login?: string): Warmup => {
    const setup = w === result?.warmups[0] && w.setup ? mapping.reduce((code, m) => withSnapshot(code, m.literal, m.file), w.setup) : w.setup;
    const meta = { ...w.meta, courses, topics, ...(datasetId ? { dataset: datasetId } : {}), authors: login ? [...new Set([...w.meta.authors, login])] : w.meta.authors };
    return { ...w, meta, ...(setup ? { setup } : {}) };
  };
  const draftKey = (w: Warmup) => (drafts[w.meta.id] ? NEW_DRAFT + drafts[w.meta.id] : undefined);
  /** A warmup opened in the editor counts as edited there: its draft is what gets published. */
  const edited = (w: Warmup) => {
    const key = draftKey(w);
    const text = key && readDraft(key)?.text;
    return key && text ? { key, text, warmup: parseWarmup(text, `warmups/${w.meta.id}.md`, { draft: true }).warmup } : undefined;
  };
  const dataOf = (w: Warmup) => {
    const e = edited(w);
    return e ? readDraftData(e.key) : w === result?.warmups[0] ? pending : undefined;
  };
  const final = (w: Warmup, login?: string): Warmup => {
    const e = edited(w)?.warmup;
    if (!e) return imported(w, login);
    return { ...e, meta: { ...e.meta, authors: login ? [...new Set([...e.meta.authors, login])] : e.meta.authors } };
  };

  const warmups = result?.warmups ?? [];
  const files = (login?: string) =>
    warmups.map((w) => {
      const f = final(w, login);
      return { path: `content/warmups/${f.meta.id}.md`, text: serializeWarmup(f), title: f.meta.title, courses: f.meta.courses };
    });
  const dataFiles = (): FileChange[] => {
    const all = new Map(warmups.flatMap((w) => [dataOf(w)]).filter((d) => d !== undefined).map((d) => [d.id, d]));
    return [...all.values()].flatMap(pendingFiles);
  };
  const withDatasets = (): Catalog => {
    const refs = warmups.flatMap((w) => [dataOf(w)]).filter((d) => d !== undefined).map((d) => pendingRef(d));
    return { ...catalog, datasets: [...catalog.datasets, ...refs] };
  };
  const datasetFor = (w: Warmup): DatasetRef | null => {
    const id = final(w).meta.dataset;
    const d = dataOf(w);
    return d && d.id === id ? pendingRef(d) : (catalog.datasets.find((x) => x.id === id) ?? null);
  };

  const check = () => {
    const found = files().flatMap((f) =>
      f.courses.length ? validateContentFile(f.path, f.text, withDatasets()).filter((i) => i.severity === 'error').map(formatIssue) : [`${f.title}: ${t('editor.needsCourse')}`],
    );
    if (pending && !data.checked) found.push(t('warmup.snapshot.confirm'));
    if (urls.length && data.mode === 'existing' && !data.existing) found.push(t('warmup.data.chooseDataset'));
    setProblems(found);
    return !found.length;
  };

  const openInEditor = (w: Warmup) => {
    const e = edited(w);
    const id = e ? drafts[w.meta.id]! : startWarmupDraft(serializeWarmup(imported(w)), dataOf(w));
    setState({ drafts: { ...drafts, [w.meta.id]: id } });
    navigate(`/warmups/repo/new?draft=${id}&from=import`);
  };

  const saveDrafts = () => {
    const next = { ...drafts };
    for (const w of warmups) if (!edited(w)) next[w.meta.id] = startWarmupDraft(serializeWarmup(imported(w)), dataOf(w));
    setState({ drafts: next });
    toast(t('warmup.savedDrafts', { count: warmups.length }));
  };

  const download = () => downloadFiles('warmups', [...files().map((f) => ({ path: f.path, content: f.text })), ...dataFiles().map((f) => ({ path: f.path, content: f.content ?? '' }))]);

  const prepare = async (_github: GitHub, login: string) => {
    const data = dataFiles();
    return {
      files: [...files(login).map((f): FileChange => ({ path: f.path, content: f.text })), ...data],
      changes: [
        `${files().length} warmup(s) imported from ${tasks?.name ?? 'a script'}: ${files().map((f) => f.title).join('; ')}.`,
        ...data.filter((f) => f.path.endsWith('/dataset.yml')).map((f) => `New dataset ${f.path.split('/').at(-2)}.`),
      ],
    };
  };

  const preview = warmups.find((w) => w.meta.id === previewing);
  const anyEdited = warmups.some((w) => edited(w));

  return (
    <>
      <Card as="section" className={styles.importCard}>
        <p>{t('warmup.importIntro')}</p>
        <div className={styles.row}>
          <label className={styles.fileButton}>
            <FileUp size={18} aria-hidden="true" />
            {tasks ? tasks.name : t('warmup.chooseTasks')}
            <input type="file" accept=".sql,.txt,.ipynb,.py" onChange={(e) => void read(e.target.files?.[0], (f) => setState({ tasks: f }))} />
          </label>
          <label className={styles.fileButton} data-secondary>
            <FileUp size={18} aria-hidden="true" />
            {solutions ? solutions.name : t('warmup.chooseSolutions')}
            <input type="file" accept=".sql,.txt,.ipynb,.py" onChange={(e) => void read(e.target.files?.[0], (f) => setState({ solutions: f }))} />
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
            {warmups.map((w) => (
              <li key={w.meta.id}>
                <span>
                  <strong>{w.meta.title}</strong>
                  <span className={styles.muted}>
                    {' '}
                    · {t('warmup.taskCount', { count: w.tasks.length })} · {t('warmup.withSolutions', { count: w.tasks.filter((x) => x.solution).length })}
                    {edited(w) && ` · ${t('warmup.editedInEditor')}`}
                  </span>
                </span>
                <span className={styles.actions}>
                  <Button size="s" icon={<Eye size={14} />} aria-pressed={previewing === w.meta.id} onClick={() => setPreviewing(previewing === w.meta.id ? undefined : w.meta.id)}>
                    {t('warmupEditor.preview')}
                  </Button>
                  <Button size="s" icon={<Pencil size={14} />} onClick={() => openInEditor(w)}>
                    {edited(w) ? t('warmup.continueInEditor') : t('warmup.openInEditor')}
                  </Button>
                </span>
              </li>
            ))}
          </ul>
          {preview && <WarmupPreview key={`${preview.meta.id}:${JSON.stringify(final(preview))}`} warmup={final(preview)} dataset={datasetFor(preview)} onClose={() => setPreviewing(undefined)} />}

          {urls.length > 0 && (
            <fieldset className={styles.fieldset} disabled={!!edited(warmups[0]!)}>
              <legend>{t('warmup.data.legend')}</legend>
              <p className={styles.muted}>{edited(warmups[0]!) ? t('warmup.data.inEditor') : t('warmup.snapshot.urls')}</p>
              <div className={styles.checks}>
                <label>
                  <input type="radio" name="data-mode" checked={data.mode === 'new'} onChange={() => setData({ mode: 'new' })} /> {t('warmup.data.new')}
                </label>
                <label>
                  <input type="radio" name="data-mode" checked={data.mode === 'existing'} onChange={() => setData({ mode: 'existing' })} /> {t('warmup.data.existing')}
                </label>
              </div>
              {data.mode === 'new' ? (
                <>
                  <div className={styles.row}>
                    <Field label={t('datasets.id')} hint={t('datasets.idHint')}>
                      {(p) => <Input {...p} value={data.id} onChange={(e) => setData({ id: slugify(e.target.value) })} />}
                    </Field>
                    <Field label={t('datasets.name')}>{(p) => <Input {...p} value={data.title} onChange={(e) => setData({ title: e.target.value })} />}</Field>
                  </div>
                  <ul className={styles.importList}>
                    {urls.map((found) => {
                      const copy = data.copies[found.literal];
                      return (
                        <li key={found.literal}>
                          <span className={styles.dataUrl}>
                            <code className={styles.url}>{found.url}</code>
                            {copy && <span className={styles.muted}>{t('warmup.data.copy', { file: copy.name, lines: lines(copy.text) })}</span>}
                            {downloadFailed === found.literal && <span className={styles.errorText}>{t('warmup.snapshot.failed')}</span>}
                          </span>
                          <span className={styles.actions}>
                            <Button size="s" icon={<Download size={14} />} onClick={() => void downloadCopy(found)}>
                              {t('warmup.snapshot.button')}
                            </Button>
                            <label className={styles.fileButton} data-secondary data-size="s">
                              <Upload size={14} aria-hidden="true" />
                              {t('warmup.data.upload')}
                              <input type="file" accept=".csv,.tsv,.json,.txt" aria-label={t('warmup.data.uploadFor', { url: found.url })} onChange={(e) => void uploadCopy(found, e.target.files?.[0])} />
                            </label>
                          </span>
                          {copy && <pre className={styles.stdout}>{copy.text.split('\n').slice(0, 4).join('\n')}</pre>}
                        </li>
                      );
                    })}
                  </ul>
                  {copies.length > 0 && <Checkbox label={t('warmup.snapshot.checked')} checked={data.checked} onChange={(e) => setData({ checked: e.target.checked })} />}
                </>
              ) : (
                <>
                  <Field label={t('warmupEditor.dataset')}>
                    {(p) => (
                      <Select {...p} value={data.existing} onChange={(e) => setData({ existing: e.target.value, files: {} })}>
                        <option value="">{t('warmup.data.chooseDataset')}</option>
                        {fileDatasets.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.title}
                          </option>
                        ))}
                      </Select>
                    )}
                  </Field>
                  {data.existing && (
                    <ul className={styles.importList}>
                      {urls.map((found) => (
                        <li key={found.literal}>
                          <code className={styles.url}>{found.url}</code>
                          <Select
                            aria-label={t('warmup.data.fileFor', { url: found.url })}
                            value={data.files[found.literal] ?? ''}
                            onChange={(e) => setData({ files: { ...data.files, [found.literal]: e.target.value } })}
                          >
                            <option value="">{t('warmup.data.keepUrl')}</option>
                            {(fileDatasets.find((d) => d.id === data.existing)?.files ?? []).map((f) => (
                              <option key={f} value={f}>
                                {f}
                              </option>
                            ))}
                          </Select>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}
              {mapping.length > 0 && <p className={styles.muted}>{t('warmup.data.rewritten', { files: mapping.map((m) => `/data/${m.file}`).join(', ') })}</p>}
            </fieldset>
          )}

          {urls.length === 0 && (
            <div className={styles.row}>
              <Field label={t('warmupEditor.dataset')}>
                {(p) => (
                  <Select {...p} value={state.dataset} onChange={(e) => setState({ dataset: e.target.value })}>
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
          )}
          <fieldset className={styles.fieldset}>
            <legend>{t('catalog.filter.course')}</legend>
            <div className={styles.checks}>
              {vocab.courses.map((c) => (
                <Checkbox key={c.id} label={c.name} checked={courses.includes(c.id)} onChange={(e) => setState({ courses: toggle(courses, c.id, e.target.checked) })} />
              ))}
            </div>
          </fieldset>
          <fieldset className={styles.fieldset}>
            <legend>{t('catalog.filter.topic')}</legend>
            <div className={styles.checks}>
              {vocab.topics.map((tp) => (
                <Checkbox key={tp.id} label={tp.name} checked={topics.includes(tp.id)} onChange={(e) => setState({ topics: toggle(topics, tp.id, e.target.checked) })} />
              ))}
            </div>
          </fieldset>
          <p className={styles.muted}>{anyEdited ? t('warmup.reviewHintEdited') : t('warmup.reviewHint')}</p>
          <FormError>
            {problems.length > 0 && (
              <ul>
                {problems.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            )}
          </FormError>
          {warmups.length > 0 && (
            <div className={styles.actions}>
              <Button icon={<Save size={18} />} onClick={saveDrafts}>
                {t('warmup.saveAsDrafts')}
              </Button>
              <Button icon={<Download size={18} />} onClick={download}>
                {t('warmupEditor.download')}
              </Button>
              <Button variant="primary" icon={<GitPullRequest size={18} />} onClick={() => check() && setPublishing(true)}>
                {t('warmup.publishAll')}
              </Button>
            </div>
          )}
        </Card>
      )}
      {publishing && (
        <PublishDialog
          title={t('warmup.prImport', { count: warmups.length })}
          branchHint="warmups-import"
          prepare={prepare}
          link={`${location.origin}${location.pathname}#/warmups`}
          onPublished={() => {
            // Published: the drafts of these warmups are done.
            for (const w of warmups) {
              const key = draftKey(w);
              if (key) discardDraft(key);
            }
            setState({ drafts: {} });
          }}
          onClose={() => setPublishing(false)}
        />
      )}
    </>
  );
}
