import { FileUp, GitPullRequest, Pencil } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { RequireInstructor } from '../../app/RequireInstructor';
import { usePageTitle } from '../../app/usePageTitle';
import { useVocabulary } from '../../catalog/useCatalog';
import { WithCatalog } from '../../catalog/WithCatalog';
import { importSqlWarmups, type SqlWarmupImport } from '../../content/importers/sqlWarmups';
import { formatIssue } from '../../content/issues';
import type { Catalog } from '../../content/schema';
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

/** Instructors: SQL warmup scripts (tasks, and optionally tasks with solutions) into warmups. */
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

function Importer({ catalog }: { catalog: Catalog }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const vocab = useVocabulary(catalog);
  const [tasks, setTasks] = useState<{ name: string; text: string }>();
  const [solutions, setSolutions] = useState<{ name: string; text: string }>();
  const [result, setResult] = useState<SqlWarmupImport>();
  const [dataset, setDataset] = useState(catalog.datasets[0]?.id ?? '');
  const [courses, setCourses] = useState<string[]>([]);
  const [topics, setTopics] = useState<string[]>(vocab.topics.some((tp) => tp.id === 'sql') ? ['sql'] : []);
  const [problems, setProblems] = useState<string[]>([]);
  const [publishing, setPublishing] = useState(false);

  const read = async (file: File | undefined, set: (f: { name: string; text: string }) => void) => {
    if (file) set({ name: file.name, text: (await file.text()).replace(/\r\n?/g, '\n') });
  };
  const toggle = (list: string[], value: string, on: boolean) => (on ? [...new Set([...list, value])] : list.filter((x) => x !== value));

  /** The imported warmups as files, with the choices made here (and the publisher as author). */
  const files = (login?: string) =>
    (result?.warmups ?? []).map((w) => {
      const meta = { ...w.meta, courses, topics, ...(dataset ? { dataset } : {}), authors: login ? [...new Set([...w.meta.authors, login])] : w.meta.authors };
      return { path: `content/warmups/${meta.id}.md`, text: serializeWarmup({ ...w, meta }), title: meta.title };
    });

  const publishAll = () => {
    const found = courses.length ? files().flatMap((f) => validateContentFile(f.path, f.text, catalog).filter((i) => i.severity === 'error').map(formatIssue)) : [t('editor.needsCourse')];
    setProblems(found);
    if (!found.length) setPublishing(true);
  };

  const prepare = async (_github: GitHub, login: string) => ({
    files: files(login).map((f): FileChange => ({ path: f.path, content: f.text })),
    changes: [`${files().length} warmups imported from ${tasks?.name ?? 'a SQL script'}: ${files().map((f) => f.title).join('; ')}.`],
  });

  return (
    <>
      <Card as="section" className={styles.importCard}>
        <p>{t('warmup.importIntro')}</p>
        <div className={styles.row}>
          <label className={styles.fileButton}>
            <FileUp size={18} aria-hidden="true" />
            {tasks ? tasks.name : t('warmup.chooseTasks')}
            <input type="file" accept=".sql,.txt" onChange={(e) => void read(e.target.files?.[0], setTasks)} />
          </label>
          <label className={styles.fileButton} data-secondary>
            <FileUp size={18} aria-hidden="true" />
            {solutions ? solutions.name : t('warmup.chooseSolutions')}
            <input type="file" accept=".sql,.txt" onChange={(e) => void read(e.target.files?.[0], setSolutions)} />
          </label>
        </div>
        <div>
          <Button variant="primary" disabled={!tasks} onClick={() => tasks && setResult(importSqlWarmups(tasks.text, solutions?.text, tasks.name))}>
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
              </li>
            ))}
          </ul>
          <div className={styles.row}>
            <Field label={t('warmupEditor.dataset')}>
              {(p) => (
                <Select {...p} value={dataset} onChange={(e) => setDataset(e.target.value)}>
                  <option value="">{t('warmupEditor.noDataset')}</option>
                  {catalog.datasets.map((d) => (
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
