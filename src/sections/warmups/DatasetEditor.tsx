import { FileUp, GitPullRequest, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { NotFound } from '../../app/NotFound';
import { RequireInstructor } from '../../app/RequireInstructor';
import { usePageTitle } from '../../app/usePageTitle';
import { WithCatalog } from '../../catalog/WithCatalog';
import { datasetFileSchema, DATASETS_DIR, parseDatasets, serializeDatasetFile, type DatasetFile } from '../../content/datasets';
import { ID_PATTERN } from '../../content/frontMatter';
import { parseDelimited } from '../../content/importers/cards';
import { formatIssue } from '../../content/issues';
import { slugify } from '../../content/markdown';
import type { Catalog } from '../../content/schema';
import { parseYaml } from '../../content/yaml';
import { ConnectGitHub, GitHubLoadError, useGitHubFile } from '../../publish/editorParts';
import type { FileChange } from '../../publish/github';
import { PublishDialog } from '../../publish/PublishDialog';
import { sqlRunner, type DumpReport } from '../../runners';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Checkbox, Field, FormError, Input } from '../../ui/Field';
import { Skeleton } from '../../ui/Skeleton';
import { QuizHeader } from '../quizzes/QuizHeader';
import { dataFiles, folderChanges, formatBytes, isDelimited, isDump, readUploads, sizeOf, sourcesOf, tablesFrom, tooBig, type DataFile, type DataUse, type Upload } from './datasetFiles';
import { warmupsUsing } from './DatasetsPage';
import { ResultTable } from './ResultTable';
import { SchemaDiagramToggle } from './SchemaDiagram';
import styles from './Warmups.module.css';

/** Instructors: a new dataset (/warmups/datasets/new). */
export function NewDatasetPage() {
  const { t } = useTranslation();
  usePageTitle(t('datasets.newTitle'));
  return (
    <RequireInstructor>
      <WithCatalog>{(catalog) => <DatasetEditor catalog={catalog} />}</WithCatalog>
    </RequireInstructor>
  );
}

/** Instructors: change a dataset (/warmups/datasets/:id/edit), starting from its dataset.yml on main. */
export function EditDatasetPage() {
  const { t } = useTranslation();
  usePageTitle(t('datasets.editTitle'));
  const { id = '' } = useParams();
  return (
    <RequireInstructor>
      <WithCatalog>{(catalog) => (catalog.datasets.some((d) => d.id === id) ? <LoadDataset catalog={catalog} id={id} /> : <NotFound />)}</WithCatalog>
    </RequireInstructor>
  );
}

function LoadDataset({ catalog, id }: { catalog: Catalog; id: string }) {
  const { t } = useTranslation();
  const path = `content/${DATASETS_DIR}/${id}/dataset.yml`;
  const file = useGitHubFile(path);
  if (file.status === 'connect') return <ConnectGitHub title={t('datasets.editTitle')} publisher={file.publisher} />;
  if (file.status === 'loading') return <Skeleton lines={8} />;
  const yml = file.status === 'ready' ? parseYaml(file.text, datasetFileSchema, path).data : undefined;
  if (file.status === 'error') return <GitHubLoadError path={path} error={file.error} retry={file.retry} />;
  if (!yml) return <FormError>{t('publish.loadFailed', { path })}</FormError>;
  return <DatasetEditor catalog={catalog} existing={{ id, path, sha: file.sha, yml }} />;
}

interface Existing {
  id: string;
  path: string;
  sha: string;
  yml: DatasetFile;
}

type Check = { dump: string; report: DumpReport | 'error' };

