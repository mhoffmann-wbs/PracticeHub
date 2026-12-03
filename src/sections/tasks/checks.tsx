import { CircleCheck, CircleX, FlaskConical, Plus, RotateCcw, Trash2 } from 'lucide-react';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import type { Catalog } from '../../content/schema';
import { CHECK_LANGUAGES, MAX_CHECK_CODE, MAX_CHECKS, newCheckId, tally, type CheckLanguage, type CheckResult, type SubmissionChecks, type TaskChecks } from '../../data/taskCheckModel';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { CodeEditor } from '../../ui/CodeEditor';
import { Checkbox, Field, Input, Select } from '../../ui/Field';
import type { AutoChecks } from './useChecks';
import styles from './Tasks.module.css';

// Automatic checks (step 36): what instructors see of them. Students never do.

/** One line above the instructor's table: running, waiting or up to date. */
export function ChecksSummary({ auto, owner }: { auto: AutoChecks; owner: boolean }) {
  const { t } = useTranslation();
  if (auto.checks.status !== 'ready' || !auto.checks.data) return null;
  const count = auto.checks.data.checks.length;
  return (
    <p className={styles.meta} role="status">
      <FlaskConical size={16} aria-hidden="true" />
      {t('tasks.checks.summary', { count, language: t(`tasks.checks.languages.${auto.checks.data.language}`) })}
      {auto.running ? ` · ${t('tasks.checks.running', { count: auto.pending })}` : auto.pending > 0 && !owner ? ` · ${t('tasks.checks.waitingForOwner', { count: auto.pending })}` : ''}
    </p>
  );
}

/** "3/4" in the table, or what kept the checks from running. */
export function ChecksCell({ result }: { result: SubmissionChecks | undefined }) {
  const { t } = useTranslation();
  if (!result) return <>–</>;
  if (result.problem) return <span className={styles.late}>{t(`tasks.checks.problem.${result.problem}`)}</span>;
  const { passed, total } = tally(result);
  return <span style={{ color: passed === total ? 'var(--good)' : 'var(--warn)' }}>{t('tasks.checks.tally', { passed, total })}</span>;
}

function resultText(r: CheckResult, t: TFunction): string {
  if (r.reason === 'columns' || r.reason === 'rows' || r.reason === 'noStatement') return t(`tasks.checks.reason.${r.reason}`, { expected: r.expected, actual: r.actual });
  return t(`tasks.checks.reason.${r.reason}`);
}

/** The checks of one submission on the review page. */
export function ChecksPanel({ auto, subId, owner, handedIn }: { auto: AutoChecks; subId: string; owner: boolean; handedIn: boolean }) {
  const { t } = useTranslation();
  if (auto.checks.status !== 'ready' || !auto.checks.data || !handedIn) return null;
  const checks = auto.checks.data.checks;
  const result = auto.results.status === 'ready' ? auto.results.data[subId] : undefined;
  const running = auto.running === subId;
  return (
    <Card as="section" aria-labelledby="checks-title">
      <div className={styles.item}>
        <h2 id="checks-title">{t('tasks.checks.title')}</h2>
        {owner && (
          <Button size="s" icon={<RotateCcw size={14} />} disabled={running} onClick={() => auto.rerun(subId)}>
            {t('tasks.checks.rerun')}
          </Button>
        )}
      </div>
      <p className={styles.muted}>{t('tasks.checks.onlyYou')}</p>
      {running ? (
        <p role="status">{t('tasks.checks.runningThis')}</p>
      ) : !result ? (
        <p className={styles.muted}>{owner ? t('tasks.checks.notYet') : t('tasks.checks.notYetOwner')}</p>
      ) : result.problem ? (
        <div className={styles.stack}>
          <p className={styles.late}>{t(`tasks.checks.problemLong.${result.problem}`)}</p>
          {result.problemDetail && <pre className={styles.feedback}>{result.problemDetail}</pre>}
        </div>
      ) : (
        <ul className={styles.list}>
          {checks.map((c) => {
            const r = result.results.find((x) => x.id === c.id);
            if (!r) return null;
            return (
              <li key={c.id} className={styles.stack}>
                <span className={styles.meta}>
                  {r.ok ? <CircleCheck size={16} color="var(--good)" aria-hidden="true" /> : <CircleX size={16} color="var(--bad)" aria-hidden="true" />}
                  <strong>{c.title || c.id}</strong>
                  <span>{resultText(r, t)}</span>
                </span>
                {r.detail && <pre className={styles.feedback}>{r.detail}</pre>}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

/** The checks in the assignment form. `value` null: no checks. */
export function ChecksEditor({ catalog, value, onChange }: { catalog: Catalog; value: TaskChecks | null; onChange: (checks: TaskChecks | null) => void }) {
  const { t } = useTranslation();
  const datasets = catalog.datasets.filter((d) => !value || value.language === 'python' || d.kind === 'sqlite');
  const setLanguage = (language: CheckLanguage | '') => {
    if (!language) return onChange(null);
    if (language === 'python') return onChange({ language, dataset: null, packages: ['pandas'], checks: [{ id: 'c1', title: '', code: '' }] });
    onChange({ language, dataset: catalog.datasets.find((d) => d.kind === 'sqlite')?.id ?? null, checks: [{ id: 'c1', title: '', statement: 1, solution: '', ordered: false, byName: false }] });
  };
  return (
    <Card as="section" aria-labelledby="checks-editor-title">
      <h2 id="checks-editor-title">{t('tasks.checks.title')}</h2>
      <div className={styles.stack}>
        <p className={styles.muted}>{t('tasks.checks.editorHint')}</p>
        <Field label={t('tasks.checks.language')}>
          {(p) => (
            <Select {...p} value={value?.language ?? ''} onChange={(e) => setLanguage(e.target.value as CheckLanguage | '')}>
              <option value="">{t('tasks.checks.none')}</option>
              {CHECK_LANGUAGES.map((l) => (
                <option key={l} value={l}>
                  {t(`tasks.checks.languages.${l}`)}
                </option>
              ))}
            </Select>
          )}
        </Field>
        {value && (
          <>
            <Field label={t('tasks.checks.dataset')} hint={value.language === 'python' ? t('tasks.checks.datasetPython') : t('tasks.checks.datasetSql')}>
              {(p) => (
                <Select {...p} value={value.dataset ?? ''} onChange={(e) => onChange({ ...value, dataset: e.target.value || null })}>
                  <option value="">{t('tasks.checks.noDataset')}</option>
                  {datasets.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.title}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            {value.language === 'python' && (
              <Field label={t('tasks.checks.packages')} hint={t('tasks.checks.packagesHint')}>
                {(p) => (
                  <Input
                    {...p}
                    value={value.packages.join(', ')}
                    onChange={(e) =>
                      onChange({
                        ...value,
                        packages: e.target.value
                          .split(',')
                          .map((x) => x.trim())
                          .filter((x) => /^[A-Za-z0-9][\w.-]*$/.test(x)),
                      })
                    }
                  />
                )}
              </Field>
            )}
            <p className={styles.muted}>{value.language === 'python' ? t('tasks.checks.pythonHow') : t('tasks.checks.sqlHow')}</p>
            <ol className={styles.list}>
              {value.language === 'python'
                ? value.checks.map((c, i) => (
                    <li key={c.id} className={styles.stack}>
                      <div className={styles.item}>
                        <Field label={t('tasks.checks.checkTitle', { n: i + 1 })}>
                          {(p) => <Input {...p} value={c.title} maxLength={120} onChange={(e) => onChange({ ...value, checks: value.checks.map((x) => (x.id === c.id ? { ...x, title: e.target.value } : x)) })} />}
                        </Field>
                        <Button size="s" icon={<Trash2 size={14} />} aria-label={t('tasks.checks.remove', { n: i + 1 })} onClick={() => onChange({ ...value, checks: value.checks.filter((x) => x.id !== c.id) })} />
                      </div>
                      <CodeEditor
                        language="python"
                        label={t('tasks.checks.asserts', { n: i + 1 })}
                        placeholder="assert df.shape[0] == 120, 'expected 120 rows'"
                        value={c.code}
                        onChange={(code) => onChange({ ...value, checks: value.checks.map((x) => (x.id === c.id ? { ...x, code: code.slice(0, MAX_CHECK_CODE) } : x)) })}
                      />
                    </li>
                  ))
                : value.checks.map((c, i) => (
                    <li key={c.id} className={styles.stack}>
                      <div className={styles.item}>
                        <Field label={t('tasks.checks.checkTitle', { n: i + 1 })}>
                          {(p) => <Input {...p} value={c.title} maxLength={120} onChange={(e) => onChange({ ...value, checks: value.checks.map((x) => (x.id === c.id ? { ...x, title: e.target.value } : x)) })} />}
                        </Field>
                        <Field label={t('tasks.checks.statement')}>
                          {(p) => (
                            <Input
                              {...p}
                              type="number"
                              min={1}
                              max={50}
                              value={c.statement}
                              onChange={(e) => onChange({ ...value, checks: value.checks.map((x) => (x.id === c.id ? { ...x, statement: Math.max(1, Math.min(50, Math.round(Number(e.target.value)) || 1)) } : x)) })}
                            />
                          )}
                        </Field>
                        <Button size="s" icon={<Trash2 size={14} />} aria-label={t('tasks.checks.remove', { n: i + 1 })} onClick={() => onChange({ ...value, checks: value.checks.filter((x) => x.id !== c.id) })} />
                      </div>
                      <CodeEditor
                        language="sql"
                        label={t('tasks.checks.solution', { n: i + 1 })}
                        placeholder="SELECT …"
                        value={c.solution}
                        onChange={(solution) => onChange({ ...value, checks: value.checks.map((x) => (x.id === c.id ? { ...x, solution: solution.slice(0, MAX_CHECK_CODE) } : x)) })}
                      />
                      <div className={styles.actions}>
                        <Checkbox label={t('tasks.checks.ordered')} checked={c.ordered} onChange={(e) => onChange({ ...value, checks: value.checks.map((x) => (x.id === c.id ? { ...x, ordered: e.target.checked } : x)) })} />
                        <Checkbox label={t('tasks.checks.byName')} checked={c.byName} onChange={(e) => onChange({ ...value, checks: value.checks.map((x) => (x.id === c.id ? { ...x, byName: e.target.checked } : x)) })} />
                      </div>
                    </li>
                  ))}
            </ol>
            <div>
              <Button
                size="s"
                icon={<Plus size={14} />}
                disabled={value.checks.length >= MAX_CHECKS}
                onClick={() =>
                  value.language === 'python'
                    ? onChange({ ...value, checks: [...value.checks, { id: newCheckId(value.checks), title: '', code: '' }] })
                    : onChange({ ...value, checks: [...value.checks, { id: newCheckId(value.checks), title: '', statement: value.checks.length + 1, solution: '', ordered: false, byName: false }] })
                }
              >
                {t('tasks.checks.add')}
              </Button>
            </div>
          </>
        )}
      </div>
    </Card>
  );
}