function DatasetEditor({ catalog, existing }: { catalog: Catalog; existing?: Existing }) {
  const { t } = useTranslation();
  const [title, setTitle] = useState(existing?.yml.title ?? '');
  const [description, setDescription] = useState(existing?.yml.description ?? '');
  const [source, setSource] = useState(existing?.yml.source ?? '');
  const [customId, setCustomId] = useState<string>();
  const [upload, setUpload] = useState<Upload>();
  const [reading, setReading] = useState(false);
  const [use, setUse] = useState<DataUse>('files');
  const [check, setCheck] = useState<Check>();
  const [confirmed, setConfirmed] = useState(false);
  const [problems, setProblems] = useState<string[]>([]);
  const [publishing, setPublishing] = useState<'save' | 'delete'>();

  const id = existing?.id ?? customId ?? slugify(title);
  const files = useMemo(() => upload?.files ?? [], [upload]);
  const canTables = files.length > 0 && files.every((f) => isDelimited(f.name));
  // A single .sql file is a dump; otherwise the files are used as chosen (tables only from CSV/TSV).
  const kind: DataUse | undefined = !upload ? undefined : files.length === 1 && isDump(files[0]!.name) ? 'dump' : use === 'tables' && canTables ? 'tables' : 'files';
  const mixedDump = files.length > 1 && files.some((f) => isDump(f.name));
  const tables = useMemo(() => (kind === 'tables' ? tablesFrom(files) : undefined), [kind, files]);
  const data = useMemo(() => (upload && kind ? dataFiles(id || 'data', files, kind) : undefined), [upload, kind, files, id]);
  const dump = kind === 'dump' ? files[0]!.text : tables?.dump;
  const usedBy = warmupsUsing(catalog, id);
  const before = existing?.yml;

  // A dump (uploaded or generated) is built in the SQL worker, as the site build will.
  useEffect(() => {
    if (dump === undefined) return;
    let cancelled = false;
    sqlRunner.inspect(dump).then(
      (report) => !cancelled && setCheck({ dump, report }),
      () => !cancelled && setCheck({ dump, report: 'error' }),
    );
    return () => {
      cancelled = true;
    };
  }, [dump]);
  const report = dump === undefined ? undefined : check?.dump === dump ? check.report : 'loading';

  const yml: DatasetFile = {
    title: title.trim(),
    ...(description.trim() ? { description: description.trim() } : {}),
    ...(source.trim() ? { source: source.trim() } : {}),
    ...(data ? (kind === 'files' ? { files: data.map((f) => f.name) } : { dump: data[0]!.name }) : before?.dump ? { dump: before.dump } : { files: before?.files ?? [] }),
  };
  const ymlText = serializeDatasetFile(yml);
  const newKind = yml.dump ? 'sqlite' : 'files';
  const oldKind = before ? (before.dump ? 'sqlite' : 'files') : undefined;

  const choose = async (list: FileList | null) => {
    if (!list?.length) return;
    setReading(true);
    try {
      const read = await readUploads([...list]);
      setUpload(read);
      setUse(oldKind === 'sqlite' && read.files.every((f) => isDelimited(f.name)) ? 'tables' : 'files');
      setConfirmed(false);
    } finally {
      setReading(false);
    }
  };

  const publish = () => {
    const found: string[] = [];
    if (!yml.title) found.push(t('datasets.needsTitle'));
    if (!existing && !ID_PATTERN.test(id)) found.push(t('datasets.badId'));
    else if (!existing && catalog.datasets.some((d) => d.id === id)) found.push(t('datasets.idTaken', { id }));
    if (!existing && !data) found.push(t('datasets.needsData'));
    if (upload?.issues.length) found.push(t('datasets.unreadable', { files: upload.issues.join(', ') }));
    if (mixedDump) found.push(t('datasets.oneDump'));
    for (const f of data ?? []) if (tooBig(f)) found.push(t('datasets.tooBig', { file: f.name }));
    for (const i of tables?.issues ?? []) if (i.severity === 'error') found.push(formatIssue(i));
    if (report === 'loading') found.push(t('datasets.stillChecking'));
    if (report === 'error') found.push(t('datasets.checkFailed'));
    if (report && typeof report === 'object' && report.errors.length) found.push(t('datasets.dumpErrors', { count: report.errors.length }));
    if (oldKind && oldKind !== newKind && usedBy.length) found.push(t('datasets.kindInUse', { count: usedBy.length }));
    if (data && !confirmed) found.push(t('datasets.confirmNeeded'));
    // The folder as the content build sees it (unchanged data files only need to exist).
    const folder = [{ path: `${DATASETS_DIR}/${id}/dataset.yml`, text: ymlText }, ...(data ?? sourcesOf(before ?? yml).map((name) => ({ name, text: '' }))).map((f) => ({ path: `${DATASETS_DIR}/${id}/${f.name}`, text: f.text }))];
    const issues: Parameters<typeof parseDatasets>[1] = [];
    if (!found.length) parseDatasets(folder, issues);
    found.push(...issues.filter((i) => i.severity === 'error').map(formatIssue));
    setProblems(found);
    if (!found.length) setPublishing('save');
  };

  const prepare = async () => {
    if (publishing === 'delete' && before) {
      const dir = `content/${DATASETS_DIR}/${id}`;
      return { files: [`${dir}/dataset.yml`, ...sourcesOf(before).map((n) => `${dir}/${n}`)].map((path): FileChange => ({ path, content: null })), changes: [`Dataset ${id} deleted.`] };
    }
    const what = kind === 'dump' ? `a MySQL dump (${data![0]!.name})` : kind === 'tables' ? `tables made from ${files.map((f) => f.name).join(', ')}` : `data files ${data?.map((f) => f.name).join(', ')}`;
    return {
      files: folderChanges(id, ymlText, data, before),
      changes: [existing ? `Dataset ${id} updated${data ? `: new data, ${what}` : ' (details only)'}.` : `New dataset ${id}: ${what}.`],
    };
  };

  const heading = existing ? t('datasets.editTitle') : t('datasets.newTitle');
  return (
    <>
      <QuizHeader title={heading} backTo="/warmups/datasets" backLabel={t('datasets.back')} />
      <Card as="section" className={styles.importCard} aria-label={t('datasets.details')}>
        <Field label={t('datasets.name')}>{(p) => <Input {...p} value={title} onChange={(e) => setTitle(e.target.value)} />}</Field>
        <Field label={t('datasets.id')} hint={existing ? t('datasets.idFixed') : t('datasets.idHint')}>
          {(p) => <Input {...p} value={id} readOnly={!!existing} onChange={(e) => setCustomId(e.target.value)} />}
        </Field>
        <Field label={t('datasets.description')} hint={t('datasets.descriptionHint')}>
          {(p) => <Input {...p} value={description} onChange={(e) => setDescription(e.target.value)} />}
        </Field>
        <Field label={t('datasets.source')} hint={t('datasets.sourceHint')}>
          {(p) => <Input {...p} value={source} onChange={(e) => setSource(e.target.value)} />}
        </Field>
      </Card>

      <Card as="section" className={styles.importCard} aria-labelledby="dataset-data">
        <h2 id="dataset-data">{t('datasets.data')}</h2>
        <p className={styles.muted}>{t('datasets.dataIntro')}</p>
        {before && !upload && <p>{before.dump ? t('datasets.currentDump', { file: before.dump }) : t('datasets.currentFiles', { files: (before.files ?? []).join(', ') })}</p>}
        <div className={styles.row}>
          <label className={styles.fileButton}>
            <FileUp size={18} aria-hidden="true" />
            {reading ? t('datasets.reading') : before ? t('datasets.replace') : t('datasets.choose')}
            <input type="file" multiple accept=".sql,.csv,.tsv,.json,.txt,.xlsx" onChange={(e) => void choose(e.target.files)} />
          </label>
        </div>
        {upload && upload.issues.length > 0 && <p className={styles.errorText}>{t('datasets.unreadable', { files: upload.issues.join(', ') })}</p>}
        {mixedDump && <p className={styles.errorText}>{t('datasets.oneDump')}</p>}
        {canTables && (
          <fieldset className={styles.fieldset}>
            <legend>{t('datasets.useAs')}</legend>
            <div className={styles.checks}>
              <label>
                <input type="radio" name="use" checked={use === 'files'} onChange={() => setUse('files')} /> {t('datasets.useFiles')}
              </label>
              <label>
                <input type="radio" name="use" checked={use === 'tables'} onChange={() => setUse('tables')} /> {t('datasets.useTables')}
              </label>
            </div>
          </fieldset>
        )}
        {kind === 'files' && data && <FilesPreview files={data} />}
        {(kind === 'dump' || kind === 'tables') && (
          <DumpPreview report={report} file={data?.[0]} warnings={tables?.issues.filter((i) => i.severity === 'warning').map(formatIssue) ?? []} />
        )}
        {data?.some(tooBig) && <p className={styles.errorText}>{t('datasets.tooBig', { file: data.filter(tooBig).map((f) => f.name).join(', ') })}</p>}
        {data && <Checkbox label={t('warmup.snapshot.checked')} checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />}
        {before && usedBy.length > 0 && (
          <p className={styles.notice}>
            {t('datasets.usedByNotice', { count: usedBy.length, titles: usedBy.map((e) => e.title).join(', ') })}
          </p>
        )}
      </Card>

      <FormError>
        {problems.length > 0 && (
          <ul>
            {problems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        )}
      </FormError>
      <div className={styles.toolbar}>
        <Button variant="primary" icon={<GitPullRequest size={18} />} onClick={publish}>
          {t('editor.publish')}
        </Button>
        {existing && (
          <Button variant="danger" icon={<Trash2 size={18} />} disabled={usedBy.length > 0} onClick={() => setPublishing('delete')} title={usedBy.length ? t('datasets.deleteInUse') : undefined}>
            {t('datasets.delete')}
          </Button>
        )}
      </div>
      {publishing && (
        <PublishDialog
          title={publishing === 'delete' ? t('datasets.prDelete', { title: before?.title ?? id }) : existing ? t('datasets.prUpdate', { title: yml.title }) : t('datasets.prNew', { title: yml.title })}
          branchHint={`dataset-${id}`}
          prepare={prepare}
          conflict={existing && publishing === 'save' ? { path: existing.path, sha: existing.sha, mine: ymlText } : undefined}
          link={`${location.origin}${location.pathname}#/warmups/datasets`}
          onClose={() => setPublishing(undefined)}
        />
      )}
    </>
  );
}

/** The first rows of each file (CSV and TSV as a table, other text as it is). */
function FilesPreview({ files }: { files: readonly DataFile[] }) {
  const { t, i18n } = useTranslation();
  return (
    <ul className={styles.datasetList}>
      {files.map((f) => {
        const rows = isDelimited(f.name) ? parseDelimited(f.text) : undefined;
        return (
          <li key={f.name}>
            <div className={styles.tableHead}>
              <code>{f.name}</code>
              <span className={styles.muted}>
                {formatBytes(sizeOf(f.text), i18n.language)}
                {rows && ` · ${t('warmup.tableRows', { count: rows.length - 1, formatted: (rows.length - 1).toLocaleString(i18n.language) })}`}
              </span>
            </div>
            {rows ? (
              <ResultTable columns={rows[0] ?? []} rows={rows.slice(1, 6)} label={t('warmup.previewOf', { table: f.name })} bare />
            ) : (
              <pre className={styles.stdout}>{f.text.split('\n').slice(0, 8).join('\n')}</pre>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** The database a dump builds: tables with columns and rows, and what went wrong. */
function DumpPreview({ report, file, warnings }: { report: DumpReport | 'loading' | 'error' | undefined; file?: DataFile; warnings: string[] }) {
  const { t, i18n } = useTranslation();
  if (!report || report === 'loading') return <p className={styles.muted}>{t('datasets.building')}</p>;
  if (report === 'error') return <p className={styles.errorText}>{t('datasets.checkFailed')}</p>;
  return (
    <div className={styles.datasetPreview}>
      <p>
        {t('datasets.built', { count: report.tables.length, size: formatBytes(report.size, i18n.language) })}
        {file && <span className={styles.muted}> · {t('datasets.dumpFile', { file: file.name, size: formatBytes(sizeOf(file.text), i18n.language) })}</span>}
      </p>
      <ul className={styles.datasetList}>
        {report.tables.map((tb) => (
          <li key={tb.name}>
            <div className={styles.tableHead}>
              <code>{tb.name}</code>
              <span className={styles.muted}>{tb.kind === 'view' ? t('warmup.view') : t('warmup.tableRows', { count: tb.rows, formatted: tb.rows.toLocaleString(i18n.language) })}</span>
            </div>
            <p className={styles.columns}>{tb.columns.map((c, i) => `${c}${tb.types[i] ? ` ${tb.types[i]!.toLowerCase()}` : ''}`).join(' · ')}</p>
          </li>
        ))}
      </ul>
      <SchemaDiagramToggle tables={report.tables} />
      {report.errors.length > 0 && (
        <div role="alert">
          <p className={styles.errorText}>{t('datasets.dumpErrors', { count: report.errors.length })}</p>
          <ul className={styles.issues}>
            {report.errors.slice(0, 10).map((e, n) => (
              <li key={n}>
                {e.error}: <code>{e.statement}</code>
              </li>
            ))}
          </ul>
        </div>
      )}
      {(report.dropped.length > 0 || warnings.length > 0) && (
        <ul className={styles.issues}>
          {report.dropped.map((name) => (
            <li key={name}>{t('datasets.dropped', { name })}</li>
          ))}
          {warnings.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
